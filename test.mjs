import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'

// This smoke test deliberately uses file:// and rejects any external dependency.
mkdirSync('shots', { recursive: true })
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
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  await p.addInitScript(() => {
    const values = []
    const stages = []
    window.loadingTrace = { values, stages }
    const observer = new MutationObserver((records) => {
      const load =
        document.querySelector('#load') ||
        records.flatMap((r) => [...r.removedNodes]).find((node) => node.id === 'load')
      if (!load) return
      const bar = load.querySelector('[role="progressbar"]')
      if (bar) {
        for (const r of records) {
          if (r.target === bar && r.oldValue !== null) values.push(r.oldValue)
        }
        values.push(bar.getAttribute('aria-valuenow'))
      }
      const status = load.querySelector('#load-status')?.textContent.trim()
      if (status && stages.at(-1) !== status) stages.push(status)
      if (!load.isConnected) observer.disconnect()
    })
    observer.observe(document, {
      subtree: true,
      childList: true,
      characterData: true,
      attributeFilter: ['aria-valuenow'],
      attributeOldValue: true,
    })

    window.decoded = 0
    const decode = AudioContext.prototype.decodeAudioData
    AudioContext.prototype.decodeAudioData = async function (...a) {
      const sound = await decode.apply(this, a)
      if (sound.duration > 0) window.decoded++
      return sound
    }
  })
  await p.goto(new URL('dist/Ameagari.html', import.meta.url).href)
  await p.waitForFunction(() => !document.querySelector('#load'), null, { timeout: 60000 })
  const { values, stages } = await p.evaluate(() => window.loadingTrace)
  assert.ok(values.every((v) => v?.trim()), 'Missing aria-valuenow')
  const progress = values.map(Number)
  assert.ok(progress.every((v, i) => v >= (progress[i - 1] ?? 0)), 'Progress decreased or was invalid')
  assert.ok(progress.some((v) => v > 0 && v < 100), 'Missing intermediate progress')
  assert.equal(progress.at(-1), 100)
  assert.ok(stages.length >= 2, 'Expected multiple loading stages')
  assert.equal(await p.title(), 'The Ninth Shop')
  assert.equal(await p.locator('h1').innerText(), 'The Ninth Shop')
  await p.mouse.click(320, 200)
  await p.locator('#album').waitFor()
  await p.keyboard.press('h')
  await p.waitForFunction(() => document.querySelector('#guide.raised img')?.naturalWidth > 0)
  await p.waitForFunction(() => window.decoded === 19, null, { timeout: 40000 })
  await p.screenshot({ path: 'shots/offline.png', timeout: 60000 })
  await p.keyboard.down('w')
  await p.evaluate(
    () =>
      new Promise((resolve) => {
        let n = 0
        const step = () => (++n === 5 ? resolve() : requestAnimationFrame(step))
        requestAnimationFrame(step)
      }),
  )
  await p.keyboard.up('w')
  await p.keyboard.press('m')
  assert.equal(await p.isChecked('#sound'), false)
  assert.equal(await p.locator('canvas:visible').count(), 1)
  assert.deepEqual(errors, [])
  console.log('Offline load, audio decoding, input, and rendering passed.')
} finally {
  await b.close()
}
