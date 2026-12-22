// Il viaggio nel quadro: fotogrammi già renderizzati, fatti scorrere con la pagina
const N = 281, TAPPE = [0, 42 / 140, 76 / 140, 108 / 140, 1], FERMI = [0, 84, 152, 216, 280];
const NOMI = ['Entra nel quadro', 'Vai alla laurea', 'Vai alla magistrale', 'Vai alle app', 'Scopri i progetti'];
const root = document.querySelector('.viaggio'), stage = root.querySelector('.viaggio-scena');
const steps = [...root.querySelectorAll('[data-da]')].map(el => ({ el, a: +el.dataset.da, b: +el.dataset.a }));
const dots = [...root.querySelectorAll('.tappe button')], prev = root.querySelector('.indietro'), next = root.querySelector('.avanti'), label = next.querySelector('span');
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), step = (x, a, b) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;

// --- comandi: pulsanti, tappe, tastiera ---
let tween = 0, target = -1, here = 0;
const range = () => root.offsetHeight - innerHeight, where = () => clamp((scrollY - root.offsetTop) / range(), 0, 1);
const stopTween = () => { cancelAnimationFrame(tween); tween = 0; target = -1; };
function go(i) {
  stopTween(); if (i < 0) return;
  if (i >= TAPPE.length) { document.querySelector('#lavori').scrollIntoView({ behavior: 'smooth' }); return; }
  const from = scrollY, to = root.offsetTop + TAPPE[i] * range(), ms = 900 + Math.abs(TAPPE[i] - where()) * 8500, t0 = performance.now(); target = i; mark();
  const run = n => { const k = clamp((n - t0) / ms, 0, 1), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; scrollTo(0, from + (to - from) * e); if (k < 1) tween = requestAnimationFrame(run); else { stopTween(); mark(); } };
  tween = requestAnimationFrame(run);
}
function mark() {
  const p = where(); here = target >= 0 ? target : TAPPE.reduce((b, t, i) => Math.abs(t - p) < Math.abs(TAPPE[b] - p) ? i : b, 0);
  dots.forEach((d, i) => { if (i === here) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); });
  prev.disabled = here === 0; if (label.textContent !== NOMI[here]) label.textContent = NOMI[here];
}
dots.forEach((d, i) => d.addEventListener('click', () => go(i))); prev.addEventListener('click', () => go(here - 1)); next.addEventListener('click', () => go(here + 1));
for (const e of ['wheel', 'touchstart']) addEventListener(e, () => { if (tween) stopTween(); }, { passive: true });
addEventListener('keydown', e => {
  if (!root.classList.contains('viva') || e.ctrlKey || e.altKey || e.metaKey || scrollY > root.offsetTop + range() + 40) return;
  const d = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key]; if (!d) return; e.preventDefault(); if (!e.repeat) go(here + d);
});

async function start() {
  const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d', { alpha: false }), blobs = new Map(), shots = new Map(), pending = new Set(), still = new Map();
  const name = i => `assets/viaggio/${String(i).padStart(3, '0')}.webp`;
  const load = async url => { const r = await fetch(url); if (!r.ok) throw new Error(`${url} ${r.status}`); return r.blob(); };
  let p = 0, goal = 0, frame = 0, last = 0, visible = false, dirty = true; const mouse = [0, 0], look = [0, 0];

  // tiene decodificati solo i fotogrammi vicini, per non riempire la memoria
  function prepare(c) {
    for (const k of shots.keys()) if (Math.abs(k - c) > 26) { shots.get(k).close(); shots.delete(k); }
    for (let d = 0; d <= 18; d++) for (const i of d ? [c + d, c - d] : [c]) if (blobs.has(i) && !shots.has(i) && !pending.has(i) && pending.size < 8) { pending.add(i); createImageBitmap(blobs.get(i)).then(b => { shots.set(i, b); pending.delete(i); dirty = true; wake(); }, () => pending.delete(i)); }
  }
  const nearest = f => { let best = null, d = 1e9; for (const k of shots.keys()) if (Math.abs(k - f) < d) { d = Math.abs(k - f); best = k; } return best; };

  function paint(img, alpha, q) {
    const W = canvas.width, H = canvas.height, r = img.width / img.height, tall = W / H < .95; ctx.globalAlpha = alpha;
    const near = Math.max(...TAPPE.slice(1).map(t => 1 - step(Math.abs(q - t), .03, .11))), sx = look[0] * .008, sy = look[1] * .006;
    if (!tall) { const s = Math.max(W / img.width, H / img.height) * 1.022, w = img.width * s, h = img.height * s; ctx.drawImage(img, (W - w) / 2 - sx * W, (H - h) / 2 - sy * H, w, h); return; }
    // in verticale inquadro il soggetto e prolungo cielo e acqua
    const part = mix(.76, .52, step(q, .03, .15)), fx = mix(.5, .685, near), w = W / part, h = w / r, x = clamp(W / 2 - fx * w, W - w, 0), y = H * .4 - h / 2;
    ctx.drawImage(img, 0, 0, img.width, 2, x, 0, w, y + 1); ctx.drawImage(img, 0, img.height - 2, img.width, 2, x, y + h - 1, w, H - y - h + 1); ctx.drawImage(img, x, y, w, h);
  }
  function draw(now) {
    frame = 0; const dt = Math.min((now - last) / 1000 || .016, .5); last = now;
    const d = goal - p; p = Math.abs(d) < .0002 ? goal : p + d * (1 - Math.exp(-(tween ? 16 : 8) * dt)); for (const k of [0, 1]) look[k] += (mouse[k] - look[k]) * (1 - Math.exp(-4 * dt));
    const f = p * (N - 1), a = Math.floor(f), t = f - a, A = shots.get(a), B = shots.get(a + 1); prepare(Math.round(f));
    const base = A || shots.get(nearest(f)); const fermo = p === goal, k2 = fermo ? (t < .5 ? 0 : 1) : step(t, .25, .75);   // da fermi un solo fotogramma, senza doppie immagini
    if (base) { if (!(A && B && k2 === 1)) paint(base, 1, p); if (A && B && k2 > 0) paint(B, k2, p); }
    const s = FERMI.find(k => Math.abs(k - f) < 1.2); if (s !== undefined && still.has(s)) paint(still.get(s), base ? 1 - step(Math.abs(s - f), .1, 1.2) : 1, p); ctx.globalAlpha = 1;
    root.classList.toggle('luce', p > .125 && p < .85); root.classList.toggle('notte', p >= .85);
    steps.forEach(({ el, a, b }) => { const on = step(p, a, a + .03), off = b >= 1 ? 0 : step(p, b - .03, b), k = on * (1 - off); el.style.opacity = k.toFixed(3); el.style.transform = `translateY(${((1 - on) * 24 - off * 24).toFixed(1)}px)`; el.inert = k < .5; el.style.visibility = k < .01 ? 'hidden' : 'visible'; });
    dirty = false; if (visible && (p !== goal || Math.abs(mouse[0] - look[0]) + Math.abs(mouse[1] - look[1]) > .004)) wake();
  }
  function wake() { if (!frame && visible) { if (performance.now() - last > 200) last = performance.now() - 16; frame = requestAnimationFrame(draw); } }
  const read = () => { goal = where(); mark(); wake(); };
  function resize() { const k = Math.min(devicePixelRatio, 1.5), w = Math.round(stage.clientWidth * k), h = Math.round(stage.clientHeight * k); if (!w || !h) return; canvas.width = w; canvas.height = h; ctx.imageSmoothingQuality = 'high'; read(); }

  const getStill = async i => { still.set(i, await createImageBitmap(await load(`assets/viaggio/fermo-${String(i).padStart(3, '0')}.webp`))); wake(); };
  await getStill(0); stage.append(canvas); root.classList.add('pronto');
  new ResizeObserver(resize).observe(stage); addEventListener('scroll', read, { passive: true });
  root.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { mouse[0] = e.clientX / innerWidth * 2 - 1; mouse[1] = e.clientY / innerHeight * 2 - 1; wake(); } });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(root); resize();

  // prima un fotogramma ogni otto, poi quelli in mezzo: il viaggio è percorribile quasi subito
  const order = []; for (const s of [8, 4, 2, 1]) for (let i = 0; i < N; i += s) if (!order.includes(i)) order.push(i);
  const queue = [...order], work = async () => { while (queue.length) { const i = queue.shift(); try { blobs.set(i, await load(name(i))); prepare(Math.round(p * (N - 1))); } catch { /* si usa il fotogramma vicino */ } } };
  FERMI.slice(1).reduce((q, i) => q.then(() => getStill(i)), Promise.resolve()).catch(() => {}); await Promise.all(Array.from({ length: 6 }, work));
}

// con "riduci movimento" il percorso resta un elenco normale
const flat = e => { root.classList.remove('viva'); root.classList.add('piatto'); if (e) console.warn('Viaggio non disponibile:', e.message); };
if (matchMedia('(prefers-reduced-motion: reduce)').matches) flat(); else { root.classList.add('viva'); start().catch(flat); }
