import { dist, mix, nearestOn, pt, resample, tau, type Point } from './math'
import type { Candy } from './free'

function round(coords: number[][], passes = 4) {
  let p = coords.map(([x, y]) => pt(x, y))
  for (let k = 0; k < passes; k++) {
    p = p.flatMap((a, i) => {
      const b = p[(i + 1) % p.length]
      return [mix(a, b, 0.25), mix(a, b, 0.75)]
    })
  }
  return p
}
function radial(fn: (a: number) => Point) {
  return Array.from({ length: 180 }, (_, i) => fn((i * tau) / 180))
}
const ellipse = (w: number, h: number) => radial((a) => pt(w * Math.sin(a), -h * Math.cos(a)))
const petal = (n: number, r: number, d: number) =>
  radial((a) => {
    const radius = r + d * Math.cos(n * a)
    return pt(radius * Math.sin(a), -radius * Math.cos(a))
  })
const box = (w: number, h: number) =>
  round([
    [-w, -h],
    [0, -h],
    [w, -h],
    [w, 0],
    [w, h],
    [0, h],
    [-w, h],
    [-w, 0],
  ])
const heart = round([
  [0, -145],
  [125, -307],
  [306, -286],
  [375, -125],
  [308, 45],
  [0, 345],
  [-308, 45],
  [-375, -125],
  [-306, -286],
  [-125, -307],
])
const cloud = round([
  [-222, 191],
  [-352, 146],
  [-358, -8],
  [-248, -94],
  [-192, -91],
  [-163, -235],
  [-5, -282],
  [110, -217],
  [137, -121],
  [232, -152],
  [339, -72],
  [368, 66],
  [285, 183],
  [153, 191],
])
const mirrored = (half: number[][]) =>
  round([
    ...half,
    ...half
      .slice(1, -1)
      .reverse()
      .map(([x, y]) => [-x, y]),
  ])
const star = (outer: number, inner: number) =>
  round(
    Array.from({ length: 10 }, (_, i) => {
      const a = (i * tau) / 10,
        r = i % 2 ? inner : outer
      return [Math.sin(a) * r, -Math.cos(a) * r]
    }),
    3,
  )

export const playgrounds = [
  box(358, 342),
  ellipse(360, 360),
  heart,
  cloud,
  petal(6, 319, 44),
  star(419, 234),
]
export const outlines = [
  ellipse(320, 320),
  ellipse(357, 227),
  round([
    [0, -400],
    [205, -40],
    [403, 284],
    [0, 284],
    [-403, 284],
    [-205, -40],
  ]),
  box(297, 297),
  heart,
  star(420, 180),
  cloud,
  round([
    [0, -161],
    [102, -222],
    [260, -155],
    [305, 1],
    [226, 226],
    [118, 315],
    [0, 281],
    [-118, 315],
    [-226, 226],
    [-305, 1],
    [-260, -155],
    [-102, -222],
    [-20, -160],
    [-25, -274],
    [-126, -354],
    [-214, -336],
    [-148, -250],
    [-44, -248],
  ]),
  round([
    [-359, -222],
    [-177, -84],
    [-58, -179],
    [114, -194],
    [279, -115],
    [365, 0],
    [279, 115],
    [114, 194],
    [-58, 179],
    [-177, 84],
    [-359, 222],
    [-313, 0],
  ]),
  petal(6, 270, 79),
  mirrored([
    [0, -83],
    [157, -294],
    [335, -276],
    [365, -85],
    [206, 29],
    [310, 178],
    [234, 298],
    [99, 265],
    [0, 117],
  ]),
  mirrored([
    [0, -91],
    [57, -99],
    [86, -311],
    [174, -371],
    [244, -286],
    [191, -50],
    [286, 47],
    [270, 232],
    [142, 310],
    [0, 316],
  ]),
]
export const palettes = ['#ffdb90', '#a4dace', '#ffadb7', '#aecdf6', '#c8b4e9', '#ffc194']

export function inside(p: Point, path: Point[]) {
  let yes = false
  for (let i = 0, j = path.length - 1; i < path.length; j = i++) {
    const a = path[i],
      b = path[j]
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) yes = !yes
  }
  return yes
}
export function nearest(p: Point, path: Point[], closed = true) {
  let best = path[0],
    min = Infinity
  for (let i = 0; i < (closed ? path.length : path.length - 1); i++) {
    const q = nearestOn(p, path[i], path[(i + 1) % path.length])
    const d = dist(q, p)
    if (d < min) {
      min = d
      best = q
    }
  }
  return best
}
export function confine(p: Point, path: Point[]) {
  return inside(p, path) ? p : nearest(p, path)
}
export function assist(p: Point, path: Point[], closed = true) {
  const guide = nearest(p, path, closed)
  const d = dist(p, guide)
  return mix(p, guide, Math.max(0, 1 - d / 86) ** 1.3)
}
export function guide(path: Point[], closed = true) {
  const route = closed ? [...path, path[0]] : path
  const length = route.reduce((d, p, i) => i ? d + dist(p, route[i - 1]) : 0, 0)
  const n = Math.max(1, Math.round(length / 119))
  const anchors = resample(route, length / n).slice(closed ? 2 : 1, n)
  const end = route.at(-1)!
  if (!closed) {
    // Keep sweets on the corners of printed strokes. Two close anchors
    // on opposite sides of the apex of A would otherwise overlap.
    const corners = path.filter((p, i) => {
      if (i === 0 || i === path.length - 1) return false
      const a = path[i - 1], b = path[i + 1]
      const dot = (p.x - a.x) * (b.x - p.x) + (p.y - a.y) * (b.y - p.y)
      return dot < dist(a, p) * dist(b, p) * 0.75
    })
    if (dist(end, route[0]) > 65) corners.push(end)
    for (const corner of corners) {
      for (let i = anchors.length - 1; i >= 0; i--)
        if (dist(anchors[i], corner) < 85) anchors.splice(i, 1)
      anchors.push(corner)
    }
  }
  const candies: Candy[] = anchors.map((p, i) => ({
    ...p, kind: [0, 1, 3, 4, 5][i % 5], born: -1,
  }))
  const samples = resample(route, 5)
  if (!closed && dist(samples.at(-1)!, end) > 0.01) samples.push(end)
  return { candies, path: samples }
}

// Mark only points swept by the head. The tail, including the initial short
// section of the outline, never earns progress on its own.
export class Trace {
  private missing: Set<Point>
  constructor(readonly path: Point[]) {
    this.missing = new Set(path)
  }
  visit(a: Point, b: Point, radius: number) {
    const left = Math.min(a.x, b.x) - radius, right = Math.max(a.x, b.x) + radius
    const top = Math.min(a.y, b.y) - radius, bottom = Math.max(a.y, b.y) + radius
    for (const p of this.missing) {
      if (p.x < left || p.x > right || p.y < top || p.y > bottom) continue
      if (dist(nearestOn(p, a, b), p) <= radius) this.missing.delete(p)
    }
  }
  get done() {
    return this.missing.size === 0
  }
  // Point into the gap, clear of the face at its leading edge.
  get hint() {
    const first = this.missing.values().next().value
    if (!first) return
    for (const p of this.missing) {
      if (dist(p, first) >= 35) return p
    }
    return first
  }
}

// Each bit of the mat is painted at most once. Only visit cells within
// one brush radius of a new sample, not the whole drawing each frame.
export class Coverage {
  private data = new Uint8Array(100 * 100)
  private total = 0
  private painted = 0
  constructor(shape: Point[]) {
    for (let i = 0; i < this.data.length; i++) {
      if (inside(pt(((i % 100) - 50) * 9, (Math.floor(i / 100) - 50) * 9), shape)) {
        this.data[i] = 1
        this.total++
      }
    }
  }
  paint(p: Point, r: number) {
    const cx = p.x / 9 + 50,
      cy = p.y / 9 + 50,
      radius = r / 9
    for (let y = Math.ceil(cy - radius); y <= cy + radius; y++)
      for (let x = Math.ceil(cx - radius); x <= cx + radius; x++) {
        const i = x + y * 100
        if (this.data[i] === 1 && (cx - x) ** 2 + (cy - y) ** 2 <= radius * radius) {
          this.data[i] = 2
          this.painted++
        }
      }
  }
  get fraction() {
    return this.painted / this.total
  }
}
