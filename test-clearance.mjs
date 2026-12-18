import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 400 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.goto(process.argv[2] || 'http://localhost:5173/')
  await page.waitForFunction(() => window.studio, null, { timeout: 60000 })

  const result = await page.evaluate(async () => {
    const { Box3, Matrix4, Triangle } = studio.THREE
    const { traffic, train, city, scene, sound } = studio
    const vehicles = traffic.root.children
    const { ferry } = city
    const trainPath = new Box3()
    const trainStates = []
    const elapsed = sound.elapsed
    const updateSound = sound.update
    sound.update = () => {}
    try {
      // Let the regular draw loop position and reveal the live train.
      for (const time of [9.999, 10, 24.999, 25]) {
        sound.elapsed = time
        await new Promise(requestAnimationFrame)
        trainStates.push(train.visible)
        if (train.visible) trainPath.union(new Box3().setFromObject(train, true))
      }
    } finally {
      sound.elapsed = elapsed
      sound.update = updateSound
    }

    function meshBounds(root) {
      const meshes = []
      root.traverse((mesh) => {
        if (!mesh.isMesh) return
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
        const bounds = mesh.geometry.boundingBox
        // The vehicle's radial shadow lies on the pavement and has no physical extent.
        if (mesh.material.transparent && bounds.max.y - bounds.min.y < 0.00001) return
        meshes.push([mesh, bounds])
      })
      return (target) => {
        root.updateWorldMatrix(true, true)
        const transformed = new Box3()
        target.makeEmpty()
        for (const [mesh, bounds] of meshes) {
          target.union(transformed.copy(bounds).applyMatrix4(mesh.matrixWorld))
        }
      }
    }

    const movers = [...vehicles, ferry].map((root) => ({
      root,
      bounds: meshBounds(root),
      frame: new Box3(),
      sweep: new Box3(),
    }))
    const wrapCounts = movers.map(() => 0)
    const previousX = movers.map(() => 0)
    const update = (time) => {
      traffic.update(time)
      city.update(time)
    }
    function record(mover) {
      mover.bounds(mover.frame)
      mover.sweep.union(mover.frame)
    }

    const bus = movers.find(({ root }) => root.name === 'bus')
    const taxi = movers.find(({ root }) => root.name === 'taxi')
    const busFrame = new Box3()
    const taxiFrame = new Box3()
    let minBusTaxiGap = Infinity
    for (let frame = 0; frame <= 8400; frame++) {
      const time = frame * 0.025
      update(time)
      for (const [i, mover] of movers.entries()) {
        const x = mover.root.position.x
        if (frame && Math.abs(x - previousX[i]) > 1) {
          wrapCounts[i]++
          // Check both sides of a route wrap so coarse sampling cannot shorten the sweep.
          let low = time - 0.025
          let high = time
          for (let j = 0; j < 22; j++) {
            const mid = (low + high) / 2
            update(mid)
            if (Math.abs(mover.root.position.x - previousX[i]) < 1) low = mid
            else high = mid
          }
          for (const edge of [low, high]) {
            update(edge)
            record(mover)
            checkBusTaxi()
          }
          update(time)
        }
        record(mover)
        previousX[i] = x
      }
      checkBusTaxi()
    }

    function checkBusTaxi() {
      bus.bounds(busFrame)
      taxi.bounds(taxiFrame)
      const a = busFrame
      const b = taxiFrame
      const gap = Math.max(
        ...['x', 'y', 'z'].map((axis) => Math.max(b.min[axis] - a.max[axis], a.min[axis] - b.max[axis])),
      )
      minBusTaxiGap = Math.min(minBusTaxiGap, gap)
    }

    const sweeps = Object.fromEntries(movers.map(({ root, sweep }) => [root.name || 'ferry', sweep]))
    sweeps.train = trainPath
    // Tires touch the pavement and painted markings.
    for (const vehicle of vehicles) sweeps[vehicle.name].min.y = Math.max(0.025, sweeps[vehicle.name].min.y)
    const inspections = Object.entries(sweeps).map(([name, box]) => ({
      name,
      neighborhood: box.clone().expandByScalar(16),
      box: box.expandByScalar(-0.005),
      count: 0,
      collisions: [],
    }))
    // The scene-wide plane shades both the road and the water surface.
    const surface = scene.children.find(
      (mesh) => mesh.geometry?.type === 'PlaneGeometry' && mesh.geometry.parameters.width === 340,
    )
    const sky = scene.children.find(
      (mesh) => mesh.geometry?.type === 'SphereGeometry' && mesh.material.isShaderMaterial,
    )
    if (!surface || !sky) throw new Error('Scene surface plane or sky missing')
    const excluded = new Set([traffic.root, train, ferry, surface, sky])
    const tri = new Triangle()
    const bounds = new Box3()
    const triangleBounds = new Box3()
    const vertices = [tri.a, tri.b, tri.c]
    const matrix = new Matrix4()
    const instance = new Matrix4()
    scene.updateMatrixWorld(true)
    scene.traverseVisible((mesh) => {
      if (!mesh.isMesh) return
      for (let object = mesh; object; object = object.parent) if (excluded.has(object)) return

      const position = mesh.geometry.attributes.position
      const index = mesh.geometry.index
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
      for (let i = 0; i < (mesh.isInstancedMesh ? mesh.count : 1); i++) {
        matrix.copy(mesh.matrixWorld)
        if (mesh.isInstancedMesh) {
          mesh.getMatrixAt(i, instance)
          matrix.multiply(instance)
        }
        bounds.copy(mesh.geometry.boundingBox).applyMatrix4(matrix)
        const nearby = inspections.filter(({ neighborhood }) => neighborhood.intersectsBox(bounds))
        if (!nearby.length) continue
        for (let j = 0; j < (index?.count ?? position.count); j += 3) {
          for (let offset = 0; offset < 3; offset++) {
            vertices[offset]
              .fromBufferAttribute(position, index ? index.getX(j + offset) : j + offset)
              .applyMatrix4(matrix)
          }
          triangleBounds.setFromPoints(vertices)
          for (const route of nearby) {
            if (route.neighborhood.intersectsBox(triangleBounds)) route.count++
            if (
              route.collisions.length < 8 &&
              route.box.intersectsBox(triangleBounds) &&
              route.box.intersectsTriangle(tri)
            ) {
              route.collisions.push({
                material: mesh.material.color?.getHexString(),
                triangle: [tri.a, tri.b, tri.c].map((vertex) =>
                  vertex.toArray().map((coordinate) => +coordinate.toFixed(3)),
                ),
              })
            }
          }
        }
      }
    })
    return {
      trainStates,
      wrapCounts,
      minBusTaxiGap,
      routes: inspections.map(({ name, box, count, collisions }) => ({
        name,
        count,
        collisions,
        min: box.min.toArray(),
        max: box.max.toArray(),
      })),
    }
  })
  assert.deepEqual(errors, [])
  assert.deepEqual(result.trainStates, [false, true, true, false])
  assert.equal(result.wrapCounts.length, 4)
  assert.ok(
    result.wrapCounts.every((count) => count > 0),
    JSON.stringify(result.wrapCounts),
  )
  assert.ok(Number.isFinite(result.minBusTaxiGap) && result.minBusTaxiGap > 0, JSON.stringify(result))
  assert.deepEqual(result.routes.map(({ name }) => name).sort(), ['bus', 'ferry', 'taxi', 'train', 'truck'])
  for (const { name, count } of result.routes)
    assert.ok(count > 0, `No nearby static triangles checked for ${name}`)
  const collisions = result.routes.filter((route) => route.collisions.length)
  assert.ok(!collisions.length, JSON.stringify(collisions))
  console.log(
    `All five routes clear of static geometry. Minimum bus/taxi gap: ${result.minBusTaxiGap.toFixed(2)} m.`,
  )
} finally {
  await browser.close()
}
