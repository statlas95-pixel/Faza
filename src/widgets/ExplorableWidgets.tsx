import { useId, useState } from 'react'
import { language, tr } from '../../shared/locale'
import { Slider, fmt } from '../ui'
import { SceneOrb, SceneSurfaces, scenePaint } from '../components/SceneSurfaces'

function Frame({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="widget exp-widget" aria-label={title}>
      <header><span className="wtag">{tr('Живое объяснение')}</span><h4>{title}</h4></header>
      {children}
      {note && <p className="wnote">{note}</p>}
    </section>
  )
}

/** 1. Интерактивный параметр упаковки ПАВ (CPP = v / (a₀·l_c)):
 *  крутишь площадь головки и объём хвоста → мицелла перестраивается в цилиндр, бислой LGN и обратную W/O. */
export function CppPackingWidget() {
  const id = useId()
  const en = language === 'en'
  const [a0, setA0] = useState(0.58) // нм² — площадь полярной головки
  const [tailBulk, setTailBulk] = useState(0.26) // v / l_c (нм²) — сечение гидрофобного хвоста

  const cpp = Number((tailBulk / a0).toFixed(2))
  const regime =
    cpp < 0.34
      ? 'sphere'
      : cpp < 0.52
        ? 'cylinder'
        : cpp <= 1.0
          ? 'bilayer'
          : 'inverse'

  const meta = {
    sphere: {
      ru: 'Сферические мицеллы (P < 1/3) · высокий ГЛБ · моющие ПАВ',
      en: 'Spherical micelles (P < 1/3) · high HLB · cleansing surfactants',
      color: 'var(--svg-sky-ink)', material: 'teal' as const,
    },
    cylinder: {
      ru: 'Червеобразные цилиндры (1/3 ≤ P < 1/2) · солевое загущение шампуня',
      en: 'Wormlike cylinders (1/3 ≤ P < 1/2) · salt thickening of shampoos',
      color: 'var(--svg-emerald-ink)', material: 'sage' as const,
    },
    bilayer: {
      ru: 'Ламеллярный бислой / LGN (1/2 ≤ P ≤ 1) · O/W-кремы и везикулы',
      en: 'Lamellar bilayer / LGN (1/2 ≤ P ≤ 1) · O/W creams & vesicles',
      color: 'var(--svg-violet-ink)', material: 'violet' as const,
    },
    inverse: {
      ru: 'Обратные мицеллы / W/O (P > 1) · низкий ГЛБ 3–6 · водостойкие бальзамы',
      en: 'Inverse micelles / W/O (P > 1) · low HLB 3–6 · water-resistant balms',
      color: 'var(--svg-amber-ink)', material: 'ochre' as const,
    },
  }[regime]

  const headR = Math.max(8, Math.min(22, a0 * 22))
  const tailHalfW = Math.max(4, Math.min(26, tailBulk * 52))

  return (
    <Frame
      title={tr('Параметр упаковки ПАВ (CPP): форма молекулы → тип структуры')}
      note={tr('Изменяйте площадь полярной головки a₀ (соль сжимает её за счёт экранирования) и разветвлённость хвоста v/l_c: критический параметр P = v / (a₀·l_c) диктует геометрию агрегата.')}
    >
      <div className="wgrid">
        <div>
          <Slider
            label={tr('Площадь полярной головки a₀')}
            value={a0}
            min={0.22}
            max={0.95}
            step={0.02}
            onChange={setA0}
            show={`${fmt(a0, 2)} ${tr('нм²')}`}
          />
          <Slider
            label={tr('Объём / разветвлённость хвоста (v/l_c)')}
            value={tailBulk}
            min={0.14}
            max={0.52}
            step={0.01}
            onChange={setTailBulk}
            show={`${fmt(tailBulk, 2)} ${tr('нм²')}`}
          />
          <dl className="readout">
            <div>
              <dt>CPP = v / (a₀ · l_c)</dt>
              <dd className="num" style={{ color: meta.color }}><b>{cpp.toFixed(2)}</b></dd>
            </div>
            <div>
              <dt>{tr('Самосборка')}</dt>
              <dd className="cpp-assembly">{en ? meta.en : meta.ru}</dd>
            </div>
          </dl>
        </div>

        <svg viewBox="0 0 360 190" className="exp-svg" role="img" aria-label={en ? meta.en : meta.ru}>
          <SceneSurfaces id={id} />
          <rect x="6" y="8" width="122" height="174" rx="14" fill="var(--svg-card)" stroke="var(--svg-border)" />
          <text x="67" y="26" textAnchor="middle" className="exp-cap">{tr('Молекула ПАВ')}</text>
          {/* Конус / цилиндр / обратный конус */}
          <polygon
            points={`${67 - headR},68 ${67 + headR},68 ${67 + tailHalfW},142 ${67 - tailHalfW},142`}
            fill={meta.color}
            opacity="0.16"
            stroke={meta.color}
            strokeDasharray="4 2"
          />
          <SceneOrb id={id} x={67} y={64} r={headR} material={meta.material} />
          <path d={`M67,${64 + headR} Q61,106 ${67 - tailHalfW * 0.45},142 M67,${64 + headR} Q73,106 ${67 + tailHalfW * 0.45},142`} fill="none" stroke="var(--clay-ochre)" strokeWidth="2.4" strokeLinecap="round" />
          <text x="67" y="168" textAnchor="middle" className="exp-cap num">P = {cpp.toFixed(2)}</text>

          {/* Правая часть: собираемый агрегат */}
          <rect x="138" y="8" width="216" height="174" rx="14" fill="var(--svg-sky-bg)" stroke="var(--svg-border)" />
          <text x="246" y="26" textAnchor="middle" className="exp-cap">{tr('Коллоидная структура')}</text>

          {regime === 'sphere' && (
            <g transform="translate(246,104)" className="exp-spin-slow">
              <SceneOrb id={id} x={0} y={0} r={24} material="ochre" />
              {Array.from({ length: 12 }).map((_, i) => {
                const a = (i * 2 * Math.PI) / 12
                return (
                  <g key={i}>
                    <line x1={Math.cos(a) * 10} y1={Math.sin(a) * 10} x2={Math.cos(a) * 44} y2={Math.sin(a) * 44} stroke="var(--clay-ochre)" strokeWidth="2" />
                    <SceneOrb id={id} x={Math.cos(a) * 46} y={Math.sin(a) * 46} r={6.5} />
                  </g>
                )
              })}
            </g>
          )}

          {regime === 'cylinder' && (
            <g transform="translate(160,104)">
              <rect x="0" y="-22" width="172" height="44" rx="22" fill={scenePaint(id, 'glass')} stroke="var(--clay-sage)" strokeWidth="2" />
              {Array.from({ length: 9 }).map((_, i) => {
                const x = 14 + i * 18
                return (
                  <g key={i}>
                    <line x1={x} y1="-22" x2={x} y2="-4" stroke="var(--clay-ochre)" strokeWidth="1.8" />
                    <SceneOrb id={id} x={x} y={-24} r={5.2} material="sage" />
                    <line x1={x} y1="22" x2={x} y2="4" stroke="var(--clay-ochre)" strokeWidth="1.8" />
                    <SceneOrb id={id} x={x} y={24} r={5.2} material="sage" />
                  </g>
                )
              })}
            </g>
          )}

          {regime === 'bilayer' && (
            <g transform="translate(154,66)">
              {[0, 56].map((yOff, layer) => (
                <g key={layer} transform={`translate(0, ${yOff})`}>
                  <rect x="0" y="6" width="184" height="24" rx="4" fill={scenePaint(id, 'glass')} />
                  {Array.from({ length: 11 }).map((_, i) => {
                    const x = 10 + i * 16.5
                    return (
                      <g key={i}>
                        <line x1={x} y1="6" x2={x} y2="17" stroke="var(--clay-ochre)" strokeWidth="1.6" />
                        <SceneOrb id={id} x={x} y={4} r={4.5} material="violet" />
                        <line x1={x} y1="30" x2={x} y2="19" stroke="var(--clay-ochre)" strokeWidth="1.6" />
                        <SceneOrb id={id} x={x} y={32} r={4.5} material="violet" />
                      </g>
                    )
                  })}
                </g>
              ))}
              <text x="92" y="50" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#0284C7">H₂O (LGN)</text>
            </g>
          )}

          {regime === 'inverse' && (
            <g transform="translate(246,104)">
              <rect x="-86" y="-58" width="172" height="116" rx="12" fill="var(--svg-amber-bg)" />
              <SceneOrb id={id} x={0} y={0} r={24} />
              <text x="0" y="4" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0369A1">H₂O</text>
              {Array.from({ length: 12 }).map((_, i) => {
                const a = (i * 2 * Math.PI) / 12
                return (
                  <g key={i}>
                    <line x1={Math.cos(a) * 26} y1={Math.sin(a) * 26} x2={Math.cos(a) * 52} y2={Math.sin(a) * 52} stroke="#D97706" strokeWidth="2.2" />
                    <SceneOrb id={id} x={Math.cos(a) * 24} y={Math.sin(a) * 24} r={4.8} material="ochre" />
                  </g>
                )
              })}
            </g>
          )}
        </svg>
      </div>
    </Frame>
  )
}

/** 2. Живой симулятор ККМ и солюбилизации отдушки / масла. */
export function CmcSolubilizeWidget() {
  const id = useId()
  const en = language === 'en'
  const [ratio, setRatio] = useState(1.4) // c / CMC от 0 до 4.0

  const tension = (c: number) => c < 1 ? 72 - 38 * c ** .72 : 34
  const gamma = Number(tension(ratio).toFixed(1))
  const plotY = (value: number) => 140 - (value - 20) / 60 * 124
  const curve = Array.from({ length: 41 }, (_, i) => (i ? 'L' : 'M') + (20 + i * 3.3) + ',' + plotY(tension(i / 10))).join(' ')
  const micelles = ratio >= 1 ? Math.min(8, Math.round((ratio - 0.85) * 2.5)) : 0
  const solubilizedPct = ratio < 1 ? 0 : Math.min(100, Math.round(((ratio - 1) / 2.2) * 100))
  const clear = solubilizedPct >= 85
  const surfaceMonomers = Math.min(12, Math.max(1, Math.round(Math.min(1, ratio) * 12)))

  return (
    <Frame
      title={tr('ККМ и солюбилизация: как мицеллы «проглатывают» отдушку')}
      note={tr('Ниже 1× ККМ мономеры ПАВ заполняют поверхность раздела и роняют поверхностное натяжение γ. Выше ККМ γ выходит на плато, а в объёме собираются мицеллы, делающие раствор отдушки прозрачным.')}
    >
      <div className="wgrid">
        <div>
          <Slider
            label={tr('Концентрация ПАВ (c / ККМ)')}
            value={ratio}
            min={0.1}
            max={4.0}
            step={0.1}
            onChange={setRatio}
            show={`${fmt(ratio, 2)}× ${tr('ККМ')}`}
          />
          <dl className="readout">
            <div>
              <dt>{tr('Поверхностное натяжение γ')}</dt>
              <dd className="num"><b>{gamma}</b> <small>{tr('мН/м')}</small></dd>
            </div>
            <div>
              <dt>{tr('Солюбилизировано отдушки')}</dt>
              <dd className="num"><b>{solubilizedPct} %</b></dd>
            </div>
            <div>
              <dt>{tr('Внешний вид раствора')}</dt>
              <dd><b>{clear ? (en ? 'Crystal clear' : 'Прозрачный') : ratio >= 1 ? (en ? 'Opalescent' : 'Опалесцирующий') : (en ? 'Cloudy emulsion haze' : 'Мутная взвесь масла')}</b></dd>
            </div>
          </dl>
        </div>

        <svg viewBox="0 0 360 190" className="exp-svg" role="img" aria-label={tr('Симулятор ККМ и солюбилизации')}>
          <SceneSurfaces id={id} />
          <rect
            x="16"
            y="38"
            width="160"
            height="136"
            rx="14"
            fill={clear ? scenePaint(id, 'glass') : ratio >= 1 ? 'var(--svg-neutral-bg)' : 'var(--svg-amber-bg)'}
            stroke="var(--clay-teal)"
            strokeWidth="2"
          />
          {/* Поверхностный монослой ПАВ */}
          {Array.from({ length: surfaceMonomers }).map((_, i) => {
            const x = 28 + i * 12
            return (
              <g key={`sm-${i}`}>
                <line x1={x} y1="24" x2={x} y2="39" stroke="var(--clay-ochre)" strokeWidth="1.8" />
                <SceneOrb id={id} x={x} y={40} r={3.6} />
              </g>
            )
          })}
          {/* Несолюбилизированные капли масла (исчезают выше ККМ) */}
          {solubilizedPct < 90 && (
            <g opacity={(100 - solubilizedPct) / 100}>
              <SceneOrb id={id} x={64} y={96} r={10} material="ochre" />
              <SceneOrb id={id} x={128} y={116} r={9} material="ochre" />
              <SceneOrb id={id} x={88} y={144} r={8} material="ochre" />
            </g>
          )}
          {/* Мицеллы с ядром масла внутри */}
          {Array.from({ length: micelles }).map((_, i) => {
            const cx = 46 + (i % 3) * 48
            const cy = 76 + Math.floor(i / 3) * 44
            return (
              <g key={`mc-${i}`} transform={`translate(${cx},${cy})`} className="rx-float">
                <SceneOrb id={id} x={0} y={0} r={7} material="ochre" />
                {Array.from({ length: 8 }, (_, j) => <SceneOrb key={j} id={id} x={14 * Math.cos(j * Math.PI / 4)} y={14 * Math.sin(j * Math.PI / 4)} r={3.25} />)}
              </g>
            )
          })}
          <text x="96" y="186" textAnchor="middle" className="exp-cap">
            {ratio < 1 ? tr('Ниже ККМ') : tr('Выше ККМ (мицеллы)')}
          </text>

          {/* График γ(c/ККМ) справа */}
          <g transform="translate(194,20)">
            <line x1="20" y1="12" x2="20" y2="140" stroke="currentColor" opacity="0.4" />
            <line x1="20" y1="140" x2="156" y2="140" stroke="currentColor" opacity="0.4" />
            <line x1="54" y1="12" x2="54" y2="140" stroke="#F97316" strokeDasharray="4 3" opacity="0.7" />
            <text x="54" y="10" textAnchor="middle" fontSize="9" fontWeight="700" fill="#F97316">{tr('ККМ')}</text>
            <path d={curve} fill="none" stroke="var(--svg-sky-ink)" strokeWidth="2.4" />
            <SceneOrb id={id} x={20 + (ratio / 4) * 132} y={plotY(gamma)} r={5.5} material="terracotta" />
            <text x="88" y="158" textAnchor="middle" className="exp-cap">c / {tr('ККМ')}</text>
            <text x="12" y="80" textAnchor="middle" transform="rotate(-90 12 80)" className="exp-cap">γ, {tr('мН/м')}</text>
          </g>
        </svg>
      </div>
    </Frame>
  )
}

/** 3. Интерактивная тепловая карта рубашки реактора и скребков. */
export function JacketHeatmapWidget() {
  const id = useId()
  const [visPas, setVisPas] = useState(12)
  const [scraperRpm, setScraperRpm] = useState(22)
  const [coolantC, setCoolantC] = useState(14)

  // Толщина холодного пристеночного слоя (мм): растёт с вязкостью, счищается скребками
  const crustMm = Number(Math.max(1.2, Math.min(26, (visPas * 1.15) / (0.6 + scraperRpm * 0.14))).toFixed(1))
  // Эффективный коэффициент теплопередачи U, Вт/(м²·К)
  const uCoeff = Math.round(Math.max(45, Math.min(480, 520 / (1 + crustMm * 0.34))))
  // Оценка времени охлаждения 500 кг крема 75 -> 35 °C
  const dTln = Math.max(8, (75 - 35) / Math.log(Math.max(1.2, (75 - coolantC) / Math.max(4, 35 - coolantC))))
  const coolMin = Math.round((500 * 3800 * 40) / (uCoeff * 2.8 * dTln * 60))

  const crustPx = Math.min(28, Math.max(4, crustMm * 1.1))

  return (
    <Frame
      title={tr('Тепловая карта рубашки реактора: пристеночный слой и скребки')}
      note={tr('Высоковязкий крем застывает у холодной стенки в изолирующую «шубу». Якорная мешалка со скребками срезает этот слой, в разы поднимая теплопередачу U и ускоряя охлаждение партии.')}
    >
      <div className="wgrid">
        <div>
          <Slider label={tr('Вязкость продукта у стенки')} value={visPas} min={1} max={35} step={1} onChange={setVisPas} show={`${visPas} ${tr('Па·с')}`} />
          <Slider label={tr('Скорость скребков (якорь)')} value={scraperRpm} min={0} max={45} step={1} onChange={setScraperRpm} show={`${scraperRpm} ${tr('об/мин')}`} />
          <Slider label={tr('Температура хладагента')} value={coolantC} min={5} max={25} step={1} onChange={setCoolantC} show={`${coolantC} °C`} />
          <dl className="readout">
            <div>
              <dt>{tr('Холодный пристеночный слой')}</dt>
              <dd className="num"><b>{crustMm}</b> <small>{tr('мм')}</small></dd>
            </div>
            <div>
              <dt>{tr('Теплопередача U · охлаждение 500 кг')}</dt>
              <dd className="num"><b>{uCoeff}</b> <small>{tr('Вт/(м²·К)')} · ~{coolMin} {tr('мин')}</small></dd>
            </div>
          </dl>
        </div>

        <svg viewBox="0 0 240 200" className="exp-svg" role="img" aria-label={tr('Тепловая карта сечения реактора')}>
          <SceneSurfaces id={id} />
          <defs>
            <radialGradient id={id + '-heat'} cx="44%" cy="39%" r="63%">
              <stop stopColor="#D98952" /><stop offset="56%" stopColor="#EAB878" />
              <stop offset={Math.max(.55, (72 - crustPx) / 72)} stopColor="#86B9BD" />
              <stop offset="100%" stopColor="var(--clay-teal)" />
            </radialGradient>
            <radialGradient id={id + '-core'} cx="36%" cy="30%" r="75%">
              <stop stopColor="#FFF1BC" /><stop offset="100%" stopColor="#BD6648" />
            </radialGradient>
          </defs>
          {/* Рубашка охлаждения */}
          <circle cx="120" cy="96" r="82" fill={scenePaint(id, 'glass')} stroke="var(--clay-teal)" strokeWidth="3" />
          {/* Холодная пристеночная «шуба» продукта */}
          <circle cx="120" cy="96" r="72" fill={'url(#' + id + '-heat)'} />
          {/* Горячее ядро массы */}
          <circle cx="120" cy="96" r={Math.max(36, 72 - crustPx)} fill={'url(#' + id + '-core)'} opacity=".44" />
          {/* Якорные скребки */}
          <g className="exp-jacket-scraper" data-running={scraperRpm > 0}>
            <line x1="52" y1="96" x2="188" y2="96" stroke="var(--svg-ink)" strokeWidth="4" strokeLinecap="round" />
            <rect x="49" y="86" width="6" height="20" rx="2" fill="var(--svg-card)" stroke="var(--svg-ink)" strokeWidth="1.5" />
            <rect x="185" y="86" width="6" height="20" rx="2" fill="var(--svg-card)" stroke="var(--svg-ink)" strokeWidth="1.5" />
            <circle cx="120" cy="96" r="7" fill="var(--svg-ink)" />
          </g>
          <text x="120" y="192" textAnchor="middle" className="exp-cap">
            {tr('Ядро 72 °C')} · {tr('Слой')} {crustMm} {tr('мм')} · {tr('Рубашка')} {coolantC} °C
          </text>
        </svg>
      </div>
    </Frame>
  )
}

/** 4. Смачивание порошков и краевой угол Юнга (θ). */
export function WettingContactWidget() {
  const id = useId()
  const en = language === 'en'
  const [theta, setTheta] = useState(55) // градусы 15..135

  const rad = (theta * Math.PI) / 180
  const cosT = Number(Math.cos(rad).toFixed(2))
  const spreads = theta < 90
  // Аппроксимация профиля капли на поверхности порошка
  const baseHalf = Math.max(18, 68 - (theta - 15) * 0.42)
  const apexH = Math.max(12, 10 + (theta / 135) * 62)
  const drop = `M${160 - baseHalf},122 C${160 - baseHalf * .93},${122 - apexH} ${160 + baseHalf * .70},${122 - apexH * 1.5} ${160 + baseHalf},122 Z`

  return (
    <Frame
      title={tr('Смачивание порошка и краевой угол Юнга (θ)')}
      note={tr('При θ < 90° (cos θ > 0) жидкость сама втягивается в капилляры между частицами порошка (уравнение Уошбёрна). При θ > 90° порошок плавает «комком» на поверхности и требует смачивателя или гликоля.')}
    >
      <div className="wgrid">
        <div>
          <Slider label={tr('Краевой угол смачивания θ')} value={theta} min={15} max={135} step={5} onChange={setTheta} show={`${theta}°`} />
          <dl className="readout">
            <div>
              <dt>cos θ ({tr('движущая сила капилляров')})</dt>
              <dd className="num" style={{ color: spreads ? 'var(--svg-emerald-ink)' : 'var(--svg-coral-ink)' }}><b>{cosT > 0 ? `+${cosT}` : cosT}</b></dd>
            </div>
            <div>
              <dt>{tr('Поведение порошка / пигмента')}</dt>
              <dd><b>{spreads ? (en ? 'Spontaneous wetting & immersion' : 'Самопроизвольное смачивание и пропитка') : (en ? 'Non-wetting — clumps float on surface!' : 'Не смачивается — комки плавают сверху!')}</b></dd>
            </div>
          </dl>
        </div>

        <svg viewBox="0 0 320 170" className="exp-svg" role="img" aria-label={`θ = ${theta}°`}>
          <SceneSurfaces id={id} />
          <defs><clipPath id={id + '-drop'}><path d={drop} /></clipPath></defs>
          <rect x="20" y="122" width="280" height="32" rx="8" fill="var(--svg-neutral-bg)" stroke="var(--svg-border)" />
          {Array.from({ length: 14 }).map((_, i) => (
            <circle key={i} cx={36 + i * 19} cy={138} r="5" fill={scenePaint(id, 'sage')} opacity=".78" />
          ))}
          {/* Капля жидкости */}
          <path
            d={drop}
            fill={scenePaint(id, spreads ? 'teal' : 'ochre')}
            stroke={spreads ? 'var(--clay-teal)' : 'var(--clay-ochre)'}
            strokeWidth="2.4"
          />
          <ellipse cx={160 - baseHalf * .27} cy={122 - apexH * .65} rx={baseHalf * .35} ry={apexH * .12} fill="#fff" opacity=".48" clipPath={'url(#' + id + '-drop)'} />
          {spreads && (
            <path d="M160,124 L160,148" stroke="#059669" strokeWidth="2.4" strokeDasharray="3 2" />
          )}
          <text x="160" y="28" textAnchor="middle" className="exp-cap num">
            θ = {theta}° · cos θ = {cosT}
          </text>
        </svg>
      </div>
    </Frame>
  )
}
