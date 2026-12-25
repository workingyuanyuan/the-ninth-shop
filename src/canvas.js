import * as T from 'three'

export function canvasTexture(w, h, draw, anisotropy = 8) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = anisotropy
  return map
}

// Lettering is centred. Without a base colour the canvas starts clear, and only a
// noise above 0 draws from rand, whose sequence also places the shop's props.
export function noisyTexture(rand, w, h, base, draw, noise) {
  return canvasTexture(w, h, (g) => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    if (base) {
      g.fillStyle = base
      g.fillRect(0, 0, w, h)
    }
    draw(g, w, h)
    if (!noise) return
    const pixels = g.getImageData(0, 0, w, h)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const v = noise * (rand() - 0.5)
      for (let j = 0; j < 3; j++) pixels.data[i + j] += v
    }
    g.putImageData(pixels, 0, 0)
  })
}
