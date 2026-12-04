export function SphereGradient({ id, stops }: {
  id: string
  stops: readonly (readonly [offset: number, color: string])[]
}) {
  return (
    <radialGradient id={id} cx="33%" cy="29%" r="69%">
      {stops.map(([offset, color]) => <stop key={offset} offset={offset + '%'} stopColor={color} />)}
    </radialGradient>
  )
}
