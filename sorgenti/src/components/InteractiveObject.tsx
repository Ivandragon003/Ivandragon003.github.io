import { useEffect, useState } from 'react'
import * as THREE from 'three'
import { useStory } from '../story/storyStore'
import type { ChapterId } from '../story/chapters'
/** Rende cliccabile un oggetto della scena: funziona solo nei capitoli indicati. */
export function InteractiveObject({ target, chapters, onSelect }: { target: THREE.Mesh; chapters: ChapterId[]; onSelect: () => void }) {
  const [hover, set] = useState(false), chapter = useStory((s) => s.chapter), moving = useStory((s) => s.moving), started = useStory((s) => s.started), open = useStory((s) => s.open)
  const on = started && !moving && !open && chapters.includes(chapter)
  useEffect(() => { const h = hover && on; document.body.style.cursor = h ? 'pointer' : ''; return () => { document.body.style.cursor = '' } }, [hover, on])
  target.geometry.boundingBox ?? target.geometry.computeBoundingBox()
  const b = target.geometry.boundingBox!.clone().applyMatrix4(target.matrixWorld), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3())
  return (
    <mesh position={c} onPointerOver={(e) => { e.stopPropagation(); set(true) }} onPointerOut={() => set(false)} onClick={(e) => { if (on && e.delta < 8) { e.stopPropagation(); onSelect() } }}>
      <boxGeometry args={[s.x + 0.08, s.y + 0.08, s.z + 0.08]} /><meshBasicMaterial colorWrite={false} depthWrite={false} />
    </mesh>
  )
}
