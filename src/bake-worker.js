const MIN_X = -14
const MIN_Z = -30
const VOXELS_PER_METER = 4
const WIDTH = 112
const HEIGHT = 48
const DEPTH = 216
const SLICE = WIDTH * HEIGHT
const VOLUME = SLICE * DEPTH
const GROUND_SIZE = WIDTH * DEPTH

const SUN_RGB = [12, 5.3, 1.7]
const GROUND_ALBEDO = 0.095
const SAMPLE_COUNT = 56

function ray(x, y, z) {
  const length = Math.hypot(x, y, z)
  x /= length
  y /= length
  z /= length
  return {
    x,
    y,
    z,
    stepX: Math.sign(x),
    stepY: Math.sign(y),
    stepZ: Math.sign(z),
    deltaX: 1 / Math.abs(x),
    deltaY: 1 / Math.abs(y),
    deltaZ: 1 / Math.abs(z),
  }
}

const sun = ray(-0.065, 0.15, -1)
const directions = Array.from({ length: SAMPLE_COUNT }, (_, i) => {
  const y = (i + 0.5) * (2 / SAMPLE_COUNT) - 1
  const radius = Math.sqrt(1 - y * y)
  const angle = i * Math.PI * (3 - Math.sqrt(5))
  return ray(radius * Math.cos(angle), y, radius * Math.sin(angle))
})
const skyTotal = directions.reduce((sum, direction) => sum + Math.max(0, direction.y), 0)

function trace(grid, x, y, z, direction) {
  let ix = Math.floor(x)
  let iy = Math.floor(y)
  let iz = Math.floor(z)
  if (ix < 0 || ix >= WIDTH || iy < 0 || iy >= HEIGHT || iz < 0 || iz >= DEPTH) return -1
  const { stepX, stepY, stepZ, deltaX, deltaY, deltaZ } = direction
  let nextX = deltaX * (stepX > 0 ? ix + 1 - x : x - ix)
  let nextY = deltaY * (stepY > 0 ? iy + 1 - y : y - iy)
  let nextZ = deltaZ * (stepZ > 0 ? iz + 1 - z : z - iz)
  let index = ix + iy * WIDTH + iz * SLICE
  for (;;) {
    if (grid[index]) return index
    if (nextX < nextY && nextX < nextZ) {
      ix += stepX
      if (ix < 0 || ix >= WIDTH) return -1
      index += stepX
      nextX += deltaX
    } else if (nextY < nextZ) {
      iy += stepY
      if (iy < 0) return VOLUME + ix + iz * WIDTH
      if (iy >= HEIGHT) return -1
      index += stepY * WIDTH
      nextY += deltaY
    } else {
      iz += stepZ
      if (iz < 0 || iz >= DEPTH) return -1
      index += stepZ * SLICE
      nextZ += deltaZ
    }
  }
}

function voxelize(meshes, grid) {
  const surfaces = [0, 0, 0, 0]
  const strides = [1, WIDTH, SLICE]
  const sizes = [WIDTH, HEIGHT, DEPTH]

  for (const { source, transforms, parts } of meshes) {
    const { positions, indices } = source
    const transformed = new Float32Array(positions.length)
    for (let matrix = 0; matrix < transforms.length; matrix += 16) {
      const m = transforms.subarray(matrix, matrix + 16)
      let minX = Infinity
      let minY = Infinity
      let minZ = Infinity
      let maxX = -Infinity
      let maxY = -Infinity
      let maxZ = -Infinity
      for (let i = 0; i < positions.length; i += 3) {
        const x = positions[i]
        const y = positions[i + 1]
        const z = positions[i + 2]
        const gx = (m[0] * x + m[4] * y + m[8] * z + m[12] - MIN_X) * VOXELS_PER_METER
        const gy = (m[1] * x + m[5] * y + m[9] * z + m[13]) * VOXELS_PER_METER
        const gz = (m[2] * x + m[6] * y + m[10] * z + m[14] - MIN_Z) * VOXELS_PER_METER
        transformed[i] = gx
        transformed[i + 1] = gy
        transformed[i + 2] = gz
        minX = Math.min(minX, gx)
        minY = Math.min(minY, gy)
        minZ = Math.min(minZ, gz)
        maxX = Math.max(maxX, gx)
        maxY = Math.max(maxY, gy)
        maxZ = Math.max(maxZ, gz)
      }
      if (maxX <= 0 || maxY <= 0 || maxZ <= 0 || minX >= WIDTH || minY >= HEIGHT || minZ >= DEPTH) continue
      if (Math.max(maxX - minX, maxY - minY, maxZ - minZ) < 1.2) continue

      const flip =
        m[0] * (m[5] * m[10] - m[6] * m[9]) +
          m[1] * (m[6] * m[8] - m[4] * m[10]) +
          m[2] * (m[4] * m[9] - m[5] * m[8]) <
        0
          ? -1
          : 1

      for (const { start, end, color } of parts) {
        for (let i = start; i + 2 < end; i += 3) {
          const a = (indices ? indices[i] : i) * 3
          const b = (indices ? indices[i + 1] : i + 1) * 3
          const c = (indices ? indices[i + 2] : i + 2) * 3
          const abx = transformed[b] - transformed[a]
          const aby = transformed[b + 1] - transformed[a + 1]
          const abz = transformed[b + 2] - transformed[a + 2]
          const acx = transformed[c] - transformed[a]
          const acy = transformed[c + 1] - transformed[a + 1]
          const acz = transformed[c + 2] - transformed[a + 2]
          const nx = aby * acz - abz * acy
          const ny = abz * acx - abx * acz
          const nz = abx * acy - aby * acx
          const area = Math.hypot(nx, ny, nz)
          if (area < 1e-5) continue

          // Project onto the dominant plane, expanding each edge by half a voxel.
          const ax = Math.abs(nx)
          const ay = Math.abs(ny)
          const az = Math.abs(nz)
          const w = ax > ay && ax > az ? 0 : ay > az ? 1 : 2
          const u = (w + 1) % 3
          const v = (w + 2) % 3
          const au = transformed[a + u]
          const av = transformed[a + v]
          const bu = transformed[b + u]
          const bv = transformed[b + v]
          const cu = transformed[c + u]
          const cv = transformed[c + v]
          const minU = Math.max(0, Math.floor(Math.min(au, bu, cu)))
          const maxU = Math.min(sizes[u] - 1, Math.floor(Math.max(au, bu, cu)))
          const minV = Math.max(0, Math.floor(Math.min(av, bv, cv)))
          const maxV = Math.min(sizes[v] - 1, Math.floor(Math.max(av, bv, cv)))
          if (minU > maxU || minV > maxV) continue

          const normal = [nx, ny, nz]
          const sign = Math.sign(normal[w])
          const slopeU = -normal[u] / normal[w]
          const slopeV = -normal[v] / normal[w]
          const planeExtent = (Math.abs(slopeU) + Math.abs(slopeV)) * 0.5
          const edgeABU = (bu - au) * sign
          const edgeABV = (bv - av) * sign
          const edgeBCU = (cu - bu) * sign
          const edgeBCV = (cv - bv) * sign
          const edgeCAU = (au - cu) * sign
          const edgeCAV = (av - cv) * sign
          const marginAB = 0.5 * (Math.abs(edgeABU) + Math.abs(edgeABV))
          const marginBC = 0.5 * (Math.abs(edgeBCU) + Math.abs(edgeBCV))
          const marginCA = 0.5 * (Math.abs(edgeCAU) + Math.abs(edgeCAV))

          const surface = surfaces.length
          surfaces.push((nx * flip) / area, (ny * flip) / area, (nz * flip) / area, color * 6)
          for (let j = minV; j <= maxV; j++) {
            const centerV = j + 0.5
            for (let k = minU; k <= maxU; k++) {
              const centerU = k + 0.5
              if (edgeABU * (centerV - av) - edgeABV * (centerU - au) < -marginAB) continue
              if (edgeBCU * (centerV - bv) - edgeBCV * (centerU - bu) < -marginBC) continue
              if (edgeCAU * (centerV - cv) - edgeCAV * (centerU - cu) < -marginCA) continue
              const centerW = transformed[a + w] + slopeU * (centerU - au) + slopeV * (centerV - av)
              const minW = Math.max(0, Math.floor(centerW - planeExtent))
              const maxW = Math.min(sizes[w] - 1, Math.floor(centerW + planeExtent))
              const column = k * strides[u] + j * strides[v]
              for (let layer = minW; layer <= maxW; layer++) {
                grid[column + layer * strides[w]] = surface
              }
            }
          }
        }
      }
    }
  }

  return surfaces
}

function lightSurfaces(grid, surfaces, colors) {
  const radiance = new Float32Array((VOLUME + GROUND_SIZE) * 3)
  for (let index = 0; index < VOLUME; index++) {
    const surface = grid[index]
    if (!surface) continue
    const nx = surfaces[surface]
    const ny = surfaces[surface + 1]
    const nz = surfaces[surface + 2]
    const color = surfaces[surface + 3]
    const cosine = nx * sun.x + ny * sun.y + nz * sun.z
    let light = 0
    if (cosine > 0) {
      const x = (index % WIDTH) + 0.5
      const y = (Math.floor(index / WIDTH) % HEIGHT) + 0.5
      const z = Math.floor(index / SLICE) + 0.5
      if (trace(grid, x + nx * 1.1, y + ny * 1.1, z + nz * 1.1, sun) < 0) light = cosine / Math.PI
    }
    for (let channel = 0; channel < 3; channel++) {
      radiance[index * 3 + channel] =
        colors[color + 3 + channel] + colors[color + channel] * SUN_RGB[channel] * light
    }
  }
  for (let z = 0; z < DEPTH; z++) {
    for (let x = 0; x < WIDTH; x++) {
      if (trace(grid, x + 0.5, 0.01, z + 0.5, sun) >= 0) continue
      const index = VOLUME + x + z * WIDTH
      for (let channel = 0; channel < 3; channel++) {
        radiance[index * 3 + channel] = (GROUND_ALBEDO * SUN_RGB[channel] * sun.y) / Math.PI
      }
    }
  }
  return radiance
}

function sampleProbes(grid, surfaces, radiance) {
  const width = WIDTH / 2
  const height = HEIGHT / 2
  const depth = DEPTH / 2
  const pixels = new Uint8Array(width * height * depth * 4)
  const encode = 255 / (2 * SAMPLE_COUNT)
  let pixel = 0

  for (let iz = 0; iz < depth; iz++) {
    if (iz % 6 === 0) self.postMessage(iz / depth)
    for (let iy = 0; iy < height; iy++) {
      for (let ix = 0; ix < width; ix++, pixel += 4) {
        let x = ix * 2 + 1.001
        let y = iy * 2 + 1.001
        let z = iz * 2 + 1.001
        const surface = grid[Math.floor(x) + Math.floor(y) * WIDTH + Math.floor(z) * SLICE]
        if (surface) {
          // Move a probe embedded in a shell just outside its visible face.
          x = Math.min(WIDTH - 0.001, Math.max(0.001, x + surfaces[surface] * 1.25))
          y = Math.min(HEIGHT - 0.001, Math.max(0.001, y + surfaces[surface + 1] * 1.25))
          z = Math.min(DEPTH - 0.001, Math.max(0.001, z + surfaces[surface + 2] * 1.25))
          if (grid[Math.floor(x) + Math.floor(y) * WIDTH + Math.floor(z) * SLICE]) continue
        }

        let red = 0
        let green = 0
        let blue = 0
        let sky = 0
        for (const direction of directions) {
          const hit = trace(grid, x, y, z, direction)
          if (hit < 0) {
            sky += Math.max(0, direction.y)
            continue
          }
          const face = grid[hit]
          if (
            face &&
            surfaces[face] * direction.x +
              surfaces[face + 1] * direction.y +
              surfaces[face + 2] * direction.z >=
              0
          )
            continue
          red += radiance[hit * 3]
          green += radiance[hit * 3 + 1]
          blue += radiance[hit * 3 + 2]
        }
        pixels[pixel] = Math.min(255, Math.round(red * encode))
        pixels[pixel + 1] = Math.min(255, Math.round(green * encode))
        pixels[pixel + 2] = Math.min(255, Math.round(blue * encode))
        pixels[pixel + 3] = Math.min(255, Math.round(sky * (255 / skyTotal)))
      }
    }
  }
  return { pixels, width, height, depth }
}

self.onmessage = ({ data: { meshes, colors } }) => {
  const grid = new Uint32Array(VOLUME)
  const surfaces = voxelize(meshes, grid)
  const radiance = lightSurfaces(grid, surfaces, colors)
  const probes = sampleProbes(grid, surfaces, radiance)
  self.postMessage(probes, [probes.pixels.buffer])
}
