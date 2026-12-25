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
