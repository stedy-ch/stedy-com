# int.stedy.ch – Lead-Seite HärdöpfelGwürz

Statische Seite mit 3D-Streuer (three.js), 8 Länder plus weltweite Startseite, und einem PHP-Endpunkt für Bewerbungen.

- `npm i && npm run build && npm test`: baut `dist/` für den Webserver. `npm run preview`: Variante, deren Formular nichts sendet.
- Texte, Länder, Status und Beträge: `src/i18n.mjs`. Neue Schriftzeichen in ru/ar/zh/th: danach `fonts.sh` ausführen.
- 3D und Rückseiten-Etikett: `src/scene.js`. Ablauf der Seite, Rechner, Formular: `src/app.js`.

## Auf Hostpoint legen
1. Subdomain int.stedy.ch mit eigenem Web-Ordner anlegen, SSL einschalten, PHP 8.1 oder neuer.
2. Inhalt von `dist/` in den Web-Ordner kopieren (inklusive `.htaccess`).
3. `config.example.php` als `int-lead-config.php` eine Ebene über dem Web-Ordner ablegen, Adressen und `salt` eintragen.
4. Formular einmal mit einer Testbewerbung prüfen. Alle Bewerbungen liegen zusätzlich in `int-leads/leads.jsonl` neben der Konfiguration.
