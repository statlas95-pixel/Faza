import type { ClayNode } from './clayNodes'

export function ClayMatrixDiagram({ title, columns, cells, note }: { title: string; columns: 2 | 3; cells: readonly ClayNode[]; note?: string }) {
  return (
    <section className="clay-diagram" aria-label={title}>
      <h3>{title}</h3>
      <ul className="clay-matrix" data-columns={columns}>
        {cells.map((cell) => (
          <li className="clay-node" data-accent={cell.accent} key={cell.id}>
            <span className="clay-orb" aria-hidden="true" />
            <strong>{cell.title}</strong><span>{cell.description}</span>
          </li>
        ))}
      </ul>
      {note && <p className="clay-explanation clay-diagram-note">{note}</p>}
    </section>
  )
}
