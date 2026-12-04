import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { tr } from '../../../shared/locale'

type Metric = 'av' | 'iv' | 'ohv'
type RawMaterial = 'alkanes' | 'esters' | 'alcohols' | 'silicones' | 'polyols'
type NodeId = Metric | RawMaterial

const connections: { from: RawMaterial; to: Metric; start?: number; end?: number; dashed?: boolean }[] = [
  { from: 'esters', to: 'av', start: -10, end: -14 },
  { from: 'alcohols', to: 'av', start: -10, end: 14, dashed: true },
  { from: 'esters', to: 'iv', start: 10 },
  { from: 'alcohols', to: 'ohv', start: 10, end: -14 },
  { from: 'polyols', to: 'ohv', end: 14 },
]

const metrics: { id: Metric; title: string; what: string; note?: string }[] = [
  {
    id: 'av', title: 'Кислотное число',
    what: 'Свободные группы –COOH',
    note: 'Рост AV указывает на гидролиз эфира или старение масла',
  },
  {
    id: 'iv', title: 'Йодное число',
    what: 'Степень ненасыщенности (C=C)',
    note: 'Высокое IV указывает на повышенный риск окисления масла',
  },
  {
    id: 'ohv', title: 'Гидроксильное число',
    what: 'Концентрация групп –OH',
  },
]

export function CoaClassesDiagram() {
  const titleId = useId()
  const canvas = useRef<HTMLDivElement>(null)
  const [hovered, setHovered] = useState<NodeId | null>(null)
  const [focused, setFocused] = useState<NodeId | null>(null)
  const [selected, setSelected] = useState<NodeId | null>(null)
  const [wires, setWires] = useState<{ x1: number; y1: number; x2: number; y2: number; d: string }[]>([])
  const active = hovered ?? focused ?? selected
  const related = (id: NodeId) => !active || active === id || connections.some(({ from, to }) =>
    (from === active && to === id) || (to === active && from === id),
  )

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    const cards = new Map([...element.querySelectorAll<HTMLButtonElement>('[data-coa-node]')]
      .map((card) => [card.dataset.coaNode, card]))

    function layout() {
      if (!element) return
      const area = element.getBoundingClientRect()
      const horizontal = getComputedStyle(element).getPropertyValue('--coa-horizontal').trim() === '1'
      setWires(connections.map(({ from, to, start = 0, end = 0 }) => {
        const source = cards.get(from)!.getBoundingClientRect()
        const target = cards.get(to)!.getBoundingClientRect()
        const x1 = (horizontal ? source.right + 3 : source.left + source.width / 2 + start) - area.left
        const x2 = (horizontal ? target.left - 3 : target.left + target.width / 2 + end) - area.left
        const y1 = (horizontal ? source.top + source.height / 2 + start : source.bottom + 3) - area.top
        const y2 = (horizontal ? target.top + target.height / 2 + end : target.top - 3) - area.top
        const midX = (x1 + x2) / 2
        const midY = (y1 + y2) / 2
        const controls = horizontal ? `${midX},${y1} ${midX},${y2}` : `${x1},${midY} ${x2},${midY}`
        return { x1, y1, x2, y2, d: `M ${x1},${y1} C ${controls} ${x2},${y2}` }
      }))
    }

    layout()
    const observer = new ResizeObserver(layout)
    observer.observe(element)
    cards.forEach((card) => observer.observe(card))
    return () => observer.disconnect()
  }, [])

  function interaction(id: NodeId) {
    return {
      'data-coa-node': id,
      'data-dim': !related(id),
      'data-active': Boolean(active && related(id)),
      'aria-pressed': selected === id,
      onPointerEnter: (event: React.PointerEvent) => {
        if (event.pointerType === 'mouse') setHovered(id)
      },
      onPointerLeave: () => setHovered(null),
      onFocus: (event: React.FocusEvent) => {
        if (event.currentTarget.matches(':focus-visible')) setFocused(id)
      },
      onBlur: () => setFocused(null),
      onClick: () => setSelected((current) => current === id ? null : id),
    }
  }

  const materials: { id: RawMaterial; title: string; formula: ReactNode; examples: string; detail: ReactNode; badge?: string }[] = [
    {
      id: 'alkanes', title: 'Алканы',
      formula: <>
        <svg viewBox="0 0 110 24" width="92" height="20" aria-hidden="true">
          <polyline points="6,19 21,7 36,19 51,7 66,19 81,7 96,19 104,12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span>C<sub>n</sub>H<sub>2n+2</sub></span>
      </>,
      examples: 'Сквалан, вазелин', detail: tr('Изододекан · инертны'), badge: 'AV, IV, OHV ≈ 0',
    },
    {
      id: 'esters', title: 'Эфиры и масла',
      formula: <>
        <span>R–C(=O)–O–R′</span>
        <small>+ H<sub>2</sub>O →<br />R–COOH + R′–OH</small>
      </>,
      examples: 'Триглицериды (C=C)', detail: tr('CCT, IPM, эфиры'),
    },
    {
      id: 'alcohols', title: 'Спирты и кислоты',
      formula: <>
        <span className="coa-ohv">R–OH <small>({tr('спирт')})</small></span>
        <span className="coa-av">R–COOH <small>({tr('кислота')})</small></span>
      </>,
      examples: 'Цетиловый спирт (LGN)', detail: tr('и стеариновая кислота'),
    },
    {
      id: 'silicones', title: 'Силиконы',
      formula: <>
        <span>–Si(Me)<sub>2</sub>–O–Si–</span>
        <small>{tr('силоксановая цепь')}</small>
      </>,
      examples: 'Диметикон, D5', detail: tr('Низкое γ, гидрофобны'), badge: tr('вязк. cSt'),
    },
    {
      id: 'polyols', title: 'Полиолы',
      formula: <>
        <span>HO–CH<sub>2</sub>–<wbr />CH(OH)–</span>
        <small>CH<sub>2</sub>–OH ({tr('много –OH')})</small>
      </>,
      examples: 'Глицерин, гликоли', detail: <>{tr('Увлажнители')} (a<sub>w</sub> ↓)</>,
    },
  ]

  return (
    <section className="coa-diagram" aria-labelledby={titleId} onKeyDown={(event) => {
      if (event.key === 'Escape') {
        setSelected(null)
        setFocused(null)
      }
    }}>
      <header className="coa-diagram-head">
        <h3 id={titleId}>{tr('Органические классы косметического сырья и аналитические числа CoA')}</h3>
        <p>{tr('Наведите указатель или выберите карточку, чтобы подсветить связи.')}</p>
      </header>
      <div className="coa-canvas" ref={canvas}>
        <div className="coa-materials">
          {materials.map(({ id, title, formula, examples, detail, badge }, index) => (
            <button className="coa-card coa-material" key={id} type="button" {...interaction(id)}>
              <span className="coa-card-head"><strong>{tr(title)}</strong><span className="coa-orb" aria-hidden="true">{index + 1}</span></span>
              <span className="coa-chem">{formula}</span>
              <span className="coa-examples"><strong>{tr(examples)}</strong><span>{detail}</span></span>
              <span className="coa-tags">
                {badge && <span className="coa-tag">{badge}</span>}
                {connections.filter(({ from }) => from === id).map(({ to }) => (
                  <span key={to} className={`coa-tag coa-${to}`}>{to.toUpperCase()}</span>
                ))}
              </span>
            </button>
          ))}
        </div>
        <svg className="coa-wires" aria-hidden="true">
          {wires.map(({ x1, y1, x2, y2, d }, index) => {
            const { from, to, dashed } = connections[index]
            const lit = from === active || to === active
            return (
              <g key={`${from}-${to}`} className={`coa-wire coa-${to}`} data-lit={lit} data-dim={Boolean(active && !lit)}>
                <path d={d} strokeDasharray={dashed ? '5 4' : undefined} />
                {lit && <path d={d} className="coa-flow" />}
                <circle cx={x1} cy={y1} r="2.7" />
                <circle cx={x2} cy={y2} r="2.7" />
              </g>
            )
          })}
        </svg>
        <div className="coa-metrics">
          {metrics.map(({ id, title, what, note }) => (
            <button className={`coa-card coa-metric coa-${id}`} key={id} type="button" {...interaction(id)}>
              <span className="coa-card-head"><strong>{tr(title)}</strong><span className="coa-tag">{id.toUpperCase()}</span></span>
              <span className="coa-unit">{id === 'iv' ? <>{tr('г')} I<sub>2</sub> / 100 {tr('г образца')}</> : tr('мг KOH / г образца')}</span>
              <span>{tr(what)}</span>
              <small>{id === 'ohv' ? <>{tr('Жирные спирты')} C<sub>16</sub>/C<sub>18</sub> · {tr('моноглицериды')}</> : tr(note ?? '')}</small>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
