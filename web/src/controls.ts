import layout from '../../internal/station/layout.json' with { type: 'json' }
export const angle = 0.245
export const mark = [
  '....#....',
  '...###...',
  '..##.##..',
  '.##...##.',
  '##..#..##',
  '.##...##.',
  '..##.##..',
  '...###...',
  '....#....',
]
export const keys = ['KeyA', 'KeyW', 'KeyS', 'KeyD', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight']
export function intent(held: Set<string>) {
  const axis = (a: number) => Number(held.has(keys[a]) || held.has(keys[a + 4]))
  const x = axis(3) - axis(0),
    z = axis(2) - axis(1)
  const len = Math.hypot(x, z) || 1
  const s = Math.sin(angle),
    c = Math.cos(angle)
  return [(c * x + s * z) / len, (-s * x + c * z) / len] as const
}
export interface Position {
  posX: number
  posY: number
  posZ: number
}
export function nearby(a: Position, height: number) {
  let best = layout.reach,
    station = ''
  for (const [name, [x, y, z]] of Object.entries(layout.switches)) {
    const dy = a.posY - y - (name === 'car' ? height : 0)
    const d = Math.hypot(a.posX - x, dy, a.posZ - z)
    if (d <= best && Math.abs(dy) < 0.55) {
      best = d
      station = name
    }
  }
  return station
}
export function liftVerb(station: string, phase: string) {
  if (phase === 'Ascending' || phase === 'Descending') return phase
  if ((station === 'upper' && phase === 'Lower') || (station === 'lower' && phase === 'Upper'))
    return 'Call lift'
  return phase === 'Upper' ? 'Take lift down' : 'Take lift up'
}
