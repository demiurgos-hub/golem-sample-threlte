import * as T from 'three'
import { Kit, group, half, PI, ivory, brass, bronze, teal, ink, glow, coral, type Part } from './kit'
import { rotor } from './station'

// Distant rooftops below the wind line. Only the haze layer is screen-space.
export function horizon(k: Kit) {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 1024
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createLinearGradient(0, 0, 0, 890)
  gradient.addColorStop(0, '#83c8de')
  gradient.addColorStop(0.33, '#c2e6e9')
  gradient.addColorStop(1, '#faf1d9')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 2048, 1024)
  const sunlight = ctx.createRadialGradient(1610, 140, 10, 1610, 140, 760)
  sunlight.addColorStop(0, '#fff2cdab')
  sunlight.addColorStop(1, '#fafade00')
  ctx.fillStyle = sunlight
  ctx.fillRect(0, 0, 2048, 1024)
  ctx.filter = 'blur(12px)'
  for (let layer = 0; layer < 3; layer++) {
    ctx.fillStyle = ['#ffffff1d', '#ffffff31', '#ffffff40'][layer]
    for (let i = 0; i < 38; i++) {
      const x = i * 59
      const y = 114 + layer * 134 + 74 * Math.sin(i * 0.516 + layer * 3) + 21 * Math.sin(i * 3)
      ctx.beginPath()
      ctx.ellipse(x, y, 135, 23 + 10 * Math.cos(i), -0.075, 0, PI * 2)
      ctx.fill()
    }
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  k.textures.add(texture)
  return texture
}

export function skyline(k: Kit, scene: Part) {
  let seed = 21753
  const random = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const bg = group(scene)
  const sails: T.Group[] = []
  function city(x: number, y: number, z: number, r: number, mill: boolean) {
    const g = group(bg, x, y, z)
    g.scale.setScalar(r)
    const base = random() > 0.5 ? '#5e8a97' : '#8c9fa1'
    k.cylinder(g, base, 0, -8, 0, 1.52, 16, 'y', 0.78, 12)
    for (const h of [-0.24, -1.286, -3.89, -4.21, -6.58]) {
      k.cylinder(g, teal, 0, h, 0, 1.52, 0.194, 'y', 1, 12)
      for (let j = 0; j < 7; j++) {
        const a = (PI * (j - 3)) / 6
        k.cylinder(g, glow, Math.sin(a) * 1.231, h - 0.46, Math.cos(a) * 1.231, 0.118, 0.414)
      }
    }
    k.cylinder(g, teal, 0, 0.62, 0, 1.63, 1.34, 'y', 0.117, 12)
    k.cylinder(g, bronze, 0, 1.82, 0, 0.083, 1.845)
    if (mill) sails.push(rotor(k, scene, x, y + 1.23 * r, z + 1.4 * r, 0.715 * r))
    for (const i of [-1, 1]) {
      const h = random() * 3
      k.cylinder(g, bronze, 1.66 * i, h - 5, 0.268, 0.252, 8)
      k.cylinder(g, ivory, 1.66 * i, h - 1, 0.268, 0.315, 0.32)
      k.cylinder(g, teal, 1.66 * i, h - 0.86, 0.268, 0.359, 0.116)
      k.cylinder(g, base, 1.48 * i, -8, 0.268, 0.48, 10)
    }
  }
  for (let i = 0; i < 12; i++)
    city(-21 + random() * 33, random() * 4 - 4.8, -13 - random() * 6, 0.58 + random() * 0.63, false)
  city(-10.56, -0.86, -12.8, 0.85, true)
  city(10.73, -0.2, -9.6, 0.9, true)
  city(5.89, -0.42, -11, 0.86, false)
  city(-8.57, -1.89, -4.62, 0.89, false)
  city(11.57, -1.97, -3.69, 0.75, false)
  city(-1.37, -1.6, -14, 0.71, true)
  // Floating mail packets and striped gas envelopes.
  const airship = group(scene, 2, 2, -10)
  for (let i = 0; i < 5; i++) {
    const start = [0, 0.67, 1.31, PI - 1.31, PI - 0.67, PI]
    const skin = k.shape(
      'skin' + i,
      () => new T.SphereGeometry(1, 28, 12, 0, PI * 2, start[i], start[i + 1] - start[i]),
    )
    const piece = k.mesh(airship, skin, i === 2 ? coral : i % 2 ? ivory : '#dfad76', 0, 0, 0)
    piece.rotation.z = half
    piece.scale.set(0.765, 2.04, 0.765)
  }
  k.box(airship, teal, 0, -1.02, 0, 1.49, 0.409, 0.5, 0.122)
  for (let i = -2; i <= 2; i++) k.box(airship, glow, i * 0.24, -0.984, 0.26, 0.132, 0.113, 0.028)
  for (const i of [-1, 1]) {
    k.cylinder(airship, ink, i * 0.56, -0.74, 0, 0.044, 0.52)
    k.box(airship, coral, 1.84, 0.319 * i, 0, 0.578, 0.664, 0.089, 0.036).rotation.z = 0.34 * i
    k.ring(airship, bronze, 0.53 * i, 0, 0, 0.75, 0.023, 'x')
    k.cylinder(airship, brass, 0.55 * i, -0.887, 0.27, 0.026, 0.356)
  }
  airship.rotation.y = -0.32
  airship.scale.setScalar(0.81)
  k.batch(airship, false)
  k.batch(bg, false)
  const clouds = group(scene)
  const cloud = new T.MeshLambertMaterial({ color: '#e4f6ff', emissive: '#485970' })
  k.paints.set('cloud', cloud)
  const puff = k.shape('puff', () => new T.IcosahedronGeometry(1, 1))
  puff.setAttribute('normal', puff.attributes.position.clone())
  for (let i = 0; i < 54; i++) {
    const x = random() * 43 - 23,
      z = random() * 28 - 20
    const y = z < -9 ? random() * 4 - 8 : random() * 2 - 9.2
    for (let j = 0; j < 7; j++) {
      const r = 0.74 + random() * 2.32
      const c = k.mesh(clouds, puff, cloud, x + random() * 6, y + random(), z + random() * 3)
      c.scale.set(r * 1.35, r * 0.77, r * 1.08)
    }
  }
  k.batch(clouds, false)
  const dust = group(scene)
  for (let i = 0; i < 60; i++) {
    k.ball(
      dust,
      glow,
      random() * 25 - 12,
      random() * 11 - 4,
      random() * 11 - 8,
      0.013 + random() * 0.014,
    )
  }
  k.batch(dust, false)
  return (t: number) => {
    sails.forEach((s, i) => (s.rotation.z = 0.31 * t + i * 2))
    airship.position.y = 2.95 + Math.cos(t * 0.52) * 0.21
    airship.position.x = 2.05 + Math.sin(t * 0.105) * 1.61
    airship.rotation.z = Math.sin(t * 0.55) * 0.067
    clouds.position.x = Math.sin(t * 0.028) * 2.31
    dust.position.x = Math.sin(t * 0.37) * 2
    dust.position.y = Math.sin(t * 0.74) * 0.35
  }
}
