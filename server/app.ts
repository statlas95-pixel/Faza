import { siteStatistics } from './statistics'
import compression from 'compression'
import express, { type Request, type Response, type NextFunction } from 'express'
import path from 'node:path'
import fs from 'node:fs'
import { toNodeHandler, fromNodeHeaders } from 'better-auth/node'
import type { Config } from './config'
import { transaction, dbHealth, createBackupSnapshot, type Db } from './db'
import type { Auth } from './auth'
import { createSearch, SearchError } from './search'
import { buildContext, searchCatalog, type Content } from './content'
import { AiError, type Tutor } from './ai'
import { buildRobotsTxt, buildSitemapXml, injectSeoHtml, resolvePageMeta } from './seo'
import { localizeMaterial } from '../shared/locale'
import { mergeProgress, normalize, emptyProgress } from '../shared/merge'

export interface Deps { cfg: Config; db: Db; auth: Auth; content: Content; tutor: Tutor; fetchImpl?: typeof fetch }

export function createApp({ cfg, db, auth, content, tutor, fetchImpl }: Deps) {
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', 1)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
    res.setHeader('Content-Security-Policy', "object-src 'none'; frame-ancestors 'none'; base-uri 'self'")
    next()
  })
  app.use(compression())
  // Переезд на новый адрес: запросы на прежний хост перенаправляются на основной (FAZA_BASE_URL).
  if (cfg.canonicalRedirect) { const host = new URL(cfg.baseUrl).host; app.use((req, res, next) => { const h = req.headers.host; if (h && h !== host && req.path !== '/api/health' && req.method === 'GET') return void res.redirect(301, cfg.baseUrl + req.originalUrl); next() }) }
  const search = createSearch(cfg, db, fetchImpl)

  let englishContent: Content | undefined
  function materialFor(language: unknown): Content {
    if (language !== 'en') return content
    if (!englishContent) {
      const translations = JSON.parse(fs.readFileSync(path.resolve('content/locales/en.json'), 'utf8'))
      englishContent = localizeMaterial(content, translations) as Content
    }
    return englishContent
  }

  // Защита изменяющих запросов: только с доверенного источника (cookie SameSite + проверка Origin).
  app.use('/api', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store')
    const o = req.headers.origin
    if (req.method !== 'GET' && o && !cfg.trustedOrigins.includes(o)) return void res.status(403).json({ error: 'origin', message: 'Запрос с недоверенного адреса' })
    next()
  })
  app.all('/api/auth/*splat', toNodeHandler(auth))
  app.use(express.json({ limit: '1mb' }))

  const getState = db.prepare('SELECT data, rev FROM user_state WHERE user_id = ?')
  const putState = db.prepare('INSERT INTO user_state (user_id, data, rev, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, rev = excluded.rev, updated_at = excluded.updated_at')
  const addAttempt = db.prepare('INSERT OR IGNORE INTO attempts (id, user_id, lab_id, at, summary, detail) VALUES (?, ?, ?, ?, ?, ?)')
  const readState = (uid: string) => { const r = getState.get(uid) as any; return r ? { data: normalize(JSON.parse(r.data)), rev: r.rev as number } : { data: emptyProgress(), rev: 0 } }
  const writeState = (uid: string, data: any, rev: number) => {
    const d = normalize(data)
    putState.run(uid, JSON.stringify(d), rev, Date.now())
    for (const a of d.attempts) if (typeof a?.id === 'string' && a.id.length <= 64) addAttempt.run(a.id, uid, String(a.labId), Number(a.at) || Date.now(), String(a.summary ?? '').slice(0, 500), JSON.stringify(a.detail ?? null))
    return d
  }

  type Authed = Request & { user: { id: string; email: string; name: string } }
  const requireUser = async (req: Request, res: Response, next: NextFunction) => {
    const s = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) }).catch(() => null)
    if (!s?.user) return void res.status(401).json({ error: 'auth', message: 'Нужен вход в аккаунт' })
    ;(req as Authed).user = { id: s.user.id, email: s.user.email, name: s.user.name }
    next()
  }

  const startedAt = Date.now()
  app.get('/api/health', (_req, res) => {
    const dbStatus = dbHealth(db, cfg.dataDir)
    res.status(dbStatus.ok ? 200 : 503).json({
      ok: dbStatus.ok,
      version: '2.0',
      mail: cfg.smtp ? 'smtp' : 'outbox',
      uptimeSec: Math.round((Date.now() - startedAt) / 1000),
      aiConfigured: tutor.status().configured,
      db: dbStatus,
    })
  })
  app.post('/api/admin/backup', requireUser, (req, res) => {
    if (!cfg.analyticsAdmins.includes((req as Authed).user.id)) return void res.sendStatus(403)
    try {
      const snap = createBackupSnapshot(db, cfg.dataDir, 7)
      res.json({ ok: true, backup: snap })
    } catch {
      res.status(500).json({ error: 'backup_failed', message: 'Не удалось создать резервную копию БД' })
    }
  })

  // ---------- Личные данные ----------
  app.get('/api/me', requireUser, (req, res) => { const u = (req as Authed).user; res.json({ user: { ...u, canReadStatistics: cfg.analyticsAdmins.includes(u.id) }, ...readState(u.id) }) })
  app.put('/api/me/state', requireUser, (req, res) => {
    const u = (req as Authed).user, cur = readState(u.id), { data, baseRev } = req.body ?? {}
    if (!data || typeof data !== 'object') return void res.status(400).json({ error: 'bad_request', message: 'Нет данных' })
    // Если клиент работал с устаревшей копией — сливаем, ничего не теряя, и возвращаем результат.
    // Старый открытый клиент может потерять новые поля diag даже с актуальной baseRev.
    const staleDiag = (data.diag?.changedAt ?? 0) < (cur.data.diag.changedAt ?? 0)
    const needsMerge = baseRev !== cur.rev || staleDiag
    const merged = needsMerge ? mergeProgress(cur.data, data) : data
    const saved = transaction(db, () => writeState(u.id, merged, cur.rev + 1))
    res.json({ rev: cur.rev + 1, data: saved, merged: needsMerge })
  })
  app.post('/api/me/import', requireUser, (req, res) => {
    const u = (req as Authed).user, { importId, data } = req.body ?? {}
    if (typeof importId !== 'string' || !/^[0-9a-f]{8,64}$/.test(importId) || !data) return void res.status(400).json({ error: 'bad_request', message: 'Некорректный импорт' })
    const cur = readState(u.id)
    const seen = db.prepare('SELECT 1 FROM imports WHERE user_id = ? AND import_id = ?').get(u.id, importId)
    if (seen) return void res.json({ imported: false, rev: cur.rev, data: cur.data })
    const saved = transaction(db, () => {
      const state = writeState(u.id, mergeProgress(data, cur.data), cur.rev + 1)
      db.prepare('INSERT INTO imports (user_id, import_id, at) VALUES (?, ?, ?)').run(u.id, importId, Date.now())
      return state
    })
    res.json({ imported: true, rev: cur.rev + 1, data: saved })
  })
  app.get('/api/me/imports', requireUser, (req, res) => { res.json({ ids: db.prepare('SELECT import_id FROM imports WHERE user_id = ?').all((req as Authed).user.id).map((r: any) => r.import_id) }) })
  app.get('/api/me/attempts', requireUser, (req, res) => { res.json({ attempts: db.prepare('SELECT id, lab_id AS labId, at, summary FROM attempts WHERE user_id = ? ORDER BY at DESC LIMIT 500').all((req as Authed).user.id) }) })
  // Чужую попытку нельзя открыть даже по точному идентификатору: ответ тот же, что для несуществующей.
  app.get('/api/attempts/:id', requireUser, (req, res) => {
    const r = db.prepare('SELECT id, lab_id AS labId, at, summary, detail FROM attempts WHERE id = ? AND user_id = ?').get(String(req.params.id), (req as Authed).user.id) as any
    if (!r) return void res.status(404).json({ error: 'not_found', message: 'Попытка не найдена' })
    let detail = null
    try { detail = JSON.parse(r.detail ?? 'null') } catch { /* Some older records contain truncated JSON. */ }
    res.json({ ...r, detail })
  })
  app.delete('/api/me', requireUser, (req, res) => {
    const id = (req as Authed).user.id
    transaction(db, () => {
      for (const t of ['user_state', 'attempts', 'imports']) db.prepare(`DELETE FROM ${t} WHERE user_id = ?`).run(id)
    })
    res.json({ ok: true })
  })

  // ---------- Поиск источников ----------
  const hits = new Map<string, number[]>()
  let nextSweep = 0
  const limited = (key: string, max: number, windowMs: number) => {
    const now = Date.now(), cutoff = now - windowMs
    if (now >= nextSweep) {
      for (const [address, times] of hits) if (times[times.length - 1] <= cutoff) hits.delete(address)
      nextSweep = now + windowMs
    }
    const recent = (hits.get(key) ?? []).filter(at => at > cutoff)
    if (recent.length >= max) return true
    recent.push(now)
    hits.set(key, recent)
    return false
  }
  const statistics = siteStatistics(db, content, cfg.authSecret)
  app.post('/api/statistics/event', (req, res) => {
    if (!cfg.trustedOrigins.includes(req.get('origin') ?? '')) return void res.sendStatus(403)
    if (req.get('dnt') === '1' || req.get('sec-gpc') === '1') return void res.sendStatus(204)
    if (limited(`traffic:${req.ip}`, 600, 60_000)) return void res.sendStatus(429)
    res.sendStatus(statistics.record(req.body) ? 204 : 400)
  })
  app.get('/api/statistics', requireUser, (req, res) => {
    if (!cfg.analyticsAdmins.includes((req as Authed).user.id)) return void res.sendStatus(403)
    const days = Number(req.query.days ?? 7)
    if (![1, 7, 30].includes(days)) return void res.sendStatus(400)
    res.json(statistics.report(days))
  })
  app.get('/api/search/providers', (_req, res) => { res.json({ providers: search.providers() }) })
  app.get('/api/search/catalog', (req, res) => { res.json({ results: searchCatalog(materialFor(req.query.lang), String(req.query.q ?? '')) }) })
  app.get('/api/search/external', async (req, res) => {
    if (limited(`s:${req.ip}`, 20, 60_000)) return void res.status(429).json({ error: 'rate_limited', message: 'Слишком много запросов с этого адреса. Подождите минуту.', retryAfter: 60 })
    try { res.json(await search.search(String(req.query.q ?? ''), req.query.provider === 'openalex' ? 'openalex' : 'crossref')) }
    catch (e) {
      if (e instanceof SearchError) return void res.status(e.code === 'bad_query' ? 400 : e.code === 'rate_limited' ? 429 : e.code === 'timeout' ? 504 : 502).json({ error: e.code, message: e.message, retryAfter: e.retryAfter })
      res.status(500).json({ error: 'internal', message: 'Внутренняя ошибка поиска' })
    }
  })

  // ---------- ИИ-наставник ----------
  app.get('/api/ai/status', (_req, res) => { res.json(tutor.status()) })
  app.post('/api/ai/tutor', requireUser, async (req, res) => {
    const u = (req as Authed).user, b = req.body ?? {}
    const day = new Date().toISOString().slice(0, 10)
    const used = (db.prepare('SELECT count FROM ai_usage WHERE user_id = ? AND day = ?').get(u.id, day) as any)?.count ?? 0
    const fail = (e: AiError) => res.status({ not_configured: 503, unknown_model: 400, limit: 429, too_long: 413, timeout: 504, cancelled: 499, rate_limited: 429, auth: 502, refused: 422, truncated: 502, upstream: 502 }[e.code]).json({ error: e.code, message: e.message, used, limit: cfg.ai.dailyLimit })
    if (!['explain', 'hint', 'review', 'ground'].includes(b.mode) || !['topic', 'lab'].includes(b.kind) || typeof b.message !== 'string' || !b.message.trim()) return void res.status(400).json({ error: 'bad_request', message: 'Некорректный запрос к наставнику' })
    if (used >= cfg.ai.dailyLimit) return void fail(new AiError('limit', `Дневной лимит обращений к наставнику (${cfg.ai.dailyLimit}) исчерпан. Он обновится завтра.`))
    // Завершено ли занятие, сервер определяет сам — по записанной попытке, а не по словам клиента.
    const finished = b.kind === 'lab' && !!db.prepare('SELECT 1 FROM attempts WHERE user_id = ? AND lab_id = ? LIMIT 1').get(u.id, String(b.id))
    const ctx = buildContext(materialFor(b.language), { kind: b.kind, id: String(b.id), opened: Array.isArray(b.opened) ? b.opened.map(String) : [], bought: Array.isArray(b.bought) ? b.bought.map(String) : [], finished, theory: !(b.kind === 'lab' && !finished && (b.mode === 'hint' || b.mode === 'review')) })
    if (!ctx) return void res.status(404).json({ error: 'not_found', message: 'Учебный материал не найден' })
    const reserved = db.prepare(`INSERT INTO ai_usage (user_id, day, count) VALUES (?, ?, 1)
      ON CONFLICT(user_id, day) DO UPDATE SET count = count + 1 WHERE count < ? RETURNING count`)
      .get(u.id, day, cfg.ai.dailyLimit) as { count: number } | undefined
    if (!reserved) return void fail(new AiError('limit', 'Дневной лимит исчерпан.'))
    const ac = new AbortController()
    res.on('close', () => { if (!res.writableEnded) ac.abort() })
    try {
      const external = b.external && typeof b.external.text === 'string' ? { title: String(b.external.title ?? 'Внешний материал').slice(0, 300), text: b.external.text.slice(0, 6000) } : undefined
      const r = await tutor.ask(String(b.model), ctx.title, ctx.fragments, { language: b.language === 'en' ? 'en' : 'ru', mode: b.mode, level: ['novice', 'practitioner', 'expert'].includes(b.level) ? b.level : 'practitioner', hintStep: Number(b.hintStep) || 1, message: b.message.trim(), finished, kind: b.kind, stage: typeof b.stage === 'string' ? b.stage.slice(0, 80) : undefined, actions: typeof b.actions === 'string' ? b.actions.slice(0, 1200) : undefined, external }, ac.signal)

      res.json({ text: r.text, model: r.model, usage: r.usage, finished, used: reserved.count, limit: cfg.ai.dailyLimit, fragments: ctx.fragments.map(({ id, kind, title, path }) => ({ id, kind, title, path })) })
    } catch (e) {
      db.prepare('UPDATE ai_usage SET count = MAX(0, count - 1) WHERE user_id = ? AND day = ?').run(u.id, day)
      if (e instanceof AiError) return void (e.code === 'cancelled' ? res.end() : fail(e))
      res.status(500).json({ error: 'internal', message: 'Внутренняя ошибка наставника' })
    }
  })

  app.post('/api/ai/tutor/stream', requireUser, async (req, res) => {
    const u = (req as Authed).user, b = req.body ?? {}
    const day = new Date().toISOString().slice(0, 10)
    const used = (db.prepare('SELECT count FROM ai_usage WHERE user_id = ? AND day = ?').get(u.id, day) as any)?.count ?? 0
    const fail = (e: AiError) => res.status({ not_configured: 503, unknown_model: 400, limit: 429, too_long: 413, timeout: 504, cancelled: 499, rate_limited: 429, auth: 502, refused: 422, truncated: 502, upstream: 502 }[e.code]).json({ error: e.code, message: e.message, used, limit: cfg.ai.dailyLimit })
    if (!['explain', 'hint', 'review', 'ground'].includes(b.mode) || !['topic', 'lab'].includes(b.kind) || typeof b.message !== 'string' || !b.message.trim()) return void res.status(400).json({ error: 'bad_request', message: 'Некорректный запрос к наставнику' })
    if (used >= cfg.ai.dailyLimit) return void fail(new AiError('limit', `Дневной лимит обращений к наставнику (${cfg.ai.dailyLimit}) исчерпан. Он обновится завтра.`))
    const finished = b.kind === 'lab' && !!db.prepare('SELECT 1 FROM attempts WHERE user_id = ? AND lab_id = ? LIMIT 1').get(u.id, String(b.id))
    const ctx = buildContext(materialFor(b.language), { kind: b.kind, id: String(b.id), opened: Array.isArray(b.opened) ? b.opened.map(String) : [], bought: Array.isArray(b.bought) ? b.bought.map(String) : [], finished, theory: !(b.kind === 'lab' && !finished && (b.mode === 'hint' || b.mode === 'review')) })
    if (!ctx) return void res.status(404).json({ error: 'not_found', message: 'Учебный материал не найден' })
    const reserved = db.prepare(`INSERT INTO ai_usage (user_id, day, count) VALUES (?, ?, 1)
      ON CONFLICT(user_id, day) DO UPDATE SET count = count + 1 WHERE count < ? RETURNING count`)
      .get(u.id, day, cfg.ai.dailyLimit) as { count: number } | undefined
    if (!reserved) return void fail(new AiError('limit', 'Дневной лимит исчерпан.'))

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
    res.setHeader('Cache-Control', 'no-cache, no-transform')
    res.setHeader('Connection', 'keep-alive')
    res.flushHeaders?.()

    const sendEvent = (ev: string, data: unknown) => {
      if (!res.writableEnded) res.write(`event: ${ev}\ndata: ${JSON.stringify(data)}\n\n`)
    }
    const frags = ctx.fragments.map(({ id, kind, title, path }) => ({ id, kind, title, path }))
    sendEvent('meta', { finished, used: reserved.count, limit: cfg.ai.dailyLimit, fragments: frags })

    const ac = new AbortController()
    res.on('close', () => { if (!res.writableEnded) ac.abort() })
    try {
      const external = b.external && typeof b.external.text === 'string' ? { title: String(b.external.title ?? 'Внешний материал').slice(0, 300), text: b.external.text.slice(0, 6000) } : undefined
      const r = await tutor.askStream(
        String(b.model),
        ctx.title,
        ctx.fragments,
        { language: b.language === 'en' ? 'en' : 'ru', mode: b.mode, level: ['novice', 'practitioner', 'expert'].includes(b.level) ? b.level : 'practitioner', hintStep: Number(b.hintStep) || 1, message: b.message.trim(), finished, kind: b.kind, stage: typeof b.stage === 'string' ? b.stage.slice(0, 80) : undefined, actions: typeof b.actions === 'string' ? b.actions.slice(0, 1200) : undefined, external },
        ac.signal,
        (chunk) => sendEvent('delta', { text: chunk }),
      )
      sendEvent('done', { text: r.text, model: r.model, usage: r.usage, finished, used: reserved.count, limit: cfg.ai.dailyLimit, fragments: frags })
      res.end()
    } catch (e) {
      db.prepare('UPDATE ai_usage SET count = MAX(0, count - 1) WHERE user_id = ? AND day = ?').run(u.id, day)
      if (e instanceof AiError && e.code === 'cancelled') return void res.end()
      sendEvent('error', { message: e instanceof AiError ? e.message : 'Внутренняя ошибка наставника' })
      res.end()
    }
  })

  app.use('/api', (_req, res) => { res.status(404).json({ error: 'not_found', message: 'Нет такого адреса API' }) })

  // ---------- SEO: robots.txt и sitemap.xml ----------
  app.get('/robots.txt', (_req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    res.setHeader('Cache-Control', 'public, max-age=3600')
    res.send(buildRobotsTxt(cfg.baseUrl))
  })
  app.get('/sitemap.xml', (_req, res) => {
    res.setHeader('Content-Type', 'application/xml; charset=utf-8')
    res.setHeader('Cache-Control', 'public, max-age=3600')
    res.send(buildSitemapXml(content, cfg.baseUrl))
  })

  // ---------- Статика (производственная сборка) + динамические SEO/OG-метатеги для чистых URL ----------
  const dist = path.resolve('dist')
  const indexFile = path.join(dist, 'index.html')
  if (fs.existsSync(indexFile)) {
    const rawIndexHtml = fs.readFileSync(indexFile, 'utf8')
    app.use(
      express.static(dist, {
        index: false,
        setHeaders: (res, file) => {
          res.setHeader('Cache-Control', /[\\/]assets[\\/]/.test(file) ? 'public, max-age=31536000, immutable' : 'no-cache')
        },
      }),
    )
    app.get('*splat', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/assets/')) return next()
      const lang = req.query.lang === 'en' ? 'en' : 'ru'
      const meta = resolvePageMeta(req.path, lang, materialFor(lang), cfg.baseUrl)
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      res.setHeader('Cache-Control', 'no-cache')
      res.send(injectSeoHtml(rawIndexHtml, meta))
    })
  }
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => { res.status(err?.type === 'entity.too.large' ? 413 : err?.status === 400 ? 400 : 500).json({ error: 'internal', message: err?.type === 'entity.too.large' ? 'Слишком большой запрос' : 'Ошибка обработки запроса' }) })
  return app
}
