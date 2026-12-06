import { useClaySelection, type ClayNode } from './clayNodes'

export interface ClayDecisionNode extends ClayNode {
  children?: readonly ClayDecisionNode[]
}

function includesNode(node: ClayDecisionNode, id: string | null): boolean {
  return node.id === id || Boolean(node.children?.some((child) => includesNode(child, id)))
}

export function ClayDecisionDiagram({ title, root, note }: { title: string; root: ClayDecisionNode; note?: string }) {
  const selection = useClaySelection()
  function branch(node: ClayDecisionNode) {
    const children = node.children ?? []
    return (
      <>
        <button type="button" className="clay-node" data-accent={node.accent} data-active={includesNode(node, selection.active)} {...selection.bind(node.id)}>
          <strong>{node.title}</strong><span>{node.description}</span>
        </button>
        {children.length > 0 && (
          <div className="clay-decision-branches" data-stack={children.length > 2}>
            <svg viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">
              {children.map((child, index) => {
                const x = 100 * (index + .5) / children.length
                return <path key={child.id} data-active={includesNode(child, selection.active)}
                  d={`M 50,0 C 50,12 ${x},10 ${x},24`} vectorEffect="non-scaling-stroke" />
              })}
            </svg>
            <ul>{children.map((child) => <li key={child.id} data-active={includesNode(child, selection.active)}>{branch(child)}</li>)}</ul>
          </div>
        )}
      </>
    )
  }
  return (
    <section className="clay-diagram clay-decision" aria-label={title}>
      <h3>{title}</h3>
      {branch(root)}
      {note && <p className="clay-explanation clay-diagram-note">{note}</p>}
    </section>
  )
}
