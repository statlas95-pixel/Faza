import { describe, expect, it } from 'vitest'
import { buildPrompt, createTutor, geminiProvider, systemPromptFor } from '../server/ai'
import { loadConfig } from '../server/config'
import { buildLocalTopicAnswer, reviewFormulaLocally, reviewToolResultLocally } from '../shared/local-mentor'
import { evaluateFormula, type FormulaInput } from '../shared/formulation'
import fs from 'node:fs'
import YAML from 'yaml'

describe('Phase 4 AI Mentor 2.0 (RU/EN prompts, Gemini SSE, Local Reviewer)', () => {
  it('uses dedicated English system prompt & English wrapper tags when language is en', () => {
    const sysEn = systemPromptFor('en')
    expect(sysEn).toContain('Answer in English')
    expect(sysEn).toContain('**From platform materials**')
    expect(sysEn).not.toMatch(/[а-яА-ЯёЁ]/)

    const promptEn = buildPrompt(
      'Scale-Up',
      [{ id: 'F1', kind: 'section', title: 'Criteria', path: '/topics/scale-up', text: 'Tip speed vs P/V' }],
      { language: 'en', mode: 'explain', level: 'practitioner', message: 'Why do P/V and tip speed conflict?', finished: true, kind: 'topic' },
    )
    expect(promptEn).toContain('<materials>')
    expect(promptEn).toContain('<learner_message>')
    expect(promptEn).not.toContain('<материалы>')
  })

  it('registers native Gemini provider and streams SSE deltas cleanly', async () => {
    const cfg = loadConfig({
      dataDir: 'data',
      ai: {
        anthropicModels: [],
        openaiModels: [],
        geminiKey: 'test-gemini-key',
        geminiModels: ['gemini-2.5-flash'],
        dailyLimit: 30,
        maxTokens: 2048,
        timeoutMs: 10000,
        maxInputChars: 4000,
      },
    })

    const sseBody = [
      'data: {"candidates":[{"content":{"parts":[{"text":"Hello "}]}}]}\n\n',
      'data: {"candidates":[{"content":{"parts":[{"text":"chemist!"}]},"finishReason":"STOP"}],"usageMetadata":{"promptTokenCount":12,"candidatesTokenCount":4}}\n\n',
    ].join('')

    const fakeFetch: typeof fetch = async () =>
      new Response(
        new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode(sseBody))
            controller.close()
          },
        }),
        { status: 200, headers: { 'content-type': 'text/event-stream' } },
      )

    const tutor = createTutor(cfg, [geminiProvider(cfg, fakeFetch)])
    expect(tutor.status().configured).toBe(true)
    expect(tutor.status().models[0].id).toBe('gemini-2.5-flash')

    const deltas: string[] = []
    const res = await tutor.askStream(
      'gemini-2.5-flash',
      'Scale-Up',
      [],
      { language: 'en', mode: 'explain', level: 'expert', message: 'Explain tip speed', finished: true, kind: 'topic' },
      new AbortController().signal,
      (d) => deltas.push(d),
    )
    expect(deltas.join('')).toBe('Hello chemist!')
    expect(res.text).toBe('Hello chemist!')
    expect(res.usage?.output).toBe(4)
  })

  it('provides deterministic local topic, formula, and tool reviews in RU and EN', () => {
    const body = '## Введение\nКраткое введение.\n\n## Сквозной расчёт MoS\nПри NOAEL = 50 и SED = 0.128 получаем MoS = 390.\n\n:::takeaways\n- Порог SCCS: MoS >= 100.\n:::'
    const localRu = buildLocalTopicAnswer('Токсикология', body, 'как посчитать MoS', 'ru')
    expect(localRu).toContain('Сквозной расчёт MoS')
    expect(localRu).toContain('Порог SCCS')

    const ings = YAML.parse(fs.readFileSync('content/ingredients.yaml', 'utf8'))
    const formula: FormulaInput = {
      productType: 'leave-on',
      targetPh: 7.4,
      batchGrams: 500,
      phaseTempC: { A: 75, B: 75, C: 55 },
      rows: [
        { ingredientId: 'aqua', phase: 'A', pct: 84 },
        { ingredientId: 'caprylic-triglyceride', phase: 'B', pct: 10 },
        { ingredientId: 'cetearyl-alcohol', phase: 'B', pct: 3 },
        { ingredientId: 'polysorbate-60', phase: 'B', pct: 2 },
        { ingredientId: 'phenoxyethanol', phase: 'C', pct: 1 },
      ],
    }
    const ev = evaluateFormula(formula, ings)
    const fRev = reviewFormulaLocally(ev, formula, 'en')
    expect(fRev.bullets.some((b) => b.includes('pH 7.4'))).toBe(true)
    expect(fRev.bullets.some((b) => b.includes('55 °C'))).toBe(true)

    const tRev = reviewToolResultLocally('mos', { mos: 61.4, sed: 0.326 }, 'ru')
    expect(tRev.bullets[0]).toContain('НЕ ПРОЙДЕН')
    expect(tRev.links[0].to).toBe('/topics/toxicology-pif-cpsr-mos')
  })
})
