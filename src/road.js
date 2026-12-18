import { outdoor } from './light'
import { machines } from './layout'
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
  if (Math.hypot((x - 1.56) / 2.39, (z + 3.65) / 3.45) < 0.96) return true
  const paved =
    (Math.abs(x - 24.3) < 2.87 && Math.abs(z - 10.2) < 2.87) ||
    (Math.abs(x + 25) < 3.86 && Math.abs(z - 15) < 2.48) ||
    (x < -2.43 && x > -5.25 && ((z > -26 && z < -11) || (z > -3 && z < 19))) ||
    (x > 2.43 && x < 5 && z > 0 && z < 23) ||
    z > 30.53 ||
    (Math.abs(x + 21.85) < 1.325 && Math.abs(z - 0.4) < 2.215) ||
    machines.some(([mx, mz]) => Math.abs(x - mx + 0.31) < 1.085 && Math.abs(z - mz - 0.147) < 0.54) ||
    (Math.abs(x + 18) < 2.57 && Math.abs(z - 15.06) < 1.29)
  return !(x > 5 && x < 24 && z < 0 && z > -28) && !paved && z > -40.6 && wet.image.data[i + j * 1024] > 125
}
export async function road(scene, target, ferry) {
  const asphalt = await new T.TextureLoader().loadAsync(asset('asphalt.webp'))
  asphalt.wrapS = asphalt.wrapT = T.RepeatWrapping
  asphalt.anisotropy = 8
  const matrix = new T.Matrix4(),
    time = { value: 0 },
    runoff = { value: 0 },
    foot = { value: new T.Vector3(0, 0, -10) }
  const material = new T.MeshStandardMaterial({ roughness: 1 })
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      mirror: { value: target.texture },
      project: { value: matrix },
      vessel: { value: ferry.position },
      wet: { value: wet },
      asphalt: { value: asphalt },
      time,
      runoff,
      foot,
    })
    s.fragmentShader =
      `uniform sampler2D wet,asphalt,mirror;
  uniform mat4 project; uniform float time,runoff; uniform vec3 foot,vessel;
  float ring(vec2 p,float age){
    float r=length(p)-age*.56;
    return sin(r*160.)*exp(-abs(r)*31.)*(1.-smoothstep(.05,.88,age));
  }
  ` +
      s.fragmentShader.replace('#include <lights_fragment_begin>', outdoor).replace(
        '#include <opaque_fragment>',
        `
    vec3 P=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
    vec2 q=P.xz;
    vec3 V=normalize(cameraPosition-P);
    float a=texture2D(asphalt,q*.39).r;
    float b=texture2D(asphalt,q*.095).r;
    vec2 flow=q-vec2(runoff*1.36,0.);
    float h=texture2D(wet,flow/16.).r;
    float pool=smoothstep(.461,.516,h-.14*(a-.14));
    float threshold=length((q-vec2(1.56,-3.65))/vec2(2.39,3.45));
    float portal=1.-smoothstep(.89,1.04,threshold+.29*(a-.14));
    pool=max(pool,portal);
    float stripe=(1.-smoothstep(.049,.057,abs(abs(q.x)-2.47)))*step(.075,a)*step(.19,b+a);
    if(q.y< -26. || q.y>20. || (q.y<0. && q.y> -11.))stripe=0.;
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
    // Staggered stone pavers on the garden paths, with pooled water in the joints.
    if(q.x>5. && q.x<24. && q.y<0. && q.y> -28.){
      vec2 tile=q*vec2(1.18,2.36);
      tile.x+=.5*mod(floor(tile.y),2.);
      vec2 edge=abs(fract(tile)-.5);
      float id=fract(sin(dot(floor(tile),vec2(56.,1.843)))*4211.);
      float joint=smoothstep(.475,.492,max(edge.x,edge.y));
      diffuseRoad=mix(vec3(.24,.222,.201)*(.63+.32*id+.7*a),vec3(.078),joint);
      pool*=.39+.61*joint;
    }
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
    // Filter the reflection in texture space before adding small-scale distortion.
    wave.y+=pool*sin(flow.x*15.+q.y*1.37)*runoff*.53;
    vec2 delta=grad*mix(.055,.005,pool)+wave*.006+ripple*.024;
    delta.y*=2.;
    delta+=man*(metal-.55)*.06;
    float lod=mix(3.65,.36,pool)+.45*(.5-h);
    float wake=0.;
    if(q.y< -46.){
      vec2 swell=texture2D(wet,q*vec2(.012,.093)+time*vec2(.003,.014)).rr-.5;
      float chop=texture2D(wet,q*vec2(.056,.35)-time*vec2(.04,.076)).r-.5;
      delta=vec2(.022*chop,.115*swell.x+.052*chop);
      float trail=vessel.x+7.45-q.x;
      float side=abs(q.y-vessel.z);
      float phase=side-trail*.254;
      wake=smoothstep(0.,3.,trail)*(1.-smoothstep(8.,34.,trail))*exp(-abs(phase)*1.81);
      delta.y+=.044*wake*sin(phase*12.+chop*6.);
      lod=.92;
    }
    vec2 mUV=clamp(uv+delta,.002,.998);
    float radius=exp2(lod)/float(textureSize(mirror,0).y);
    vec3 refl=textureLod(mirror,mUV,lod).rgb*.4;
    for(int i=1;i<=3;i++){
      vec2 stepUV=vec2(0.,float(i)*radius);
      refl+=(textureLod(mirror,mUV+stepUV,lod).rgb+textureLod(mirror,mUV-stepUV,lod).rgb)*(.2-.05*float(i));
    }
    float fresnel=pow(1.-max(0.,V.y),4.);
    float weight=mix(.105+.26*h,.94,pool)*(.18+.80*fresnel);
    weight=max(weight,portal*.86);
    outgoingLight=outgoingLight*diffuseRoad*(1.-weight)+refl*weight;
    if(q.y< -46.)outgoingLight=vec3(.014,.035,.052)+refl*(.26+.56*fresnel)+wake*(.04+.4*a)*vec3(.83,.88,.94);
    #include <opaque_fragment>
  `,
      )
  }
  const ground = new T.Mesh(new T.PlaneGeometry(340, 340), material)
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)
  const mirror = new T.PerspectiveCamera(),
    v = new T.Vector3()
  return {
    runoff,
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
