import * as T from 'three'
import { Kit, group, ink, iron, ivory, brass, bronze, teal, deep, sea, coral, glow } from './kit'

// The bot rides on two rubber tyres. Its single inspection lens, rotating
// beacon and red tool chest distinguish it from the wind-up couriers.
export function maintenanceBot(k: Kit) {
  const root = new T.Group()
  const wheels = [-1, 1].map((side) => {
    const wheel = group(root, side * 0.205, -0.33, 0)
    k.cylinder(wheel, ink, 0, 0, 0, 0.17, 0.13, 'x')
    k.cylinder(wheel, brass, side * 0.068, 0, 0, 0.112, 0.03, 'x')
    k.cylinder(wheel, deep, side * 0.086, 0, 0, 0.078, 0.015, 'x')
    k.box(wheel, ivory, side * 0.095, 0.048, 0, 0.012, 0.05, 0.024)
    return wheel
  })
  const body = group(root)
  k.box(body, deep, 0, -0.23, 0, 0.43, 0.21, 0.39, 0.066)
  k.box(body, teal, 0, -0.08, 0, 0.5, 0.31, 0.44, 0.078)
  k.cylinder(body, brass, 0, 0.078, 0, 0.203, 0.065)
  k.cylinder(body, iron, 0, 0.133, 0, 0.149, 0.063)
  for (const i of [-1, 0, 1]) k.box(body, ink, i * 0.073, -0.075, 0.222, 0.035, 0.115, 0.016, 0.006)

  // Hinged transverse toolbox with brass catches and an exposed handle.
  k.box(body, bronze, 0, -0.08, -0.28, 0.6, 0.263, 0.2, 0.043)
  k.box(body, coral, 0, -0.024, -0.284, 0.616, 0.135, 0.21, 0.034)
  k.box(body, ink, 0, -0.096, -0.389, 0.57, 0.018, 0.01)
  k.box(body, iron, 0, 0.104, -0.313, 0.205, 0.03, 0.033, 0.01)
  for (const i of [-1, 1]) {
    k.box(body, brass, i * 0.17, -0.095, -0.394, 0.071, 0.089, 0.028, 0.012)
    k.box(body, brass, i * 0.089, 0.069, -0.313, 0.03, 0.075, 0.033)
  }
  k.batch(body)

  const head = group(body, 0, 0.276, 0)
  k.box(head, teal, 0, 0, 0, 0.64, 0.365, 0.475, 0.13)
  k.box(head, deep, 0, -0.011, 0.141, 0.56, 0.295, 0.235, 0.098)
  for (const i of [-1, 1]) {
    k.cylinder(head, brass, i * 0.316, 0, 0, 0.109, 0.068, 'x')
    k.cylinder(head, ivory, i * 0.353, 0, 0, 0.073, 0.02, 'x')
  }
  k.cylinder(head, brass, 0, 0, 0.252, 0.18, 0.094, 'z')
  k.cylinder(head, ink, 0, 0, 0.309, 0.14, 0.037, 'z')
  k.ring(head, sea, 0, 0, 0.332, 0.105, 0.013)
  k.cylinder(head, brass, 0, 0.184, 0, 0.13, 0.042)
  k.batch(head)
  const eye = k.ball(head, glow, 0, 0, 0.336, 0.063, 0.078, 0.024)
  const beacon = group(head, 0, 0.255, 0)
  k.cylinder(beacon, sea, 0, 0, 0, 0.089, 0.105, 'y', 0.86)
  k.cylinder(beacon, deep, 0, 0.067, 0, 0.093, 0.028)
  k.box(beacon, glow, 0, 0, 0.078, 0.081, 0.097, 0.043, 0.015)
  k.box(beacon, brass, 0, 0, -0.072, 0.09, 0.11, 0.041, 0.013)
  const arms = [-1, 1].map((side) => {
    const arm = group(body, 0.29 * side, -0.036, 0)
    k.ball(arm, bronze, 0, 0, 0, 0.09)
    const piston = k.cylinder(arm, brass, 0, -0.108, 0, 0.05, 0.174)
    const claw = group(arm, 0, -0.19, 0)
    k.ball(claw, ink, 0, 0, 0, 0.065)
    k.cylinder(claw, teal, 0, -0.074, 0, 0.082, 0.14, 'y', 0.83)
    k.cylinder(claw, brass, 0, -0.136, 0, 0.083, 0.05)
    for (const i of [-1, 1])
      k.box(claw, ivory, 0.049 * i, -0.202, 0, 0.05, 0.102, 0.069, 0.018).rotation.z = i * 0.22
    return { arm, piston, claw, side }
  })
  let time = 0,
    wave = 0,
    scan = 0
  function animate(dt: number, activity: string, travel: number) {
    time += dt
    wave = T.MathUtils.damp(wave, activity === 'Waving' ? 1 : 0, 12, dt)
    scan = T.MathUtils.damp(scan, activity === 'Inspecting' ? 1 : 0, 8, dt)
    for (const w of wheels) w.rotation.x += travel / 0.17
    body.position.y = 0.009 * Math.sin(time * 5) + 0.04 * wave
    body.rotation.x = scan * 0.12
    body.rotation.y = -0.83 * wave
    head.rotation.y = scan * Math.sin(time * 5) * 0.49 + wave * 0.52
    head.rotation.x = -0.19 + 0.23 * scan * Math.cos(time * 4) - wave * 0.13
    eye.scale.y = 0.078 * (1 - 0.91 * Math.pow(Math.max(0, Math.cos(time * 2.7)), 120))
    beacon.rotation.y += dt * (scan * 9 + 4)
    for (const { arm, piston, claw, side } of arms) {
      const salute = side === 1 ? wave : 0
      // Extend the brass piston to clear the lens, then wave at the elbow.
      const extension = 0.21 * salute + 0.1 * scan
      piston.scale.y = 0.174 + extension
      piston.position.y = -0.108 - extension / 2
      claw.position.y = -0.19 - extension
      arm.rotation.z = side * (0.29 + 1.92 * salute)
      arm.rotation.x = -(0.13 + 1.04 * scan)
      claw.rotation.z = side * salute * (0.79 + 0.84 * Math.sin(time * 15))
      claw.rotation.x = -0.52 * (1 - salute) - scan * (0.12 + 0.48 * Math.sin(time * 9))
    }
  }
  return { root, animate }
}
