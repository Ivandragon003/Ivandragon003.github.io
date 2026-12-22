// contatti: "mailto" da solo non fa nulla se il computer non ha un programma di posta, quindi si offre una scelta
const box = document.getElementById('scrivi'), copia = box.querySelector('.copia'), M = 'ivandefelice05@gmail.com'
document.querySelectorAll('a[href^="mailto:"]').forEach((a) => { if (!box.contains(a)) a.addEventListener('click', (e) => { e.preventDefault(); copia.textContent = 'Copia l’indirizzo'; box.showModal() }) })
box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('.chiudi')) box.close() })
copia.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(M) } catch { const r = document.createRange(); r.selectNodeContents(box.querySelector('.indirizzo')); getSelection().removeAllRanges(); getSelection().addRange(r); document.execCommand('copy') }
  copia.textContent = 'Copiato'
})

// anteprima della parte bassa in stile notte: ?notte
if (new URLSearchParams(location.search).has('notte')) {
  document.documentElement.classList.add('notte')
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, c = document.createElement('canvas'), x = c.getContext('2d'); c.className = 'cielo'; c.setAttribute('aria-hidden', 'true'); document.body.prepend(c)
  let W, H, D, stars = [], sparks = []
  const spark = (y) => ({ x: Math.random() * W, y: y ?? H + 10, v: 9 + Math.random() * 20, r: 0.6 + Math.random() * 1.4, p: Math.random() * 9, l: 0.35 + Math.random() * 0.5 })
  const size = () => { D = Math.min(devicePixelRatio, 1.5); W = innerWidth; H = innerHeight; c.width = W * D; c.height = H * D; x.setTransform(D, 0, 0, D, 0, 0); stars = Array.from({ length: Math.round((W * H) / 6500) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() ** 3 * 1.3 + 0.35, p: Math.random() * 7, d: 0.02 + Math.random() * 0.08 })); sparks = Array.from({ length: Math.round(W / 45) }, () => spark(Math.random() * H)); draw(0, 0) }
  const draw = (t, dt) => {
    x.clearRect(0, 0, W, H); const s = scrollY
    for (const a of stars) { const y = (((a.y - s * a.d) % H) + H) % H; x.globalAlpha = 0.35 + 0.4 * Math.sin(t * 0.7 + a.p) ** 2; x.fillStyle = '#dfe8ff'; x.beginPath(); x.arc(a.x, y, a.r, 0, 7); x.fill() }
    for (const a of sparks) { a.y -= a.v * dt; a.x += Math.sin(t * 0.8 + a.p) * 9 * dt; if (a.y < -10) Object.assign(a, spark()); const f = Math.min(1, a.y / (H * 0.6)); x.globalAlpha = Math.max(0, a.l * f * (0.7 + 0.3 * Math.sin(t * 5 + a.p * 3))); x.fillStyle = '#ff9a4a'; x.beginPath(); x.arc(a.x, a.y, a.r, 0, 7); x.fill() }
    x.globalAlpha = 1
  }
  let last = 0; const top = document.getElementById('percorso')
  const loop = (n) => { requestAnimationFrame(loop); const dt = Math.min(0.05, (n - last) / 1000); if (n - last < 30) return; last = n; if (top.getBoundingClientRect().bottom < innerHeight) draw(n / 1000, dt * 1) }
  size(); addEventListener('resize', size); if (!calm) requestAnimationFrame(loop)
  if (!calm) { const o = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('su'); o.unobserve(e.target) } }), { rootMargin: '0px 0px -8% 0px' }); document.querySelectorAll('.app-text,.shots img,.list li,main section>h2,.contatti>div,.contatti li').forEach((el) => { el.classList.add('entra'); if (el.matches('.shots img')) el.style.transitionDelay = [...el.parentNode.children].indexOf(el) * 90 + 'ms'; o.observe(el) }) }
}
