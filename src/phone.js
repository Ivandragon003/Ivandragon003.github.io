import {
  Group, Mesh, Shape, ShapeGeometry, ExtrudeGeometry, MeshStandardMaterial, MeshBasicMaterial,
  PlaneGeometry, CanvasTexture
} from 'three';

export function roundedRect(w, h, r) {
  const s = new Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}

export function shadowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), d = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  d.addColorStop(0, 'rgba(0,0,0,.42)'); d.addColorStop(.5, 'rgba(0,0,0,.16)'); d.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = d; g.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}

export function makePhone(texture, height, shadow, finish) {
  const w = height * texture.image.width / texture.image.height, b = .045, r = w * .1, depth = .07;
  const g = new Group();
  const metal = finish || new MeshStandardMaterial({ color: 0x23262d, metalness: .9, roughness: .3 });
  const body = new Mesh(new ExtrudeGeometry(roundedRect(w + b, height + b, r + b / 2), {
    depth, bevelEnabled: true, bevelThickness: .025, bevelSize: .025, bevelSegments: 6, curveSegments: 20
  }), metal);
  body.position.z = -depth;
  const geo = new ShapeGeometry(roundedRect(w, height, r), 20);
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / height + .5);
  const screen = new Mesh(geo, new MeshBasicMaterial({ map: texture, toneMapped: false }));
  screen.position.z = .027;
  g.add(body, screen);
  for (const [y, h] of [[height * .2, .2], [height * .06, .12]]) {
    const key = new Mesh(new ExtrudeGeometry(roundedRect(.03, h, .012), { depth: .03, bevelEnabled: false }), metal);
    key.position.set(w / 2 + b / 2 + .025, y, -.05); g.add(key);
  }
  const sh = new Mesh(new PlaneGeometry(w * 1.4, height * 1.25), new MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }));
  sh.position.set(.02, -.16, -.3); sh.renderOrder = -1; g.add(sh);
  return g;
}
