import { alphabets } from './alphabet'
import { outlines, palettes, playgrounds } from './levels'
import { languages, text } from './localization'
import { counts, defaults, levelCount, speeds, turnModes, type Settings } from './settings'

const icons = {
  freePlay: '<path d="M4 15c-3 7 12 7 8 0S9 6 14 7"/><circle cx="17" cy="8" r="4"/>',
  color: '<path d="M4 15 15 4q2-2 4 0t0 4L8 19l-6 2Z M13 6l5 5M4 15l5 5"/>',
  drawing: '<circle cx="12" cy="12" r="6"/><path d="m7 9-5-3v12l5-3m10 0 5 3V6l-5 3M9 17l6-10"/>',
  alphabet: '<path d="M4 20 12 4l8 16M7 14h10"/>',
  restart: '<path d="M4 11a8 8 0 1 1 2 7M4 5v6h6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  back: '<path d="m15 5-7 7 7 7"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
}
const icon = (key: keyof typeof icons) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24">${icons[key]}</svg>`
const keys = <T extends object>(v: T) => Object.keys(v) as (keyof T)[]

export class Drawer {
  dialog = document.querySelector('dialog')!
  private draft: Settings = { ...defaults }
  private levels = false
  constructor(
    private apply: (s: Settings) => void,
    private restart: () => void,
  ) {
    this.dialog.onclick = (e) => {
      const target = e.target as HTMLElement
      if (target === this.dialog) {
        this.dialog.close()
        return
      }
      const b = target.closest('button')
      if (!b || b.disabled) return
      const { action, value } = b.dataset
      const d = this.draft
      switch (action) {
        case 'close':
          this.dialog.close()
          return
        case 'save':
          this.apply({ ...d })
          this.dialog.close()
          return
        case 'restart':
          this.restart()
          this.dialog.close()
          return
        case 'restore':
          this.draft = { ...defaults }
          break
        case 'levels':
          this.levels = true
          break
        case 'back':
          this.levels = false
          break
        case 'level':
          d.levelIndex = Number(value)
          this.levels = false
          break
        case 'gameMode':
          if (d.gameMode !== value) d.levelIndex = 0
          d.gameMode = value as Settings['gameMode']
          break
        case 'letterSet':
          if (d.letterSet !== value) d.levelIndex = 0
          d.letterSet = value as Settings['letterSet']
          break
        case 'graphics':
          d.graphics = value as Settings['graphics']
          break
        case 'turnMode':
          d.turnMode = value as Settings['turnMode']
          break
        case 'autoSpeed':
          d.autoSpeed = value as Settings['autoSpeed']
          break
        case 'language':
          d.language = value as Settings['language']
          break
        case 'selfCollision':
          d.selfCollision = value as Settings['selfCollision']
          break
        case 'walls':
        case 'soundEffects':
        case 'autoMovement':
          d[action] = !d[action]
          break
      }
      this.render()
      this.dialog
        .querySelector<HTMLElement>(`[data-action="${action}"][data-value="${value ?? ''}"]`)
        ?.focus({ preventScroll: true })
    }
  }
  open(settings: Settings) {
    if (this.dialog.open) return
    this.draft = { ...settings }
    this.levels = false
    this.dialog.replaceChildren()
    this.render()
    this.dialog.showModal()
  }
  private render() {
    const d = this.draft,
      l = text[d.language]
    const scroll = this.dialog.querySelector('section')?.scrollTop ?? 0
    const toggle = (key: 'autoMovement' | 'walls' | 'soundEffects') =>
      `<button class="row" data-action="${key}" data-value="" role="switch" aria-checked="${d[key]}">${l[key]}<i></i></button>`
    const activeTurn =
      d.gameMode === 'freePlay' || d.turnMode === 'segmented' ? d.turnMode : 'direct'
    const segments = (
      key: 'autoSpeed' | 'selfCollision' | 'language' | 'graphics' | 'turnMode' | 'letterSet',
      label: string,
      values: readonly string[],
      disabled = false,
    ) => {
      const current = key === 'turnMode' ? activeTurn : d[key]
      return `<fieldset ${disabled ? 'disabled' : ''}><legend>${label}</legend><div class="segments">${values
        .map(
          (v) =>
            `<button data-action="${key}" data-value="${v}" aria-pressed="${v === current}">${
              key === 'language' ? languages[v as keyof typeof languages] : l[v as keyof typeof l]
            }</button>`,
        )
        .join('')}</div>${key === 'turnMode' ? `<p class="turn-hint">${l.turnHint[activeTurn]}</p>` : ''}</fieldset>`
    }
    const alphabet = alphabets[d.letterSet]
    const list = d.gameMode === 'color' ? playgrounds : outlines
    const preview = (i: number) => {
      const paths = d.gameMode === 'alphabet' ? alphabet[i].strokes : [list[i]]
      const tag = d.gameMode === 'alphabet' ? 'polyline' : 'polygon'
      const color = d.gameMode === 'alphabet' ? '#488f7b' : palettes[i % palettes.length]
      const fill = d.gameMode === 'color' ? color : 'none'
      const strokes = paths.map(path => {
        const points = path.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
        return `<${tag} points="${points}" fill="${fill}" stroke="${color}" stroke-width="69"/>`
      })
      return `<svg class="preview" viewBox="-450 -450 900 900" aria-hidden="true">${strokes.join('')}</svg>`
    }
    const picker = () => `<div class="levels">${Array.from({ length: levelCount(d) }, (_, i) => {
      const label = d.gameMode === 'alphabet' ? alphabet[i].label : i + 1
      return `<button data-action="level" data-value="${i}" aria-label="${l.level} ${label}" aria-pressed="${d.levelIndex === i}">${preview(i)}</button>`
    }).join('')}</div>`
    const options = `
      <fieldset><legend>${l.mode}</legend><div class="modes">${keys(counts)
        .map(
          (m) =>
            `<button data-action="gameMode" data-value="${m}" aria-pressed="${m === d.gameMode}">${icon(m)}${l[m]}</button>`,
        )
        .join('')}</div></fieldset>
      ${
        d.gameMode === 'freePlay'
          ? `
        ${segments('turnMode', l.turns, turnModes)}
        ${toggle('autoMovement')}
        ${segments('autoSpeed', l.speed, keys(speeds), !d.autoMovement)}
        ${toggle('walls')}
        ${segments('selfCollision', l.collision, ['trimTail', 'overlap'])}`
          : `
        ${d.gameMode === 'alphabet' ? segments('letterSet', l.letterSet, keys(alphabets)) : ''}
        <button data-action="levels" class="choose">${preview(d.levelIndex)}${l.levels}${icon('next')}</button>
        ${segments('turnMode', l.turns, ['direct', 'segmented'])}`
      }
      ${segments('graphics', l.graphics, ['classic', 'enhanced'])}
      ${toggle('soundEffects')}
      ${segments('language', l.language, keys(languages))}
      <button class="restart" data-action="restart">${icon('restart')}${l.restart}</button>
      <button class="restore" data-action="restore">${l.restore}</button>`
    this.dialog.lang = d.language
    this.dialog.setAttribute('aria-labelledby', 'title')
    this.dialog.innerHTML = `<article>
      <header>${this.levels ? `<button aria-label="${l.back}" data-action="back">${icon('back')}</button>` : ''}
      <h1 id="title">${this.levels ? l.levels : l.settings}</h1>
      <button aria-label="${l.close}" data-action="close">${icon('close')}</button></header>
      <section>${this.levels ? picker() : options}</section>
      <footer><button data-action="save">${icon('check')}${l.save}</button></footer>
    </article>`
    this.dialog.querySelector('section')!.scrollTop = this.levels ? 0 : scroll
  }
}
