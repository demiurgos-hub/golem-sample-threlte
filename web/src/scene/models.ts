import * as T from 'three'
import layout from '../../../internal/station/layout.json'
import { mark } from '../controls'
import {
  Kit,
  group,
  ink,
  iron,
  ivory,
  bronze,
  brass,
  teal,
  deep,
  sea,
  coral,
  yellow,
  half,
  PI,
  steel,
  glow,
  type Part,
} from './kit'

export function parcel(k: Kit) {
  const root = new T.Group()
  const [w, h, d] = layout.parcel
  k.box(root, yellow, 0, 0, 0, w - 0.018, h - 0.018, d - 0.018, 0.065)
  for (const i of [-1, 1]) {
    k.box(root, ink, i * w * 0.3, 0, 0, 0.088, h + 0.005, d + 0.005, 0.022)
    k.box(root, brass, i * w * 0.3, 0, d * 0.5, 0.11, 0.105, 0.034, 0.014)
    k.box(root, ink, i * w * 0.3, 0, d * 0.5 + 0.02, 0.056, 0.055, 0.012)
    for (const j of [-1, 1])
      for (const l of [-1, 1]) {
        k.box(
          root,
          ivory,
          i * (w / 2 - 0.078),
          j * (h / 2 - 0.075),
          l * (d / 2 - 0.075),
          0.178,
          0.174,
          0.174,
          0.035,
        )
        k.cylinder(
          root,
          bronze,
          i * (w / 2 - 0.063),
          j * (h / 2 - 0.066),
          l * (d / 2 + 0.014),
          0.018,
          0.012,
          'z',
        )
      }
  }
  const badge = k.paint(
    'insignia',
    (ctx) => {
      mark.forEach((row, y) =>
        [...row].forEach((ch, x) => {
          if (ch === '#') {
            ctx.fillStyle = ink
            ctx.fillRect(x * 20, y * 20, 20, 20)
          }
        }),
      )
      ctx.fillStyle = ivory
      ctx.fillRect(80, 80, 20, 20)
    },
    180,
    180,
  )
  for (const i of [-1, 1]) {
    k.decal(root, badge, 0, 0.026, i * (d / 2 - 0.006), 0.44, 0.44).rotation.y = i < 0 ? PI : 0
    k.decal(root, k.label('D-07', ink), 0, -0.224, i * (d / 2 - 0.005), 0.28, 0.085).rotation.y =
      i < 0 ? PI : 0
    k.decal(root, badge, 0, i * (h / 2 - 0.006), 0, 0.41, 0.41, true).rotation.x = -i * half
    k.decal(root, badge, i * (w / 2 - 0.006), 0, 0, 0.405, 0.405).rotation.y = i * half
  }
  k.batch(root)
  return root
}

export function courier(k: Kit, local: boolean) {
  const root = new T.Group(),
    body = group(root)
  const trim = local ? coral : sea
  // Boiler shell, belt, copper fasteners and wind-up key.
  k.box(body, ivory, 0, -0.057, 0, 0.52, 0.52, 0.41, 0.116)
  k.cylinder(body, deep, 0, -0.258, 0, 0.26, 0.115)
  k.cylinder(body, brass, 0, -0.217, 0, 0.268, 0.036)
  k.cylinder(body, brass, 0, -0.052, 0.213, 0.115, 0.04, 'z')
  k.cylinder(body, ink, 0, -0.052, 0.244, 0.082, 0.026, 'z')
  k.box(body, sea, 0, -0.05, 0.261, 0.071, 0.071, 0.01).rotation.z = PI / 4
  const key = group(body, -0.14, 0.555, -0.05)
  k.cylinder(key, brass, 0, 0.11, 0, 0.028, 0.22)
  for (const i of [-1, 1]) k.ring(key, brass, i * 0.069, 0.22, 0, 0.064, 0.022)
  k.box(body, ivory, 0, 0.389, 0, 0.67, 0.514, 0.537, 0.17)
  k.box(body, brass, 0, 0.387, 0.18, 0.614, 0.366, 0.244, 0.117)
  k.box(body, ink, 0, 0.392, 0.218, 0.574, 0.325, 0.206, 0.109)
  for (const i of [-1, 1]) {
    k.box(body, sea, i * 0.119, 0.405, 0.327, 0.069, 0.136, 0.028, 0.02)
    k.box(body, glow, i * 0.119, 0.423, 0.342, 0.035, 0.075, 0.009)
    k.cylinder(body, bronze, i * 0.329, 0.356, 0, 0.128, 0.088, 'x')
    k.cylinder(body, brass, i * 0.379, 0.356, 0, 0.093, 0.028, 'x')
  }
  k.ring(body, trim, 0, 0.138, 0, 0.253, 0.066, 'y')
  k.ball(body, trim, -0.265, 0.143, 0.075, 0.091)
  const limbs = [-1, 1].map((i) => {
    const leg = group(root, i * 0.144, -0.269, 0),
      arm = group(body, i * 0.333, 0.043, 0)
    k.cylinder(leg, iron, 0, -0.17, 0, 0.081, 0.29)
    k.cylinder(leg, brass, 0, -0.214, 0, 0.099, 0.051)
    k.box(leg, ivory, 0, -0.311, 0.038, 0.234, 0.196, 0.31, 0.069)
    k.box(leg, ink, 0, -0.398, 0.034, 0.24, 0.062, 0.322, 0.03)
    k.ball(arm, bronze, 0, 0, 0, 0.099)
    k.cylinder(arm, ivory, 0, -0.156, 0, 0.096, 0.212, 'y', 1.14)
    k.cylinder(arm, brass, 0, -0.246, 0, 0.103, 0.057)
    k.ball(arm, iron, 0, -0.332, 0.023, 0.103, 0.115, 0.108)
    arm.rotation.z = i * 0.22
    return { leg, arm, i }
  })
  let tail = group(body, -0.273, 0.143, 0.032)
  const scarf = Array.from({ length: 7 }, (_, i) => {
    tail = group(tail, i ? -0.088 : 0)
    k.box(tail, trim, -0.05, 0, 0, 0.114, 0.133, 0.044, 0.012)
    if (i === 5) k.box(tail, ivory, -0.056, 0, 0, 0.027, 0.136, 0.05)
    return tail
  })
  let time = 0,
    stride = 0,
    speed = 0
  function animate(dt: number, walking: boolean) {
    time += dt
    speed = T.MathUtils.damp(speed, walking ? 1 : 0, 12, dt)
    stride += dt * 12
    for (const { leg, arm, i } of limbs) {
      leg.rotation.x = i * Math.sin(stride) * 0.62 * speed
      arm.rotation.x = -leg.rotation.x * 0.8
    }
    body.position.y = 0.019 * Math.sin(time * 3) + 0.052 * Math.abs(Math.sin(stride)) * speed
    key.rotation.y = time * 1.1
    scarf.forEach((piece, i) => {
      piece.rotation.z = 0.19 * Math.sin(time * 5 - i * 1.1) - (i === 0 ? 0.12 : 0)
      piece.rotation.y = 0.12 * Math.cos(time * 3 - i * 0.5) + (i === 0 ? -0.3 : 0)
    })
  }
  return { root, animate }
}

export function switchBox(k: Kit, parent: Part, name: keyof typeof layout.switches) {
  const [x, y, z] = layout.switches[name]
  const g = group(parent, x, y, z)
  k.cylinder(g, iron, 0, -0.35, 0, 0.086, 0.7)
  k.cylinder(g, brass, 0, -0.63, 0, 0.16, 0.14)
  k.box(g, ink, 0, 0, 0, 0.32, 0.4, 0.21, 0.045)
  k.cylinder(g, brass, 0, 0.025, 0.113, 0.124, 0.056, 'z')
  k.cylinder(g, sea, 0, 0.025, 0.153, 0.086, 0.052, 'z')
  k.box(g, ivory, 0, -0.136, 0.107, 0.166, 0.021, 0.014)
}

export function lift(k: Kit) {
  const root = new T.Group(),
    [w, h, d] = layout.lift
  k.box(root, deep, 0, -h / 2, 0, w, h, d, 0.08)
  k.box(root, brass, 0, -h * 0.81, 0, w + 0.022, 0.04, d + 0.018, 0.016)
  k.box(root, ink, 0, -h - 0.06, 0, w - 0.32, 0.17, d - 0.28, 0.052)
  for (let i = -4; i <= 4; i++) k.box(root, teal, i * 0.403, -0.036, 0, 0.396, 0.075, d - 0.18, 0.016)
  for (const i of [-1, 1]) {
    k.stripes(root, 0, 0.009, i * (d / 2 - 0.15), w - 0.22, 0.19, true)
    k.box(root, brass, i * (w / 2 - 0.058), -0.015, 0, 0.09, 0.032, d - 0.06)
    k.box(root, teal, i * 1.72, 0.046, -1.58, 0.33, 0.47, 0.21, 0.04)
    k.box(root, brass, i * 1.72, 0.22, -1.58, 0.35, 0.095, 0.23)
    for (const j of [-1, 1]) {
      k.box(root, brass, i * 1.714, -0.176, j * (d * 0.5), 0.258, 0.285, 0.062, 0.03)
      k.cylinder(root, ivory, i * 1.714, -0.178, j * (d * 0.5 + 0.034), 0.043, 0.03, 'z')
    }
    k.box(root, sea, i * 1.07, -0.143, d / 2, 0.67, 0.069, 0.038, 0.018)
  }
  const [x, , z] = layout.cradle
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      k.box(root, ivory, x + i * 0.599, 0.011, z + j * 0.401, 0.044, 0.01, 0.254)
      k.box(root, ivory, x + i * 0.49, 0.011, z + j * 0.51, 0.257, 0.01, 0.046)
    }
  k.box(root, iron, 0, -0.22, d / 2, 0.96, 0.48, 0.106, 0.064)
  k.decal(root, k.label('D–07'), 0, -0.214, d / 2 + 0.057, 0.73, 0.286)
  switchBox(k, root, 'car')
  k.batch(root)
  return root
}
