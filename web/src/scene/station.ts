import * as T from 'three'
import layout from '../../../internal/station/layout.json'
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
  half,
  PI,
  steel,
  glow,
  copper,
  type Part,
} from './kit'
import { switchBox } from './models'

// Horizontal floors use inset cast panels. Sloped pieces use the exact tilted
// local reference frames of the corresponding Box3D solids.
export function platforms(k: Kit, root: Part) {
  for (const b of layout.blocks) {
    const [x, y, z] = b.at,
      [w, h, d] = b.size
    const p = group(root, x, y, z)
    if (b.rotation) p.rotation.set(b.rotation[0], b.rotation[1], b.rotation[2])
    const top = h / 2
    switch (b.name) {
      case 'sensor':
        break
      case 'drum':
        k.cylinder(p, ink, 0, 0, 0, 0.285, w, 'x')
        for (let j = -4; j <= 4; j++) k.ring(p, copper, 0.105 * j, 0, 0, 0.307, 0.056, 'x')
        for (const j of [-1, 1]) {
          k.cylinder(p, teal, (w / 2 - 0.046) * j, 0, 0, h / 2, 0.094, 'x')
          k.cylinder(p, brass, (w / 2 + 0.033) * j, 0, 0, 0.223, 0.122, 'x')
          k.cylinder(p, ink, (w / 2 + 0.1) * j, 0, 0, 0.134, 0.024, 'x', 1, 8)
        }
        k.shade(p, 0, -h / 2 + 0.016, 0, 1.92, 1.63)
        break
      case 'guide':
        k.box(p, bronze, 0, 0, 0, w, h, d, 0.028)
        k.box(p, brass, 0, 0, 0.065, w * 0.72, h, d * 0.73)
        k.box(p, ivory, -0.044, 0, 0.162, 0.026, h, 0.018)
        for (const dy of [-3.24, -1.84, 0.58, 2.96, 3.3])
          k.box(p, iron, 0, dy, 0, 0.35, 0.16, 0.35, 0.03)
        break
      case 'railing': {
        const len = Math.max(w, d)
        if (d > w) p.rotation.y = half
        for (const ty of [-0.12, 0.29]) k.cylinder(p, ty > 0 ? brass : iron, 0, ty, 0, 0.044, len, 'x')
        for (let i = 0; i <= Math.ceil(len / 1.26); i++) {
          const px = len * (i / Math.ceil(len / 1.26) - 0.5)
          k.cylinder(p, iron, px, 0, 0, 0.044, h)
          k.cylinder(p, brass, px, -0.235, 0, 0.076, 0.17)
          k.ball(p, brass, px, 0.292, 0, 0.068)
        }
        break
      }
      case 'stop':
      case 'cushion': {
        if (w > d) p.rotateY(half)
        const l = Math.max(d, w),
          t = Math.min(d, w)
        k.box(p, iron, 0, 0, 0, t, h, l, 0.06)
        const n = Math.ceil(l / 0.43)
        for (let i = 0; i < n; i++)
          k.box(p, coral, 0, 0.04, l * ((i + 0.5) / n - 0.5), t + 0.084, h - 0.04, l / n - 0.024, 0.063)
        break
      }
      case 'chute':
        k.box(p, iron, 0, 0, 0, w, h, d, 0.036)
        for (let i = -6; i <= 6; i++) {
          k.cylinder(p, steel, i * 0.313, 0.025, 0, 0.091, d - 0.15, 'z')
          for (const j of [-1, 1]) k.cylinder(p, brass, i * 0.313, 0.025, j * 1.22, 0.095, 0.105, 'z')
        }
        for (const i of [-1, 0, 1])
          for (const j of [-1, 1]) {
            k.box(p, ivory, i * 1.08, 0.12, 0.19 * j, 0.096, 0.008, 0.527).rotation.y = -j * 0.64
          }
        break
      case 'side':
        k.box(p, teal, 0, 0, 0, w, h, d, 0.048)
        k.box(p, brass, 0, top - 0.036, 0, w, 0.078, d + 0.025, 0.024)
        for (let i = -5; i <= 5; i++) k.cylinder(p, brass, i * 0.383, -0.061, 0.066, 0.048, 0.045, 'z')
        break
      case 'catch':
        k.box(p, iron, 0, 0, 0, w, h, d, 0.07)
        for (let i = -2; i <= 2; i++)
          k.box(p, deep, 0, top - 0.025, i * 0.57, w - 0.1, 0.07, 0.558, 0.034)
        k.box(p, sea, 0, 0.015, d / 2, w - 0.3, 0.066, 0.026)
        break
      default: {
        k.box(p, iron, 0, 0, 0, w, h, d, 0.056)
        const ramp = b.name === 'bridge'
        const nx = Math.ceil(w / (ramp ? 0.33 : 1.04)),
          nz = ramp ? 1 : Math.ceil(d / 1.18)
        const dx = (w - 0.12) / nx,
          dz = (d - 0.12) / nz
        for (let i = 0; i < nx; i++)
          for (let j = 0; j < nz; j++) {
            const px = dx * (i - (nx - 1) / 2),
              pz = dz * (j - (nz - 1) / 2)
            const paint = ramp ? (i % 2 ? '#567878' : '#6f8883') : (i + j) % 3 ? '#aab5a5' : '#bdc1a8'
            k.box(p, paint, px, top - 0.022, pz, dx - 0.013, 0.054, dz - 0.013, 0.012)
            if (!ramp)
              for (const dir of [-1, 1]) {
                k.cylinder(
                  p,
                  iron,
                  px + dir * (dx / 2 - 0.078),
                  top + 0.006,
                  pz + dir * (dz / 2 - 0.078),
                  0.019,
                  0.009,
                  'y',
                  1,
                  8,
                )
              }
          }
        for (const j of [-1, 1]) {
          k.box(p, brass, 0, top - 0.032, j * (d * 0.5 - 0.041), w - 0.04, 0.08, 0.063)
          k.box(p, teal, 0, -0.013, j * d * 0.5, w - 0.08, h * 0.49, 0.04)
          for (let i = 0; i <= nx; i++)
            k.box(
              p,
              bronze,
              (w - 0.21) * (i / nx - 0.5),
              -0.014,
              j * (d * 0.5 + 0.036),
              0.088,
              h * 0.74,
              0.051,
            )
        }
        if (['lower', 'lip'].includes(b.name)) {
          const side = b.name === 'lower' ? 1 : -1
          const stripe = k.stripes(p, side * (w / 2 - 0.16), top + 0.012, 0, 2.9, 0.186, true)
          stripe.rotation.order = 'YXZ'
          stripe.rotation.y = half
        }
        if (b.name === 'lower') {
          for (const i of [-1, 1]) {
            k.box(p, ivory, 0.475, top + 0.011, i * 1.782, 2.59, 0.01, 0.063)
            k.box(p, ivory, 0.935, top + 0.014, i * 0.141, 0.09, 0.01, 0.427).rotation.y = -i * 0.74
          }
          k.decal(p, k.label('LIFT', deep), 0.134, top + 0.017, 0, 0.942, 0.313, true)
          k.decal(p, k.label('02', deep), -0.18, top + 0.018, 1.245, 1.82, 0.552, true)
        }
        if (b.name === 'upper') {
          k.decal(p, k.label('UPPER', deep), -0.016, top + 0.015, -0.448, 1.41, 0.349, true)
          for (const j of [-1, 1])
            k.box(p, ivory, -0.846 + 0.154 * j, top + 0.018, 0.534, 0.43, 0.01, 0.087).rotation.y =
              0.63 * j
        }
        if (ramp)
          for (const j of [-1, 1]) k.box(p, ivory, 0, top + 0.011, j * 0.84, w - 0.05, 0.01, 0.054)
      }
    }
  }
  switchBox(k, root, 'lower')
  switchBox(k, root, 'upper')
}

function workshop(k: Kit, root: Part, x: number, y: number, z: number, r: number) {
  const g = group(root, x, y, z)
  k.cylinder(g, deep, 0, -3.9, 0, r, 7.8, 'y', 1, 24)
  for (const h of [-0.1, -0.28, -1.52, -2, -3.4, -3.68, -5.7]) {
    k.cylinder(g, h === -0.28 || h === -2 ? brass : iron, 0, h, 0, r + 0.12, 0.14, 'y', 1, 24)
  }
  for (let i = 0; i < 16; i++) {
    const t = group(g)
    t.rotation.y = (PI * i) / 8
    for (const h of [-0.9, -2.7, -4.6]) {
      k.box(t, ink, 0, h, r, 0.33 * r, 0.914, 0.065)
      for (const j of [-1, 0, 1]) k.box(t, glow, 0, h + j * 0.226, r + 0.045, r * 0.236, 0.166, 0.024)
    }
    k.cylinder(t, bronze, r * 0.184, -2.8, r, 0.041, 5.5)
  }
  for (const i of [-1, 1]) {
    k.cylinder(g, copper, i * r * 0.76, -3, r * 0.85, 0.155, 6)
    for (const dy of [-0.3, -1.86, -3.11, -4.65])
      k.cylinder(g, brass, i * r * 0.76, dy, r * 0.85, 0.193, 0.111)
  }
}

// Tapered lacquered sail with an inset brass spar and a painted warning tip.
export function rotor(k: Kit, parent: Part, x: number, y: number, z: number, scale: number) {
  const hub = group(parent, x, y, z)
  hub.scale.setScalar(scale)
  const blade = k.shape('sail', () => {
    const shape = new T.Shape()
    shape.moveTo(-0.106, 0.68)
    shape.lineTo(-0.25, 2.26)
    shape.lineTo(-0.13, 2.46)
    shape.lineTo(0.375, 2.32)
    shape.lineTo(0.436, 2.16)
    shape.lineTo(0.126, 0.68)
    return new T.ExtrudeGeometry(shape, {
      depth: 0.052,
      bevelSegments: 1,
      bevelSize: 0.028,
      bevelThickness: 0.022,
    })
  })
  for (let i = 0; i < 10; i++) {
    const arm = group(hub)
    arm.rotation.z = (PI * i) / 5
    k.cylinder(arm, bronze, 0, 1.04, -0.04, 0.054, 1.97)
    k.mesh(arm, blade, ivory, 0, 0, 0)
    k.box(arm, coral, 0.079, 2.074, 0.095, 0.655, 0.216, 0.018).rotation.z = -0.061
    k.box(arm, bronze, -0.129, 1.45, 0.069, 0.043, 1.54, 0.054).rotation.z = 0.085
    k.cylinder(arm, brass, 0, 0.825, 0.088, 0.047, 0.03, 'z')
  }
  k.ring(hub, bronze, 0, 0, -0.103, 1.62, 0.054)
  k.ring(hub, brass, 0, 0, 0.13, 0.61, 0.039)
  k.cylinder(hub, iron, 0, 0, 0.022, 0.48, 0.477, 'z')
  k.cylinder(hub, brass, 0, 0, 0.29, 0.371, 0.181, 'z')
  k.cylinder(hub, teal, 0, 0, 0.406, 0.293, 0.177, 'z', 0.72)
  k.ball(hub, brass, 0, 0, 0.489, 0.137)
  k.batch(hub, scale > 0.8)
  return hub
}

export function machinery(k: Kit, scene: Part) {
  const fixed = group(scene)
  platforms(k, fixed)
  workshop(k, fixed, -4.37, -0.36, 0, 1.75)
  workshop(k, fixed, 3.46, 2.11, -2.97, 1.28)
  workshop(k, fixed, 7.23, -0.136, 0, 0.98)
  workshop(k, fixed, -0.33, -1.69, -1.62, 1.44)
  // Open shaft truss and wheel house.
  k.box(fixed, deep, 0, 4.87, -1.87, 4.15, 0.43, 0.423, 0.064)
  k.box(fixed, brass, 0, 4.97, -1.633, 3.22, 0.054, 0.04)
  k.box(fixed, iron, 0, 4.77, -1.602, 1.21, 0.586, 0.136, 0.07)
  k.decal(fixed, k.label('02'), 0, 4.782, -1.524, 1.16, 0.52)
  const drums: T.Group[] = []
  for (const i of [-1, 1]) {
    k.cylinder(fixed, ink, i * 1.72, -2.14, -1.86, 0.18, 2.4)
    k.box(fixed, bronze, 0, -0.6 + i * 0.39, -1.84, 3.61, 0.126, 0.136).rotation.z = i * 0.32
    const part = group(scene, i * 1.72, 4.825, -1.57)
    k.cylinder(part, bronze, 0, 0, 0, 0.412, 0.52, 'z')
    k.cylinder(part, brass, 0, 0, 0.275, 0.471, 0.12, 'z')
    k.cylinder(part, iron, 0, 0, 0.35, 0.357, 0.078, 'z')
    k.cylinder(part, brass, 0, 0, 0.408, 0.144, 0.086, 'z', 1, 8)
    for (let j = 0; j < 6; j++) {
      const a = (j * PI) / 3
      k.cylinder(part, brass, 0.267 * Math.sin(a), 0.267 * Math.cos(a), 0.398, 0.041, 0.046, 'z')
    }
    k.batch(part)
    drums.push(part)
  }
  const ballast = group(scene)
  k.box(ballast, bronze, 2.21, 0, -1.808, 0.61, 1.28, 0.573, 0.092)
  for (const i of [-1, 0, 1]) k.box(ballast, iron, 2.21, i * 0.358, -1.808, 0.657, 0.145, 0.618, 0.03)
  k.stripes(ballast, 2.21, 0.18, -1.505, 0.555, 0.178)
  const line = k.cylinder(ballast, ink, 2.21, 2.12, -1.808, 0.036, 3.11)
  k.batch(ballast)
  const ropes = [-1, 1].map((i) => k.cylinder(scene, iron, i * 1.505, 2.4, -1.441, 0.029, 1))
  // Copper-capped wind tower and access hatch on the west deck.
  const tower = group(fixed, -5.18, 0, -4.89)
  k.cylinder(tower, teal, 0, -0.08, 0, 0.82, 7.89, 'y', 0.65)
  for (const h of [0.3, 1.95, 2.14, 3.23, 3.7]) k.cylinder(tower, brass, 0, h, 0, 0.747, 0.106)
  k.cylinder(tower, deep, 0, 3.93, 0, 0.838, 0.672, 'y', 0.54)
  k.cylinder(tower, brass, 0, 3.54, 0.734, 0.227, 1.694, 'z')
  const wind = rotor(k, scene, -5.18, 3.54, -3.87, 0.93)
  const sign = group(fixed, -4.31, -0.69, 2.179)
  k.box(sign, bronze, 0, 0, 0, 2.963, 0.695, 0.18, 0.085)
  k.box(sign, ink, 0, 0, 0.089, 2.823, 0.564, 0.083, 0.05)
  k.decal(sign, k.label('SKY FOUNDRY'), 0, 0.011, 0.141, 2.56, 0.374)
  for (const i of [-1, 1]) k.cylinder(sign, brass, i * 1.332, 0, 0.147, 0.045, 0.02, 'z')
  // Pipes drain towards the lower workshops.
  for (let i = 0; i < 3; i++) {
    const g = group(fixed, 3.39 + i * 0.296, 0, -1.7)
    const l = 4.34 - i * 0.47
    k.cylinder(g, i === 1 ? steel : copper, 0, 1.83 - l / 2, 0, 0.105, l)
    for (const h of [1.73, 0.227, -1.24]) k.cylinder(g, brass, 0, h, 0, 0.135, 0.099)
    k.cylinder(g, bronze, 0, 1.883 - l, -1.019, 0.108, 2.08, 'z')
  }
  for (const [x, y, z] of [
    [-6.02, 0, 1.8],
    [4.54, 2.5, -1.99],
    [7.94, 0.26, -1.52],
  ]) {
    k.cylinder(fixed, ink, x, y + 0.544, z, 0.068, 1.125)
    k.cylinder(fixed, brass, x, y + 0.996, z, 0.186, 0.112)
    k.cylinder(fixed, glow, x, y + 1.184, z, 0.127, 0.308)
    k.cylinder(fixed, deep, x, y + 1.396, z, 0.221, 0.143, 'y', 0.36)
  }
  k.batch(fixed)
  return (time: number, height: number) => {
    wind.rotation.z = time * -0.42 + 0.16
    drums.forEach((g, i) => (g.rotation.z = (i ? 1 : -1) * height * 2.35))
    ballast.position.y = 3.59 - height
    line.scale.y = 4.84 - ballast.position.y
    line.position.y = line.scale.y / 2
    ropes.forEach((o) => {
      o.position.y = (4.81 + height) / 2
      o.scale.y = 4.81 - height
    })
  }
}
