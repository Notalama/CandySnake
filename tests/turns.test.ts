import { expect, it, vi } from 'vitest'
import { bounded, radius } from '../src/free'
import { Game } from '../src/game'
import { dist, pt, size, tau, turn, type Point } from '../src/math'
import { defaults } from '../src/settings'
import { spacing, Trail } from '../src/trail'

const board = size(1024, 768)

function straight() {
  const g = new Game({ ...defaults, turnMode: 'rounded' }, board)
  g.candies = []
  g.trail = new Trail([pt(-510), pt()], board)
  g.steering.align(g.trail)
  return g
}

function hold(g: Game, target: Point | null, steps = 60) {
  for (let i = 0; i < steps; i++) g.tick(1 / 120, target)
}

it.each([-1, 1])('fits a tiny circular gesture to a full-width bend in direction %i', (sign) => {
  const g = straight()
  const trim = vi.fn()
  g.onTrim = trim
  const { distance, length } = g.trail
  for (let j = 0; j <= 120; j++) {
    const a = (j * tau) / 60
    hold(g, pt(12 * Math.sin(a), sign * 12 * (1 - Math.cos(a))), 2)
  }
  expect(g.trail.length).toBe(length)
  expect(trim).not.toHaveBeenCalled()
  expect(g.trail.head.y * sign).toBeCloseTo(2 * radius, 0)
  expect(g.trail.distance - distance).toBeLessThan(tau * radius)
  // The centreline bends on a circle of radius r. The inside edge meets
  // itself at the centre and the outside describes a circle of radius 2r.
  const arc = g.trail.points.filter((p) => p.s >= distance && p.x >= 0)
  expect(arc.length).toBeGreaterThan(17)
  for (const p of arc) expect(Math.abs(dist(p, pt(0, sign * radius)) - radius)).toBeLessThan(1)
  const stop = g.trail.head
  hold(g, pt())
  hold(g, null)
  expect(g.trail.head).toEqual(stop)
  hold(g, pt(-280, sign * 100))
  expect(dist(g.trail.head, pt(-280, sign * 100))).toBeLessThan(1)
})

it('limits curvature on sudden reversals and never jumps to a distant drag', () => {
  const g = straight()
  hold(g, g.trail.head, 1)
  hold(g, pt(-200, 5), 1)
  expect(g.trail.head.x).toBeGreaterThan(0)
  hold(g, pt(-200, 5))
  expect(g.trail.length).toBe(510)
  const { points } = g.trail
  let angle = 0
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i]
    const next = Math.atan2(b.y - a.y, b.x - a.x)
    expect(Math.abs(turn(angle, next))).toBeLessThan(spacing / radius + 0.001)
    angle = next
  }
})

it('keeps the drawing controls precise and restores the saved turn mode in Free Play', () => {
  const g = straight()
  const original = g.trail
  g.apply({ ...g.settings, turnMode: 'segmented' })
  expect(g.trail).toBe(original)
  hold(g, g.trail.head, 1)
  hold(g, pt(145, 105), 1)
  expect(g.trail.head).toEqual(pt(145, 105))
  g.apply({ ...g.settings, turnMode: 'rounded', gameMode: 'drawing' })
  expect(g.turnMode).toBe('direct')
  g.apply({ ...g.settings, gameMode: 'freePlay' })
  expect(g.turnMode).toBe('rounded')
})

it('resumes automatic movement after a turn near the walls, including a mode switch at a corner', () => {
  const g = new Game({ ...defaults }, board)
  g.candies = []
  hold(g, pt(800, 800))
  g.apply({ ...g.settings, turnMode: 'rounded', autoMovement: true, autoSpeed: 'fast' })
  for (let i = 0; i < 30; i++) {
    const start = g.trail.distance
    hold(g, null)
    expect(g.trail.distance - start).toBeCloseTo(115)
    expect(bounded(g.trail.head, board)).toEqual(g.trail.head)
  }
})

it('keeps a smooth, continuous arc when crossing a wrap seam', () => {
  const g = straight()
  g.apply({ ...g.settings, walls: false })
  hold(g, pt(board.w / 2 - 1, 10))
  expect(g.trail.head.x).toBeGreaterThan(board.w / 2)
  const { points } = g.trail
  for (let i = 1; i < points.length; i++)
    expect(dist(points[i], points[i - 1])).toBeLessThanOrEqual(spacing + 1e-6)
})

it('handles repeated tiny loops at the starting pose without cutting off the tail', () => {
  for (const r of [6, 18, 36]) {
    for (const sign of [-1, 1]) {
      const g = new Game({ ...defaults, turnMode: 'rounded' }, board)
      g.candies = []
      const { head, length, distance } = g.trail
      for (let i = 0; i <= 90; i++) {
        const a = (i * tau) / 30
        hold(g, pt(head.x + r * Math.sin(a), head.y + sign * r * (1 - Math.cos(a))), 2)
      }
      expect(g.trail.length).toBe(length)
      expect(g.trail.distance - distance).toBeLessThan(tau * radius)
    }
  }
})

it.each([0.5, 1, 4, 12])(
  'holds a straight line with a noisy drag advancing %i units per tick',
  (speed) => {
    const g = straight()
    const start = g.trail.distance
    for (let i = 0; i <= 360 / speed; i++) {
      g.tick(1 / 120, pt(i * speed, 7 * Math.sin(i * 1.5)))
    }
    expect(g.trail.head).toEqual(pt(360))
    expect(g.trail.distance - start).toBeCloseTo(360)
    expect(g.trail.points.every((p) => p.y === 0)).toBe(true)
    // A slight backtrack while lifting the finger must not start a new arc.
    hold(g, pt(350, -5))
    hold(g, null)
    expect(g.trail.head).toEqual(pt(360))
  },
)

it('ignores a resting finger, including the vertical offset on a touch press', () => {
  const g = new Game({ ...defaults, turnMode: 'rounded' }, board)
  const start = g.trail.head
  for (let i = 0; i < 180; i++) {
    g.tick(1 / 120, pt(start.x + 2 * Math.sin(i), start.y - 34 + 2 * Math.cos(i)))
  }
  expect(g.trail.head).toEqual(start)
})

it('settles onto the new line after a right angle and follows a slow diagonal', () => {
  const g = straight()
  hold(g, pt(120))
  for (let i = 0; i <= 300; i++) g.tick(1 / 120, pt(120 + Math.sin(i) * 2, i))
  expect(dist(g.trail.head, pt(120, 300))).toBeLessThan(4)
  const start = g.trail.distance
  for (let i = 0; i <= 260; i++) {
    g.tick(1 / 120, pt(120 + i, 300 - i + Math.sin(i) * 2))
    if (i > 180) expect(Math.abs(g.trail.head.x + g.trail.head.y - 420)).toBeLessThan(6)
  }
  expect(g.trail.distance - start).toBeLessThan(460)
  const end = g.trail.head
  hold(g, pt(380, 40), 240)
  expect(dist(g.trail.head, end)).toBeLessThan(4)
})

it('stops instead of picking a detour when dragged straight into a wall', () => {
  const g = straight()
  hold(g, pt(800))
  expect(g.trail.head.x).toBeGreaterThan(440)
  expect(g.trail.head.y).toBe(0)
  const stop = g.trail.head
  hold(g, pt(800))
  expect(g.trail.head).toEqual(stop)
  hold(g, pt(300, -240))
  expect(dist(g.trail.head, pt(300, -240))).toBeLessThan(5)
})
