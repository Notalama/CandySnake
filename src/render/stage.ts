import * as T from 'three'
import type { Board } from '../math'

const tilt = Math.PI / 12
export const rise = Math.sin(tilt)
export const squeeze = Math.cos(tilt)

export class Stage {
  renderer: T.WebGLRenderer
  camera = new T.OrthographicCamera(-500, 500, 500, -500, 1, 4000)
  scene = new T.Scene()
  world = new T.Group()
  private key = new T.DirectionalLight(0xfff4e1, 2.05)
  private rim = new T.DirectionalLight(0xfff8ed, 1.05)
  private fill = new T.HemisphereLight(0xfffcff, 0xffdbd0, 1.86)
  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
    })
    this.camera.position.set(0, -rise * 2000, squeeze * 2000)
    this.camera.lookAt(0, 0, 0)
    this.world.scale.y = 1 / squeeze
    this.key.position.set(-4, 6, 8)
    this.rim.position.set(4, 4, -1)
    this.scene.add(this.world, this.key, this.rim, this.fill)
  }
  protected lighting(enhanced: boolean) {
    this.key.intensity = enhanced ? 2.55 : 2.05
    this.rim.color.setHex(enhanced ? 0xcaf5ff : 0xfff8ed)
    this.rim.intensity = enhanced ? 1.85 : 1.05
    this.fill.intensity = enhanced ? 1.12 : 1.86
  }
  resize({ w, h }: Board, width: number, height: number, quality: number) {
    Object.assign(this.camera, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 })
    this.camera.updateProjectionMatrix()
    this.renderer.setPixelRatio(
      Math.min(devicePixelRatio, quality, Math.sqrt(3_200_000 / (width * height))),
    )
    this.renderer.setSize(width, height, false)
  }
}
