# int.stedy.ch – Lead-Seite HärdöpfelGwürz

Statische Seite mit 3D-Streuer (three.js), 8 Länder plus weltweite Startseite, und einem PHP-Endpunkt für Bewerbungen.

- `npm i && npm run build && npm test`: baut `dist/` für den Webserver. `npm run preview`: Variante, deren Formular nichts sendet.
- Texte, Länder, Status und Beträge: `src/i18n.mjs`. Neue Schriftzeichen in ru/ar/zh/th: danach `fonts.sh` ausführen.
- 3D und Rückseiten-Etikett: `src/scene.js`. Ablauf der Seite, Rechner, Formular: `src/app.js`.

## Auf Hostpoint legen
1. Subdomain int.stedy.ch mit eigenem Web-Ordner anlegen, SSL einschalten, PHP 8.1 oder neuer.
2. Inhalt von `dist/` in den Web-Ordner kopieren (inklusive `.htaccess`).
3. `config.example.php` als `int-lead-config.php` zwei Ebenen über dem Web-Ordner (über `www/`) ablegen, Adressen und `salt` eintragen.
4. Formular einmal mit einer Testbewerbung prüfen. Alle Bewerbungen liegen zusätzlich in `int-leads/leads.jsonl` neben der Konfiguration.

Online steht `npm run build -- --hidden` (`dist-hidden/`): Formular aktiv, für Suchmaschinen gesperrt. Alle Anfragen gehen an service@stedy.ch, der Betreff beginnt mit dem Land. br@stedy.com ist noch nicht eingerichtet.

## Untertitel
`src/subs.mjs`, 8 Videos in 8 Sprachen. v11 und v09 sind mit den Untertiteln auf vorschau.stedy.ch/v15/fans.html abgeglichen; n02, n25, x06, t05 stammen von dort (t05 ab 0:06 geschnitten). v03 und v05: sinngemäss nach automatischer Mundart-Abschrift. Bitte im Original anhören:
- v11 Studentin: 0:36 (ein Satz zu PET weggelassen), 1:01 bis 1:24 (Rückmeldungen der Bekannten).
- v03 Kanada: 0:32 «ein Gewürz», 0:40 «raffle», 1:09 und 1:15 bis 1:28 (Vergleich mit herkömmlichen Gewürzen).
- v05 Kinder: 0:14 «kocht es sich schneller», 0:26 letzter Satz.

## QR-Code und Aussprache
`public/img/qr.svg` führt auf `https://int.stedy.ch/say` (Seite `say/`, Sprache nach dem Gerät). Diese Adresse muss für immer bestehen bleiben, sobald Etiketten gedruckt sind. Vor dem Druck festlegen und Probedruck scannen.
Die Stimmen `img/say-*.mp3` sind Ausschnitte aus den Fan-Filmen x06, x04, n25 (gemessene Schnittstellen in `src/say.mjs`), bitte anhören.

## Fan-Wand
`public/img/f/` enthält 48 Ausschnitte im Umriss des Original-Streuers von der Fan-Wand auf vorschau.stedy.ch/v15. Nur Bilder mit HärdöpfelGwürz.

Foto Luiz Cesar: `public/img/luiz.jpg` (vorläufig, quadratisch, 480 px). Zum Austauschen nur diese Datei ersetzen und neu bauen.

Einstufung der Bewerbungen (nur in Mail und `leads.jsonl`, nie auf der Seite): Grenzen für A und B in der Konfiguration unter `grades`. Kein Text der Seite darf einen Streuer versprechen (brasilianisches CDC, Art. 30 und 35); ein Test prüft auf «gratis» in allen Sprachen.
