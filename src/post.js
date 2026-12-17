import * as T from 'three'
import { sun } from './light'
const vertexShader = `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
export function post(renderer, target, key) {
  const bloom = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: T.LinearMipMapLinearFilter,
  })
  const uniforms = {
    shadowTex: { value: null },
    toSun: { value: new T.Matrix4() },
    frame: { value: target.texture },
    depth: { value: target.depthTexture },
    blur: { value: bloom.texture },
    pixel: { value: new T.Vector2() },
    source: { value: new T.Vector3() },
    exposure: { value: 1 },
    hdr: { value: false },
    time: { value: 0 },
  }
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2))
  quad.frustumCulled = false
  function pass(fragmentShader) {
    return new T.ShaderMaterial({
      vertexShader,
      fragmentShader:
        'varying vec2 v; uniform sampler2D frame,depth,blur;uniform vec2 pixel;uniform vec3 source;uniform float exposure,time;uniform bool hdr;\n' +
        fragmentShader,
      uniforms,
      depthTest: false,
      depthWrite: false,
    })
  }
  const bright = pass(`
 void main(){
  vec3 s=vec3(0.);
  for(int i=0;i<4;i++)for(int j=0;j<4;j++){
    vec3 c=texture2D(frame,v+pixel*(vec2(i,j)-1.5)).rgb;
    s+=max(c-.62,0.);
  }
  gl_FragColor=vec4(s/16.,1.);
 }`)
  const resolve = pass(`
 #include <packing>
 uniform sampler2D shadowTex;
 uniform mat4 toSun;
 float z(vec2 p){return .055/(1.-texture2D(depth,p).r*(1.-.055/220.));}
 float noise(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 vec3 tone(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
 void main(){
   vec2 p=v-.5;float r=dot(p,p);vec2 uv=.5+p*(.944+.212*r);
   float d=z(uv),n=noise(gl_FragCoord.xy);
   vec3 color=texture2D(frame,uv).rgb;
   color.r=texture2D(frame,uv+p*r*.003).r;
   color.b=texture2D(frame,uv-p*r*.003).b;
   float occ=0.;
   if(d<32.){
    for(int i=0;i<10;i++){
      float a=2.4*float(i)+n*6.28;
      vec2 offset=vec2(cos(a),sin(a))*pixel*min(76.,.21/(d*pixel.y))*(float(i)+1.)*.1;
      float a1=d-z(uv+offset),a2=d-z(uv-offset);
      occ+=smoothstep(.009,.09,a1+a2)*(1.-smoothstep(.1,.68,max(abs(a1),abs(a2))));
    }
   }
   color*=exp(-occ*.092);
   vec3 b=vec3(0.);
   for(int i=1;i<=5;i++)b+=textureLod(blur,uv,float(i)).rgb;
   color+=b*.045;
   if(source.z>0.&&distance(uv,source.xy)<.76){
    vec2 delta=source.xy-uv;vec3 shaft=vec3(0.);
    for(int i=0;i<24;i++){
     vec2 q=uv+delta*((float(i)+n)/25.);
     shaft+=min(textureLod(blur,q,0.).rgb,vec3(5.));
    }
    color+=shaft*.007*max(0.,1.-length(delta)*1.45);
   }
   // Integrate light through the humid air using the same sun visibility as the geometry.
   vec4 a=toSun*vec4(uv*2.-1.,-1.,1.);
   vec4 bfar=toSun*vec4(uv*2.-1.,1.,1.);
   vec3 begin=a.xyz/a.w;
   float lengthM=min(21.,d);
   vec3 segment=(bfar.xyz/bfar.w-begin)*(lengthM/220.);
   float scattering=0.;
   for(int i=0;i<24;i++){
    vec3 q=begin+segment*((float(i)+n)/24.);
    if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)
     scattering+=step(q.z,unpackRGBAToDepth(texture2D(shadowTex,q.xy)));
   }
   color+=vec3(1.,.46,.14)*scattering*lengthM*.00015;
   color*=exposure*(1.08-.95*r);
   vec3 s=tone(max(color,vec3(0.)));
   s=mix(s,vec3(dot(s,vec3(.2126,.7152,.0722))),.066);
   if(hdr)s+=5.*(1.-exp(-max(color-.68,0.)*.16));
   vec3 outRGB=hdr?sqrt(s/6.):pow(s,vec3(.45455));
   gl_FragColor=vec4(outRGB+(noise(gl_FragCoord.xy+fract(time)*317.)-.5)*.023,1.);
 }`)
  return function (camera, exposure, hdr, time) {
    let { width: w, height: h } = target
    bloom.setSize(Math.ceil(w / 4), Math.ceil(h / 4))
    uniforms.pixel.value.set(1 / w, 1 / h)
    const src = uniforms.source.value.copy(sun).multiplyScalar(90).add(camera.position).project(camera)
    src.set(src.x * 0.5 + 0.5, src.y * 0.5 + 0.5, src.z < 1 ? 1 : -1)
    uniforms.shadowTex.value = key.shadow.map.texture
    uniforms.toSun.value
      .copy(key.shadow.matrix)
      .multiply(camera.matrixWorld)
      .multiply(camera.projectionMatrixInverse)
    uniforms.exposure.value = exposure
    uniforms.hdr.value = hdr
    uniforms.time.value = time
    quad.material = bright
    renderer.setRenderTarget(bloom)
    renderer.render(quad, camera)
    quad.material = resolve
    renderer.setRenderTarget(null)
    renderer.render(quad, camera)
  }
}
