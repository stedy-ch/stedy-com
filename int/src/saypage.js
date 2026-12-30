// Ziel des QR-Codes auf dem Rücketikett: Sprache nach dem Gerät, sonst Englisch
import { T, LOCALE, text } from './text.mjs'; import { initSay } from './say.mjs';
const NAMES = { en: 'English', de: 'Deutsch', pt: 'Português', nl: 'Nederlands', ru: 'Русский', zh: '中文', ar: 'العربية', th: 'ไทย' };
let lang = (navigator.languages || [navigator.language]).map((l) => l.slice(0, 2).toLowerCase()).find((l) => T[l]) || 'en'; const sel = document.getElementById('lang');
function render() { document.documentElement.lang = LOCALE[lang].split('-u-')[0]; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; document.querySelectorAll('[data-t]').forEach((e) => { e.innerHTML = text(e.dataset.t, 'global', lang); }); }
sel.replaceChildren(...Object.keys(T).map((l) => new Option(NAMES[l], l, l === lang, l === lang))); sel.onchange = () => { lang = sel.value; render(); };
render(); initSay(new URL(document.body.dataset.base, location.href).href);
