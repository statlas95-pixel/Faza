import { useEffect, useId, useState } from 'react'
import { tr } from '../../../shared/locale'
import { SphereGradient } from '../SphereGradient'

const CENTER = 180
const FILM_Y = 108
const CYCLE = 8
const INITIAL_TIME = 3
const HEAD = [[0, '#EFFCFD'], [35, '#A7D3D6'], [84, '#437B83'], [100, '#26545D']] as const
const OIL = [[0, '#FFF2C9'], [34, '#E9B969'], [85, '#BB742D'], [100, '#7A4320']] as const
const SILICA = [[0, '#FFFFFF'], [46, '#E5DCCC'], [100, '#7E746C']] as const
const OUTER_HEADS = [54, 73, 92, 111, 130, 149, 161]
const GRAINS = [[-13, 0, 4], [-7, -9, 3], [-5, 11, 4], [6, 6, 3], [12, -6, 4], [6, -11, 2.5]]

function ramp(value: number, start: number, end: number) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

function edge(x: number, depth: number, side: number) {
  return FILM_Y + side * (24 - depth * Math.exp(-((x - CENTER) ** 2) / 1800))
}

function filmPath(left: number, right: number, depth: number) {
  const top = (x: number) => edge(x, depth, -1)
  const bottom = (x: number) => edge(x, depth, 1)
  const xs = Array.from({ length: 21 }, (_, i) => left + (right - left) * i / 20)
  return `M ${xs.map((x) => `${x},${top(x)}`).join(' L ')}
    Q ${right + 16},${FILM_Y} ${right},${bottom(right)}
    L ${xs.reverse().map((x) => `${x},${bottom(x)}`).join(' L ')}
    Q ${left - 16},${FILM_Y} ${left},${top(left)} Z`
}

function Film({ left, right, depth, heads, id }: {
  left: number; right: number; depth: number; heads: number[]; id: string
}) {
  const path = filmPath(left, right, depth)
  return (
    <g>
      <path className="foam-film-depth" d={path} transform="translate(2 7)" />
      <path className="foam-film-face" d={path} fill={`url(#${id}-water)`} />
      <path d={path} className="foam-film-shine" transform="translate(0 2)" />
      {heads.flatMap((x, i) => [-1, 1].map((side) => (
        <g key={`${i}-${side}`} transform={`translate(${x} ${edge(x, depth, side)})`}>
          <path className="foam-tail" d={`M 0 0 q ${i % 2 ? 5 : -5} ${side * 6} ${i % 2 ? 2 : -2} ${side * 12}`} />
          <circle r="4.4" fill={`url(#${id}-head)`} className="foam-head" />
        </g>
      )))}
    </g>
  )
}

function Lamella({ rupture, elapsed }: { rupture?: boolean; elapsed: number }) {
  const id = useId()
  const phase = (elapsed % CYCLE) / CYCLE
  const repair = (1 - Math.cos(phase * Math.PI * 2)) / 2
  const entry = ramp(phase, .04, .34)
  const bridge = ramp(phase, .28, .5)
  const tear = ramp(phase, .54, .90)
  const fade = 1 - ramp(phase, .91, 1)
  const gap = tear * 64
  const depth = rupture ? 8 + 7 * bridge : 3 + (1 - repair) * 16
  const leftHeads = OUTER_HEADS.map((x, i) => x + repair * i * 1.7)

  return (
    <svg className={rupture ? 'foam-svg foam-rupture' : 'foam-svg foam-repair'} viewBox="0 0 360 184" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-water`} x2="0" y2="1">
          <stop stopColor="var(--foam-water-top)" stopOpacity=".88" />
          <stop offset="40%" stopColor="var(--foam-water-mid)" stopOpacity=".5" />
          <stop offset="100%" stopColor="var(--foam-water-bottom)" stopOpacity=".83" />
        </linearGradient>
        <SphereGradient id={`${id}-head`} stops={HEAD} />
        <SphereGradient id={`${id}-oil`} stops={OIL} />
        <SphereGradient id={`${id}-silica`} stops={SILICA} />
      </defs>
      <ellipse cx={CENTER} cy="146" rx="138" ry="13" fill="var(--foam-water-bottom)" opacity=".12" />
      <g opacity={rupture ? fade : 1}>
        {rupture && gap > 1 ? (
          <>
            <Film left={38} right={CENTER - gap} depth={depth} id={id}
              heads={OUTER_HEADS.map((x) => 38 + (x - 38) * (142 - gap) / 142)} />
            <Film left={CENTER + gap} right={322} depth={depth} id={id}
              heads={OUTER_HEADS.map((x) => 322 - (x - 38) * (142 - gap) / 142)} />
          </>
        ) : (
          <Film left={38} right={322} depth={depth} id={id}
            heads={rupture ? [...OUTER_HEADS, ...OUTER_HEADS.map((x) => 360 - x)]
              : [...leftHeads, ...leftHeads.map((x) => 360 - x)]} />
        )}
        {!rupture && (
          <g opacity={.65 * Math.sin(phase * Math.PI) * (1 - ramp(phase, .53, .81))}>
            {[96, 108, 120].flatMap((y, i) => [1, -1].map((side) => {
              const start = 90 + 13 * i
              const end = 171 - 5 * i
              const x = start + (end - start) * ((phase * 4 + i / 6) % 1)
              return (
                <g key={`${y}-${side}`} transform={side === 1 ? undefined : 'translate(360 0) scale(-1 1)'}>
                  <path className="foam-current" d={`M ${start} ${y} Q 127 ${FILM_Y} ${end} ${FILM_Y} m -6 -3 6 3 -6 3`} />
                  <circle className="foam-water-particle" cx={x} cy={FILM_Y + (y - FILM_Y) * .4} r="2.1" />
                </g>
              )
            }))}
          </g>
        )}
        {rupture && (
          <g transform={`translate(${CENTER} ${31 + 76 * entry + 53 * tear}) scale(${1 - .36 * tear})`}>
            <ellipse rx={24 - 7 * bridge} ry={18 + 7 * bridge} fill={`url(#${id}-oil)`} className="foam-oil-rim" />
            <ellipse cx="-7" cy="-10" rx="10" ry="4" transform="rotate(-21)" fill="#fff6d4" opacity=".66" />
            {GRAINS.map(([x, y, r]) => <circle key={x + ':' + y} cx={x} cy={y} r={r} fill={`url(#${id}-silica)`} />)}
          </g>
        )}
      </g>
    </svg>
  )
}

export function FoamMarangoniScene() {
  const titleId = useId()
  const [manual, setManual] = useState<boolean | null>(null)
  const [reduced, setReduced] = useState(() =>
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [elapsed, setElapsed] = useState(INITIAL_TIME)
  const playing = manual ?? !reduced

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => {
      setReduced(media.matches)
      setManual(null)
    }
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (!playing) return
    let previous = performance.now()
    let frame: number
    function animate(now: number) {
      setElapsed((time) => (time + Math.min(50, now - previous) / 1000) % CYCLE)
      previous = now
      frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [playing])

  return (
    <section className="foam-marangoni" aria-labelledby={titleId}>
      <header className="foam-marangoni-head">
        <h3 id={titleId}>{tr('Плёнка пены и действие пеногасителя')}</h3>
        <button className="btn small" type="button" onClick={() => setManual(!playing)}>
          {playing ? tr('⏸ Пауза анимации') : tr('▶ Запустить анимацию')}
        </button>
      </header>
      <div className="foam-tiles">
        <div className="foam-tile">
          <h4>{tr('Эффект Марангони восстанавливает плёнку')}</h4>
          <Lamella elapsed={(elapsed + 6) % CYCLE} />
          <p>{tr('При растяжении в центре меньше ПАВ и выше поверхностное натяжение. Поток вдоль поверхности возвращает жидкость в утончённый участок.')}</p>
        </div>
        <div className="foam-tile">
          <h4>{tr('Капля пеногасителя разрывает плёнку')}</h4>
          <Lamella elapsed={elapsed} rupture />
          <div className="foam-droplet-key"><i />{tr('Гидрофобная капля · SiO₂ + масло')}</div>
          <p>{tr('Капля входит в ламеллу, образует мостик между её поверхностями, и края плёнки расходятся.')}</p>
        </div>
      </div>
    </section>
  )
}
