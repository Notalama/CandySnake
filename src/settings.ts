import { alphabet, alphabets } from './alphabet'
import { outlines, playgrounds } from './levels'

export const counts = {
  freePlay: 1,
  color: playgrounds.length,
  drawing: outlines.length,
  alphabet: alphabet.length,
}

export const turnModes = ['direct', 'rounded', 'segmented'] as const

export interface Settings {
  gameMode: keyof typeof counts
  letterSet: keyof typeof alphabets
  autoMovement: boolean
  walls: boolean
  autoSpeed: 'verySlow' | 'slow' | 'medium' | 'fast'
  selfCollision: 'trimTail' | 'overlap'
  turnMode: (typeof turnModes)[number]
  graphics: 'classic' | 'enhanced'
  soundEffects: boolean
  language: 'uk' | 'en'
  levelIndex: number
}

export const defaults: Settings = {
  gameMode: 'freePlay',
  letterSet: 'ukrainian',
  autoMovement: false,
  walls: true,
  autoSpeed: 'slow',
  selfCollision: 'trimTail',
  turnMode: 'segmented',
  graphics: 'enhanced',
  soundEffects: true,
  language: 'uk',
  levelIndex: 0,
}
export function levelCount({ gameMode, letterSet }: Pick<Settings, 'gameMode' | 'letterSet'>) {
  return gameMode === 'alphabet' ? alphabets[letterSet].length : counts[gameMode]
}

export const speeds = { verySlow: 74, slow: 118, medium: 173, fast: 230 }
const key = 'candy-snake'

export function readSettings(): Settings {
  try {
    const { version, data: s } = JSON.parse(localStorage.getItem(key) || '{}')
    if (
      version === 1 &&
      Object.hasOwn(counts, s.gameMode) &&
      Object.hasOwn(speeds, s.autoSpeed) &&
      (s.letterSet === undefined || Object.hasOwn(alphabets, s.letterSet)) &&
      (s.graphics === undefined || ['classic', 'enhanced'].includes(s.graphics)) &&
      ['uk', 'en'].includes(s.language) &&
      ['trimTail', 'overlap'].includes(s.selfCollision) &&
      (s.turnMode === undefined || turnModes.includes(s.turnMode)) &&
      [s.walls, s.soundEffects, s.autoMovement].every((x) => typeof x === 'boolean') &&
      Number.isInteger(s.levelIndex) &&
      s.levelIndex >= 0 &&
      s.levelIndex < levelCount({ ...defaults, ...s })
    )
      return { ...defaults, ...s }
  } catch {
    /* Private browsing or corrupt data. */
  }
  return { ...defaults }
}
export function saveSettings(data: Settings) {
  try {
    localStorage.setItem(key, JSON.stringify({ version: 1, data }))
  } catch {
    /* The live preferences still work for this session. */
  }
}
