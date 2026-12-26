# Prüft Anmeldung, Zugangsschutz und Hochladen gegen Test-Server auf diesem PC. Nichts geht ins Internet.
# Geprüft wird der letzte Commit (HEAD). Aufruf: python werkzeuge/webspace-pruefen.py
# Die Regeln der .htaccess liest hier ein kleiner Nachbau; den echten Apache prüft "webspace.py pruefen URL".
import sys
sys.stdout.reconfigure(encoding='utf-8')
import json, os, pathlib, re, zipfile, secrets, shutil, socket, subprocess, tempfile, time, urllib.error, urllib.parse, urllib.request
hier = pathlib.Path(__file__).resolve().parent
ftpserver = pathlib.Path(r'C:\SPIELE-LAUFMAPPE\liederheft\hochladen\testserver.py')
tmp = pathlib.Path(tempfile.mkdtemp(prefix='webspace-'))
fehler = []


def ok(b, t):
    print(('  ok     ' if b else '  FEHLER ') + t, flush=True)
    if not b: fehler.append(t)


def frei():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p


ROUTER = r'''<?php
$w = __DIR__ . '/server/spiele'; $u = $_SERVER['REQUEST_URI']; $pfad = rawurldecode(parse_url($u, PHP_URL_PATH));
$_SERVER['HTTPS'] = $_SERVER['HTTP_X_TEST_KLAR'] ?? 'on';
function ein($t, $w, $m) { return preg_replace_callback('/%(?:\{([^}]+)\}|(\d))/', function ($x) use ($w, $m) {
    if (isset($x[2])) return $m[(int)$x[2]] ?? '';
    if ($x[1] === 'DOCUMENT_ROOT') return $w;
    if (strncmp($x[1], 'HTTP:', 5) === 0) $x[1] = 'HTTP_' . strtr(strtoupper(substr($x[1], 5)), '-', '_');
    return $x[1] === 'REQUEST_URI' ? parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) : ($_SERVER[$x[1]] ?? ''); }, $t); }
function regeln($rel, $w) {
    $bed = [];
    foreach (file("$w/.htaccess", FILE_IGNORE_NEW_LINES) as $z) {
        if (preg_match('/^RewriteCond (\S+) (.+?)(?: \[NC\])?$/', $z, $x)) { $bed[] = [$x[1], $x[2]]; continue; }
        if (!preg_match('/^RewriteRule (\S+) (\S+) \[(.+)\]$/', $z, $x)) continue;
        $b = $bed; $bed = [];
        if (!preg_match('~' . $x[1] . '~', $rel)) continue;
        $m = []; $ja = true;
        foreach ($b as [$was, $muster]) {
            $t = ein($was, $w, $m);
            if ($muster === '-f') $r = is_file($t);
            elseif ($muster === '!=on') $r = $t !== 'on';
            elseif ($muster[0] === '!') $r = !preg_match('~' . substr($muster, 1) . '~', $t);
            else { $r = preg_match('~' . $muster . '~i', $t, $n); if ($r) $m = $n; }
            if (!$r) { $ja = false; break; }
        }
        if (!$ja) continue;
        if ($x[3] === 'F') return 403;
        if (strncmp($x[3], 'R=301', 5) === 0) { header('Location: ' . ein($x[2], $w, $m), true, 301); return 0; }
        return $x[2] === '-' ? $rel : regeln($x[2], $w);
    }
    return $rel;
}
$r = regeln(ltrim($pfad, '/'), $w);
if ($r === 0) return true;
if ($r === 403) { http_response_code(403); return true; }
$f = "$w/$r"; if (is_dir($f)) $f = rtrim($f, '/') . (is_file(rtrim($f, '/') . '/index.html') ? '/index.html' : '/index.php');
if (!is_file($f)) { http_response_code(404); return true; }
if (substr($f, -4) === '.php') { require $f; return true; }
$art = ['html' => 'text/html; charset=utf-8', 'js' => 'text/javascript', 'css' => 'text/css', 'json' => 'application/json', 'png' => 'image/png', 'webp' => 'image/webp', 'mp3' => 'audio/mpeg'][pathinfo($f, PATHINFO_EXTENSION)] ?? 'application/octet-stream';
header('Content-Type: ' . $art); readfile($f); return true;
'''
openssl = shutil.which('openssl') or r'C:\Program Files\Git\mingw64\bin\openssl.exe'
subprocess.run([openssl, 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-keyout', str(tmp / 'a.key'), '-out', str(tmp / 'a.pem'),
                '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost'], check=True, capture_output=True)
ziel = tmp / 'server/spiele'; ziel.mkdir(parents=True)
# mit allem, was beim Übergeben schiefgehen kann
PW, SEITE = '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~Ä ß§"\\%€:#\'$&' + secrets.token_urlsafe(8), 'Grün ß"\\%€&+' + secrets.token_urlsafe(6)
cfg = tmp / 'cfg.json'
cfg.write_text(json.dumps({'cert': str(tmp / 'a.pem'), 'key': str(tmp / 'a.key'), 'user': 'test', 'pass': PW, 'log': str(tmp / 'ftp.log')}))
(tmp / 'router.php').write_text(ROUTER, encoding='utf-8')
W, F = frei(), frei()
web = subprocess.Popen(['php', '-S', '127.0.0.1:%d' % W, str(tmp / 'router.php')], cwd=tmp, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
ftp = subprocess.Popen([sys.executable, str(ftpserver), str(tmp / 'server'), str(cfg), str(F)], stderr=subprocess.DEVNULL)
umg = dict(os.environ, SPIELE_WEBSPACE_KONFIG=str(tmp / 'konfig'), SPIELE_WEBSPACE_CACERT=str(tmp / 'a.pem'), SPIELE_WEBSPACE_STAND='HEAD', SPIELE_WEBSPACE_ZIP=str(tmp / 'Spieleseite.zip'))
NETZ = 'http://127.0.0.1:%d' % W


def lauf(*a, ein=()):
    r = subprocess.run([sys.executable, str(hier / 'webspace.py'), *a], env=umg, input=''.join(e + '\n' for e in ein).encode(), capture_output=True, timeout=900)
    return r.returncode, (r.stdout + r.stderr).decode('utf-8', 'replace')


# Das Fenster wird wirklich geöffnet (unsichtbar), ausgefüllt und geklickt; Einfügen läuft über das Einfüge-Ereignis.
FENSTER = r'''
import json, sys, time
sys.path.insert(0, sys.argv[1])
import webspace_fenster as wf
auf = json.loads(sys.stdin.buffer.read())
f = wf.Fenster(auf['was']); f.withdraw(); aus = []
for schritt in auf['schritte']:
    for k, v in schritt.items():
        f.feld[k].delete(0, 'end')
        if k in auf['einfuegen']:
            f.tk.eval('proc ::tk::GetSelection {w {sel PRIMARY}} {return $::probe}'); f.tk.setvar('probe', v)
            f.feld[k].event_generate('<<Paste>>')
        else: f.feld[k].insert(0, v)
    f.start(); ende = time.time() + 100
    while f.fertig is None and time.time() < ende: f.update(); time.sleep(.02)
    aus.append([f.fertig, f.text.cget('text'), {k: v.get() for k, v in f.wert.items()}, f.feld['seite1'].cget('show')])
sys.stdout.buffer.write(json.dumps(aus).encode())
'''


def fenster(was, *schritte, einfuegen=()):
    r = subprocess.run([sys.executable, '-c', FENSTER, str(hier)], env=umg, input=json.dumps({'was': was, 'schritte': schritte, 'einfuegen': list(einfuegen)}).encode(), capture_output=True, timeout=300)
    if r.returncode: print(r.stderr.decode('utf-8', 'replace')); return [[False, 'Absturz', {}, '']] * len(schritte)
    return json.loads(r.stdout.decode().split('\n')[-1])


class Halt(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a): return None


oeffner = urllib.request.build_opener(Halt)


def ruf(p, keks='', post=None, **kopf):
    q = urllib.request.Request(NETZ + p, data=urllib.parse.urlencode(post).encode() if post else None, headers={k.replace('_', '-'): v for k, v in kopf.items()})
    if keks: q.add_header('Cookie', keks)
    try:
        with oeffner.open(q, timeout=30) as a: return a.status, a.headers, a.read()
    except urllib.error.HTTPError as e: return e.code, e.headers, e.read()


def anmelden(pw, wohin='/'): return ruf('/anmelden/', post={'passwort': pw, 'ziel': wohin})


zug = {'server': 'localhost:%d' % F, 'name': 'test', 'passwort': PW, 'ordner': '/spiele/', 'seite1': SEITE, 'seite2': SEITE}
try:
    time.sleep(1)
    (ziel / 'fremd.txt').write_text('x')
    a = fenster('einrichten', dict(zug, seite2='anders'), dict(zug, seite1='kurz', seite2='kurz'), dict(zug, passwort=' fälsch '), dict(zug, ordner='gibtsnicht'), zug)
    if a[3][0] is not False or a[4][0] is not False or 'fremd' not in a[4][1]: print([x[:2] for x in a])
    ok('verschieden' in a[0][1] and 'mindestens 8' in a[1][1] and not (tmp / 'konfig').exists(), 'Seitenpasswort: verschieden oder zu kurz')
    ok(a[2][0] is False and 'Antwort des Servers: 530 falsch' in a[2][1] and '6 Zeichen' in a[2][1] and 'Leerzeichen' in a[2][1] and 'Umlaute' in a[2][1] and 'fälsch' not in a[2][1] and a[2][2]['server'] == zug['server'] and a[2][2]['seite1'] == SEITE, 'falsches FTP-Passwort: klare Meldung, Eingaben bleiben')
    ok('gibt es nicht' in a[3][1] and not (tmp / 'server/gibtsnicht').exists(), 'falscher Ordner: klare Meldung')
    ok('etwas anderes: fremd.txt' in a[4][1] and not (ziel / '.htaccess').exists(), 'fremder Ordner: nichts geändert')
    ok(a[0][3] == '•', 'Passwörter sind verdeckt')
    (ziel / 'fremd.txt').unlink()
    # Jede 97. Übertragung scheitert so, wie es beim echten Server vorkam; einmal reißt die Verbindung mitten in der Datei
    e = json.loads(cfg.read_text()); cfg.write_text(json.dumps(dict(e, stoerung_alle=97, abbruch_bei_stor=300)))
    # Abbruch gleich nach dem Schutz, dann ein zweiter Start
    schutz = subprocess.run(['git', 'show', 'HEAD:werkzeuge/webspace/htaccess.txt'], cwd=hier.parent, capture_output=True).stdout
    (ziel / '.htaccess').write_bytes(schutz); (ziel / 'anmelden').mkdir()
    a = fenster('einrichten', zug, einfuegen=['passwort', 'seite1', 'seite2'])
    ok(a[0][0] is True, 'Einrichten mit eingefügten Passwörtern, auch nach einem abgebrochenen Lauf')
    if not a[0][0]: print(a[0][1])
    cfg.write_text(json.dumps(e))
    ok(all((ziel / n).stat().st_size for n in json.loads((ziel / '.htstand.json').read_text()) if not n.endswith('.nojekyll')), 'nach Abbrüchen von selbst weiter, keine leere Datei')
    (ziel / 'icon-180.png').write_bytes(b''); st = json.loads((ziel / '.htstand.json').read_text()); st['icon-180.png'] = 'alt'; (ziel / '.htstand.json').write_text(json.dumps(st)); lauf()
    ok((ziel / 'icon-180.png').stat().st_size > 1000, 'halbe Datei wird ersetzt')
    log = [z for z in (tmp / 'ftp.log').read_text(encoding='utf-8').splitlines() if ' STOR ' in z]
    ok(log and log[0].endswith('spiele/.htaccess') and all(z.startswith('TLS') for z in log), 'Schutz zuerst, nur verschlüsselt')
    ok(not list(ziel.rglob('*.py')) and not list(ziel.rglob('pruefen*')) and not (ziel / 'CLAUDE.md').exists() and not (ziel / 'CNAME').exists(), 'keine Werkzeuge auf dem Webspace')
    alles = ''.join(p.read_text(encoding='utf-8', errors='replace') for p in (ziel / 'anmelden/daten').rglob('*') if p.is_file())
    ok(SEITE not in alles and PW not in (tmp / 'konfig/zugang.bin').read_bytes().decode('latin1'), 'Passwörter nirgends im Klartext')
    b = subprocess.run(['git', 'show', 'HEAD:index.html'], cwd=hier.parent, capture_output=True).stdout
    ok((ziel / 'index.html').read_bytes() == b, 'Dateien kommen unverändert an')
    c, t = lauf('pruefen', NETZ); ok(c == 0 and 'Dicht' in t, 'ohne Anmeldung kommt nichts heraus')
    if c: print(t)

    s, h, t = ruf('/spiele/rennen/?v=9.2'); ok(s == 401 and b'value="/spiele/rennen/?v=9.2"' in t, 'Anmeldeseite merkt sich das Ziel')
    ok(ruf('/js/pause.js', Sec_Fetch_Dest='script')[2] == b'Bitte anmelden.', 'für Dateien nur eine kurze Antwort')
    ok(all(ruf(p)[0] == 200 for p in ('/icon-180.png', '/manifest.json', '/sw.js', '/anmelden/datenschutz.html')), 'Symbole, sw.js und Datenschutz ohne Anmeldung')
    ok(ruf('/', X_TEST_KLAR='off')[0] == 301, 'unverschlüsselt wird umgeleitet')
    ok(ruf('/ANMELDEN/daten/passwort.php')[0] in (401, 403) and all(ruf(p)[0] in (401, 403) for p in ('/anmelden/../index.html', '/anmelden/index.php/../../index.html')), 'Umwege führen nicht hinein')
    s, h, t = anmelden('falsch'); ok(s == 401 and 'stimmt nicht' in t.decode() and not h['Set-Cookie'], 'falsches Passwort abgelehnt')
    s, h, t = anmelden(SEITE, '/spiele/rennen/?v=9.2'); k = (h['Set-Cookie'] or '').split(';')[0]
    ok(s == 303 and h['Location'] == '/spiele/rennen/?v=9.2', 'richtiges Passwort führt zum Ziel')
    ok(all(x in h['Set-Cookie'] for x in ('Max-Age=34560000', 'secure', 'HttpOnly', 'SameSite=Lax')), 'bleibt 400 Tage angemeldet')
    ok(ruf('/', k)[2] == b and ruf('/spiele/rennen/', k)[0] == 200 and ruf('/css/stil.css', 'a=b; ' + k)[0] == 200, 'angemeldet ist alles da')
    ok(ruf('/anmelden/daten/geraete/' + k.split('=')[1], k)[0] == 403 and ruf('/.htstand.json', k)[0] == 403, 'Datenordner auch angemeldet gesperrt')
    ok(ruf('/anmelden/', k)[1]['Location'] == '/', 'Angemeldete überspringen die Anmeldeseite')
    ok(all(anmelden(SEITE, w)[1]['Location'] == '/' for w in ('//boese.example', 'https://boese.example', '/\\boese.example', '/anmelden/', '/a\r\nX: y')), 'keine Umleitung auf fremde Seiten')
    ok(not re.search(r'127\.0\.0\.1', ''.join(p.read_text(errors='replace') for p in (ziel / 'anmelden/daten').rglob('*') if p.is_file())), 'keine IP-Adresse gespeichert')

    c, t = lauf(); ok(c == 0 and 'aktuell' in t, 'zweites Hochladen: nichts zu tun')
    st = json.loads((ziel / '.htstand.json').read_text()); st['css/stil.css'] = 'alt'; st['weg.js'] = 'x'
    (ziel / '.htstand.json').write_text(json.dumps(st)); (ziel / 'weg.js').write_text('x')
    c, t = lauf(); ok(c == 0 and '1 Dateien hochgeladen, 1 entfernt' in t and not (ziel / 'weg.js').exists(), 'nur Geändertes hinauf, Altes weg')
    ok(ruf('/', k)[0] == 200, 'nach dem Hochladen weiter angemeldet')
    r = [subprocess.Popen([sys.executable, str(hier / 'webspace.py')], env=umg, stdout=subprocess.PIPE, stderr=subprocess.STDOUT) for _ in range(3)]
    ok(all(p.wait(120) == 0 for p in r), 'drei Sitzungen gleichzeitig')

    s = [anmelden('x%d' % i)[0] for i in range(31)]; ok(s[-1] == 429 and s[0] == 401 and anmelden(SEITE)[0] == 429, 'nach 30 falschen Versuchen Pause')
    ok(ruf('/', k)[0] == 200, 'Angemeldete spielen trotzdem weiter')
    (ziel / 'anmelden/daten/falsch.php').unlink()
    neu = 'Neu-' + secrets.token_urlsafe(8)
    c = not fenster('passwort', {'seite1': ' ' + neu + ' ', 'seite2': neu})[0][0]; ruf('/anmelden/')
    ok(c == 0 and ruf('/', k)[0] == 401 and anmelden(SEITE)[0] == 401 and anmelden(neu)[0] == 303, 'neues Passwort meldet alle Geräte ab')
    # ZIP von Hand: über einen halben Stand entpackt, zwischendurch und danach dicht
    a = fenster('zip', {'seite1': SEITE, 'seite2': SEITE}, einfuegen=['seite1'])
    zi = zipfile.ZipFile(tmp / 'Spieleseite.zip'); namen = zi.namelist()
    ok(a[0][0] is True and namen[:3] == ['.htaccess', 'anmelden/daten/.htaccess', 'anmelden/daten/passwort.php'] and namen[-1] == '.htstand.json', 'ZIP: Schutz steht vorn')
    ok(all(SEITE.encode() not in zi.read(n) for n in namen), 'ZIP: Passwort nicht im Klartext')
    shutil.rmtree(ziel); ziel.mkdir()
    zi.extract('.htaccess', ziel); zi.extract('index.html', ziel); zi.extract('anmelden/index.php', ziel); (ziel / 'icon-180.png').write_bytes(b'')
    ok(ruf('/')[0] == 503 and ruf('/index.html')[0] == 503 and ruf('/.htstand.json')[0] == 403, 'ZIP: halb entpackt kommt nichts heraus')
    zi.extractall(ziel); zi.close()
    c, t = lauf('pruefen', NETZ); s, h, _ = anmelden(SEITE); k = (h['Set-Cookie'] or '').split(';')[0]
    ok(c == 0 and s == 303 and ruf('/', k)[2] == b and (ziel / 'icon-180.png').stat().st_size > 1000, 'ZIP: entpackt, dicht, Anmeldung klappt')
    c, t = lauf(); ok(c == 0 and 'aktuell' in t, 'ZIP: späteres Hochladen macht dort weiter')
finally:
    web.kill(); ftp.kill()
    if '--behalten' in sys.argv: print(tmp)
    else: shutil.rmtree(tmp, ignore_errors=True)
print('GESAMT: ' + ('OK' if not fehler else '%d FEHLER' % len(fehler)))
sys.exit(bool(fehler))
