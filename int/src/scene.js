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
  const ih = (W * img.swiss.height) / img.swiss.width, foot = H * .875; x.fillStyle = '#015bac'; x.fillRect(0, 0, W, H); x.drawImage(img.swiss, 0, foot - ih + H * .085, W, ih);
  // Schweizer Kreuz
  const s = W * .13, lw = W * .25, lh2 = (lw * img.logo.height) / img.logo.width, cx = W / 2 - (s + W * .03 + lw) / 2, cy = H * .035; x.drawImage(img.logo, cx + s + W * .03, cy + s / 2 - lh2 / 2, lw, lh2);
  // Der Originalstreuer steht immer im Bild (Vorgabe Valentin 30.12.2026)
  const jh = H * .43, jw = (jh * img.jar.width) / img.jar.height, jx = W * .545 - jw / 2, jy = foot - jh + H * .012; x.save(); x.shadowColor = 'rgba(20,10,20,.55)'; x.shadowBlur = 26; x.shadowOffsetY = 8; x.drawImage(img.jar, jx, jy, jw, jh); x.restore(); x.fillStyle = '#da291c'; x.beginPath(); x.roundRect(cx, cy, s, s, s * .1); x.fill();
  x.fillStyle = '#fff'; const a = s * .2, l = s * .64; x.fillRect(cx + (s - a) / 2, cy + (s - l) / 2, a, l); x.fillRect(cx + (s - l) / 2, cy + (s - a) / 2, l, a);
  // QR-Code zur Aussprache (img/qr.svg führt auf https://int.stedy.ch/say)
  const qw = W * .275, qx = W * .985 - qw, qh = qw * 1.27, qy = foot - qh - H * .02; x.shadowColor = 'rgba(20,10,20,.4)'; x.shadowBlur = 18; x.fillStyle = '#fff'; x.beginPath(); x.roundRect(qx, qy, qw, qh, W * .022); x.fill(); x.shadowColor = 'transparent'; x.drawImage(img.qr, qx + qw * .02, qy + qh - qw * .98, qw * .96, qw * .96);
  // Name des Landes
  x.direction = m.lang === 'ar' ? 'rtl' : 'ltr'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  const words = m.label.split('|'), lh = m.lang === 'th' ? 1.35 : m.lang === 'ar' ? 1.25 : 1.02; let fs = 164;
  const font = (n) => `800 ${n}px ${F}, Bricolage, sans-serif`;
  for (; fs > 60; fs -= 4) { x.font = font(fs); if (words.every((t) => x.measureText(t).width < W * .92) && fs * lh * words.length < H * .24) break; }
  const top = H * .275 - ((words.length - 1) * fs * lh) / 2;
  words.forEach((t, i) => { const y = top + i * fs * lh; x.shadowColor = 'rgba(8,30,70,.45)'; x.shadowBlur = 18; x.shadowOffsetY = 6; x.lineWidth = fs * .15; x.strokeStyle = '#b10057'; x.strokeText(t, W / 2, y); x.shadowColor = 'transparent'; x.fillStyle = '#fff'; x.fillText(t, W / 2, y); });
  // Fuss
  x.fillStyle = '#b10057'; x.fillRect(0, foot, W, H - foot); x.fillStyle = '#ffd100'; x.fillRect(0, foot - H * .008, W, H * .01);
  const fit = (t, y, n, wght, col) => { do { x.font = `${wght} ${n}px ${F}, Bricolage, sans-serif`; n -= 2; } while (x.measureText(t).width > W * .92 && n > 20); x.fillStyle = col; x.fillText(t, W / 2, y); };
  x.fillStyle = '#b10057'; let qn = 60; do { x.font = `800 ${qn}px ${F}, Bricolage, sans-serif`; qn -= 1; } while (x.measureText(m.qr).width > qw * .9 && qn > 10); x.fillText(m.qr, qx + qw / 2, qy + (qh - qw * .9) / 2);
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

  const [jarImg, swiss, photoImg, logo, qr] = await Promise.all(['jar.jpg', 'back-swiss.jpg', 'shaker.webp', 'logo.svg', 'qr.svg'].map((n) => loadImg(`${base}img/${n}`)));
  const imgTex = (im) => { const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; };

  const jar = new THREE.Group(), spin = new THREE.Group(); jar.add(spin); scene.add(jar);
  // Der kleine Streuer (90 g): Umriss und Oberfläche stammen aus dem echten Produktfoto, abgewickelt auf vier Seiten (img/jar.jpg).
  // Etikette und Gewürz sind eine einzige Fläche, darum kann nichts überlappen. Von vorne liegt das unveränderte Foto (shaker.webp) darüber.
  const LID = [[165.6, 60], [165.6, 151], [166.9, 153], [170.5, 154], [195, 154], [244, 154], [280.8, 152.8], [293, 145.8], [299.1, 137.8], [302.8, 131.3], [305.9, 124.2], [308.3, 115.3], [310.2, 107.5], [311.5, 97], [312.4, 60], [312.6, 2]];
  const BODY = [[-313.4, 2], [-313.4, 120], [-313, 131.5], [-312, 137.5], [-309.5, 145.8], [-305.9, 153], [-301, 159.2], [-294.8, 164.3], [-285.7, 168.8], [-273.4, 170.8], [-259, 171.7], [-111.1, 171.9], [83.6, 172.2], [94, 172.2], [103.2, 172], [112.4, 170.9], [121.6, 168.7], [128.9, 165.3], [135, 161.1], [139.9, 156.2], [144.2, 150.2], [148.5, 141.9], [152.2, 134.7], [155.8, 132.7], [172, 132.7]];
  const wrap = (rows, a, b, seg) => { const g = loft(rows.map(([y, w]) => ({ y, w })), a, b, seg, false), p = g.attributes.position, t = g.attributes.uv; for (let i = 0; i < p.count; i++) t.setXY(i, .125 + lerp(a, b, t.getX(i)), clamp((p.getY(i) + 317.5) / 635, .012, .972)); return g; };
  const sheet = document.createElement('canvas'); sheet.width = 3072; sheet.height = 1536; const sx = sheet.getContext('2d'); sx.drawImage(jarImg, 0, 0);
  const skin = (im) => { const t = imgTex(im); t.wrapS = THREE.RepeatWrapping; return t; }, full = skin(sheet);
  const real = (map, gloss) => new THREE.MeshPhysicalMaterial({ map, color: '#6e6e6e', emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .68, roughness: .6, specularIntensity: .15, envMapIntensity: .6, clearcoat: gloss, clearcoatRoughness: .12, side: THREE.DoubleSide, toneMapped: false });
  const body = new THREE.Mesh(wrap(BODY, 0, 1, 160), real(full, .5)), lid = new THREE.Mesh(wrap(LID, 0, 1, 160), real(full, .35)); spin.add(body, lid);
  // Originalfoto, unverändert: sichtbar, sobald die Vorderseite nach vorne zeigt
  const S = 635 / 1037, photo = new THREE.Mesh(new THREE.PlaneGeometry(565 * S, 1022 * S), new THREE.MeshBasicMaterial({ map: imgTex(photoImg), transparent: true, toneMapped: false, depthTest: false }));
  photo.position.set(0.5 * S, (518.5 - 520.0) * S, 90); photo.renderOrder = 1; jar.add(photo);
  // Rückseite: Länderbild in die Abwicklung zeichnen
  const backC = document.createElement('canvas'); backC.width = 1024; backC.height = 1103;
  const paintBack = (m) => { drawBack(backC.getContext('2d'), 1024, 1103, m, { swiss, logo, jar: photoImg, qr }); sx.drawImage(backC, 1536, 568, 768, 827); const g = sx.createLinearGradient(1536, 0, 2304, 0); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(.07, 'rgba(255,255,255,0)'); g.addColorStop(.93, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.22)'); sx.fillStyle = g; sx.fillRect(1536, 568, 768, 827); full.needsUpdate = true; };

  // Schwebende Zutaten und Speisen
  const things = [...RING1, ...RING2].map((k, i) => { const g = MAKE[k](), h = group(g); h.visible = false; scene.add(h); return { g, h, ring: i < 6 ? 0 : 1, a: ((i % 6) / 6) * Math.PI * 2, sp: .25 + rnd() * .35, tag: tags[i] }; });
  // Gewürzkörner: 0..R fallen im Kopfbild, der Rest explodiert
  const N = mobile ? 900 : 1700, R = mobile ? 260 : 420, grains = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: .8, flatShading: true }), N), o = new THREE.Object3D(); grains.frustumCulled = false; scene.add(grains);
  const GC = ['#f3c62b', '#e2a911', '#ffdf6b', '#c98a0c', '#5b6a1b', '#fff2c0', '#c9541c'].map((c) => new THREE.Color(c)), P = [];
  for (let i = 0; i < N; i++) { grains.setColorAt(i, GC[(rnd() ** 1.4 * GC.length) | 0]); const th = rnd() * 6.283, z = rnd() * 2 - 1, q = Math.sqrt(1 - z * z); P.push({ x: 0, y: 0, vx: 0, vy: 0, z: 0, life: 9, s: 1.2 + rnd() * 2.4, d: [Math.cos(th) * q, Math.sin(th) * q, z], r: .25 + rnd() ** .6, rot: rnd() * 6 }); }

  let W = 0, H = 0, yaw = 0, target = 0, dragging = false, burst = 0, market = null, swapped = true, onScreen = true, last = performance.now(), T = 0, emit = 0, cur = null, side = -1, slow = 0, shakeT = 0, shakeK = 0, energy = 0, ox = 0, oy = 0, hy = 0, held = null;
  const size = () => { W = canvas.clientWidth; H = canvas.clientHeight; renderer.setSize(W, H, false); cam.aspect = W / H; cam.position.z = H / 2 / Math.tan((FOV * Math.PI) / 360); cam.updateProjectionMatrix(); };
  size(); addEventListener('resize', size);

  async function setMarket(m, animate = true) {
    market = m; const fam = getComputedStyle(document.documentElement).getPropertyValue('--f-' + m.lang).trim();
    await Promise.all([document.fonts.load(`800 60px ${fam}`, m.label + m.desc), document.fonts.load('800 60px Bricolage', 'Aä')]).catch(() => {});
    if (market !== m) return;
    const paint = () => paintBack(m);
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
    const shake = tilt > .9 && shakeK < .05 ? Math.sin(T * 26) : 0;
    // Schütteln von Hand: Streuer kippt, folgt dem Zeiger und streut, solange Bewegung da ist
    shakeT = Math.max(0, shakeT - dt); energy *= Math.exp(-dt * 5); shakeK += ((shakeT > 0 ? 1 : 0) - shakeK) * (1 - Math.exp(-dt * 11)); if (shakeK < .001) shakeK = 0;
    if (!held) { ox *= Math.exp(-dt * 9); oy *= Math.exp(-dt * 9); hy *= Math.exp(-dt * 3); }
    const auto = held ? 0 : shakeK * (reduce ? 0 : 1), wob = Math.sin(T * 30) * auto, tl = Math.max(tilt, shakeK), kk = k * (1 - .36 * shakeK * inB);
    const e1 = ease(clamp(prog / .24)) * (1 - ease(clamp((prog - .42) / .14))), foods = ease(clamp((prog - .5) / .2));
    jar.position.set(cur.x + shake * 5 + (ox + wob * cur.h * .02) * shakeK + shakeK * inB * cur.h * .1, cur.y + (reduce ? 0 : Math.sin(T * 1.3) * 5) + tl * cur.h * lerp(.1, .22, shakeK * inB) + shake * 6 + (oy + wob * cur.h * .045) * shakeK, 0); jar.scale.setScalar(kk);
    jar.rotation.set(0, 0, -(-.1 * heroK) + tl * lerp(2.25, 2.5, shakeK) + Math.sin(T * 1.6) * .05 * inC);
    spin.rotation.y = lerp(yaw * clamp(inB * 1.4) + hy * heroK, Math.round(yaw / D) * D, inC);
    const off = Math.abs(spin.rotation.y - Math.round(spin.rotation.y / D) * D), flat = 1 - ease(clamp((off - .03) / .2)); photo.material.opacity = flat; photo.visible = flat > 0; spin.visible = flat < 1;
    jar.rotation.x = .1 * (1 - flat);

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
    emit = tilt > .93 && !shakeK ? 1 : shakeK > .85 ? (held ? clamp(energy) * 5 : 4) : 0;
    const mouth = new THREE.Vector3(0, 330, 0).applyEuler(jar.rotation).multiplyScalar(kk).add(jar.position), floor = inB > .5 ? cur.y - cur.h * .52 : A.y - A.h * .5 - A.h * (W <= 600 ? .04 : .32), vis = Math.max(heroK, turnK);
    if (burst > 0) burst = Math.max(0, burst - dt * 1.1);
    const wave = 1 - burst;
    for (let i = 0; i < N; i++) {
      const p = P[i]; let sc = 0;
      if (i < R) {
        if (p.life > 1.6 && emit && rnd() < .09 * emit) { p.life = 0; p.x = mouth.x + (rnd() - .5) * 120 * kk; p.y = mouth.y; p.z = (rnd() - .5) * 90 * kk; p.vx = (rnd() - .5) * 70 - 25; p.vy = -60 - rnd() * 120; p.fl = floor - rnd() * A.h * .16; }
        if (p.life <= 1.6) { p.life += dt; if (p.y > p.fl) { p.vy -= 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } sc = p.s * (p.life > 1.2 ? (1.6 - p.life) / .4 : 1) * vis * (W < 760 ? .8 : 1.15); o.position.set(p.x, p.y, p.z + 60); }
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

  // Ziehen dreht, schnelles Hin und Her schüttelt. Auf dem Handy bleibt senkrechtes Wischen fürs Scrollen frei (touch-action: pan-y)
  const shake = (sec = 2.2) => { shakeT = Math.max(shakeT, sec); };
  const grab = (el, hero) => {
    let y0 = 0, shook = false, px = 0, py = 0, sx0 = 0, sy0 = 0, v = 0, turns = [], lx = 0, ly = 0, dx = 0, dy = 0;
    el.addEventListener('pointerdown', (e) => { held = el; y0 = yaw; shook = false; if (!hero) dragging = true; px = sx0 = lx = e.clientX; py = sy0 = ly = e.clientY; v = dx = dy = 0; turns = []; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', (e) => {
      if (held !== el) return; const mx = e.clientX - px, my = e.clientY - py; px = e.clientX; py = e.clientY; energy = Math.min(1.5, energy + Math.hypot(mx, my) / 90);
      // Richtungswechsel nach mindestens 14 px zählen; drei in 0,9 s sind Schütteln
      const now = performance.now(), flip = (d, q) => { if (Math.abs(q) > 14) { const n = Math.sign(q); if (d && n !== d) turns.push(now); return n; } return d; };
      const ndx = flip(dx, e.clientX - lx), ndy = flip(dy, e.clientY - ly); if (Math.abs(e.clientX - lx) > 14 || (ndx && Math.sign(mx) === ndx)) lx = e.clientX; if (Math.abs(e.clientY - ly) > 14 || (ndy && Math.sign(my) === ndy)) ly = e.clientY; dx = ndx; dy = ndy;
      turns = turns.filter((t) => now - t < 900); if (turns.length >= 3) shake(.7);
      if (shakeT > 0) { if (!hero) { shook = true; yaw += (y0 - yaw) * .3; } const m = cur.h * .22; ox = clamp(e.clientX - sx0, -m, m); oy = clamp(sy0 - e.clientY, -m, m); return; }
      const d = mx / Math.max(150, cur.h * .42); if (hero) hy += d; else { yaw += d; v = d; }
    });
    const up = () => { if (held !== el) return; held = null; if (hero) { hy -= Math.round(hy / (2 * Math.PI)) * 2 * Math.PI; return; } dragging = false; const q = Math.PI / 2; target = Math.round((shook ? y0 : yaw + v * 5) / q) * q; };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  };
  grab(slots.turn, false); grab(slots.hero, true);
  // Handy schütteln: iPhones fragen beim Tippen auf «Schütteln» einmal um Erlaubnis
  const motion = () => { let l = null; addEventListener('devicemotion', (e) => { const a = e.accelerationIncludingGravity; if (!a || a.x === null) return; if (l && onScreen && Math.hypot(a.x - l.x, a.y - l.y, a.z - l.z) > 13) shake(.9); l = { x: a.x, y: a.y, z: a.z }; }); };
  const ask = typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission; if (!ask) motion();
  let asked = !ask; const shakeBtn = () => { shake(); if (!asked) { asked = true; DeviceMotionEvent.requestPermission().then((r) => { if (r === 'granted') motion(); }).catch(() => {}); } };
  const step = (d) => { target = (Math.round(target / (Math.PI / 2)) + d) * (Math.PI / 2); };
  const goSide = (n) => { const q = Math.PI / 2, base0 = Math.round(target / q); let d = (((-n - base0) % 4) + 4) % 4; if (d === 3) d = -1; target = (base0 + d) * q; };
  return { setMarket, shake: shakeBtn, step, goSide, poster: (c) => drawBack(c.getContext('2d'), c.width, c.height, market, { swiss, logo, jar: photoImg, qr }) };
}
