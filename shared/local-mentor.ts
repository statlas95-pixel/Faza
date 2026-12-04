import type { FormulaEvaluation, FormulaInput } from './formulation'
import type { Language } from './locale'

export interface LocalReviewSection {
  title: string
  bullets: string[]
  links: { label: string; to: string }[]
}

/**
 * Извлекает наиболее релевантные разделы и ключевые выдержки из текущей главы Учебника 2.1
 * без обращения к внешнему LLM-провайдеру (работает офлайн и без API-ключа).
 */
export function buildLocalTopicAnswer(
  topicTitle: string,
  body: string,
  query: string,
  lang: Language,
): string {
  const en = lang === 'en'
  const cleanBody = body.replace(/!\[[^\]]*\]\(media:[^)]+\)/g, '').replace(/\{\{widget:[^}]+\}\}/g, '')
  const rawSections = cleanBody.split(/^## /m).slice(1)
  const sections = rawSections.map((chunk) => {
    const nl = chunk.indexOf('\n')
    const heading = (nl >= 0 ? chunk.slice(0, nl) : chunk).trim()
    const text = (nl >= 0 ? chunk.slice(nl + 1) : '').trim()
    return { heading, text }
  })

  const words = query
    .toLowerCase()
    .replace(/ё/g, 'е')
    .split(/[^a-zа-я0-9]+/)
    .filter((w) => w.length > 2)

  const scored = sections
    .map((s) => {
      const hay = (s.heading + ' ' + s.text).toLowerCase().replace(/ё/g, 'е')
      let score = 0
      for (const w of words) if (hay.includes(w)) score += 3
      if (/расч|calculat|формул|equation/i.test(s.heading)) score += 1
      return { ...s, score }
    })
    .sort((a, b) => b.score - a.score)

  const top = (scored[0]?.score > 0 ? scored.slice(0, 2) : sections.slice(0, 2)).filter(Boolean)
  const takeawaysMatch = body.match(/:::takeaways\r?\n([\s\S]*?)\r?\n:::/)
  const takeaways = takeawaysMatch ? takeawaysMatch[1].trim() : ''

  if (!top.length) {
    return en
      ? `**Local review (${topicTitle})**\nOpen the chapter text to view worked calculations and key takeaways.`
      : `**Локальный разбор (${topicTitle})**\nОткройте текст главы, чтобы увидеть сквозные расчёты и выводы.`
  }

  const excerpts = top.map((s) => {
    const para = s.text
      .split(/\r?\n\r?\n/)
      .map((p) => p.trim())
      .filter((p) => p && !p.startsWith('|') && !p.startsWith(':::') && !p.startsWith('#'))
      .slice(0, 2)
      .join(' ')
      .replace(/\s+/g, ' ')
      .slice(0, 340)
    return `- **${s.heading}**: ${para}${para.length >= 340 ? '…' : ''}`
  })

  if (en) {
    return [
      `**From Textbook 2.1 (${topicTitle})**`,
      ...excerpts,
      takeaways ? `\n**Key takeaways**\n${takeaways}` : '',
      `\n**Note**: Deterministic local lookup (no external LLM call). Sign in on a server with an AI key for custom Q&A.`,
    ]
      .filter(Boolean)
      .join('\n')
  }

  return [
    `**По материалам Учебника 2.1 («${topicTitle}»)**`,
    ...excerpts,
    takeaways ? `\n**Главное из главы**\n${takeaways}` : '',
    `\n**Примечание**: Локальный разбор без внешнего ИИ-ключа. При подключении ключа (Gemini / Anthropic / OpenAI) доступен живой диалог с наставником.`,
  ]
    .filter(Boolean)
    .join('\n')
}

/**
 * Детерминированный экспертный аудит рецептуры в Песочнице (работает без API-ключа и без входа).
 */
export function reviewFormulaLocally(
  evaluation: FormulaEvaluation,
  formula: FormulaInput,
  lang: Language,
): LocalReviewSection {
  const en = lang === 'en'
  const bullets: string[] = []
  const links: { label: string; to: string }[] = []
  const addLink = (label: string, to: string) => {
    if (!links.some((l) => l.to === to)) links.push({ label, to })
  }

  const errors = evaluation.issues.filter((i) => i.severity === 'error')
  const warns = evaluation.issues.filter((i) => i.severity === 'warn')

  if (errors.length === 0 && warns.length === 0) {
    bullets.push(
      en
        ? `Formula passes core structural & regulatory checks (total ${evaluation.totalPct.toFixed(1)}%, pH ${formula.targetPh.toFixed(1)}, ${formula.productType}).`
        : `Рецептура проходит базовые структурные и регуляторные проверки (сумма ${evaluation.totalPct.toFixed(1)} %, pH ${formula.targetPh.toFixed(1)}, ${formula.productType}).`,
    )
  } else {
    if (errors.length > 0) {
      bullets.push(
        en
          ? `Critical blockers (${errors.length}): ${errors.slice(0, 3).map((e) => e.title).join('; ')}. Resolve these before scaling.`
          : `Критические замечания (${errors.length}): ${errors.slice(0, 3).map((e) => e.title).join('; ')}. Устраните их до лабораторной варки.`,
      )
    }
    if (warns.length > 0) {
      bullets.push(
        en
          ? `Stability / formulation warnings (${warns.length}): ${warns.slice(0, 3).map((w) => w.title).join('; ')}.`
          : `Предупреждения стабильности (${warns.length}): ${warns.slice(0, 3).map((w) => w.title).join('; ')}.`,
      )
    }
  }

  // Проверка pH vs кислотная мантия и органические консерванты
  if (formula.targetPh > 6.5) {
    bullets.push(
      en
        ? `Target pH ${formula.targetPh.toFixed(1)} sits above the physiological acid mantle (4.5–5.5) and weakens organic acid preservatives (benzoic/sorbic pKa 4.2–4.8).`
        : `Целевой pH ${formula.targetPh.toFixed(1)} выше кислотной мантии (4,5–5,5) и выключает органические кислоты-консерванты (бензойная/сорбиновая pKa 4,2–4,8).`,
    )
    addLink(en ? 'pH & Buffers' : 'pH и буферные системы', '/topics/ph-buffers')
    addLink(en ? 'Preservation' : 'Консервирование', '/topics/preservation')
  } else if (formula.targetPh < 4.2) {
    bullets.push(
      en
        ? `Low pH (${formula.targetPh.toFixed(1)}): check polymer compatibility (classic Carbomer loses viscosity below pH 5.0) and skin irritation risk.`
        : `Низкий pH (${formula.targetPh.toFixed(1)}): проверьте совместимость полимеров (классический карбомер теряет вязкость ниже pH 5,0) и риск раздражения кожи.`,
    )
    addLink(en ? 'Polymer Thickeners' : 'Полимерные загустители', '/topics/polymer-thickeners')
  }

  // Температура фазы C
  if (formula.phaseTempC.C > 45) {
    bullets.push(
      en
        ? `Phase C entry at ${formula.phaseTempC.C} °C risks volatilizing fragrances and degrading heat-sensitive actives (retinol, vitamin C, peptides). Cool below 40 °C first.`
        : `Ввод фазы C при ${formula.phaseTempC.C} °C грозит улетучиванием отдушек и распадом термолабильных активов (ретинол, витамин C, пептиды). Охладите ниже 40 °C.`,
    )
    addLink(en ? 'Unstable Actives' : 'Нестабильные активы', '/topics/unstable-actives')
  }

  // Проверка баланса ГЛБ
  if (evaluation.requiredHlb != null && evaluation.actualHlb != null) {
    const gap = Math.abs(evaluation.requiredHlb - evaluation.actualHlb)
    if (gap > 1.5) {
      bullets.push(
        en
          ? `HLB mismatch: oil phase requires ${evaluation.requiredHlb.toFixed(1)}, emulsifier blend gives ${evaluation.actualHlb.toFixed(1)} (Δ = ${gap.toFixed(1)}). Tune low/high-HLB pair or verify lamellar gel network.`
          : `Дисбаланс ГЛБ: масляной фазе нужно ${evaluation.requiredHlb.toFixed(1)}, пара эмульгаторов даёт ${evaluation.actualHlb.toFixed(1)} (Δ = ${gap.toFixed(1)}). Скорректируйте соотношение или проверьте ламеллярную сетку.`,
      )
      addLink(en ? 'Emulsifier Selection' : 'Выбор эмульгатора', '/topics/emulsifier-selection')
    }
  }

  if (!links.length) {
    addLink(en ? 'Emulsion Stability' : 'Устойчивость эмульсий', '/topics/emulsion-stability')
    addLink(en ? 'Stability Testing' : 'Тестирование стабильности', '/topics/stability-testing')
  }

  return {
    title: en ? 'Expert Formula Audit (Physics & Regulatory Engine)' : 'Экспертный аудит рецептуры (физика и регуляторика)',
    bullets,
    links,
  }
}

export type ToolAuditKind = 'inci' | 'iso16128' | 'allergens' | 'mos'

export function reviewToolResultLocally(kind: ToolAuditKind, payload: any, lang: Language): LocalReviewSection {
  const en = lang === 'en'
  if (kind === 'mos') {
    const mos = Number(payload.mos ?? 0)
    const sed = Number(payload.sed ?? 0)
    const pass = mos >= 100
    return {
      title: en ? 'Toxicological Review (SCCS 12th Revision)' : 'Токсикологический разбор (SCCS 12th Revision)',
      bullets: [
        pass
          ? en
            ? `MoS = ${mos.toFixed(1)} ≥ 100 (PASS) at SED = ${sed.toFixed(4)} mg/(kg·bw·d). Next check: verify aggregate exposure if the same ingredient is used across multiple daily leave-on products.`
            : `MoS = ${mos.toFixed(1)} ≥ 100 (ПРОЙДЕН) при SED = ${sed.toFixed(4)} мг/(кг·сут). Следующий шаг: проверьте агрегатную экспозицию, если компонент встречается сразу в нескольких несмываемых продуктах.`
          : en
            ? `MoS = ${mos.toFixed(1)} < 100 (FAIL). Three standard engineering levers: (1) reduce concentration C proportionally, (2) obtain in vitro dermal absorption data (OECD TG 428) instead of default 50% DA_p, or (3) move the active into a rinse-off format (RF = 0.01).`
            : `MoS = ${mos.toFixed(1)} < 100 (НЕ ПРОЙДЕН). Три инженерных рычага: (1) снизить концентрацию C, (2) получить приборные данные абсорбции in vitro (OECD TG 428) вместо дефолтных 50 % DA_p, либо (3) перенести актив в смываемый формат (RF = 0,01).`,
      ],
      links: [
        { label: en ? 'Toxicology, PIF, CPSR & MoS' : 'Токсикология, PIF, CPSR и расчёт MoS', to: '/topics/toxicology-pif-cpsr-mos' },
        { label: en ? 'Regulatory & GMP Map' : 'Карта регуляторики и GMP', to: '/topics/regulatory-gmp-map' },
      ],
    }
  }

  if (kind === 'iso16128') {
    const withW = Number(payload.noiWithWater ?? 0)
    const noW = Number(payload.noiWithoutWater ?? 0)
    const gap = Math.max(0, withW - noW)
    return {
      title: en ? 'ISO 16128 Claim & Audit Review' : 'Разбор расчёта натуральности по ISO 16128',
      bullets: [
        en
          ? `NOI including water = ${withW.toFixed(1)}% vs excluding water = ${noW.toFixed(1)}% (water inflation gap: +${gap.toFixed(1)} pp). Under EU 655/2013 fairness rules, always specify whether water is included.`
          : `NOI с водой = ${withW.toFixed(1)} % против ${noW.toFixed(1)} % без воды (вклад воды: +${gap.toFixed(1)} п.п.). По правилам честных клеймов (EU 655/2013) указывайте, учтена ли вода.`,
        en
          ? 'Verify every derived-natural emulsifier NOI directly from supplier ISO 16128 certificates (never assume 1.0 for ethoxylated or PEG-containing ingredients).'
          : 'Подтвердите NOI каждого производного эмульгатора сертификатом поставщика по ISO 16128 (нельзя ставить 1,0 для этоксилированного сырья).',
      ],
      links: [
        { label: en ? 'D4/D5, Microplastics & ISO 16128' : 'Запрет D4/D5/D6, микропластик и ISO 16128', to: '/topics/d4-d5-microplastics-iso16128' },
      ],
    }
  }

  if (kind === 'allergens') {
    const count = Number(payload.declarableCount ?? 0)
    const isLeaveOn = payload.productType === 'leave-on'
    return {
      title: en ? 'EU 2023/1545 Fragrance Allergen Review' : 'Аудит аллергенов отдушки (EU 2023/1545)',
      bullets: [
        en
          ? `${count} allergen(s) exceed the ${isLeaveOn ? '0.001% (10 ppm) leave-on' : '0.01% (100 ppm) rinse-off'} declaration ceiling and MUST appear individually at the end of the INCI list.`
          : `${count} аллерген(ов) превышают порог декларирования ${isLeaveOn ? '0,001 % (10 ppm) для leave-on' : '0,01 % (100 ppm) для rinse-off'} и обязаны быть вынесены в конец списка INCI.`,
        en
          ? 'Check transition deadlines: new EU products must comply from 31 July 2026; existing market stock must comply by 31 July 2028. Always request the updated 82-allergen certificate & IFRA 51 conformity letter.'
          : 'Проверьте дедлайны ЕС: новые продукты — с 31 июля 2026, полки — до 31 июля 2028. Запрашивайте у поставщика актуальный сертификат на 82 аллергена и IFRA 51.',
      ],
      links: [
        { label: en ? 'Fragrances & Allergens' : 'Отдушки и 82 аллергена', to: '/topics/fragrances-allergens' },
      ],
    }
  }

  // inci
  const matched = Number(payload.matchedCount ?? 0)
  const total = Number(payload.totalCount ?? 0)
  return {
    title: en ? 'INCI Deconstruction Review' : 'Разбор реконструкции INCI',
    bullets: [
      en
        ? `Recognized ${matched} of ${total} INCI entries from the platform catalog. Remember the 1% line: ingredients below 1% may be listed in arbitrary order (often right after Phenoxyethanol, Carbomer, or Parfum).`
        : `Распознано ${matched} из ${total} компонентов по каталогу платформы. Помните о «границе 1 %»: ниже 1 % (обычно после Phenoxyethanol, Carbomer или Parfum) ингредиенты могут идти в произвольном порядке.`,
      en
        ? 'Click "Open Draft in Lab" to test HLB balance, pH window, and viscosity before bench trials.'
        : 'Нажмите «Открыть черновик в Лаборатории», чтобы проверить баланс ГЛБ, окно pH и вязкость до первой варки.',
    ],
    links: [
      { label: en ? 'Raw Material Functions & INCI' : 'Функции сырья и INCI', to: '/topics/raw-functions' },
      { label: en ? 'Ingredient Documents (CoA/SDS/TDS)' : 'Документы на сырьё (CoA/SDS/TDS)', to: '/topics/ingredient-documents' },
    ],
  }
}
