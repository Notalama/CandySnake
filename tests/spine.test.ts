import type { Mesh } from 'three'
import { Body } from '../src/render/body'
import { expect, it } from 'vitest'
import { pt, size, turn } from '../src/math'
import { Spine } from '../src/render/spine'
import { Trail } from '../src/trail'

it.each([pt(240, 240), pt(0, 0), pt(0, -8)])(
  'rounds a bend toward %o without moving the endpoints',
  (end) => {
    const { points } = new Trail([pt(), pt(240), end], size(1024, 768))
    const spine = new Spine(points.length)
    spine.update((i) => points[i], points.length, 37)
    for (const i of [0, points.length - 1]) {
      expect(spine.x(i)).toBeCloseTo(points[i].x)
      expect(spine.y(i)).toBeCloseTo(points[i].y)
    }
    expect(spine.x(40)).toBeLessThan(230)
    let previous = 0
    spine.rings(points.length, 256, (i, angle) => {
      expect(Math.abs(turn(previous, angle))).toBeLessThan(0.31)
      previous = angle
    })
  },
)

it('keeps the full projected width through a hairpin, including the join', () => {
  const { points } = new Trail([pt(-270), pt(), pt(-210, 3)], size(1024, 768))
  const body = new Body()
  body.write((i) => points[i], points.length, 0, 37, 0)
  const mesh = body.group.children[1] as Mesh
  const { position, along } = mesh.geometry.attributes
  const rings = mesh.geometry.drawRange.count / (20 * 6) + 1
  expect(rings).toBeGreaterThan(points.length)
  for (let i = 0; i < rings; i++) {
    const k = i * 21
    if (along.getX(k) < 37) continue
    const x = position.getX(k + 20) - position.getX(k)
    const y = position.getY(k + 20) - position.getY(k)
    expect(Math.hypot(x, y)).toBeCloseTo(74, 3)
    const s = along.getX(k)
    if (s === along.getX(k - 21)) continue
    const a = k + 10,
      b = a - 21
    const dx = position.getX(a) - position.getX(b)
    const dy = position.getY(a) - position.getY(b)
    // A full-sized ring pointing along the path still appears paper thin.
    const projected = Math.abs(x * dy - y * dx) / Math.hypot(dx, dy)
    expect(projected).toBeGreaterThan(73.5)
  }
})
