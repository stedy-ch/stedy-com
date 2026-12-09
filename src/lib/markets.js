import marketData from '../data/markets.json';
import products from '../data/products.json';
import en from '../i18n/en.json';
import ptbr from '../i18n/pt-br.json';

const dictionaries = { en, 'pt-br': ptbr };

export const markets = marketData.markets;
export const publishedMarkets = markets.filter((m) => m.published);

export function getMarket(code) {
  const m = markets.find((x) => x.code === code);
  if (!m) throw new Error(`Unbekannter Markt: ${code}`);
  return m;
}

export function t(code) {
  const d = dictionaries[code];
  if (!d) throw new Error(`Keine Übersetzung für ${code}`);
  return d;
}

/** Marktregel: liefert nur Produktgruppen, die der Markt zeigen darf. */
export function productsFor(code) {
  const scope = marketData.scopes[getMarket(code).scope];
  if (scope.productGroups.includes('*')) return products.groups;
  return products.groups.filter((g) => scope.productGroups.includes(g.id));
}

export function allowPurchase(code) {
  return marketData.scopes[getMarket(code).scope].allowPurchase;
}
