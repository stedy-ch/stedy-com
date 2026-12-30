<?php
// Kopie als int-lead-config.php EINE EBENE ÜBER dem Web-Ordner von int.stedy.ch ablegen (nie im Repo, nie im Web-Ordner).
return [
  'origins' => ['https://int.stedy.ch'],
  'from' => 'HärdöpfelGwürz <leads@example.com>',   // Absender bei Hostpoint, Domain mit SPF/DKIM
  'recipients' => [                                  // E-Mail-Adressen von Valentin eintragen
    'default' => '',
    'br' => 'br@stedy.com',                          // Luiz Cesar, São Paulo
    // 'usa' => '', 'cn' => '', 'de' => '', 'dubai' => '', 'th' => '', 'ru' => '', 'nl' => '',
  ],
  'copy_all' => '',                                  // Kopie jeder Anfrage. PFLICHT, solange br@stedy.com noch nicht eingerichtet ist
  'data_dir' => __DIR__ . '/int-leads',              // leads.jsonl: alle Bewerbungen als Sicherung
  'grades' => [                                      // Einstufung: Filialen ODER Kilo Pommes pro Tag genügen
    'A' => ['sites' => 10, 'kg_day' => 100],         // sehr interessant
    'B' => ['sites' => 3, 'kg_day' => 25],           // interessant; alles darunter ist C
  ],
  'per_hour' => 8,
  'salt' => 'HIER-ZUFALL-EINSETZEN',
];
