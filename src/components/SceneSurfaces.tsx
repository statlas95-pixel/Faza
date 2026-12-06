import { SphereGradient } from './SphereGradient'

const MATERIALS = {
  teal: [[0, '#F2FFFF'], [32, '#9AD0D3'], [78, '#4D929C'], [100, '#2B5864']],
  sage: [[0, '#F4FFF3'], [35, '#AECAAA'], [79, '#709774'], [100, '#3C6155']],
  ochre: [[0, '#FFFAE4'], [31, '#F5D089'], [78, '#D79A43'], [100, '#815427']],
  terracotta: [[0, '#FFF0E5'], [36, '#EDAD9C'], [80, '#C66B56'], [100, '#7B413A']],
  violet: [[0, '#FAF0FF'], [35, '#CEB7E5'], [80, '#9474AE'], [100, '#5C4878']],
} as const

export type SceneMaterial = keyof typeof MATERIALS

export function SceneSurfaces({ id }: { id: string }) {
  return (
    <defs>
      {Object.entries(MATERIALS).map(([material, stops]) =>
        <SphereGradient key={material} id={id + '-' + material} stops={stops} />)}
      <linearGradient id={id + '-glass'} x2="0" y2="1">
        <stop stopColor="var(--svg-card)" stopOpacity=".95" />
        <stop offset="40%" stopColor="var(--clay-teal)" stopOpacity=".28" />
        <stop offset="100%" stopColor="var(--clay-teal)" stopOpacity=".68" />
      </linearGradient>
    </defs>
  )
}

export function scenePaint(id: string, material: SceneMaterial | 'glass') {
  return `url(#${id}-${material})`
}

export function SceneOrb({ id, x, y, r, material = 'teal', label, darkLabel }: {
  id: string; x: number; y: number; r: number; material?: SceneMaterial; label?: string; darkLabel?: boolean
}) {
  return (
    <g>
      <circle cx={x} cy={y + r * .16} r={r} fill="#000" opacity=".14" />
      <circle cx={x} cy={y} r={r} fill={scenePaint(id, material)} stroke="#FFFFFF80" strokeWidth=".8" />
      <ellipse cx={x - r * .28} cy={y - r * .37} rx={r * .30} ry={r * .16} fill="#fff" opacity=".54" />
      {label && <text className="depth-orb-label" data-dark-ink={darkLabel} x={x} y={y + r * .19} textAnchor="middle" fontSize={r * .62}>{label}</text>}
    </g>
  )
}
