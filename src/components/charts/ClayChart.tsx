import { useId, useMemo, useState, type PointerEvent } from 'react'
import { language, tr } from '../../../shared/locale'

type Point = { x: number; y: number }
type Series = {
  id: string
  label: string
  values: readonly number[]
  valueLabels?: readonly string[]
  ranges?: readonly (readonly [number, number] | null)[]
  connect?: boolean
}
type ChartZone = { from: number; to: number; label: string; color: string }
type Axis = {
  label: string
  domain: readonly [number, number]
  ticks?: readonly number[]
  format?: (value: number) => string
  tooltipLabel?: string
  labelPosition?: 'before' | 'after'
}

const W = 420
const H = 238
const LEFT = 46
const RIGHT = W - 26
const TOP = 16
const BOTTOM = H - 28
const COLORS = ['var(--svg-sky-ink)', 'var(--svg-coral-ink)', 'var(--svg-emerald-ink)', 'var(--svg-amber-ink)']

function formatNumber(value: number, digits = 3) {
  return new Intl.NumberFormat(language === 'en' ? 'en-US' : 'ru-RU', { maximumFractionDigits: digits }).format(value)
}

function ticks(axis: Axis) {
  if (axis.ticks) return axis.ticks
  const [min, max] = axis.domain
  const estimate = (max - min) / 4
  const scale = 10 ** Math.floor(Math.log10(estimate))
  const step = [1, 2, 2.5, 5, 10].reduce((best, next) =>
    Math.abs(next - estimate / scale) < Math.abs(best - estimate / scale) ? next : best) * scale
  const first = Math.ceil(min / step)
  const last = Math.floor(max / step)
  return Array.from({ length: last - first + 1 }, (_, i) => (first + i) * step)
}

// Ограничиваем касательные соседними секущими: плато и экстремумы остаются в пределах данных.
function smoothPath(points: Point[]) {
  const [first] = points
  if (!first) return ''
  const slopes = points.slice(1).map(({ x, y }, i) => (y - points[i].y) / (x - points[i].x))
  const tangent = (i: number) => {
    const before = slopes[i - 1]
    const after = slopes[i]
    if (i === 0) return after ?? 0
    if (i === points.length - 1) return before
    return Math.sign(before) === Math.sign(after) && before !== 0 ? 2 / (1 / before + 1 / after) : 0
  }
  let path = `M ${first.x} ${first.y}`
  for (const [i, end] of points.slice(1).entries()) {
    const start = points[i]
    const dx = (end.x - start.x) / 3
    path += ` C ${start.x + dx} ${start.y + tangent(i) * dx} ${end.x - dx} ${end.y - tangent(i + 1) * dx} ${end.x} ${end.y}`
  }
  return path
}

// xValues идут по возрастанию; каждой точке x соответствует значение серии с тем же индексом.
export function ClayChart({ title, xValues, series, xAxis, yAxis, markers, reference, zones = [] }: {
  title: string
  xValues: readonly number[]
  series: readonly Series[]
  xAxis: Axis
  yAxis: Axis
  markers?: readonly number[]
  reference?: { x: number; label: string }
  zones?: readonly ChartZone[]
}) {
  const id = useId()
  const [selected, setSelected] = useState<number | null>(null)
  const index = selected === null || !xValues.length ? null : Math.min(selected, xValues.length - 1)
  const { xOf, yOf, curves } = useMemo(() => {
    const xOf = (value: number) => LEFT + (RIGHT - LEFT) * (value - xAxis.domain[0]) / (xAxis.domain[1] - xAxis.domain[0])
    const yOf = (value: number) => BOTTOM - (BOTTOM - TOP) * (value - yAxis.domain[0]) / (yAxis.domain[1] - yAxis.domain[0])
    const curves = series.map((item, i) => {
      const points = item.values.slice(0, xValues.length).map((y, j) => ({ x: xOf(xValues[j]), y: yOf(y) }))
      return { ...item, points, path: item.connect === false ? null : smoothPath(points), color: COLORS[i % COLORS.length], fill: `${id}-fill-${i}`, orb: `${id}-orb-${i}` }
    })
    return { xOf, yOf, curves }
  }, [id, series, xValues, xAxis.domain, yAxis.domain])
  const keyPoints = markers ?? (xValues.length > 1 ? [0, xValues.length - 1] : [0])
  const cursorX = index === null ? null : xOf(xValues[index])
  const xFormat = xAxis.format ?? formatNumber
  const yFormat = yAxis.format ?? formatNumber
  const tooltipX = index === null ? '' : (xAxis.format?.(xValues[index]) ?? formatNumber(xValues[index], 2))
  const tooltipLabel = xAxis.tooltipLabel ?? xAxis.label
  const tooltipY = (item: Series, index: number) => item.valueLabels?.[index] ?? yAxis.format?.(item.values[index]) ?? formatNumber(item.values[index], 2)

  function selectAt(event: PointerEvent<SVGSVGElement>) {
    if (!xValues.length) return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width * W
    const closest = xValues.reduce((best, value, i) =>
      Math.abs(xOf(value) - x) < Math.abs(xOf(xValues[best]) - x) ? i : best, 0)
    setSelected(closest)
  }

  return (
    <div className="clay-chart">
      <div className="clay-chart-label">{yAxis.label}</div>
      <div className="clay-chart-plot">
        <svg viewBox={`0 0 ${W} ${H}`} className="clay-chart-svg" role="group" aria-label={title}
          aria-describedby={`${id}-help`} tabIndex={0}
          onPointerDown={selectAt}
          onPointerMove={(event) => { if (event.pointerType !== 'touch' || event.buttons) selectAt(event) }}
          onPointerLeave={(event) => { if (event.pointerType === 'mouse') setSelected(null) }}
          onBlur={() => setSelected(null)}
          onKeyDown={(event) => {
            if (!xValues.length) return
            const keys: Record<string, number | null | undefined> = {
              ArrowLeft: Math.max(0, (index ?? 0) - 1),
              ArrowRight: Math.min(xValues.length - 1, (index ?? -1) + 1),
              Home: 0, End: xValues.length - 1, Escape: null,
            }
            const next = keys[event.key]
            if (next !== undefined) {
              if (event.key !== 'Escape') event.preventDefault()
              setSelected(next)
            }
          }}>
          <defs>
            <clipPath id={`${id}-plot`}><rect x={LEFT - 6} y={TOP - 6} width={RIGHT - LEFT + 12} height={BOTTOM - TOP + 12} /></clipPath>
            {curves.map(({ id: key, fill, orb, color }) => (
              <g key={key}>
                <linearGradient id={fill} x2="0" y2="1">
                  <stop stopColor={color} stopOpacity=".24" />
                  <stop offset="100%" stopColor={color} stopOpacity=".015" />
                </linearGradient>
                <radialGradient id={orb} cx="32%" cy="30%" r="70%">
                  <stop stopColor="#fff" />
                  <stop offset="70%" stopColor={color} />
                  <stop offset="100%" stopColor={color} />
                </radialGradient>
              </g>
            ))}
          </defs>
          {zones.map(zone => <rect key={zone.label} x={xOf(zone.from)} width={xOf(zone.to) - xOf(zone.from)} y={TOP} height={BOTTOM - TOP} fill={zone.color} opacity=".76" />)}
          {ticks(yAxis).map((value) => (
            <g key={value}>
              <line className="clay-chart-gridline" x1={LEFT} x2={RIGHT} y1={yOf(value)} y2={yOf(value)} />
              <text x={LEFT - 7} y={yOf(value)} dy=".34em" textAnchor="end">{yFormat(value)}</text>
            </g>
          ))}
          {ticks(xAxis).map((value) => (
            <g key={value}>
              <line className="clay-chart-gridline" x1={xOf(value)} x2={xOf(value)} y1={TOP} y2={BOTTOM} />
              <text x={xOf(value)} y={H - 10} textAnchor="middle">{xFormat(value)}</text>
            </g>
          ))}
          <path className="clay-chart-axis" d={`M ${LEFT} ${TOP} V ${BOTTOM} H ${RIGHT}`} />
          <g clipPath={`url(#${id}-plot)`}>
            {curves.map(({ id: key, path, points, fill }) => path && points.length > 1 && (
              <path key={key} d={`${path} L ${points[points.length - 1].x} ${BOTTOM} H ${points[0].x} Z`} fill={`url(#${fill})`} />
            ))}
            {reference && <line className="clay-chart-reference" x1={xOf(reference.x)} x2={xOf(reference.x)} y1={TOP} y2={BOTTOM} />}
            {curves.map(({ id: key, path, color, points, orb, ranges }) => (
              <g key={key} className="clay-chart-series">
                {path && <path className="clay-chart-curve" d={path} stroke={color} />}
                {ranges?.map((range, i) => range && points[i] && (
                  <line key={i} className="clay-chart-range" x1={points[i].x} x2={points[i].x} y1={yOf(range[0])} y2={yOf(range[1])} stroke={color} />
                ))}
                {keyPoints.map((point) => points[point] && (
                  <circle key={point} className="clay-chart-orb" cx={points[point].x} cy={points[point].y} r="4.3" fill={`url(#${orb})`} />
                ))}
              </g>
            ))}
            {cursorX !== null && <line className="clay-chart-cursor" x1={cursorX} x2={cursorX} y1={TOP} y2={BOTTOM} />}
            {index !== null && curves.map(({ id: key, points, orb }) => points[index] && (
              <circle key={key} className="clay-chart-orb" cx={points[index].x} cy={points[index].y} r="5.6" fill={`url(#${orb})`} />
            ))}
          </g>
        </svg>
        {index !== null && cursorX !== null && (
          <div className="clay-chart-popup" style={{ left: `clamp(0px, calc(${cursorX / W * 100}% - 7.25em), calc(100% - 14.5em))` }}>
            <strong>{xAxis.labelPosition === 'after' ? <><span>{tooltipX}</span> {tooltipLabel}</> : <>{tooltipLabel} <span>{tooltipX}</span></>}</strong>
            {curves.map((item) => item.values[index] !== undefined && (
              <div key={item.id}><i style={{ background: item.color }} />{item.label}<b>{tooltipY(item, index)}</b></div>
            ))}
          </div>
        )}
      </div>
      <div className="clay-chart-label clay-chart-x-label">{xAxis.label}</div>
      <ul className="clay-chart-legend" aria-label={title}>
        {curves.map(({ id: key, label, color }) => <li key={key}><i style={{ background: color }} />{label}</li>)}
        {zones.map(zone => <li key={zone.label}><i className="clay-chart-zone-key" style={{ background: zone.color }} />{zone.label}</li>)}
        {reference && <li><i className="clay-chart-reference-key" />{reference.label}</li>}
      </ul>
      <span id={`${id}-help`} className="sr-only">{tr('Наведите указатель, коснитесь графика или используйте стрелки, чтобы увидеть значения.')}</span>
      <span className="sr-only" aria-live="polite">
        {index !== null && `${tooltipX}. ${curves.filter((curve) => curve.values[index] !== undefined).map((curve) => `${curve.label} ${tooltipY(curve, index)}`).join('. ')}`}
      </span>
    </div>
  )
}
