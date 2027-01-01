import { turn } from '../math'
import { spacing, type Sample } from '../trail'

// Smooth only the drawing copy. Two box filters give a triangular kernel
// in arc length, with constant work per sample regardless of snake length.
export class Spine {
  private scratch: Float64Array
  private data: Float64Array
  private headings: Float64Array
  constructor(capacity: number) {
    this.scratch = new Float64Array(capacity * 2)
    this.data = new Float64Array(capacity * 2)
    this.headings = new Float64Array(capacity)
  }
  update(get: (i: number) => Sample, count: number, radius: number, rounded = false) {
    for (let i = 0; i < count; i++) {
      const p = get(i)
      this.data[2 * i] = p.x
      this.data[2 * i + 1] = p.y
    }
    // The steering solver already supplies arcs. Filtering them would reduce
    // the minimum radius and make opposite sides of a U-turn intersect.
    if (!rounded) {
      const width = Math.max(1, Math.round((radius * 0.8) / spacing))
      this.smooth(this.data, this.scratch, count, width)
      this.smooth(this.scratch, this.data, count, width)
    }
    // Derive each normal from the actual edge it spans. An independently
    // averaged heading can turn parallel to that edge at a reversal.
    let angle = 0
    for (let i = 1; i < count; i++) {
      const x = this.x(i) - this.x(i - 1),
        y = this.y(i) - this.y(i - 1)
      if (Math.hypot(x, y) > 1e-6) angle = Math.atan2(y, x)
      this.headings[i - 1] = angle
    }
    this.headings[count - 1] = angle
  }
  private smooth(input: Float64Array, output: Float64Array, count: number, width: number) {
    for (let axis = 0; axis < 2; axis++) {
      let left = 0,
        right = 0,
        sum = 0
      for (let i = 0; i < count; i++) {
        const w = Math.min(width, i, count - 1 - i)
        while (right <= i + w) sum += input[2 * right++ + axis]
        while (left < i - w) sum -= input[2 * left++ + axis]
        output[2 * i + axis] = sum / (2 * w + 1)
      }
    }
  }
  x(i: number) {
    return this.data[2 * i]
  }
  y(i: number) {
    return this.data[2 * i + 1]
  }

  // At a cusp, fan several full cross-sections around the same centre.
  // Reserve one ring per remaining sample even for pathological scribbles.
  rings(count: number, capacity: number, write: (i: number, angle: number) => void) {
    let spare = capacity - count
    for (let i = 0; i < count; i++) {
      const a = this.headings[Math.max(i - 1, 0)]
      const delta = turn(a, this.headings[i])
      const steps = Math.abs(delta) > 0.2 ? Math.min(spare, Math.ceil(Math.abs(delta) / 0.2)) : 0
      if (!steps) write(i, a + delta / 2)
      else {
        for (let j = 0; j <= steps; j++) write(i, a + (delta * j) / steps)
        spare -= steps
      }
    }
  }
}
