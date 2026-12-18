import BakeWorker from './bake-worker?worker&inline'
import * as THREE from 'three'

function collectGeometry(scene) {
  scene.updateMatrixWorld(true)
  const geometryCache = new Map()
  const materialCache = new Map()
  const colors = []
  const meshes = []
  const transfers = []
  const instanceMatrix = new THREE.Matrix4()
  const worldMatrix = new THREE.Matrix4()

  function colorIndex(material) {
    if (!material || !material.visible || material.transparent || material.opacity < 0.99) return -1
    if (!materialCache.has(material)) {
      const diffuse = material.color
      const emissive = material.emissive
      const diffuseWeight = 1 - (material.metalness ?? 0)
      const emission = material.emissiveIntensity ?? 0
      materialCache.set(material, colors.length / 6)
      colors.push(
        (diffuse?.r ?? 0.5) * diffuseWeight,
        (diffuse?.g ?? 0.5) * diffuseWeight,
        (diffuse?.b ?? 0.5) * diffuseWeight,
        (emissive?.r ?? 0) * emission,
        (emissive?.g ?? 0) * emission,
        (emissive?.b ?? 0) * emission,
      )
    }
    return materialCache.get(material)
  }

  scene.traverseVisible((mesh) => {
    if (!mesh.isMesh || mesh.isSkinnedMesh || mesh.userData.skipGI) return
    const geometry = mesh.geometry
    const position = geometry.getAttribute('position')
    if (!position || !position.count) return

    const rangeStart = geometry.drawRange.start
    const rangeEnd = Math.min(rangeStart + geometry.drawRange.count, geometry.index?.count ?? position.count)
    const groups = Array.isArray(mesh.material)
      ? geometry.groups.map((group) => ({
          start: Math.max(rangeStart, group.start),
          end: Math.min(rangeEnd, group.start + group.count),
          color: colorIndex(mesh.material[group.materialIndex]),
        }))
      : [{ start: rangeStart, end: rangeEnd, color: colorIndex(mesh.material) }]
    const parts = groups.filter(({ start, end, color }) => color >= 0 && end - start >= 3)
    if (!parts.length) return

    if (!geometryCache.has(geometry)) {
      const positions = new Float32Array(position.count * 3)
      for (let i = 0; i < position.count; i++) {
        positions[i * 3] = position.getX(i)
        positions[i * 3 + 1] = position.getY(i)
        positions[i * 3 + 2] = position.getZ(i)
      }
      const indices = geometry.index?.array.slice()
      geometryCache.set(geometry, { positions, indices })
      transfers.push(positions.buffer)
      if (indices) transfers.push(indices.buffer)
    }

    const source = geometryCache.get(geometry)
    const transforms = new Float32Array((mesh.isInstancedMesh ? mesh.count : 1) * 16)
    if (mesh.isInstancedMesh) {
      for (let instance = 0; instance < mesh.count; instance++) {
        mesh.getMatrixAt(instance, instanceMatrix)
        worldMatrix.multiplyMatrices(mesh.matrixWorld, instanceMatrix)
        transforms.set(worldMatrix.elements, instance * 16)
      }
    } else {
      transforms.set(mesh.matrixWorld.elements)
    }
    transfers.push(transforms.buffer)
    meshes.push({ source, transforms, parts })
  })

  return { meshes, colors, transfers }
}

export async function bake(scene, onProgress) {
  const { meshes, colors, transfers } = collectGeometry(scene)
  const worker = new BakeWorker()

  try {
    const { pixels, width, height, depth } = await new Promise((resolve, reject) => {
      worker.onmessage = ({ data }) => {
        if (typeof data === 'number') onProgress(data)
        else resolve(data)
      }
      worker.onerror = ({ message }) => reject(new Error(message))
      worker.onmessageerror = () => reject(new Error('Could not read the baked lighting texture'))
      worker.postMessage({ meshes, colors }, transfers)
    })
    const texture = new THREE.Data3DTexture(pixels, width, height, depth)
    texture.format = THREE.RGBAFormat
    texture.type = THREE.UnsignedByteType
    texture.minFilter = THREE.LinearFilter
    texture.magFilter = THREE.LinearFilter
    texture.needsUpdate = true
    return texture
  } finally {
    worker.terminate()
  }
}
