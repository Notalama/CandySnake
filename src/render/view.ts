import * as T from 'three'
import type { Game } from '../game'
import { clamp, dist, mix, project, pt, tau, type Point } from '../math'
import { tiles, type Sample } from '../trail'
import { Body } from './body'
import { candy } from './candy'
import { Face } from './face'
import { paint } from './mat'
import { rise, squeeze, Stage } from './stage'
import { ball } from './toys'

// Old drawing sections are stationary. Bake the actual shaded geometry
// into one fixed-size layer, retained on the CPU for context restoration.
class Archive {
  private scene = new T.Scene()
  private camera = new T.OrthographicCamera(-500, 500, 500, -500, 1, 4000)
  private size = 1536
  private target = new T.WebGLRenderTarget(this.size, this.size, { colorSpace: T.SRGBColorSpace })
  private map = new T.DataTexture(new Uint8Array(this.size * this.size * 4), this.size, this.size)
  private mat = new T.MeshBasicMaterial({ map: this.map, transparent: true, depthWrite: false })
  layer = new T.Mesh(new T.PlaneGeometry(1000, 1000), this.mat)
  // The opaque ribbon again, writing depth so new shadows stay on the mat.
  private ribbon = new T.Mesh(
    this.layer.geometry,
    new T.MeshBasicMaterial({ map: this.map, alphaTest: 0.5 }),
  )
  constructor() {
    this.map.colorSpace = T.SRGBColorSpace
    this.map.minFilter = this.map.magFilter = T.LinearFilter
    this.camera.position.set(0, -rise * 2000, squeeze * 2000)
    this.camera.lookAt(0, 0, 0)
    this.layer.position.set(0, rise * 1260, -squeeze * 1260)
    this.layer.rotation.x = Math.asin(rise)
    this.layer.renderOrder = -10
    this.ribbon.position.set(0, rise * 1010, -squeeze * 1010)
    this.ribbon.rotation.x = this.layer.rotation.x
    this.show(false)
  }
  show(on: boolean) {
    this.layer.visible = this.ribbon.visible = on
  }
  bake(stage: Stage, body: Body, points: Sample[], r: number, mode: Game['turnMode']) {
    const renderer = stage.renderer
    const parent = body.group.parent!
    body.wave = -200
    body.write((i) => points[Math.max(0, i)], points.length, 0, r, 0, mode)
    const group = new T.Group()
    group.scale.y = 1 / squeeze
    group.add(body.group)
    this.scene.add(group, this.layer, this.ribbon)
    // Copy the stored layer verbatim; blending it again would darken it.
    this.mat.blending = T.NoBlending
    body.baking(true)
    renderer.setRenderTarget(this.target)
    renderer.render(this.scene, this.camera)
    renderer.readRenderTargetPixels(this.target, 0, 0, this.size, this.size, this.map.image.data)
    this.map.needsUpdate = true
    this.mat.blending = T.NormalBlending
    body.baking(false)
    this.show(true)
    renderer.setRenderTarget(null)
    this.scene.clear()
    stage.scene.add(this.layer, this.ribbon)
    parent.add(body.group)
  }
}

export class View extends Stage {
  private faces = [new Face()]
  private hint = new T.Mesh(
    new T.RingGeometry(12, 19, 40),
    new T.MeshBasicMaterial({ color: '#ea805e', depthTest: false, transparent: true }),
  )
  private body = new Body()
  private ghost = new Body(true)
  private melting?: { trail: Parameters<Body['update']>[0]; life: number }
  private eaten: { obj: T.Group; from: Point; life: number; size: number }[] = []
  private sweets = new Map<Point, T.Group>()
  private archive?: Archive
  private revision = -1
  private enhanced?: boolean
  private reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private sparks = Array.from({ length: 40 }, (_, i) => {
    const obj = ball(this.world, ['#fffefa', '#ffd278', '#ffa9bd', '#a6e7ca'][i % 4], 0, 0, 0, 1)
    obj.visible = false
    return { obj, life: 0, x: 0, y: 0, vx: 0, vy: 0 }
  })
  private spark = 0
  private lastTime = 0
  private fading = false
  constructor(
    canvas: HTMLCanvasElement,
    private mat: HTMLCanvasElement,
    private game: Game,
  ) {
    super(canvas)
    this.hint.renderOrder = 10
    this.world.add(this.hint)
    this.ghost.group.visible = false
    this.world.add(this.ghost.group, this.body.group, this.faces[0].root)
    game.onBurst = (p, n) => this.burst(p, n)
    game.onTrim = (points) => {
      if (this.reduced.matches || points.length < 2) return
      const last = points.at(-1)!,
        start = points[0].s
      this.melting = {
        life: 1,
        trail: { points, head: last, tail: points[0], start, distance: last.s, length: last.s - start },
      }
    }
    game.onArchive = (points) => {
      this.archive ??= new Archive()
      this.archive.bake(this, this.body, points, game.brush, game.turnMode)
    }
  }
  private burst(p: Point, n: number) {
    if (this.reduced.matches) return
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n + 0.35,
        k = this.sparks[this.spark++ % this.sparks.length]
      Object.assign(k, { life: 1, x: p.x, y: p.y, vx: Math.cos(a) * 85, vy: Math.sin(a) * 85 })
    }
  }
  layout(width: number, height: number, quality: number) {
    this.resize(this.game.board, width, height, quality)
    paint(this.mat, this.game)
  }
  draw() {
    const g = this.game,
      reduced = this.reduced.matches,
      t = reduced ? 0 : g.elapsed
    if (!reduced && g.celebration > 0 && g.celebration < 0.36) {
      this.fading = true
      this.renderer.domElement.style.opacity = String(g.celebration / 0.36)
    } else if (this.fading) {
      const opacity = reduced || g.free ? 1 : Math.min(1, g.elapsed / 0.28)
      this.renderer.domElement.style.opacity = String(opacity)
      this.fading = opacity < 1
    }
    const enhanced = g.settings.graphics === 'enhanced'
    if (this.enhanced !== enhanced) {
      this.enhanced = enhanced
      this.lighting(enhanced)
      this.body.enhanced = this.ghost.enhanced = enhanced
      if (g.revision === this.revision) paint(this.mat, g)
    }
    if (g.revision !== this.revision) {
      this.archive?.show(false)
      this.melting = undefined
      for (const e of this.eaten) this.world.remove(e.obj)
      this.eaten = []
      for (const obj of this.sweets.values()) this.world.remove(obj)
      this.sweets.clear()
      this.revision = g.revision
      paint(this.mat, g)
      if (!g.celebration) for (const s of this.sparks) s.life = 0
    }
    const dt = clamp(g.elapsed - this.lastTime, 0, 0.1)
    this.lastTime = g.elapsed
    this.body.wave = reduced || g.wave < 0 ? -200 : g.trail.distance - g.wave
    this.body.update(g.trail, g.board, g.brush, g.wraps, g.free ? t : 0, g.turnMode)
    const head = g.trail.head
    this.ghost.group.visible = !!this.melting
    if (this.melting) {
      const m = this.melting
      this.ghost.update(m.trail, g.board, Math.max(0.5, g.brush * m.life ** 0.7), g.wraps, 0, g.turnMode)
      m.life -= dt * 2.2
      if (m.life <= 0) this.melting = undefined
    }
    const shifts = g.wraps ? tiles(head, g.board, 142) : [pt()]
    for (let i = 0; i < Math.max(this.faces.length, shifts.length); i++) {
      if (!this.faces[i]) {
        this.faces[i] = new Face(this.faces[0])
        this.world.add(this.faces[i].root)
      }
      const face = this.faces[i]
      face.root.visible = i < shifts.length
      if (!face.root.visible) continue
      face.root.position.set(head.x + shifts[i].x, -head.y - shifts[i].y, 0)
      face.root.scale.setScalar(g.faceScale)
      face.pose(t, g.look, g.joy, g.tilt, reduced)
    }
    for (const [p, obj] of this.sweets)
      if (!g.candies.some((c) => c === p)) {
        this.sweets.delete(p)
        if (reduced) this.world.remove(obj)
        else this.eaten.push({ obj, from: pt(p.x, p.y), life: 1, size: obj.scale.x })
      }
    // A collected sweet slips into the mouth instead of blinking out.
    const mouth = project(head, g.board)
    this.eaten = this.eaten.filter((e) => {
      e.life -= dt * 5
      if (e.life <= 0) {
        this.world.remove(e.obj)
        return false
      }
      const p = mix(mouth, e.from, e.life)
      e.obj.position.set(p.x, -p.y, 60 * (1 - e.life))
      e.obj.scale.setScalar(e.size * (0.25 + 0.75 * e.life))
      return true
    })
    // Even a gap hidden under the starting tail should be easy to find.
    const missed = !g.candies.length && g.trace?.hint
    this.hint.visible = !!missed
    if (missed) {
      this.hint.position.set(missed.x, -missed.y, 0)
      this.hint.scale.setScalar(1 + 0.15 * Math.sin(t * 5))
    }
    // In drawings the closest sweet is a touch larger, a wordless "this way".
    let closest: Point | undefined
    if (!g.free)
      for (const c of g.candies)
        if (!closest || dist(c, head) < dist(closest, head)) closest = c
    for (const c of g.candies) {
      let obj = this.sweets.get(c)
      if (!obj) {
        obj = candy(c.kind)
        this.sweets.set(c, obj)
        this.world.add(obj)
      }
      const phase = 2 * t + c.x * 0.04,
        appear = reduced ? 1 : clamp((g.elapsed - c.born) * 3, 0, 1)
      const near = (obj.userData.near ?? 0) + (Number(c === closest) - (obj.userData.near ?? 0)) * Math.min(1, dt * 7)
      obj.userData.near = near
      obj.scale.setScalar((g.free ? 1.08 : 0.61 + 0.17 * near) * appear)
      obj.position.set(c.x, -c.y + (reduced ? 0 : Math.sin(phase) * 2), 0)
      obj.rotation.z = reduced ? 0 : 0.057 * Math.sin(phase * 0.58)
    }
    for (const s of this.sparks) {
      s.life = Math.max(0, s.life - dt * 1.65)
      s.obj.visible = s.life > 0
      if (!s.obj.visible) continue
      const u = 1 - s.life * s.life
      s.obj.position.set(s.x + s.vx * u, -s.y - s.vy * u + u * 34 - rise * 200, 200)
      s.obj.scale.setScalar(7 * s.life)
    }
    this.renderer.render(this.scene, this.camera)
  }
}
