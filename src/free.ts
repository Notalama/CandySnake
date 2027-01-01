import { clamp, dist, mix, polar, project, pt, turn, type Board, type Point } from './math'
import { spacing, Trail } from './trail'
import { speeds, type Settings } from './settings'

export type Candy = Point & { kind: number; born: number }
export const radius = 37
// Allow for the sagitta of a chord between six-unit trail samples.
const chordAllowance = spacing ** 2 / (4 * radius)
const bend = radius + chordAllowance
export const neckLength = (2 * Math.PI + 3) * bend
export const margin = 120
// Direct steering uncaps drag speed after the initial approach.
const catchUpSpeed = 2800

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
  return pt(
    clamp(p.x, -w / 2 + margin, w / 2 - margin),
    clamp(p.y, -h / 2 + margin, h / 2 - margin),
  )
}

// Freeze the chosen target image until the finger leaves its edge zone.
// This lets a child hold the rim to cross once without chasing a moving goal.
export class Steering {
  angle = 0.72
  private edgeX = 0
  private edgeY = 0
  private last?: Point
  private tracking = false
  private goal?: Point
  private correcting = false
  private anchor?: Point
  private gesture?: { origin: Point; limit: number }
  release() {
    this.tracking = false
    this.last = undefined
    this.goal = undefined
    this.correcting = false
    this.anchor = undefined
    this.gesture = undefined
  }
  follow(p: Point, target: Point, dt: number) {
    const d = dist(p, target)
    if (d > 0) this.angle = Math.atan2(target.y - p.y, target.x - p.x)
    if (this.tracking || d <= catchUpSpeed * dt) {
      this.tracking = true
      return target
    }
    return mix(p, target, (catchUpSpeed * dt) / d)
  }
  private destination(head: Point, target: Point, b: Board, walls: boolean) {
    if (walls) return bounded(target, b)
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
    const goal = pt(axis('x', b.w), axis('y', b.h))
    this.last = target
    return goal
  }
  align(trail: Trail) {
    this.release()
    const p = trail.points.at(-2) ?? trail.tail
    this.angle = Math.atan2(trail.head.y - p.y, trail.head.x - p.x)
  }

  // Integrate short circular arcs, even when the pointer jumps across the mat.
  // The real trail, pickup checks and drawing all receive the same chords.
  rounded(
    trail: Trail,
    target: Point | null,
    dt: number,
    b: Board,
    s: Settings,
    move: (p: Point) => void,
  ) {
    if (!target && !s.autoMovement) return
    const goal = target && this.destination(trail.head, target, b, s.walls)
    this.goal = goal ?? undefined
    let travel = dt * (goal ? catchUpSpeed : speeds[s.autoSpeed])
    const lookahead = 1.2 * radius
    const turnThreshold = 10
    let dragX = 0,
      dragY = 0
    if (goal) {
      // A U-turn can take a semicircle plus a diameter to rejoin the drag.
      // Only net pointer displacement can start a new one.
      const gap = dist(trail.head, goal)
      if (!this.gesture || dist(this.gesture.origin, goal) > 2 * radius) {
        this.gesture = { origin: goal, limit: trail.distance + gap + (Math.PI + 2) * bend }
      }
      travel = Math.min(travel, this.gesture.limit - trail.distance)

      // Estimate direction over a stretch of the drag, rather than the last
      // pointer event. Holding a fingertip on the face includes a small lift.
      this.anchor ??= goal
      const moved = dist(this.anchor, goal)
      if (!this.tracking && gap < radius && moved < 2 * turnThreshold) return
      if (moved > lookahead) this.anchor = mix(goal, this.anchor, lookahead / moved)
      dragX = goal.x - this.anchor.x
      dragY = goal.y - this.anchor.y
    }
    // An established drag needs more sideways clearance than a small loop.
    const lateralLimit = Math.hypot(dragX, dragY) >= radius ? 2 * bend : 1.5 * bend
    while (travel > 0.001) {
      const head = trail.head
      let step = Math.min(travel, spacing / 4)
      let error = 0
      if (goal) {
        const x = goal.x - head.x,
          y = goal.y - head.y
        const v = polar(this.angle)
        const forward = x * v.x + y * v.y
        const side = y * v.x - x * v.y
        const d = Math.hypot(x, y)
        if (d < 0.1) break
        // Stop at the finger's projection. A slight backtrack or a target
        // just beside the head should not initiate a reversal.
        if (Math.abs(side) < lateralLimit && forward > -2 * turnThreshold) {
          if (forward < 0.1 || (d > 2 * turnThreshold && forward < Math.abs(side) * 0.5)) break
          step = Math.min(step, forward)
        }
        this.tracking = true
        // On a straight stroke ignore small sideways errors. Once turning,
        // ease into the drag direction as the head approaches the pointer.
        if (Math.abs(side) > turnThreshold || forward < 0 || d > 2 * bend) this.correcting = true
        if (this.correcting) {
          const lead = clamp(2.5 - d / lookahead, 0, 1)
          const heading = Math.atan2(y + lead * dragY, x + lead * dragX)
          error = (turn(this.angle, heading) * step) / 16
        }
      }
      const limit = 2 * Math.asin(step / (2 * bend))
      const delta = clamp(error, -limit, limit)
      const next = this.arc(trail, step, delta, limit, s.walls ? b : undefined)
      if (!next) break
      move(next)
      travel -= step
    }
  }
  private arc(trail: Trail, step: number, delta: number, limit: number, walls?: Board) {
    const { head, points, distance } = trail
    // Leave enough space to steer parallel before reaching a wall or the
    // incoming strand. A semicircle is the first non-neighbouring contact.
    const clearance = (p: Point, angle: number) => {
      const v = polar(angle)
      let left = Infinity,
        right = Infinity
      if (walls) {
        // Prefer one extra radius of room so a turn can still open up
        // beside the neck. Neither escape circle may leave the play mat
        // unless the other one fits within the hard wall.
        const room = (side: number) =>
          Math.min(
            walls.w / 2 - margin - 2 * bend - Math.abs(p.x + side * bend * v.y),
            walls.h / 2 - margin - 2 * bend - Math.abs(p.y - side * bend * v.x),
          )
        left = room(1)
        right = room(-1)
        if (Math.max(left, right) < -bend - 1e-6) return -Infinity
      }
      for (let i = points.length - 1; i >= 0; i--) {
        const q = points[i],
          age = distance + step - q.s
        if (q.s < trail.start) break
        if (age < Math.PI * bend) continue
        const x = q.x - p.x,
          y = q.y - p.y
        // Keep sliding along the incoming strand on a long reversal. Once
        // separated, more distant crossings use the normal collision rule.
        const far = x * x + y * y >= 16 * bend * bend
        if (age > neckLength) {
          const a = points[i + 1]
          if (far || (a.x - q.x) * v.x + (a.y - q.y) * v.y > -0.9 * spacing) break
        }
        if (far || x * v.x + y * v.y <= 0) continue
        const room = (side: number) =>
          Math.hypot(x - side * bend * v.y, y + side * bend * v.x) -
          bend -
          2 * radius -
          chordAllowance
        // Prioritise neck clearance over the extra wall buffer.
        left = Math.min(left, (room(1) * bend) / chordAllowance)
        right = Math.min(right, (room(-1) * bend) / chordAllowance)
      }
      return Math.max(left, right)
    }
    const sign = delta < 0 ? -1 : 1
    let best = -Infinity,
      next: Point | undefined,
      chosen = 0
    for (const change of [delta, 0, -sign * limit, sign * limit]) {
      const v = polar(this.angle + change / 2, step)
      const p = pt(head.x + v.x, head.y + v.y)
      const room = clearance(p, this.angle + change)
      if (room <= best) continue
      best = room
      next = p
      chosen = change
      if (room >= -1e-6) break
    }
    if (!next && walls) {
      // A resize or mode switch can inherit an outward heading right at
      // the wall, with no space for either arc. Re-enter along the wall.
      const inset = (x: number, span: number) => Math.abs(x) > span / 2 - margin - bend
      const x = inset(head.x, walls.w),
        y = inset(head.y, walls.h)
      const toward = this.goal ?? pt()
      this.angle = Math.atan2(
        y ? -Math.sign(head.y) : Math.sign(toward.y - head.y),
        x ? -Math.sign(head.x) : Math.sign(toward.x - head.x),
      )
      const v = polar(this.angle, step)
      return bounded(pt(head.x + v.x, head.y + v.y), walls)
    }
    if (!next) return
    // Do not start an avoidance manoeuvre on a straight drag into a wall.
    if (this.goal && delta === 0 && chosen !== 0) return
    // Rest against the neck instead of skating away from a tiny gesture.
    if (
      this.goal &&
      chosen !== delta &&
      dist(head, this.goal) < 5 * bend &&
      dist(next, this.goal) >= dist(head, this.goal)
    )
      return
    this.angle += chosen
    return next
  }
  free(head: Point, target: Point | null, dt: number, b: Board, s: Settings) {
    if (target) return this.follow(head, this.destination(head, target, b, s.walls), dt)
    if (!s.autoMovement) return head
    const amount = dt * speeds[s.autoSpeed]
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
