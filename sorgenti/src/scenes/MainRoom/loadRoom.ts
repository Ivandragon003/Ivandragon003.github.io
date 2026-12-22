import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { bakedFlat, bakedMaterial, type Light, type MatDef } from '../../engine/lighting/baked'
import { light } from '../../engine/lighting/mood'
import { createRecognizer } from '../ArtificialIntelligence/Recognizer'
interface Manifest { materiali: Record<string, MatDef>; luci: Record<string, number>; vertici: Record<'n' | 'l' | 'v', number> }
const K = ['n', 'l', 'v'] as const
const B = import.meta.env.BASE_URL
export interface Room { scene: THREE.Group; painting: THREE.Mesh; cover: THREE.Material; screens: THREE.Mesh[]; ai: ReturnType<typeof createRecognizer>; bulb: THREE.Vector3 }

/** Scarica stanza, texture e luci riferendo l'avanzamento, poi compila tutto prima di mostrarla. */
export async function loadRoom(gl: THREE.WebGLRenderer, scene3: THREE.Scene, cam: THREE.Camera, onProgress: (p: number) => void): Promise<Room> {
  const man: Manifest = await fetch(B + 'materiali.json').then((r) => r.json())
  const names = new Map<string, boolean>()
  for (const d of Object.values(man.materiali)) { if (d.map) names.set(d.map, true); if (d.arm) names.set(d.arm, false); if (d.nor) names.set(d.nor, false) }
  for (const g of ['stanza', 'mobili', 'libri']) for (const k of K) names.set(`luce_${g}_${k}`, false)
  const T = new Map<string, THREE.Texture>(), GLB = 14; let done = 0, glb = 0
  const total = names.size + GLB, tick = () => onProgress((done + glb * GLB) / total)
  const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy())
  const tl = new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
  const texs = [...names].map(async ([n, srgb]) => {
    const t = new THREE.Texture(await tl.loadAsync(`${B}tex/${n}.webp`)); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = srgb ? aniso : 2
    if (n.startsWith('luce_')) { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = n.startsWith('luce_libri'); if (!t.generateMipmaps) t.minFilter = THREE.LinearFilter }
    t.needsUpdate = true; T.set(n, t); done++; tick()
  })
  const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(B + 'stanza.glb', (e) => { if (e.total) { glb = Math.min(1, e.loaded / e.total); tick() } })
  const env = reflections(gl)
  const [g, e] = await Promise.all([gltf, env, ...texs]); scene3.environment = e
  const baked = (g: string): Light => ({ tex: K.map((k) => T.get(`luce_${g}_${k}`)!) as Light['tex'], range: K.map((k) => man.luci[`${g}_${k}`]) as Light['range'] })
  const cache = new Map<string, THREE.Material>(), room = { scene: g.scene, screens: [], ai: recognizer(T.get('tela')!) } as unknown as Room
  g.scene.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return
    const name = (m.material as THREE.Material).name.replace(/^w_/, '').replace(/\.\d+$/, ''), geo = m.geometry
    let grp: 'stanza' | 'mobili' | 'libri' | 'vivi' = 'vivi'
    for (let p: THREE.Object3D | null = m; p; p = p.parent) if (/^(stanza|mobili|libri)/.test(p.name)) { grp = p.name.match(/^(stanza|mobili|libri)/)![0] as typeof grp; break }
    for (const [a, b] of [['color', 'luceN'], ['color_1', 'luceL'], ['color_2', 'luceV']]) if (geo.attributes[a]) { geo.setAttribute(b, geo.attributes[a]); geo.deleteAttribute(a) }
    const key = grp + '|' + name; let mat = cache.get(key)
    if (!mat) {
      const d = man.materiali[name]
      if (name === 'libri') mat = bakedFlat(baked('libri').tex!, baked('libri').range)
      else if (name.startsWith('schermo')) mat = screen(T.get(d.map!)!, room.ai.texture)
      else if (name === 'luce led') mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 5.2, 3.4) })
      else if (name === 'modern_ceiling_lamp_01_glass') mat = globe()
      else if (!d) { m.visible = false; return }
      else mat = bakedMaterial(d, (n) => T.get(n)!, grp === 'vivi' ? { range: K.map((k) => man.vertici[k]) as Light['range'] } : baked(grp))
      mat.side = /leaves|tenda|potted_plant_04/.test(name) ? THREE.DoubleSide : THREE.FrontSide; mat.name = name; cache.set(key, mat)
    }
    m.material = mat; m.matrixAutoUpdate = false; m.updateMatrix()
    if (name === 'tela') { room.painting = m; m.name = 'quadro'; room.cover = bakedMaterial(man.materiali.tela, (n) => T.get(n)!, baked('mobili')); room.cover.transparent = true }
    if (name.startsWith('schermo')) room.screens.push(m)
    if (name === 'modern_ceiling_lamp_01_glass') { geo.computeBoundingBox(); room.bulb = geo.boundingBox!.getCenter(new THREE.Vector3()); m.updateWorldMatrix(true, false); room.bulb.applyMatrix4(m.matrixWorld) }
  })
  for (const t of T.values()) gl.initTexture(t)
  await gl.compileAsync(g.scene, cam, scene3)
  onProgress(1); return room
}
/** sfera di vetro opalino accesa: piu' chiara al centro, piu' spenta ai bordi */
function globe() {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 1.75, 1.3) })
  m.onBeforeCompile = (s) => {
    s.vertexShader = 'varying float vF;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvF = abs( dot( normalize( normalMatrix * normal ), normalize( mvPosition.xyz ) ) );')
    s.fragmentShader = 'varying float vF;\n' + s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb *= mix( .42, 1., smoothstep( 0., .9, vF ) );')
  }
  return m
}
const recognizer = (t: THREE.Texture) => { const i = t.image as ImageBitmap; return createRecognizer(i, i.width, i.height) }
/** monitor: il codice, che di notte diventa una rete neurale al lavoro */
function screen(code: THREE.Texture, net: THREE.Texture) {
  const m = new THREE.MeshBasicMaterial({ map: code, color: new THREE.Color(0.95, 0.95, 0.95), toneMapped: false }), ai = { value: net }
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { tNet: ai, uAi: light.uAi }); s.fragmentShader = 'uniform sampler2D tNet; uniform float uAi;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix( diffuseColor.rgb, texture2D( tNet, vMapUv ).rgb, uAi );') }
  return m
}
async function reflections(gl: THREE.WebGLRenderer) {
  const im = await new THREE.ImageLoader().loadAsync(B + 'tex/riflessi.webp'), w = im.width, h = im.height
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(im, 0, 0)
  const d = x.getImageData(0, 0, w, h).data, f = new Float32Array(w * h * 4)
  for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const a = (y * w + i) * 4, b = ((h - 1 - y) * w + i) * 4; for (let k = 0; k < 3; k++) f[b + k] = (d[a + k] / 255) ** 4 * 1000; f[b + 3] = 1 }
  const t = new THREE.DataTexture(f, w, h, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true
  const p = new THREE.PMREMGenerator(gl), r = p.fromEquirectangular(t).texture; t.dispose(); p.dispose(); return r
}
