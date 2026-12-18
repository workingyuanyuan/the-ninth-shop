import * as T from 'three'

// Twelve metres of road repairs. Bake the fine lines once so mipmaps can
// resolve them at grazing angles. Red is sealant, green is fresh asphalt.
export function repairs() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const c = canvas.getContext('2d')
  c.fillStyle = '#000'
  c.fillRect(0, 0, 1024, 1024)
  c.lineCap = c.lineJoin = 'round'
  let seed = 17
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  function fissure(x, y, angle, count, width) {
    let heading = angle
    for (let i = 0; i < count; i++) {
      c.beginPath()
      c.moveTo(x, y)
      heading += (angle - heading) * 0.25 + rand() - 0.5
      const len = 3 + 7 * rand()
      x += len * Math.cos(heading)
      y += len * Math.sin(heading)
      if (Math.min(x, y, 1024 - x, 1024 - y) < 5) break
      c.lineTo(x, y)
      c.lineWidth = width * (0.65 + rand() * 0.6) * (1 - (0.8 * i) / count)
      c.stroke()
      if (width > 1.5 && rand() < 0.09) fissure(x, y, heading + (rand() < 0.5 ? 1 : -1), 12, 1.2)
    }
  }
  c.strokeStyle = '#f00'
  for (const [x, y, w, h] of [
    [368, 510, 64, 152],
    [579, 279, 116, 61],
    [115, 89, 42, 403],
    [878, 738, 99, 78],
  ]) {
    c.fillStyle = '#0f0'
    c.fillRect(x, y, w, h)
    c.lineWidth = 2.4
    c.strokeRect(x, y, w, h)
    fissure(x, y, -1.8, 16, 2)
    fissure(x + w, y + h, 1, 23, 2.8)
  }
  for (let i = 0; i < 25; i++)
    fissure(rand() * 1024, rand() * 1024, rand() * 6.28, 14 + rand() * 35, 1 + rand() * 2.6)
  const map = new T.CanvasTexture(canvas)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  return map
}
