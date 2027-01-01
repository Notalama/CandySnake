import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { createServer, preview } from 'vite'

// Instrument only the local test server. The shipped game has no debug API.
const server = await createServer({
  server: { port: 5196 },
  plugins: [
    {
      name: 'test-game',
      enforce: 'post',
      transform(source, id) {
        if (id.endsWith('/src/main.ts')) return source + '\nwindow.toy={game,input,view};'
      },
    },
  ],
})
await server.listen()
const prod = await preview({ preview: { port: 4196 } })
const engine = process.env.ENGINE === 'webkit' ? webkit : chromium
const sizes = [
  [1024, 768],
  [1180, 820],
  [1194, 834],
  [1366, 1024],
  [768, 1024],
  [820, 1180],
]
let browser
try {
  browser = await engine.launch(
    engine === chromium
      ? { executablePath: process.env.CHROME, args: ['--enable-unsafe-swiftshader'] }
      : {},
  )
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 1024, height: 768 } })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.error(m.text())
    }
  })
  page.setDefaultTimeout(8000)
  const click = (a, v) =>
    page.locator(`[data-action="${a}"]${v === undefined ? '' : `[data-value="${v}"]`}`).click()
  const shot = (name) => page.screenshot({ path: `screenshots/${engine.name()}/${name}.png` })
  const opened = () => page.locator('dialog').isVisible()
  const head = () => page.evaluate(() => window.toy.game.trail.head)
  const frame = () =>
    page.evaluate(
      () =>
        new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
    )
  const open = async () => {
    await page.keyboard.press('s')
    await page.waitForFunction(() => document.querySelector('dialog').open)
    await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)))
  }
  await page.goto(server.resolvedUrls.local[0], { waitUntil: 'networkidle' })
  await page.waitForFunction(() => !!window.toy)
  assert.equal(await opened(), false)
  assert.deepEqual(await head(), { x: 146, y: 20 })
  await shot('initial')
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    await frame()
    const r = await page.locator('#play').boundingBox()
    assert.equal(r.width, width)
    assert.equal(r.height, height)
    if (width === 768) await page.reload({ waitUntil: 'networkidle' })
    await shot(`${width}x${height}`)
  }
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.reload({ waitUntil: 'networkidle' })
  const box = await page.locator('#stitch').boundingBox(),
    x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await page.touchscreen.tap(x, y)
  assert.equal(await opened(), false)
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.locator('dialog').waitFor()
  await page.mouse.up()
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)))
  await shot('parent-settings')
  const atOpen = await head()
  await click('autoMovement')
  await click('autoSpeed', 'fast')
  await click('walls')
  await click('close')
  assert.equal(await opened(), false)
  assert.deepEqual(await head(), atOpen)
  await open()
  assert.equal(await page.locator('[data-action=autoMovement]').getAttribute('aria-checked'), 'false')
  await click('autoMovement')
  await page.touchscreen.tap(120, 150)
  assert.equal(await opened(), false)
  assert.deepEqual(await head(), atOpen)
  await open()
  await click('graphics', 'classic')
  await click('selfCollision', 'overlap')
  await click('save')
  await page.reload({ waitUntil: 'networkidle' })
  assert.equal(await page.evaluate(() => window.toy.game.settings.selfCollision), 'overlap')
  assert.equal(await page.evaluate(() => window.toy.game.settings.graphics), 'classic')
  await shot('classic')
  await open()
  await click('graphics', 'enhanced')
  await click('save')
  await frame()
  assert.equal(await page.evaluate(() => window.toy.view.enhanced), true)
  for (const mode of ['rounded', 'segmented', 'direct']) {
    const before = await head()
    await open()
    await click('turnMode', mode)
    await click('save')
    assert.deepEqual(await head(), before)
    await page.reload({ waitUntil: 'networkidle' })
    assert.equal(await page.evaluate(() => window.toy.game.settings.turnMode), mode)
    await page.evaluate(() => {
      const { game: g } = window.toy
      g.restart()
      g.candies = []
      g.trail.growth = 900
      for (const [x, y] of [[335, 40], [337, 40.2], [60, 120], [15, 220]]) {
        for (let i = 0; i < 40; i++) g.tick(1 / 120, { x, y })
      }
      g.tick(1 / 120, null)
      window.toy.view.draw()
    })
    await frame()
    await shot(`turn-${mode}`)
    const sections = await page.evaluate(() => window.toy.view.body.beads.geometry.instanceCount)
    assert.equal(sections > 0, mode === 'segmented')
  }
  await page.reload({ waitUntil: 'networkidle' })
  await page.mouse.move(850, 550)
  await page.mouse.down()
  await page.waitForFunction(() => window.toy.game.trail.head.x > 190)
  await page.mouse.up()
  const released = await head()
  await frame()
  assert.deepEqual(await head(), released)
  if (engine === chromium) {
    const session = await context.newCDPSession(page)
    const touch = (type, points) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints: points })
    await touch('touchStart', [{ x: 315, y: 263, id: 1 }])
    await touch('touchMove', [{ x: 200, y: 210, id: 1 }])
    await page.waitForFunction(() => window.toy.input.pointer.target?.x < -300)
    await touch('touchCancel', [])
    await page.waitForFunction(() => window.toy.input.pointer.target === null)
    // A palm that stays down must not swallow the child's next touch.
    const palm = { x: 900, y: 700, id: 2 }
    await touch('touchStart', [{ x: 400, y: 400, id: 1 }])
    await touch('touchStart', [{ x: 400, y: 400, id: 1 }, palm])
    await touch('touchEnd', [{ x: 400, y: 400, id: 1 }])
    await page.waitForFunction(() => window.toy.input.pointer.target === null)
    await touch('touchStart', [palm, { x: 300, y: 300, id: 3 }])
    await page.waitForFunction(() => window.toy.input.pointer.target?.x < -200)
    await touch('touchEnd', [])
    await page.waitForFunction(() => window.toy.input.pointer.target === null)
  }
  await page.evaluate(() => {
    const { game: g } = window.toy
    g.restart()
    let seed = 15
    g.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (const i of [3, 5, 4, 0, 1]) {
      const p = g.candies.find((c) => c.kind === i)
      for (let j = 0; j < 450 && Math.hypot(p.x - g.trail.head.x, p.y - g.trail.head.y) > 2; j++)
        g.tick(1 / 120, p)
    }
    g.tick(1 / 120, null)
  })
  assert.ok(await page.evaluate(() => window.toy.game.trail.length > 1050))
  await frame()
  await shot('growth')
  await page.evaluate(() => {
    const { game: g } = window.toy
    for (const p of [
      { x: -140, y: 200 },
      { x: -390, y: 80 },
      { x: 115, y: 25 },
    ]) {
      for (let j = 0; j < 380 && Math.hypot(p.x - g.trail.head.x, p.y - g.trail.head.y) > 2; j++)
        g.tick(1 / 120, p)
    }
  })
  await frame()
  await shot('overlap')
  await page.evaluate(() => {
    const { game: g } = window.toy
    g.settings.selfCollision = 'trimTail'
    g.restart()
  })
  // Idle drawing is throttled; wait until the fresh session is on screen.
  await page.waitForFunction(() => window.toy.view.revision === window.toy.game.revision)
  await page.evaluate(() => {
    const { game: g } = window.toy
    g.trail.growth = 700
    let cut = false
    const trim = g.onTrim
    g.onTrim = (points) => ((cut = true), trim(points))
    for (const p of [
      { x: 420, y: 0 },
      { x: 420, y: 300 },
      { x: 0, y: 300 },
      { x: 0, y: -300 },
    ])
      for (let j = 0; j < 400 && !cut && Math.hypot(p.x - g.trail.head.x, p.y - g.trail.head.y) > 2; j++)
        g.tick(1 / 120, p)
    g.onTrim = trim
    if (!cut) throw new Error('expected a trim')
    // Hold the short effect halfway so slow remote polling cannot miss it.
    Object.defineProperty(window.toy.view.melting, 'life', {
      get: () => 0.65,
      set() {},
      configurable: true,
    })
  })
  await frame()
  await shot('trim')
  await page.evaluate(() =>
    Object.defineProperty(window.toy.view.melting, 'life', { value: 0.65, writable: true }),
  )
  await page.waitForFunction(() => !window.toy.view.melting)
  await page.evaluate(() => (window.toy.game.settings.selfCollision = 'overlap'))
  await open()
  await click('gameMode', 'color')
  await click('levels')
  await click('level', '2')
  await click('save')
  await frame()
  await shot('color')
  await page.evaluate(() => {
    const g = window.toy.game
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 330; j++)
        g.tick(1 / 120, { x: i % 2 ? -330 : 330, y: -250 + i * 38 })
  })
  await frame()
  await shot('color-progress')
  await open()
  await click('gameMode', 'drawing')
  await click('levels')
  await shot('levels')
  await click('level', '4')
  await click('save')
  await frame()
  await shot('drawing')
  await page.setViewportSize({ width: 820, height: 1180 })
  await frame()
  await shot('drawing-portrait')
  await page.setViewportSize({ width: 1024, height: 768 })
  await frame()
  await page.evaluate(() => {
    const g = window.toy.game
    const path = g.trace.path
    for (let i = 24; i < path.length - 16; i++) g.tick(1 / 120, path[i])
  })
  assert.equal(await page.evaluate(() => window.toy.game.candies.length), 0)
  assert.equal(await page.evaluate(() => window.toy.game.celebration), 0)
  await frame()
  assert.ok(await page.evaluate(() => window.toy.view.hint.visible))
  await shot('last-gap')
  await page.evaluate(() => {
    const g = window.toy.game
    for (const p of g.trace.path.slice(-16)) g.tick(1 / 120, p)
  })
  await page.waitForFunction(() => window.toy.game.celebration > 0)
  await frame()
  await shot('complete')
  await page.waitForFunction(() => window.toy.game.settings.levelIndex === 5)
  await frame()
  await page.evaluate(() => {
    const g = window.toy.game
    for (let i = 0; i < 60; i++) {
      const p = { x: i % 2 ? 125 : -125, y: 10 }
      for (let j = 0; j < 150; j++) g.tick(1 / 120, p)
    }
  })
  await frame()
  await shot('archive')
  assert.ok(await page.evaluate(() => window.toy.view.archive?.layer.visible))
  if (engine === chromium) {
    const before = await head()
    await page.evaluate(() => window.toy.view.renderer.forceContextLoss())
    await page.waitForFunction(() => window.toy.view.renderer.getContext().isContextLost())
    await page.evaluate(() => window.toy.view.renderer.forceContextRestore())
    await page.waitForFunction(() => !window.toy.view.renderer.getContext().isContextLost())
    await frame()
    assert.deepEqual(await head(), before)
  }
  await open()
  await click('language', 'en')
  assert.equal(await page.locator('h1').textContent(), 'Parent Settings')
  await click('restart')
  assert.equal(await page.evaluate(() => window.toy.game.settings.language), 'uk')
  assert.ok(await page.evaluate(() => window.toy.game.trail.length < 130))
  await open()
  await click('gameMode', 'alphabet')
  await click('levels')
  assert.equal(await page.locator('[data-action=level]').count(), 33)
  await shot('alphabet')
  await click('level', '0')
  await click('save')
  await frame()
  await shot('letter-first')
  const traceStroke = () => page.evaluate(() => {
    const g = window.toy.game, index = g.strokeIndex
    for (const p of g.trace.path) {
      if (g.celebration || g.strokeIndex !== index) break
      g.tick(1 / 120, p)
    }
  })
  await traceStroke()
  await frame()
  assert.equal(await page.evaluate(() => window.toy.game.strokeIndex), 1)
  await shot('letter-crossbar')
  await traceStroke()
  await frame()
  assert.ok(await page.evaluate(() => window.toy.game.celebration > 0))
  await shot('letter-complete')
  await open()
  await click('letterSet', 'latin')
  await shot('alphabet-choice')
  await click('levels')
  assert.equal(await page.locator('[data-action=level]').count(), 26)
  await shot('alphabet-latin')
  await click('level', '25')
  await click('save')
  await page.reload({ waitUntil: 'networkidle' })
  assert.equal(await page.evaluate(() => window.toy.game.letter.label), 'Z')
  await shot('letter-z')
  await traceStroke()
  await page.waitForFunction(() => window.toy.game.letter.label === 'A')
  assert.equal(await page.evaluate(() => window.toy.game.settings.language), 'uk')
  await open()
  await click('restore')
  await click('save')
  assert.equal(await page.evaluate(() => window.toy.game.settings.gameMode), 'freePlay')
  await open()
  await click('walls')
  await click('save')
  await page.evaluate(() => {
    const g = window.toy.game
    for (let i = 0; i < 246; i++) g.tick(1 / 120, { x: 665, y: 0 })
  })
  await frame()
  await shot('wrap')
  // Twenty simulated minutes of eating, then a full-length snake every frame.
  const soak = await page.evaluate(() => {
    const { game: g, view } = window.toy
    g.settings.selfCollision = 'overlap'
    const play = (ticks) => {
      for (let i = 0; i < ticks; i++) {
        g.tick(1 / 120, g.candies[Math.floor(i / 500) % g.candies.length])
        if (i % 800 === 0) view.draw()
      }
    }
    play(24000)
    const early = { ...view.renderer.info.memory }
    play(120000)
    const late = { ...view.renderer.info.memory }
    const begin = performance.now()
    for (let i = 0; i < 100; i++) {
      for (let j = 0; j < 2; j++) g.tick(1 / 120, g.candies[0])
      view.draw()
    }
    return {
      early,
      late,
      frame: (performance.now() - begin) / 100,
      points: g.trail.points.length,
      length: g.trail.length,
      calls: view.renderer.info.render.calls,
    }
  })
  console.log('Soak', JSON.stringify(soak))
  assert.ok(soak.points <= 2002)
  assert.ok(soak.late.geometries <= soak.early.geometries + 4)
  assert.ok(soak.late.textures <= soak.early.textures + 1)
  console.log(
    'Six viewports, gesture, drawer, touch, growth, overlap, drawing, archive and progression passed',
  )
  // Software GL may still be draining the soak frames.
  await page.goto(prod.resolvedUrls.local[0], { waitUntil: 'networkidle', timeout: 60000 })
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await context.setOffline(true)
  await page.reload({ waitUntil: 'networkidle' })
  await page.keyboard.press('s')
  assert.equal(await opened(), true)
  assert.deepEqual(errors, [])
  console.log('Offline production reload passed without console or page errors')
} finally {
  await browser?.close()
  await server.close()
  prod.httpServer.close()
}
