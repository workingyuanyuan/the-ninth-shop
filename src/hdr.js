const OUTPUT_FORMAT = 'rgba16float'
const PACKED_FORMAT = 'rgba8unorm'

const shader = /* wgsl */ `
@group(0) @binding(0) var packedFrame: texture_2d<f32>;

@vertex
fn vertexMain(@builtin(vertex_index) index: u32) -> @builtin(position) vec4f {
  let x = f32((index << 1u) & 2u);
  let y = f32(index & 2u);
  return vec4f(x * 2.0 - 1.0, y * 2.0 - 1.0, 0.0, 1.0);
}

@fragment
fn fragmentMain(@builtin(position) pixel: vec4f) -> @location(0) vec4f {
  let packed = textureLoad(packedFrame, vec2i(pixel.xy), 0).rgb;
  let linear = packed * packed * 6.0;
  let srgb = select(
    linear * 12.92,
    1.055 * pow(linear, vec3f(1.0 / 2.4)) - 0.055,
    linear > vec3f(0.0031308)
  );
  return vec4f(srgb, 1.0);
}
`

// Present in the same task as the opaque WebGL draw. The source shader packs
// linear sRGB as sqrt(clamp(rgb / 6, 0, 1)), with no output color conversion.
export async function createHDR(onFailure) {
  let context
  let device
  let texture
  let disposed = false

  function dispose() {
    if (disposed) return
    disposed = true
    device?.removeEventListener('uncapturederror', handleError)
    texture?.destroy()
    context?.unconfigure()
    device?.destroy()
  }

  function fail(error) {
    if (disposed) return
    dispose()
    onFailure?.(error)
  }

  function handleError(event) {
    event.preventDefault()
    fail(event.error)
  }

  try {
    const adapter = await globalThis.navigator?.gpu?.requestAdapter()
    if (!adapter) return null

    const canvas = document.createElement('canvas')
    context = canvas.getContext('webgpu')
    if (!context?.getConfiguration) return null

    device = await adapter.requestDevice()

    context.configure({
      device,
      format: OUTPUT_FORMAT,
      colorSpace: 'srgb',
      alphaMode: 'opaque',
      toneMapping: { mode: 'extended' },
    })
    if (context.getConfiguration()?.toneMapping?.mode !== 'extended') {
      dispose()
      return null
    }

    const module = device.createShaderModule({ code: shader })
    const pipeline = await device.createRenderPipelineAsync({
      layout: 'auto',
      vertex: { module, entryPoint: 'vertexMain' },
      fragment: { module, entryPoint: 'fragmentMain', targets: [{ format: OUTPUT_FORMAT }] },
    })
    const layout = pipeline.getBindGroupLayout(0)

    const size = { width: 0, height: 0 }
    const upload = { source: canvas }
    const destination = { texture: null, colorSpace: 'srgb' }
    const attachment = { view: null, loadOp: 'clear', storeOp: 'store' }
    const renderPass = { colorAttachments: [attachment] }
    const commands = []
    let bindGroup

    function present(sourceCanvas) {
      if (disposed) return false
      const { width, height } = sourceCanvas
      if (!width || !height) return false

      try {
        if (width !== size.width || height !== size.height) {
          texture?.destroy()
          size.width = canvas.width = width
          size.height = canvas.height = height
          texture = device.createTexture({
            size,
            format: PACKED_FORMAT,
            usage:
              GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
          })
          destination.texture = texture
          bindGroup = device.createBindGroup({
            layout,
            entries: [{ binding: 0, resource: texture.createView() }],
          })
        }

        upload.source = sourceCanvas
        device.queue.copyExternalImageToTexture(upload, destination, size)
        attachment.view = context.getCurrentTexture().createView()
        const encoder = device.createCommandEncoder()
        const pass = encoder.beginRenderPass(renderPass)
        pass.setPipeline(pipeline)
        pass.setBindGroup(0, bindGroup)
        pass.draw(3)
        pass.end()
        commands[0] = encoder.finish()
        device.queue.submit(commands)
        return true
      } catch (error) {
        fail(error)
        return false
      }
    }

    device.addEventListener('uncapturederror', handleError)
    device.lost.then(fail)
    return { canvas, present, dispose }
  } catch {
    dispose()
    return null
  }
}
