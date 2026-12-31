import { MARKETS, T, LOCALE, text, countryName, tableImg } from './text.mjs';
import { initSay } from './say.mjs';
import { initScene } from './scene.js';
const $ = (i) => document.getElementById(i), all = (s) => [...document.querySelectorAll(s)], B = document.body, root = document.documentElement;
const base = new URL(B.dataset.base || './', location.href).href, preview = B.dataset.preview === '1', nosend = B.dataset.nosend === '1';
const NAMES = { en: 'English', de: 'Deutsch', pt: 'Português', nl: 'Nederlands', ru: 'Русский', zh: '中文', ar: 'العربية', th: 'ไทย' };
let id = B.dataset.market, lang = B.dataset.lang, api = null, side = 0;
const HASH = preview && location.hash.slice(1); if (HASH && MARKETS[HASH]) { id = HASH; lang = MARKETS[id].lang; }
const store = { get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* egal */ } } };
const nf = (o) => new Intl.NumberFormat(LOCALE[lang], o);
const backMarket = () => ({ lang: MARKETS[id].lang, label: T[MARKETS[id].lang].label, desc: T[MARKETS[id].lang].desc, qr: T[MARKETS[id].lang].qr });

function render() {
  const m = MARKETS[id], t = T[lang];
  root.lang = LOCALE[lang].split('-u-')[0]; root.dir = lang === 'ar' ? 'rtl' : 'ltr'; B.dataset.live = m.status === 'live' ? 1 : 0; B.dataset.market = id;
  all('[data-t]').forEach((e) => { e.innerHTML = text(e.dataset.t, id, lang); });
  $('side').textContent = t['s' + side]; $('slot-turn').setAttribute('aria-label', `HärdöpfelGwürz. ${t['s' + side]}`);
  document.title = `HärdöpfelGwürz: ${t.name}`;
  const ids = Object.keys(MARKETS);
  $('country').replaceChildren(...ids.map((k) => new Option(countryName(k, lang), k, k === id, k === id)));
  $('lang').replaceChildren(...[...new Set([m.lang, 'en', 'de'])].map((l) => new Option(NAMES[l], l, l === lang, l === lang)));
  { const s = `${base}img/${tableImg(id)}`; if ($('table').src !== s) $('table').src = s; }
  $('chips').replaceChildren(...ids.filter((k) => k !== 'global').map((k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = countryName(k, lang); b.setAttribute('aria-pressed', k === id); b.onclick = () => go(k); return b; }));
  const ty = $('f-type'), v = ty.selectedIndex; ty.replaceChildren(...t.o.map((x, i) => new Option(x, T.en.o[i]))); ty.selectedIndex = Math.max(0, v);
  all('[data-num]').forEach((e) => { e.textContent = nf().format(e.dataset.num === 'years' ? new Date().getFullYear() - 1980 : e.dataset.num); });
  all('.vids video').forEach(subs); $('u-name').placeholder = t.uy; own(); all('[data-star]').forEach((e) => { e.textContent = nf({ minimumFractionDigits: 1 }).format(4.9); });
  calc(); amounts();
}
const form = $('form');
const posters = () => { api.poster($('tent')); api.poster($('lab')); };
function own() { $('u-out').textContent = $('u-name').value.trim() || T[lang].uy; }
$('u-name').addEventListener('input', () => { own(); $('f-company').value = $('u-name').value; });
function go(next, l) {
  const changed = next !== id; id = next; lang = l || MARKETS[id].lang; if (changed) range();
  $('f-country').value = id === 'global' ? '' : countryName(id, lang);
  render(); if (changed) api?.setMarket(backMarket()).then(() => posters());
  if (preview) { try { history.replaceState(null, '', id === 'global' ? '#top' : '#' + id); } catch { /* egal */ } }
  else { const p = MARKETS[id].path, own = lang === MARKETS[id].lang; history.replaceState(null, '', new URL((p ? p + '/' : '') + (own ? '' : '?lang=' + lang), base)); }
}
$('country').onchange = (e) => go(e.target.value); $('lang').onchange = (e) => go(id, e.target.value);

/* Rechner: Standorte exponentiell 1 bis 5000, damit auch Ketten passen */
const sites = (r = 'r1') => { const n = 5000 ** ($(r).value / 100); return n < 20 ? Math.round(n) : n < 200 ? Math.round(n / 5) * 5 : Math.round(n / 50) * 50; };
function range() { const m = MARKETS[id], r = $('r4'); r.min = m.step; r.max = m.max; r.step = m.step; r.value = m.extra; }
function calc() {
  const m = MARKETS[id], s = sites(), p = +$('r2').value, d = +$('r3').value, x = +$('r4').value, cur = { style: 'currency', currency: m.cur, currencyDisplay: 'narrowSymbol' };
  $('o1').textContent = nf().format(s); $('o2').textContent = nf().format(p); $('o3').textContent = nf().format(d); $('o4').textContent = nf({ ...cur, minimumFractionDigits: m.step < 1 ? 2 : 0 }).format(x);
  $('money').textContent = nf({ ...cur, maximumFractionDigits: 0 }).format(s * p * d * x); $('kg').textContent = nf().format(Math.round((s * p * d) / 1000));
}
['r1', 'r2', 'r3', 'r4'].forEach((r) => { $(r).oninput = calc; });
$('take').addEventListener('click', () => { $('f-sites').value = $('r1').value; const kg = $('r2').value * sites() * .2; $('f-kg').value = Math.min(100, Math.max(1, Math.round(1 + 99 * Math.log(kg / 5) / Math.log(1e4)))); form.elements.per.value = 'day'; amounts(); }); // 200 g Pommes pro Portion
// Mengenregler im Formular: exponentiell, 5 kg bis 50 Tonnen pro Tag; 0 heisst «noch nicht angegeben»
const DAYS = { day: 1, week: 7, month: 30 };
function kilos() { const p = +$('f-kg').value; if (!p) return 0; const n = 5 * 1e4 ** ((p - 1) / 99) * DAYS[form.elements.per.value], s = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); return Math.round(n / s) * s; }
function amounts() {
  const g = $('f-kg'), n = kilos(), s = sites('f-sites'), t = T[lang], top = (r) => (+$(r).value === 100 ? '+' : ''), kg = n ? nf({ style: 'unit', unit: 'kilogram', maximumFractionDigits: 0 }).format(n).replace(/\d(?=\D*$)/, '$&' + top('f-kg')) : t.kh;
  $('o-sites').textContent = nf().format(s) + top('f-sites'); $('o-kg').textContent = kg; $('f-sites').setAttribute('aria-valuetext', $('o-sites').textContent); g.setAttribute('aria-valuetext', kg);
  g.setCustomValidity(n ? '' : t.kh); if (n) g.removeAttribute('aria-invalid');
}

/* Formular */
const fields = () => [...form.elements].filter((e) => e.name && e.name !== 'website' && (e.type !== 'radio' || e.checked));
const bad = (e) => !e.checkValidity() || (e.required && e.type !== 'checkbox' && !e.value.trim());
form.addEventListener('input', (e) => { amounts(); if (e.target.getAttribute('aria-invalid') && !bad(e.target)) e.target.removeAttribute('aria-invalid'); store.set('lead', JSON.stringify(fields().map((f) => [f.name, f.type === 'checkbox' ? f.checked : f.value]))); });
try { JSON.parse(store.get('lead') || '[]').forEach(([n, v]) => { const f = form.elements[n]; if (f && n !== 'country') f.type === 'checkbox' ? (f.checked = v) : (f.value = v); }); } catch { /* egal */ }
amounts();
form.addEventListener('submit', async (e) => {
  e.preventDefault(); const err = $('err'), wrong = fields().filter((f) => { const b = bad(f); b ? f.setAttribute('aria-invalid', 'true') : f.removeAttribute('aria-invalid'); return b; });
  err.hidden = !wrong.length; if (wrong.length) { err.textContent = T[lang].err; wrong[0].focus(); return; }
  const data = Object.fromEntries(new FormData(form)); data.sites = String(sites('f-sites')); data.kg = String(kilos()); delete data.sites_p; delete data.kg_p; data.market = id; data.lang = lang; data.consent = true;
  if (nosend) { delete data.website; $('payload').textContent = Object.entries(data).map(([k, v]) => `${k}: ${v}`).join('\n'); document.querySelector('.prev').hidden = false; all('.done>[data-t]').forEach((e) => { e.hidden = true; }); }
  else {
    const btn = form.querySelector('button'); btn.disabled = true;
    try { const r = await fetch(new URL('lead.php', base), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }); if (!r.ok) throw new Error(r.status); }
    catch { err.textContent = T[lang].fail; err.hidden = false; btn.disabled = false; return; }
  }
  form.hidden = true; $('done').hidden = false; $('done').focus(); store.set('lead', '[]');
});

/* Rahmen */
const nav = document.querySelector('.nav'), fl = document.querySelector('.float'), boom = $('boom'), free = all('.yours,.benefits,.fans,.steps');
const onScroll = () => { nav.classList.toggle('on', scrollY > 40); const r = boom.getBoundingClientRect(); boom.classList.toggle('foods', -r.top / Math.max(1, r.height - innerHeight) > .47); fl.classList.toggle('on', free.some((e) => { const f = e.getBoundingClientRect(); return f.top < innerHeight * .6 && f.bottom > innerHeight * .85; })); };
addEventListener('scroll', onScroll, { passive: true }); onScroll();
const vid = document.querySelector('video'); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) new IntersectionObserver(([x]) => (x.isIntersecting ? vid.play().catch(() => {}) : vid.pause()), { rootMargin: '200px' }).observe(vid);

// Untertitel in der Seitensprache; beim Sprachwechsel werden sie ausgetauscht
async function subs(v) {
  const l = lang; if (v.dataset.l === l) return; v.dataset.l = l; const tr = v._t ||= v.addTextTrack('subtitles', 'HärdöpfelGwürz', LOCALE[l].slice(0, 2)); tr.mode = 'showing';
  try { const d = (await (await fetch(`${base}subs/${l}.json`)).json())[v.dataset.v]; if (v.dataset.l !== l) return; [...(tr.cues || [])].forEach((c) => tr.removeCue(c)); d.forEach(([a, z, t]) => tr.addCue(new VTTCue(a, z, t))); }
  catch (e) { v.dataset.l = ''; console.warn('Untertitel nicht geladen', e); }
}
all('.vid').forEach((b) => b.addEventListener('click', () => {
  all('.vids video').forEach((v) => v.pause()); const v = document.createElement('video');
  Object.assign(v, { src: `${base}img/${b.dataset.v}.mp4`, poster: `${base}img/${b.dataset.v}.jpg`, controls: true, playsInline: true, autoplay: true }); b.replaceWith(v); v.dataset.v = b.dataset.v; subs(v); v.focus();
}));
const q = new URLSearchParams(location.search).get('lang'); if (q && T[q]) lang = q;
initSay(base);
range(); $('f-country').value = id === 'global' ? '' : countryName(id, lang); render();
try {
  api = await initScene({ canvas: $('gl'), base, slots: { hero: $('slot-hero'), turn: $('slot-turn'), boom: $('slot-boom'), boomTrack: boom }, tags: all('.tag'), onSide: (s) => { side = s; $('side').textContent = T[lang]['s' + s]; $('slot-turn').setAttribute('aria-label', `HärdöpfelGwürz. ${T[lang]['s' + s]}`); } });
  await api.setMarket(backMarket(), false); posters();
  $('shk').onclick = () => api.shake();
  $('prev').onclick = () => api.step(1); $('next').onclick = () => api.step(-1);
  $('slot-turn').addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') api.step(1); if (e.key === 'ArrowRight') api.step(-1); if (e.key === ' ') { e.preventDefault(); api.shake(); } });
  root.dataset.ready = 1;
} catch (e) { console.warn('3D nicht verfügbar', e); B.classList.add('no3d'); }
