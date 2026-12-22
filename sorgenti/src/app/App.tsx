import { useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import gsap from 'gsap'
import { CameraRig } from '../engine/camera/CameraRig'
import { installTone } from '../engine/lighting/tone'
import { Quality } from '../engine/effects/Quality'
import { MainRoom } from '../scenes/MainRoom/MainRoom'
import { LoadingScreen } from '../ui/LoadingScreen'
import { Overlay } from '../ui/Overlay'
installTone()
export function App() {
  // fuori dallo schermo la scena si ferma: la grafica resta libera per il resto della pagina
  const [seen, setSeen] = useState(true)
  useEffect(() => { const o = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.02 }); o.observe(document.getElementById('percorso')!); return () => o.disconnect() }, [])
  return (
    <div className="mondo">
      <Canvas frameloop={seen ? 'always' : 'never'} dpr={[1, 1.5]} camera={{ near: 0.05, far: 40, fov: 45 }} gl={{ antialias: true, stencil: true, powerPreference: 'high-performance', toneMapping: THREE.AgXToneMapping, toneMappingExposure: 1.231 }}
        onCreated={(s) => { if (location.search.includes('misura')) { (window as any).__r3f = s; gsap.ticker.lagSmoothing(0) } }}>
        <color attach="background" args={['#0d0c0a']} />
        <CameraRig /><MainRoom /><Quality />
      </Canvas>
      <Overlay /><LoadingScreen />
    </div>
  )
}
