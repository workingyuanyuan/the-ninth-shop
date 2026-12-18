import * as T from 'three'
import { batch } from './street'

// A scale model is built once per subject. Its glass is a separate draw so the
// contents remain visible while the cover is lowered.
export function collection() {
  const pi = Math.PI,
    paint = (color, metalness = 0, roughness = 0.55) =>
      new T.MeshStandardMaterial({ color, metalness, roughness })
  const gold = paint(0xbb7938, 0.55, 0.26),
    black = paint(0x100e13),
    teak = paint(0x4e221a),
    slate = paint(0x223646),
    stone = paint(0xc2b99e),
    red = paint(0xd5311f),
    pine = paint(0x154737)
  teak.userData.surface = 'wood'
  stone.userData.surface = 'stone'
  const lit = (color, power) =>
    new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: power })
  const light = lit(0xffb251, 2.6),
    ice = lit(0x63c5e5, 1.3),
    led = lit(0xff0901, 6)
  const cube = new T.BoxGeometry(),
    sphere = new T.SphereGeometry(1, 24, 16),
    cylinder = new T.CylinderGeometry(1, 1, 1, 48)
  function mesh(group, geo, m, x, y, z, w = 1, h = w, d = w) {
    const o = new T.Mesh(geo, m)
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    group.add(o)
    return o
  }
  const box = (g, m, ...a) => mesh(g, cube, m, ...a)
  const disk = (g, m, y, r, h) => mesh(g, cylinder, m, 0, y, 0, r, h, r)
  const ring = (g, m, y, r, t) => {
    const o = mesh(g, new T.TorusGeometry(r, t, 8, 60), m, 0, y, 0)
    o.rotation.x = pi / 2
    return o
  }
  const glass = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.FrontSide,
    uniforms: { lightLevel: { value: 1 } },
    vertexShader: `varying vec3 n; varying vec3 v;
 void main(){ vec4 p=modelViewMatrix*vec4(position,1.); v=-p.xyz; n=normalMatrix*normal;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `uniform float lightLevel;varying vec3 n; varying vec3 v;
 void main(){
 vec3 N=normalize(n),V=normalize(v),R=reflect(-V,N);
 float F=pow(1.-max(dot(N,V),0.),3.);
 float strip=exp(-180.*pow(abs(R.x+.61),2.))*smoothstep(.18,.31,R.y)*(1.-smoothstep(.7,.84,R.y));
 float flash=pow(max(0.,dot(R,normalize(vec3(.66,.54,.41)))),110.);
 gl_FragColor=vec4(vec3(.12,.32,.45)+F*vec3(.6,1.,1.5)+strip*vec3(1.4,.94,.51)+flash*vec3(3.,2.6,2.),.09+F*.81+strip*.42+flash*.74);gl_FragColor.a*=lightLevel;
 }`,
  })
  const dome = new T.Group()
  mesh(dome, new T.SphereGeometry(1, 56, 32, 0, 2 * pi, 0, 2.01), glass, 0, 0.437, 0)
  ring(dome, gold, 0.018, 0.907, 0.032)
  ring(dome, gold, 0.061, 0.93, 0.009)
  disk(dome, gold, 1.433, 0.121, 0.05)
  ring(dome, gold, 1.46, 0.086, 0.022)
  mesh(dome, sphere, gold, 0, 1.527, 0, 0.07)
  batch(dome)
  const types = []
  for (let k = 0; k < 5; k++) {
    const g = new T.Group()
    disk(g, black, -0.136, 0.934, 0.224)
    disk(g, teak, -0.147, 0.95, 0.124)
    disk(g, slate, -0.021, 0.919, 0.043)
    for (const y of [-0.243, -0.188, -0.084, -0.034]) ring(g, gold, y, 0.95, 0.017)
    for (let i = 0; i < 36; i++) {
      const a = (i * pi) / 18
      box(g, gold, 0.953 * Math.sin(a), -0.136, 0.953 * Math.cos(a), 0.014, 0.082, 0.015).rotation.y = a
    }
    if (k === 0) {
      // Shopping street with alternating awnings, signs, raised railway and a sunset.
      for (const s of [-1, 1]) {
        for (let j = 0; j < 4; j++) {
          const z = 0.424 - j * 0.279,
            h = [0.51, 0.32, 0.45, 0.63, 0.38][j + (s + 1) / 2]
          box(g, j % 2 ? teak : stone, s * 0.415, h / 2, z, 0.382, h, 0.265)
          box(g, slate, s * 0.415, h, z, 0.417, 0.038, 0.277)
          box(g, (j + (s + 1) / 2) % 2 ? red : pine, s * 0.188, 0.202, z, 0.142, 0.036, 0.247).rotation.z =
            s * 0.32
          box(g, light, s * 0.218, 0.103, z, 0.015, 0.117, 0.193)
          for (let k = -1; k <= 1; k++) box(g, black, s * 0.206, 0.103, z + k * 0.066, 0.014, 0.125, 0.009)
          for (let k = 0; k < 5; k++)
            box(g, slate, s * 0.415, h + 0.018, z + (k - 2) * 0.05, 0.418, 0.014, 0.009)
          if (!j) {
            box(g, teak, s * 0.414, 0.12, z + 0.137, 0.359, 0.216, 0.014)
            box(g, light, s * 0.429, 0.115, z + 0.149, 0.246, 0.135, 0.011)
            for (let k = -2; k <= 2; k++)
              box(g, black, s * 0.429 + k * 0.054, 0.115, z + 0.158, 0.012, 0.148, 0.011)
            box(g, red, s * 0.419, 0.199, z + 0.159, 0.346, 0.022, 0.081)
          }
          box(g, j % 2 ? ice : light, s * 0.196, h - 0.077, z + 0.101, 0.046, 0.147, 0.032)
          for (let q = 0; q < 3; q++)
            box(
              g,
              q === 1 ? light : black,
              s * 0.413 + (q - 1) * 0.103,
              h - 0.105,
              z + 0.135,
              0.076,
              0.104,
              0.011,
            )
        }
        box(g, black, s * 0.163, 0.01, 0, 0.018, 0.018, 1.47)
        box(g, slate, s * 0.48, 0.15, -0.598, 0.078, 0.31, 0.082)
      }
      box(g, slate, 0, 0.317, -0.598, 1.22, 0.059, 0.138)
      box(g, stone, 0, 0.408, -0.598, 1.167, 0.124, 0.122)
      for (let i = -6; i <= 6; i++) box(g, light, i * 0.087, 0.423, -0.53, 0.061, 0.048, 0.01)
      mesh(g, sphere, light, 0, 0.733, -0.604, 0.131)
    } else if (k === 1) {
      for (let i = -1; i <= 1; i++) {
        const z = i * 0.333
        for (const s of [-1, 1]) box(g, red, s * 0.348, 0.398, z, 0.067, 0.796, 0.067)
        box(g, black, 0, 0.81, z, 1.08, 0.067, 0.094)
        box(g, red, 0, 0.644, z, 0.916, 0.051, 0.055)
      }
      for (let i = 0; i < 7; i++) box(g, stone, 0, 0.027, 0.76 - i * 0.218, 0.422, 0.064, 0.187)
    } else if (k === 2) {
      mesh(g, new T.TorusGeometry(0.487, 0.031, 6, 34), ice, 0, 0.61, 0)
      for (let i = 0; i < 12; i++) {
        let a = (i * pi) / 6
        box(g, gold, 0, 0.61, 0, 0.019, 0.974, 0.025).rotation.z = a
        box(
          g,
          i % 2 ? red : light,
          0.487 * Math.sin(a),
          0.61 + 0.487 * Math.cos(a),
          0.05,
          0.121,
          0.118,
          0.118,
        )
      }
      for (const s of [-1, 1]) box(g, stone, s * 0.121, 0.3, 0.12, 0.056, 0.67, 0.067).rotation.z = s * 0.39
    } else if (k === 4) {
      box(g, teak, 0, 0.08, 0, 1.36, 0.16, 0.63)
      box(g, slate, 0, 0.44, -0.29, 1.31, 0.65, 0.034)
      mesh(g, cylinder, light, 0, 0.493, -0.257, 0.205, 0.022, 0.205).rotation.x = pi / 2
      for (const side of [-1, 1]) {
        box(g, red, side * 0.626, 0.46, 0.248, 0.048, 0.64, 0.048)
        box(g, black, 0, 0.823, side * 0.206, 1.452, 0.041, 0.433).rotation.x = side * 0.28
      }
      for (let i = -6; i <= 6; i++) {
        box(g, i % 2 ? stone : red, 0.103 * i, 0.084, 0.321, 0.102, 0.146, 0.012)
        mesh(g, sphere, i % 3 ? red : light, i * 0.101, 0.68 + 0.002 * i * i, 0.32, 0.04, 0.052, 0.04)
      }
      for (let i = -2; i <= 2; i++) {
        const r = 0.121 - Math.abs(i) * 0.03
        const x = i * 0.23
        mesh(g, sphere, red, x, 0.22 + r, 0.06, r, r, 1.3 * r)
        mesh(g, cylinder, stone, x, 0.22 + r, 0.06 + r, 0.83 * r, 0.012, 0.83 * r).rotation.x = pi / 2
        box(g, black, x, 0.19, 0.06, r * 0.95, 0.078, 0.085)
      }
    } else {
      for (let i = -2; i <= 2; i++)
        for (const s of [-1, 1]) {
          const h = 0.36 + 0.28 * (1 + Math.sin(i * 17 + s))
          mesh(g, new T.ConeGeometry(0.219, h, 9), pine, i * 0.279, h / 2, s * 0.402)
          mesh(g, new T.ConeGeometry(0.148, h * 0.66, 9), stone, i * 0.279, h * 0.73, s * 0.402)
        }
      box(g, teak, 0, 0.181, 0.077, 0.61, 0.339, 0.378)
      for (const a of [-1, 1]) {
        box(g, stone, a * 0.156, 0.452, 0.077, 0.424, 0.08, 0.485).rotation.z = -a * 0.626
        box(g, light, a * 0.157, 0.197, 0.274, 0.121, 0.127, 0.02)
      }
    }
    batch(g)
    types.push(g)
  }
  function eye() {
    const g = new T.Group()
    box(g, black, 0, 0, 0, 0.303, 0.197, 0.154)
    box(g, slate, 0, 0.012, 0.077, 0.261, 0.142, 0.014)
    for (const [z, r, m] of [
      [0.102, 0.083, gold],
      [0.126, 0.068, black],
      [0.144, 0.047, ice],
      [0.153, 0.036, black],
    ])
      mesh(g, cylinder, m, 0.029, 0, z, r, 0.022, r).rotation.x = pi / 2
    // Knurled focus ring, aperture blades and the twin highlights on the glass.
    for (let i = 0; i < 48; i++) {
      const a = (i * pi) / 24
      box(g, slate, 0.029 + Math.sin(a) * 0.077, Math.cos(a) * 0.077, 0.114, 0.004, 0.011, 0.006).rotation.z =
        -a
    }
    for (let i = 0; i < 9; i++) {
      const a = (i * pi) / 4.5
      box(g, slate, 0.029 + Math.sin(a) * 0.024, Math.cos(a) * 0.024, 0.164, 0.016, 0.005, 0.001).rotation.z =
        -a - 0.28
    }
    mesh(g, sphere, ice, 0.017, 0.012, 0.166, 0.004)
    mesh(g, sphere, ice, 0.034, -0.004, 0.166, 0.0017)
    for (const x of [-0.14, 0.14]) {
      for (const y of [-0.086, 0.086]) {
        mesh(g, cylinder, gold, x, y, 0.08, 0.005, 0.006, 0.005).rotation.x = pi / 2
        box(g, black, x, y, 0.083, 0.008, 0.0016, 0.001).rotation.z = y * 9
      }
      for (let i = 0; i < 12; i++) box(g, slate, x, 0.066 - i * 0.012, 0.072, 0.009, 0.004, 0.017)
    }
    for (let i = 0; i < 6; i++) box(g, black, -0.112 + i * 0.009, -0.034, 0.085, 0.0036, 0.022, 0.004)
    mesh(g, cylinder, black, -0.094, 0.04, 0.087, 0.022, 0.012, 0.022).rotation.x = pi / 2
    mesh(g, sphere, led, -0.094, 0.04, 0.099, 0.015)
    box(g, black, 0.083, 0.107, 0, 0.056, 0.028, 0.061)
    batch(g)
    return g
  }
  return {
    box,
    mesh,
    disk,
    ring,
    eye,
    dome,
    types,
    gold,
    black,
    teak,
    slate,
    light,
    ice,
    led,
    glass,
    sphere,
    paint,
    red,
  }
}
