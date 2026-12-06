import { useEffect, useId, useState, type ReactNode } from 'react'
import { tr } from '../../shared/locale'
import { fibonacciSphere, MICRO3D_MODELS, projectPoint3D, type Micro3DId } from '../../shared/micro3d'
import type { ReactionDefinition, ReactionSimulationResult } from '../../shared/reactions-sim'
import { SceneOrb, SceneSurfaces, scenePaint, type SceneMaterial } from './SceneSurfaces'

type SceneProps = {
  id: string
  time: number
  params: Record<string, number>
  sim: ReactionSimulationResult
}
const SHELL_POINTS = fibonacciSphere(28)

function useSceneTime(playing: boolean) {
  const [time, setTime] = useState(0)
  const [reduced, setReduced] = useState(() =>
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(media.matches)
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])
  useEffect(() => {
    if (!playing || reduced) return
    let last = performance.now()
    let frame: number
    function step(now: number) {
      const dt = Math.min(now - last, 40) / 1000
      last = now
      setTime((t) => t + dt)
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [playing, reduced])
  return time
}

function Legend({ items }: { items: [SceneMaterial, string][] }) {
  return <ul className="depth-legend">{items.map(([tone, text]) => <li key={text} data-tone={tone}><i />{text}</li>)}</ul>
}

function Stage({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <svg className="rx-scene-svg depth-svg" viewBox="0 0 420 225" role="img" aria-label={title}>
      <SceneSurfaces id={id} />
      <ellipse className="depth-ground" cx="210" cy="193" rx="160" ry="17" />
      {children}
    </svg>
  )
}

function Carbomer({ id, time, params, sim }: SceneProps) {
  const spread = .32 + .68 * sim.progressRatio
  const layers = [-1, 0, 1].map((row) => Array.from({ length: 13 }, (_, i) => {
    const theta = i * .94 + row * 2 + time * .8
    return projectPoint3D({
      x: (i - 6) * 23 * spread, y: row * (17 + 31 * spread) + Math.sin(theta) * (12 + 10 * (1 - spread)),
      z: Math.cos(theta) * 28 + row * 19,
    }, -.15 + Math.sin(time * .4) * .16, Math.sin(time * .45) * .14, 1.08, 210, 111)
  }))
  const ionCount = Math.round(14 * Math.max(sim.shieldingRatio, (params.saltPct ?? 0) / 2.5))
  return <>
    {layers[0].filter((_, i) => i % 3 === 2).map((point, i) => {
      const other = layers[2][i * 3 + 2]
      return <path className="depth-link" key={i} d={`M ${point.sx},${point.sy} Q ${(point.sx + other.sx) / 2 + 25},110 ${other.sx},${other.sy}`} />
    })}
    {layers.map((points, row) => {
      const d = points.map((p, i) => (i === 0 ? 'M ' : ' L ') + p.sx + ',' + p.sy).join('')
      return <g key={row}>
        <path d={d} className="depth-pipe" />
        <path d={d} className="depth-pipe-glint" />
        {points.filter((_, i) => i % 3 === 1).map(({ sx, sy, scale }, i) =>
          <SceneOrb key={i} id={id} x={sx} y={sy} r={(5 + spread * 6) * scale} material="teal" label={spread > .49 ? '−' : undefined} />)}
      </g>
    })}
    {Array.from({ length: ionCount }, (_, i) => {
      const angle = i * 2.4 + time * .35
      const x = 210 + Math.cos(angle) * (80 + i * 3)
      const y = 110 + Math.sin(angle) * (26 + i * 2)
      return <g key={i}>
        <circle cx={x} cy={y} r="14" fill="var(--clay-ochre)" opacity=".17" />
        <SceneOrb id={id} x={x} y={y} r={10} material="ochre" label="Na⁺" />
      </g>
    })}
  </>
}

function Molecule({ id, model, time, x, y, zoom }: {
  id: string; model: Micro3DId; time: number; x: number; y: number; zoom: number
}) {
  const structure = MICRO3D_MODELS.find((item) => item.id === model)
  if (!structure) return null
  const points = structure.nodes.map((node) => ({ ...node,
    ...projectPoint3D(node, .23, time * .42, zoom, x, y),
  }))
  const byId = new Map(points.map((point) => [point.id, point]))
  return <g>
    {structure.edges.map(({ from, to }, i) => {
      const a = byId.get(from)!
      const b = byId.get(to)!
      return <line key={i} className="depth-bond" x1={a.sx} y1={a.sy} x2={b.sx} y2={b.sy} />
    })}
    {points.sort((a, b) => a.depth - b.depth).map((point) => (
      <SceneOrb key={point.id} id={id} x={point.sx} y={point.sy} r={Math.max(3, point.r * point.scale)}
        material={point.label === 'O' ? 'terracotta' : point.label === 'N' ? 'teal' : 'sage'} />
    ))}
  </g>
}

function Peroxidation({ id, time, params, sim }: SceneProps) {
  const captured = Math.min(1, (params.edtaPct ?? 0) / .1)
  const vitamin = Math.min(1, (params.tocopherolPct ?? 0) / .2)
  const atoms = Array.from({ length: 12 }, (_, i) => [37 + i * 30, 126 + (i % 2 ? 13 : -11) + Math.sin(i * .6 + time) * 7])
  const ironX = 147 - captured * 68
  const ironY = 80 - captured * 23 + Math.sin(time * 1.4) * 4
  const radicalX = 145 + (Math.sin(time * (.65 + sim.progressRatio)) + 1) * (102 - vitamin * 22)
  return <>
    {atoms.slice(1).map(([x, y], i) => <g key={i}>
      <line className="depth-bond" x1={atoms[i][0]} y1={atoms[i][1]} x2={x} y2={y} />
      {(i === 3 || i === 6 || (i === 9 && (params.pufaPct ?? 0) >= 50)) &&
        <line className="depth-bond depth-double" x1={atoms[i][0]} y1={atoms[i][1] + 6} x2={x} y2={y + 6} />}
    </g>)}
    {atoms.map(([x, y], i) => <SceneOrb key={i} id={id} x={x} y={y} r={8 + (i % 2)} material="sage" />)}
    {captured > 0 && <g transform={`translate(${ironX} ${ironY}) rotate(${time * 32})`} opacity={captured}>
      {[-45, 45, 90].map((angle) => <ellipse key={angle} rx="28" ry="15" className="depth-cage" transform={`rotate(${angle})`} />)}
      {[-1, 1].map((k) => <SceneOrb key={k} id={id} x={24 * k} y={0} r={5} material="teal" />)}
    </g>}
    <SceneOrb id={id} x={ironX} y={ironY} r={14} material="terracotta" label="Fe²⁺" />
    <g opacity={.54 + .4 * Math.abs(Math.sin(time * 3.2))}>
      <circle cx={radicalX} cy="166" r="24" fill="var(--clay-terracotta)" opacity=".19" />
      <SceneOrb id={id} x={radicalX} y={166} r={16} material="terracotta" label="LOO•" />
    </g>
    {vitamin > 0 && <g transform={`translate(${345 - 45 * vitamin + Math.sin(time * .8) * 5} 56)`} opacity={.38 + .62 * vitamin}>
      <path d="M-27,4 L-17,-10 L0,-10 L8,4 L0,17 L-17,17 Z M8,4 L19,-8 L30,1 L44,-11" className="depth-bond" />
      <SceneOrb id={id} x={-17} y={-10} r={8} material="violet" />
      <SceneOrb id={id} x={0} y={4} r={13} material="violet" label="E" />
      <SceneOrb id={id} x={30} y={1} r={6} material="violet" />
      <path className="depth-cage" d={`M 0 22 Q -10 72 ${radicalX - (345 - 45 * vitamin)} 101`} strokeDasharray="3 5" opacity=".7" />
    </g>}
  </>
}

function Hydrolysis({ id, time, params, sim }: SceneProps) {
  const ph = params.initialPh ?? 6
  const outside = ph < 4.6 || ph > 7 || sim.collapseRatio > .5
  const temperature = (params.tempC ?? 40) - 20
  const ion = ph < 5 ? 'H⁺' : ph > 7 ? 'OH⁻' : 'H₂O'
  const attack = (Math.sin(time * (.9 + temperature / 24)) + 1) / 2
  return <>
    <g transform={`translate(103 ${106 + Math.sin(time) * 4})`}>
      <path d="M-28,20 L0,0 L29,20 M-3,-4 L-3,-32 M3,-4 L3,-32" className="depth-bond" />
      <SceneOrb id={id} x={0} y={-32} r={12} material="terracotta" label="O" />
      <SceneOrb id={id} x={-29} y={21} r={13} material="teal" label="NH₂" />
      <SceneOrb id={id} x={29} y={21} r={13} material="teal" label="NH₂" />
      <SceneOrb id={id} x={0} y={0} r={13} material="sage" label="C" />
    </g>
    <Molecule id={id} model="niacinamide" x={303} y={111} zoom={.76} time={time} />
    {[0, 1, 2].map((i) => {
      const x = 210 + (i - 1) * (24 + attack * (outside ? 38 : 7))
      return <SceneOrb key={i} id={id} x={x} y={43 + attack * 40 + (i % 2) * 12} r={13} label={i === 1 ? 'H₂O' : ion} />
    })}
    {outside
      ? <g opacity={.54 + .46 * attack}>
          <SceneOrb id={id} x={135 + attack * 14} y={175} r={16} material="ochre" label="NH₃" darkLabel />
          <SceneOrb id={id} x={275 + attack * 11} y={177} r={17} material="terracotta" />
          <text x="277" y="177" dominantBaseline="central" textAnchor="middle" className="depth-formula" data-dark-ink="true">–COOH</text>
        </g>
      : <path d="M39,146 Q47,182 210,183 Q367,181 381,146" fill="none" className="depth-cage" opacity={.3 + .65 * sim.shieldingRatio} />}
  </>
}

function Oxidation({ id, time, params, sim, dark }: SceneProps & { dark: boolean }) {
  const oxygen = Math.max(1, Math.ceil((params.oxygenPct ?? 20) / 14))
  const protection = (params.ferulicSynergy ?? 0) / 100
  const glow = (.4 + Math.abs(Math.sin(time * 1.6)) * .45) * (dark ? .13 : 1)
  return <>
    <g className="depth-rays" opacity={glow}>
      {[76, 141, 215, 278, 342].map((x, i) =>
        <path key={x} d={`M ${x} 13 Q ${x - 16} 42 ${x - 5 + Math.sin(time + i) * 8} ${dark ? 47 : 86}`} />)}
      <text x="370" y="26" className="depth-formula">hν</text>
    </g>
    <Molecule id={id} model="ascorbic" x={126} y={108} zoom={.74} time={time * (1 + sim.progressRatio)} />
    <Molecule id={id} model="retinol" x={298} y={124} zoom={.62} time={-time * .78} />
    {Array.from({ length: oxygen }, (_, i) => {
      const x = 35 + i * (354 / Math.max(1, oxygen - 1)) + Math.sin(time * .8 + i) * 7
      const y = 174 - (i % 3) * 18 + Math.cos(time + i) * 9
      return <SceneOrb key={i} id={id} x={x} y={y} r={12} label="O₂" material="terracotta" />
    })}
    {(protection > 0 || dark) && <path d="M45 172 C43 15 377 15 375 172 Q212 207 45 172Z"
      fill={dark ? 'var(--svg-amber-bg)' : scenePaint(id, 'glass')} fillOpacity={dark ? .4 : protection * .24}
      stroke={dark ? 'var(--clay-ochre)' : 'var(--clay-teal)'} strokeWidth="2.3" strokeOpacity={dark ? .75 : protection} />}
  </>
}

function Schiff({ id, time, params, sim }: SceneProps) {
  const micelle = (params.cmcRatio ?? 0) >= 1
  const spin = time * .42
  const particles = SHELL_POINTS.map((p) => {
    const head = projectPoint3D({ x: p.x * 69, y: p.y * 69, z: p.z * 69 }, .22, spin, 1, 211, 114)
    const tail = projectPoint3D({ x: p.x * 44, y: p.y * 44, z: p.z * 44 }, .22, spin, 1, 211, 114)
    return { head, tail }
  }).sort((a, b) => a.head.depth - b.head.depth)
  const dock = (Math.sin(time * .9) + 1) / 2
  const ingress = micelle ? sim.shieldingRatio * 30 : 0
  const paintShell = ({ head, tail }: typeof particles[number], i: number) => (
    <g key={i} opacity={head.depth < 0 ? .73 : 1}>
      <line className="depth-bond" x1={tail.sx} y1={tail.sy} x2={head.sx} y2={head.sy} />
      <SceneOrb id={id} x={head.sx} y={head.sy} r={6.3 * head.scale} />
    </g>
  )
  return <>
    <path d="M22 132 Q90 122 150 132 T280 132 T398 132" className="depth-interface" />
    {micelle && <>
      {particles.filter((p) => p.head.depth < 0).map(paintShell)}
      <SceneOrb id={id} x={211} y={114} r={43} material="ochre" />
      <SceneOrb id={id} x={175 + ingress} y={110} r={12} material="terracotta" label="CHO" />
      {particles.filter((p) => p.head.depth >= 0).map(paintShell)}
    </>}
    <SceneOrb id={id} x={87 + 45 * dock + ingress / 3} y={91 + 28 * dock} r={21} material="terracotta" label="R–CHO" />
    <SceneOrb id={id} x={340 - 40 * dock} y={171 - 30 * dock} r={20} material="violet" label="NH₂" />
    <g opacity={.3 + .7 * sim.progressRatio}>
      <SceneOrb id={id} x={248 + 13 * dock} y={175} r={20} material="sage" label="C=N" />
    </g>
  </>
}

export function ReactionDepthScene({ def, params, sim, playing, title }: {
  def: ReactionDefinition
  params: Record<string, number>
  sim: ReactionSimulationResult
  playing: boolean
  title: string
}) {
  const id = useId()
  const time = useSceneTime(playing)
  const [dark, setDark] = useState(false)
  const data = { id, params, sim, time }
  let scene: ReactNode
  let items: [SceneMaterial, string][]
  switch (def.id) {
    case 'carbomer-neutralization':
      scene = <Carbomer {...data} />
      items = [['teal', tr("Цепи ПАК · заряды –COO⁻")], ['ochre', tr("Солевое экранирование · Na⁺")]]
      break
    case 'lipid-peroxidation':
      scene = <Peroxidation {...data} />
      items = [['terracotta', (params.edtaPct ?? 0) > 0 ? tr("Связанный Fe²⁺ · EDTA") : tr("Свободный Fe²⁺")], ['terracotta', tr("Перекисный радикал · LOO•")]]
      if ((params.tocopherolPct ?? 0) > 0) items.push(['violet', tr("Токоферол · перехват радикалов")])
      break
    case 'urea-niacinamide-hydrolysis':
      scene = <Hydrolysis {...data} />
      items = [['teal', tr("Мочевина")], ['sage', tr("Ниацинамид")],
        ['terracotta', (params.initialPh ?? 6) < 4.6 || (params.initialPh ?? 6) > 7 || sim.collapseRatio > .5 ? tr("Продукты гидролиза · NH₃ и никотиновая кислота") : tr("Лактатный буфер · стабильный коридор pH")]]
      break
    case 'ascorbic-retinol-degradation':
      scene = <Oxidation {...data} dark={dark} />
      items = [['sage', tr("Витамин C")], ['sage', tr("Ретинол")], ['terracotta', tr("Свет и кислород")]]
      if ((params.ferulicSynergy ?? 0) > 0) items.push(['teal', tr("Защитный слой антиоксидантов")])
      break
    case 'micellar-schiff-interfacial':
      scene = <Schiff {...data} />
      items = [['terracotta', tr("Альдегид · R–CHO")], ['violet', tr("Амин · R′–NH₂")], ['sage', tr("Основание Шиффа · R–CH=N–R′")],
        ['teal', (params.cmcRatio ?? 0) >= 1 ? tr("Выше ККМ · солюбилизация") : tr("Ниже ККМ · свободная граница фаз")]]
      break
    default:
      return null
  }
  return <div className="depth-stage" data-reaction={def.id}>
    {def.id === 'ascorbic-retinol-degradation' &&
      <label className="depth-control"><input type="checkbox" checked={dark} onChange={(event) => setDark(event.target.checked)} /> {tr("Затемнённая упаковка")}</label>}
    <Stage id={id} title={title}>{scene}</Stage>
    <Legend items={items} />
  </div>
}
