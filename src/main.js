import { guide } from './guide'
import { east } from './east'
import { trim } from './trim'
import { west } from './west'
import { ninth } from './ninth'
import { salonMirrors } from './mirrors'
import { transit } from './transit'
import * as T from 'three'
import { street, batch } from './street'
import { bake } from './bake'
import { road, puddle } from './road'
import { light } from './light'
import { post } from './post'
import { createHDR } from './hdr'
import { Soundscape, trainCenter } from './audio'
import { walk } from './walk'
const $ = (s) => document.querySelector(s)
// Weight startup stages by typical work, not elapsed time. Yield to the browser
// before synchronous geometry and GPU work so it can paint the latest state.
function progress(value, label) {
  const track = $('#load-track')
  track.setAttribute('aria-valuenow', value)
  track.style.setProperty('--fraction', value / 100)
  $('#load-percent').textContent = value + '%'
  if ($('#load-status').textContent !== label) $('#load-status').textContent = label
}
async function stage(value, label) {
  progress(value, label)
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
}
async function run() {
  await stage(3, '啟動繪圖引擎')
  const renderer = new T.WebGLRenderer({ powerPreference: 'high-performance' })
  if (!renderer.extensions.has('EXT_color_buffer_float')) throw Error('需要支援浮點色彩的 WebGL 2')
  const screen = renderer.domElement
  document.body.prepend(screen)
  const low = matchMedia('(pointer:coarse)').matches
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(70, 1, 0.055, 220),
    sound = new Soundscape()
  const blocks = [],
    block = (x, z, w, d) => blocks.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2])
  progress(7, '載入街景材質')
  const { train, city, animations, tools } = await street(scene, block, stage)
  await stage(32, '建造住宅街與遊樂園')
  east(tools)
  await stage(39, '布置夜市與河岸')
  west(tools)
  trim(tools)
  const mirrors = salonMirrors(scene, low)
  await stage(46, '整合街景模型')
  batch(scene)
  const story = ninth(scene, block, sound)
  blocks.push(story.gate)
  await stage(53, '計算日照與陰影')
  const probes = await bake(scene, (fraction) => progress(56 + Math.floor(19 * fraction), '計算間接光照'))
  progress(75, '載入天空與表面紋理')
  const traffic = transit()
  scene.add(train, city.ferry, traffic.root, ...mirrors)
  const jar = { value: false }
  const key = await light(scene, probes, low, jar)
  scene.add(key.target)
  const reflected = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  progress(80, '準備雨後倒影')
  const ground = await road(scene, reflected, city.ferry)
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    samples: low ? 0 : 4,
    depthTexture: new T.DepthTexture(1, 1),
  })
  const finish = post(renderer, target, key)
  let hdr = null
  function fallback() {
    hdr?.canvas.remove()
    hdr = null
    screen.style.display = ''
    $('#mode').textContent = 'HDR 光照  ·  SDR 顯示'
  }
  fallback()
  if (matchMedia('(dynamic-range: high)').matches) {
    hdr = await createHDR(fallback)
    if (hdr) {
      document.body.prepend(hdr.canvas)
      screen.style.display = 'none'
      $('#mode').textContent = 'HDR 光照  ·  HDR 顯示'
    }
  }
  function resize() {
    const w = innerWidth,
      h = innerHeight,
      s =
        (Math.min(devicePixelRatio, Math.sqrt((low ? 780000 : 2500000) / (w * h))) * $('#quality').value) /
        100
    renderer.setSize(Math.round(w * s), Math.round(h * s), false)
    target.setSize(screen.width, screen.height)
    reflected.setSize(Math.round(screen.width * 0.62), Math.round(screen.height * 0.62))
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  addEventListener('resize', resize)
  $('#quality').onchange = resize
  resize()
  const player = walk(camera, blocks, sound, ground, puddle)
  const showHint = guide()
  let last = performance.now(),
    time = 0,
    adapt = 1
  renderer.shadowMap.needsUpdate = true
  let trainWasVisible = false
  const draw = (now) => {
    const dt = Math.min(0.1, (now - last) * 0.001)
    last = now
    time += dt
    for (const animate of animations) animate(time, story, dt)
    city.update(time)
    traffic.update(time)
    player.locked = ['sealed', 'closing', 'unbound'].includes(story.phase)
    const inside = player.tick(dt, time)
    story.update(dt, time, player, camera, blocks)
    jar.value = story.phase === 'collected'
    ground.runoff.value = story.runoff || 0
    const dx = player.x - key.target.position.x
    if (Math.abs(dx) > 12) {
      key.position.x += dx
      key.target.position.x += dx
      renderer.shadowMap.needsUpdate = true
    }
    sound.followBus(traffic.bus.position)
    adapt = T.MathUtils.damp(adapt, 1 + inside * 0.94, 1.8, dt)
    const trainTime = (sound.elapsed % 72) - 10
    train.visible = trainTime >= 0 && trainTime < 15
    train.position.x = trainCenter(sound.elapsed) - 41
    if (train.visible || trainWasVisible || story.changed) renderer.shadowMap.needsUpdate = true
    trainWasVisible = train.visible
    camera.updateMatrixWorld()
    if (story.cut) {
      renderer.setRenderTarget(target)
      renderer.render(story.finale.scene, camera)
    } else {
      camera.layers.disable(2)
      ground.reflect(renderer, camera, time)
      if (Math.abs(player.z - 15.5) < 4.3 && player.x < -3.4 && player.x > -12.3) camera.layers.enable(2)
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
    }
    finish(camera, adapt * story.fade, !!hdr, story.cut)
    if (hdr && !hdr.present(screen)) {
      fallback()
      finish(camera, adapt * story.fade, false, story.cut)
    }
    if (story.pending >= 0) {
      // HDR uses a packed intermediate. Take a single SDR print for the album.
      if (hdr) finish(camera, adapt * story.fade, false, story.cut)
      story.develop(screen)
    }
    showHint(player, story)
    requestAnimationFrame(draw)
  }
  await stage(85, '準備繪製街景')
  await renderer.compileAsync(scene, camera)
  await stage(94, '繪製第一幀')
  last = performance.now()
  draw(last)
  await stage(100, '載入完成')
  $('#load').remove()
  if (import.meta.env.DEV)
    window.studio = {
      THREE: T,
      camera,
      player,
      sound,
      scene,
      renderer,
      probes,
      blocks,
      traffic,
      train,
      city,
      mirrors,
      story,
      showHint,
    }
}
run().catch((e) => {
  console.error(e)
  window.loadFailed(e.message || '載入失敗，請檢查網路連線後重試。')
})
