import fs from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { configureLanguage, tr } from '../shared/locale'
import { GlassFigure } from '../src/components/GlassFigure'
import { Md } from '../src/md'

const lessons = [
  'cosmetic-organic-chemistry', 'skin-barrier-biology', 'raw-functions',
  'stoichiometry-active-matter', 'solutions-basics', 'water-raw',
]
const en = JSON.parse(fs.readFileSync('content/locales/en.json', 'utf8'))
const render = (file: string) => renderToStaticMarkup(createElement(MemoryRouter, null,
  createElement(GlassFigure, { file, alt: 'Figure caption' })))

afterEach(() => configureLanguage('ru', {}))

describe('Module 1 lesson figures', () => {
  it.each(lessons)('renders all three interactive figures in %s in Russian and English', (lesson) => {
    const markdown = fs.readFileSync('content/topics/' + lesson + '.md', 'utf8')
    const files = [...markdown.matchAll(/\(media:([^\s)]+)/g)].map((match) => match[1])
    expect(files).toHaveLength(3)
    const captions = markdown.split(/\r?\n/).filter(line => /^!\[/.test(line) && line.includes('(media:'))
    configureLanguage('en', en)
    const article = renderToStaticMarkup(createElement(MemoryRouter, null,
      createElement(Md, { text: tr(captions.join('\n\n')) })))
    expect(article.match(/class="fig glass-fig"/g)).toHaveLength(3)

    for (const file of files) {
      configureLanguage('ru', {})
      const russian = render(file)
      expect(russian, file).not.toContain('class="glass-fig-svg"')
      expect(russian, file).toContain('glass-fig-zoom-btn')

      configureLanguage('en', en)
      const english = render(file)
      const figure = english.match(/<section\b[^>]*>[\s\S]*?<\/section>/)?.[0]
      expect(figure, file).toBeTruthy()
      expect(figure, file).not.toMatch(/[А-Яа-яЁё]/u)
    }
  })

  it.each([
    ['humectant-emollient-occlusive-triad.svg', 'moisturizing-triad-3d.jpg', 3],
    ['wpu-treatment-train.svg', 'wpu-treatment-train-3d.jpg', 5],
  ])('connects %s pins to all notes in order', (file, asset, count) => {
    const html = render(file)
    expect(html).toContain(asset)
    expect(html).toContain('class="annotated-notes" data-columns="' + count + '"')
    const controls = [...html.matchAll(/aria-controls="([^"]+)"/g)].map(match => match[1])
    expect(controls).toHaveLength(count)
    for (const id of controls) expect(html).toContain('id="' + id + '"')
  })

  it('draws conductivity ranges without interpolating between water classes', () => {
    const html = render('water-conductivity-vs-hardness.svg')
    expect(html.match(/class="clay-chart-range"/g)).toHaveLength(3)
    expect(html).not.toContain('class="clay-chart-curve"')
    expect(html).not.toContain('NaN')
  })
})
