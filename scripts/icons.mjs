import { chromium } from 'playwright'
import { createServer } from 'vite'

const server = await createServer({ server: { port: 5195 } })
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  await page.goto(server.resolvedUrls.local[0])
  await page.evaluate(async () => {
    const { Stage } = await import('/src/render/stage.ts')
    const { Face } = await import('/src/render/face.ts')
    const canvas = document.createElement('canvas')
    document.body.replaceChildren(canvas)
    document.body.style.background = 'radial-gradient(#fff9dc,#ffc4b5)'
    const stage = new Stage(canvas),
      face = new Face()
    stage.world.add(face.root)
    face.pose(0, { x: 0, y: 0 }, 0, 0, true)
    window.paintIcon = (size) => {
      stage.resize({ w: 246, h: 246 }, size, size, 1)
      stage.renderer.render(stage.scene, stage.camera)
    }
  })
  for (const size of [512, 192, 180]) {
    await page.setViewportSize({ width: size, height: size })
    await page.evaluate((size) => window.paintIcon(size), size)
    await page.screenshot({ path: `public/icons/${size === 180 ? 'apple' : `icon-${size}`}.png` })
  }
} finally {
  await browser.close()
  await server.close()
}
