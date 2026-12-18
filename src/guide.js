// A reverse flood from the current goal supplies the next walkable turn, even
// when the player wanders inside a shop or onto the far side of a city block.
function directions(blocks, x, z) {
  const width = 1121,
    depth = 337,
    scale = 4,
    size = width * depth
  const col = (x) => (x + 140) * scale
  const row = (z) => (z + 48) * scale
  const index = (x, z) => Math.round(row(z)) * width + Math.round(col(x))
  const link = new Int32Array(size),
    queue = new Int32Array(size)
  const distance = new Float32Array(size)
  const walls = blocks.map(([a, b, c, d]) => [a - 0.215, b + 0.215, c - 0.215, d + 0.215])
  for (const [a, b, c, d] of walls) {
    const l = Math.max(0, Math.ceil(col(a))),
      r = Math.min(width - 1, Math.floor(col(b)))
    for (let j = Math.max(0, Math.ceil(row(c))); j <= Math.min(depth - 1, Math.floor(row(d))); j++)
      link.fill(-1, j * width + l, j * width + r + 1)
  }
  let n = 0
  const start = index(x, z)
  queue[n++] = start
  link[start] = start
  const steps = [1, -1, width, -width]
  for (let k = 0; k < n; k++) {
    const i = queue[k]
    for (const delta of steps) {
      const j = i + delta
      if (link[j] !== 0) continue
      queue[n++] = j
      link[j] = i
      distance[j] = distance[i] + 1 / scale
    }
  }

  function clear(px, pz, dx, dz) {
    const invX = 1 / (dx - px || 1e-9),
      invZ = 1 / (dz - pz || 1e-9)
    for (const [a, b, c, d] of walls) {
      const near = Math.max(0, ((invX > 0 ? a : b) - px) * invX, ((invZ > 0 ? c : d) - pz) * invZ)
      const far = Math.min(1, ((invX > 0 ? b : a) - px) * invX, ((invZ > 0 ? d : c) - pz) * invZ)
      if (near < far && far > 0.001) return false
    }
    return true
  }
  return (px, pz) => {
    if (clear(px, pz, x, z)) return { x, z, distance: Math.hypot(x - px, z - pz) }
    const cell = index(px, pz)
    let i = cell
    if (link[i] <= 0) {
      let best = Infinity
      for (let a = -3; a <= 3; a++)
        for (let b = -3; b <= 3; b++) {
          const j = cell + a + width * b
          if (link[j] > 0 && a * a + b * b < best) {
            i = j
            best = a * a + b * b
          }
        }
      if (link[i] <= 0) return null
    }
    // Walk back from a lookahead cell to smooth right-angle grid steps.
    const path = [i]
    while (i !== start && path.length < 49) path.push((i = link[i]))
    for (let k = path.length - 1; k >= 0; k--) {
      const j = path[k],
        u = (j % width) / scale - 140,
        v = Math.floor(j / width) / scale - 48
      if (k === 0 || clear(px, pz, u, v))
        return {
          x: u,
          z: v,
          distance: Math.hypot(px - u, pz - v) + distance[j],
        }
    }
  }
}

export function guide(blocks) {
  const $ = (s) => document.querySelector(s)
  const bar = $('#guide'),
    arrow = $('#guide svg'),
    action = $('#action'),
    meters = $('#distance')
  const ring = $('#focus'),
    arc = $('#meter'),
    hints = $('#hints')
  let route,
    waypoint,
    destination,
    lastX = Infinity,
    lastZ = Infinity
  return function update(p, story) {
    const { phase, progress, target } = story
    const hide = !p.started || !hints.checked || !['hidden', 'opening', 'open'].includes(phase)
    if (bar.hidden !== hide) bar.hidden = hide
    ring.toggleAttribute('hidden', hide || !target)
    if (hide) return
    let text,
      turn = null,
      distance = ''
    if (target) {
      // The interaction test also supplies this fraction. No independent HUD timer.
      arc.setAttribute('stroke-dashoffset', 1 - progress)
      const water = phase === 'hidden'
      const dx = target.x - p.x,
        dz = target.z - p.z
      const angle = Math.atan2(dx, -dz) + p.yaw
      const side = Math.atan2(Math.sin(angle), Math.cos(angle))
      const tilt = Math.atan2(target.y - 1.56, Math.hypot(dx, dz)) - p.pitch
      if (story.aimed) text = water ? '保持注視水中的店門' : '保持注視藍色鏡頭'
      else if (Math.abs(side) > 0.48) {
        text = (side > 0 ? '向右轉' : '向左轉') + (water ? '，面向鐵捲門' : '，面向中央模型')
        turn = (Math.sign(side) * Math.PI) / 2
      } else {
        turn = Math.atan2(side, tilt)
        text = water
          ? tilt > 0
            ? '稍微抬頭，對準水中的店門'
            : '低頭看鐵捲門前的倒影'
          : '將畫面中心對準藍色鏡頭'
      }
    } else if (phase === 'opening') text = p.pitch < -0.42 ? '抬頭看鐵捲門升起' : '等鐵捲門升起'
    else {
      const open = phase === 'open'
      const inside = open && p.x >= 3.88 && p.x < 11.1 && Math.abs(p.z + 3.65) < 2.76
      if (destination !== phase) {
        route = directions(blocks, open ? 7.25 : 0, -3.65)
        destination = phase
        lastX = Infinity
      }
      if (Math.hypot(p.x - lastX, p.z - lastZ) > 0.16) {
        waypoint = route(p.x, p.z)
        lastX = p.x
        lastZ = p.z
      }
      if (waypoint) {
        turn = Math.atan2(waypoint.x - p.x, p.z - waypoint.z) + p.yaw
        // Outside, show the remaining walk to the threshold, not through the room.
        distance = Math.max(1, Math.round(waypoint.distance - (open && !inside ? 3.25 : 0))) + ' m'
      }
      if (inside) text = '走近中央的街景模型'
      else if (open) text = p.pitch < -0.48 ? '抬頭，走進亮著燈的店門' : '走進亮著燈的第九間店'
      else if (p.x < -5.25 && Math.abs(p.z - 15.5) < 3.75 && p.x > -12.25) text = '到街上，找出鏡中店門的倒影'
      else text = waypoint?.distance < 11 ? '走向鐵捲門前的積水' : '沿商店街尋找異常的倒影'
    }
    arrow.toggleAttribute('hidden', turn === null)
    if (turn !== null) arrow.style.transform = 'rotate(' + turn + 'rad)'
    if (action.textContent !== text) action.textContent = text
    if (meters.textContent !== distance) meters.textContent = distance
  }
}
