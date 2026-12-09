# stedy.com

Markenplattform STEDY GLOBAL 2027. Spezifikation: Masterbriefing V4 (Projektordner).

## Befehle

```bash
npm install
npm run dev      # lokale Vorschau
npm run build    # statischer Build nach dist/
npm test         # Marktregel-Test gegen dist/ (nach build)
npm run check    # build + test
```

## Aufbau

- `src/data/markets.json` – Märkte, Sprache, Veröffentlichung, erlaubte Produktgruppen. Neuer Markt = neuer Eintrag + Übersetzung in `src/i18n/`.
- `src/data/products.json` – Produktgruppen; international nur `haerdoepfelgwuerz`.
- `src/data/facts.json` – Fakten mit Quelle; `status: bestätigen` = vor Livegang freigeben.
- `src/components/{a,b,c}` – drei Designrichtungen (A Swiss Icon, B Food Culture, C World of Stedy).
- `src/components/shared` – Kundenampel (Testdaten), Lead-Formular, Länderwechsel, Shop-Link.
- `/prototype/` – Übersicht der Prototypen (noindex).

## Regeln

- Nur Stedy-Originalbilder. Keine erfundenen Zahlen, Rezensionen oder Partner.
- Keine Zugangsdaten im Repository.
- Keine Änderungen an den Shopify-Shops aus diesem Repository.
