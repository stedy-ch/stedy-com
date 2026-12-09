// Erzeugt aus dist/ eine Vorschau mit relativen Pfaden (für die Freigabe-Ansicht als Artifact).
// Nicht für den Produktivbetrieb nötig.
import { readdirSync, statSync, readFileSync, writeFileSync, mkdirSync, cpSync, rmSync } from 'node:fs';
import { join, relative, dirname, posix } from 'node:path';
const src = 'dist', out = 'preview-export';
rmSync(out, { recursive: true, force: true });
cpSync(src, out, { recursive: true });
// Artifact-Hosting reserviert Namen mit «_»: _astro → assets
import { renameSync, existsSync } from 'node:fs';
if (existsSync(join(out, '_astro'))) renameSync(join(out, '_astro'), join(out, 'assets'));
const files = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? files(p) : [p]; });
for (const f of files(out).filter((f) => f.endsWith('.html'))) {
  const dir = dirname(relative(out, f)) || '.';
  const fix = (url) => {
    let [path, hash = ''] = url.split('#');
    if (path.endsWith('/')) path += 'index.html';
    let rel = posix.relative(dir === '.' ? '' : dir.split('\\').join('/'), path.slice(1));
    if (!rel) rel = 'index.html';
    return rel + (hash ? '#' + hash : '');
  };
  let html = readFileSync(f, 'utf8').replaceAll('/_astro/', '/assets/');
  html = html.replace(/(href|src)="(\/(?!\/)[^"]*)"/g, (_, a, u) => `${a}="${fix(u)}"`);
  if (!html.includes('claude:search')) html = html.replace('</title>', '</title><meta name="claude:search" content="Klickbare Website-Prototypen für stedy.com in drei Designrichtungen (Swiss Icon, Food Culture, World of Stedy) mit Schweizer Startseite, brasilianischer Produktseite und B2B-Einstieg. Enthält Händlerfinder-Demo und Kontaktformular mit Testdaten.">');
  writeFileSync(f, html);
}
console.log('ok', files(out).length, 'Dateien');
writeFileSync(join(out, 'index.html'), '<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>stedy.com Prototypen</title><meta name="claude:search" content="Einstieg zu den klickbaren stedy.com-Prototypen in drei Designrichtungen."><meta http-equiv="refresh" content="0; url=prototype/index.html"></head><body><a href="prototype/index.html">Zu den Prototypen</a></body></html>');
