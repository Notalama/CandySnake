import { clamp, dist, pt, type Point } from './math'

export class Pointer {
  id: number | null = null
  target: Point | null = null
  private hold?: { start: Point; time: number }
  down(id: number, p: Point, corner = false, time = 0) {
    if (this.id !== null) return false
    this.id = id
    if (corner) this.hold = { start: p, time }
    else this.target = p
    return true
  }
  move(id: number, p: Point) {
    if (this.id !== id) return
    if (this.hold && dist(this.hold.start, p) < 22) return
    this.hold = undefined
    this.target = p
  }
  progress(time: number) {
    return this.hold ? Math.max(0, (time - this.hold.time - 350) / 2150) : 0
  }
  clear(id = this.id) {
    if (id !== this.id) return
    this.id = this.target = null
    this.hold = undefined
  }
}

// Nudge the snake just above a fingertip so its face stays visible. The nudge
// melts away at the top and bottom, keeping every edge reachable.
export function lift(p: Point, height: number) {
  return pt(p.x, p.y - 34 * clamp((height / 2 - Math.abs(p.y) - 60) / 120, 0, 1))
}

export function connect(
  canvas: HTMLCanvasElement,
  isPaused: () => boolean,
  open: () => void,
  nudge: () => boolean,
  onPress: () => void,
) {
  const pointer = new Pointer()
  const stitch = document.querySelector<HTMLElement>('#stitch')!
  const ring = stitch.querySelector('circle')!
  function position(e: PointerEvent) {
    const r = canvas.getBoundingClientRect()
    const k = 1000 / Math.min(r.width, r.height)
    const p = pt((e.clientX - r.left - r.width / 2) * k, (e.clientY - r.top - r.height / 2) * k)
    return e.pointerType === 'touch' && nudge() ? lift(p, r.height * k) : p
  }
  canvas.onpointerdown = (e) => {
    if (isPaused() || e.button !== 0) return
    const r = stitch.getBoundingClientRect()
    const corner =
      Math.hypot(e.clientX - r.x - r.width / 2, e.clientY - r.y - r.height / 2) < r.width * 0.64
    if (pointer.down(e.pointerId, position(e), corner, performance.now())) {
      onPress()
      canvas.setPointerCapture(e.pointerId)
    }
  }
  canvas.onpointermove = (e) => pointer.move(e.pointerId, position(e))
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      (e) => pointer.clear(e.pointerId)
  canvas.oncontextmenu = (e) => e.preventDefault()
  return {
    pointer,
    update(now: number) {
      const progress = pointer.progress(now)
      if (progress >= 1) {
        pointer.clear()
        open()
      }
      ring.style.strokeDashoffset = String(1 - (progress % 1))
    },
  }
}
