import { useClaySelection, type ClayNode } from './clayNodes'

export function ClayPipelineDiagram({ title, steps, note }: { title: string; steps: readonly ClayNode[]; note?: string }) {
  const selection = useClaySelection()
  return (
    <section className="clay-diagram" aria-label={title}>
      <h3>{title}</h3>
      <ol className="clay-pipeline">
        {steps.map((step, index) => (
          <li key={step.id}>
            <button type="button" className="clay-node" data-accent={step.accent} data-active={selection.active === step.id} {...selection.bind(step.id)}>
              <span className="clay-orb" aria-hidden="true">{index + 1}</span>
              <strong>{step.title}</strong><span>{step.description}</span>
            </button>
            {index < steps.length - 1 && (
              <svg className="clay-connector" viewBox="0 0 22 20" aria-hidden="true">
                <path d="M 1 14 C 8 14 12 6 20 6 M 15 2 L 21 6 L 15 10" />
              </svg>
            )}
          </li>
        ))}
      </ol>
      {note && <p className="clay-explanation clay-diagram-note">{note}</p>}
    </section>
  )
}
