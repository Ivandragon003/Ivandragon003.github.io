import * as THREE from 'three'
import { links, nodes } from './network'
export function drawNetwork() {
  const c = document.createElement('canvas'), W = (c.width = 1280), H = (c.height = 720), x = c.getContext('2d')!, P = (p: number[]) => [W * (0.5 + p[0] * 0.78), H * (0.5 - p[1] * 1.35)] as const
  const g = x.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 760); g.addColorStop(0, '#12233d'); g.addColorStop(1, '#060b16'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.lineWidth = 1.4
  links.forEach(([a, b], i) => { const w = Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1; x.strokeStyle = w > 0.8 ? `rgba(255,190,120,${0.7 * w})` : `rgba(120,180,255,${0.08 + w * 0.3})`; x.beginPath(); x.moveTo(...P(a)); x.lineTo(...P(b)); x.stroke() })
  nodes.flat().forEach((p) => { const [a, b] = P(p); x.fillStyle = 'rgba(140,195,255,.2)'; x.beginPath(); x.arc(a, b, 24, 0, 7); x.fill(); x.fillStyle = '#dcebff'; x.beginPath(); x.arc(a, b, 10, 0, 7); x.fill() })
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; return t
}
