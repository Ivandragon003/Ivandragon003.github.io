import gsap from 'gsap'
import * as THREE from 'three'
import type { Mood } from '../../story/chapters'
/** Tre luci calcolate a parte (giorno, lampade, lava del quadro) sommate dal vivo: cambiare atmosfera non costa nulla. */
export const light = { uN: { value: new THREE.Vector3(1, 1, 1) }, uL: { value: 1 }, uV: { value: 0 }, uEnv: { value: 1 }, uAi: { value: 0 } }
export const sky = new THREE.Color(2.6, 2.3, 1.95)
const M: Record<Mood, { n: number[]; l: number; v: number; e: number; ai: number; s: number[] }> = {
  giorno: { n: [1, 1, 1], l: 1, v: 0, e: 1, ai: 0, s: [2.6, 2.3, 1.95] },
  notte: { n: [0.03, 0.055, 0.12], l: 1.25, v: 0, e: 0.3, ai: 1, s: [0.02, 0.035, 0.09] },
  lava: { n: [0.012, 0.018, 0.035], l: 0.35, v: 0, e: 0.22, ai: 0, s: [0.015, 0.025, 0.06] },
}
export function setMood(m: Mood, duration = 1.8) {
  const t = M[m], o = { duration, ease: 'power1.inOut', overwrite: true }
  gsap.to(light.uN.value, { x: t.n[0], y: t.n[1], z: t.n[2], ...o }); gsap.to(light.uL, { value: t.l, ...o }); gsap.to(light.uV, { value: t.v, ...o }); gsap.to(light.uEnv, { value: t.e, ...o }); gsap.to(light.uAi, { value: t.ai, ...o }); gsap.to(sky, { r: t.s[0], g: t.s[1], b: t.s[2], ...o })
}
