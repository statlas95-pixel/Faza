import fs from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { configureLanguage } from '../shared/locale'
import { Annotated3DFigure } from '../src/components/diagrams/Annotated3DFigure'
import { ClayDecisionDiagram } from '../src/components/diagrams/primitives/ClayDecisionDiagram'
import { ClayMatrixDiagram } from '../src/components/diagrams/primitives/ClayMatrixDiagram'
import { ClayPipelineDiagram } from '../src/components/diagrams/primitives/ClayPipelineDiagram'
import { ClayPyramidDiagram } from '../src/components/diagrams/primitives/ClayPyramidDiagram'
import { GlassFigure } from '../src/components/GlassFigure'

const nodes = ['First', 'Second', 'Third', 'Fourth'].map((title, i) => ({
  id: String(i), title, description: 'Description ' + title, accent: 'sage' as const,
}))

afterEach(() => configureLanguage('ru', {}))

describe('Clay teaching figures', () => {
  it('renders the ordered pipeline with a connector between each pair', () => {
    const html = renderToStaticMarkup(createElement(ClayPipelineDiagram, { title: 'Pipeline', steps: nodes }))
    expect(html.match(/class="clay-connector"/g)).toHaveLength(nodes.length - 1)
    expect(html.indexOf('First')).toBeLessThan(html.indexOf('Fourth'))
  })

  it('renders matrix cells and supports a two-column layout', () => {
    const html = renderToStaticMarkup(createElement(ClayMatrixDiagram, { title: 'Matrix', columns: 2, cells: nodes }))
    expect(html).toContain('data-columns="2"')
    expect(html.match(/class="clay-node"/g)).toHaveLength(4)
  })

  it('renders pyramid levels with a separate, initially selected explanation', () => {
    const html = renderToStaticMarkup(createElement(ClayPyramidDiagram, { title: 'Pyramid', levels: nodes }))
    expect(html).toContain('--level-width:65%')
    expect(html).toContain('--level-width:100%')
    expect(html).toContain('Description First')
    expect(html).not.toContain('Description Fourth')
  })

  it('draws cubic connectors for nested decision branches', () => {
    const root = { ...nodes[0], children: [{ ...nodes[1], children: [nodes[3]] }, nodes[2]] }
    const html = renderToStaticMarkup(createElement(ClayDecisionDiagram, { title: 'Decision', root }))
    expect(html.match(/ C 50,12 /g)).toHaveLength(3)
    expect(html).toContain('Description Fourth')
  })

  it('links a pin to its own explanation and renders the optional legend', () => {
    const html = renderToStaticMarkup(createElement(Annotated3DFigure, {
      imageSrc: '/figure.jpg', title: 'Barrier', legend: 'Legend',
      callouts: [{ id: 'point', title: 'Layer', description: 'Layer description', side: 'left', accent: 'teal', x: 35, y: 40 }],
    }))
    const target = html.match(/aria-controls="([^"]+)"/)?.[1]
    expect(target).toBeTruthy()
    expect(html).toContain('id="' + target + '"')
    expect(html).toContain('Layer description')
    expect(html).toContain('Legend')
  })

  it.each([
    ['skin-barrier-brick-mortar.svg', 'Stratum corneum barrier'],
    ['regulatory-gmp-pyramid.svg', 'Regulations and the GMP quality system'],
    ['coa-sds-tds-triangle.svg', 'Raw material documentation'],
    ['cpsr-sed-mos-calculation-pipeline.svg', 'Calculating SED and MoS for the CPSR'],
    ['ostwald-vs-coalescence-diagnosis.svg', 'Diagnosing droplet growth in emulsions'],
  ])('localizes registered figure %s', (file, title) => {
    configureLanguage('en', JSON.parse(fs.readFileSync('content/locales/en.json', 'utf8')))
    const html = renderToStaticMarkup(createElement(MemoryRouter, null,
      createElement(GlassFigure, { file, alt: 'Figure caption' })))
    expect(html).toContain(title)
    expect(html).toContain('glass-fig-zoom-btn')
    expect(html).not.toContain('class="glass-fig-svg"')
  })
})
