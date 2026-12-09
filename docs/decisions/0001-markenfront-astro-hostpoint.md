# 0001 – Markenfront als statische Astro-Site auf Hostpoint

Datum: 9.12.2026 · Status: vorgeschlagen (Abnahme durch Stedy offen)

**Kontext:** Ende Januar 2027 gehen Global (EN) und Brasilien (PT-BR) live, ohne Kaufpfad. Die Shops (sofein.ch, b2b.stedy.ch) müssen updatefähige Standard-Shopify-Shops bleiben (Masterbriefing 0.1).

**Entscheid:** Astro (statisch) + Git-basiertes CMS, Build über GitHub Actions, Hosting Hostpoint, Leads über PHP-Endpunkt → Pipedrive. Shop-Übergang nur per Link auf den nativen Shop.

**Verworfen:** Webflow (Anbieterbindung, Länderlogik schwer testbar, Formular nur via Zusatzdienst), Shopify-Theme-Seiten (verstösst gegen 0.1), Headless/Hydrogen (unnötig ohne internationalen Kaufpfad).

**Folgen:** Shop-Updates lösen keine Arbeit an der Markenfront aus und umgekehrt. Marktregel ist als automatischer Test im Build abgesichert (`npm test`).
