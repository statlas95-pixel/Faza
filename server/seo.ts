import type { Content } from './content'

export interface PageMeta {
  title: string
  description: string
  canonicalUrl: string
  ogType: 'website' | 'article'
  lang: 'ru' | 'en'
  jsonLd: Record<string, unknown>
}

const escHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const escXml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')

export function resolvePageMeta(
  reqPath: string,
  lang: 'ru' | 'en',
  content: Content,
  baseUrl: string,
): PageMeta {
  const cleanBase = baseUrl.replace(/\/$/, '')
  const normalized = reqPath === '/' ? '/' : reqPath.replace(/\/+$/, '')
  const canonicalUrl = `${cleanBase}${normalized === '/' ? '/' : normalized}`
  const siteName = lang === 'en' ? 'Faza — Cosmetic Chemistry & Process Engineering' : 'Фаза — технология и разработка косметики'
  const defaultDesc =
    lang === 'en'
      ? 'Interactive cosmetic chemistry & chemical engineering textbook (60 chapters, 180 diagrams, 54 labs, Formula Sandbox, ISO 16128 & SCCS MoS tools).'
      : 'Интерактивная платформа для косметических химиков и технологов: 60 глав учебника, 180 схем, 54 практики, Песочница рецептур, калькуляторы ISO 16128 и SCCS MoS.'

  const topicMatch = normalized.match(/^\/topics\/([\w-]+)$/)
  if (topicMatch) {
    const t = content.topics.find((x) => x.id === topicMatch[1])
    if (t) {
      const title = `${t.title} — ${lang === 'en' ? 'Faza' : 'Фаза'}`
      const description = t.summary || defaultDesc
      return {
        title,
        description,
        canonicalUrl,
        ogType: 'article',
        lang,
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'LearningResource',
          name: t.title,
          description,
          url: canonicalUrl,
          inLanguage: lang,
          educationalLevel: `Level ${t.level ?? 2}`,
          isPartOf: { '@type': 'WebSite', name: siteName, url: cleanBase },
        },
      }
    }
  }

  const labMatch = normalized.match(/^\/labs\/([\w-]+)$/)
  if (labMatch) {
    const l = content.labs.find((x) => x.id === labMatch[1])
    if (l) {
      const title = `${l.title} — ${lang === 'en' ? 'Faza Lab' : 'Практикум «Фаза»'}`
      const description = l.summary || defaultDesc
      return {
        title,
        description,
        canonicalUrl,
        ogType: 'article',
        lang,
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'LearningResource',
          learningResourceType: 'Interactive Simulation',
          name: l.title,
          description,
          url: canonicalUrl,
          inLanguage: lang,
        },
      }
    }
  }

  const staticTitles: Record<string, [string, string]> = {
    '/catalog': ['Каталог тем и поиск — Фаза', 'Topic Catalog & Search — Faza'],
    '/map': ['Карта знаний — Фаза', 'Knowledge Map — Faza'],
    '/sandbox': ['Лаборатория рецептур — Фаза', 'Formula Sandbox — Faza'],
    '/tools': ['Инженерные утилиты 2.0 (INCI, ISO 16128, 82 аллергена, SCCS MoS) — Фаза', 'Engineering Tools 2.0 (INCI, ISO 16128, Allergens, SCCS MoS) — Faza'],
    '/flashcards': ['Флеш-тренажёр SM-2 — Фаза', 'SM-2 Flashcards — Faza'],
    '/reactions': ['Реакции и механизмы косметической химии — Фаза', 'Cosmetic Chemistry Reactions & Mechanisms — Faza'],
    '/campaigns': ['Кампании запуска: от брифа до серии 1 000 кг — Фаза', 'Launch Campaigns: Brief to 1,000 kg Batch — Faza'],
    '/assessment': ['Ассессмент и сертификация технологов — Фаза', 'Technologist Assessment & Certification — Faza'],
    '/glossary': ['Словарь терминов косметической химии — Фаза', 'Cosmetic Chemistry Glossary — Faza'],
    '/sources': ['Проверенные научные источники — Фаза', 'Verified Scientific References — Faza'],
    '/about': ['О платформе «Фаза»', 'About Faza Platform'],
  }

  const st = staticTitles[normalized]
  const title = st ? (lang === 'en' ? st[1] : st[0]) : siteName
  return {
    title,
    description: defaultDesc,
    canonicalUrl,
    ogType: 'website',
    lang,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: siteName,
      description: defaultDesc,
      url: canonicalUrl,
      inLanguage: lang,
    },
  }
}

export function injectSeoHtml(indexHtml: string, meta: PageMeta): string {
  const safeJsonLd = JSON.stringify(meta.jsonLd).replace(/</g, '\\u003c')
  const tags = [
    `<meta name="description" content="${escHtml(meta.description)}" />`,
    `<link rel="canonical" href="${escHtml(meta.canonicalUrl)}" />`,
    `<meta property="og:site_name" content="${meta.lang === 'en' ? 'Faza' : 'Фаза'}" />`,
    `<meta property="og:type" content="${meta.ogType}" />`,
    `<meta property="og:title" content="${escHtml(meta.title)}" />`,
    `<meta property="og:description" content="${escHtml(meta.description)}" />`,
    `<meta property="og:url" content="${escHtml(meta.canonicalUrl)}" />`,
    `<meta name="twitter:card" content="summary" />`,
    `<meta name="twitter:title" content="${escHtml(meta.title)}" />`,
    `<meta name="twitter:description" content="${escHtml(meta.description)}" />`,
    `<script type="application/ld+json">${safeJsonLd}</script>`,
  ].join('\n    ')

  return indexHtml
    .replace(/<html lang="[^"]*">/i, `<html lang="${meta.lang}">`)
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escHtml(meta.title)}</title>\n    ${tags}`)
}

export function buildSitemapXml(content: Content, baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/$/, '')
  const today = new Date().toISOString().slice(0, 10)
  const urls: { loc: string; priority: string; lastmod?: string }[] = [
    { loc: `${cleanBase}/`, priority: '1.0', lastmod: today },
    { loc: `${cleanBase}/map`, priority: '0.9', lastmod: today },
    { loc: `${cleanBase}/catalog`, priority: '0.9', lastmod: today },
    { loc: `${cleanBase}/sandbox`, priority: '0.8', lastmod: today },
    { loc: `${cleanBase}/tools`, priority: '0.8', lastmod: today },
    { loc: `${cleanBase}/flashcards`, priority: '0.7', lastmod: today },
    { loc: `${cleanBase}/reactions`, priority: '0.7', lastmod: today },
    { loc: `${cleanBase}/campaigns`, priority: '0.7', lastmod: today },
    { loc: `${cleanBase}/glossary`, priority: '0.7', lastmod: today },
    { loc: `${cleanBase}/sources`, priority: '0.7', lastmod: today },
    { loc: `${cleanBase}/about`, priority: '0.5', lastmod: today },
  ]
  for (const t of content.topics) {
    urls.push({ loc: `${cleanBase}/topics/${t.id}`, priority: '0.8', lastmod: today })
  }
  for (const l of content.labs) {
    urls.push({ loc: `${cleanBase}/labs/${l.id}`, priority: '0.7', lastmod: today })
  }
  const items = urls
    .map(
      (u) =>
        `  <url><loc>${escXml(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}<priority>${u.priority}</priority></url>`,
    )
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</urlset>\n`
}

export function buildRobotsTxt(baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/$/, '')
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /account',
    'Disallow: /statistics',
    'Disallow: /journal',
    '',
    `Sitemap: ${cleanBase}/sitemap.xml`,
    '',
  ].join('\n')
}
