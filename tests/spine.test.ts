import { expect, it } from 'vitest'
import { pt, size, turn } from '../src/math'
import { Spine } from '../src/render/spine'
import { Trail } from '../src/trail'

it.each([pt(240, 240), pt(0, 0), pt(0, -8)])('rounds a bend toward %o without moving the endpoints', (end) => {
  const { points } = new Trail([pt(), pt(240), end], size(1024, 768))
  const spine = new Spine(points.length)
  spine.update(i => points[i], points.length, 37)
  for (const i of [0, points.length - 1]) {
    expect(spine.x(i)).toBeCloseTo(points[i].x)
    expect(spine.y(i)).toBeCloseTo(points[i].y)
  }
  expect(spine.x(40)).toBeLessThan(230)
  for (let i = 1; i < points.length; i++) {
    expect(Math.abs(turn(spine.angle(i - 1), spine.angle(i)))).toBeLessThan(0.25)
  }
})
