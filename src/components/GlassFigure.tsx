import { useEffect, useId, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { tr } from '../../shared/locale'
import { MoisturizingTriadFigure, WpuTreatmentTrainFigure } from './diagrams/ModuleOneRenders'
import { SkinAcidMantleChart, WaterConductivityChart } from './diagrams/ModuleOneCharts'
import { BondHydrolysisDiagram, LipidOxidationDiagram, WinterTewlDiagram, FormulaPhasesDiagram, InciLineDiagram } from './diagrams/ModuleOneConceptDiagrams'
import {
  StoichiometryChainDiagram, NeutralizingBasesDiagram, CommercialMatterDiagram, SolutionMatterDiagram,
  ConcentrationUnitsDiagram, HydrateDilutionDiagram, WaterFailureDiagram,
} from './diagrams/ModuleOneCalculationDiagrams'
import { SkinBarrier3DFigure } from './diagrams/SkinBarrier3DFigure'
import { CpsrCalculationDiagram, DropletDiagnosisDiagram, GmpMapDiagram, IngredientDocumentsDiagram } from './diagrams/ClayLessonDiagrams'
import { CoaClassesDiagram } from './diagrams/CoaClassesDiagram'
import { CmcTensionDiagram } from './diagrams/CmcTensionDiagram'
import { FoamMarangoniScene } from './diagrams/FoamMarangoniScene'
import { mediaByFile, mediaSvgRaw, loadMediaSvgRaw, mediaUrl } from '../content'

const INTERACTIVE_DIAGRAMS = new Map([
  ['organic-functional-groups.svg', CoaClassesDiagram],
  ['foam-lamella-antifoam.svg', FoamMarangoniScene],
  ['surface-tension-cmc.svg', CmcTensionDiagram],
  ['skin-barrier-brick-mortar.svg', SkinBarrier3DFigure],
  ['regulatory-gmp-pyramid.svg', GmpMapDiagram],
  ['coa-sds-tds-triangle.svg', IngredientDocumentsDiagram],
  ['cpsr-sed-mos-calculation-pipeline.svg', CpsrCalculationDiagram],
  ['ostwald-vs-coalescence-diagnosis.svg', DropletDiagnosisDiagram],
  ['humectant-emollient-occlusive-triad.svg', MoisturizingTriadFigure],
  ['wpu-treatment-train.svg', WpuTreatmentTrainFigure],
  ['skin-acid-mantle-ph-enzymes.svg', SkinAcidMantleChart],
  ['water-conductivity-vs-hardness.svg', WaterConductivityChart],
  ['organic-ester-amide-hydrolysis.svg', BondHydrolysisDiagram],
  ['organic-oxidation-chain-pufa.svg', LipidOxidationDiagram],
  ['humectant-emollient-occlusive-tewl.svg', WinterTewlDiagram],
  ['formula-architecture-map.svg', FormulaPhasesDiagram],
  ['inci-1percent-line-decoder.svg', InciLineDiagram],
  ['stoichiometry-active-chain.svg', StoichiometryChainDiagram],
  ['stoichiometry-neutralization-map.svg', NeutralizingBasesDiagram],
  ['stoichiometry-active-vs-commercial.svg', CommercialMatterDiagram],
  ['solutions-active-matter.svg', SolutionMatterDiagram],
  ['solutions-concentration-units.svg', ConcentrationUnitsDiagram],
  ['solutions-hydrate-dilution-balance.svg', HydrateDilutionDiagram],
  ['water-ion-failure-map.svg', WaterFailureDiagram],
])

// Адаптируем исходные цвета SVG к теме приложения.
const COLOR_TOKEN_MAP: [RegExp, string][] = [
  // Основной фон холста и белых карточек
  [/fill="#(?:F7FAFC|FBF8F3|FFF8EE|F6E6D6)"/gi, 'fill="var(--svg-canvas)"'],
  [/fill="#(?:FFFFFF|fff)"/gi, 'fill="var(--svg-card)"'],
  [/stop-color="#(?:FFFFFF|fff)"/gi, 'stop-color="var(--svg-card)"'],
  [/stop-color="#DDF3EC"/gi, 'stop-color="var(--svg-emerald-bg)"'],
  // Скруглённые светлые пастельные панели
  [/fill="#(?:EFF9FF|E6F6FE|E4F4F2|E3F4F2|E0F2FE|CDECEA|BAE6FD)"/gi, 'fill="var(--svg-sky-bg)"'],
  [/fill="#(?:FFF1F0|FFEAE7)"/gi, 'fill="var(--svg-coral-bg)"'],
  [/fill="#(?:FFF7ED|FFFBEB|FEF3C7|FEF9C3|FDE68A)"/gi, 'fill="var(--svg-amber-bg)"'],
  [/fill="#(?:ECFDF5|E8F7EE|DDF3EC|BFE8D9)"/gi, 'fill="var(--svg-emerald-bg)"'],
  [/fill="#(?:F2FBD9)"/gi, 'fill="var(--svg-lime-bg)"'],
  [/fill="#(?:F5F3FF|F1EEFC|EDE4FF)"/gi, 'fill="var(--svg-violet-bg)"'],
  [/fill="#(?:E2E8F0|CBD5E1|DCE6EE)"/gi, 'fill="var(--svg-neutral-bg)"'],
  // Контуры карточек и сетки
  [/stroke="#(?:DCE6EE|E4DACB|E6DACB|CBD5E1|D8D0E3)"/gi, 'stroke="var(--svg-border)"'],
  [/stroke="#(?:FFFFFF|fff)"/gi, 'stroke="var(--svg-card)"'],
  // Тёмные шрифты и подписи → адаптивные
  [/fill="#(?:182026|2A1B3D|1E293B|222|1F1A2B)"/gi, 'fill="var(--svg-ink)"'],
  [/stroke="#(?:2A1B3D|182026|334155)"/gi, 'stroke="var(--svg-ink-soft)"'],
  [/fill="#(?:5B6770|475569|5B4C6E|4A3D5C|64748B|6B7280|5A5470|8E86A0)"/gi, 'fill="var(--svg-muted)"'],
  [/stroke="#(?:64748B|94A3B8|8A7D9A)"/gi, 'stroke="var(--svg-axis)"'],
  // Насыщенные цветные заголовки и контуры → яркие на тёмном стекле, глубокие на светлом
  [/fill="#(?:0C5E80|0369A1|0284C7|0B5553|0E7C7B|0E8B99)"/gi, 'fill="var(--svg-sky-ink)"'],
  [/stroke="#(?:0C5E80|0369A1|0284C7|1F648A|0B5553|0E7C7B|0E8B99)"/gi, 'stroke="var(--svg-sky-ink)"'],
  [/fill="#(?:9A3528|B91C1C|DC2626|D9482B|B3321C|C4382A|C4532B)"/gi, 'fill="var(--svg-coral-ink)"'],
  [/stroke="#(?:9A3528|B91C1C|DC2626|D9482B|C4382A|C4532B|C84B2A|E05545)"/gi, 'stroke="var(--svg-coral-ink)"'],
  [/fill="#(?:92400E|9A3412|B45309|78350F|7C2D12|713F12|9A6800|C2410C|5A220C)"/gi, 'fill="var(--svg-amber-ink)"'],
  [/stroke="#(?:92400E|9A3412|B45309|C98A00|CA8A04)"/gi, 'stroke="var(--svg-amber-ink)"'],
  [/fill="#(?:065F46|047857|059669|0B6B5D|0E7B68)"/gi, 'fill="var(--svg-emerald-ink)"'],
  [/stroke="#(?:065F46|047857|059669)"/gi, 'stroke="var(--svg-emerald-ink)"'],
  [/fill="#(?:3F6212|3D5A08)"/gi, 'fill="var(--svg-lime-ink)"'],
  [/stroke="#(?:3F6212|3D5A08)"/gi, 'stroke="var(--svg-lime-ink)"'],
  [/fill="#(?:5B21B6|4C1D95|4B2E83|6D28D9|6E4FA3|5B3FA8)"/gi, 'fill="var(--svg-violet-ink)"'],
  [/stroke="#(?:5B21B6|4C1D95|4B2E83|6D28D9|6E4FA3|5B3FA8|7C3AED)"/gi, 'stroke="var(--svg-violet-ink)"'],
  // Пигменты старых графиков и иллюстраций.
  [/(fill|stroke|stop-color)="#(?:8ED6F8|0EA5E9|60A5FA)"/gi, '$1="var(--clay-teal)"'],
  [/(fill|stroke|stop-color)="#(?:FFB38A|FF968A|FF9E6D|EF4444)"/gi, '$1="var(--clay-terracotta)"'],
  [/(fill|stroke|stop-color)="#(?:F59E0B|D97706|FDBA74|F97316|FCD34D|F7C948|F2B84B)"/gi, '$1="var(--clay-ochre)"'],
  [/(fill|stroke|stop-color)="#(?:10B981|34D399|C8E972)"/gi, '$1="var(--clay-sage)"'],
  [/(fill|stroke|stop-color)="#(?:C4B5FD)"/gi, '$1="var(--svg-violet-ink)"'],
]

export function themeSvgMarkup(raw: string, scopeId: string): string {
  let out = raw.trim()

  // 1. Скоупируем все id="..." и ссылки url(#...) / href="#...", чтобы 2 схемы на странице не конфликтовали
  const ids = [...out.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])
  for (const id of new Set(ids)) {
    const safe = `${scopeId}_${id}`
    out = out
      .split(`id="${id}"`).join(`id="${safe}"`)
      .split(`url(#${id})`).join(`url(#${safe})`)
      .split(`href="#${id}"`).join(`href="#${safe}"`)
  }

  // 2. Переводим цвета на адаптивные токены Cosmetic 3D Clay
  for (const [re, rep] of COLOR_TOKEN_MAP) out = out.replace(re, rep)

  out = out
    .replace(/font-family="[^"]*(?:Georgia|Playfair Display|Segoe UI|sans-serif)[^"]*"/gi, 'font-family="var(--diag-font)"')
    .replace(/font-family="monospace"/gi, 'font-family="var(--mono)"')

  const clayDefs = `
    <defs>
      <linearGradient id="${scopeId}_clay" x1="0%" y1="0%" x2="28%" y2="100%">
        <stop stop-color="var(--svg-card)"/>
        <stop offset="100%" stop-color="var(--clay-card-end)"/>
      </linearGradient>
      <filter id="${scopeId}_relief" x="-10%" y="-16%" width="120%" height="140%" color-interpolation-filters="sRGB">
        <feDropShadow dy="1.4" stdDeviation="1.25" flood-color="var(--clay-shadow-color)" flood-opacity=".24" result="shadow"/>
        <feOffset in="SourceAlpha" dy="1" result="offset"/>
        <feComposite in="SourceAlpha" in2="offset" operator="out" result="rim"/>
        <feFlood flood-color="#fff" flood-opacity="var(--svg-sheen-op)"/>
        <feComposite in2="rim" operator="in" result="highlight"/>
        <feMerge>
          <feMergeNode in="shadow"/>
          <feMergeNode in="highlight"/>
        </feMerge>
      </filter>
    </defs>`
  out = out.replace(/<svg\b((?:[^>"']|"[^"]*"|'[^']*')*)>/i, (_match, attrs: string) =>
    `<svg${attrs.replace(/\sclass="[^"]*"/i, '')} class="lg-svg">${clayDefs}`,
  )
  out = out.replace(/<rect\b[^>]*\brx="[^"]+"[^>]*>/gi, (rect) => {
    if (!/fill="var\(--svg-(?:card|[\w-]+-bg)\)"/.test(rect) || /\bfilter=/.test(rect)) return rect
    return rect
      .replace('fill="var(--svg-card)"', `fill="url(#${scopeId}_clay)"`)
      .replace(/(\/?>)$/, ` data-clay-card="" filter="url(#${scopeId}_relief)"$1`)
  })

  return out
}

export function GlassFigure({
  file,
  alt,
  caption,
}: {
  file: string
  alt: string
  caption?: string
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const [open, setOpen] = useState(false)
  const InteractiveDiagram = INTERACTIVE_DIAGRAMS.get(file)
  const meta = mediaByFile(file)
  const [rawSvg, setRawSvg] = useState<string | undefined>(() => mediaSvgRaw(file))
  const fallbackUrl = mediaUrl(file)

  useEffect(() => {
    if (InteractiveDiagram) return
    const sync = mediaSvgRaw(file)
    if (sync) {
      setRawSvg(sync)
      return
    }
    let cancelled = false
    setRawSvg(undefined)
    void loadMediaSvgRaw(file).then((loaded) => {
      if (!cancelled && loaded) setRawSvg(loaded)
    })
    return () => { cancelled = true }
  }, [file, InteractiveDiagram])

  const themedInline = useMemo(
    () => (!InteractiveDiagram && rawSvg ? themeSvgMarkup(rawSvg, `fg${uid}`) : null),
    [InteractiveDiagram, rawSvg, uid],
  )
  const modalInline = useMemo(
    () => (!InteractiveDiagram && rawSvg && open ? themeSvgMarkup(rawSvg, `lb${uid}`) : null),
    [InteractiveDiagram, rawSvg, open, uid],
  )

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  if (!InteractiveDiagram && !rawSvg && !fallbackUrl) {
    return <p className="broken">Нет файла content/media/{file}</p>
  }

  const displayAlt = meta?.alt ?? alt
  const displayCaption = caption ?? alt

  return (
    <>
      <figure className="fig glass-fig">
        {InteractiveDiagram ? (
          <InteractiveDiagram />
        ) : (
          <div
            className="glass-fig-frame"
            role="button"
            tabIndex={0}
            aria-label={`${tr('Открыть схему на весь экран:')} ${displayCaption}`}
            onClick={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setOpen(true)
              }
            }}
          >
            {themedInline ? (
              <div
                className="glass-fig-svg"
                aria-label={displayAlt}
                dangerouslySetInnerHTML={{ __html: themedInline }}
              />
            ) : (
              <img src={fallbackUrl} alt={displayAlt} loading="lazy" />
            )}
          </div>
        )}
        <figcaption>
          <span className="glass-fig-cap">{displayCaption}</span>
          <div className="fig-meta">
            <span className="credit">
              {meta ? (
                <>
                  {meta.author}. <Link to="/about">{tr('Реестр изображений')}</Link>
                </>
              ) : (
                tr('Нет записи в реестре изображений')
              )}
            </span>
            <button
              type="button"
              className="glass-fig-zoom-btn no-print"
              onClick={() => setOpen(true)}
            >
              ⤢ {tr('Увеличить')}
            </button>
          </div>
        </figcaption>
      </figure>

      {open && (
        <div
          className="lightbox-bg no-print"
          role="dialog"
          aria-modal="true"
          aria-label={displayCaption}
          onClick={() => setOpen(false)}
        >
          <div className="lightbox-card" onClick={(e) => e.stopPropagation()}>
            <div className="lightbox-head">
              <b>{meta?.title ?? displayCaption}</b>
              <button
                type="button"
                className="btn small ghost"
                onClick={() => setOpen(false)}
                aria-label={tr('Закрыть')}
              >
                ✕ {tr('Закрыть')}
              </button>
            </div>
            <div className="lightbox-body">
              {InteractiveDiagram ? (
                <InteractiveDiagram />
              ) : modalInline ? (
                <div
                  className="glass-fig-svg"
                  dangerouslySetInnerHTML={{ __html: modalInline }}
                />
              ) : (
                <img src={fallbackUrl} alt={displayAlt} />
              )}
            </div>
            {displayCaption && <p className="small muted lightbox-cap">{displayCaption}</p>}
          </div>
        </div>
      )}
    </>
  )
}
