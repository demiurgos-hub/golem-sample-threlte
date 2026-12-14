import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export const ink = '#102832',
  iron = '#22414b',
  teal = '#147477',
  sea = '#39ccaa',
  deep = '#095356',
  ivory = '#fff1d0',
  brass = '#e3a258',
  bronze = '#a05a36',
  copper = '#cc7644',
  coral = '#f57558',
  yellow = '#ffb52e',
  steel = '#76979a',
  glow = '#fff4c2'
export const PI = Math.PI,
  half = PI / 2
export type Part = T.Object3D
export type Paint = string | T.Material
export const group = (parent: Part, x = 0, y = 0, z = 0) => {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}

// Canvas-local library. Meshes may come and go independently of pooled resources.
export class Kit {
  shapes = new Map<string, T.BufferGeometry>()
  paints = new Map<string, T.Material>()
  textures = new Set<T.Texture>()
  shape(id: string, make: () => T.BufferGeometry) {
    if (!this.shapes.has(id)) this.shapes.set(id, make())
    return this.shapes.get(id)!
  }
  material(color: Paint) {
    if (typeof color !== 'string') return color
    if (!this.paints.has(color)) {
      const metal = [brass, copper, bronze, steel].includes(color)
      this.paints.set(
        color,
        new T.MeshStandardMaterial({
          color,
          metalness: metal ? 0.39 : 0.085,
          roughness: metal ? 0.36 : 0.56,
          emissive: color === sea || color === glow ? color : 0,
          emissiveIntensity: color === glow ? 1 : 0.42,
        }),
      )
    }
    return this.paints.get(color)!
  }
  paint(id: string, draw: (ctx: CanvasRenderingContext2D) => void, w = 512, h = 128, lit = true) {
    if (!this.paints.has(id)) {
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      draw(canvas.getContext('2d')!)
      const map = new T.CanvasTexture(canvas)
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 4
      this.textures.add(map)
      const params = {
        map,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }
      this.paints.set(id, lit ? new T.MeshStandardMaterial(params) : new T.MeshBasicMaterial(params))
    }
    return this.paints.get(id)!
  }
  label(text: string, color = ivory) {
    return this.paint(text + color, (ctx) => {
      ctx.fillStyle = color
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = '900 110px Arial'
      ctx.fillText(text, 256, 69, 506)
    })
  }
  mesh(parent: Part, geo: T.BufferGeometry, paint: Paint, x: number, y: number, z: number) {
    const m = new T.Mesh(geo, this.material(paint))
    m.position.set(x, y, z)
    m.castShadow = m.receiveShadow = !m.material.transparent
    parent.add(m)
    return m
  }
  box(
    parent: Part,
    paint: Paint,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
  ) {
    const geo = r
      ? this.shape('round' + [w, h, d, r], () => new RoundedBoxGeometry(w, h, d, 1, r))
      : this.shape('box', () => new T.BoxGeometry())
    const m = this.mesh(parent, geo, paint, x, y, z)
    if (!r) m.scale.set(w, h, d)
    return m
  }
  cylinder(
    parent: Part,
    paint: Paint,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    axis = 'y',
    ratio = 1,
    n = 20,
  ) {
    const m = this.mesh(
      parent,
      this.shape('cyl' + [n, ratio], () => new T.CylinderGeometry(ratio, 1, 1, n)),
      paint,
      x,
      y,
      z,
    )
    m.scale.set(r, h, r)
    if (axis === 'z') m.rotation.x = half
    if (axis === 'x') m.rotation.z = half
    return m
  }
  ring(
    parent: Part,
    paint: Paint,
    x: number,
    y: number,
    z: number,
    r: number,
    tube: number,
    axis = 'z',
  ) {
    const m = this.mesh(
      parent,
      this.shape('ring' + [r, tube], () => new T.TorusGeometry(r, tube, 8, 36)),
      paint,
      x,
      y,
      z,
    )
    if (axis === 'y') m.rotation.x = half
    if (axis === 'x') m.rotation.y = half
    return m
  }
  ball(parent: Part, paint: Paint, x: number, y: number, z: number, w: number, h = w, d = w) {
    const m = this.mesh(
      parent,
      this.shape('ball', () => new T.SphereGeometry(1, 16, 10)),
      paint,
      x,
      y,
      z,
    )
    m.scale.set(w, h, d)
    return m
  }
  decal(parent: Part, paint: Paint, x: number, y: number, z: number, w: number, h: number, top = false) {
    const m = this.mesh(
      parent,
      this.shape('plane', () => new T.PlaneGeometry()),
      paint,
      x,
      y,
      z,
    )
    m.scale.set(w, h, 1)
    if (top) m.rotation.x = -half
    m.castShadow = m.receiveShadow = false
    return m
  }
  shade(parent: Part, x: number, y: number, z: number, w: number, d: number) {
    const mat = this.paint(
      'shadow',
      (ctx) => {
        const grad = ctx.createRadialGradient(64, 64, 3, 64, 64, 64)
        grad.addColorStop(0, '#061322bd')
        grad.addColorStop(0.55, '#06132261')
        grad.addColorStop(1, '#06132200')
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, 128, 128)
      },
      128,
      128,
      false,
    )
    return this.decal(parent, mat, x, y, z, w, d, true)
  }
  stripes(parent: Part, x: number, y: number, z: number, w: number, h: number, top = false) {
    const mat = this.paint(
      'stripes',
      (ctx) => {
        ctx.fillStyle = ink
        ctx.fillRect(0, 0, 512, 64)
        ctx.fillStyle = ivory
        for (let i = -1; i < 9; i++) {
          ctx.beginPath()
          ctx.moveTo(i * 64, 64)
          ctx.lineTo(i * 64 + 32, 64)
          ctx.lineTo(i * 64 + 68, 0)
          ctx.lineTo(i * 64 + 36, 0)
          ctx.fill()
        }
      },
      512,
      64,
    )
    return this.decal(parent, mat, x, y, z, w, h, top)
  }
  // Fold rigid details into GPU instances, in the local frame of their assembly.
  batch(root: Part, shadows = true) {
    root.updateWorldMatrix(true, true)
    const inverse = root.matrixWorld.clone().invert()
    const buckets = new Map<string, T.Mesh[]>()
    root.traverse((o) => {
      if (!(o instanceof T.Mesh) || o instanceof T.InstancedMesh) return
      if (!shadows) o.castShadow = o.receiveShadow = false
      if (o.material.transparent) return
      const key = o.geometry.uuid + o.material.uuid
      if (!buckets.has(key)) buckets.set(key, [])
      buckets.get(key)!.push(o)
    })
    for (const meshes of buckets.values()) {
      if (meshes.length < 2) continue
      const mesh = new T.InstancedMesh(meshes[0].geometry, meshes[0].material, meshes.length)
      meshes.forEach((m, i) => {
        mesh.setMatrixAt(i, new T.Matrix4().multiplyMatrices(inverse, m.matrixWorld))
        m.removeFromParent()
      })
      mesh.castShadow = mesh.receiveShadow = shadows
      root.add(mesh)
    }
  }
  dispose() {
    this.textures.forEach((t) => t.dispose())
    this.paints.forEach((m) => m.dispose())
    this.shapes.forEach((g) => g.dispose())
  }
}
export function remove(root: Part) {
  root.removeFromParent()
  root.traverse((o) => {
    if (o instanceof T.InstancedMesh) o.dispose()
  })
}
