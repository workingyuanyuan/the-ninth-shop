import { asset } from './assets'
import * as T from 'three'
// CPU and shader sample the same periodic wetness field.
function heights() {
  const size = 1024,
    data = new Uint8Array(size * size)
  let seed = 7
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let octave = 0; octave < 7; octave++) {
    const n = 8 << octave,
      s = size / n
    const map = Float32Array.from({ length: n * n }, rand)
    for (let j = 0; j < size; j++)
      for (let i = 0; i < size; i++) {
        const x = (i / s) | 0,
          z = (j / s) | 0,
          b = (x + 1) % n,
          c = (z + 1) % n
        let u = i / s - x,
          v = j / s - z
        u *= u * (3 - 2 * u)
        v *= v * (3 - 2 * v)
        data[j * size + i] +=
          ((map[x + z * n] * (1 - u) + map[b + z * n] * u) * (1 - v) +
            (map[x + c * n] * (1 - u) + map[b + c * n] * u) * v) *
          112 *
          0.56 ** octave
      }
  }
  const t = new T.DataTexture(data, size, size, T.RedFormat)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.magFilter = t.minFilter = T.LinearFilter
  t.needsUpdate = true
  return t
}
const wet = heights()
export function puddle(x, z) {
  const i = Math.floor(x * 64) & 1023,
    j = Math.floor(z * 64) & 1023
  return (Math.abs(x) < 2.67 || (x > 2.67 && z < 0 && z > -7)) && wet.image.data[i + j * 1024] > 125
}
export async function road(scene, target) {
  const asphalt = await new T.TextureLoader().loadAsync(asset('asphalt.webp'))
  asphalt.wrapS = asphalt.wrapT = T.RepeatWrapping
  asphalt.anisotropy = 8
  const matrix = new T.Matrix4(),
    time = { value: 0 },
    foot = { value: new T.Vector3(0, 0, -10) }
  const material = new T.MeshStandardMaterial({ roughness: 1 })
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      mirror: { value: target.texture },
      project: { value: matrix },
      wet: { value: wet },
      asphalt: { value: asphalt },
      time,
      foot,
    })
    s.fragmentShader =
      `uniform sampler2D wet,asphalt,mirror;
  uniform mat4 project; uniform float time; uniform vec3 foot;
  float ring(vec2 p,float age){
    float r=length(p)-age*.56;
    return sin(r*160.)*exp(-abs(r)*31.)*(1.-smoothstep(.05,.88,age));
  }
  ` +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    vec3 P=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
    vec2 q=P.xz;
    vec3 V=normalize(cameraPosition-P);
    float a=texture2D(asphalt,q*.39).r;
    float b=texture2D(asphalt,q*.095).r;
    float h=texture2D(wet,q/16.).r;
    float pool=smoothstep(.461,.516,h-.14*(a-.14));
    float stripe=(1.-smoothstep(.049,.057,abs(abs(q.x)-2.47)))*step(.075,a)*step(.19,b+a);
    if(q.y<0. && q.y>-7. && q.x>0.)stripe=0.;
    float grate=length(q-vec2(-.77,6.3));
    float man=(1.-smoothstep(.323,.332,grate));
    vec2 lid=q-vec2(-.77,6.3);
    float angle=atan(lid.y,lid.x);
    float studs=step(.27,cos(grate*180.))*step(-.45,cos(angle*floor(grate*30.+1.)*5.));
    float metal=man*(step(.302,grate)+step(.01,abs(mod(grate,.063)-.031))*.4+studs*.65);
    pool*=1.-man;
    float grit=clamp(3.*a+.8*b,.15,1.4);
    vec3 diffuseRoad=vec3(.078,.08,.092)*grit*grit*(1.-.52*h)+vec3(.44,.41,.34)*stripe*grit;
    diffuseRoad=mix(diffuseRoad,vec3(.017+.03*metal),man);
    vec4 c=project*vec4(P,1.);
    vec2 uv=c.xy/c.w*.5+.5;
    vec2 grad=vec2(texture2D(asphalt,q*.39+.003).r-a,texture2D(asphalt,q*.39-.003).r-a);
    vec2 wave=vec2(texture2D(wet,q*.21+time*.003).r,texture2D(wet,q*.37-time*.004).r)-.48;
    vec2 ripple=normalize(q-foot.xy+1.e-5)*ring(q-foot.xy,time-foot.z);
    // Residual drops from utility lines disturb small patches of standing water.
    vec2 cell=floor(q*1.25);
    float seed=fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
    float age=mod(time+seed*6.,4.1);
    vec2 fromDrop=(fract(q*1.25)-.5)*.8;
    ripple+=.24*pool*normalize(fromDrop+.00001)*ring(fromDrop,age*1.43)*(1.-smoothstep(.29,.4,length(fromDrop)));
    vec2 delta=grad*mix(.28,.014,pool)+wave*.007+ripple*.035;
    delta.y*=2.4;
    delta+=man*(metal-.55)*.06;
    float rough=mix(.023,.0009,pool)*(1.3-h);
    vec3 refl=vec3(0.);
    for(int i=0;i<7;i++){
     float t=float(i)*2.4;
     vec2 st=uv+delta+vec2(.46*cos(t),sin(t))*rough*sqrt(float(i));
     refl+=texture2D(mirror,clamp(st,.002,.998)).rgb;
    }
    refl/=7.;
    float fresnel=pow(1.-max(0.,V.y),4.);
    float weight=mix(.105+.26*h,.94,pool)*(.18+.80*fresnel);
    outgoingLight=outgoingLight*diffuseRoad*(1.-weight)+refl*weight;
    #include <opaque_fragment>
  `,
      )
  }
  const ground = new T.Mesh(new T.PlaneGeometry(140, 160), material)
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)
  const mirror = new T.PerspectiveCamera(),
    v = new T.Vector3()
  return {
    splash(x, z) {
      foot.value.set(x, z, time.value)
    },
    reflect(renderer, camera, t) {
      time.value = t
      mirror.copy(camera)
      mirror.position.y *= -1
      mirror.up.set(0, 1, 0).applyQuaternion(camera.quaternion)
      mirror.up.y *= -1
      camera.getWorldDirection(v)
      v.y *= -1
      mirror.lookAt(v.add(mirror.position))
      mirror.updateMatrixWorld()
      matrix.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
      ground.visible = false
      renderer.setRenderTarget(target)
      renderer.render(scene, mirror)
      ground.visible = true
    },
  }
}
