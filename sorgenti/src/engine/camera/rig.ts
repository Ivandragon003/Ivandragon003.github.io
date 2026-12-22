import * as THREE from 'three'
import type { Shot } from '../../story/chapters'
export const vec = (a: readonly number[]) => new THREE.Vector3(a[0], a[1], a[2])
export const aim = (s: Shot) => { const d = vec(s.look).sub(vec(s.pos)).normalize(); return { yaw: Math.atan2(d.x, -d.z), pitch: Math.asin(d.y) } }
/** stato unico della telecamera: lo muovono i capitoli e il finale */
export const rig = { pos: new THREE.Vector3(), yaw: 0, pitch: 0, fov: 50, tall: 0.62, shake: 0, sway: 1 }
export const set = (s: Shot) => { rig.pos.copy(vec(s.pos)); Object.assign(rig, aim(s)); rig.fov = s.fov; rig.tall = s.tall ?? 0.62 }
export const near = (from: number, to: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from))
