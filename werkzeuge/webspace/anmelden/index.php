<?php
// ANMELDUNG der Spieleseite: einmal das gemeinsame Passwort, danach bleibt das Gerät angemeldet.
// Gespeichert werden je Gerät nur ein Zufallskennzeichen und der Tag der Anmeldung, dazu die Uhrzeiten falscher
// Versuche (höchstens eine Stunde nach dem letzten Aufruf). Keine Namen, keine IP-Adressen, keine Protokolle.
// Das Passwort steht nur als Prüfwert in daten/passwort.php; das schreibt "Spieleseite einrichten" auf dem PC des Betreibers.
ini_set('display_errors', '0');
ini_set('log_errors', '0');

const DATEN = __DIR__ . '/daten';
const GERAETE = DATEN . '/geraete';
const KOPF = "<?php exit; ?>\n";
const KEKS = '__Host-spiele';
const TAGE = 400;            // länger erlauben Browser nicht
const FALSCH_FENSTER = 3600; // Sekunden
const FALSCH_HOECHSTENS = 30; // falsche Versuche je Stunde, alle Geräte zusammen
const GERAETE_HOECHSTENS = 2000;

header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow');
header('Referrer-Policy: same-origin');
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; manifest-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");

function lesen(string $name): array {
    $f = DATEN . '/' . $name . '.php';
    if (!is_file($f)) return [];
    $j = json_decode((string)substr((string)file_get_contents($f), strlen(KOPF)), true);
    return is_array($j) ? $j : [];
}
function schreiben(string $name, array $wert): void {
    $f = DATEN . '/' . $name . '.php';
    $tmp = DATEN . '/' . $name . '.' . bin2hex(random_bytes(4)) . '.tmp.php';
    $inhalt = KOPF . json_encode($wert);
    if (file_put_contents($tmp, $inhalt) !== strlen($inhalt) || !rename($tmp, $f)) { @unlink($tmp); throw new RuntimeException('Speichern'); }
}
// Nur Seiten dieser Adresse, nie eine fremde.
function ziel($z): string {
    return is_string($z) && strlen($z) < 300 && preg_match('#^/(?![/\\\\])[A-Za-z0-9/_.\-?=&%]*$#D', $z) === 1
        && strncmp($z, '/anmelden', 9) !== 0 ? $z : '/';
}
// Abgelaufene Geräte und solche, die sich noch mit einem früheren Passwort angemeldet haben, fliegen heraus.
function aufraeumen(string $kennung): int {
    $n = 0;
    foreach (glob(GERAETE . '/*') ?: [] as $f) {
        [$k, $tag] = explode(' ', (string)@file_get_contents($f)) + ['', '0'];
        if ($k !== $kennung || (int)$tag < time() - TAGE * 86400) @unlink($f); else $n++;
    }
    return $n;
}
function pruefen(string $passwort, array $p): bool {
    $ist = hash_pbkdf2('sha256', $passwort, (string)hex2bin($p['salz']), (int)$p['runden'], 64);
    return hash_equals($p['wert'], $ist);
}

$status = 401;
$meldung = '';
$methode = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$ziel = ziel($methode === 'POST' ? ($_POST['ziel'] ?? '/') : ($_SERVER['REQUEST_URI'] ?? '/'));
try {
    if (!is_dir(GERAETE) && !mkdir(GERAETE, 0750, true) && !is_dir(GERAETE)) throw new RuntimeException('Ordner');
    $p = lesen('passwort');
    if (!isset($p['wert'], $p['salz'], $p['runden'], $p['kennung'])) {
        $status = 503; $meldung = 'Die Seite wird gerade eingerichtet. Bitte später noch einmal.';
    } elseif ($methode === 'POST') {
        $sperre = fopen(DATEN . '/sperre.lock', 'c');   // hält auch viele gleichzeitige Versuche auf
        if (!$sperre || !flock($sperre, LOCK_EX)) throw new RuntimeException('Sperre');
        $jetzt = time();
        $falsch = array_values(array_filter(lesen('falsch'), fn($t) => is_int($t) && $t > $jetzt - FALSCH_FENSTER));
        $eingabe = $_POST['passwort'] ?? '';
        if (count($falsch) >= FALSCH_HOECHSTENS) {
            $status = 429; $meldung = 'Es gab zu viele falsche Versuche. Bitte in einer Stunde noch einmal.';
        } elseif (!is_string($eingabe) || strlen($eingabe) > 200 || !pruefen(trim($eingabe), $p)) {
            $falsch[] = $jetzt;
            $meldung = 'Das Passwort stimmt nicht.';
        } elseif (aufraeumen($p['kennung']) >= GERAETE_HOECHSTENS) {
            $status = 503; $meldung = 'Es sind zu viele Geräte angemeldet.';
        } else {
            $k = bin2hex(random_bytes(32));
            if (file_put_contents(GERAETE . '/' . $k, $p['kennung'] . ' ' . $jetzt) === false) throw new RuntimeException('Speichern');
            setcookie(KEKS, $k, ['expires' => $jetzt + TAGE * 86400, 'path' => '/', 'secure' => true, 'httponly' => true, 'samesite' => 'Lax']);
            $status = 303;
        }
        schreiben('falsch', $falsch);
        flock($sperre, LOCK_UN);
        fclose($sperre);
        if ($status === 303) { header('Location: ' . $ziel, true, 303); exit; }
    } else {
        aufraeumen($p['kennung']);
        if (strncmp($_SERVER['REQUEST_URI'] ?? '', '/anmelden', 9) === 0) {
            $k = $_COOKIE[KEKS] ?? '';
            if (is_string($k) && preg_match('/^[0-9a-f]{64}$/D', $k) === 1 && is_file(GERAETE . '/' . $k)) { header('Location: /', true, 303); exit; }
        }
    }
} catch (Throwable $f) {
    $status = 500; $meldung = 'Das hat nicht geklappt. Bitte später noch einmal.';
}
http_response_code($status);
header('Content-Type: text/html; charset=utf-8');
// Bilder, Töne und Programme bekommen nur eine kurze Antwort, keine ganze Seite.
$art = $_SERVER['HTTP_SEC_FETCH_DEST'] ?? 'document';
if ($methode !== 'POST' && $art !== 'document') { echo 'Bitte anmelden.'; exit; }
$h = fn(string $t): string => htmlspecialchars($t, ENT_QUOTES, 'UTF-8');
?><!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Spiele</title>
<link rel="manifest" href="/manifest.json">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Spiele">
<link rel="apple-touch-icon" href="/icon-180.png">
<meta name="theme-color" content="#3D5A80">
<style>
* { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 1.2rem;
  font-family: ui-rounded, "Arial Rounded MT Bold", "Segoe UI", system-ui, sans-serif; color: #4a3a6b;
  background: linear-gradient(160deg, #ffe4f0 0%, #efe3ff 45%, #d6f0ff 100%); }
main { width: 100%; max-width: 430px; padding: 1.6rem 1.5rem; text-align: center; background: rgba(255,255,255,0.9);
  border-radius: 26px; box-shadow: 0 8px 0 rgba(90,40,110,0.1), 0 14px 28px rgba(90,40,110,0.15); }
img { width: 84px; height: 84px; border-radius: 20px; }
h1 { margin: 0.6rem 0 0.3rem; font-size: 1.8rem; color: #6a4fc0; }
p { margin: 0 0 1.1rem; line-height: 1.4; }
label { display: block; margin: 0 0 0.35rem; text-align: left; font-weight: 700; }
input { display: block; width: 100%; min-height: 56px; margin: 0 0 1rem; padding: 0.6rem 0.9rem; font: inherit; font-size: 1.2rem;
  color: #3a2d57; background: #fff; border: 3px solid #d9cdf5; border-radius: 16px; }
input:focus { outline: none; border-color: #6a4fc0; }
button { display: block; width: 100%; min-height: 60px; border: none; border-radius: 18px; font: inherit; font-size: 1.25rem; font-weight: 800;
  color: #fff; background: #6a4fc0; box-shadow: 0 4px 0 #4a3590; cursor: pointer; touch-action: manipulation; }
button:active { transform: translateY(3px); box-shadow: 0 1px 0 #4a3590; }
#meldung { font-weight: 700; color: #b3264a; }
a { display: inline-block; margin-top: 0.9rem; padding: 0.6rem 1rem; color: #6a4fc0; }
</style>
</head>
<body>
<main>
  <img src="/icon-180.png" alt="">
  <h1>Spiele</h1>
  <p>Diese Seite ist nur für Familie und Freunde.</p>
<?php if ($meldung !== '') echo '  <p id="meldung" role="alert">' . $h($meldung) . "</p>\n"; ?>
  <form method="post" action="/anmelden/">
    <input type="hidden" name="ziel" value="<?= $h($ziel) ?>">
    <label for="passwort">Passwort</label>
    <input id="passwort" name="passwort" type="password" autocomplete="current-password" autocapitalize="none" maxlength="200" required>
    <button type="submit">Los geht’s</button>
  </form>
  <a href="/anmelden/datenschutz.html">Datenschutz</a>
</main>
</body>
</html>
