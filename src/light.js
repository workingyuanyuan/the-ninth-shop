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
export async function light(scene, probes, low) {
  const tex = await new T.TextureLoader().loadAsync(asset('sky.webp'))
  tex.colorSpace = T.SRGBColorSpace
  const sky = new T.Mesh(
    new T.SphereGeometry(170, 64, 32),
    new T.ShaderMaterial({
      uniforms: { image: { value: tex }, sun: { value: sun } },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 ray;
  void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);}`,
      fragmentShader: `uniform sampler2D image; uniform vec3 sun; varying vec3 ray;
  void main(){
    vec3 d=normalize(ray);float a=atan(d.x,-d.z);
    float u=.54-.45*sin(a+.065);
    float away=smoothstep(.1,1.,d.z);
    vec3 c=texture2D(image,vec2(1.-u,.053+asin(d.y)*.76+away*.36)).rgb;
    c=mix(c,c.bgr*vec3(.42,.81,1.1),away*.72);
    float r=length(d-sun);
    c*=vec3(1.5,1.65,1.9)+vec3(2.6,1.64,1.1)*exp(-r*3.);
    c+=vec3(1.,.42,.095)*(.022/(.012+r*r)*exp(-r*3.)+82.*(1.-smoothstep(.0105,.0125,r)));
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
    const variant = m.customProgramCacheKey() + !!m.userData.indoor
    m.customProgramCacheKey = () => 'district-' + variant
    m.onBeforeCompile = (s) => {
      setup.call(m, s)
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
