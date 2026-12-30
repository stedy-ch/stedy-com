import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync as rd, mkdtempSync, writeFileSync, existsSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { spawn } from 'node:child_process';
import { TIMES, SUBS } from '../src/subs.mjs';
import { MARKETS, T, text } from '../src/text.mjs';

test('alle Sprachen haben alle Texte, ohne offene Platzhalter', () => {
  const keys = Object.keys(T.en).sort();
  for (const l of Object.keys(T)) { assert.deepEqual(Object.keys(T[l]).sort(), keys, l); assert.equal(T[l].o.length, 6); assert.equal(T[l].label.split('|').length, 2); }
  for (const [id, m] of Object.entries(MARKETS)) for (const l of new Set([m.lang, 'en', 'de'])) for (const k of keys) if (k !== 'o') assert.doesNotMatch(text(k, id, l), /[{}]|undefined/, `${id} ${l} ${k}`);
});
test('Untertitel sind in jeder Sprache vollständig', () => {
  assert.deepEqual(Object.keys(SUBS).sort(), Object.keys(T).sort());
  for (const l of Object.keys(SUBS)) for (const v of Object.keys(TIMES)) { const c = JSON.parse(rd(`dist/subs/${l}.json`, 'utf8'))[v]; assert.equal(c.length, TIMES[v].length, l + v); for (const [a, z, t] of c) assert.ok(z > a && t.trim(), `${l} ${v} ${a}`); }
});
test('jede Länderseite ist fertig gebaut', () => {
  for (const [id, m] of Object.entries(MARKETS)) {
    const h = rd(`dist/${m.path ? m.path + '/' : ''}index.html`, 'utf8');
    assert.match(h, new RegExp(`data-market="${id}"`)); assert.doesNotMatch(h, /\{\{|undefined/); assert.equal((h.match(/hreflang=/g) || []).length, 9);
    for (const [, src] of h.matchAll(/(?:src|poster)="(?:\.\.\/)?((?:img|fonts)\/[^"]+|app\.js)"/g)) assert.ok(existsSync('dist/' + src), src);
  }
  assert.ok(existsSync('dist/img/og.jpg')); assert.ok(!existsSync('dist/config.example.php'));
});
test('kein Gratis-Versprechen auf der Seite', () => {
  const re = { en: /free (shaker|of charge)|for free|gift/i, de: /gratis|geschenk|kostenlos/i, pt: /gr[aá]tis|presente|gratuit|brinde/i, nl: /gratis|cadeau/i, ru: /бесплатн|подар/i, zh: /免费|赠/, ar: /مجان|هدية/, th: /ฟรี(?!ส)/ };
  for (const l of Object.keys(T)) for (const k of Object.keys(T.en)) assert.doesNotMatch(String(T[l][k]), re[l], l + ' ' + k);
});
test('Formular-Endpunkt prüft, speichert und bremst', async (t) => {
  const dir = mkdtempSync(tmpdir() + '/lead-'), cfg = dir + '/c.php';
  writeFileSync(cfg, `<?php return ['origins'=>['https://int.stedy.ch'],'from'=>'a@example.com','recipients'=>['default'=>'team@example.com','br'=>'br@example.com'],'copy_all'=>'zentrale@example.com','data_dir'=>'${dir}/d','per_hour'=>2,'salt'=>'x'];`);
  writeFileSync(dir + '/mail.sh', `#!/bin/sh\ncat >> ${dir}/mail.txt\n`, { mode: 0o755 });
  const p = spawn('php', ['-d', `sendmail_path=${dir}/mail.sh`, '-S', '127.0.0.1:8199', '-t', 'server'], { env: { ...process.env, LEAD_CONFIG: cfg }, stdio: 'ignore' }); t.after(() => p.kill());
  const post = (b, h = {}) => fetch('http://127.0.0.1:8199/lead.php', { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: typeof b === 'string' ? b : JSON.stringify(b) });
  for (let i = 0; i < 40; i++) { try { await fetch('http://127.0.0.1:8199/lead.php'); break; } catch { await new Promise((r) => setTimeout(r, 100)); } }
  const ok = { company: 'Burger São\r\nBcc: x@example.com', type: 'Burger chain', sites: '12', kg: '4200', per: 'week', name: 'Ana', role: '', email: 'ana@example.com', phone: '+55 11', city: 'São Paulo', country: 'Brasil', message: 'Olá\nTudo', market: 'br', lang: 'pt', consent: true };
  assert.equal((await fetch('http://127.0.0.1:8199/lead.php')).status, 405);
  assert.equal((await post('kaputt')).status, 400); assert.equal((await post(ok, { Origin: 'https://boese.example' })).status, 403);
  for (const bad of [{ email: 'x' }, { company: ' ' }, { sites: '0' }, { kg: '-1' }, { kg: '0' }, { per: 'year' }, { consent: false }, { message: 'x'.repeat(2001) }, { name: ['a'] }]) assert.equal((await post({ ...ok, ...bad })).status, 422, JSON.stringify(bad).slice(0, 40));
  assert.equal((await post({ ...ok, website: 'spam' })).status, 200); assert.ok(!existsSync(dir + '/d/leads.jsonl'), 'Bot nicht gespeichert');
  assert.equal((await post(ok)).status, 200); assert.equal((await post({ ...ok, market: 'nl' })).status, 200); assert.equal((await post(ok)).status, 429);
  const rows = rd(dir + '/d/leads.jsonl', 'utf8').trim().split('\n').map(JSON.parse); assert.equal(rows.length, 2); assert.equal(rows[0].message, 'Olá\nTudo'); assert.equal(rows[0].grade, 'A'); assert.equal(rows[0].kg_day, 600);
  const mail = rd(dir + '/mail.txt', 'utf8'); assert.match(mail, /To: br@example.com, zentrale@example.com/); assert.match(mail, /To: team@example.com, zentrale@example.com/); assert.doesNotMatch(mail, /^Bcc:/m); assert.match(mail, /^Subject: brazil \| A \| /m, 'Betreff beginnt mit brazil');
});
