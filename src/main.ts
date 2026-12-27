import './style.css'
import { Drawer } from './drawer'
import { Game } from './game'
import { connect } from './input'
import { Clock } from './loop'
import { size } from './math'
import { View } from './render/view'
import { readSettings, saveSettings } from './settings'

const canvas = document.querySelector<HTMLCanvasElement>('#play')!
const board = () => size(canvas.clientWidth, canvas.clientHeight)
const game = new Game(readSettings(), board())
const view = new View(canvas, document.querySelector('#mat')!, game)
const clock = new Clock()
let audio: AudioContext | undefined
function enableSound() {
  if (!game.settings.soundEffects || !window.AudioContext) return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume()
}
canvas.addEventListener('pointerdown', enableSound)
game.onSound = (complete) => {
  if (!game.settings.soundEffects || !audio || audio.state !== 'running') return
  const tone = audio.createOscillator(),
    gain = audio.createGain(),
    t = audio.currentTime
  tone.frequency.value = complete ? 525 : 440
  tone.frequency.exponentialRampToValueAtTime(complete ? 785 : 590, t + 0.095)
  gain.gain.value = 0
  gain.gain.linearRampToValueAtTime(0.027, t + 0.016)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.31)
  tone.connect(gain).connect(audio.destination)
  tone.start()
  tone.stop(t + 0.32)
}
const drawer = new Drawer(
  (next) => {
    game.apply(next)
    saveSettings(next)
    enableSound()
  },
  () => game.restart(),
)
const open = () => {
  input.pointer.clear()
  drawer.open(game.settings)
}
let lost = false,
  last = 0,
  quality = 2,
  slow = 0,
  adaptive = true,
  lastDraw = 0
const paused = () => drawer.dialog.open || lost || document.hidden
// A lift and new touch can both occur between two animation frames.
const input = connect(canvas, paused, open, () => game.free, () => game.steering.release())
const interrupt = () => {
  input.pointer.clear()
  last = 0
}
game.onStroke = () => input.pointer.clear()
game.onAdvance = (s) => {
  input.pointer.clear()
  saveSettings(s)
}
document.addEventListener('visibilitychange', interrupt)
window.addEventListener('pagehide', interrupt)
window.addEventListener('blur', interrupt)
window.addEventListener('keydown', (e) => {
  if ((e.code === 'KeyS' || e.key.toLowerCase() === 's') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
    if (drawer.dialog.open) drawer.dialog.close()
    else open()
  }
})
const layout = () => view.layout(canvas.clientWidth, canvas.clientHeight, quality)
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  lost = true
  interrupt()
})
canvas.addEventListener('webglcontextrestored', () => {
  lost = false
  layout()
  interrupt()
})
new ResizeObserver(() => {
  if (!canvas.clientWidth || !canvas.clientHeight) return
  interrupt()
  const b = board()
  if (b.w !== game.board.w || b.h !== game.board.h) game.resize(b)
  layout()
  if (!lost) view.draw()
}).observe(canvas)

const tick = (dt: number) => game.tick(dt, input.pointer.target)
function frame(now: number) {
  requestAnimationFrame(frame)
  input.update(now)
  if (paused()) {
    last = 0
    return
  }
  const dt = last ? (now - last) / 1000 : 0
  last = now
  clock.advance(dt, tick)
  if (dt > 0.026) slow++
  else slow = Math.max(0, slow - 1)
  if (adaptive && slow > 80) {
    // If fewer pixels never helped, the display itself is capped (for example
    // by Low Power Mode). Return to a crisp picture instead of staying blurry.
    if (quality > 1) quality -= 0.5
    else {
      quality = 2
      adaptive = false
    }
    slow = 0
    layout()
  }
  const idle = !input.pointer.target && !(game.free && game.settings.autoMovement)
  if (idle && !game.celebration && !game.joy && now - lastDraw < 30) return
  view.draw()
  lastDraw = now
}
layout()
requestAnimationFrame(frame)
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').catch(() => {
    /* Online play remains available. */
  })
