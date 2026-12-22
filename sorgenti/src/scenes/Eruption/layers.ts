import * as THREE from 'three'
import { PORTAL } from '../../story/chapters'
import { vec } from '../../engine/camera/rig'
const B = import.meta.env.BASE_URL + 'video/'
/** tempo, intensita' dell'eruzione, avanzamento del fuoco che consuma la tela */
export const fx = { t: { value: 0 }, e: { value: 0 }, burn: { value: 0 } }
export const EYE = vec(PORTAL.pos)
export interface Canvas { c: THREE.Vector3; w: number; h: number }
/** cratere nel dipinto e nel filmato (u da sinistra, v dal basso): coincidono, cosi' la tela brucia da li' */
export const FILM: [number, number] = [0.322, 0.555]
const PAINT = [0.302, 0.44], DEPTH = 5, SIZE = 1.8
const inPaint = (k: Canvas, u: number, v: number, s: number) => new THREE.Vector3(k.c.x + (u - 0.5) * k.w, k.c.y + (v - 0.5) * k.h, k.c.z).sub(EYE).multiplyScalar(s).add(EYE)
export const crater = (k: Canvas) => inPaint(k, PAINT[0], PAINT[1], DEPTH)
export const filmSize = (k: Canvas) => { const w = k.w * SIZE * DEPTH; return { w, h: (w * 9) / 16 } }

export const NOISE = `float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return ns(p)*.5+ns(p*2.1+3.)*.27+ns(p*4.3+7.)*.15+ns(p*9.1)*.08; }`
export const stencil = (m: THREE.Material) => { m.stencilWrite = true; m.stencilRef = 1; m.stencilFunc = THREE.EqualStencilFunc; m.stencilWriteMask = 0; return m }

/** Il mondo dietro la tela: il golfo di Napoli ricostruito via codice (stanza/v/golfo.html) e registrato in un filmato. */
export function film(k: Canvas) {
  const g = new THREE.Group(), S = filmSize(k), at = crater(k)
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), stencil(new THREE.MeshBasicMaterial({ color: 0x000000, depthTest: false, depthWrite: false, transparent: true, toneMapped: false }))); dark.position.set(at.x, at.y, at.z - 1); dark.renderOrder = 10
  const video = document.createElement('video'); Object.assign(video, { src: B + 'eruzione.mp4', muted: true, loop: true, playsInline: true, preload: 'auto' }); video.setAttribute('muted', ''); video.setAttribute('playsinline', '')
  const map = { value: new THREE.TextureLoader().load(B + 'eruzione.webp') as THREE.Texture }, live = new THREE.VideoTexture(video)
  // finche' il video non parte davvero resta il fotogramma fisso
  video.addEventListener('playing', () => { map.value = live })
  // oltre i bordi il filmato continua a specchio, cosi' nel volo non si vede mai il nero
  const m = new THREE.ShaderMaterial({ uniforms: { map, e: fx.e }, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform sampler2D map; uniform float e; varying vec2 vU; void main(){ vec2 p=vU*vec2(2.4,1.8)-vec2(.7,.4); vec2 q=1.-abs(1.-abs(p)); float o=length(max(abs(p-.5)-.5,0.)); vec3 c=texture2D(map,clamp(q,.002,.998)).rgb*exp(-o*1.6); gl_FragColor=vec4(c*(.9+.12*e),1.); }' })
  const o = new THREE.Mesh(new THREE.PlaneGeometry(S.w * 2.4, S.h * 1.8), stencil(m)); o.position.set(at.x + (0.5 - FILM[0]) * S.w, at.y + (0.5 - FILM[1]) * S.h, at.z); o.renderOrder = 11
  g.add(dark, o); return { group: g, video }
}
/** La tela brucia a partire dal cratere: bordo incandescente, poi cenere, poi il vuoto. */
export function burnable(m: THREE.Material) {
  const prev = m.onBeforeCompile
  m.transparent = true
  m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r); Object.assign(s.uniforms, { uBurn: fx.burn, uT: fx.t })
    const k = '#include <opaque_fragment>'; if (!s.fragmentShader.includes(k)) throw new Error('shader: manca ' + k)
    s.fragmentShader = `uniform float uBurn,uT; ${NOISE}\n` + s.fragmentShader.replace(k, `${k}
      vec2 bp=vec2(vMapUv.x-${PAINT[0]},(1.-vMapUv.y-${PAINT[1]})/1.347); float bd=length(bp)*.95+fbm(vMapUv*7.)*.42-.12; float bq=uBurn*1.32-.1-bd;
      gl_FragColor.rgb*=1.-smoothstep(-.16,-.015,bq)*.96; float be=smoothstep(-.05,-.004,bq)*(.7+.6*ns(vMapUv*60.+uT*5.)); gl_FragColor.rgb+=mix(vec3(.9,.09,.01),vec3(5.,2.1,.5),smoothstep(-.022,-.002,bq))*be; gl_FragColor.a=uBurn<=0.?1.:1.-smoothstep(-.003,.004,bq); if(gl_FragColor.a<.004) discard;`)
  }
  m.customProgramCacheKey = () => 'brucia'; return m
}
