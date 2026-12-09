# Ist-Aufnahme Stedy Global 2027 (Stand 9.12.2026)

Status: Schritt 1 des Wochenplans. Quellen: Shopify-Connector (Admin API, nur lesend) und öffentlicher Abruf der Websites.

## 1. Domains

| Domain | Befund |
|---|---|
| www.stedy.com | 302-Weiterleitung auf www.stedy.ch (temporär, nicht 301) |
| www.stedy.ch | Markenwebsite, vermutlich Webflow (Bilder über website-files.com). Nur Deutsch, EN-Hinweis «Stedy International». Alle Shop-Links führen zu sofein.ch |
| www.sofein.ch | B2C-Shop auf Shopify, nur Deutsch/CHF, 72 Produkte, GTM-TM8RLSM, Bewertungen 4.91 Sterne (App unbekannt), Zahlungsarten TWINT, Shop Pay, PayPal, Klarna, Apple/Google Pay |
| b2b.stedy.ch | B2B-Shop auf Shopify («Onlineshop für Profis») – **das ist der Shop, mit dem der Connector verbunden ist**, nicht sofein.ch |

## 2. Verbundener Shopify-Shop (b2b.stedy.ch)

- Tarif: Grow (kein Shopify Plus). Ein Markt: Schweiz. Sprache: nur de.
- 52 Produkte, 16 Kollektionen, 1 aktiver Standort («B2B Stedy CH - Schöni Tran.»).
- Theme live: «Prestige Live - WPD_BDR» (Prestige aus dem Theme Store, zuletzt geändert 29.11.2026). Daneben 9 unveröffentlichte Kopien/Backups; eine davon ohne Theme-Store-Bezug (individuell angepasst).
- HärdöpfelGwürz im Shop: SKU 13161 (300 g), 13167 (920 g), 131621 (90 g); Chips SKU 60101/6010.

### Installierte Apps (22)
- **ERP/SAP-Anbindung:** SevData XChangeHub (ACIN AG), Stedy Prod - XHC (SevData), Shopify - Alumio → wahrscheinlich die SAP-Schnittstelle; relevant für die Kundenampel.
- **B2B:** Wholesale Pricing B2B, Wholesale Lock, C:Hub Customer Accounts, Swiss Invoice, Hide & Sort Payments
- **Marketing/Mail:** ActiveCampaign, Orderly Emails, Messaging, Canva Connect
- **Shopify-eigen:** Flow, Bundles, Search & Discovery, Translate & Adapt
- **Weitere:** Section Store, PX Trust Badges, Redirect Hero, Order Printer Pro, Duplify, Claude Connector

## 3. Folgerungen für Ende Januar (Global + Brasilien)

1. Die Global- und BR-Seite braucht **keinen Kaufpfad**. Sie kann unabhängig von beiden Shops gebaut werden; die Shops bleiben unberührt (erfüllt Abschnitt 0.1).
2. stedy.com leitet heute nur temporär weiter. Für den Launch müssen wir die Domain-Verwaltung von stedy.com kennen (Registrar/DNS).
3. Die SAP-Anbindung läuft offenbar über SevData/Alumio. Für den späteren Händlerfinder ist das der Ansatzpunkt; für Januar nicht kritisch.
4. Leads aus BR/Global: ActiveCampaign ist bereits im Einsatz und wäre ein naheliegendes Ziel für die Lead-Inbox (prüfen).

## 4. Offene Zugänge

- sofein.ch-Shop (B2C): Connector oder Mitarbeiterzugang, für Produktdaten und spätere Migration.
- Domain/DNS stedy.com und stedy.ch (Hostpoint?).
- Webflow-Projekt stedy.ch (Inhalte, Texte, Bilder).
- ActiveCampaign (Lead-Ziel), Google Search Console/Ads (Baseline).

## 5. Bildmaterial (ergänzt 9.12.2026, 15:10)

Quellen: Nextcloud «Stedy_Grafik» und NAS «Grafiken Fotos» (rund 31'800 Dateien, Inventar vorhanden in `_Content-Projekt/inventar.csv`).

| Quelle | Inhalt | Eignung für Global/BR |
|---|---|---|
| Stedy_Grafik/2025 Produktbilder | Aktuelle Packshots, freigestellt, alle HärdöpfelGwürz-Grössen und -Schärfen | Sehr gut, sofort nutzbar |
| Stedy_Grafik/Logo | Logo 2022, Claims «eifach es Gwürz besser!», «schneller feiner kochen!» (AI/EPS/PNG) | Gut; internationaler Claim fehlt noch |
| Stedy Hero Day Shooting (2019) | Profi-Shooting, ca. 200 TIFs, auch mit Models | Stärkste Stimmungsbilder; Nutzungsrechte und Personen prüfen |
| Fotos/Anwendungen, Fotos/Produkte, sofein.ch | Anwendungen, Pommes, Gewürzhäufchen, ältere Produktfotos | Teilweise; meist 2005–2015, alte Etiketten |
| Stockexpert, _gekaufte Fotos | Gekaufte Stockbilder | Nur mit geklärter Lizenz |
| KI FOTOS und BILDer | KI-generiert | Nicht als echte Bilder verwenden |

Lücken: aktuelle Bilder aus der Produktion in Weinfelden, Familie/Team heute, Bilder mit Bezug zu Brasilien.
