import * as T from 'three'
import { sun } from './light'
const vertexShader = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
export function post(renderer, target, key) {
  const bloom = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: T.LinearMipMapLinearFilter,
  })
  const air = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false })
  const uniforms = {
    shadowTex: { value: null },
    toSun: { value: new T.Matrix4() },
    frame: { value: target.texture },
    depth: { value: target.depthTexture },
    blur: { value: bloom.texture },
    air: { value: air.texture },
    pixel: { value: new T.Vector2() },
    source: { value: new T.Vector3() },
    exposure: { value: 1 },
    hdr: { value: false },
    archive: { value: false },
  }
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2))
  quad.frustumCulled = false
  function pass(fragmentShader) {
    return new T.ShaderMaterial({
      vertexShader,
      fragmentShader:
        `
      varying vec2 v;uniform sampler2D frame,depth,blur,air;uniform vec2 pixel;uniform vec3 source;
      uniform float exposure;uniform bool hdr,archive;
      float z(vec2 p){return .055/(1.-texture2D(depth,p).r*(1.-.055/220.));}
    ` + fragmentShader,
      uniforms,
      depthTest: false,
      depthWrite: false,
    })
  }
  const bright = pass(`
    void main(){
      vec3 sum=vec3(0.);
      for(int i=0;i<4;i++)for(int j=0;j<4;j++){
        vec3 c=texture2D(frame,v+pixel*(vec2(i,j)-1.5)).rgb;
        sum+=max(c-.62,0.);
      }
      gl_FragColor=vec4(sum/16.,1.);
    }`)
  // Interleave fixed strata across adjacent rays. Reconstruct at full resolution
  // using view-space depth so silhouette edges don't leak light into interiors.
  const integrate = pass(`
    #include <packing>
    uniform sampler2D shadowTex;
    uniform mat4 toSun;
    void main(){
      float d=z(v);
      float offset=(dot(mod(floor(gl_FragCoord.xy),vec2(3.)),vec2(1.,3.))+.5)/9.;
      vec4 a=toSun*vec4(v*2.-1.,-1.,1.),b=toSun*vec4(v*2.-1.,1.,1.);
      vec3 begin=a.xyz/a.w;
      float lengthM=min(d,21.);
      vec3 segment=(b.xyz/b.w-begin)*(lengthM/220.);
      float scatter=0.;
      for(int i=0;i<64;i++){
        vec3 q=begin+segment*((float(i)+offset)/64.);
        if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)
          scatter+=step(q.z,unpackRGBAToDepth(texture2D(shadowTex,q.xy)));
      }
      float occ=0.;
      if(d<32.){
        for(int i=0;i<16;i++){
          float angle=2.4*float(i)+offset*3.14;
          vec2 stepUV=vec2(cos(angle),sin(angle))*pixel*min(76.,.20/(d*pixel.y))*(float(i)+1.)/16.;
          float p=d-z(v+stepUV),q=d-z(v-stepUV);
          occ+=smoothstep(.012,.12,p+q)*(1.-smoothstep(.11,.61,max(abs(p),abs(q))));
        }
      }
      float shine=0.;
      if(source.z>0.&&distance(v,source.xy)<.72){
        vec2 delta=source.xy-v;
        for(int i=0;i<40;i++){
          vec2 q=v+delta*((float(i)+offset)/41.);
          shine+=min(textureLod(blur,clamp(q,.001,.999),1.).g,4.);
        }
        shine*=.004*max(0.,1.-length(delta)*1.45);
      }
      gl_FragColor=vec4(scatter*lengthM*.0036/64.,exp(-occ*.048),shine,d);
    }`)
  const resolve = pass(`
    vec3 tone(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){
      vec2 p=v-.5;float r=dot(p,p);vec2 uv=clamp(.5+p*(.944+.212*r),.001,.999);
      float d=z(uv);
      vec3 color=texture2D(frame,uv).rgb;
      color.r=texture2D(frame,uv+p*r*.002).r;
      color.b=texture2D(frame,uv-p*r*.002).b;
      vec2 dim=vec2(textureSize(air,0)),cell=uv*dim;
      vec3 sum=vec3(0.);
      float weight=0.;
      for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){
        vec2 q=floor(cell)+vec2(x,y)+.5;
        vec4 sampleAir=texture2D(air,q/dim);
        float w=exp(-.38*dot(q-cell,q-cell)-abs(d-sampleAir.a)/(.05+d*.032));
        sum+=w*sampleAir.rgb;
        weight+=w;
      }
      vec3 f=(sum+vec3(0.,.001,0.))/(weight+.001);
      color*=mix(f.y,1.,smoothstep(.28,1.5,max(color.r,color.g)));
      if(archive) f=vec3(0.,1.,0.);
      vec3 b=vec3(0.);
      for(int i=1;i<=5;i++)b+=textureLod(blur,uv,float(i)).rgb;
      color+=b*.046+f.r*vec3(1.,.46,.14)+f.b*vec3(1.34,.82,.4);
      color*=exposure*(1.08-.95*r);
      vec3 s=tone(max(color,vec3(0.)));
      s=mix(s,vec3(dot(s,vec3(.2126,.7152,.0722))),.066);
      if(hdr)s+=5.*(1.-exp(-max(color-.68,0.)*.16));
      gl_FragColor=vec4(hdr?sqrt(s/6.):pow(s,vec3(.45455)),1.);
    }`)
  function draw(camera, material, destination) {
    quad.material = material
    renderer.setRenderTarget(destination)
    renderer.render(quad, camera)
  }
  return function (camera, exposure, hdr, archive) {
    uniforms.archive.value = archive
    const { width: w, height: h } = target
    bloom.setSize(Math.ceil(w / 4), Math.ceil(h / 4))
    air.setSize(Math.ceil(w / 2), Math.ceil(h / 2))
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
    draw(camera, bright, bloom)
    draw(camera, integrate, air)
    draw(camera, resolve, null)
  }
}
