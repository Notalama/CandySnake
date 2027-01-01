import { describe, expect, it, vi } from 'vitest'
import { Game } from '../src/game'
import { bounded, initialTrail, spawn, sweets } from '../src/free'
import { lift, Pointer } from '../src/input'
import { Coverage, guide, inside, outlines, playgrounds } from '../src/levels'
import { outlineArt } from '../src/render/illustrations'
import { Clock } from '../src/loop'
import { dist, project, pt, size, type Point } from '../src/math'
import { defaults, readSettings, saveSettings, type Settings } from '../src/settings'
import { minimum, spacing, tiles, Trail } from '../src/trail'

const board = size(1024, 768)
const game = (patch: Partial<Settings> = {}) => new Game({ ...defaults, ...patch }, board, () => 0.2)
function run(g: Game, seconds: number, p: Point | null = null, hz = 60) {
  const clock = new Clock()
  for (let i = 0; i < Math.round(seconds * hz); i++) clock.advance(1 / hz, (dt) => g.tick(dt, p))
}
function reach(g: Game, p: Point) {
  for (let i = 0; i < 600 && !g.celebration && dist(g.trail.head, p) > 2; i++) g.tick(1 / 120, p)
}
describe('movement', () => {
  it('starts still, follows, stops on release and stays still indefinitely', () => {
    const g = game(),
      before = { ...g.trail.head }
    run(g, 12)
    expect(g.trail.head).toEqual(before)
    run(g, 0.4, pt(370, 230))
    expect(g.trail.head.x).toBeGreaterThan(before.x)
    const stop = { ...g.trail.head }
    run(g, 20)
    expect(g.trail.head).toEqual(stop)
  })
  it('reaches a fixed target, remains stable and reverses', () => {
    const g = game()
    for (const target of [pt(400, 0), pt(-380, 0), pt(0, 0), pt(-6, 0)]) {
      run(g, 4, target)
      expect(dist(g.trail.head, target)).toBeLessThan(2)
      const arrived = g.trail.head
      run(g, 1, target)
      expect(g.trail.head).toEqual(arrived)
    }
  })
  it('catches a fresh press smoothly, then tracks slow and fast drags without lag', () => {
    const g = game({ selfCollision: 'overlap' })
    const goal = pt(-500, 300)
    const start = g.trail.head
    g.tick(1 / 120, goal)
    expect(dist(start, g.trail.head)).toBeGreaterThan(10)
    expect(dist(start, g.trail.head)).toBeLessThan(30)
    run(g, 0.3, goal)
    expect(g.trail.head).toEqual(goal)
    for (const p of [pt(-499.5, 300), pt(-440, 240), pt(-300, 200), pt(-385, 245)]) {
      g.tick(1 / 120, p)
      expect(g.trail.head).toEqual(p)
    }
    const last = g.trail.head
    g.tick(1 / 120, null)
    g.tick(1 / 120, pt(500, 0))
    expect(dist(g.trail.head, last)).toBeLessThan(30)
  })
  it('lets a drag take control even at the slowest automatic speed', () => {
    const g = game({ autoMovement: true, autoSpeed: 'verySlow' })
    run(g, 0.25, pt(-350, 0))
    expect(g.trail.head).toEqual(pt(-350, 0))
    const { distance } = g.trail
    run(g, 1)
    expect(g.trail.distance - distance).toBeCloseTo(74)
  })
  it('replays identically from 30 through 120 Hz', () => {
    const games = [30, 60, 120].map((hz) => {
      const g = game()
      run(g, 1, pt(-450, 300), hz)
      return g.trail
    })
    expect(games[0].head).toEqual(games[1].head)
    expect(games[1].points).toEqual(games[2].points)
  })
  it('ignores secondary contacts and stops on cancellation', () => {
    const p = new Pointer(),
      g = game()
    p.down(2, pt(300, 300))
    expect(p.down(3, pt(-100, 0))).toBe(false)
    p.move(3, pt(-300, -300))
    p.clear(3)
    expect(p.target).toEqual(pt(300, 300))
    run(g, 0.2, p.target)
    p.clear(2)
    p.move(3, pt())
    const before = g.trail.head
    run(g, 1, p.target)
    expect(g.trail.head).toEqual(before)
  })
  it('accepts a fresh finger after release while a palm still rests', () => {
    const p = new Pointer()
    p.down(1, pt())
    p.down(2, pt(400, 300))
    p.clear(1)
    expect(p.target).toBeNull()
    expect(p.down(3, pt(50, 60))).toBe(true)
    p.move(2, pt(-400, 300))
    expect(p.target).toEqual(pt(50, 60))
  })
  it('lifts the face above a fingertip but never hides the board edges', () => {
    expect(lift(pt(10, 0), 1000)).toEqual(pt(10, -34))
    for (const y of [-500, -460, 460, 500]) expect(lift(pt(0, y), 1000).y).toBe(y)
    for (let y = -500, last = -Infinity; y <= 500; y += 5) {
      const next = lift(pt(0, y), 1000).y
      expect(next).toBeGreaterThan(last)
      last = next
    }
  })
  it('looks at the finger while moving and only glances at sweets when idle', () => {
    const g = game(),
      head = g.trail.head
    run(g, 5.5)
    expect(Math.hypot(g.look.x, g.look.y)).toBeGreaterThan(0.4)
    expect(g.trail.head).toEqual(head)
    run(g, 0.8, pt(-400, 20))
    expect(g.look.x).toBeLessThan(-0.7)
  })
  it('requires a continuous unmoved press in the corner', () => {
    const p = new Pointer()
    p.down(1, pt(), true, 10)
    expect(p.progress(2510)).toBe(1)
    expect(p.target).toBeNull()
    p.move(1, pt(30, 0))
    expect(p.progress(3000)).toBe(0)
    p.clear()
    p.down(1, pt(), true)
    p.clear()
    expect(p.progress(5000)).toBe(0)
  })
})

describe('sweets, tail and crossings', () => {
  it('does not skip sweets between fast pointer samples', () => {
    const g = game({ selfCollision: 'overlap' })
    g.tick(1 / 120, g.trail.head)
    g.candies = [235, 390].map((x, kind) => ({ x, y: 20, born: 0, kind }))
    const eaten = vi.fn()
    g.onSound = eaten
    g.tick(1 / 120, pt(520, 20))
    expect(eaten).toHaveBeenCalledTimes(2)
    expect(g.trail.head).toEqual(pt(520, 20))
  })
  it('collects, grows from traveled distance and respawns clear of the body', () => {
    const g = game(),
      before = g.trail.length
    g.candies = [{ x: 270, y: 110, born: 0, kind: 2 }]
    run(g, 1, pt(423, 190))
    expect(g.trail.length).toBeGreaterThan(before + 100)
    expect(g.candies).toHaveLength(1)
    const c = g.candies[0]
    expect(bounded(c, board)).toMatchObject({ x: c.x, y: c.y })
    expect(g.trail.occupied(c, 90)).toBe(false)
    const points = g.trail.points
    for (let i = 1; i < points.length; i++)
      expect(dist(points[i - 1], points[i])).toBeLessThanOrEqual(spacing + 1e-6)
  })
  it('caps placement attempts when every point is occupied and randomness repeats', () => {
    let calls = 0
    const trail = initialTrail(board)
    vi.spyOn(trail, 'occupied').mockReturnValue(true)
    const c = spawn(board, trail, sweets(board), 1, 0, () => {
      calls++
      return 0.5
    })
    expect(calls).toBeLessThanOrEqual(96)
    expect(dist(c, trail.head)).toBeGreaterThan(105)
    expect(sweets(board).every((other) => dist(other, c) > 100)).toBe(true)
  })
  it('ignores neck contact and trims only after the distant contact', () => {
    const trail = new Trail([pt(-444), pt(0), pt(210), pt(210, 190), pt(0, 190), pt(0, 63)], board)
    const length = trail.length
    expect(trail.trim()?.length).toBeGreaterThan(0)
    expect(trail.length).toBeCloseTo(length - 444)
    expect(trail.length).toBeGreaterThanOrEqual(minimum)
    const after = trail.length
    trail.move(pt(0, 32), false)
    expect(trail.trim()).toBeUndefined()
    expect(trail.length).toBe(after)
    const short = new Trail([pt(), pt(115), pt(1)], board)
    expect(short.trim()).toBeUndefined()
  })
  it('hands over exactly the removed section, never the part that is kept', () => {
    const g = game()
    g.candies = []
    let cut: { s: number }[] = []
    g.onTrim = (points) => (cut = points)
    g.trail = new Trail(
      [pt(-440, 0), pt(100, 0), pt(300, 0), pt(300, 200), pt(0, 200), pt(0, 90)],
      board,
    )
    const start = g.trail.start
    run(g, 0.5, pt(0, 0))
    expect(cut.length).toBeGreaterThan(10)
    // The tail keeps following until the moment of contact.
    expect(cut[0].s - start).toBeLessThan(60)
    expect(cut.at(-1)!.s).toBeLessThanOrEqual(g.trail.start)
    expect(g.trail.length).toBeGreaterThanOrEqual(minimum)
  })
  it('preserves the whole path in overlap mode and continues past a crossing', () => {
    const g = game({ selfCollision: 'overlap' })
    g.candies = []
    const length = g.trail.length
    run(g, 2, pt(-250, 110))
    expect(g.trail.length).toBe(length)
    expect(g.trail.head.x).toBeLessThan(-230)
  })
})

describe('boundaries', () => {
  it('slides, stops safely and immediately accepts an inward target', () => {
    const g = game()
    run(g, 4, pt(900, 0))
    expect(dist(g.trail.head, bounded(pt(900, 0), board))).toBeLessThan(1.6)
    run(g, 1.5, pt(900, 300))
    expect(g.trail.head.y).toBeGreaterThan(270)
    run(g, 1, pt())
    expect(g.trail.head.x).toBeLessThan(450)
  })
  it('wraps manually and keeps every triangle in one continuous image', () => {
    const g = game({ walls: false })
    run(g, 4, pt(board.w / 2 - 1, 10))
    expect(project(g.trail.head, board).x).toBeLessThan(-500)
    expect(tiles(pt(board.w / 2 - 1, 0), board, 47)).toHaveLength(2)
    for (const [i, p] of g.trail.points.entries())
      if (i) expect(dist(p, g.trail.points[i - 1])).toBeLessThan(6.1)
    expect(g.trail.occupied(pt(-board.w / 2, 10), 30)).toBe(true)
  })
  it('detects a crossing on the far side of the wrap seam', () => {
    const edge = board.w / 2
    const trail = new Trail(
      [pt(-edge + 20, -250), pt(-edge + 20), pt(-edge + 20, 260), pt(edge - 10, 260), pt(edge - 10, 0)],
      board,
    )
    expect(trail.trim()?.length).toBeGreaterThan(0)
  })
  it('orders the four automatic speeds and restores walls after wrapping', () => {
    const distances = Object.values(['verySlow', 'slow', 'medium', 'fast'] as const).map((autoSpeed) => {
      const g = game({ autoMovement: true, autoSpeed })
      const start = g.trail.distance
      run(g, 1)
      return Math.round(g.trail.distance - start)
    })
    expect(distances).toEqual([74, 118, 173, 230])
    const g = game({ autoMovement: true, walls: false })
    run(g, 18)
    g.apply({ ...g.settings, walls: true })
    expect(bounded(g.trail.head, board)).toEqual(g.trail.head)
    expect(g.trail.points.every((p, i, a) => i === 0 || dist(a[i - 1], p) < 6.1)).toBe(true)
  })
  it('continues in automatic mode and turns away from every wall', () => {
    const g = game({ autoMovement: true, autoSpeed: 'fast' })
    run(g, 0.45, pt(300, 20))
    const start = g.trail.head
    run(g, 0.5)
    expect(dist(g.trail.head, start)).toBeGreaterThan(95)
    for (let i = 0; i < 120; i++) {
      const prev = g.trail.head
      run(g, 0.5)
      expect(bounded(g.trail.head, board)).toEqual(g.trail.head)
      expect(dist(prev, g.trail.head)).toBeGreaterThan(5)
    }
  })
  it('preserves the game across orientation changes', () => {
    const g = game()
    run(g, 1, pt(300, 280))
    const h = g.trail.head,
      length = g.trail.length
    g.resize(size(768, 1024))
    expect(dist(g.trail.head, pt(-h.y, h.x))).toBeLessThan(1)
    expect(Math.abs(g.trail.length - length)).toBeLessThan(3)
  })
})

describe('drawing', () => {
  it('keeps tail anchored, grows exactly by travel and preserves free preferences', () => {
    const g = game({ walls: false, autoMovement: true, selfCollision: 'trimTail' })
    g.apply({ ...g.settings, gameMode: 'color' })
    const tail = g.trail.tail,
      before = g.trail.length
    run(g, 1)
    expect(g.trail.length).toBe(before)
    run(g, 0.5, pt(250, 0))
    expect(g.trail.length - before).toBeCloseTo(250 - 12)
    expect(g.trail.tail).toEqual(tail)
    g.apply({ ...g.settings, gameMode: 'freePlay' })
    expect(g.wraps && g.settings.autoMovement).toBe(true)
  })
  it('counts covered area only once', () => {
    const c = new Coverage(playgrounds[1])
    c.paint(pt(), 43)
    const once = c.fraction
    for (let i = 0; i < 100; i++) c.paint(pt(), 43)
    expect(c.fraction).toBe(once)
    c.paint(pt(100, 0), 43)
    expect(c.fraction).toBeGreaterThan(once)
  })
  it.each(playgrounds.map((_, i) => i))(
    'fills playground %i by dragging, then advances',
    (levelIndex) => {
      const g = game({ gameMode: 'color', levelIndex })
      for (let y = -370; y <= 370 && !g.celebration; y += 50) {
        const sign = ((y + 370) / 50) % 2 ? 1 : -1
        for (let x = -370; x <= 370 && !g.celebration; x += 35) {
          const p = pt(sign * x, y)
          if (inside(p, g.shape)) reach(g, p)
        }
      }
      expect(g.coverage!.fraction).toBeGreaterThanOrEqual(0.81)
      expect(g.celebration).toBeGreaterThan(2)
      run(g, 3)
      expect(g.settings.levelIndex).toBe((levelIndex + 1) % 6)
    },
  )
  it.each(outlines.map((_, i) => i))(
    'traces outline %i and advances without perfect aim',
    (levelIndex) => {
      const g = game({ gameMode: 'drawing', levelIndex })
      const path = guide(g.shape).path
      const total = g.candies.length
      let eaten = 0
      g.onSound = (complete) => { if (!complete) eaten++ }
      for (let i = 24; i < path.length + 24 && !g.celebration; i += 9) {
        const p = path[i % path.length]
        run(g, 1 / 30, pt(p.x + 18, p.y - 14))
      }
      expect(eaten).toBe(total)
      expect(g.trace?.done).toBe(true)
      expect(g.celebration).toBeGreaterThan(2)
      expect(g.candies).toHaveLength(0)
      run(g, 3)
      expect(g.settings.levelIndex).toBe((levelIndex + 1) % outlines.length)
      const start = g.trail.head
      run(g, 2)
      expect(g.trail.head).toEqual(start)
    },
  )
  it('keeps the final candy and completes as soon as the head reaches the starting tail', () => {
    const g = game({ gameMode: 'drawing' })
    const candies = [...g.candies]
    for (const p of candies.slice(0, -1)) reach(g, p)
    expect(g.candies).toEqual([candies.at(-1)])
    expect(g.celebration).toBe(0)
    reach(g, candies.at(-1)!)
    expect(g.candies).toHaveLength(0)
    expect(g.celebration).toBe(0)
    expect(g.trace?.hint).toBeDefined()
    expect(dist(g.trace!.hint!, g.trail.tail)).toBeGreaterThan(g.brush)
    run(g, 3)
    expect(g.settings.levelIndex).toBe(0)
    reach(g, g.trail.tail)
    expect(g.celebration).toBeGreaterThan(0)
  })
  it('allows out-of-order pickups but rejects shortcuts through the centre', () => {
    const g = game({ gameMode: 'drawing' })
    for (const p of g.candies.slice().reverse()) {
      reach(g, pt())
      reach(g, p)
    }
    expect(g.candies).toHaveLength(0)
    expect(g.trace?.done).toBe(false)
    expect(g.celebration).toBe(0)
    g.restart()
    expect(g.candies.length).toBeGreaterThan(0)
    expect(g.trace?.done).toBe(false)
  })
  it('only takes a sweet once its centre reaches the visible head', () => {
    const g = game({ gameMode: 'drawing' })
    const candy = g.candies[0]
    const path = g.trace!.path
    const near = path.find((p) => dist(candy, p) < 65)!
    reach(g, near)
    expect(dist(g.trail.head, candy)).toBeGreaterThan(g.faceScale * 94)
    expect(g.candies).toContain(candy)
    reach(g, candy)
    expect(g.candies).not.toContain(candy)
  })
  it('provides a completion illustration for every drawing outline', () => {
    expect(outlineArt).toHaveLength(outlines.length)
  })
  it('allows segmented view in drawing modes while keeping rounded fallback to direct', () => {
    const g = game({ gameMode: 'drawing', turnMode: 'segmented' })
    expect(g.turnMode).toBe('segmented')
    g.apply({ ...g.settings, gameMode: 'color' })
    expect(g.turnMode).toBe('segmented')
    g.apply({ ...g.settings, gameMode: 'alphabet' })
    expect(g.turnMode).toBe('segmented')
    g.apply({ ...g.settings, gameMode: 'drawing', turnMode: 'rounded' })
    expect(g.turnMode).toBe('direct')
    g.apply({ ...g.settings, gameMode: 'freePlay' })
    expect(g.turnMode).toBe('rounded')
  })
  it('bounds live path memory and delivers stationary sections without gaps', () => {
    const g = game({ gameMode: 'drawing' })
    const tail = g.trail.tail
    const chunks: number[] = []
    g.onArchive = (path) => chunks.push(path[0].s, path.at(-1)!.s)
    for (let i = 0; i < 250; i++) reach(g, pt(i % 2 ? 130 : -130, 0))
    expect(chunks.length).toBeGreaterThan(8)
    for (let i = 2; i < chunks.length; i += 2) expect(chunks[i]).toBe(chunks[i - 1])
    expect(g.trail.points.length).toBeLessThanOrEqual(1800)
    expect(g.trail.tail).toEqual(tail)
  })
})

it('starts with sections and sound enabled', () => {
  expect(defaults).toMatchObject({ turnMode: 'segmented', soundEffects: true })
})

it('validates stored preferences and tolerates unavailable storage', () => {
  let value = ''
  vi.stubGlobal('localStorage', {
    getItem: () => value,
    setItem: (_: string, v: string) => {
      value = v
    },
  })
  for (value of [
    'bad json',
    '{}',
    '{"version":0}',
    JSON.stringify({ version: 1, data: { ...defaults, levelIndex: 27 } }),
    JSON.stringify({ version: 1, data: { ...defaults, turnMode: 'invalid' } }),
    JSON.stringify({ version: 1, data: { ...defaults, letterSet: 'invalid' } }),
    JSON.stringify({ version: 1, data: { ...defaults, gameMode: 'alphabet', letterSet: 'latin', levelIndex: 26 } }),
  ])
    expect(readSettings()).toEqual(defaults)
  const { graphics, turnMode, letterSet, ...olderSave } = defaults
  value = JSON.stringify({ version: 1, data: { ...olderSave, walls: false } })
  expect(readSettings()).toEqual({ ...defaults, walls: false })
  saveSettings({ ...defaults, walls: false, graphics: 'classic', turnMode: 'rounded', soundEffects: false })
  expect(readSettings().soundEffects).toBe(false)
  expect(readSettings().turnMode).toBe('rounded')
  expect(readSettings().graphics).toBe('classic')
  expect(readSettings().walls).toBe(false)
  vi.stubGlobal('localStorage', undefined)
  expect(readSettings()).toEqual(defaults)
  expect(() => saveSettings(defaults)).not.toThrow()
  vi.unstubAllGlobals()
})
