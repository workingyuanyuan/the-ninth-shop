import { surfaceTexture, finishOf, applyFinish } from './surfaces'
import { asset } from './assets'
import * as T from 'three'
// Buildings occlude their own interior lights. Avoid evaluating each BRDF on
// the hundreds of thousands of exterior fragments outside their influence.
export const outdoor = T.ShaderChunk.lights_fragment_begin.replace(
  /#if \( NUM_POINT_LIGHTS[\s\S]*?(?=#if \( NUM_SPOT_LIGHTS)/,
  '',
)
const indoor = T.ShaderChunk.lights_fragment_begin.replace(
  'RE_Direct( directLight,',
  'if(directLight.visible) RE_Direct( directLight,',
)
export const sun = new T.Vector3(-0.065, 0.15, -1).normalize()
export async function light(scene, probes, low, jar) {
  const [tex, finishMap] = await Promise.all([
    new T.TextureLoader().loadAsync(asset('sky.webp')),
    surfaceTexture(),
  ])
  tex.colorSpace = T.SRGBColorSpace
  const sky = new T.Mesh(
    new T.SphereGeometry(170, 64, 32),
    new T.ShaderMaterial({
      uniforms: { jar, image: { value: tex }, sun: { value: sun } },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 ray;
  void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);}`,
      fragmentShader: `uniform sampler2D image; uniform vec3 sun;uniform bool jar; varying vec3 ray;
  // Blend four horizon views before each projection reaches its edges.
  // The cap uses a planar chart around the zenith with no angular singularity.
  vec3 horizon(vec3 d,vec2 axis,float base,float offset,float sat){
    vec2 side=vec2(-axis.y,axis.x);
    float a=atan(dot(d.xz,side),max(.01,dot(d.xz,axis)));
    vec2 uv=vec2(base+.425*a,offset+.725*asin(clamp(d.y,-.01,.89)));
    vec3 c=texture2D(image,clamp(uv,vec2(.006,.075),vec2(.994,.99))).rgb;
    return mix(c,c.bgr*vec3(.50,.82,1.08),sat);
  }
  void main(){
    vec3 d=normalize(ray);
    vec2 dir=d.xz/max(.01,length(d.xz));
    vec2 f=vec2(-.06486,-.9979),e=vec2(-f.y,f.x);
    vec2 v=vec2(dot(dir,f),dot(dir,e));
    vec4 w=smoothstep(vec4(.49),vec4(.87),vec4(v,-v));
    vec3 band=horizon(d,f,.46,.068,0.)*w.x+
       horizon(d,e,.55,.216,.30)*w.y+
       horizon(d,-f,.46,.317,.66)*w.z+
       horizon(d,-e,.50,.197,.22)*w.w;
    band/=max(.001,dot(w,vec4(1.)));
    vec2 capUV=vec2(.475,.733)+d.xz/(1.+max(0.,d.y))*vec2(.43,.405);
    vec3 cap=texture2D(image,capUV).rgb;
    vec3 c=mix(band,cap,smoothstep(.39,.745,d.y));
    float r=length(d-sun);
    c*=vec3(1.5,1.65,1.9)+vec3(2.6,1.64,1.1)*exp(-r*3.);
    c+=vec3(1.,.42,.095)*(.022/(.012+r*r)*exp(-r*3.)+82.*(1.-smoothstep(.0105,.0125,r)));
    if(jar){
      // After the cut the sky itself has the glints and brass cap of a display globe.
      vec3 R=reflect(d,normalize(d+vec3(.17,.15,-.3)));
      float glint=exp(-520.*pow(abs(R.x+.61),2.))*smoothstep(.24,.38,-R.y)*(1.-smoothstep(.62,.78,-R.y));
      c=c*vec3(.73,.85,1.04)+vec3(.92,.74,.45)*glint;
      float radius=length(d.xz);
      if(d.y>0.&&radius<.29){
        float a=atan(d.z,d.x);
        float brass=.26+.24*cos(a+.5)+.29*pow(abs(cos(a)),12.);
        c=vec3(.12,.05,.021)+vec3(1.,.49,.14)*brass*(.38+.35*cos(radius*106.)+.15*cos(radius*301.));
        vec2 stud=d.xz-.222*vec2(cos(floor(a*1.4324+.5)*.698132),sin(floor(a*1.4324+.5)*.698132));
        c+=vec3(3.,1.54,.52)*(1.-smoothstep(.008,.013,length(stud)));
        c+=vec3(.84,.38,.08)*(1.-smoothstep(.002,.004,abs(radius-.282)));
      }
    }
    gl_FragColor=vec4(c,1.);
  }`,
    }),
  )
  sky.renderOrder = 5
  sky.frustumCulled = false
  scene.add(sky)
  const light = new T.DirectionalLight(0xffb370, 12)
  light.position.copy(sun).multiplyScalar(64)
  light.castShadow = true
  Object.assign(light.shadow.camera, { left: -31, right: 31, top: 20, bottom: -11, near: 1, far: 122 })
  light.shadow.mapSize.setScalar(low ? 2048 : 4096)
  light.shadow.bias = -0.00008
  light.shadow.normalBias = 0.016
  scene.add(light)
  scene.fog = new T.FogExp2(0xffc79e, 0.0095)
  const patched = new Set()
  scene.traverse((o) => {
    const m = o.material
    if (!m?.isMeshStandardMaterial || patched.has(m)) return
    patched.add(m)
    const setup = m.onBeforeCompile
    const finish = finishOf(m)
    const variant = m.customProgramCacheKey() + !!m.userData.indoor + !!finish
    m.customProgramCacheKey = () => 'district-' + variant
    m.onBeforeCompile = (s) => {
      setup.call(m, s)
      if (finish) applyFinish(s, finishMap, finish, m.userData.indoor)
      s.uniforms.gi = { value: probes }
      s.fragmentShader =
        'uniform highp sampler3D gi;\n' +
        s.fragmentShader
          .replace('#include <lights_fragment_begin>', m.userData.indoor ? indoor : outdoor)
          .replace(
            '#include <lights_fragment_maps>',
            `
    #include <lights_fragment_maps>
    vec3 p=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
    vec3 n=inverseTransformDirection(normal,viewMatrix);
    vec3 uvw=(p+n*.32+vec3(14.,0.,30.))/vec3(28.,12.,54.);
    vec4 bounce=texture(gi,uvw);
    float fade=smoothstep(.44,.52,max(abs(uvw.z-.5),abs(uvw.x-.5)));
    float openSky=mix(bounce.a,.61,fade);
    bounce.rgb*=1.-fade;
    irradiance+=PI*(bounce.rgb*2.+vec3(.035,.045,.07)+vec3(.54,.68,1.)*openSky*(.75+.33*n.y));
    radiance+=vec3(.31,.39,.55)*(.18+openSky);
   `,
          )
          .replace(
            '#include <fog_fragment>',
            `
    vec3 V=normalize(p-cameraPosition);
    float f=1.-exp(-pow(.0074*vFogDepth,2.));
    float glow=pow(max(dot(V,vec3(-.064,.148,-.987)),0.),16.);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.47,.45,.53)+vec3(1.34,.55,.12)*glow,f)+vec3(1.,.41,.09)*glow*min(.5,.004*vFogDepth);
   `,
          )
    }
  })
  return light
}
