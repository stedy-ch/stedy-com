// 3D-Streuer: ein fester WebGL-Canvas, der Streuer folgt den .slot-Flächen im Layout.
// 1 Einheit = 1 CSS-Pixel auf der Ebene z = 0. Streuer-Modell: Höhe 635 Einheiten, Ursprung in der Mitte.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => t * t * (3 - 2 * t);
const rnd = ((s) => () => ((s = (s * 16807) % 2147483647) / 2147483647))(4711);

/* ---------- Geometrie ---------- */
const sq = (th, n) => { const c = Math.cos(th), s = Math.sin(th); return [Math.sign(s) * Math.abs(s) ** (2 / n), Math.sign(c) * Math.abs(c) ** (2 / n)]; };
// Punkte mit gleicher Bogenlänge auf der Superellipse (Start: Mitte der Vorderseite)
function arcCurve(n) {
  const Q = 600, pts = [], L = [0];
  for (let q = 0; q < 4; q++) for (let i = 0; i < Q; i++) { const t = i / Q, w = t < .5 ? .5 * (2 * t) ** 3.5 : 1 - .5 * (2 - 2 * t) ** 3.5; pts.push(sq(((q + w) * Math.PI) / 2, n)); }
  pts.push(pts[0]); for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = L.at(-1);
  return { len, at: (u) => { const t = u === 1 ? len : (((u % 1) + 1) % 1) * len; let lo = 0, hi = L.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; L[m] <= t ? (lo = m) : (hi = m); } const k = (t - L[lo]) / (L[hi] - L[lo] || 1); return [lerp(pts[lo][0], pts[hi][0], k), lerp(pts[lo][1], pts[hi][1], k)]; } };
}
const CURVES = {}, curve = (n = 5) => (CURVES[n] ||= arcCurve(n)), ARC = curve(5);
function loft(rings, u0 = 0, u1 = 1, seg = 128, caps = true) {
  const pos = [], uv = [], idx = [], v0 = rings[0].y, v1 = rings.at(-1).y;
  for (const r of rings) for (let i = 0; i <= seg; i++) {
    const t = i / seg, [x, z] = curve(r.n).at(lerp(u0, u1, t));
    pos.push(x * r.w, r.y, z * r.w); uv.push(t, (r.y - v0) / (v1 - v0));
  }
  const S = seg + 1;
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * S + i; idx.push(a, a + 1, a + S, a + 1, a + S + 1, a + S); }
  if (caps) for (const [j, flip] of [[0, 1], [rings.length - 1, 0]]) {
    const c = pos.length / 3; pos.push(0, rings[j].y, 0); uv.push(.5, .5);
    for (let i = 0; i < seg; i++) flip ? idx.push(c, j * S + i + 1, j * S + i) : idx.push(c, j * S + i, j * S + i + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  if (u1 - u0 === 1) { const n = g.attributes.normal; for (let j = 0; j < rings.length; j++) { const a = j * S, b = a + seg, v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } }
  return g;
}
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const loadImg = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

/* ---------- Rückseiten-Etikett pro Land ---------- */
export function drawBack(x, W, H, m, img) {
  const F = getComputedStyle(document.documentElement).getPropertyValue('--f-' + m.lang).trim() || 'Bricolage';
  const ih = (W * img.swiss.height) / img.swiss.width, foot = H * .875; x.fillStyle = '#015bac'; x.fillRect(0, 0, W, H); x.drawImage(img.swiss, 0, foot - ih + H * .045, W, ih);
  // Schweizer Kreuz
  const s = W * .17, cx = W / 2 - s / 2, cy = H * .03; x.fillStyle = '#da291c'; x.beginPath(); x.roundRect(cx, cy, s, s, s * .1); x.fill();
  x.fillStyle = '#fff'; const a = s * .2, l = s * .64; x.fillRect(cx + (s - a) / 2, cy + (s - l) / 2, a, l); x.fillRect(cx + (s - l) / 2, cy + (s - a) / 2, l, a);
  // Name des Landes
  x.direction = m.lang === 'ar' ? 'rtl' : 'ltr'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  const words = m.label.split('|'), lh = m.lang === 'th' ? 1.35 : m.lang === 'ar' ? 1.25 : 1.02; let fs = 164;
  const font = (n) => `800 ${n}px ${F}, Bricolage, sans-serif`;
  for (; fs > 60; fs -= 4) { x.font = font(fs); if (words.every((t) => x.measureText(t).width < W * .92) && fs * lh * words.length < H * .25) break; }
  const top = H * .285 - ((words.length - 1) * fs * lh) / 2;
  words.forEach((t, i) => { const y = top + i * fs * lh; x.shadowColor = 'rgba(8,30,70,.45)'; x.shadowBlur = 18; x.shadowOffsetY = 6; x.lineWidth = fs * .15; x.strokeStyle = '#b10057'; x.strokeText(t, W / 2, y); x.shadowColor = 'transparent'; x.fillStyle = '#fff'; x.fillText(t, W / 2, y); });
  // Fuss
  x.fillStyle = '#b10057'; x.fillRect(0, foot, W, H - foot); x.fillStyle = '#ffd100'; x.fillRect(0, foot - H * .008, W, H * .01);
  const fit = (t, y, n, wght, col) => { do { x.font = `${wght} ${n}px ${F}, Bricolage, sans-serif`; n -= 2; } while (x.measureText(t).width > W * .92 && n > 20); x.fillStyle = col; x.fillText(t, W / 2, y); };
  fit(m.desc, H * .918, 54, 700, '#fff'); x.direction = 'ltr'; fit('HärdöpfelGwürz®  ·  Weinfelden, Switzerland', H * .968, 32, 600, '#ffd9ea');
}

/* ---------- Zutaten und Speisen als kleine 3D-Modelle (Radius rund 50) ---------- */
const mat = (color, roughness = .55, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness, envMapIntensity: .7, ...o });
const lathe = (pts, m, s = 40) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), s), m);
const warp = (geo, f) => { const p = geo.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals(); return geo; };
const group = (...c) => { const g = new THREE.Group(); g.add(...c); return g; };
const speckle = (base, dots, n = 500) => canvasTex(256, 256, (x) => { x.fillStyle = base; x.fillRect(0, 0, 256, 256); for (let i = 0; i < n; i++) { x.fillStyle = dots[(rnd() * dots.length) | 0]; x.globalAlpha = .35 + rnd() * .5; x.beginPath(); x.ellipse(rnd() * 256, rnd() * 256, 1 + rnd() * 3, 1 + rnd() * 2, rnd() * 3, 0, 7); x.fill(); } });
const HERBS = ['#4c5a14', '#6b7a1f', '#c2571a', '#b98308'];
function stick(l, w, m) { const g = new THREE.BoxGeometry(w, l, w, 6, 14, 6); const b = (rnd() - .5) * 14; warp(g, (v) => { const q = Math.abs(v.x), z = Math.abs(v.z), f = Math.max(q, z) / ((q ** 5 + z ** 5) ** .2 || 1); v.x *= f; v.z *= f; const k = (v.y / l) * 2; v.x = v.x * (1 - .08 * k * k) + b * k * k; v.z += Math.sin(v.y * .11) * 1.2; }); return new THREE.Mesh(g, m); }
function leaf(m, L = 60, W = 30) { return new THREE.Mesh(warp(new THREE.PlaneGeometry(W * 2, L, 14, 18), (v) => { const t = v.y / L + .5, w = Math.sin(Math.PI * t ** .8) ** .8; v.x *= w; const u = Math.abs(v.x) / W; v.z = -u * u * 16 + Math.sin(t * 3) * 9 + Math.sin(t * 34 + u * 3) * 1.3 * u + (u < .08 ? -2 : 0); }), m); }
const MAKE = {
  salt() { const m = mat('#ffffff', .12, { transmission: 0, clearcoat: 1, envMapIntensity: 1.3, flatShading: true, color: '#eef6ff' }), g = new THREE.Group(); for (let i = 0; i < 13; i++) { const s = 13 + rnd() * 20, b = new THREE.Mesh(new THREE.BoxGeometry(s, s * (.7 + rnd() * .5), s), m), a = rnd() * 6.3, r = Math.sqrt(rnd()) * 38; b.position.set(Math.cos(a) * r, Math.sin(a) * r * .8, (rnd() - .5) * 40); b.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); g.add(b); } return g; },
  paprika() { const body = new THREE.Mesh(warp(new THREE.SphereGeometry(44, 64, 48), (v) => { const a = Math.atan2(v.z, v.x), t = v.y / 44, lobe = 1 + .12 * Math.cos(a * 4) * (1 - .3 * t); v.x *= lobe; v.z *= lobe; const r = Math.hypot(v.x, v.z) / 44; v.y = v.y * 1.05 - (t > 0 ? 16 * Math.exp(-r * r * 7) : -9 * Math.exp(-r * r * 7)); }), mat('#d3170f', .18, { clearcoat: 1, clearcoatRoughness: .1 }));
    const st = lathe([[0, 0], [13, 1], [9, 5], [5, 12], [5, 26], [7, 31], [0, 32]], mat('#4d8a22', .5)); st.position.y = 27; st.rotation.z = .2; return group(body, st); },
  onion() { const t = canvasTex(512, 256, (x) => { const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#c98a35'); g.addColorStop(.5, '#d9983f'); g.addColorStop(1, '#a9682a'); x.fillStyle = g; x.fillRect(0, 0, 512, 256); for (let i = 0; i < 46; i++) { x.strokeStyle = i % 2 ? 'rgba(120,62,16,.4)' : 'rgba(255,214,140,.4)'; x.lineWidth = 1 + rnd() * 2; const a = rnd() * 512; x.beginPath(); x.moveTo(a, 0); x.lineTo(a + 6, 256); x.stroke(); } });
    const b = lathe([[0, -40], [6, -39], [24, -33], [41, -17], [46, 2], [38, 22], [20, 34], [9, 42], [5, 54], [7, 62], [0, 62]], mat('#fff', .32, { map: t, clearcoat: .6 }), 60); return group(b); },
  garlic() { const g = warp(new THREE.SphereGeometry(42, 72, 40), (v) => { const a = Math.atan2(v.z, v.x), t = v.y / 42, k = 1 + .1 * Math.abs(Math.cos(a * 4)) - .06; v.x *= k; v.z *= k; if (t > .35) { const q = (t - .35) / .65; v.x *= 1 - q * .35; v.z *= 1 - q * .35; v.y += q * q * 26; } if (t < -.6) v.y += 5; }); const b = new THREE.Mesh(g, mat('#f6efe4', .45, { sheen: 1, sheenColor: new THREE.Color('#d9b7d0') })); const s = lathe([[8, 0], [5, 12], [5, 26], [0, 27]], mat('#e9dcc4', .6)); s.position.y = 56; return group(b, s); },
  basil() { const m = mat('#2f8a28', .42, { side: THREE.DoubleSide, clearcoat: .3 }), g = new THREE.Group(); for (let i = 0; i < 6; i++) { const l = leaf(m, i < 4 ? 62 : 40, i < 4 ? 22 : 14), h = group(l); l.position.y = 32; l.rotation.x = .25; h.rotation.set(i < 4 ? .9 : .4, (i * Math.PI) / 2 + (i > 3 ? .8 : 0), 0, 'YXZ'); g.add(h); } g.rotation.x = .9; return group(g); },
  rosemary() { const g = new THREE.Group(), m = mat('#3c6b3a', .6), n = new THREE.InstancedMesh(new THREE.CapsuleGeometry(1.7, 21, 3, 6), m, 96), o = new THREE.Object3D(); for (let i = 0; i < 96; i++) { const y = -52 + i * 1.15, a = i * 2.4; o.position.set(Math.cos(a) * 9, y + 7, Math.sin(a) * 9); o.rotation.set(Math.sin(a) * .9, 0, -Math.cos(a) * .9); o.scale.setScalar(1 - i / 220); o.updateMatrix(); n.setMatrixAt(i, o.matrix); } g.add(new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.6, 118, 8), mat('#6b4a2a', .8)), n); g.rotation.z = -.45; return group(g); },
  fries() { const m = mat('#fff', .5, { map: speckle('#e79a1a', ['#f6c04a', '#c26f0c', '#c26f0c', ...HERBS], 420) }), g = new THREE.Group(); for (let i = 0; i < 17; i++) { const s = stick(78 + rnd() * 30, 13, m); s.position.set((rnd() - .5) * 74, (rnd() - .5) * 16, (rnd() - .5) * 48); s.rotation.set((rnd() - .5) * .8, rnd() * 3, (rnd() - .5) * 1.1); g.add(s); } return g; },
  potato() { const m = mat('#fff', .55, { map: speckle('#e2a02c', ['#f4c65c', '#a85f10', ...HERBS], 520) }), sk = mat('#a86a2b', .7), g = new THREE.Group(); [[-24, -14, 0, .3], [24, -10, 8, -.4], [2, 24, -6, 1.2]].forEach(([x, y, z, r]) => { const top = new THREE.Mesh(warp(new THREE.SphereGeometry(34, 36, 24), (v) => { v.x *= 1.1; if (v.z > 0) v.z *= .22; else v.z *= .75; }), [m][0]); const s = new THREE.Mesh(warp(new THREE.SphereGeometry(35, 36, 24), (v) => { v.x *= 1.1; v.z = v.z > -1 ? -1 : v.z * .78; }), sk), h = group(top, s); h.position.set(x, y, z); h.rotation.set(-.4, r * .7, r); g.add(h); }); return g; },
  cassava() { const m = mat('#fff', .6, { map: speckle('#e8bd58', ['#fff1c4', '#c98a2a', '#c98a2a', ...HERBS], 420) }), g = new THREE.Group(); for (let i = 0; i < 8; i++) { const s = stick(74 + rnd() * 26, 23, m); s.position.set((rnd() - .5) * 66, (rnd() - .5) * 26, (rnd() - .5) * 40); s.rotation.set((rnd() - .5) * .7, rnd() * 3, 1.2 + (rnd() - .5) * 1.1); g.add(s); } return g; },
  veg() { const c = mat('#f0761a', .45, { clearcoat: .3 }), gr = mat('#3f8f2c', .75), st = mat('#9ccb6a', .6), g = new THREE.Group(); const car = lathe([[0, -58], [4, -54], [10, -20], [15, 20], [17, 40], [12, 47], [0, 48]], c, 28); car.position.set(26, -4, 14); car.rotation.z = -.55; const top = lathe([[5, 0], [3, 22], [0, 24]], gr, 8); top.position.set(50, 36, 14); top.rotation.z = -.55; const br = new THREE.Group(); br.add(new THREE.Mesh(new THREE.CylinderGeometry(9, 12, 40, 14), st)); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26) * 30, b = new THREE.Mesh(new THREE.IcosahedronGeometry(11 + rnd() * 4, 1), gr); b.position.set(Math.cos(a) * r, 30 - (r * r) / 55, Math.sin(a) * r); br.add(b); } br.position.set(-22, 0, 0); br.rotation.z = .2; g.add(car, top, br); return g; },
  chicken() { const m = mat('#fff', .32, { map: speckle('#b8651c', ['#dc9436', '#8a430f', '#e9b04a', ...HERBS], 520), clearcoat: .6 }), bone = mat('#f4ead6', .5), g = new THREE.Group(); g.add(lathe([[0, 50], [18, 47], [31, 32], [33, 14], [25, -8], [14, -26], [9, -36], [0, -37]], m, 44), lathe([[5, -34], [5, -58], [9, -63], [8, -69], [0, -70]], bone, 18)); g.rotation.z = -.7; return group(g); },
  shrimp() { const m = mat('#f58a4e', .35, { clearcoat: .6 }), l = mat('#ffd2b0', .4, { clearcoat: .5 }), tl = mat('#e2501f', .4, { side: THREE.DoubleSide }), g = new THREE.Group();
    [[-22, 10, 0, .2], [24, 14, 12, 2.4], [2, -26, -8, 4.2]].forEach(([x, y, z, r]) => { const k = new THREE.Group(); for (let i = 0; i < 9; i++) { const a = i * .5, s = 14 - i * 1.05, b = new THREE.Mesh(new THREE.SphereGeometry(s, 24, 18), i % 2 ? l : m); b.scale.set(1.05, .74, 1); b.position.set(Math.cos(a) * 23, Math.sin(a) * 23, 0); b.rotation.z = a; k.add(b); }
      for (const d of [-.45, .1, .6]) { const f = leaf(tl, 24, 6); f.position.set(Math.cos(4.5) * 23 + 9, Math.sin(4.5) * 23 + 5, 0); f.rotation.z = -1.2 + d; k.add(f); } k.position.set(x, y, z); k.rotation.set(.25, .3, r); k.scale.setScalar(1.05); g.add(k); }); return g; },
};
const RING1 = ['salt', 'paprika', 'onion', 'garlic', 'basil', 'rosemary'], RING2 = ['fries', 'potato', 'cassava', 'veg', 'chicken', 'shrimp'];

/* ---------- Szene ---------- */
export async function initScene({ canvas, base, slots, tags, onSide }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  const mobile = innerWidth < 760; renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 2 : 1.75));
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.02;
  const scene = new THREE.Scene(), FOV = 24, cam = new THREE.PerspectiveCamera(FOV, 1, 50, 20000);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .03).texture; scene.environmentIntensity = .62;
  const sun = new THREE.DirectionalLight('#fff3dc', 2.1); sun.position.set(-.6, 1, 1.1); scene.add(sun, new THREE.HemisphereLight('#dcefff', '#caa968', .55));

  const [front, left, right, swiss, spiceImg] = await Promise.all(['label-front', 'label-left', 'label-right', 'back-swiss', 'spice'].map((n) => loadImg(`${base}img/${n}.jpg`)));
  const imgTex = (im) => { const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; };

  const jar = new THREE.Group(), spin = new THREE.Group(); jar.add(spin); scene.add(jar);
  // Körper nach dem echten Packshot: Wülste über und unter der Etikette, runde Schultern, gelblich klarer Hals
  const spice = imgTex(spiceImg); spice.wrapS = THREE.RepeatWrapping; spice.repeat.set(2, 1); spice.offset.x = .25;
  const rings = (a) => a.map(([y, w]) => ({ y, w }));
  const bodyRings = rings([[-317, 116], [-315, 126], [-309, 133], [-297, 138], [-284, 140], [-240, 140], [-232, 139], [-226, 136.4], [148, 136.4], [154, 139], [162, 140], [180, 139], [196, 136], [208, 130], [217, 121], [223, 111], [228, 103], [234, 100], [262, 99]]);
  const fillRings = rings([[-313, 112], [-306, 126], [-292, 132], [-240, 133], [-226, 131], [148, 131], [162, 133], [182, 131], [198, 125], [206, 116], [208, 100]]);
  const filling = new THREE.Mesh(loft(fillRings), new THREE.MeshStandardMaterial({ map: spice, bumpMap: spice, bumpScale: 1.6, roughness: .8, envMapIntensity: .5 }));
  const shell = new THREE.Mesh(loft(bodyRings), new THREE.MeshPhysicalMaterial({ color: '#e6d94a', transparent: true, opacity: .2, roughness: .05, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 2.2, specularIntensity: 1, depthWrite: false }));
  const neck = new THREE.Mesh(loft(rings([[205, 126], [212, 122], [219, 115], [225, 106], [230, 100], [262, 98]]), 0, 1, 96, false), new THREE.MeshPhysicalMaterial({ color: '#d8cf1e', transparent: true, opacity: .55, roughness: .08, envMapIntensity: 1.4, side: THREE.DoubleSide, depthWrite: false }));
  shell.renderOrder = 2; neck.renderOrder = 1; spin.add(filling, shell, neck);
  // 1-Liter-Streuer (920 g), Masse in mm: Etikette 160 x 106 (35 / 90 / 35), Rückseiten-Etikett 80 breit
  const mm = 635 / 186, per = ARC.len * 137.4, wf = (82 * mm) / per, ws = (39 * mm) / per, wb = (80 * mm) / per, ly = [{ y: -220, w: 137.4 }, { y: 142, w: 137.4 }];
  const lab = (t) => new THREE.MeshPhysicalMaterial({ map: t, roughness: .42, clearcoat: .25, clearcoatRoughness: .35, envMapIntensity: .55, side: THREE.DoubleSide });
  const backC = document.createElement('canvas'); backC.width = 1024; backC.height = Math.round((1024 * 362) / (wb * per)); const backT = new THREE.CanvasTexture(backC); backT.colorSpace = THREE.SRGBColorSpace; backT.anisotropy = 8;
  const panels = [[-wf / 2, wf / 2, imgTex(front), [0, 0, 1]], [wf / 2, wf / 2 + ws, imgTex(right), [1, 0, 0]], [.5 - wb / 2, .5 + wb / 2, backT, [0, 0, -1]], [1 - wf / 2 - ws, 1 - wf / 2, imgTex(left), [-1, 0, 0]]].map(([a, b, t, n]) => { const m = new THREE.Mesh(loft(ly, a, b, 48, false), lab(t)); m.userData.n = n; spin.add(m); return m; });
  // Deckel
  const pink = new THREE.MeshPhysicalMaterial({ color: '#d92f73', roughness: .36, clearcoat: .35, clearcoatRoughness: .3, envMapIntensity: .7 });
  const lid = new THREE.Group(), L = (r) => new THREE.Mesh(loft(r.map(([y, w]) => ({ y, w, n: 4.5 }))), pink);
  // Kranz mit Grat, darüber die Klappe mit runder Kuppe
  lid.add(L([[-40, 100], [-40, 104.5], [-37, 105.5], [-20, 104.5], [9, 103], [11, 101.5]]), L([[12, 101.5], [14, 103], [22, 102.6], [29, 100], [34, 95], [37.5, 86], [39.5, 70], [40, 40]]));
  // Griffmulde vorne
  const thumb = new THREE.Mesh(warp(new THREE.BoxGeometry(76, 5, 7, 24, 1, 1), (v) => { v.y -= 5 * (1 - (v.x / 38) ** 2); }), pink); thumb.position.set(0, 13, 101.5); lid.add(thumb); spin.add(lid);

  // Schwebende Zutaten und Speisen
  const things = [...RING1, ...RING2].map((k, i) => { const g = MAKE[k](), h = group(g); h.visible = false; scene.add(h); return { g, h, ring: i < 6 ? 0 : 1, a: ((i % 6) / 6) * Math.PI * 2, sp: .25 + rnd() * .35, tag: tags[i] }; });
  // Gewürzkörner: 0..R fallen im Kopfbild, der Rest explodiert
  const N = mobile ? 900 : 1700, R = mobile ? 260 : 420, grains = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: .8, flatShading: true }), N), o = new THREE.Object3D(); grains.frustumCulled = false; scene.add(grains);
  const GC = ['#f3c62b', '#e2a911', '#ffdf6b', '#c98a0c', '#5b6a1b', '#fff2c0', '#c9541c'].map((c) => new THREE.Color(c)), P = [];
  for (let i = 0; i < N; i++) { grains.setColorAt(i, GC[(rnd() ** 1.4 * GC.length) | 0]); const th = rnd() * 6.283, z = rnd() * 2 - 1, q = Math.sqrt(1 - z * z); P.push({ x: 0, y: 0, vx: 0, vy: 0, z: 0, life: 9, s: 1.2 + rnd() * 2.4, d: [Math.cos(th) * q, Math.sin(th) * q, z], r: .25 + rnd() ** .6, rot: rnd() * 6 }); }

  let W = 0, H = 0, yaw = 0, target = 0, dragging = false, burst = 0, market = null, swapped = true, onScreen = true, last = performance.now(), T = 0, emit = 0, cur = null, side = -1, slow = 0;
  const size = () => { W = canvas.clientWidth; H = canvas.clientHeight; renderer.setSize(W, H, false); cam.aspect = W / H; cam.position.z = H / 2 / Math.tan((FOV * Math.PI) / 360); cam.updateProjectionMatrix(); };
  size(); addEventListener('resize', size);

  async function setMarket(m, animate = true) {
    market = m; const fam = getComputedStyle(document.documentElement).getPropertyValue('--f-' + m.lang).trim();
    await Promise.all([document.fonts.load(`800 60px ${fam}`, m.label + m.desc), document.fonts.load('800 60px Bricolage', 'Aä')]).catch(() => {});
    if (market !== m) return;
    const paint = () => { drawBack(backC.getContext('2d'), backC.width, backC.height, m, { swiss }); backT.needsUpdate = true; };
    if (!animate || reduce) { paint(); return; }
    swapped = false; setMarket.paint = paint; burst = 1; target = Math.PI * (2 * Math.round(target / (2 * Math.PI)) + 3); // eine ganze Drehung, endet auf der Rückseite
    setMarket.mid = yaw + (target - yaw) * .45;
  }
  const slotRect = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2 - W / 2, y: H / 2 - (r.top + r.height / 2), w: r.width, h: r.height, top: r.top, bottom: r.bottom }; };

  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; T += dt;
    // Fällt die Bildrate, Auflösung senken
    if (dt > .034) { if (++slow === 45 && renderer.getPixelRatio() > 1) { renderer.setPixelRatio(1); size(); } } else slow = Math.max(0, slow - 1);
    const A = slotRect(slots.hero), B = slotRect(slots.turn), C = slotRect(slots.boom), pr = slots.boomTrack.getBoundingClientRect(), prog = clamp(-pr.top / Math.max(1, pr.height - H));
    onScreen = pr.bottom > -50; canvas.style.visibility = onScreen ? 'visible' : 'hidden';
    if (!onScreen) return requestAnimationFrame(frame);
    // Zwischen den Slots überblenden, sobald der nächste in den Bildschirm kommt
    const inB = ease(clamp((H * 1.02 - B.top) / (H * (W < 760 ? .4 : .62)))), inC = ease(clamp((H * 1.02 - C.top) / (H * .8)));
    const mix = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), h: lerp(a.h, b.h, t) });
    const Ah = { ...A, h: A.h * .86 }, Bh = { ...B, h: B.h * .84 }, Ch = { ...C, h: C.h * (W < 760 ? .42 : .5) };
    cur = mix(mix(Ah, Bh, inB), Ch, inC);
    const heroK = 1 - inB, turnK = inB * (1 - inC), k = cur.h / 635;

    // Drehung
    const D = Math.PI * 2; if (!dragging) { yaw += (target - yaw) * (1 - Math.exp(-dt * (swapped ? 7 : 3.2))); }
    if (!swapped && yaw >= setMarket.mid) { swapped = true; setMarket.paint(); }
    const s = ((Math.round(-yaw / (D / 4)) % 4) + 4) % 4; if (s !== side) { side = s; onSide(s); }
    // Kopfbild: alle 6 s kippen und streuen
    const cyc = reduce ? 0 : T % 6.4, tilt = heroK * ease(clamp((cyc - 1.6) / .7)) * (1 - ease(clamp((cyc - 5) / .8)));
    const shake = tilt > .9 ? Math.sin(T * 26) : 0;
    const e1 = ease(clamp(prog / .24)) * (1 - ease(clamp((prog - .42) / .14))), foods = ease(clamp((prog - .5) / .2));
    jar.position.set(cur.x + shake * 5, cur.y + (reduce ? 0 : Math.sin(T * 1.3) * 5) + tilt * cur.h * .1 + shake * 6, 0); jar.scale.setScalar(k);
    jar.rotation.set(lerp(.05, .16, turnK) + e1 * .12, 0, -(-.1 * heroK) + tilt * 2.25 + (foods > .5 ? Math.sin(T * 1.6) * .06 : 0));
    spin.rotation.y = turnK > .02 || inC > 0 ? lerp(-.35 * heroK, yaw, clamp(inB * 1.4)) + inC * (prog * 1.6 - .5) : lerp(-.35, 0, tilt);
    // Explosionsansicht
    lid.position.y = 278 + e1 * 190; lid.rotation.y = e1 * 1.1; lid.rotation.z = e1 * .16;
    panels.forEach((p) => { const [a, , c] = p.userData.n; p.position.set(a * e1 * (W < 760 ? 70 : 150), 0, c * e1 * 150); }); shell.position.y = -e1 * 18; filling.position.y = neck.position.y = -e1 * 18;

    // Zutaten / Speisen
    const wide = Math.min(C.w, W), rx = Math.min(wide * .39, 470), ry = C.h * (wide < 700 ? .39 : .35), sz = clamp(Math.min(rx / 300, C.h / 520), .5, 1.3);
    for (const t of things) {
      const v = t.ring ? foods : e1; t.h.visible = v > .04 && C.top < H; if (t.tag) t.tag.style.opacity = clamp((v - .7) * 4);
      if (!t.h.visible) continue;
      const n = things.indexOf(t) % 6, row = 1 - (n % 3), sd = n < 3 ? 1 : -1, out = t.ring ? lerp(1.9, 1, v) : v, bob = reduce ? 0 : Math.sin(T * 1.1 + t.a * 3) * 7;
      const nx = sd * rx * (wide < 700 ? .98 : row ? .8 : 1.06);
      t.h.position.set(C.x + nx * out, C.y + 12 + row * ry * out + (1 - v) * 60 + bob, 90); t.h.scale.setScalar(sz * v); t.g.rotation.y = t.ring ? Math.sin(T * t.sp + t.a) * .7 : T * t.sp + t.a; t.g.rotation.x = Math.sin(T * .5 + t.a) * .22;
      if (t.tag) { const hw = t.tag.offsetWidth / 2 + 8, tx = clamp(t.h.position.x - C.x + C.w / 2, hw, C.w - hw); t.tag.style.transform = `translate(-50%,0) translate(${tx}px,${H / 2 - t.h.position.y - C.top + 66 * sz}px)`; }
    }

    // Körner
    if (tilt > .93) emit = 1; else emit = 0;
    const mouth = new THREE.Vector3(0, 330, 0).applyEuler(jar.rotation).multiplyScalar(k).add(jar.position), floor = A.y - A.h * .5 - A.h * .32;
    if (burst > 0) burst = Math.max(0, burst - dt * 1.1);
    const wave = 1 - burst;
    for (let i = 0; i < N; i++) {
      const p = P[i]; let sc = 0;
      if (i < R) {
        if (p.life > 1.6 && emit && rnd() < .09) { p.life = 0; p.x = mouth.x + (rnd() - .5) * 120 * k; p.y = mouth.y; p.z = (rnd() - .5) * 90 * k; p.vx = (rnd() - .5) * 70 - 25; p.vy = -60 - rnd() * 120; p.fl = floor - rnd() * A.h * .16; }
        if (p.life <= 1.6) { p.life += dt; if (p.y > p.fl) { p.vy -= 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } sc = p.s * (p.life > 1.2 ? (1.6 - p.life) / .4 : 1) * heroK * (W < 760 ? .8 : 1.15); o.position.set(p.x, p.y, p.z + 60); }
      } else if (e1 > .02 || (foods > .02 && i % 3 === 0)) {
        const q = e1 > .02 ? e1 : foods, R2 = Math.min(rx * 1.25, 560) * p.r * q; o.position.set(C.x + p.d[0] * R2, C.y + p.d[1] * R2 * .8 + Math.sin(T + p.rot) * 5, p.d[2] * 200); sc = p.s * 1.15 * clamp(q * 3);
      } else if (burst > 0) {
        const R2 = cur.h * (.25 + .85 * p.r * ease(clamp(wave * 1.3))); o.position.set(cur.x + p.d[0] * R2, cur.y + p.d[1] * R2 - wave * wave * 120, p.d[2] * R2 * .5); sc = p.s * 1.4 * Math.sin(Math.PI * clamp(wave * .95 + .05));
      }
      o.rotation.set(p.rot + T * 2, p.rot, 0); o.scale.setScalar(Math.max(.0001, sc)); o.updateMatrix(); grains.setMatrixAt(i, o.matrix);
    }
    grains.instanceMatrix.needsUpdate = true;
    renderer.render(scene, cam); requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Wischen: waagrecht dreht, senkrecht scrollt weiter (touch-action: pan-y)
  const el = slots.turn; let px = 0, v = 0;
  el.addEventListener('pointerdown', (e) => { dragging = true; px = e.clientX; v = 0; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => { if (!dragging) return; const d = (e.clientX - px) / Math.max(150, cur.h * .42); px = e.clientX; yaw += d; v = d; });
  const up = () => { if (!dragging) return; dragging = false; const q = Math.PI / 2; target = Math.round((yaw + v * 5) / q) * q; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  const step = (d) => { target = (Math.round(target / (Math.PI / 2)) + d) * (Math.PI / 2); };
  const goSide = (n) => { const q = Math.PI / 2, base0 = Math.round(target / q); let d = (((-n - base0) % 4) + 4) % 4; if (d === 3) d = -1; target = (base0 + d) * q; };
  return { setMarket, step, goSide, poster: (c) => drawBack(c.getContext('2d'), c.width, c.height, market, { swiss }) };
}
