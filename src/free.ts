import { clamp, dist, polar, project, pt, turn, type Board, type Point } from './math'
import { Trail } from './trail'
import { speeds, type Settings } from './settings'

export type Candy = Point & { kind: number; born: number }
export const radius = 47
export const margin = 135
export const manualSpeed = 264

export function initialTrail(board: Board) {
  const path: Point[] = []
  const knots = [
    [-285, 29],
    [-237, 111],
    [-156, 121],
    [-100, 58],
    [-113, -43],
    [-60, -119],
    [31, -118],
    [106, -51],
    [146, 20],
  ].map(([x, y]) => pt(x, y))
  for (let i = 0; i < knots.length - 1; i++) {
    const a = knots[i - 1] ?? knots[i],
      b = knots[i],
      c = knots[i + 1],
      d = knots[i + 2] ?? c
    for (let j = 0; j < 18; j++) {
      const t = j / 18
      const value = (k: 'x' | 'y') =>
        b[k] +
        0.5 *
          t *
          (c[k] -
            a[k] +
            t * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + t * (3 * (b[k] - c[k]) + d[k] - a[k])))
      path.push(pt(value('x'), value('y')))
    }
  }
  return new Trail([...path, knots.at(-1)!], board)
}

export function sweets({ w, h }: Board): Candy[] {
  const points =
    w >= h
      ? [
          [-0.298, -0.275],
          [0.084, -0.326],
          [0.335, -0.16],
          [0.304, 0.258],
          [-0.36, 0.182],
          [-0.035, 0.306],
        ]
      : [
          [-0.285, -0.313],
          [0.084, -0.358],
          [0.303, -0.202],
          [0.295, 0.26],
          [-0.302, 0.295],
          [-0.041, 0.365],
        ]
  return points.map(([x, y], kind) => ({ x: x * w, y: y * h, kind, born: -1 }))
}

export function spawn(
  board: Board,
  trail: Trail,
  others: Candy[],
  kind: number,
  born: number,
  random = Math.random,
): Candy {
  let best = pt(),
    score = -Infinity
  const { w, h } = board
  const head = project(trail.head, board)
  for (let i = 0; i < 48; i++) {
    // A deterministic grid fallback also handles repeated random samples.
    const k = i - 23
    const u = k < 0 ? random() : (k % 5) / 4,
      v = k < 0 ? random() : Math.floor(k / 5) / 4
    const p = pt((u - 0.5) * (w - 2 * margin), (v - 0.5) * (h - 2 * margin))
    if (p.x > w / 2 - 211 && p.y < 211 - h / 2) continue
    const separation = Math.min(dist(p, head) - 75, ...others.map((o) => dist(o, p)))
    const value = separation - (trail.occupied(p, 108) ? 135 : 0)
    if (value > score) {
      score = value
      best = p
    }
    if (value > 200) break
  }
  return { ...best, kind, born }
}

export function bounded(p: Point, { w, h }: Board) {
  return pt(clamp(p.x, -w / 2 + margin, w / 2 - margin), clamp(p.y, -h / 2 + margin, h / 2 - margin))
}

// Freeze the chosen target image until the finger leaves its edge zone.
// This lets a child hold the rim to cross once without chasing a moving goal.
export class Steering {
  angle = 0.72
  private edgeX = 0
  private edgeY = 0
  private last?: Point
  follow(p: Point, target: Point, amount: number) {
    const d = dist(p, target)
    if (d < 1.6) return p
    const desired = Math.atan2(target.y - p.y, target.x - p.x)
    const delta = turn(this.angle, desired)
    const limit = amount / Math.min(52, d * 0.24)
    this.angle += clamp(delta, -limit, limit)
    if (d <= amount) return target
    const v = polar(this.angle, amount)
    return pt(p.x + v.x, p.y + v.y)
  }
  free(head: Point, target: Point | null, dt: number, b: Board, s: Settings) {
    const amount = dt * (s.autoMovement ? speeds[s.autoSpeed] : manualSpeed)
    if (!target) this.last = undefined
    if (target) {
      let goal = bounded(target, b)
      if (!s.walls) {
        const axis = (k: 'x' | 'y', span: number) => {
          const z = span / 2 - 30,
            sign = Math.sign(target[k])
          const edge = Math.abs(target[k]) > z
          const key = k === 'x' ? 'edgeX' : 'edgeY'
          if (!this.last || (edge && this.last[k] * sign <= z)) {
            this[key] = Math.round(head[k] / span) * span
          }
          return this[key] + (edge ? sign * (span / 2 + 92) : target[k])
        }
        goal = pt(axis('x', b.w), axis('y', b.h))
        this.last = target
      }
      if (!s.autoMovement || dist(goal, head) > 12) {
        const next = this.follow(head, goal, amount)
        if (!s.walls) return next
        const safe = bounded(next, b)
        if (dist(head, safe) > 0.01 || !s.autoMovement) return safe
      }
    }
    if (!s.autoMovement) return head
    if (s.walls) {
      const v = polar(this.angle)
      const away = (x: number, span: number) =>
        -Math.sign(x) * clamp((Math.abs(x) - span / 2 + margin + 105) / 105, 0, 1)
      const x = away(head.x, b.w),
        y = away(head.y, b.h)
      if (x || y) {
        const delta = turn(this.angle, Math.atan2(y, x))
        if (v.x * x + v.y * y < 0.35) this.angle += clamp(delta, -amount / 48, amount / 48)
      }
    }
    const v = polar(this.angle, amount),
      next = pt(head.x + v.x, head.y + v.y)
    return s.walls ? bounded(next, b) : next
  }
}
