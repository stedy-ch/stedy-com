// Gemeinsame Textlogik für Build (SEO-HTML) und Browser (Länderwechsel ohne Neuladen).
import { MARKETS, T, OFFER, DUBAI, LOCALE } from './i18n.mjs';
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export function countryName(id, lang) {
  if (id === 'global') return T[lang].other; if (id === 'dubai') return DUBAI[lang];
  return new Intl.DisplayNames([lang === 'pt' ? 'pt-BR' : lang === 'zh' ? 'zh-CN' : lang], { type: 'region' }).of(MARKETS[id].region);
}
// Liefert fertiges HTML für einen Textschlüssel
export function text(key, id, lang) {
  const m = MARKETS[id], t = T[lang];
  if (key === 'label') return t.label.split('|').map((l) => `<span>${esc(l)}</span>`).join(' ');
  if (/^pr\d$/.test(key)) return esc(t.pr.split('|')[key[2]]);
  if (key === 'status') key = m.status;
  const offer = lang === 'ar' ? `\u2066${OFFER}\u2069` : OFFER;
  const n = (v) => new Intl.NumberFormat(LOCALE[lang]).format(v), km = n(m.km);
  return esc(t[key].replace('{v}', offer).replace('{km}', km).replace('{a}', n(1000)).replace('{b}', n(250000)).replace('{from}', m.from[lang] || m.from.en).replace('{p}', m.place[lang] || (id === 'br' || id === 'usa' ? m.place.en : countryName(id, lang))));
}
export { MARKETS, T, LOCALE };
// Tischbild: Bier, Caipirinha und Spritz; Dubai ohne Alkohol (Vorgabe Valentin 31.12.2026: nicht alle trinken Wasser)
export const tableImg = (id) => (id === 'dubai' ? 'table-dubai.jpg' : 'table-bar.jpg');
