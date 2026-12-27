export type Point = { x: number; y: number }
export const pt = (x = 0, y = 0): Point => ({ x, y })
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export const mix = (a: Point, b: Point, t: number) => pt(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)
export const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))
export const wrap = (x: number, span: number) => x - span * Math.floor(x / span + 0.5)
export const tau = Math.PI * 2
export const turn = (a: number, b: number) => wrap(b - a, tau)
export const polar = (a: number, r = 1) => pt(Math.cos(a) * r, Math.sin(a) * r)
export const size = (width: number, height: number) => {
  const scale = 1000 / Math.min(width, height)
  return { w: width * scale, h: height * scale }
}
export type Board = ReturnType<typeof size>
export const project = (p: Point, b: Board) => pt(wrap(p.x, b.w), wrap(p.y, b.h))

export function resample(path: Point[], step: number) {
  const out = [path[0]]
  let left = step
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i],
      d = dist(a, b)
    for (; left <= d; left += step) out.push(mix(a, b, left / d))
    left -= d
  }
  return out
}

export function nearestOn(p: Point, a: Point, b: Point) {
  const x = b.x - a.x,
    y = b.y - a.y
  return mix(a, b, clamp(((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1), 0, 1))
}
