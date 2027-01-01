import * as T from 'three'
import { radius as beadSpacing } from '../free'
import { clamp, dist, type Board } from '../math'
import type { Settings } from '../settings'
import { tiles, type Sample, type Trail } from '../trail'
import { Spine } from './spine'
import { rise, squeeze } from './stage'

// The ribbon is a swept round tube. Depth is biased by path order rather
// than piling up physical height each time the child crosses a line.
const vertexShader = `
  attribute vec3 along;
  #ifdef BEADS
    uniform float beadRadius;
    uniform float relief;
  #endif
  centroid varying vec3 detail;
  varying vec3 n;
  void main() {
    n=normal;
    #ifdef BEADS
      vec3 pos=vec3(along.xy,0.)+position*beadRadius;
      detail=vec3(0.,0.,along.z+normal.z*relief);
    #else
      vec3 pos=position;
      detail=along;
    #endif
    pos.y-=${rise}*pos.z;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
    gl_Position.z=.38-.30*detail.z;
  }`
const fragmentShader = `
  uniform float straight;
  uniform bool enhanced;
  uniform float wave;
  centroid varying vec3 detail;
  varying vec3 n;
  float spot(vec2 p,vec2 center,vec2 size) {
    return 1.-smoothstep(.90,1.05,length((p-center)/size));
  }
  void main() {
    #ifdef SHADOW
      float x=abs(detail.y);
      if(x>.98) discard;
      gl_FragColor=vec4(.30,.105,.032,.23*(1.-smoothstep(.14,1.,x)));
    #else
      // Rotate screen-space normals into the tilted studio lighting.
      vec3 normal=normalize(vec3(n.x,${squeeze}*n.y-${rise}*n.z,${rise}*n.y+${squeeze}*n.z));
      float light=dot(normal,normalize(vec3(-.45,.59,.78)));
      float glow=pow(max(0.,dot(normal,normalize(vec3(-.28,.28,.94)))),21.);
      vec3 color=mix(vec3(.17,.68,.40),vec3(.36,.86,.45),normal.z*.53+.25*light);
      float belly=1.-smoothstep(.26,.31,normal.z);
      color=mix(color,vec3(1.,.90,.62),belly);
      #ifdef BEADS
      vec2 p=n.xy;
      float spots=spot(p,vec2(.09,.18),vec2(.225))+spot(p,vec2(-.22,.38),vec2(.085));
      #else
      vec2 p=vec2(mod(detail.x,96.),detail.y);
      float spots=spot(p,vec2(39.,.13),vec2(14.,.245))
        +spot(p,vec2(56.,-.20),vec2(6.4,.13))+spot(p,vec2(22.,-.20),vec2(5.,.107));
      #endif
      color=mix(color,vec3(.87,.97,.41),spots*.81);
      color*=mix(vec3(.63,.62,.66)+.47*light,vec3(.90)+.10*light,belly);
      color+=.14*glow+.07*pow(1.-max(normal.z,0.),3.);
      #ifndef BEADS
      float pulse=(detail.x-wave)/38.;
      color+=vec3(.25,.18,.04)*exp(-pulse*pulse);
      #endif
      if(enhanced) {
        // Tinted vinyl, warm reflected light and a narrow softbox reflection.
        float facing=clamp(dot(normal,vec3(0.,-.259,.966)),0.,1.);
        float rim=pow(1.-facing,3.);
        float gloss=pow(max(0.,dot(normal,normalize(vec3(-.23,.24,.94)))),72.);
        float bounce=clamp(-normal.y,0.,1.);
        color*=mix(vec3(.48,.68,.82),vec3(1.,1.02,.95),smoothstep(-.3,1.,light));
        color+=vec3(.19,.10,.045)*bounce*bounce;
        color+=vec3(.21,.31,.25)*rim+vec3(.33,.29,.22)*gloss;
      }
      gl_FragColor=vec4(color,1.);
    #endif
    #include <colorspace_fragment>
    #ifdef SHADOW
      gl_FragColor.rgb*=mix(gl_FragColor.a,1.,straight);
    #endif
  }`

class Strip {
  geometry = new T.BufferGeometry()
  mesh: T.Mesh
  position: T.BufferAttribute
  normals: T.BufferAttribute
  along: T.BufferAttribute
  count = 0
  constructor(
    public sides: number,
    capacity: number,
    shade = false,
  ) {
    const n = capacity * (sides + 1)
    const buffer = (key: string) => {
      const a = new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage)
      this.geometry.setAttribute(key, a)
      return a
    }
    this.position = buffer('position')
    this.normals = buffer('normal')
    this.along = buffer('along')
    const indices = new Uint32Array((capacity - 1) * sides * 6)
    for (let i = 0, k = 0; i < capacity - 1; i++)
      for (let j = 0; j < sides; j++) {
        const a = i * (sides + 1) + j,
          b = a + sides + 1
        indices.set([a, b, a + 1, a + 1, b, b + 1], k)
        k += 6
      }
    this.geometry.setIndex(new T.BufferAttribute(indices, 1))
    this.mesh = new T.Mesh(
      this.geometry,
      new T.ShaderMaterial({
        vertexShader,
        fragmentShader,
        defines: shade ? { SHADOW: 1 } : {},
        side: T.DoubleSide,
        uniforms: { straight: { value: 0 }, enhanced: { value: false }, wave: { value: -200 } },
        transparent: shade,
        depthWrite: !shade,
        // Overlapping shadows keep the strongest value and never add up to a
        // smear, even when a child retraces the same line for minutes.
        blending: shade ? T.CustomBlending : T.NormalBlending,
        blendEquation: shade ? T.MaxEquation : T.AddEquation,
        forceSinglePass: true,
      }),
    )
    this.mesh.frustumCulled = false
  }
  commit() {
    for (const attr of [this.position, this.along, this.normals]) {
      attr.clearUpdateRanges()
      attr.addUpdateRange(0, this.count * (this.sides + 1) * 3)
      attr.needsUpdate = true
    }
    this.geometry.setDrawRange(0, Math.max(this.count - 1, 0) * this.sides * 6)
  }
}

// One draw call for the whole chain. Shared geometry also keeps translated
// copies on opposite edges in sync.
class Beads {
  geometry = new T.InstancedBufferGeometry()
  centers = new T.InstancedBufferAttribute(new Float32Array(512 * 3), 3).setUsage(
    T.DynamicDrawUsage,
  )
  material = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    defines: { BEADS: 1 },
    uniforms: { enhanced: { value: false }, beadRadius: { value: 0 }, relief: { value: 0 } },
  })
  mesh = new T.Mesh(this.geometry, this.material)
  constructor() {
    const sphere = new T.SphereGeometry(1, 28, 20)
    this.geometry.setIndex(sphere.index)
    for (const key of ['position', 'normal'])
      this.geometry.setAttribute(key, sphere.getAttribute(key))
    this.geometry.setAttribute('along', this.centers)
    this.geometry.instanceCount = 0
    this.mesh.frustumCulled = false
  }
}

const capacity = 4096
const sides = 20
const angles = Array.from({ length: sides + 1 }, (_, i) => {
  const a = (i / sides - 0.5) * Math.PI
  return { a, sin: Math.sin(a), cos: Math.cos(a) }
})
type Path = Pick<Trail, 'points' | 'head' | 'start' | 'tail' | 'distance' | 'length'>
export class Body {
  group = new T.Group()
  private spine = new Spine(2600)
  private beads = new Beads()
  private tube = new Strip(sides, capacity)
  private shade = new Strip(6, capacity, true)
  private copies = new Map<string, T.Group>()
  private lastHead?: Trail['head']
  private lastMode?: Settings['turnMode']
  private lastRadius = 0
  private meshes: T.Mesh[]
  // A fading section always sorts underneath the living snake.
  constructor(private ghost = false) {
    this.meshes = [this.shade.mesh, this.tube.mesh, this.beads.mesh]
    this.group.add(...this.meshes)
  }
  set enhanced(on: boolean) {
    const material = this.tube.mesh.material as T.ShaderMaterial
    material.uniforms.enhanced.value = this.beads.material.uniforms.enhanced.value = on
  }
  set wave(s: number) {
    const material = this.tube.mesh.material as T.ShaderMaterial
    material.uniforms.wave.value = s
  }
  // The canvas is premultiplied, the stored drawing layer is not.
  baking(on: boolean) {
    const m = this.shade.mesh.material as T.ShaderMaterial
    m.uniforms.straight.value = Number(on)
  }
  update(
    trail: Path,
    board: Board,
    r: number,
    wrap: boolean,
    t: number,
    mode: Settings['turnMode'],
  ) {
    if (!t && this.lastHead === trail.head && mode === this.lastMode && r === this.lastRadius)
      return
    this.lastRadius = r
    this.lastHead = trail.head
    this.lastMode = mode
    const path = trail.points
    const first = path[0]
    const before = trail.start > first.s ? { ...trail.tail, s: trail.start } : first
    const end = { ...trail.head, s: trail.distance }
    const count = path.length + Number(dist(path.at(-1)!, end) > 0.01)
    const get = (i: number) => (i <= 0 ? before : i >= path.length ? end : path[i])
    this.write(get, count, trail.start, r, t, mode)
    // A copy is translated by a whole period. The triangles themselves
    // never run between projected points on opposite screen edges.
    for (const clone of this.copies.values()) clone.visible = false
    for (const mesh of this.meshes) mesh.visible = !wrap
    if (wrap) {
      const used = new Set<string>()
      for (let i = 0; i < count; i += 8)
        for (const shift of tiles(get(i), board, 160)) {
          const key = `${shift.x}:${shift.y}`
          if (used.has(key)) continue
          used.add(key)
          if (!this.copies.has(key)) {
            const copy = new T.Group()
            copy.add(...this.meshes.map((m) => m.clone()))
            this.group.add(copy)
            this.copies.set(key, copy)
          }
          const copy = this.copies.get(key)!
          copy.visible = true
          for (const mesh of copy.children) mesh.visible = true
          copy.position.set(shift.x, -shift.y, 0)
        }
      for (const [key, copy] of this.copies)
        if (!used.has(key)) {
          this.copies.delete(key)
          this.group.remove(copy)
        }
    }
  }
  write(
    get: (i: number) => Sample,
    count: number,
    start: number,
    r: number,
    t: number,
    mode: Settings['turnMode'] = 'direct',
  ) {
    const { tube, shade, beads, spine } = this
    const front = get(count - 1)
    const segmented = mode === 'segmented'
    spine.update(get, count, r, mode === 'rounded')
    // Height wins locally inside folds, path order wins at distant crossings.
    const relief = segmented ? 4 : 2
    const span = Math.max(front.s - start, 1) + relief * r
    const scale = (this.ghost ? 0.2 : 1) / span
    const depth = (s: number) => (this.ghost ? -0.3 : 0) + (s - start) * scale
    let rings = 0,
      sections = 0
    // Anchor spacing to the head, so each bead travels down the path.
    const step = this.ghost ? beadSpacing : Math.max(r, 1)
    let bead = front.s - Math.floor((front.s - start) / step) * step
    spine.rings(count, capacity, (i, angle) => {
      const p = get(i)
      const dx = Math.cos(angle),
        dy = -Math.sin(angle)
      const tail = Math.max(0, p.s - start)
      const end = this.ghost ? Math.min(tail, front.s - p.s) : tail
      const cap = clamp(1 - end / r, 0, 1)
      const radius = r * Math.sqrt(1 - cap * cap)
      const sway = Math.sin(t * 2.2) * 4 * Math.max(0, 1 - tail / 90)
      const x = spine.x(i) - dy * sway,
        y = -spine.y(i) + dx * sway
      const level = depth(p.s)
      const shadowLevel = this.ghost ? -0.4 : Math.max(-0.08, level - 4 * r * scale)
      if (segmented) {
        if (bead <= p.s && sections < beads.centers.count) {
          const prev = Math.max(0, i - 1)
          const f = (p.s - bead) / (p.s - get(prev).s || 1)
          beads.centers.setXYZ(
            sections++,
            x + f * (spine.x(prev) - x),
            y + f * (-spine.y(prev) - y),
            depth(bead),
          )
          bead += step
        }
      } else {
        for (let j = 0; j <= sides; j++) {
          const { a, sin, cos } = angles[j],
            k = rings * (sides + 1) + j
          const offset = sin * radius
          // Cross-sections face the orthographic camera. The two outermost
          // vertices project exactly one diameter apart in every direction.
          tube.position.setXYZ(k, x - dy * offset, y + dx * offset, r + radius * cos)
          const axial = this.ghost && end !== tail ? cap : -cap
          tube.normals.setXYZ(
            k,
            dx * axial - (dy * offset) / r,
            dy * axial + (dx * offset) / r,
            (cos * radius) / r,
          )
          tube.along.setXYZ(k, p.s, a, level + relief * radius * cos * scale)
        }
      }
      for (let j = 0; j <= shade.sides; j++) {
        const s = j / 3 - 1,
          w = s * radius * 1.65,
          k = rings * 7 + j
        shade.position.setXYZ(k, x + 5 - dy * w, y - r * 0.47 + dx * w, 0)
        shade.along.setXYZ(k, p.s, s, shadowLevel)
      }
      rings++
    })
    beads.geometry.instanceCount = sections
    if (segmented) {
      beads.material.uniforms.beadRadius.value = r
      beads.material.uniforms.relief.value = relief * r * scale
      beads.centers.needsUpdate = true
    }
    tube.count = segmented ? 0 : rings
    shade.count = rings
    tube.commit()
    shade.commit()
  }
}
