import { expect, it } from 'vitest'
import { alphabet, alphabets } from '../src/alphabet'
import { Game } from '../src/game'
import { assist, guide } from '../src/levels'
import { dist, pt, size } from '../src/math'
import { alphabetArt } from '../src/render/illustrations'
import { defaults } from '../src/settings'

it('provides all Ukrainian capitals in order, without an extra closing edge', () => {
  expect(alphabet.map(a => a.label).join('')).toBe('АБВГҐДЕЄЖЗИІЇЙКЛМНОПРСТУФХЦЧШЩЬЮЯ')
  for (const { label } of alphabet) {
    const card = alphabetArt[label]
    expect(card).toBeDefined()
    expect(card.word[card.highlight]).toBe(label)
  }
  const open = [pt(-200, 100), pt(0, -200), pt(200, 100)]
  expect(assist(pt(0, 95), open, false)).toEqual(pt(0, 95))
})

it('provides the Latin capitals with matching English picture cards', () => {
  expect(alphabets.latin.map(a => a.label).join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ')
  for (const { label } of alphabets.latin) {
    const card = alphabetArt[label]
    expect(card.word[card.highlight]).toBe(label)
  }
})

it('switches alphabet at the same index and keeps it independent of menu language', () => {
  const g = new Game({ ...defaults, gameMode: 'alphabet', levelIndex: 3 }, size(1024, 768))
  expect(g.letter?.label).toBe('Г')
  g.apply({ ...g.settings, letterSet: 'latin' })
  expect(g.letter?.label).toBe('D')
  expect(g.shape).toBe(alphabets.latin[3].strokes[0])
  const trail = g.trail
  g.apply({ ...g.settings, language: 'en' })
  expect(g.trail).toBe(trail)
})

const cases = (['ukrainian', 'latin'] as const).flatMap(letterSet =>
  alphabets[letterSet].map(({ label }, i) => [label, i, letterSet] as const),
)

it.each(cases)('traces %s one stroke at a time', (_, levelIndex, letterSet) => {
  const g = new Game({ ...defaults, gameMode: 'alphabet', letterSet, levelIndex }, size(768, 1024))
  const strokes = alphabets[letterSet][levelIndex].strokes
  let transitions = 0
  g.onStroke = () => transitions++
  for (const [index, stroke] of strokes.entries()) {
    expect(g.strokeIndex).toBe(index)
    expect(g.trail.head).toEqual(stroke[0])
    expect(g.trail.length).toBe(0)
    expect(g.celebration).toBe(0)
    expect(g.candies.length).toBeGreaterThan(0)
    expect(g.candies.every(c => dist(c, stroke[0]) > g.pickupRadius)).toBe(true)
    for (const p of guide(stroke, false).path) {
      if (g.strokeIndex !== index || g.celebration) break
      g.tick(1 / 120, p)
    }
  }
  expect(transitions).toBe(strokes.length - 1)
  expect(g.celebration).toBeGreaterThan(0)
  expect(g.candies).toHaveLength(0)
  for (let i = 0; i < 360; i++) g.tick(1 / 120, null)
  expect(g.settings.levelIndex).toBe((levelIndex + 1) % alphabets[letterSet].length)
  expect(g.strokeIndex).toBe(0)
})
