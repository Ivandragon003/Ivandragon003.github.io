import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { light, setMood, sky } from '../../engine/lighting/mood'
import { chapters } from '../../story/chapters'
import { Eruption, world } from '../Eruption/Eruption'
import { loadRoom, type Room } from './loadRoom'
import { useStory } from '../../story/storyStore'
import { InteractiveObject } from '../../components/InteractiveObject'

export function MainRoom() {
  const { gl, scene, camera } = useThree(), [room, setRoom] = useState<Room>()
  useEffect(() => {
    let live = true; const S = useStory.getState()
    loadRoom(gl, scene, camera, S.setProgress).then((r) => { if (live) { setRoom(r); if (location.search.includes('misura')) (window as any).__ai = r.ai; S.setReady() } }, (e) => { console.error(e); S.setError() })
    return () => { live = false }
  }, [gl, scene, camera])
  const chapter = useStory((s) => s.chapter), group = useRef<THREE.Group>(null), pane = useRef<THREE.MeshBasicMaterial>(null)
  useEffect(() => { setMood(chapters.find((c) => c.id === chapter)!.mood, useStory.getState().from === 'finale' ? 0.01 : 1.8) }, [chapter])
  useFrame(() => { if (group.current) group.current.visible = !world.inside; pane.current?.color.copy(sky) })
  return (
    <>
      <group ref={group}><mesh position={[-4.6, 1.7, 3]} rotation-y={Math.PI / 2}><planeGeometry args={[9, 6]} /><meshBasicMaterial ref={pane} /></mesh>
      {room && <><primitive object={room.scene} /><Hot room={room} /><Glow at={room.bulb} /><Dust /><Ai room={room} /></>}</group>
      {room && <Eruption room={room} />}
    </>
  )
}
function Hot({ room }: { room: Room }) {
  const chapter = useStory((s) => s.chapter)
  return <>{room.screens.map((m) => <InteractiveObject key={m.uuid} target={m} chapters={['laurea', 'ai']} onSelect={() => useStory.getState().show(chapter === 'ai' ? 'ai' : 'laurea')} />)}<InteractiveObject target={room.painting} chapters={['ai', 'laurea', 'liceo', 'stanza']} onSelect={() => useStory.getState().goTo('finale')} /></>
}
/** il riconoscimento riparte da capo ogni volta che si arriva alla tappa; a scena lontana non consuma nulla */
function Ai({ room }: { room: Room }) {
  const t = useRef(0), last = useRef(0)
  useFrame((_, d) => { if (light.uAi.value < 0.02) { t.current = 0; return } t.current += Math.min(d, 0.1); if (t.current - last.current > 0.033 || t.current < last.current) { last.current = t.current; room.ai.draw(t.current) } })
  return null
}
/** alone della lampada a sfera */
function Glow({ at }: { at: THREE.Vector3 }) {
  const map = useMemo(() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,205,150,.3)'); g.addColorStop(0.3, 'rgba(255,190,130,.1)'); g.addColorStop(1, 'rgba(255,140,60,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t }, [])
  return <sprite position={at} scale={1.5}><spriteMaterial map={map} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></sprite>
}
/** pulviscolo nella luce della finestra */
function Dust({ n = 160 }) {
  const geo = useMemo(() => { const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { const t = Math.random(); p.set([-3.4 + t * 4.6, 2.5 - t * 1.5 + (Math.random() - 0.5) * 1.3, 2.9 - t * 1.9 + (Math.random() - 0.5) * 1.5], i * 3); s[i] = Math.random() } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1)); return g }, [n])
  const u = useMemo(() => ({ t: { value: 0 }, h: { value: 900 }, k: { value: 1 } }), [])
  useFrame((st, d) => { u.k.value = light.uN.value.x; u.t.value += Math.min(d, 0.05); u.h.value = st.gl.domElement.height })
  const mat = useMemo(() => new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute float s; uniform float t,h; varying float a; void main(){ vec3 p=position+vec3(sin(t*.11+s*40.),sin(t*.09+s*71.),cos(t*.1+s*23.))*.16; vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; a=(.35+.65*sin(t*.5+s*60.)*.5+.3)*smoothstep(.4,1.2,-v.z); gl_PointSize=max(1.,(.0022+.003*s)*h/-v.z); }', fragmentShader: 'uniform float k; varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.8,.55),smoothstep(.5,.1,d)*a*.32*k); }' }), [u])
  return <points geometry={geo} material={mat} frustumCulled={false} />
}
