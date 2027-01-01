import { dist, mix, pt, resample, wrap, type Board, type Point } from './math'

export const spacing = 6
export const minimum = 240
export type Sample = Point & { s: number }

// Points stay in one unwrapped coordinate system. Only the index and
// visible copies use modulo coordinates, never the path interpolation.
class Cells {
  buckets = new Map<number, Set<Sample>>()
  constructor(public board: Board) {}
  key(x: number, y: number) {
    const { w, h } = this.board
    return Math.floor(wrap(x, w) / 100) * 65536 + Math.floor(wrap(y, h) / 100)
  }
  add(p: Sample) {
    const key = this.key(p.x, p.y)
    if (!this.buckets.has(key)) this.buckets.set(key, new Set())
    this.buckets.get(key)!.add(p)
  }
  drop(p: Sample) {
    const key = this.key(p.x, p.y),
      set = this.buckets.get(key)!
    set.delete(p)
    if (!set.size) this.buckets.delete(key)
  }
  closest(p: Point, from: number, to: number, radius: number) {
    const { w, h } = this.board
    let best: Sample | undefined
    // Query adjacent tiles as well as adjacent cells at a wrap seam.
    const x = wrap(p.x, w),
      y = wrap(p.y, h)
    for (const dx of [0, x > 0 ? -w : w])
      for (const dy of [0, y > 0 ? -h : h]) {
        if (Math.abs(x + dx) > w / 2 + radius || Math.abs(y + dy) > h / 2 + radius) continue
        for (let i = Math.floor((x + dx - radius) / 100); i <= (x + dx + radius) / 100; i++)
          for (let j = Math.floor((y + dy - radius) / 100); j <= (y + dy + radius) / 100; j++) {
            const set = this.buckets.get(i * 65536 + j)
            if (!set) continue
            for (const a of set) {
              if (a.s < from || a.s > to) continue
              const d = Math.hypot(wrap(a.x - p.x, w), wrap(a.y - p.y, h))
              if (d < radius) {
                best = a
                radius = d
              }
            }
          }
      }
    return best
  }
}

export class Trail {
  points: Sample[]
  head: Point
  distance: number
  length: number
  growth = 0
  private cells: Cells
  private touching = false
  private lastCut = -Infinity
  private anchor: Point
  onArchive?: (points: Sample[]) => void
  constructor(path: Point[], board: Board) {
    this.anchor = { ...path[0] }
    this.points = resample(path, spacing).map((p, i) => ({ ...p, s: i * spacing }))
    this.head = { ...path.at(-1)! }
    const last = this.points.at(-1)!
    this.distance = this.length = last.s + dist(this.head, last)
    this.cells = new Cells(board)
    this.points.forEach((p) => this.cells.add(p))
  }
  get start() {
    return this.distance - this.length
  }
  get tail() {
    if (this.start === 0) return this.anchor
    const [first, next] = this.points
    if (first.s >= this.start) return first
    return mix(first, next ?? this.head, (this.start - first.s) / spacing)
  }
  occupied(p: Point, radius: number) {
    return !!this.cells.closest(p, this.start, this.distance, radius)
  }
  move(next: Point, anchored: boolean) {
    const delta = dist(next, this.head)
    if (!delta) return
    const end = this.distance + delta
    for (let s = this.points.at(-1)!.s + spacing; s <= end; s += spacing) {
      const sample = { ...mix(this.head, next, (s - this.distance) / delta), s }
      this.points.push(sample)
      this.cells.add(sample)
    }
    this.head = next
    this.distance = end
    if (anchored) {
      this.length = end
      if (this.points.length > 1800 && this.onArchive) {
        this.onArchive(this.points.slice(0, 1201))
        for (const p of this.points.splice(0, 1200)) this.cells.drop(p)
      }
    } else {
      const grow = Math.min(delta * 0.82, this.growth)
      this.length = Math.min(12000, this.length + grow)
      this.growth -= grow
      this.prune()
    }
  }
  private prune() {
    while (this.points.length > 1 && this.points[1].s <= this.start)
      this.cells.drop(this.points.shift()!)
  }
  trim(neck = 265) {
    const hit = this.cells.closest(this.head, this.start, this.distance - neck, this.touching ? 84 : 64)
    if (!hit) {
      this.touching = false
      return
    }
    if (this.touching || this.distance - this.lastCut < 165) return
    this.touching = true
    const remaining = Math.max(minimum, this.distance - hit.s)
    if (remaining >= this.length) return
    const cut = this.points.filter((p) => p.s <= this.distance - remaining)
    this.length = remaining
    this.growth = 0
    this.lastCut = this.distance
    this.prune()
    return cut
  }
}

// Return only the translations needed to draw each piece, including
// both halves of a body/head straddling an edge or a corner.
export function tiles(p: Point, board: Board, padding: number) {
  const { w, h } = board,
    ox = -Math.floor(p.x / w + 0.5) * w,
    oy = -Math.floor(p.y / h + 0.5) * h
  const out = [pt(ox, oy)]
  const dx = Math.abs(p.x + ox) > w / 2 - padding ? (p.x + ox > 0 ? -w : w) : 0
  const dy = Math.abs(p.y + oy) > h / 2 - padding ? (p.y + oy > 0 ? -h : h) : 0
  if (dx) out.push(pt(ox + dx, oy))
  if (dy) out.push(pt(ox, oy + dy))
  if (dx && dy) out.push(pt(ox + dx, oy + dy))
  return out
}
