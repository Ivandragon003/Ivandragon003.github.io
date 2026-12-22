import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { light } from '../../engine/lighting/mood'
import { links, nodes } from './network'
/** La rete esce dal monitor: impulsi che corrono da uno strato all'altro. Visibile solo di notte. */
export function Neural() {
  const ref = useRef<THREE.Group>(null), u = useMemo(() => ({ t: { value: 0 }, k: light.uAi, h: { value: 900 } }), [])
  const [lines, points] = useMemo(() => {
    const p: number[] = [], a: number[] = [], s: number[] = []; links.forEach(([q, r], i) => { const f = (Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1); p.push(...q, ...r); a.push(0, 1); s.push(f, f) })
    const l = new THREE.BufferGeometry(); l.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); l.setAttribute('a', new THREE.Float32BufferAttribute(a, 1)); l.setAttribute('s', new THREE.Float32BufferAttribute(s, 1))
    const n = nodes.flat(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(n.flat(), 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(n.map((_, i) => (i * 0.37) % 1), 1)); return [l, g]
  }, [])
  // materiali creati a mano: JSX copierebbe gli uniform e le luci condivise non arriverebbero
  const mats = useMemo(() => [
    ['attribute float a,s; varying float vA,vS; void main(){ vA=a; vS=s; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      'uniform float t,k; varying float vA,vS; void main(){ float q=fract(t*(.25+vS*.35)+vS*7.); float e=exp(-abs(vA-q*1.4+.2)*16.); vec3 c=mix(vec3(.25,.5,1.),vec3(1.,.62,.25),step(.7,vS)); gl_FragColor=vec4(c*(.16+e*1.5),k); }'],
    ['attribute float s; uniform float h,t; varying float b; void main(){ vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; b=.65+.35*sin(t*2.4+s*20.); gl_PointSize=0.034*h/-v.z; }',
      'uniform float k; varying float b; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(mix(vec3(.3,.6,1.),vec3(1.),smoothstep(.2,.08,d))*(smoothstep(.2,.14,d)+.35*smoothstep(.5,.1,d))*b,k); }'],
  ].map(([vertexShader, fragmentShader]) => new THREE.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })), [u])
  useFrame((s, d) => { const g = ref.current!; g.visible = light.uAi.value > 0.01; if (!g.visible) return; u.t.value += Math.min(d, 0.05); u.h.value = s.gl.domElement.height; g.lookAt(1.72, 1.46, 3.05); g.rotateY(Math.sin(u.t.value * 0.25) * 0.28 - 0.25); g.scale.setScalar(0.62 * (0.6 + 0.4 * light.uAi.value)) })
  return (
    <group ref={ref} position={[2.74, 1.415, 2.56]} visible={false}>
      <lineSegments geometry={lines} material={mats[0]} />
      <points geometry={points} material={mats[1]} />
    </group>
  )
}
