import { useId, type CSSProperties, type ReactNode } from 'react'
import { useClaySelection, type ClayAccent } from './primitives/clayNodes'

export type FigureCallout = {
  id: string
  x: number
  y: number
  title: string
  description: string
  accent: ClayAccent
  side: 'left' | 'right'
  pinOffset?: { x: number; y: number }
}

export function Annotated3DFigure({ imageSrc, title, subtitle, callouts, sideTitles, columns, legend }: {
  imageSrc: string
  title: string
  subtitle?: string
  callouts: readonly FigureCallout[]
  sideTitles?: { left: string; right: string }
  columns?: 3 | 5
  legend?: ReactNode
}) {
  const id = useId()
  const selection = useClaySelection()
  const items = callouts.map((callout, i) => ({ ...callout, number: i + 1,
    pinX: Math.max(5, Math.min(95, callout.x + (callout.pinOffset?.x ?? (callout.side === 'left' ? -5 : 5)))),
    pinY: Math.max(8, Math.min(92, callout.y + (callout.pinOffset?.y ?? (callout.y < 30 ? -6 : 4)))),
  }))
  const active = items.find((item) => item.id === selection.active)
  const groups = columns
    ? items.map(item => ({ key: item.id, heading: undefined, entries: [item] }))
    : (["left", "right"] as const).map(side => ({ key: side, heading: sideTitles?.[side], entries: items.filter(item => item.side === side) }))
  return (
    <section className="clay-diagram annotated-figure" aria-labelledby={id}>
      <h3 id={id}>{title}</h3>
      {subtitle && <p className="annotated-subtitle">{subtitle}</p>}
      <div className="annotated-stage">
        <img src={imageSrc} alt={title} />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {items.map(({ id, x, y, pinX, pinY, accent }) => (
            <g key={id} data-accent={accent} data-active={selection.active === id}>
              <path d={`M ${x} ${y} C ${pinX} ${y}, ${x} ${pinY}, ${pinX} ${pinY}`} vectorEffect="non-scaling-stroke" />
              <circle cx={x} cy={y} r=".62" />
            </g>
          ))}
        </svg>
        {items.map((item) => (
          <button key={item.id} type="button" className="clay-orb annotated-pin"
            aria-label={item.title} aria-controls={id + item.id} data-accent={item.accent} data-active={selection.active === item.id}
            style={{ '--pin-x': item.pinX + '%', '--pin-y': item.pinY + '%' } as CSSProperties}
            {...selection.bind(item.id)}>{item.number}</button>
        ))}
        {active && <span className="annotated-overlay" data-side={active.side} data-accent={active.accent} aria-hidden="true">{active.title}</span>}
      </div>
      <div className="annotated-notes" data-columns={columns}>
        {groups.map(({ key, heading, entries }) => (
          <div key={key}>
            {heading && <h4>{heading}</h4>}
            {entries.map((item) => (
              <button key={item.id} type="button" id={id + item.id} className="clay-node annotated-note"
                data-accent={item.accent} data-active={selection.active === item.id} {...selection.bind(item.id)}>
                <span className="clay-orb" aria-hidden="true">{item.number}</span>
                <strong>{item.title}</strong><span>{item.description}</span>
              </button>
            ))}
          </div>
        ))}
      </div>
      {legend && <div className="clay-explanation annotated-legend">{legend}</div>}
    </section>
  )
}
