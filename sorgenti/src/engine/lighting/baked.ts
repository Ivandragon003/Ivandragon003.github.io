import * as THREE from 'three'
import { light as mood } from './mood'
export interface MatDef { c: number[]; r: number; m: number; s: number; map?: string; arm?: string; nor?: string }
/** luci n = giorno, l = lampade, v = lava: texture (tex) oppure per vertice */
export interface Light { tex?: [THREE.Texture, THREE.Texture, THREE.Texture]; range: [number, number, number] }
const chunk = THREE.ShaderChunk as Record<string, string>
const swap = (src: string, a: string, b: string) => { if (!src.includes(a)) throw new Error('shader: manca ' + a); return src.replace(a, b) }
const sum = (uv: string) => `vec3 lm(sampler2D t,float r){ vec3 q=texture2D(t,${uv}).rgb; q*=q; return q*q*r; }`
const HEAD = 'uniform vec3 uR; uniform vec3 uN; uniform float uL,uV,uEnv;\n'

/** Materiale PBR la cui luce diffusa arriva da Cycles; i riflessi da un panorama della stanza, corretto sulle pareti. */
export function bakedMaterial(def: MatDef, tex: (n: string, srgb: boolean) => THREE.Texture, L: Light) {
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(def.c[0], def.c[1], def.c[2]), roughness: def.r, metalness: def.m, dithering: true })
  if (def.map) m.map = tex(def.map, true)
  if (def.arm) m.roughnessMap = m.metalnessMap = tex(def.arm, false)
  if (def.nor) m.normalMap = tex(def.nor, false)
  const T = L.tex, u = { uR: { value: new THREE.Vector3(...L.range) }, uSpec: { value: Math.min(1, def.s * 2) * 0.85 }, ...(T ? { tN: { value: T[0] }, tL: { value: T[1] }, tV: { value: T[2] } } : {}) }
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, mood)
    s.vertexShader = 'varying vec3 vWPos;\n' + (T ? 'attribute vec2 uv1; varying vec2 vLm;\n' : 'attribute vec3 luceN,luceL,luceV; uniform vec3 uR,uN; uniform float uL,uV; varying vec3 vLm;\n')
      + swap(s.vertexShader, '#include <project_vertex>', `#include <project_vertex>\nvWPos=(modelMatrix*vec4(transformed,1.)).xyz; vLm=${T ? 'uv1' : 'luceN*luceN*uR.x*uN+luceL*luceL*uR.y*uL+luceV*luceV*uR.z*uV'};`)
    let f = `varying vec3 vWPos; uniform float uSpec; ${HEAD}${T ? `uniform sampler2D tN,tL,tV; varying vec2 vLm; ${sum('vLm')}` : 'varying vec3 vLm;'}
vec3 boxed(vec3 d){ vec3 a=(vec3(3.6,3.,6.)-vWPos)/d,b=(vec3(-3.6,0.,0.)-vWPos)/d; vec3 t=max(a,b); return vWPos+d*max(min(min(t.x,t.y),t.z),0.)-vec3(.2,1.45,2.7); }\n` + s.fragmentShader
    f = swap(f, '#include <envmap_physical_pars_fragment>', swap(chunk.envmap_physical_pars_fragment, 'envMapRotation * reflectVec', 'normalize(boxed(reflectVec))'))
    f = swap(f, '#include <lights_fragment_maps>', `vec3 lu=${T ? 'lm(tN,uR.x)*uN+lm(tL,uR.y)*uL; if(uV>.001) lu+=lm(tV,uR.z)*uV' : 'vLm'}; irradiance+=lu*PI;
      float oc=mix(clamp(dot(lu,vec3(.33))*2.2,.12,1.),1.,material.metalness);
      radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness)*oc*uSpec*uEnv+lu*material.metalness*uV*.5;`)
    s.fragmentShader = f
  }
  m.customProgramCacheKey = () => 'cotta' + (T ? 1 : 0)
  return m
}
/** superficie gia' completa di colore e luce (libri) */
export function bakedFlat(T: [THREE.Texture, THREE.Texture, THREE.Texture], range: [number, number, number]) {
  const m = new THREE.MeshBasicMaterial({ map: T[0] })
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, mood, { uR: { value: new THREE.Vector3(...range) }, tL: { value: T[1] }, tV: { value: T[2] } }); s.fragmentShader = HEAD + 'uniform sampler2D tL,tV;\n' + swap(s.fragmentShader, 'void main() {', `${sum('vMapUv')}\nvoid main() {`); s.fragmentShader = swap(s.fragmentShader, '#include <map_fragment>', 'diffuseColor.rgb=lm(map,uR.x)*uN+lm(tL,uR.y)*uL+lm(tV,uR.z)*uV;') }
  return m
}
