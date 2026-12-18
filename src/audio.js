import { machines } from './layout'
import { asset } from './assets'
const CLIPS = [
  'city',
  'drip',
  'rail',
  'cafe',
  'bell',
  'wet',
  'splash',
  'wet2',
  'wet3',
  'splash2',
  'splash3',
  'wood',
  'motor',
  'bird',
  'chime',
  'cloche',
  'latch',
  'gears',
  'furin',
]
const DOOR_X = 4.1
const DOOR_Z = 4
const RAIL_PERIOD = 72
const RAIL_START = 10
const RAIL_LENGTH = 15
export function trainCenter(seconds) {
  return ((seconds % RAIL_PERIOD) - RAIL_START - RAIL_LENGTH / 2) * 29.5
}
const AMBIENT_LAYERS = {
  gears: [{ position: [121, 3, -0.6], volume: 0.23, radius: 19, fade: 0.55 }],
  furin: [{ position: [-85, 2, -5], volume: 0.205, radius: 18, fade: 0.47 }],
  city: [{ volume: 0.115, fade: 1.4 }],
  drip: [
    { position: [-3.25, 0.3, -1.5], volume: 0.19, radius: 2.4, fade: 0.9, phase: 0.13 },
    { position: [3.25, 0.15, -13], volume: 0.17, radius: 2.2, fade: 0.9, phase: 0.57 },
    { position: [3.25, 0.3, 11], volume: 0.16, radius: 2.8, fade: 0.9, phase: 0.82 },
  ],
  motor: [
    { position: [machines[0][0], 1, machines[0][1]], volume: 0.095, radius: 1.45, fade: 0.7, phase: 0.17 },
    { position: [-11.52, 0.93, -22.25], volume: 0.156, radius: 3.64, fade: 0.7, phase: 0.53, machine: true },
    { position: [machines[1][0], 1, machines[1][1]], volume: 0.085, radius: 1.55, fade: 0.7, phase: 0.69 },
  ],
  cafe: [{ position: [9, 1.05, 4], volume: 0.34, radius: 6, fade: 1.3 }],
}

// Short mechanical escapement and a struck steel rod. Closely spaced
// partials give the long tail its slow beat, without a second hammer attack.
function clockTone(context, tick) {
  const rate = context.sampleRate
  const buffer = context.createBuffer(1, Math.floor(rate * (tick ? 0.085 : 2.4)), rate)
  const out = buffer.getChannelData(0)
  const partials = tick
    ? [
        [1530, 0.39, 135],
        [2970, 0.23, 91],
        [520, 0.22, 118],
      ]
    : [
        [196, 0.28, 2.2],
        [393, 0.18, 2.7],
        [395.2, 0.11, 3.1],
        [638, 0.095, 5],
        [1211, 0.07, 7],
        [2313, 0.045, 25],
      ]
  for (const [hz, amp, loss] of partials) {
    const omega = (2 * Math.PI * hz) / rate
    const decay = Math.exp(-loss / rate)
    let level = amp
    for (let i = 0; i < out.length; i++) {
      out[i] += level * Math.sin(i * omega)
      level *= decay
    }
  }
  for (let i = 0; i < out.length; i++)
    out[i] *= Math.min(1, i / (rate * (tick ? 0.0006 : 0.004)), (out.length - i - 1) / (rate * 0.02))
  return buffer
}

function smooth(param, value, now, seconds = 0.12) {
  param.setTargetAtTime(value, now, seconds)
}

function spliceLoop(context, original, seconds) {
  const fade = Math.min(Math.round(seconds * original.sampleRate), Math.floor(original.length / 3))
  const length = original.length - fade
  const loop = context.createBuffer(original.numberOfChannels, length, original.sampleRate)
  for (let channel = 0; channel < original.numberOfChannels; channel++) {
    const input = original.getChannelData(channel)
    const output = loop.getChannelData(channel)
    output.set(input.subarray(0, length))
    for (let i = 0; i < fade; i++) {
      const mix = 0.5 - 0.5 * Math.cos((Math.PI * i) / fade)
      output[i] = input[length + i] * (1 - mix) + input[i] * mix
    }
  }
  return loop
}

function roomImpulse(context) {
  const length = Math.floor(context.sampleRate * 0.65)
  const impulse = context.createBuffer(2, length, context.sampleRate)
  for (let channel = 0; channel < 2; channel++) {
    const samples = impulse.getChannelData(channel)
    for (let i = 0; i < length; i++) {
      const time = i / context.sampleRate
      samples[i] = (Math.random() * 2 - 1) * (1 - Math.exp(-time * 85)) * Math.exp(-time * 13)
    }
  }
  return impulse
}

export class Soundscape {
  constructor() {
    this.ctx = null
    this.muted = false
    this.buffers = new Map()
    this.loops = new Map()
    this.elapsed = 0
    this.previousPosition = null
    this.inside = 0
    this.railCycle = -1
    this.lastBell = -Infinity
    this.nextBird = 32
    this.foot = 1
  }

  async start() {
    const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext
    if (!AudioContext) return
    if (!this.ctx) this.setup(new AudioContext())
    const ready = this.ctx.resume()
    if (!this.loading) {
      this.loading = Promise.allSettled(
        CLIPS.map(async (name) => {
          const response = await fetch(asset(`sfx/${name}.mp3`))
          if (!response.ok) return
          const buffer = await this.ctx.decodeAudioData(await response.arrayBuffer())
          this.buffers.set(name, buffer)
          this.beginLoops(name, buffer)
        }),
      )
    }
    await ready
    await this.loading
  }

  setup(context) {
    this.ctx = context
    this.master = context.createGain()
    this.master.gain.value = this.muted ? 0 : 1.65
    const limiter = context.createDynamicsCompressor()
    limiter.threshold.value = -5
    limiter.knee.value = 2
    limiter.ratio.value = 12
    limiter.attack.value = 0.003
    limiter.release.value = 0.16
    this.master.connect(limiter).connect(context.destination)

    this.outdoor = context.createBiquadFilter()
    this.outdoor.type = 'lowpass'
    this.outdoor.frequency.value = 16000
    this.outdoor.connect(this.master)

    this.room = context.createGain()
    this.room.gain.value = 0.2
    this.room.connect(this.master)

    this.roomSend = context.createGain()
    this.roomSend.gain.value = 0.16
    const reverb = context.createConvolver()
    reverb.buffer = roomImpulse(context)
    const reverbTone = context.createBiquadFilter()
    reverbTone.type = 'lowpass'
    reverbTone.frequency.value = 3300
    this.roomSend.connect(reverb)
    reverb.connect(reverbTone)
    reverbTone.connect(this.room)
  }

  spatial(x, y, z, destination) {
    const pan = this.ctx.createPanner()
    pan.panningModel = 'HRTF'
    pan.rolloffFactor = 0
    pan.positionX.value = x
    pan.positionY.value = y
    pan.positionZ.value = z
    pan.connect(destination)
    return pan
  }

  // Engine harmonics and tyre wash follow the bus around the boulevard.
  followBus(position) {
    if (this.ctx?.state !== 'running') return
    const ctx = this.ctx,
      now = ctx.currentTime
    if (!this.bus) {
      const pan = this.spatial(...position.toArray(), this.outdoor)
      const gain = ctx.createGain()
      gain.gain.value = 0
      gain.connect(pan)
      const engine = ctx.createOscillator()
      engine.type = 'triangle'
      engine.connect(gain)
      engine.start()
      const hiss = ctx.createBufferSource()
      hiss.buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
      const data = hiss.buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      hiss.loop = true
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = 690
      filter.Q.value = 0.51
      hiss.connect(filter).connect(gain)
      hiss.start()
      this.bus = { gain, pan, engine }
    }
    const { x, z } = this.previousPosition
    const dx = position.x - x,
      d = Math.hypot(dx, position.z - z)
    const { gain, pan, engine } = this.bus
    smooth(pan.positionX, position.x, now, 0.025)
    smooth(engine.frequency, 67 / (1 + (0.026 * dx) / d), now)
    smooth(gain.gain, 0.081 * Math.max(0, 1 - d / 42) ** 3 * (1 - 0.88 * this.inside), now, 0.05)
  }

  beginLoops(name, buffer) {
    const configs = AMBIENT_LAYERS[name]
    if (!configs) return

    const loop = spliceLoop(this.ctx, buffer, configs[0].fade)
    const layers = configs.map((spec) => {
      const source = this.ctx.createBufferSource()
      source.buffer = loop
      source.loop = true
      const gain = this.ctx.createGain()
      gain.gain.value = 0
      source.connect(gain)

      const destination = name === 'cafe' || spec.machine ? this.room : this.outdoor
      if (spec.position) {
        const pan = this.spatial(...spec.position, destination)
        gain.connect(pan)
        if (name === 'cafe') pan.connect(this.roomSend)
      } else {
        gain.connect(destination)
      }
      source.start(0, loop.duration * (spec.phase ?? 0))
      return { ...spec, gain }
    })
    this.loops.set(name, layers)
  }

  update(dt, x, y, z, yaw, inside) {
    this.elapsed += dt
    this.inside = Math.min(1, Math.max(0, inside))
    const previous = this.previousPosition
    this.previousPosition = { x, z }
    if (!this.ctx || this.ctx.state !== 'running') return

    const now = this.ctx.currentTime
    const ears = this.ctx.listener
    smooth(ears.positionX, x, now, 0.025)
    smooth(ears.positionY, y, now, 0.025)
    smooth(ears.positionZ, z, now, 0.025)
    smooth(ears.forwardX, -Math.sin(yaw), now, 0.025)
    smooth(ears.forwardZ, -Math.cos(yaw), now, 0.025)

    smooth(this.outdoor.frequency, (this.collected ? 2050 : 16000) * Math.pow(0.061, this.inside), now)
    smooth(this.room.gain, 0.2 + 0.8 * this.inside, now)
    for (const [name, layers] of this.loops) {
      for (const { position, volume, radius, gain, machine } of layers) {
        let amount = volume
        if (position) {
          const distance = Math.hypot(x - position[0], y - position[1], z - position[2])
          amount /= 1 + (distance / radius) ** 2
        }
        if (name === 'gears' && this.taken?.[2]) amount = 0
        if (name === 'furin' && this.taken?.[1]) amount = 0
        if (machine) amount *= x < -5.25 && x > -12.25 && Math.abs(z + 22.25) < 3.75 ? 1 : 0.07
        else if (name === 'cafe') {
          const doorway = Math.hypot(x - DOOR_X, z - DOOR_Z)
          amount *= x > 4 && x < 11 && z > 0 && z < 8 ? 1 : 1 / (1 + (doorway / 1.5) ** 2)
        } else {
          amount *= 1 - this.inside * 0.82
        }
        smooth(gain.gain, amount, now)
      }
    }

    if (previous && previous.x < DOOR_X !== x < DOOR_X) {
      const fraction = (DOOR_X - previous.x) / (x - previous.x)
      const crossedZ = previous.z + fraction * (z - previous.z)
      if (Math.abs(crossedZ - DOOR_Z) < 1 && now - this.lastBell > 0.65) {
        this.oneShot('bell', { position: [DOOR_X, 2.26, DOOR_Z], volume: 0.22, room: true })
        this.lastBell = now
      }
    }

    this.updateRail(x, y, z, now)
    if (this.elapsed >= this.nextBird && this.buffers.has('bird')) {
      this.nextBird = this.elapsed + 65 + Math.random() * 30
      const distance = Math.hypot(x + 8, y - 7, z + 15)
      const volume = (0.13 * (1 - this.inside * 0.85)) / (1 + (distance / 15) ** 2)
      this.oneShot('bird', { position: [-8, 7, -15], volume })
    }
  }

  updateRail(x, y, z, now) {
    const cycle = Math.floor(this.elapsed / RAIL_PERIOD)
    const progress = this.elapsed - cycle * RAIL_PERIOD - RAIL_START
    if (progress < 0 || progress >= RAIL_LENGTH) return

    const trainX = trainCenter(this.elapsed)
    if (this.railCycle !== cycle && this.buffers.has('rail')) {
      this.railCycle = cycle
      const rate = this.buffers.get('rail').duration / RAIL_LENGTH
      this.train = this.oneShot('rail', {
        position: [trainX, 5.5, -35],
        volume: 0,
        rate,
        offset: progress * rate,
      })
    }
    if (!this.train) return

    const { pan, gain } = this.train
    const distance = Math.hypot(x - trainX, y - 5.5, z + 35)
    const fade = Math.min(1, progress / 1.8, (RAIL_LENGTH - progress) / 2.2)
    smooth(pan.positionX, trainX, now)
    smooth(gain.gain, ((fade * 0.42) / (1 + (distance / 17) ** 2)) * (1 - this.inside * 0.76), now)
  }

  oneShot(name, { position, volume, rate = 1, offset = 0, room = false, footPan = 0 }) {
    let buffer = this.buffers.get(name)
    if (this.ctx && (name === 'gong' || name === 'tick')) {
      this.clockSounds ??= {}
      buffer = this.clockSounds[name] ??= clockTone(this.ctx, name === 'tick')
    }
    if (!buffer || offset >= buffer.duration) return

    const source = this.ctx.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = rate
    const gain = this.ctx.createGain()
    gain.gain.value = volume
    source.connect(gain)

    let pan
    if (position) {
      pan = this.spatial(...position, room ? this.master : this.outdoor)
    } else {
      pan = this.ctx.createStereoPanner()
      pan.pan.value = footPan
      pan.connect(this.master)
    }
    gain.connect(pan)
    if (room) pan.connect(this.roomSend)

    source.onended = () => {
      source.disconnect()
      gain.disconnect()
      pan.disconnect()
    }
    source.start(0, offset)
    return { gain, pan }
  }

  step(type) {
    if (this.ctx?.state !== 'running') return
    const volume = { wet: 0.26, wood: 0.14, tile: 0.162, splash: 0.19 }[type]
    if (!volume) return
    this.foot *= -1
    const variant = type === 'wood' ? '' : ['', '2', '3'][Math.floor(Math.random() * 3)]
    if (type === 'splash') this.oneShot('wet' + variant, { volume: 0.12, rate: 0.9 + Math.random() * 0.16 })
    // Shorter, brighter sole impact on a hard tiled floor.
    this.oneShot(type === 'tile' ? 'wet' + variant : type + variant, {
      volume: volume * (0.85 + Math.random() * 0.26),
      rate: (type === 'tile' ? 1.15 : 0.91) + Math.random() * 0.17,
      footPan: this.foot * 0.17,
      room: type === 'wood' || type === 'tile',
    })
  }

  mute(value) {
    this.muted = Boolean(value)
    if (this.ctx) smooth(this.master.gain, this.muted ? 0 : 1.65, this.ctx.currentTime, 0.04)
  }

  suspend() {
    if (this.ctx?.state === 'running') return this.ctx.suspend()
  }
}
