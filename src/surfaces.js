import * as T from 'three'
import { asset } from './assets'

export async function surfaceTexture() {
  const map = await new T.TextureLoader().loadAsync(asset('surfaces.webp'))
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  return map
}

// The street batches many objects per material. Store dimensions in metres
// even on individual meshes, whose unit cube is scaled by the model matrix.
// Local coordinates keep the finish attached to articulated parts.
const coords = `
varying vec3 finishPos, finishAxis;
`
const project = `
  finishAxis = normal;
  finishPos = position * vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));
`
const finishes = { paint: 1, metal: 2, wood: 3, plank: 4, stone: 5, plaster: 6, concrete: 7, brick: 8 }
export function finishOf(m) {
  if (
    m.transparent ||
    m.alphaTest ||
    m.emissive.getHex() ||
    m.vertexColors ||
    m.userData.barberMirror ||
    m.onBeforeCompile !== T.Material.prototype.onBeforeCompile
  )
    return 0
  if (m.userData.surface) return finishes[m.userData.surface] || 0
  if (m.map || m.roughness < 0.17) return 0
  return m.metalness > 0.22 ? finishes.metal : finishes.paint
}

export function applyFinish(shader, map, kind, indoor) {
  shader.uniforms.finishMap = { value: map }
  shader.uniforms.finishKind = { value: kind }
  shader.uniforms.exposureToRain = { value: indoor ? 0.12 : 1 }
  shader.vertexShader =
    coords + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + project)
  shader.fragmentShader =
    coords +
    `
    uniform sampler2D finishMap;
    uniform int finishKind;
    uniform float exposureToRain;
  ` +
    shader.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      '#include <normal_fragment_maps>\n' + detail,
    )
}

const detail = `
{
  vec3 axis = abs(finishAxis);
  bool top = axis.y > max(axis.x,axis.z);
  vec2 st = top ? finishPos.zx : axis.x > axis.z ? finishPos.zy : finishPos.xy;
  float depth = top ? finishPos.y : axis.x > axis.z ? finishPos.x : finishPos.z;
  float h = cameraPosition.y - (vec4(vViewPosition,0.)*viewMatrix).y;
  float side = 1.-smoothstep(.1,.8,axis.y);
  // Offset parallel faces and combine incommensurate samples to break tiling.
  vec2 uv = st + depth * vec2(.734,.39);
  vec3 grain = texture2D(finishMap, uv*.82).rgb - .5;
  float patchiness = texture2D(finishMap,uv*vec2(.31,.18)).b - .5;
  float damp = exposureToRain*side*(1.-smoothstep(.015,.32+.35*patchiness,h));
  float relief = grain.r*.00034;
  float shade = grain.r*.28 + patchiness*.14;
  float polish = grain.b*.18;
  vec3 stain = vec3(0.);
  if (finishKind == 2) {
    float brush = texture2D(finishMap,uv.yx * vec2(2.7,.96)).g-.5;
    float oxide = smoothstep(.31,.50,grain.b + .43*patchiness + damp*.15)*exposureToRain;
    shade = brush*.38 + grain.r*.18 + patchiness*.21;
    relief = .00026*brush + .00052*oxide;
    polish += .22*brush + .25*oxide;
    stain = vec3(.12,-.22,-.37)*oxide;
  } else if (finishKind == 3 || finishKind == 4) {
    vec2 board = finishKind == 4 && !top ? uv.yx : uv;
    float rings = texture2D(finishMap,board*vec2(1.72,.69)).g-.5;
    float fibre = texture2D(finishMap,board*vec2(.73,.32)+.39).g-.5;
    shade = rings*1.12 + fibre*.58 + grain.r*.22;
    stain = vec3(-.1,.12,.37)*rings;
    relief = .00068*rings + grain.r*.00028;
    polish += .19*fibre - .27*rings;
  } else if (finishKind >= 5) {
    bool plaster = finishKind == 6;
    float run = texture2D(finishMap,uv*vec2(1.36,.23)).b-.5;
    float chip = smoothstep(.32,.48,grain.b+.38*patchiness+.21*run);
    float wash = exposureToRain*side*(.43*run + .41*patchiness);
    shade = grain.r*(plaster ? .51 : .84) + .34*patchiness + wash - .32*chip;
    relief = grain.r*(plaster ? .0012 : .0018) - .001*chip;
    polish += .18*patchiness - damp*.24;
    stain = vec3(.03,-.03,-.13)*(chip+wash+damp);
    if (finishKind == 5) {
      float vein = 1.-smoothstep(.003,.05,abs(patchiness+.16*grain.b-.17));
      shade += .36*vein+.26*grain.b;
      polish -= .1*vein;
    }
    if (finishKind == 8) {
      vec2 course = st / vec2(.225,.075);
      vec2 footprint = fwidth(course);
      course.x += .5*mod(floor(course.y),2.);
      vec2 edge = (.5-abs(fract(course)-.5))*vec2(.225,.075);
      float seam = (1.-smoothstep(.002,.006,min(edge.x,edge.y)+grain.r*.005))
                   * (1.-smoothstep(.04,.25,footprint.y));
      shade += .24*texture2D(finishMap,(floor(course)+.5)*.03125,-8.).b-.12;
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.27,.23,.19),seam*.68);
      relief -= .0022*seam;
    }
  }
  diffuseColor.rgb *= clamp(vec3(1.+shade-.32*damp)+stain,.31,1.68);
  roughnessFactor = clamp(roughnessFactor + polish,.12,1.);

  // Surface gradient in view space. Mip filtering attenuates the displacement
  // at distance, and the denominator bounds the slope at grazing angles.
  vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
  vec3 a = cross(dy,normal), b = cross(normal,dx);
  float det = dot(dx,a);
  vec3 slope = (a*dFdx(relief)+b*dFdy(relief))*sign(det);
  normal = normalize(normal - slope/max(abs(det)+.0000001,4.*length(slope)));
}
`
