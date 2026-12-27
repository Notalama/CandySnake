import { turn } from '../math'
import { spacing, type Sample } from '../trail'

// Smooth a drawing copy only. Two box filters give a triangular kernel in
// arc length, with constant work per sample regardless of snake length.
export class Spine {
  private scratch: Float64Array
  private data: Float64Array
  constructor(capacity: number) {
    this.scratch = new Float64Array(capacity * 3)
    this.data = new Float64Array(capacity * 3)
  }
  update(get: (i: number) => Sample, count: number, radius: number) {
    const width = Math.max(1, Math.round((radius * 1.4) / spacing))
    let angle = 0
    for (let i = 0; i < count; i++) {
      const p = get(i), a = get(Math.max(0, i - 1)), b = get(Math.min(count - 1, i + 1))
      // Average unwrapped headings too. At a U-turn the tangent vector can
      // vanish, but the tube still needs to fan out through a half-circle.
      if (a.x !== b.x || a.y !== b.y) angle += turn(angle, Math.atan2(b.y - a.y, b.x - a.x))
      this.data[3 * i] = p.x
      this.data[3 * i + 1] = p.y
      this.data[3 * i + 2] = angle
    }
    this.smooth(this.data, this.scratch, count, width)
    this.smooth(this.scratch, this.data, count, width)
  }
  private smooth(input: Float64Array, output: Float64Array, count: number, width: number) {
    for (let axis = 0; axis < 3; axis++) {
      let left = 0, right = 0, sum = 0
      for (let i = 0; i < count; i++) {
        // Shrink the window symmetrically at the ends to pin head and tail.
        const w = Math.min(width, i, count - 1 - i)
        while (right <= i + w) sum += input[3 * right++ + axis]
        while (left < i - w) sum -= input[3 * left++ + axis]
        output[3 * i + axis] = sum / (2 * w + 1)
      }
    }
  }
  x(i: number) { return this.data[3 * i] }
  y(i: number) { return this.data[3 * i + 1] }
  angle(i: number) { return this.data[3 * i + 2] }
}
