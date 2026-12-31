// Baut dist/ (Hostpoint), dist-hidden/ (--hidden: Hostpoint, für Suchmaschinen gesperrt, Formular aktiv), dist-test/ (--test: ebenso gesperrt, Formular sendet nichts) oder dist-preview/ (--preview: private Vorschau, Formular sendet nichts).
import { build } from 'esbuild';
import { readdirSync, readFileSync as rd, writeFileSync as wr, mkdirSync, cpSync, rmSync } from 'node:fs';
import { TIMES, SUBS } from './src/subs.mjs';
import { MARKETS, T, LOCALE, text, esc, tableImg } from './src/text.mjs';
const preview = process.argv.includes('--preview'), test = process.argv.includes('--test'), hidden = process.argv.includes('--hidden'), out = preview ? 'dist-preview' : test ? 'dist-test' : hidden ? 'dist-hidden' : 'dist', ORIGIN = 'https://int.stedy.ch';
rmSync(out, { recursive: true, force: true }); mkdirSync(out);
await build({ entryPoints: ['src/app.js'], outfile: `${out}/app.js`, bundle: true, minify: true, format: 'esm', target: 'es2022' });
await build({ entryPoints: ['src/saypage.js'], outfile: `${out}/say.js`, bundle: true, minify: true, format: 'esm', target: 'es2022' });
cpSync('public', out, { recursive: true }); cpSync('src/style.css', `${out}/style.css`);
const tpl = rd('src/template.html', 'utf8'), url = (k) => `${ORIGIN}/${MARKETS[k].path ? MARKETS[k].path + '/' : ''}`;
const alts = Object.keys(MARKETS).map((k) => `<link rel="alternate" hreflang="${k === 'global' ? 'x-default' : LOCALE[MARKETS[k].lang].split('-')[0] + '-' + MARKETS[k].region}" href="${url(k)}">`).join('\n');
const LOGOS = readdirSync('public/img/p').sort(), VIDS = ['v11', 'v03', 'v09', 'v05', 'n02', 'n25', 'x06', 't05'];
const FANS = readdirSync('public/img/f').sort().map((_, i, a) => a[(i * 7) % a.length]); // Nur Bilder, auf denen HärdöpfelGwürz zu sehen ist (Vorgabe Valentin)
for (const [id, m] of Object.entries(MARKETS)) {
  if (preview && id !== 'br') continue; // Vorschau startet mit Brasilien, Länderwechsel im Browser
  const lang = m.lang, dir = preview ? '' : m.path, base = dir ? '../' : '';
  const v = { htmlLang: LOCALE[lang].split('-u-')[0], dir: lang === 'ar' ? 'rtl' : 'ltr', name: esc(T[lang].name), meta: esc(T[lang].meta), base, table: tableImg(id), market: id, lang, preview: preview ? 1 : 0, nosend: preview || test ? 1 : 0, nos: preview || test ? '<p class="w nos" data-t="nos"></p>' : '',
    head: preview ? '<meta name="robots" content="noindex">' : `${test || hidden ? '<meta name="robots" content="noindex, nofollow">\n' : ''}<link rel="canonical" href="${url(id)}">\n${alts}\n<meta property="og:title" content="${esc('HärdöpfelGwürz: ' + T[lang].name)}">\n<meta property="og:description" content="${esc(T[lang].meta)}">\n<meta property="og:image" content="${ORIGIN}/img/og.jpg">`,
    vids: VIDS.map((v, i) => `<li><button type="button" class="vid" data-v="${v}"><img src="${base}img/${v}.jpg" alt="" loading="lazy" width="720" height="405"><i aria-hidden="true"></i><span class="sr" data-t="play"></span></button><p data-t="v${i + 1}"></p></li>`).join(''),
    logos: LOGOS.map((f) => `<li><img src="${base}img/p/${f}" alt="${f.slice(4, -5).replace(/-/g, ' ')}" loading="lazy"></li>`).join(''),
    fans: FANS.map((f) => `<img src="${base}img/f/${f}" alt="" loading="lazy" width="240" height="434">`).join('') };
  const html = tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => v[k]).replace(/(data-t="(\w+)"[^>]*>)/g, (_, a, k) => a + text(k, id, lang));
  if (dir) mkdirSync(`${out}/${dir}`); wr(`${out}/${dir ? dir + '/' : ''}index.html`, html);
}
mkdirSync(`${out}/say`); wr(`${out}/say/index.html`, rd('src/say.html', 'utf8').replaceAll('{{base}}', '../').replace(/(data-t="(\w+)"[^>]*>)/g, (_, a, k) => a + text(k, 'global', 'en')));
const END = { v11: 83.5, v03: 104.7, v09: 64.9, v05: 29.8, n02: 10.8, n25: 17.7, x06: 11.5, t05: 15.6 }; mkdirSync(`${out}/subs`);
for (const l of Object.keys(SUBS)) wr(`${out}/subs/${l}.json`, JSON.stringify(Object.fromEntries(Object.entries(TIMES).map(([v, ts]) => [v, SUBS[l][v].split('|').map((t, i) => [ts[i], ts[i + 1] ?? END[v], t])]))));
if (!preview) cpSync('server', out, { recursive: true });
if (test) rmSync(`${out}/lead.php`);
if (test || hidden) { wr(`${out}/.htaccess`, rd('server/.htaccess', 'utf8').replace('<IfModule mod_headers.c>', '<IfModule mod_headers.c>\nHeader set X-Robots-Tag "noindex, nofollow"')); }
console.log('fertig:', out);
