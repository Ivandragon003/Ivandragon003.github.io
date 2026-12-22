import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import gsap from 'gsap'
import { chapters, OPENING } from '../../story/chapters'
import { useStory } from '../../story/storyStore'
import { aim, near, rig, set, vec } from './rig'
set(OPENING)
/** Telecamera guidata: una curva per ogni passaggio, piu' un leggero respiro col puntatore. Il finale ha una sua sequenza. */
export function CameraRig() {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera, tw = useRef<gsap.core.Tween>(null), sway = useRef(new THREE.Vector2()), dir = useRef(new THREE.Vector3())
  const chapter = useStory((s) => s.chapter), started = useStory((s) => s.started), skip = useStory((s) => s.skip)
  useEffect(() => {
    tw.current?.kill(); if (!started || chapter === 'finale') return
    const c = chapters.find((x) => x.id === chapter)!, b = aim(c.shot), a = { pos: rig.pos.clone(), yaw: rig.yaw, pitch: rig.pitch, fov: rig.fov, tall: rig.tall }, yaw = near(a.yaw, b.yaw), end = vec(c.shot.pos), o = { t: 0 }
    if (useStory.getState().from === 'finale') { set(c.shot); rig.shake = 0; const id = setTimeout(() => useStory.getState().arrived(), 500); return () => clearTimeout(id) }
    const path = new THREE.CatmullRomCurve3([a.pos, ...(c.via && a.pos.distanceTo(end) > 1.8 ? c.via.map(vec) : []), end], false, 'centripetal')
    tw.current = gsap.to(o, { t: 1, duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.01 : c.duration, ease: 'power2.inOut', onUpdate: () => { path.getPointAt(o.t, rig.pos); rig.yaw = THREE.MathUtils.lerp(a.yaw, yaw, o.t); rig.pitch = THREE.MathUtils.lerp(a.pitch, b.pitch, o.t); rig.fov = THREE.MathUtils.lerp(a.fov, c.shot.fov, o.t); rig.tall = THREE.MathUtils.lerp(a.tall, c.shot.tall ?? 0.62, o.t) }, onComplete: () => useStory.getState().arrived() })
    return () => { tw.current?.kill() }
  }, [chapter, started])
  useEffect(() => { if (skip) tw.current?.progress(1) }, [skip])
  useFrame((s, d) => {
    const e = 1 - Math.exp(-3 * Math.min(d, 0.1)), t = s.clock.elapsedTime; sway.current.x += (s.pointer.x - sway.current.x) * e; sway.current.y += (s.pointer.y - sway.current.y) * e
    const cy = Math.cos(rig.yaw), sy = Math.sin(rig.yaw), k = rig.shake * 0.012, sx = sway.current.x * rig.sway, sv = sway.current.y * rig.sway
    cam.position.copy(rig.pos); cam.position.x += cy * sx * 0.09 + Math.sin(t * 31) * k; cam.position.z += sy * sx * 0.09; cam.position.y += sv * 0.05 + Math.sin(t * 37 + 1) * k
    const yaw = rig.yaw - sx * 0.028 + Math.sin(t * 27) * k * 0.4, p = rig.pitch - sv * 0.016 + Math.sin(t * 33 + 2) * k * 0.4
    dir.current.set(Math.sin(yaw) * Math.cos(p), Math.sin(p), -Math.cos(yaw) * Math.cos(p)).add(cam.position); cam.lookAt(dir.current)
    // sugli schermi stretti si allarga il campo per tenere l'oggetto intero
    const h = Math.tan(THREE.MathUtils.degToRad(rig.fov) / 2) * 1.7778 * (s.size.width < s.size.height ? rig.tall : 1), fov = Math.max(rig.fov, THREE.MathUtils.radToDeg(2 * Math.atan(h / (s.size.width / s.size.height))))
    if (Math.abs(cam.fov - fov) > 1e-3) { cam.fov = fov; cam.updateProjectionMatrix() }
  })
  return null
}
