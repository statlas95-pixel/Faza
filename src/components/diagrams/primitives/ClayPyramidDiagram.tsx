import { useId, type CSSProperties } from 'react'
import { useClaySelection, type ClayNode } from './clayNodes'

export function ClayPyramidDiagram({ title, levels, note }: { title: string; levels: readonly ClayNode[]; note?: string }) {
  const id = useId()
  const selection = useClaySelection()
  const active = levels.find(({ id }) => id === selection.active) ?? levels[0]
  return (
    <section className="clay-diagram" aria-label={title}>
      <h3>{title}</h3>
      <ol className="clay-pyramid">
        {levels.map((level, index) => (
          <li key={level.id} style={{ '--level-width': (65 + 35 * index / Math.max(1, levels.length - 1)) + '%' } as CSSProperties}>
            <button className="clay-node" type="button" data-accent={level.accent} data-active={active?.id === level.id}
              aria-controls={id} {...selection.bind(level.id)}>
              <span className="clay-orb" aria-hidden="true">{index + 1}</span><strong>{level.title}</strong>
            </button>
          </li>
        ))}
      </ol>
      {active && <div className="clay-explanation" id={id} data-accent={active.accent} aria-live="polite">
        <strong>{active.title}</strong><div>{active.description}</div>
      </div>}
      {note && <p className="clay-explanation clay-diagram-note">{note}</p>}
    </section>
  )
}
