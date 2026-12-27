import * as T from 'three'
import { tau } from '../math'
import { ball, shadow, solid, stroke, vinyl } from './toys'

const milk = '#fff9e7'

function wrapped(group: T.Group, blue: boolean) {
  const base = blue ? '#7fcbf7' : '#ff8aa6',
    foil = blue ? '#a6e2fb' : '#ffb0c1'
  for (const s of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      const fold = ball(group, foil, s * 47, i * 10, 1, 18, 9, 8, 0.22)
      fold.rotation.z = i * s * 0.48
      fold.position.z = i === 0 ? 4 : 0
    }
    ball(group, base, s * 34, 0, 3, 6, 12, 12)
  }
  const sweet = ball(group, base, 0, 0, 4, 38, 31, 29, 0.25)
  sweet.material = sweet.material.clone()
  sweet.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 candyPos;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ncandyPos=position;',
      )
    shader.fragmentShader =
      'varying vec3 candyPos;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      float band=abs(abs(candyPos.x-.42*candyPos.y+.08*candyPos.z)-.33);
      diffuseColor.rgb=mix(vec3(1.,.94,.79),diffuseColor.rgb,smoothstep(.097,.133,band));`,
      )
  }
  group.rotation.z = blue ? -0.36 : 0.32
}

function pop(group: T.Group) {
  stroke(
    group,
    [
      [0, -72, 0],
      [0, 0, 0],
    ],
    5.5,
    '#ffedce',
  )
  ball(group, '#b795ea', 0, 9, 2, 44, 44, 22, 0.2)
  const line = []
  for (let i = 0; i <= 110; i++) {
    const t = i / 110,
      a = t * tau * 2.23,
      r = t * 40
    line.push([r * Math.cos(a), 9 + r * Math.sin(a), 2 + 22 * Math.sqrt(1 - (r / 44) ** 2)])
  }
  stroke(group, line, 5.3, '#fff2f6')
  group.rotation.z = -0.46
}

function gummy(group: T.Group, star: boolean) {
  // Puff a rounded outline up in concentric rings like a jelly mould.
  const points = star
    ? Array.from({ length: 10 }, (_, i) => {
        const a = (i * Math.PI) / 5,
          r = i % 2 ? 29 : 48
        return new T.Vector3(Math.sin(a) * r, Math.cos(a) * r, 0)
      })
    : [
        [0, 24],
        [19, 35],
        [39, 26],
        [41, 4],
        [28, -15],
        [0, -39],
        [-28, -15],
        [-41, 4],
        [-39, 26],
        [-19, 35],
      ].map(([x, y]) => new T.Vector3(x, y, 0))
  const curve = new T.CatmullRomCurve3(points, true)
  const geo = new T.BufferGeometry(),
    vertices: number[] = [],
    indices: number[] = []
  const n = 100
  for (let j = 0; j <= 24; j++) {
    const a = Math.PI * (j / 24 - 0.5),
      k = Math.cos(a) ** 0.63
    for (let i = 0; i < n; i++) {
      const p = curve.getPoint(i / n),
        b = j * n + i,
        c = j * n + ((i + 1) % n)
      vertices.push(k * p.x, k * p.y, 6 + 20 * Math.sin(a))
      if (j) indices.push(b - n, b, c, c, c - n, b - n)
    }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  solid(group, geo, vinyl(star ? '#ffd050' : '#ff8399', 0.22))
  group.rotation.z = star ? -0.21 : 0.23
  ball(
    group,
    star ? '#fff4b1' : '#ffd9d6',
    star ? -7 : -19,
    star ? 10 : 13,
    25,
    star ? 6 : 7,
    3.4,
    2,
  ).rotation.z = 0.58
}
function donut(group: T.Group) {
  solid(group, new T.TorusGeometry(28, 16, 24, 56), vinyl('#e79953'))
  const icing = new T.TorusGeometry(28, 16.6, 32, 96, Math.PI * 2)
  const pos = icing.getAttribute('position')
  for (let i = 0; i < pos.count; i++) {
    const a = Math.atan2(pos.getY(i), pos.getX(i))
    pos.setZ(i, pos.getZ(i) * 0.68 + 6.5 + Math.cos(9 * a) * 2)
  }
  icing.computeVertexNormals()
  solid(group, icing, vinyl('#ffa6cc', 0.18))
  for (let i = 0; i < 15; i++) {
    const a = (i * tau) / 15,
      r = 28 + 5 * Math.sin(i * 6.9)
    ball(
      group,
      [milk, '#59d6cd', '#ffe56e', '#f6607c'][i % 4],
      r * Math.cos(a),
      r * Math.sin(a),
      17 + 2 * Math.cos(a * 9),
      4.8,
      2,
      1.9,
    ).rotation.z = i * 2.4
  }
}

const models: T.Group[] = []
export function candy(kind: number) {
  if (!models[kind]) {
    const root = new T.Group(),
      toy = new T.Group()
    root.add(toy)
    toy.position.set(0, -6, 31)
    toy.rotation.x = 0.12
    shadow(root, 5, -19, kind === 0 || kind === 4 ? 82 : 64, 49)
    if (kind === 0 || kind === 4) wrapped(toy, kind === 4)
    if (kind === 1 || kind === 3) gummy(toy, kind === 1)
    if (kind === 2) pop(toy)
    if (kind === 5) donut(toy)
    models[kind] = root
  }
  return models[kind].clone()
}
