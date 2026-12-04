import { useEffect, useId, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { tr } from '../../shared/locale'
import { fibonacciSphere, projectPoint3D, type Vec3 } from '../../shared/micro3d'
import { SphereGradient } from './SphereGradient'

const CENTER_X = 270
const CENTER_Y = 152
const ZOOM = .78
const FREE_TEA = [
  { angle: .4, elevation: -.35, phase: 0, radius: 162 },
  { angle: 1.5, elevation: .42, phase: 1.1, radius: 170 },
  { angle: 2.6, elevation: -.22, phase: 2.2, radius: 158 },
  { angle: 3.7, elevation: .3, phase: 3.3, radius: 166 },
  { angle: 4.8, elevation: -.45, phase: 4.4, radius: 164 },
  { angle: 5.7, elevation: .2, phase: 5.2, radius: 172 },
]
const OIL_STOPS = [[0, '#FFF4B8'], [28, '#FCD34D'], [72, '#F59E0B'], [100, '#B45309']] as const
const COLD_OIL_STOPS = [[0, '#FDE68A'], [45, '#D97706'], [100, '#78350F']] as const
const HEAD_STOPS = [[0, '#BAE6FD'], [35, '#38BDF8'], [80, '#0284C7'], [100, '#075985']] as const
const TEA_STOPS = [[0, '#EDE9FE'], [38, '#A78BFA'], [82, '#7C3AED'], [100, '#4C1D95']] as const

export function TeaStearate3DScene({ tempC, progressRatio, playing }: {
  tempC: number
  progressRatio: number
  playing: boolean
}) {
  const id = useId()
  const [rotation, setRotation] = useState({ x: .28, y: .4 })
  const [time, setTime] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null)

  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(motion.matches)
    motion.addEventListener('change', update)
    return () => motion.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (!playing || reducedMotion || dragging) return
    let previous = performance.now()
    let frame: number
    function animate(now: number) {
      const delta = Math.min(32, now - previous) / 1000
      previous = now
      setTime((elapsed) => elapsed + delta)
      frame = requestAnimationFrame(animate)
    }

    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [playing, reducedMotion, dragging])

  function rotate(dx: number, dy: number) {
    setRotation(({ x, y }) => ({
      x: Math.min(1.2, Math.max(-1.2, x + dy * .013)),
      y: y + dx * .013,
    }))
  }

  function startDrag(event: PointerEvent<SVGSVGElement>) {
    if (!event.isPrimary || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
    setDragging(true)
  }

  function moveDrag(event: PointerEvent<SVGSVGElement>) {
    const start = pointer.current
    if (start?.id !== event.pointerId) return
    rotate(event.clientX - start.x, event.clientY - start.y)
    pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
  }

  function endDrag(event: PointerEvent<SVGSVGElement>) {
    if (pointer.current?.id !== event.pointerId) return
    pointer.current = null
    setDragging(false)
  }

  const cold = tempC < 68
  const count = cold ? 3 + Math.round(progressRatio * 4) : 7 + Math.round(progressRatio * 13)
  const directions = useMemo(() => fibonacciSphere(count), [count])
  const project = (point: Vec3) => projectPoint3D(point, rotation.x, rotation.y + time * .25, ZOOM, CENTER_X, CENTER_Y)
  const url = (part: string) => `url(#${id}-${part})`
  const coreRadius = cold ? 64 : 56
  const radius = coreRadius * ZOOM * 1.25
  const particles: { depth: number; node: ReactNode }[] = directions.map(({ x, y, z }, index) => {
    const tail = coreRadius - 8
    const head = (cold ? 88 : 104) + Math.sin(time * 2.2 + index * .7) * (cold ? 1.5 : 4.2)
    const inside = project({ x: x * tail, y: y * tail, z: z * tail })
    const outside = project({ x: x * head, y: y * head, z: z * head })
    const r = 10 * outside.scale
    return {
      depth: outside.depth,
      node: (
        <g key={`head-${index}`} opacity={Math.min(1, .7 + outside.depth / 300)}>
          <line x1={inside.sx} y1={inside.sy} x2={outside.sx} y2={outside.sy}
            stroke="var(--svg-axis)" strokeWidth={3 * outside.scale} strokeLinecap="round" />
          <circle cx={outside.sx} cy={outside.sy} r={r} fill={url('head')} stroke="#FFFFFF88" />
          <ellipse cx={outside.sx - r * .27} cy={outside.sy - r * .30} rx={r * .30} ry={r * .17} fill="#FFFFFF88" />
        </g>
      ),
    }
  })

  for (const [index, molecule] of FREE_TEA.entries()) {
    const cycle = time * (cold ? .16 : .42) + molecule.phase
    const distance = molecule.radius - (cold ? 0 : 12) + Math.sin(cycle) * (cold ? 10 : 24)
    const angle = molecule.angle + time * (cold ? .08 : .16)
    const p = project({
      x: Math.cos(angle) * distance,
      y: Math.sin(molecule.elevation + Math.sin(cycle * .7) * .22) * distance * .78,
      z: Math.sin(angle) * distance * .75,
    })
    const r = Math.max(10, 17 * p.scale)
    particles.push({
      depth: p.depth,
      node: (
        <g key={`tea-${index}`} opacity={Math.min(1, .78 + p.depth / 450)}>
          <circle cx={p.sx} cy={p.sy} r={r * 1.27} fill="#8B5CF628" />
          <circle cx={p.sx} cy={p.sy} r={r} fill={url('tea')} stroke="#FFFFFF88" />
          <ellipse cx={p.sx - r * .27} cy={p.sy - r * .30} rx={r * .32} ry={r * .18} fill="#FFFFFF88" />
          <text x={p.sx} y={p.sy} dy=".33em" textAnchor="middle" fontSize={Math.max(9, r * .61)} fontWeight="800" fill="#fff">TEA</text>
        </g>
      ),
    })
  }
  particles.sort((a, b) => a.depth - b.depth)

  const status = cold ? tr('Твёрдая стеариновая кислота (< 68 °C)') : tr('Самосборка стеарата TEA на границе фаз')
  return (
    <div className="tea-stage">
      <div className="tea-stage-head">
        <span>{tr('Водная фаза (TEA)')}</span>
        <strong>{status}</strong>
      </div>
      <svg className="rx-scene-svg tea-scene" viewBox="55 0 430 304" role="img" aria-label={status}
        data-dragging={dragging} tabIndex={0}
        onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag}
        onKeyDown={(event) => {
          const dx = (Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft')) * 12
          const dy = (Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp')) * 12
          if (dx || dy) {
            event.preventDefault()
            rotate(dx, dy)
          }
        }}>
        <defs>
          <SphereGradient id={`${id}-oil`} stops={cold ? COLD_OIL_STOPS : OIL_STOPS} />
          <SphereGradient id={`${id}-head`} stops={HEAD_STOPS} />
          <SphereGradient id={`${id}-tea`} stops={TEA_STOPS} />
          <filter id={`${id}-glow`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="8" />
          </filter>
        </defs>
        {particles.filter(({ depth }) => depth < 0).map(({ node }) => node)}
        <g transform={`translate(${CENTER_X} ${CENTER_Y})`}>
          <circle r={radius} fill="#F59E0B" opacity=".28" filter={url('glow')} />
          <circle r={radius} fill={url('oil')} stroke="#F9D886" strokeWidth="1.2" />
          {cold && <path d={`M 0 ${-radius * .86} L ${radius * .78} ${-radius * .32} L ${radius * .64} ${radius * .64} L ${-radius * .55} ${radius * .71} L ${-radius * .82} ${-radius * .22} Z`}
            fill="#FFFFFF2B" stroke="#FFFFFF66" />}
          <ellipse cx={-radius * .26} cy={-radius * .47} rx={radius * .38} ry={radius * .14}
            transform="rotate(-18)" fill="#FFFFFF80" />
        </g>
        {particles.filter(({ depth }) => depth >= 0).map(({ node }) => node)}
        <g transform={`translate(${CENTER_X} ${CENTER_Y})`}>
          <rect x="-83" y="-13" width="166" height="26" rx="10" fill="#FFF1D3" fillOpacity=".94" stroke="#FFFFFFB0" />
          <text y="5" textAnchor="middle" fill="#603619" fontFamily="var(--mono)" fontSize="16" fontWeight="600">
            {tr('Масло + R—COOH')}
          </text>
        </g>
      </svg>
      <div className="tea-stage-hint">{tr('Перетащите для вращения')}</div>
    </div>
  )
}
