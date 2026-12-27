const step = 1 / 120
export class Clock {
  private remainder = 0
  advance(dt: number, tick: (dt: number) => void) {
    this.remainder += Math.min(0.08, Math.max(0, dt))
    while (this.remainder >= step - 1e-10) {
      tick(step)
      this.remainder -= step
    }
  }
}
