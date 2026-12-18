import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { lots } from './src/layout.js'

const b = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await b.newPage({ viewport: { width: 640, height: 400 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.goto(process.argv[2] || 'http://localhost:5173/')
  await p.waitForFunction(() => window.studio, null, { timeout: 60000 })
  await p.mouse.click(320, 200)
  await p.waitForFunction(() => studio.sound.buffers.size === 19 && studio.sound.bus != null, null, {
    timeout: 40000,
  })
  // Run fixed simulation steps through actual key handlers to cover the entire
  // circuit quickly. Suppress the burst of audio from fast-forwarding footsteps.
  const result = await p.evaluate((lots) => {
    const { player: p, sound } = studio
    const routes = [],
      steps = []
    sound.step = (t) => steps.push(t)
    let t = 0
    const tick = () => p.tick(0.025, (t += 0.025))
    function walk(x, z, name) {
      const distance = () => Math.hypot(p.x - x, p.z - z)
      p.yaw = Math.atan2(p.x - x, p.z - z)
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }))
      for (let i = 0; i < 2600 && distance() > 0.13; i++) tick()
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' }))
      for (let i = 0; i < 24; i++) tick()
      if (distance() > 0.22) throw new Error(JSON.stringify([name, x, z, p.x, p.z, routes]))
      if (name) routes.push([name, p.x.toFixed(2), p.z.toFixed(2), steps.at(-1)])
    }
    for (const [id, x, z] of lots) {
      walk(0, z)
      walk(x + Math.sign(x) * 3.55, z, id)
      walk(0, z)
    }
    walk(0, -43, 'river')
    walk(-15, -43)
    walk(-15, 0.4)
    walk(-19.82, 0.4, 'cycle shelter')
    walk(-15, 0.4)
    walk(-15, -7, 'west')
    walk(-7.2, -7)
    walk(-7.2, -9.33, 'bookshop vending machine')
    walk(-7.2, -7)
    walk(0, -7)
    walk(0, -6.86)
    walk(12, -6.86)
    walk(12, -4)
    walk(17.65, -4)
    walk(17.65, -8, 'shrine')
    walk(17.65, -4)
    walk(16, -4)
    walk(16, 17)
    walk(13, 17)
    walk(13, 28, 'road')
    walk(7.42, 28)
    walk(7.42, 24.66, 'ramen vending machine')
    walk(7.42, 28)
    walk(-6.36, 28)
    walk(-6.36, 33.69, 'bus shelter')
    walk(-6.36, 28)
    walk(0, 28)
    walk(0.82, 12.48, 'home')
    return { routes, steps: steps.length }
  }, lots)
  assert.deepEqual(errors, [])
  assert.equal(result.routes.length, 17)
  assert.deepEqual(Object.fromEntries(result.routes.slice(0, 8).map(([id, , , surface]) => [id, surface])), {
    barber: 'tile',
    produce: 'tile',
    izakaya: 'wood',
    books: 'wood',
    laundry: 'tile',
    cafe: 'wood',
    records: 'wood',
    ramen: 'tile',
  })
  console.log(
    'All 8 entrances, indoor footstep surfaces, river, west lane, cycle shelter, vending machines, shrine, bus stop and return passed.',
    result.steps,
    'steps.',
  )
} finally {
  await b.close()
}
