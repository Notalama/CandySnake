import * as T from 'three'

const materials = new Map<string, T.MeshPhongMaterial>()
const sphere = new T.SphereGeometry(1, 40, 28)
const bead = new T.SphereGeometry(1, 16, 12)
export function vinyl(color: string, gloss = 0.12) {
  const key = color + gloss
  if (!materials.has(key))
    materials.set(
      key,
      new T.MeshPhongMaterial({
        color,
        specular: new T.Color(gloss, gloss, gloss),
        shininess: 38,
      }),
    )
  return materials.get(key)!
}
export function solid(parent: T.Object3D, geo: T.BufferGeometry, mat: T.Material, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geo, mat)
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}
export function ball(
  parent: T.Object3D,
  color: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h = w,
  d = w,
  gloss = 0.12,
) {
  const obj = solid(parent, w > 12 ? sphere : bead, vinyl(color, gloss), x, y, z)
  obj.scale.set(w, h, d)
  return obj
}
export function stroke(parent: T.Object3D, points: number[][], radius: number, color: string) {
  const curve = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)))
  const mat = vinyl(color, 0.04)
  for (const [x, y, z] of [points[0], points.at(-1)!])
    ball(parent, color, x, y, z, radius, radius, radius, 0.04)
  return solid(parent, new T.TubeGeometry(curve, Math.max(points.length * 2, 16), radius, 10), mat)
}
const plane = new T.PlaneGeometry(2, 2)
let shade: T.MeshBasicMaterial
export function shadow(parent: T.Object3D, x: number, y: number, w: number, h: number) {
  if (!shade) {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const ctx = c.getContext('2d')!,
      grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [r, v] of [
      [0, 0.33],
      [0.4, 0.26],
      [0.65, 0.12],
      [0.85, 0.03],
      [1, 0],
    ])
      grad.addColorStop(r, `rgba(136,67,38,${v})`)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 128, 128)
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    shade = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  }
  const obj = solid(parent, plane, shade, x, y, -2)
  obj.scale.set(w, h, 1)
  return obj
}
