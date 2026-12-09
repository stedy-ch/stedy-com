// Marktregel-Test (Masterbriefing Abschnitt 16 «Marktisolation»).
// Läuft gegen den fertigen Build in dist/: internationale Seiten dürfen nur HärdöpfelGwürz zeigen
// und keinen Kaufpfad enthalten. Unveröffentlichte Seiten müssen noindex sein.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const dist = new URL('../dist/', import.meta.url).pathname;
const products = JSON.parse(readFileSync(new URL('../src/data/products.json', import.meta.url)));

function htmlFiles(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? htmlFiles(p) : n.endsWith('.html') ? [p] : [];
  });
}
// Internationale Seiten: Prototyp-BR/B2B und später die echten Marktordner.
const intl = htmlFiles(dist).filter((f) => /\/(br|b2b|en|pt-br|de-de)\//.test(f.replace(dist, '/')));
const shopPatterns = [/sofein\.ch/i, /data-shop-transition/, /\/cart\b/i, /add to cart/i, /\bCHF\b/];

test('Build vorhanden', () => {
  assert.ok(existsSync(dist), 'dist/ fehlt – zuerst `npm run build` ausführen');
  assert.ok(intl.length > 0, 'keine internationalen Seiten gefunden');
});

for (const file of intl) {
  const rel = file.replace(dist, '/');
  const html = readFileSync(file, 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
  test(`${rel}: nur HärdöpfelGwürz`, () => {
    for (const name of products.forbiddenInternational) {
      // Navigation/Länderwechsel verlinkt auf CH, das ist erlaubt; Produktnamen dürfen nicht vorkommen.
      assert.ok(!html.includes(name), `verbotenes Produkt «${name}» gefunden`);
    }
  });
  test(`${rel}: kein Kaufpfad`, () => {
    const body = html.replace(/<nav[\s\S]*?<\/nav>/g, '').replace(/<details class="country"[\s\S]*?<\/details>/g, '');
    for (const re of shopPatterns) assert.ok(!re.test(body), `Kaufpfad-Muster ${re} gefunden`);
  });
}

test('Prototypen sind noindex', () => {
  for (const f of htmlFiles(join(dist, 'prototype'))) {
    assert.match(readFileSync(f, 'utf8'), /<meta name="robots" content="noindex/, f);
  }
});
