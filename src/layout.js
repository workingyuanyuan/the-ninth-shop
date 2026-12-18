// ID, entrance X/Z, sign, facade style and upper floor count. All entries face the central street.
export const lots = [
  ['barber', -5.25, 15.5, '理髪店', 2, 1],
  ['produce', -5.25, 8, '青果市場', 4, 1],
  ['izakaya', -5.25, 0.5, '居酒屋', 5, 1],
  ['books', -5.25, -14.75, '松風書店', 0, 2],
  ['laundry', -5.25, -22.25, 'コイン洗濯', 3, 1],
  ['cafe', 4, 4, '喫茶夕凪', 0, 1],
  ['records', 5, 11.75, 'レコード', 1, 1],
  ['ramen', 5, 19.25, '中華そば', 2, 2],
]
export function roomAt(x, z) {
  if (x > 3.86 && x < 11.05 && Math.abs(z + 3.65) < 2.76) return ['ninth', 4, -3.65]
  return lots.find(
    ([id, front, mid]) =>
      Math.abs(z - mid) < (id === 'cafe' ? 4 : 3.75) &&
      Math.abs(x - front) < 7 &&
      Math.sign(front) * (x - front) > -0.35,
  )
}

export function flooring(id) {
  return ['barber', 'laundry', 'ramen', 'produce'].includes(id) ? 'tile' : 'wood'
}

// Place the two cabinets on concrete aprons against external masonry walls.
export const machines = [
  [-7.2, -10.55],
  [7.42, 23.45],
]
// Continuous clearances for the entire x extent of the road and railway.
// Allow for mirrors, roof equipment, guard rails and building projections.
export const lanes = { near: 37.25, far: 40.87, rail: -35 }
export function crossesTransit(z, halfDepth) {
  return (
    (z + halfDepth > lanes.near - 2.1 && z - halfDepth < lanes.far + 1.7) ||
    (z + halfDepth > lanes.rail - 2.5 && z - halfDepth < lanes.rail + 2.5)
  )
}
