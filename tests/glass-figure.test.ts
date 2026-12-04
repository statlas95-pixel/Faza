import fs from 'node:fs'
import path from 'node:path'
import { SaxesParser } from 'saxes'
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { configureLanguage } from '../shared/locale'
import { ClayChart } from '../src/components/charts/ClayChart'
import { GlassFigure, themeSvgMarkup } from '../src/components/GlassFigure'

describe('Cosmetic 3D Clay SVG theming', () => {
  it('scopes internal SVG ids and remaps flat light colors to semantic CSS tokens', () => {
    const sample = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 320">
      <defs><marker id="arr" viewBox="0 0 10 10"><path d="M0 0L10 5L0 10z"/></marker></defs>
      <rect width="760" height="320" rx="18" fill="#F7FAFC" stroke="#DCE6EE"/>
      <rect x="20" y="20" width="200" height="100" rx="12" fill="#EFF9FF" stroke="#0284C7"/>
      <line x1="20" y1="20" x2="220" y2="20" marker-end="url(#arr)" stroke="#182026"/>
      <text x="30" y="50" font-family="Georgia, serif" fill="#0C5E80">Title</text>
      <text x="30" y="80" font-family="sans-serif" fill="#5B6770">Caption</text>
    <text x="30" y="100" font-family="monospace">C<tspan baseline-shift="sub" font-size="72%">16</tspan></text>
    </svg>`

    const out = themeSvgMarkup(sample, 'fgTest')
    expect(out).toContain('class="lg-svg"')
    expect(out).toContain('id="fgTest_arr"')
    expect(out).toContain('url(#fgTest_arr)')
    expect(out).toContain('fill="var(--svg-canvas)"')
    expect(out).toContain('fill="var(--svg-sky-bg)"')
    expect(out).toContain('fill="var(--svg-sky-ink)"')
    expect(out).toContain('fill="var(--svg-muted)"')
    expect(out.match(/font-family="var\(--diag-font\)"/g)).toHaveLength(2)
    expect(out).toContain('font-family="var(--mono)"')
    expect(out).toContain('baseline-shift="sub"')
    expect(out).toContain('filter="url(#fgTest_relief)"')
    expect(out).toContain('<feDropShadow')
    expect(out).toContain('result="highlight"')
  })

  it('processes all bilingual SVGs as well-formed XML without leaving hardcoded white canvas backgrounds', () => {
    for (const dir of ['content/media', 'content/locales/en/media']) {
      const files = fs.readdirSync(dir).filter((f) => f.endsWith('.svg'))
      expect(files.length).toBeGreaterThanOrEqual(180)
      for (const f of files) {
        const raw = fs.readFileSync(path.join(dir, f), 'utf8')
        const out = themeSvgMarkup(raw, `t_${f.replace(/\W+/g, '')}`)
        expect(() => new SaxesParser({ xmlns: true }).write(out).close(), f).not.toThrow()
        expect(out).toContain('class="lg-svg"')
        expect(out).not.toContain('fill="#F7FAFC"')
        expect(out).not.toContain('fill="#FFFFFF"')
        expect(out).not.toContain('fill="#182026"')
      }
    }
  })

  it('renders the registered interactive CoA diagram with its figure caption and registry link', () => {
    const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(GlassFigure, {
      file: 'organic-functional-groups.svg',
      alt: 'Классы сырья',
      caption: 'Связь функциональных групп с показателями CoA',
    })))

    expect(html.match(/data-coa-node="/g)).toHaveLength(8)
    expect(html).toContain('<figcaption>')
    expect(html).toContain('Связь функциональных групп с показателями CoA')
    expect(html).toContain('href="/about"')
    expect(html).toContain('glass-fig-zoom-btn')
  })

  it('renders the foam scene and the CMC chart through the figure registry in English', () => {
    const messages = JSON.parse(fs.readFileSync('content/locales/en.json', 'utf8'))
    configureLanguage('en', messages)
    try {
      const renderFigure = (file: string) => renderToStaticMarkup(createElement(MemoryRouter, null,
        createElement(GlassFigure, { file, alt: 'Diagram' })))

      const foam = renderFigure('foam-lamella-antifoam.svg')
      expect(foam).toContain('The Marangoni effect restores the film')
      expect(foam).toContain('An antifoam droplet ruptures the film')
      expect(foam).toContain('Hydrophobic droplet · SiO₂ + oil')
      expect(foam.match(/class="foam-tile"/g)).toHaveLength(2)
      expect(foam).toContain('class="glass-fig-zoom-btn no-print"')

      const cmc = renderFigure('surface-tension-cmc.svg')
      expect(cmc).toContain('Surface tension isotherm and CMC')
      expect(cmc).toContain('CMC · 1.2 mmol/L')
      expect(cmc).toContain('class="clay-chart-reference"')
      expect(cmc).toContain('class="clay-chart-curve"')
    } finally {
      configureLanguage('ru', {})
    }
  })

  it('draws four independently styled series with interpolating curves and sample markers', () => {
    const html = renderToStaticMarkup(createElement(ClayChart, {
      title: 'Chart', xValues: [-2, 0, 3],
      xAxis: { label: 'x', domain: [-2, 3] },
      yAxis: { label: 'y', domain: [0, 8] },
      series: [1, 2, 3, 4].map(i => ({ id: String(i), label: 'S' + i, values: [i, i + 1, i + 1] })),
    }))
    expect(html.match(/class="clay-chart-curve" d="M [^"]+ C [^"]+"/g)).toHaveLength(4)
    expect(html.match(/class="clay-chart-orb"/g)).toHaveLength(8)
    expect(html).not.toMatch(/\b(?:NaN|Infinity)\b/)
  })

  it('matches standalone media figure lines even with Windows CRLF line endings', () => {
    const tokenRe = /^(?:\{\{widget:([\w-]+)\}\}|!\[([^\]]*)\]\(media:([^\s)"]+)(?:\s+"([^"]*)")?\))[ \t\r]*$/gm
    const md = '\r\n![Alt text](media:formula-architecture-map.svg "Caption text")\r\n\r\n## Heading\r\n'
    const matches = [...md.matchAll(tokenRe)]
    expect(matches.length).toBe(1)
    expect(matches[0][3]).toBe('formula-architecture-map.svg')
    expect(matches[0][4]).toBe('Caption text')
  })
})
