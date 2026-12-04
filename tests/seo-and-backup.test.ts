import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { loadContent } from '../server/content'
import { buildRobotsTxt, buildSitemapXml, injectSeoHtml, resolvePageMeta } from '../server/seo'
import { createBackupSnapshot, dbHealth, openDb } from '../server/db'

describe('Phase 5 SEO/OG, Sitemap & SQLite WAL Backups', () => {
  const content = loadContent()
  const baseUrl = 'https://faza-1boj.onrender.com'

  it('resolves topic/lab/static page metadata and injects OG + JSON-LD cleanly', () => {
    const meta = resolvePageMeta('/topics/scale-up', 'ru', content, baseUrl)
    expect(meta.ogType).toBe('article')
    expect(meta.canonicalUrl).toBe('https://faza-1boj.onrender.com/topics/scale-up')
    expect(meta.title).toContain('Масштабирование')

    const html = '<!doctype html><html lang="ru"><head><title>Old</title></head><body></body></html>'
    const out = injectSeoHtml(html, meta)
    expect(out).toContain('property="og:title"')
    expect(out).toContain('application/ld+json')
    expect(out).toContain('rel="canonical" href="https://faza-1boj.onrender.com/topics/scale-up"')
    expect(out).not.toContain('<title>Old</title>')
  })

  it('generates sitemap.xml containing all 60 topics and 54 labs plus valid robots.txt', () => {
    const xml = buildSitemapXml(content, baseUrl)
    expect(xml).toContain('<urlset')
    expect(xml).toContain('https://faza-1boj.onrender.com/topics/scale-up')
    expect(xml).toContain('https://faza-1boj.onrender.com/topics/toxicology-pif-cpsr-mos')
    expect(xml).toContain('https://faza-1boj.onrender.com/labs/batch-2417')
    const urlCount = (xml.match(/<url>/g) ?? []).length
    expect(urlCount).toBeGreaterThanOrEqual(60 + 54 + 10)

    const robots = buildRobotsTxt(baseUrl)
    expect(robots).toContain('Disallow: /api/')
    expect(robots).toContain('Sitemap: https://faza-1boj.onrender.com/sitemap.xml')
  })

  it('creates rotating SQLite WAL snapshots via VACUUM INTO and reports dbHealth', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faza-bak-'))
    const db = openDb(tmp)
    try {
      const s1 = createBackupSnapshot(db, tmp, 2)
      const s2 = createBackupSnapshot(db, tmp, 2)
      const s3 = createBackupSnapshot(db, tmp, 2)
      expect(s1.bytes).toBeGreaterThan(0)
      expect(s3.bytes).toBeGreaterThan(0)
      const health = dbHealth(db, tmp)
      expect(health.ok).toBe(true)
      expect(health.backupsCount).toBe(2)
      expect(health.latestBackup).toBeTruthy()
      expect(s2.file).toBeTruthy()
    } finally {
      db.close()
      fs.rmSync(tmp, { recursive: true, force: true })
    }
  })
})
