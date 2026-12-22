import * as THREE from 'three'
/** Sul monitor una rete neurale guarda il quadro e lo riconosce, in tre passi leggibili. Ciclo di 9 secondi. */
const W = 1280, H = 720, LOOP = 9, F = 'Bricolage, system-ui, sans-serif'
const LAYERS = [5, 7, 7, 3], X = [520, 650, 780, 910], LABELS = ['Vulcano', 'Mare', 'Luna'], SCORE = [1, 0.42, 0.3]
const node = (l: number, i: number) => [X[l], 372 + (i - (LAYERS[l] - 1) / 2) * (l === 3 ? 118 : 56)] as const
const seed = (a: number, b: number, c: number) => { const x = Math.sin(a * 91.7 + b * 47.3 + c * 13.1) * 43758.5; return x - Math.floor(x) }
const ease = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x) }
const STEPS = ['1. Guarda l’immagine', '2. Cerca forme e colori', '3. Decide cosa vede']

export function createRecognizer(picture: CanvasImageSource, pw: number, ph: number) {
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const x = c.getContext('2d')!, t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter
  const px = 60, py = 252, w = 330, h = (330 * ph) / pw
  function draw(time: number) {
    const s = time % LOOP, step = s < 2.4 ? 0 : s < 5 ? 1 : 2, look = ease(s / 2.2), win = ease((s - 5.2) / 1.1), out = 1 - ease((s - 8.5) / 0.5)
    x.fillStyle = '#0b1424'; x.fillRect(0, 0, W, H)
    x.textBaseline = 'alphabetic'; x.fillStyle = '#ffffff'; x.font = `650 58px ${F}`; x.fillText(STEPS[step], 60, 112)
    STEPS.forEach((_, i) => { x.fillStyle = i <= step ? '#ffb765' : '#2c3d5c'; x.fillRect(60 + i * 122, 142, 108, 8) })
    // 1. il quadro, letto riga per riga
    x.drawImage(picture, px, py, w, h); x.fillStyle = 'rgba(8,14,26,.72)'; const y = py + h * look; if (look < 1) { x.fillRect(px, y, w, py + h - y); x.fillStyle = '#ffb765'; x.fillRect(px - 8, y - 3, w + 16, 6) }
    x.strokeStyle = '#ffffff55'; x.lineWidth = 2; x.strokeRect(px, py, w, h)
    // riquadro sul vulcano quando lo riconosce
    if (win > 0) { x.globalAlpha = win * out; x.strokeStyle = '#ffb765'; x.lineWidth = 6; x.strokeRect(px + w * 0.12, py + h * 0.16, w * 0.52, h * 0.66); x.globalAlpha = 1 }
    // 2. la rete: gli impulsi avanzano uno strato alla volta
    const front = (s - 1.8) / 0.95
    for (let l = 0; l < 3; l++) for (let i = 0; i < LAYERS[l]; i++) for (let j = 0; j < LAYERS[l + 1]; j++) {
      const [ax, ay] = node(l, i), [bx, by] = node(l + 1, j), k = seed(l, i, j), good = l < 2 ? k > 0.62 : j === 0, lit = good ? ease(front - l) * out : 0
      x.strokeStyle = lit > 0.02 ? `rgba(255,183,101,${0.1 + 0.62 * lit})` : 'rgba(120,160,220,.17)'; x.lineWidth = lit > 0.02 ? 2.6 : 1.3; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke()
      const q = front - l; if (good && q > 0 && q < 1) { x.fillStyle = '#fff'; x.beginPath(); x.arc(ax + (bx - ax) * q, ay + (by - ay) * q, 5, 0, 7); x.fill() }
    }
    for (let i = 0; i < LAYERS[0]; i++) { const [, b] = node(0, i); x.strokeStyle = `rgba(255,183,101,${0.15 + 0.5 * look * out})`; x.lineWidth = 2; x.beginPath(); x.moveTo(px + w + 14, py + h * ((i + 0.5) / LAYERS[0])); x.lineTo(X[0], b); x.stroke() }
    LAYERS.forEach((n, l) => { for (let i = 0; i < n; i++) { const [a, b] = node(l, i), on = (l === 3 ? (i === 0 ? 1 : 0.25) : 0.45 + 0.55 * seed(l, i, 9)) * ease(front - l + 1) * out; x.fillStyle = '#1b2b47'; x.beginPath(); x.arc(a, b, l === 3 ? 21 : 16, 0, 7); x.fill(); x.fillStyle = `rgba(255,196,125,${on})`; x.fill(); x.strokeStyle = '#8fb2e6'; x.lineWidth = 2; x.stroke() } })
    // 3. le risposte possibili, con la piu' convinta in evidenza
    LABELS.forEach((n, i) => { const [a, b] = node(3, i), v = SCORE[i] * win * out, best = i === 0 && win > 0.5 && out > 0.5; x.fillStyle = best ? '#ffb765' : '#c9d6ec'; x.font = `${best ? 700 : 500} ${best ? 46 : 38}px ${F}`; x.fillText(n, a + 44, b + 4); x.fillStyle = '#22324f'; x.fillRect(a + 44, b + 20, 250, 12); x.fillStyle = best ? '#ffb765' : '#7f9cc9'; x.fillRect(a + 44, b + 20, 250 * v, 12) })
    if (win > 0.4) { x.globalAlpha = ease((s - 5.9) / 0.5) * out; x.fillStyle = '#fff'; x.font = `650 50px ${F}`; x.fillText('È il Vesuvio.', 60, 650); x.globalAlpha = 1 }
    t.needsUpdate = true
  }
  draw(0); return { texture: t, draw }
}
