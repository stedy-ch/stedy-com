# Architekturentscheid stedy.com – Etappe Global + Brasilien (Entwurf 9.12.2026)

Status: Empfehlung von Claude gemäss Masterbriefing Abschnitt 0.1. Noch nicht technisch nachgewiesen (Testumgebung folgt nach GitHub-Zugang).

## Empfehlung

**stedy.com wird eine eigenständige Markenplattform, getrennt von den Shopify-Shops.**

| Baustein | Wahl | Begründung |
|---|---|---|
| Frontend | Astro (statische Seiten) | Schnell, beste SEO-Grundlage, eingebautes Länder-/Sprach-Routing, keine Server-Wartung |
| Inhalte pflegen | Git-basiertes CMS (Sveltia/Decap CMS) unter stedy.com/admin | Stedy pflegt Texte, Bilder, Länder und Fakten im Browser ohne Code; alle Änderungen versioniert |
| Hosting | Hostpoint (statisch + PHP) | Bevorzugt laut Briefing, Domain liegt schon dort, tiefe Kosten |
| Build & Deploy | GitHub-Repository von Stedy + GitHub Actions → Hostpoint | Jede Änderung nachvollziehbar, Rollback per Klick, keine Abhängigkeit von Claude |
| Leads | Formular → kleiner PHP-Endpunkt auf Hostpoint → Pipedrive API (Person/Organisation + Lead) | Eigene Gestaltung, Spam-Schutz, Warteschlange in MySQL bei Pipedrive-Ausfall, Kopie per E-Mail |
| Shop (später, Etappe CH) | sofein.ch-Shopify bleibt nativer Standard-Shop, künftig unter shop.stedy.com | Shop bleibt updatefähig; keine Theme-Programmierung; Kauf-CTA verlinkt direkt aufs Produkt |

**Ausdrücklich nicht:** kein Headless-Checkout, keine Reverse-Proxy-Tricks, keine Änderungen an b2b.stedy.ch oder sofein.ch für den Januar-Launch.

## Intern geprüfte Alternativen

1. **Webflow (wie heute stedy.ch):** visuell pflegbar, Lokalisierung ca. 9 USD/Monat pro Sprache. Nachteile: Hosting nicht bei Hostpoint, Formular-Anbindung an Pipedrive nur über Zusatzdienst (Zapier/Make), Länderlogik (CH-Sortiment vs. nur HärdöpfelGwürz) schwer testbar, Abhängigkeit vom Anbieter. Bleibt Fallback, falls Stedy unbedingt im Webflow-Designer arbeiten will.
2. **Alles in Shopify (Theme-Seiten):** würde Markenseiten an den Shop koppeln und Theme-Anpassungen erfordern → widerspricht 0.1.
3. **Hydrogen/Headless:** unnötig, da international kein Kaufpfad.

## Sitemap Etappe 1 (Launch Ende Januar 2027)

```
/                     → vorerst Weiterleitung/Länderwahl (CH-Startseite folgt in Etappe 2)
/en/                  Global (Englisch) – The Taste of Switzerland
/en/story/            Familien- und Markengeschichte
/en/haerdoepfelgwuerz/ Das Produkt: Herkunft, Zutaten, Anwendungen, Packshots
/en/partners/         Für Distributoren, Importeure, Gastronomie, Retail
/en/travel-retail/    Travel Retail & Duty Free
/en/contact/          Lead-Formular (Segmentwahl)
/pt-br/               Brasilien – O sabor da Suíça
/pt-br/historia/  /pt-br/haerdoepfelgwuerz/  /pt-br/parceiros/  /pt-br/contato/
/en/privacy/ /pt-br/privacidade/ /impressum/
```
Vorbereitet, aber nicht indexiert: /de-de/ (Deutschland), /de-ch/ (Schweiz).

## Marktregel (testbar)

- Jeder Markt ist ein Eintrag in `markets.json`: Code, Sprache, Claim, sichtbare Produkte, Lead-Routing, `published`.
- International (`en`, `pt-br`, `de-de`): Produktliste = **nur HärdöpfelGwürz** (SKU-Gruppe 1316x). Kein Preis, kein Warenkorb, kein Shop-Link.
- Schweiz (`de-ch`, später): volles freigegebenes Sortiment, Kauf-CTA → nativer Shop.
- Unveröffentlichte Märkte: `noindex`, nicht in Sitemap, nicht im Länderwechsler.
- Automatischer Test bricht den Build ab, wenn eine internationale Seite ein anderes Produkt oder einen Kauflink enthält.
- Neuer Markt = neuer Eintrag + Übersetzungen, kein neuer Code.

## Lead-Ablauf

Formular (Segment, Firma, Land, Name, E-Mail, Telefon, Nachricht, Einwilligung) → Honeypot + Rate-Limit → MySQL-Warteschlange → Pipedrive: Organisation suchen/anlegen, Person suchen/anlegen, Lead mit Label (Distributor, Gastro, Retail, Travel Retail) und Quelle «stedy.com/<markt>» → Bestätigungsmail an Absender, Kopie an Stedy. Bei Fehler: erneuter Versuch per Cron, Alarm-Mail.

## Benötigt von Stedy

1. GitHub-Konto verbinden; ich lege ein privates Repository «stedy-com» an (Besitz Stedy).
2. Hostpoint: Webhosting-Paket mit SFTP/SSH, PHP, MySQL für stedy.com (Bestätigung, welches Paket; Zugang erst für die Testumgebung).
3. Pipedrive: API-Token (später, über sicheren Weg, nie im Chat).
