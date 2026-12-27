import * as T from 'three'
import { clamp, type Point } from '../math'
import { ball, shadow, stroke } from './toys'
import { rise } from './stage'

const cocoa = '#492f36'
function build() {
  const root = new T.Group(),
    face = new T.Group()
  shadow(root, 7, -50, 137, 79)
  face.name = 'face'
  root.add(face)
  face.position.set(0, -rise * 110, 110)
  face.rotation.x = 0.21
  // A softly flattened pear, with a warm chin curving up around the smile.
  const skull = ball(face, '#ffffff', 0, 0, 0, 94, 83, 70, 0.09)
  const geo = (skull.geometry = skull.geometry.clone())
  const pos = geo.getAttribute('position')
  const colors: number[] = []
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i),
      x = pos.getX(i)
    pos.setX(i, x * (1 - 0.11 * y))
    const col = new T.Color('#7de0ae').lerp(new T.Color('#b8f0a4'), Math.max(0, y) * 0.45)
    colors.push(col.r, col.g, col.b)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  const mat = (skull.material = skull.material.clone() as T.MeshPhongMaterial)
  mat.vertexColors = true
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 localPos;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nlocalPos=position;',
      )
    shader.fragmentShader =
      'varying vec3 localPos;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      float chin=smoothstep(.402,.432,-localPos.y-.28*localPos.x*localPos.x);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.25,1.18,.76),chin);
    `,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=chin*vec3(.30,.27,.24);`,
      )
  }

  for (const side of [-1, 1]) {
    const eye = new T.Group()
    eye.name = 'eye' + side
    face.add(eye)
    eye.position.set(39 * side, 2, 63)
    eye.rotation.y = 0.23 * side
    ball(eye, '#533339', 0, 0, 1, 17.6, 22.7, 9, 0.045)
    ball(eye, '#301e2a', 0, 2, 3, 16.4, 19.6, 8, 0.04)
    ball(eye, '#fffef5', -5, 9, 10, 5.6, 6.1, 2, 0.05)
    ball(eye, '#fffaf4', 5, -6, 11, 2.7, 2.8, 1, 0.04)
    const lid = new T.Group()
    lid.name = 'lid' + side
    lid.position.copy(eye.position)
    lid.rotation.y = eye.rotation.y
    face.add(lid)
    stroke(
      lid,
      [
        [-13, -2, 4],
        [0, 6, 6],
        [13, -2, 4],
      ],
      3.2,
      cocoa,
    )
    const cheek = ball(face, '#ffa1a4', side * 56, -21, 53, 14.5, 8, 4, 0.05)
    cheek.name = 'cheek' + side
    cheek.rotation.y = 0.53 * side
    cheek.rotation.x = 0.2
    ball(face, '#61ba76', side * 7, -7, 70, 2.2, 2.8, 1, 0)
  }
  stroke(
    face,
    [
      [-15, -21, 67],
      [-11, -26, 67],
      [0, -29, 67],
      [11, -26, 67],
      [15, -21, 67],
    ],
    2.75,
    cocoa,
  )
  ball(face, cocoa, 0, -28, 66, 13.5, 10.8, 2, 0.02).name = 'mouth'
  ball(face, '#f88486', 0, -33, 68, 8, 4.5, 1, 0.02).name = 'tongue'
  // A little blossom clipped to one side of the head.
  const flower = new T.Group()
  flower.position.set(-54, 57, 38)
  flower.rotation.set(-0.32, -0.28, -0.2)
  face.add(flower)
  ball(flower, '#58bb79', -27, -6, -5, 17, 8, 5).rotation.z = 0.35
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4
    ball(flower, '#ff93af', Math.sin(a) * 15, Math.cos(a) * 15, 1, 11.8, 14, 7).rotation.z = -a
  }
  ball(flower, '#ffda59', 0, 0, 9, 10, 10, 7)
  ball(face, '#d8f69d', 12, 56, 50, 10, 6, 2).rotation.x = -0.64
  ball(face, '#d8f69d', 30, 48, 52, 5.4, 4, 2).rotation.x = -0.58
  return root
}

export class Face {
  root: T.Group
  private face: T.Object3D
  private eyes: { eye: T.Object3D; lid: T.Object3D; cheek: T.Object3D; side: number }[]
  private mouth: T.Object3D
  private tongue: T.Object3D
  constructor(original?: Face) {
    this.root = original?.root.clone() ?? build()
    const get = (name: string) => this.root.getObjectByName(name)!
    this.face = get('face')
    this.mouth = get('mouth')
    this.tongue = get('tongue')
    this.eyes = [-1, 1].map((side) => ({
      side,
      eye: get('eye' + side),
      lid: get('lid' + side),
      cheek: get('cheek' + side),
    }))
  }
  pose(t: number, look: Point, joy: number, tilt: number, reduced: boolean) {
    const blink = !reduced && (t % 5.73 > 5.56 || t % 9.43 > 9.29)
    const happy = joy > 0.36
    const pulse = reduced ? 0 : Math.sin(joy * Math.PI)
    const breath = reduced ? 0 : Math.sin(t * 2.15) * 0.014
    this.face.scale.set(1 + pulse * 0.055, 1 + breath - pulse * 0.055, 1)
    this.face.rotation.set(0.22 + look.y * 0.105, look.x * 0.21, reduced ? 0 : 0.06 + tilt)
    for (const { eye, lid, cheek, side } of this.eyes) {
      eye.visible = !(lid.visible = blink || happy)
      eye.position.set(39 * side + look.x * 3, 2 - look.y * 3, 63 - side * look.x * 1.2)
      cheek.scale.x = 14.5 + pulse * 2
    }
    this.tongue.visible = this.mouth.visible = happy
  }
}
