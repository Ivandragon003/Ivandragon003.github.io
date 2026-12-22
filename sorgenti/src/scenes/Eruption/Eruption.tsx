import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import gsap from 'gsap'
import { aim, near, rig, set, vec } from '../../engine/camera/rig'
import { apps, type AppId } from '../../data/projects'
import { PORTAL, type Shot } from '../../story/chapters'
import { useStory } from '../../story/storyStore'
import type { Room } from '../MainRoom/loadRoom'
import { light } from '../../engine/lighting/mood'
import { burnable, crater, FILM, film, filmSize, fx, type Canvas } from './layers'
/** inside = la telecamera ha superato la tela: la stanza non si disegna piu' */
export const world = { inside: false }
/** inquadratura finale: il filmato riempie lo schermo, col cratere a sinistra; in verticale ci si centra sul cratere */
const DIST = 2.35
const finalShot = (k: Canvas, aspect: number): Shot => {
  const c = crater(k), S = filmSize(k), tall = aspect < 1, vh = Math.min(S.h, S.w / Math.max(aspect, 0.01)) * 0.95, fov = tall ? 2 * Math.atan((Math.tan(THREE.MathUtils.degToRad(21)) * 1.7778 * 0.62) / aspect) : THREE.MathUtils.degToRad(42)
  const x = tall ? c.x + S.w * 0.02 : c.x + (0.5 - FILM[0]) * S.w, y = c.y + (0.5 - FILM[1]) * S.h
  return { pos: [x, y, c.z + vh / (2 * Math.tan(fov / 2))], look: [x, y, c.z], fov: 42 }
}
const ORDER: AppId[] = ['mivumi', 'intempo', 'chain']

export function Eruption({ room }: { room: Room }) {
  const chapter = useStory((s) => s.chapter), skip = useStory((s) => s.skip), moving = useStory((s) => s.moving), gl = useThree((s) => s.gl), tl = useRef<gsap.core.Timeline>(null), [on, setOn] = useState(false)
  const k = useMemo<Canvas>(() => { const b = new THREE.Box3().setFromObject(room.painting), s = b.getSize(new THREE.Vector3()); return { c: b.getCenter(new THREE.Vector3()).setZ(b.max.z), w: s.x, h: s.y } }, [room])
  const aspect = useThree((s) => Math.round((s.size.width / s.size.height) * 20) / 20), end = useMemo(() => finalShot(k, aspect), [k, aspect]), paint = useMemo(() => film(k), [k])
  // copia della tela che svanisce scoprendo il mondo dietro
  const cover = useMemo(() => { const m = new THREE.Mesh(room.painting.geometry, burnable(room.cover)); m.matrixAutoUpdate = false; m.matrix.copy(room.painting.matrixWorld); m.renderOrder = 40; return m }, [room])
  const fly = useRef(ORDER.map(() => ({ q: 0 })))
  useEffect(() => { const m = room.painting.material as THREE.Material; m.stencilWrite = true; m.stencilRef = 1; m.stencilFunc = THREE.AlwaysStencilFunc; m.stencilZPass = THREE.ReplaceStencilOp }, [room])
  // i browser fanno partire i video dopo un gesto: lo si prepara all'ingresso
  const started = useStory((s) => s.started)
  useEffect(() => { if (started) paint.video.play().then(() => { if (useStory.getState().chapter !== 'finale') paint.video.pause() }).catch(() => {}) }, [started, paint])
  const inside = (v: boolean) => { if (world.inside === v) return; world.inside = v; paint.group.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.stencilFunc = v ? THREE.AlwaysStencilFunc : THREE.EqualStencilFunc }) }
  useEffect(() => {
    tl.current?.kill()
    if (chapter !== 'finale') { inside(false); setOn(false); fx.e.value = 0; fx.burn.value = 0; paint.video.pause(); fly.current.forEach((f) => (f.q = 0)); rig.shake = 0; return }
    setOn(true); paint.video.currentTime = 0; paint.video.play().catch(() => {})
    const a = aim(PORTAL), b = aim(end), o = { t: 0, u: 0 }, from = { pos: rig.pos.clone(), yaw: rig.yaw, pitch: rig.pitch, fov: rig.fov, tall: rig.tall }, yaw = near(from.yaw, a.yaw)
    const p1 = new THREE.QuadraticBezierCurve3(from.pos, from.pos.clone().lerp(vec(PORTAL.pos), 0.5).add(new THREE.Vector3(0, 0.12, 0.35)), vec(PORTAL.pos)), p2 = new THREE.CatmullRomCurve3([vec(PORTAL.pos), new THREE.Vector3(k.c.x, k.c.y - 0.02, 0.2), vec(end.pos)], false, 'centripetal'), L = THREE.MathUtils.lerp
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const T = gsap.timeline({ onComplete: () => useStory.getState().arrived() })
    // 1. ci si mette davanti al quadro mentre la stanza si spegne: la tela resta ferma
    T.to(o, { t: 1, duration: 2, ease: 'power2.inOut', onUpdate: () => { p1.getPoint(o.t, rig.pos); rig.yaw = L(from.yaw, yaw, o.t); rig.pitch = L(from.pitch, a.pitch, o.t); rig.fov = L(from.fov, PORTAL.fov, o.t); rig.tall = L(from.tall, 0.62, o.t) } }, 0)
      // 2. solo quando si e' fermi davanti, la tela prende fuoco dal cratere
      .to(fx.burn, { value: 1, duration: 2.1, ease: 'power1.in' }, 2.15).to(fx.e, { value: 0.8, duration: 1.4 }, 2.3).to(rig, { shake: 0.3, duration: 1 }, 2.6)
      // 3. si attraversa la cornice
      .to(o, { u: 1, duration: 2.3, ease: 'power2.inOut', onUpdate: () => { p2.getPointAt(o.u, rig.pos); rig.yaw = L(a.yaw, b.yaw, o.u); rig.pitch = L(a.pitch, b.pitch, o.u); rig.fov = L(PORTAL.fov, end.fov, o.u) } }, 3.3)
      // 4. esplosione: le app partono dal cratere
      .to(fx.e, { value: 1.6, duration: 0.3, ease: 'power3.in' }, 4.8).to(rig, { shake: 1.1, duration: 0.25 }, 4.9)
    fly.current.forEach((f, i) => { T.to(f, { q: 1, duration: 1.9, ease: 'power2.out' }, 5 + i * 0.2) })
    T.to(rig, { shake: 0.06, duration: 1.5 }, 5.4).to(fx.e, { value: 0.9, duration: 1.6 }, 5.5)
    if (calm) T.progress(1); tl.current = T; if (location.search.includes('misura')) (window as any).__tl = T
    return () => { T.kill() }
  }, [chapter])
  useEffect(() => { if (skip && useStory.getState().chapter === 'finale') tl.current?.progress(1) }, [skip])
  useFrame((s, d) => {
    if (!on) return; fx.t.value += Math.min(d, 0.05); if (chapter === 'finale') light.uV.value = fx.burn.value * (0.85 + 0.3 * Math.sin(fx.t.value * 9) * Math.sin(fx.t.value * 5.3 + 1))
    if (chapter === 'finale') inside(rig.pos.z < k.c.z + 0.4)
  })
  return <group visible={on}><primitive object={paint.group} /><primitive object={cover} />{ORDER.map((id, i) => <Phone key={id} id={id} i={i} k={k} end={end} fly={fly.current[i]} live={on && !moving} />)}</group>
}

function Phone({ id, i, k, end, fly, live }: { id: AppId; i: number; k: Canvas; end: Shot; fly: { q: number }; live: boolean }) {
  const app = apps[id], ref = useRef<THREE.Group>(null), hover = useRef(0), [h, setH] = useState(false), open = useStory((s) => s.open), portrait = useThree((s) => s.size.width < s.size.height)
  const W = 0.36, H = W * app.ratio
  const [body, face, mat] = useMemo(() => {
    const s = new THREE.Shape(), w = W / 2, y = H / 2, r = 0.04; s.moveTo(-w + r, -y).lineTo(w - r, -y).quadraticCurveTo(w, -y, w, -y + r).lineTo(w, y - r).quadraticCurveTo(w, y, w - r, y).lineTo(-w + r, y).quadraticCurveTo(-w, y, -w, y - r).lineTo(-w, -y + r).quadraticCurveTo(-w, -y, -w + r, -y)
    const f = new THREE.ShapeGeometry(s, 6), p = f.attributes.position, u = f.attributes.uv; for (let n = 0; n < p.count; n++) u.setXY(n, p.getX(n) / W + 0.5, p.getY(n) / H + 0.5)
    const t = new THREE.TextureLoader().load(import.meta.env.BASE_URL + app.shot); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
    return [new RoundedBoxGeometry(W + 0.026, H + 0.026, 0.034, 4, 0.017), f, new THREE.MeshBasicMaterial({ map: t, toneMapped: false, transparent: true })]
  }, [])
  const start = useMemo(() => crater(k), [k]), tmp = useMemo(() => ({ e: new THREE.Vector3(), q: new THREE.Quaternion(), m: new THREE.Matrix4(), s: new THREE.Quaternion(), ax: new THREE.Vector3(0.6 - i * 0.6, 1, 0.3).normalize() }), [i])
  useFrame((s, d) => {
    const g = ref.current!, q = fly.q; g.visible = q > 0.002; if (!g.visible) return
    hover.current += ((h && live && !open ? 1 : 0) - hover.current) * (1 - Math.exp(-9 * d))
    const x = portrait ? (i - 1) * 0.42 : 0.1 + i * 0.545, dist = (portrait ? 2.2 : DIST) - hover.current * 0.14, t = s.clock.elapsedTime
    tmp.e.set(end.pos[0] + x, end.pos[1] + (portrait ? -0.12 : 0.06) + Math.sin(t * 0.9 + i * 1.9) * 0.01 * q, end.pos[2] - dist)
    g.position.lerpVectors(start, tmp.e, q); g.position.y += Math.sin(q * Math.PI) * 1.7; g.position.x += Math.sin(q * Math.PI) * (i - 1) * 1.3
    tmp.m.lookAt(rig.pos, g.position, g.up); g.quaternion.setFromRotationMatrix(tmp.m); g.quaternion.multiply(tmp.s.setFromAxisAngle(tmp.ax, (1 - q) ** 1.5 * 11)); g.rotateY((i - 1) * -0.03 + s.pointer.x * 0.07 * q); g.rotateX(-s.pointer.y * 0.04 * q); g.scale.setScalar(portrait ? 1 : 1)
  })
  return (
    <group ref={ref} visible={false}>
      <mesh geometry={body} renderOrder={30} onPointerOver={(e) => { e.stopPropagation(); setH(true); if (live) document.body.style.cursor = 'pointer' }} onPointerOut={() => { setH(false); document.body.style.cursor = '' }} onClick={(e) => { e.stopPropagation(); if (live) useStory.getState().show(id) }}><meshStandardMaterial color="#8d9099" metalness={0.95} roughness={0.32} envMapIntensity={3.2} transparent /></mesh>
      <mesh geometry={face} material={mat} position-z={0.0185} renderOrder={31} />
      {live && !open && <Html center position={[0, -H / 2 - 0.07, 0]} className="tag" zIndexRange={[2, 0]}><button onClick={() => useStory.getState().show(id)}>{app.name.split(':')[0]}</button></Html>}
    </group>
  )
}
