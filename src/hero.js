import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, TextureLoader, SRGBColorSpace,
  PMREMGenerator, DirectionalLight, Raycaster, Vector2, ACESFilmicToneMapping
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { makePhone, shadowTexture } from './phone.js';

const hero = document.querySelector('.hero');
const stage = document.querySelector('.stage');
const buttons = [...document.querySelectorAll('.picker button')];
const still = matchMedia('(prefers-reduced-motion: reduce)');
let active = 0;
let onPick = () => {};

function pick(i) {
  active = i;
  hero.dataset.app = buttons[i].dataset.app;
  buttons.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
  onPick();
}
buttons.forEach((b, i) => b.addEventListener('click', () => pick(i)));

// posizione del telefono davanti, di quello a destra e di quello a sinistra
const SLOTS = [
  { x: 0, y: 0, z: .75, rx: .02, ry: -.34, rz: .03 },
  { x: 1.12, y: .1, z: -.75, rx: .02, ry: -.62, rz: .03 },
  { x: -1.12, y: -.06, z: -.75, rx: .02, ry: .42, rz: -.03 }
];

async function start() {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const loader = new TextureLoader();
  const textures = await Promise.all(buttons.map(b => loader.loadAsync(b.dataset.screen)));
  textures.forEach(t => { t.colorSpace = SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); });

  const scene = new Scene(), camera = new PerspectiveCamera(26, 1, .1, 50), world = new Group();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  const key = new DirectionalLight(0xffffff, 2.2); key.position.set(3, 4, 5);
  scene.add(world, key);

  const shadow = shadowTexture();
  const phones = textures.map((t, i) => {
    const m = makePhone(t, i === 2 ? 1.86 : 2, shadow);
    m.userData.index = i;
    m.position.set(0, -.5, -1); m.rotation.set(.1, -1.3, 0);
    world.add(m); return m;
  });

  const mouse = { x: 0, y: 0 };
  let frame = 0, last = 0, visible = true;
  const slot = i => SLOTS[(i - active + phones.length) % phones.length];

  function draw(now) {
    frame = 0;
    const dt = Math.min((now - last) / 1000 || .016, .5); last = now;
    const k = still.matches ? 1 : 1 - Math.exp(-5.5 * dt);
    let moving = 0;
    const ease = (o, p, to) => { const d = to - o[p]; o[p] += d * k; moving = Math.max(moving, Math.abs(d) * (1 - k)); };
    phones.forEach((m, i) => {
      const s = slot(i);
      ease(m.position, 'x', s.x); ease(m.position, 'y', s.y); ease(m.position, 'z', s.z);
      ease(m.rotation, 'x', s.rx); ease(m.rotation, 'y', s.ry); ease(m.rotation, 'z', s.rz);
    });
    ease(world.rotation, 'y', mouse.x * .22); ease(world.rotation, 'x', mouse.y * .12);
    renderer.render(scene, camera);
    if (moving > .0006) request();   // fermo la scena quando tutto è a posto
  }
  function request() { if (!frame && visible) frame = requestAnimationFrame(draw); }
  function wake() { if (!frame) last = performance.now(); request(); }

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const t = Math.tan(camera.fov * Math.PI / 360);
    camera.position.z = .75 + Math.max(2.5 / (2 * t), 3.05 / (2 * t * camera.aspect));
    camera.updateProjectionMatrix(); wake();
  }

  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(stage);
  onPick = wake;

  hero.addEventListener('pointermove', e => {
    if (still.matches || e.pointerType === 'touch') return;
    mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; wake();
  });
  const ray = new Raycaster(), v = new Vector2();
  const hit = e => {
    const r = stage.getBoundingClientRect();
    v.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    ray.setFromCamera(v, camera);
    const h = ray.intersectObjects(phones).find(x => x.object.renderOrder !== -1);
    return h ? h.object.parent.userData.index : -1;
  };
  stage.addEventListener('click', e => { const i = hit(e); if (i >= 0) pick(i); });
  stage.addEventListener('pointermove', e => { const i = hit(e); stage.style.cursor = i >= 0 && i !== active ? 'pointer' : ''; });

  stage.append(renderer.domElement);
  resize();
  hero.classList.add('is-3d');
}

// senza WebGL restano visibili le schermate normali
start().catch(e => { hero.classList.add('no-3d'); console.warn('Scena 3D non disponibile:', e.message); });
