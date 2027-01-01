import { alphabet } from '../alphabet'
import { palettes } from '../levels'
import type { Game } from '../game'
import { dist, resample, tau } from '../math'
import { drawAlphabetCard, drawOutlineArt } from './illustrations'

const pale = (hex: string) => {
  const channel = (i: number) => Math.round(255 * 0.8 + parseInt(hex.slice(i, i + 2), 16) * 0.2)
  return `rgb(${channel(1)} ${channel(3)} ${channel(5)})`
}

// A tiny repeating weave is composited only when the mat changes.
function weave(c: CanvasRenderingContext2D, w: number, h: number) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 12
  const t = tile.getContext('2d')!
  for (let x = 0; x < 12; x += 6) {
    for (let y = 0; y < 12; y += 6) {
      t.save()
      t.translate(x + 3, y + 3)
      if (x === y) t.rotate(Math.PI / 2)
      t.fillStyle = '#b7613a12'
      t.fillRect(-3, 1, 6, 1)
      t.fillStyle = '#ffffff58'
      t.fillRect(-2, -2, 4, 1)
      t.restore()
    }
  }
  c.fillStyle = c.createPattern(tile, 'repeat')!
  c.fillRect(-w / 2, -h / 2, w, h)
}

export function paint(canvas: HTMLCanvasElement, game: Game) {
  const { w, h } = game.board
  const scale = Math.min(2, (canvas.clientHeight / h) * devicePixelRatio)
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  const c = canvas.getContext('2d')!
  c.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2)
  const rect = (inset: number, r = 100) => {
    c.beginPath()
    c.roundRect(-w / 2 + inset, -h / 2 + inset, w - 2 * inset, h - 2 * inset, r)
  }
  const enhanced = game.settings.graphics === 'enhanced'
  c.fillStyle = enhanced ? '#f59d94' : '#ffc6ba'
  c.fillRect(-w / 2, -h / 2, w, h)
  c.fillStyle = '#fff9d933'
  for (let i = -Math.max(w, h) / 2; i < Math.max(w, h) / 2; i += 54) {
    c.fillRect(i, -h / 2, 27, h)
    c.fillRect(-w / 2, i, w, 27)
  }
  const board = () => {
    if (game.wraps) {
      c.beginPath()
      c.rect(-w / 2, -h / 2, w, h)
    } else rect(44, 93)
  }
  c.save()
  board()
  c.shadowBlur = 11 * scale
  c.shadowColor = '#cc7868'
  c.shadowOffsetY = 5 * scale
  c.fillStyle = '#fff5da'
  c.fill()
  c.restore()
  if (!game.wraps) {
    rect(23, 113)
    c.lineCap = 'round'
    c.strokeStyle = '#fff6df'
    c.lineWidth = 3.6
    c.setLineDash([11, 11])
    c.stroke()
    c.setLineDash([])
    board()
    c.lineWidth = 12
    c.strokeStyle = '#ffedcf'
    c.stroke()
    c.lineWidth = 5
    c.strokeStyle = '#fffce9'
    c.stroke()
  }
  board()
  c.save()
  c.clip()
  const light = c.createRadialGradient(-80, -120, 35, 0, 0, Math.max(w, h) * 0.7)
  light.addColorStop(0, '#fff9e9')
  light.addColorStop(0.78, enhanced ? '#ffedcd' : '#fff3d9')
  light.addColorStop(1, enhanced ? '#ffd9b9' : '#ffeaca')
  c.fillStyle = light
  c.fillRect(-w / 2, -h / 2, w, h)
  if (!game.wraps) {
    board()
    c.strokeStyle = '#dc986838'
    c.lineWidth = 5
    c.shadowColor = '#d3905f87'
    c.shadowBlur = 12 * scale
    c.shadowOffsetY = 6 * scale
    c.stroke()
    c.shadowColor = 'transparent'
  }
  if (enhanced) {
    weave(c, w, h)
    if (!game.wraps) {
      rect(62, 78)
      c.setLineDash([9, 8])
      c.lineWidth = 3
      c.lineCap = 'round'
      c.strokeStyle = '#c67f5559'
      c.stroke()
      c.setLineDash([])
    }
  }
  // Tone-on-tone fabric print. Keep the large contrasting shapes for toys.
  let seed = 7913
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < (w * h) / 11500; i++) {
    const x = (random() - 0.5) * w,
      y = (random() - 0.5) * h
    const r = 2 + random() * 2.4
    c.fillStyle = i % 3 ? '#edb97240' : '#ffffffcc'
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    c.fill()
  }
  for (const [u, v, a] of [
    [-0.39, -0.111, 0.32],
    [-0.153, -0.35, -0.3],
    [0.23, -0.234, 0.32],
    [-0.225, 0.323, 0.18],
    [0.395, 0.026, -0.26],
    [0.131, 0.211, -0.28],
    [-0.06, 0.223, 0.45],
  ]) {
    c.save()
    c.translate(u * w, v * h)
    c.rotate(a)
    c.fillStyle = '#f5d39460'
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2)
      c.beginPath()
      c.ellipse(0, 5, 3.3, 7, 0, 0, tau)
      c.fill()
    }
    c.restore()
  }
  c.restore()
  if (game.strokes) {
    drawAlphabetCard(
      c,
      alphabet[game.settings.levelIndex].label,
      game.board,
      game.celebration > 0,
      scale,
    )
    c.lineCap = c.lineJoin = 'round'
    game.strokes.forEach((stroke, i) => {
      const done = game.celebration > 0 || i < game.strokeIndex
      const active = !done && i === game.strokeIndex
      c.beginPath()
      for (const p of stroke) c.lineTo(p.x, p.y)
      if (done) {
        c.strokeStyle = '#509c75'
        c.lineWidth = game.brush * 2
        c.stroke()
        c.strokeStyle = '#83e5a4'
        c.lineWidth = game.brush * 1.75
        c.stroke()
        c.strokeStyle = '#b4f2b9'
        c.lineWidth = game.brush * 0.75
        c.stroke()
      } else {
        c.strokeStyle = active ? '#ffdfa1' : '#edd9bf'
        c.lineWidth = 36
        c.stroke()
        c.strokeStyle = active ? '#bb784a' : '#c8a687'
        c.lineWidth = 8
        c.setLineDash([1, 20])
        c.stroke()
        c.setLineDash([])
      }
    })
    return
  }
  if (game.free) return
  if (game.celebration) {
    if (!game.coverage) drawOutlineArt(c, game.settings.levelIndex, game.shape)
    return
  }
  const color = palettes[game.settings.levelIndex % palettes.length]
  if (game.coverage) {
    c.lineJoin = 'round'
    c.beginPath()
    for (const p of game.shape) c.lineTo(p.x, p.y)
    c.closePath()
    c.strokeStyle = color
    c.lineWidth = 104
    c.stroke()
    // The unpainted floor carries a whisper of the level colour.
    c.strokeStyle = c.fillStyle = pale(color)
    c.lineWidth = 89
    c.stroke()
    c.fill()
  } else {
    c.fillStyle = '#d4af8e8f'
    for (const p of resample([...game.shape, game.shape[0]], 20)) {
      c.beginPath()
      c.arc(p.x, p.y, 3.7, 0, tau)
      c.fill()
    }
  }
}
