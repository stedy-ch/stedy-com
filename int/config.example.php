<?php
// Kopie als int-lead-config.php ZWEI EBENEN ÜBER dem Web-Ordner von int.stedy.ch ablegen, also über www/ (nie im Repo, nie im Web-Ordner).
return [
  'origins' => ['https://int.stedy.ch'],
  'from' => 'HärdöpfelGwürz <leads@example.com>',   // Absender bei Hostpoint, Domain mit SPF/DKIM
  'recipients' => [                                  // E-Mail-Adressen von Valentin eintragen
    'default' => 'service@stedy.ch',                 // Valentin, 30.12.2026: alle Länder; Land steht im Betreff
    // 'br' => 'br@stedy.com',                       // Luiz Cesar, erst wenn das Postfach eingerichtet ist
    // 'usa' => '', 'cn' => '', 'de' => '', 'dubai' => '', 'th' => '', 'ru' => '', 'nl' => '',
  ],
  'copy_all' => '',                                  // Kopie jeder Anfrage, sobald Länder eigene Adressen haben
  'data_dir' => __DIR__ . '/int-leads',              // leads.jsonl: alle Bewerbungen als Sicherung
  'grades' => [                                      // Einstufung: Filialen ODER Kilo Pommes pro Tag genügen
    'A' => ['sites' => 10, 'kg_day' => 100],         // sehr interessant
    'B' => ['sites' => 3, 'kg_day' => 25],           // interessant; alles darunter ist C
  ],
  'per_hour' => 8,
  'salt' => 'HIER-ZUFALL-EINSETZEN',
];
