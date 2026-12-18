import * as T from 'three'
import { batch } from './street'
import { collection } from './collection'

// The lens is now inside the model. Pull through the front of the glass
// without taking away the player's ability to look around the archive.
export function cabinet() {
  const scene = new T.Scene()
  scene.background = new T.Color(0x050407)
  scene.fog = new T.FogExp2(0x050407, 0.057)
  const { types, eye, dome, box, teak, gold, black, ice, light, led, glass } = collection()
  const bodycam = eye()
  const lamps = new T.Group(),
    gaze = [],
    fixed = new T.Group()
  const glow = new T.DirectionalLight(0xffcc91, 3.1)
  glow.position.set(4, 6, 4)
  scene.add(glow, new T.HemisphereLight(0xadceff, 0x813728, 0.88))
  for (let i = -5; i <= 5; i++)
    for (let j = -2; j <= 2; j++) {
      const x = i * 2.35,
        y = j * 2.27
      const display = new T.Group()
      const id = (Math.abs(i) + Math.abs(j) * 3) % types.length
      display.add(types[id].clone(), dome.clone())
      display.position.set(x, y, 0)
      fixed.add(display)
      const camera = bodycam.clone()
      camera.position.set(x, y + 0.318, 0.654)
      camera.scale.setScalar(!i && !j ? 1 : 0.77)
      gaze.push(camera)
      lamps.add(camera)
    }
  for (let j = -2; j <= 2; j++) {
    const y = j * 2.27
    box(fixed, teak, 0, y - 0.316, 0, 27, 0.128, 2.26)
    box(fixed, gold, 0, y - 0.326, 1.144, 27, 0.044, 0.045)
    box(fixed, light, 0, y + 1.856, -0.64, 27, 0.024, 0.024)
    box(fixed, ice, 0, y + 1.854, 0.81, 27, 0.019, 0.026)
    box(fixed, black, 0, y + 0.89, -1.21, 27, 2.276, 0.107)
  }
  for (let i = -6; i <= 5; i++) box(fixed, teak, i * 2.35 + 1.175, 0.42, 0, 0.144, 11.4, 2.31)
  batch(fixed)
  scene.add(fixed, lamps)
  // Complete the other walls of the aisle for players who turn around.
  for (const [x, z, a] of [
    [0, 22, Math.PI],
    [-13, 11, Math.PI / 2],
    [13, 11, -Math.PI / 2],
  ]) {
    const wall = fixed.clone()
    wall.position.set(x, 0, z)
    wall.rotation.y = a
    scene.add(wall)
  }
  // Douse the case lights together, leaving the red recording lamps on.
  const levels = new Map()
  fixed.traverse((o) => {
    const m = o.material
    if (m?.isMeshStandardMaterial && !levels.has(m)) levels.set(m, [m.color.clone(), m.emissiveIntensity])
  })
  const fill = new T.PointLight(0xff9938, 6.8, 7)
  fill.position.set(-0.8, 1.56, 1.76)
  scene.add(fill)
  const smooth = T.MathUtils.smoothstep
  return {
    scene,
    update(t, yaw, pitch, cam) {
      const pull = smooth(t, 0, 5.6),
        reveal = smooth(t, 5.9, 11.2)
      cam.position.set(0, 0.325 + 0.42 * pull + 0.75 * reveal, 0.559 + 1.96 * pull + 6.15 * reveal)
      cam.rotation.set(0.034 - 0.11 * pull + pitch * 0.37, yaw, 0, 'YXZ')
      cam.updateMatrixWorld()
      // The bodycam appears when the viewpoint passes it.
      lamps.visible = t > 1.6
      for (const o of gaze) o.rotation.set(-pitch, yaw, 0, 'YXZ')
      const dark = smooth(t, 11.2, 11.57)
      const level = 1 - 0.977 * dark
      for (const [m, [color, intensity]] of levels) {
        m.color.copy(color).multiplyScalar(level)
        m.emissiveIntensity = intensity * level
      }
      glass.uniforms.lightLevel.value = 1 - 0.9 * dark
      led.emissiveIntensity = 6 + 55 * dark
      glow.intensity = 3.1 * level

      fill.intensity = 6.8 - 5.8 * smooth(t, 9.4, 11.7)
    },
  }
}
