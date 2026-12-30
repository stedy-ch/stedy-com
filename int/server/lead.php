<?php
// Nimmt Bewerbungen der Lead-Seite entgegen: prüfen, speichern, Mail an die zuständige Person.
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
function out(int $code, array $body): never { http_response_code($code); echo json_encode($body); exit; }

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') out(405, ['error' => 'method']);
// Konfiguration liegt ausserhalb des Web-Ordners; Pfad per LEAD_CONFIG änderbar.
$cfgFile = getenv('LEAD_CONFIG') ?: dirname(__DIR__, 2) . '/int-lead-config.php';
if (!is_file($cfgFile)) { error_log('lead.php: Konfiguration fehlt'); out(503, ['error' => 'config']); }
$cfg = require $cfgFile;

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '' && !in_array($origin, $cfg['origins'], true)) out(403, ['error' => 'origin']);
$raw = file_get_contents('php://input', false, null, 0, 20001);
if ($raw === false || strlen($raw) > 20000) out(413, ['error' => 'size']);
$in = json_decode($raw, true);
if (!is_array($in)) out(400, ['error' => 'json']);
if (trim((string)($in['website'] ?? '')) !== '') out(200, ['ok' => true]); // Honigtopf: Bot merkt nichts

$max = ['company' => 120, 'type' => 60, 'sites' => 6, 'kg' => 8, 'per' => 5, 'name' => 120, 'role' => 120, 'email' => 160, 'phone' => 60, 'city' => 120, 'country' => 80, 'message' => 2000, 'market' => 10, 'lang' => 5];
$d = [];
foreach ($max as $k => $n) {
  $v = $in[$k] ?? ''; if (!is_scalar($v)) out(422, ['error' => $k]);
  $v = trim((string)$v); if (!mb_check_encoding($v, 'UTF-8')) out(422, ['error' => $k]);
  $v = preg_replace($k === 'message' ? '/[^\P{C}\n]/u' : '/\p{C}/u', $k === 'message' ? '' : ' ', $v);
  if (mb_strlen($v) > $n) out(422, ['error' => $k]);
  $d[$k] = $v;
}
foreach (['company', 'name', 'phone', 'city', 'country'] as $k) if ($d[$k] === '') out(422, ['error' => $k]);
if (!filter_var($d['email'], FILTER_VALIDATE_EMAIL)) out(422, ['error' => 'email']);
foreach (['sites', 'kg'] as $k) if (!ctype_digit($d[$k]) || (int)$d[$k] < 1) out(422, ['error' => $k]);
$days = ['day' => 1, 'week' => 7, 'month' => 30]; if (!isset($days[$d['per']])) out(422, ['error' => 'per']);
if (($in['consent'] ?? false) !== true) out(422, ['error' => 'consent']);
if (!in_array($d['market'], ['global', 'br', 'usa', 'cn', 'de', 'dubai', 'th', 'ru', 'nl'], true)) $d['market'] = 'global';

$dir = $cfg['data_dir'];
if (!is_dir($dir) && !mkdir($dir, 0700, true)) { error_log('lead.php: Datenordner fehlt'); out(500, ['error' => 'store']); }

// Höchstens N Bewerbungen pro Stunde und Absender; gespeichert wird nur ein gesalzener Hash.
$key = hash_hmac('sha256', $_SERVER['REMOTE_ADDR'] ?? '', $cfg['salt']); $now = time();
$fh = fopen("$dir/rate.json", 'c+'); if (!$fh) out(500, ['error' => 'store']);
flock($fh, LOCK_EX); $rate = json_decode(stream_get_contents($fh) ?: '[]', true) ?: [];
foreach ($rate as $k => $t) { $rate[$k] = array_values(array_filter($t, fn($x) => $x > $now - 3600)); if (!$rate[$k]) unset($rate[$k]); }
$blocked = count($rate[$key] ?? []) >= $cfg['per_hour']; if (!$blocked) $rate[$key][] = $now;
ftruncate($fh, 0); rewind($fh); fwrite($fh, json_encode($rate)); flock($fh, LOCK_UN); fclose($fh);
if ($blocked) out(429, ['error' => 'rate']);

// Zuerst speichern, damit bei Mail-Problemen kein Lead verloren geht.
// Einstufung nur für Stedy: A, sobald Filialen ODER Kilo pro Tag die Grenze erreichen, sonst B, sonst C.
$kgDay = (int)round((int)$d['kg'] / $days[$d['per']]); $grade = 'C';
foreach (($cfg['grades'] ?? []) + ['A' => ['sites' => 10, 'kg_day' => 100], 'B' => ['sites' => 3, 'kg_day' => 25]] as $g => $min) if ((int)$d['sites'] >= $min['sites'] || $kgDay >= $min['kg_day']) { if ($g < $grade) $grade = $g; }
$row = ['time' => gmdate('c'), 'grade' => $grade, 'kg_day' => $kgDay] + $d;
if (file_put_contents("$dir/leads.jsonl", json_encode($row, JSON_UNESCAPED_UNICODE) . "\n", FILE_APPEND | LOCK_EX) === false) out(500, ['error' => 'store']);

// Kopie an die Zentrale (copy_all), damit nichts verloren geht, wenn ein Länderpostfach noch fehlt.
$to = implode(', ', array_unique(array_filter([$cfg['recipients'][$d['market']] ?? $cfg['recipients']['default'], $cfg['copy_all'] ?? ''])));
$one = fn(string $s): string => str_replace(["\r", "\n"], ' ', $s);
// Betreff beginnt immer mit dem Land auf Englisch (Wunsch Valentin: «brazil»), damit sich im Postfach danach filtern lässt.
$land = ['br' => 'brazil', 'usa' => 'usa', 'cn' => 'china', 'de' => 'germany', 'dubai' => 'dubai', 'th' => 'thailand', 'ru' => 'russia', 'nl' => 'netherlands', 'global' => 'global'][$d['market']];
$subject = mb_encode_mimeheader($one("$land | $grade | {$d['company']}"), 'UTF-8');
$labels = ['company' => 'Firma', 'type' => 'Betrieb', 'sites' => 'Filialen', 'kg' => 'Kilo Pommes', 'per' => 'Zeitraum', 'name' => 'Name', 'role' => 'Funktion', 'email' => 'E-Mail', 'phone' => 'Telefon', 'city' => 'Ort', 'country' => 'Land', 'message' => 'Nachricht', 'market' => 'Länderseite', 'lang' => 'Sprache'];
$d['per'] = ['day' => 'pro Tag', 'week' => 'pro Woche', 'month' => 'pro Monat'][$d['per']];
$text = "Neue Bewerbung als Partnerbetrieb HärdöpfelGwürz\nEinstufung: $grade (" . ['A' => 'sehr interessant', 'B' => 'interessant', 'C' => 'klein'][$grade] . ")\nRund $kgDay kg Pommes pro Tag, das wären etwa " . number_format($kgDay * 1.5, 0, '.', "'") . " kg Gewürz pro Jahr (1 g auf 200 g Pommes, 300 Tage)\nEs wurde noch kein Streuer zugesagt.\n\n"; foreach ($labels as $k => $l) $text .= "$l: {$d[$k]}\n";
if ($to) {
  // Absender auch im Umschlag setzen: stedy.ch hat DMARC «reject», ohne -f würde Google die Mail abweisen.
  $adr = preg_match('/<([^<>]+)>/', $cfg['from'], $mm) ? $mm[1] : $cfg['from']; $env = filter_var($adr, FILTER_VALIDATE_EMAIL) ? "-f$adr" : '';
  $sent = mail($to, $subject, $text, ['From' => $cfg['from'], 'Reply-To' => $d['email'], 'Content-Type' => 'text/plain; charset=utf-8', 'Content-Transfer-Encoding' => '8bit'], $env);
  if (!$sent) error_log('lead.php: Mail nicht versendet, Lead ist gespeichert');
} else error_log('lead.php: keine Empfängeradresse für ' . $d['market']);
out(200, ['ok' => true]);
