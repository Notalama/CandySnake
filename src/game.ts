import { alphabets } from './alphabet'
import { bounded, initialTrail, margin, neckLength, radius, spawn, Steering, sweets, type Candy } from './free'
import { assist, confine, Coverage, guide, outlines, playgrounds, Trace } from './levels'
import { clamp, dist, mix, project, pt, turn, type Board, type Point } from './math'
import { levelCount, type Settings } from './settings'
import { spacing, Trail, type Sample } from './trail'

const toward = (from: Point, to: Point, amount: number) => {
  const d = dist(from, to) || 1
  return pt(((to.x - from.x) / d) * amount, ((to.y - from.y) / d) * amount)
}

export class Game {
  trail!: Trail
  candies: Candy[] = []
  shape: Point[] = []
  coverage?: Coverage
  steering = new Steering()
  elapsed = 0
  joy = 0
  wave = -200
  look = pt()
  tilt = 0
  celebration = 0
  revision = 0
  trace?: Trace
  strokeIndex = 0
  get letter() {
    const { gameMode, letterSet, levelIndex } = this.settings
    return gameMode === 'alphabet' ? alphabets[letterSet][levelIndex] : undefined
  }
  get strokes() {
    return this.letter?.strokes
  }
  onStroke?: () => void
  private lastStamp = pt()
  onBurst?: (p: Point, count: number) => void
  onTrim?: (points: Sample[]) => void
  onSound?: (complete: boolean) => void
  onAdvance?: (settings: Settings) => void
  onArchive?: (points: Sample[]) => void
  constructor(
    public settings: Settings,
    public board: Board,
    private random = Math.random,
  ) {
    this.restart()
  }
  get free() {
    return this.settings.gameMode === 'freePlay'
  }
  get wraps() {
    return this.free && !this.settings.walls
  }
  get turnMode() {
    return this.free || this.settings.turnMode === 'segmented' ? this.settings.turnMode : 'direct'
  }
  get brush() {
    return this.free ? radius : this.coverage ? 35 : 25
  }
  get faceScale() {
    return this.free ? 0.83 : this.coverage ? 0.64 : 0.58
  }
  // Keep the candy centre inside the visible face (83-unit vertical radius).
  get pickupRadius() {
    return 78 * this.faceScale
  }
  restart() {
    this.revision++
    this.celebration = this.elapsed = this.joy = this.tilt = 0
    this.look = pt()
    this.wave = -200
    this.steering = new Steering()
    this.coverage = undefined
    this.trace = undefined
    this.strokeIndex = 0
    this.shape = []
    const level = this.settings.levelIndex
    if (this.free) {
      this.trail = initialTrail(this.board)
      if (this.turnMode === 'rounded') this.steering.align(this.trail)
      this.candies = sweets(this.board)
    } else if (this.settings.gameMode === 'color') {
      this.shape = playgrounds[level]
      this.coverage = new Coverage(this.shape)
      this.candies = []
      this.trail = new Trail([pt(-109), pt(12)], this.board)
      for (const p of this.trail.points) this.coverage.paint(p, this.brush)
      this.lastStamp = this.trail.head
      this.steering.angle = 0
    } else if (this.strokes) {
      this.beginStroke(this.strokes[0])
    } else {
      this.shape = outlines[level]
      const g = guide(this.shape)
      this.trace = new Trace(g.path)
      this.candies = g.candies
      this.trail = new Trail(g.path.slice(0, 24), this.board)
      // The initial tail already covers the opening stretch of the outline.
      for (let i = 1; i < 24; i++) this.trace.visit(g.path[i - 1], g.path[i], this.brush)
      this.steering.angle = Math.atan2(g.path[23].y - g.path[22].y, g.path[23].x - g.path[22].x)
    }
    this.trail.onArchive = (points) => this.onArchive?.(points)
  }
  private beginStroke(points: Point[]) {
    this.shape = points
    const g = guide(points, false)
    this.trace = new Trace(g.path)
    this.candies = g.candies
    this.steering = new Steering()
    this.trail = new Trail([points[0]], this.board)
  }
  apply(next: Settings) {
    const old = this.settings
    this.settings = { ...next }
    const newAlphabet = next.gameMode === 'alphabet' && old.letterSet !== next.letterSet
    if (newAlphabet || old.gameMode !== next.gameMode || old.levelIndex !== next.levelIndex)
      this.restart()
    else if (this.free && next.walls !== old.walls) this.reframe(this.board, !old.walls)
    else if (this.free && next.turnMode !== old.turnMode) this.steering.align(this.trail)
  }
  resize(board: Board) {
    if (!this.free) {
      this.board = board
      return
    }
    this.reframe(board, this.wraps)
  }
  private reframe(board: Board, wasWrapped: boolean) {
    const old = this.board,
      trail = this.trail
    const changeOrientation = board.w < board.h !== old.w < old.h
    const visible = project(trail.head, old)
    const origin =
      wasWrapped && !this.wraps ? pt(trail.head.x - visible.x, trail.head.y - visible.y) : pt()
    const transform = (p: Point) => {
      const u = (p.x - origin.x) / old.w,
        v = (p.y - origin.y) / old.h
      const q = changeOrientation
        ? board.h > board.w
          ? pt(-v * board.w, u * board.h)
          : pt(v * board.w, -u * board.h)
        : pt(u * board.w, v * board.h)
      if (this.wraps) return q
      // Fold an existing wrapped trail back in at each new wall, preserving
      // continuity instead of drawing a chord between opposite sides.
      const fold = (x: number, span: number) => {
        const d = span - 2 * margin
        return d / 2 - Math.abs(((((x + d / 2) % (2 * d)) + 2 * d) % (2 * d)) - d)
      }
      return wasWrapped ? pt(fold(q.x, board.w), fold(q.y, board.h)) : bounded(q, board)
    }
    const path = [trail.tail, ...trail.points.slice(1), trail.head].map(transform)
    // Expanding Split View can double the length of a horizontal trace.
    // Retain the newest part up to the same cap as normal growth.
    let length = 0,
      first = path.length - 1
    while (first > 0) {
      const step = dist(path[first - 1], path[first])
      if (length + step > 12000) {
        path[first - 1] = mix(path[first], path[first - 1], (12000 - length) / step)
        first--
        break
      }
      length += step
      first--
    }
    this.trail = new Trail(path.slice(first), board)
    this.trail.growth = trail.growth + Math.max(0, trail.length - this.trail.length)
    this.steering = new Steering()
    this.steering.align(this.trail)
    this.candies = this.candies.map((c) => ({
      ...c,
      ...bounded(transform(pt(c.x + origin.x, c.y + origin.y)), board),
    }))
    this.board = board
    this.revision++
  }
  tick(dt: number, target: Point | null) {
    this.elapsed += dt
    this.joy = Math.max(0, this.joy - dt * 1.52)
    if (this.wave >= 0) this.wave += dt * 506
    if (this.celebration > 0) {
      this.celebration -= dt
      this.joy = 0.58
      if (this.celebration <= 0) {
        this.settings = {
          ...this.settings,
          levelIndex: (this.settings.levelIndex + 1) % levelCount(this.settings),
        }
        this.restart()
        this.onAdvance?.(this.settings)
      }
      return
    }
    const trail = this.trail,
      head = trail.head,
      before = this.steering.angle
    if (!target) this.steering.release()
    let next = head
    const rounded = this.turnMode === 'rounded'
    if (rounded) {
      this.steering.rounded(trail, target, dt, this.board, this.settings, p => this.move(p))
      next = trail.head
    } else if (this.free) next = this.steering.free(head, target, dt, this.board, this.settings)
    else if (target) {
      const goal = this.coverage
        ? confine(target, this.shape)
        : assist(bounded(target, this.board), this.shape, !this.strokes)
      next = this.steering.follow(head, goal, dt)
      next = this.coverage ? confine(next, this.shape) : bounded(next, this.board)
    }
    const moving = dist(next, head) > 0.0001
    this.tilt += (clamp(-turn(before, this.steering.angle) * 4, -0.15, 0.15) - this.tilt) * dt * 9
    this.look = mix(this.look, this.gaze(moving, target), dt * (moving ? 10 : 4))
    if (!moving || rounded) return
    this.trace?.visit(head, next, this.pickupRadius)
    // A fast drag can cross several sweets or a wrap seam in one frame.
    // Keep contact checks and paint stamps as dense as the trail samples.
    const steps = Math.ceil(dist(next, head) / spacing)
    for (let i = 1; i <= steps && !this.celebration; i++) {
      const p = i === steps ? next : mix(head, next, i / steps)
      this.move(this.coverage && i < steps ? confine(p, this.shape) : p)
    }
    if (this.trace?.done && !this.candies.length) {
      const nextStroke = this.strokes?.[this.strokeIndex + 1]
      if (nextStroke) {
        this.strokeIndex++
        this.beginStroke(nextStroke)
        this.trail.onArchive = (points) => this.onArchive?.(points)
        this.revision++
        this.onStroke?.()
      } else this.complete()
    }
  }
  private move(next: Point) {
    const trail = this.trail
    trail.move(next, !this.free)
    if (this.free && this.settings.selfCollision === 'trimTail') {
      const cut = trail.trim(this.turnMode === 'rounded' ? neckLength : undefined)
      if (cut?.length) {
        this.onTrim?.(cut)
        const bubbles = cut.filter((_, i) => i % 9 === 0).slice(-16)
        for (const p of bubbles) this.onBurst?.(project(p, this.board), 2)
      }
    }
    if (this.coverage) {
      if (dist(next, this.lastStamp) > 3) {
        this.coverage.paint(next, this.brush)
        this.lastStamp = next
      }
      if (this.coverage.fraction >= 0.81) this.complete()
      return
    }
    const center = project(next, this.board)
    for (let i = this.candies.length - 1; i >= 0; i--) {
      const c = this.candies[i]
      if (dist(c, center) > this.pickupRadius) continue
      this.candies.splice(i, 1)
      this.joy = 1
      this.wave = 0
      this.onBurst?.(c, 7)
      this.onSound?.(false)
      if (this.free) {
        trail.growth = Math.min(12000 - trail.length, trail.growth + 142)
        this.candies.push(spawn(this.board, trail, this.candies, c.kind, this.elapsed, this.random))
      }
    }
  }
  // Eyes follow the finger. At rest they now and then visit the closest sweet.
  private gaze(moving: boolean, target: Point | null) {
    const head = project(this.trail.head, this.board)
    if (moving || target) {
      if (target && !this.wraps && dist(target, head) > 30) return toward(head, target, 1)
      return pt(Math.cos(this.steering.angle), Math.sin(this.steering.angle))
    }
    if (this.elapsed % 7 < 4.6 || !this.candies.length) return pt()
    return toward(
      head,
      this.candies.reduce((a, b) => (dist(b, head) < dist(a, head) ? b : a)),
      0.75,
    )
  }
  private complete() {
    this.celebration = 2.8
    this.joy = 0.7
    this.onSound?.(true)
    if (this.strokes) {
      // The mat holds the separate finished strokes, without connecting lines.
      this.trail = new Trail([this.trail.head], this.board)
      this.revision++
    } else if (this.trace) {
      // Present the clean outline only after every section has been traced.
      const path = this.trace.path
      const end = path.reduce((best, p) =>
        dist(p, this.trail.head) < dist(best, this.trail.head) ? p : best,
      )
      const i = path.indexOf(end)
      this.trail = new Trail([...path.slice(i), ...path.slice(0, i + 1)], this.board)
      this.revision++
    }
    for (let i = 0; i < 5; i++) this.onBurst?.(this.shape[Math.floor((i * this.shape.length) / 5)], 6)
  }
}
