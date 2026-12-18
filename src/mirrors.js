import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// The three adjacent workstations share one reflection pass. Keep the original
// silvered panes underneath for distant views and secondary reflections.
export function salonMirrors(scene, low) {
  scene.updateMatrixWorld(true)
  const groups = []
  scene.traverse((o) => {
    if (!o.material?.userData.barberMirror) return
    const normal = new T.Vector3(0, 0, 1).transformDirection(o.matrixWorld)
    const origin = new T.Vector3().setFromMatrixPosition(o.matrixWorld)
    const distance = origin.dot(normal)
    let group = groups.find((g) => g.normal.dot(normal) > 0.9999 && Math.abs(g.distance - distance) < 0.001)
    if (!group) {
      const frame = new T.Matrix4().extractRotation(o.matrixWorld).setPosition(origin)
      group = { normal, distance, frame, parts: [] }
      groups.push(group)
    }
    group.parts.push(o.geometry.clone().applyMatrix4(group.frame.clone().invert().multiply(o.matrixWorld)))
  })
  return groups.map(({ normal, frame, parts }) => {
    const mirror = new Reflector(mergeGeometries(parts), {
      textureWidth: low ? 480 : 1024,
      textureHeight: low ? 320 : 672,
      multisample: 0,
      clipBias: 0.0001,
    })
    mirror.applyMatrix4(frame)
    mirror.position.addScaledVector(normal, 0.003)
    mirror.material.fragmentShader = mirror.material.fragmentShader.replace(
      'blendOverlay( base.rgb, color )',
      'base.rgb * vec3(.83,.89,.87) + vec3(.011,.017,.018)',
    )
    mirror.layers.set(2)
    mirror.camera.layers.enable(4)
    return mirror
  })
}
