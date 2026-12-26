# Bringt den veröffentlichten Stand (origin/main) auf den eigenen Webspace, hinter die Anmeldeseite.
# Aufruf:  python werkzeuge/webspace.py              hochladen, was sich geändert hat (macht veroeffentlichen.py von selbst)
#          Zugang und Passwort der Seite trägt der Betreiber von Hand ein: werkzeuge/webspace_fenster.py
#          python werkzeuge/webspace.py pruefen URL  nachsehen, ob ohne Anmeldung wirklich nichts herauskommt
# Der FTP-Zugang liegt nur auf diesem PC, verschlüsselt für dieses Windows-Konto. Übertragen wird nur mit TLS.
# Welche Dateien oben sind, merkt sich .htstand.json auf dem Webspace. Was nicht von hier stammt, bleibt unberührt.
import sys
sys.stdout.reconfigure(encoding='utf-8')
import contextlib, ctypes, ctypes.wintypes, hashlib, io, json, msvcrt, os, pathlib, re, secrets, shutil, subprocess, tarfile, tempfile, time, unicodedata, zipfile
import urllib.error, urllib.request
from urllib.parse import quote

wurzel = pathlib.Path(__file__).resolve().parent.parent
KONFIG = pathlib.Path(os.environ.get('SPIELE_WEBSPACE_KONFIG') or pathlib.Path(os.environ['APPDATA']) / 'SpieleWebspace')
ZUGANG = KONFIG / 'zugang.bin'
CACERT = os.environ.get('SPIELE_WEBSPACE_CACERT', '')          # nur für die Prüfung mit dem Test-Server
QUELLE = os.environ.get('SPIELE_WEBSPACE_STAND', 'origin/main')
CURL = pathlib.Path(os.environ['SystemRoot']) / 'System32/curl.exe'
STAND = '.htstand.json'
ENDGUELTIG = {6, 9, 60, 64, 67}      # Wiederholen hilft nicht: Name, Ordner, Zertifikat, Verschlüsselung, Anmeldung
PAUSEN = [1, 3, 6, 12, 20, 30, 30]  # Sekunden vor jedem neuen Versuch
RUNDEN = 300000
# Der Schutz kommt immer zuerst hinauf, die Startseite zuletzt.
SCHUTZ = ['.htaccess', 'anmelden/daten/.htaccess', 'anmelden/index.php', 'anmelden/datenschutz.html', 'robots.txt']


class Fehler(Exception):
    pass


# ---------- Zugang, verschlüsselt mit dem Windows-Konto ----------
class Blob(ctypes.Structure):
    _fields_ = [('n', ctypes.wintypes.DWORD), ('p', ctypes.POINTER(ctypes.c_char))]


def dpapi(name, daten):
    ein = Blob(len(daten), ctypes.cast(ctypes.create_string_buffer(daten, len(daten)), ctypes.POINTER(ctypes.c_char)))
    aus = Blob()
    if not getattr(ctypes.windll.crypt32, name)(ctypes.byref(ein), None, None, None, None, 1, ctypes.byref(aus)):
        raise Fehler('Der gespeicherte Zugang ist nicht lesbar. Bitte "Spieleseite einrichten" noch einmal starten.')
    try:
        return ctypes.string_at(aus.p, aus.n)
    finally:
        ctypes.windll.kernel32.LocalFree(ctypes.cast(aus.p, ctypes.c_void_p))


def zugang_lesen():
    return json.loads(dpapi('CryptUnprotectData', ZUGANG.read_bytes()))


# ---------- FTP über curl ----------
def z(t):
    return '"' + t.replace('\\', '\\\\').replace('"', '\\"') + '"'


class Ftp:
    def __init__(self, zugang):
        self.g = zugang
        self.basis = 'ftp://' + zugang['server'] + '/' + ''.join(quote(t) + '/' for t in zugang['ordner'].split('/') if t)

    def url(self, rel):
        return self.basis + quote(rel)

    def lauf(self, zeilen, zeit=900, tls12=True):
        # Benutzer und Passwort gehen nur über die Standardeingabe an curl
        k = ['user = ' + z(self.g['name'] + ':' + self.g['passwort']), 'ssl-reqd', 'silent', 'show-error', 'verbose', 'fail-early',
             'connect-timeout = 20', 'speed-limit = 1', 'speed-time = 60']
        if tls12:       # mit TLS 1.3 brechen manche FTP-Server Übertragungen ab ("450 Transfer aborted. Link to file server lost")
            k.append('tls-max = 1.2')
        if CACERT:
            k += ['cacert = ' + z(CACERT), 'ssl-revoke-best-effort']
        r = subprocess.run([str(CURL), '-K', '-'], input='\n'.join(k + zeilen).encode('utf-8'), capture_output=True, timeout=zeit)
        # Aus dem Verlauf nur die Antworten des Servers ("< 530 ..."); was wir senden, auch das Passwort, fliegt sofort weg.
        antworten = [t[2:].strip() for t in r.stderr.decode('utf-8', 'replace').splitlines() if re.match(r'< [45]\d\d[ -]', t)]
        return r.returncode, r.stdout, antworten[-1] if antworten else ''

    def pruefe(self, erg):
        code, aus, err = erg
        if code:
            text = {6: 'Der Server wurde nicht gefunden. Stimmt der Servername?', 7: 'Keine Verbindung zum Server.', 28: 'Der Server antwortet nicht.',
                    9: 'Den Ordner auf dem Webspace gibt es nicht.', 60: 'Das Zertifikat des Servers passt nicht. Servernamen genau wie bei all-inkl eintragen.',
                    64: 'Der Server bietet keine Verschlüsselung an.', 67: 'Der Server lehnt Benutzername oder Passwort ab.'}.get(code, 'Die Übertragung ist abgebrochen.')
            raise Fehler('%s (curl %d)%s' % (text, code, '\nWörtliche Antwort des Servers: ' + err if err else ''))
        return aus

    def beharrlich(self, zeilen, sagen=None):
        """Wie lauf(), wiederholt aber abgebrochene Übertragungen."""
        for i, pause in enumerate(PAUSEN + [0]):
            erg = self.lauf(zeilen, tls12=i % 3 != 2)
            if erg[0] in ENDGUELTIG | {0} or erg[0] == 78 and erg[2].startswith('550'):
                break
            time.sleep(pause)
        return erg

    def namen(self):
        aus = self.pruefe(self.beharrlich(['list-only', 'url = ' + z(self.basis)])).decode('utf-8', 'replace')
        return [n for n in (t.strip().rsplit('; ', 1)[-1].rsplit('/', 1)[-1] for t in aus.splitlines()) if n not in ('', '.', '..')]

    def holen(self, rel):
        erg = self.beharrlich(['url = ' + z(self.url(rel))])
        return None if erg[0] == 9 or erg[0] == 78 and erg[2].startswith('550') else self.pruefe(erg)

    def senden(self, paare, angekommen=lambda rel: None, sagen=lambda t: None):
        """Schickt Dateien. Bricht etwas ab, geht es mit der ersten nicht bestätigten Datei weiter."""
        offen, versuch = list(paare), 0
        while offen:
            zeilen = ['ftp-create-dirs', 'write-out = "%{urlnum} %{exitcode}\\n"']
            for datei, rel in offen:
                zeilen += ['upload-file = ' + z(str(datei).replace('\\', '/')), 'url = ' + z(self.url(rel))]
            erg = self.lauf(zeilen, tls12=versuch % 3 != 2)
            gut = {int(a) for a, b in (t.split() for t in erg[1].decode().splitlines() if len(t.split()) == 2) if b == '0'}
            for n in sorted(gut):
                angekommen(offen[n][1])
            offen = [p for n, p in enumerate(offen) if n not in gut]
            if not offen:
                return
            versuch = 0 if gut else versuch + 1       # kommt etwas voran, zählt es nicht als Fehlversuch
            if erg[0] in ENDGUELTIG or versuch > len(PAUSEN):
                self.pruefe(erg)
                raise Fehler('Die Übertragung ist unvollständig.')
            sagen('Verbindung unterbrochen, mache gleich weiter ...')
            time.sleep(PAUSEN[max(versuch - 1, 0)])

    def groessen(self, ordner):
        """Dateigrößen in einem Ordner, so wie der Server sie nennt."""
        aus = self.pruefe(self.beharrlich(['request = "MLSD"', 'url = ' + z(self.url(ordner + '/') if ordner else self.basis)])).decode('utf-8', 'replace')
        d = {}
        for t in aus.splitlines():
            fakten, _, name = t.strip().partition(' ')
            m = re.search(r'(?:^|;)size=(\d+)', fakten, re.I)
            if m:
                d[name] = int(m[1])
        return d

    def loeschen(self, rels):
        vor = '/'.join(t for t in self.g['ordner'].split('/') if t)
        self.pruefe(self.beharrlich(['list-only', 'output = "NUL"', 'url = ' + z('ftp://' + self.g['server'] + '/')]
                              + ['quote = ' + z('*DELE ' + (vor + '/' if vor else '') + r) for r in rels]))


# ---------- Was hinauf gehört ----------
def git(*a, text=True):
    r = subprocess.run(['git', '-c', 'core.autocrlf=false', *a], cwd=wurzel, capture_output=True, timeout=120,
                       env=dict(os.environ, GIT_TERMINAL_PROMPT='0', GCM_INTERACTIVE='never'))
    if r.returncode:
        raise Fehler('git %s: %s' % (a[0], r.stderr.decode('utf-8', 'replace').strip()))
    return r.stdout.decode('utf-8') if text else r.stdout


def ziel_name(p):
    """Name auf dem Webspace oder None, wenn die Datei dort nichts zu suchen hat."""
    if p.startswith('werkzeuge/webspace/'):
        p = p[len('werkzeuge/webspace/'):]
        return p[:-len('htaccess.txt')] + '.htaccess' if p.endswith('htaccess.txt') else p
    teile = p.split('/')
    if teile[0] in ('werkzeuge', 'tools') or p == 'CNAME' or any(t.startswith('.') for t in teile):
        return None
    if p.endswith(('.py', '.md')) and p != 'LIZENZEN.md' or teile[-1].startswith('pruefen'):
        return None
    return p


def soll():
    d = {}
    for e in git('ls-tree', '-r', '-z', QUELLE).split('\0'):
        if e:
            kopf, p = e.split('\t', 1)
            n = ziel_name(p)
            if n:
                d[n] = (kopf.split()[2], p)
    for s in SCHUTZ:
        if s not in d:
            raise Fehler('Im Stand %s fehlt der Schutz (%s). Es wurde nichts hochgeladen.' % (QUELLE, s))
    return d


def rang(n):
    if n in SCHUTZ:
        return SCHUTZ.index(n)
    return 100 + (n.endswith('.html')) + (n == 'index.html')


def hochladen(ftp, sagen=lambda t: print('  ' + t, flush=True)):
    if QUELLE == 'origin/main':
        git('fetch', '-q', 'origin')
    d = soll()
    roh = ftp.holen(STAND)
    if roh is None:
        # Ein abgebrochener erster Lauf hat schon den Schutz hinterlassen, dann geht es einfach weiter.
        schutz = ftp.holen('.htaccess')
        fremd = [n for n in ftp.namen() if n != '.ftpquota']
        if fremd and not (schutz or b'').startswith(b'# SPIELESEITE:'):
            raise Fehler('In diesem Ordner auf dem Webspace liegt schon etwas anderes: %s. Es wurde nichts geändert. Landet der Zugang nicht direkt im Ordner der Spieleseite, trag bei "Ordner" den Namen ein, zum Beispiel probe.spiele-ag.de.' % ', '.join(sorted(fremd)[:8]))
    ist = json.loads(roh) if roh else {}
    neu = sorted((n for n in d if ist.get(n) != d[n][0]), key=lambda n: (rang(n), n))
    weg = [n for n in ist if n not in d]
    if not neu and not weg:
        return 'Webspace ist aktuell (%d Dateien).' % len(d)
    with tempfile.TemporaryDirectory(prefix='spiele-web-') as t:
        t = pathlib.Path(t)
        with tarfile.open(fileobj=io.BytesIO(git('archive', '--format=tar', QUELLE, text=False))) as tar:
            tar.extractall(t / 'q', filter='data')

        def merken():
            (t / 'stand').write_text(json.dumps(ist), encoding='utf-8')
            ftp.senden([(t / 'stand', STAND)])
        # Schutz einzeln und zuerst, dann Pakete
        erst = [n for n in neu if n in SCHUTZ]
        rest = [n for n in neu if n not in SCHUTZ]
        fertig = 0
        for paket in ([erst] if erst else []) + [rest[i:i + 50] for i in range(0, len(rest), 50)]:
            try:
                ftp.senden([(t / 'q' / d[n][1], n) for n in paket], lambda n: ist.__setitem__(n, d[n][0]), sagen)
            finally:            # auch nach einem Abbruch merken, was schon angekommen ist
                merken()
            fertig += len(paket)
            sagen('%d von %d Dateien' % (fertig, len(neu)))
        # Gegenprobe: Stimmen die Größen auf dem Server? Was nicht stimmt, kommt noch einmal.
        for runde in range(3):
            sagen('Prüfe, ob alles vollständig angekommen ist ...')
            falsch = []
            for o in sorted({n.rpartition('/')[0] for n in neu}):
                da = ftp.groessen(o)
                falsch += [n for n in neu if n.rpartition('/')[0] == o and da.get(n.rpartition('/')[2]) != (t / 'q' / d[n][1]).stat().st_size]
            if not falsch:
                break
            if runde == 2:
                for n in falsch:
                    ist.pop(n, None)
                merken()
                raise Fehler('%d Dateien sind unvollständig angekommen, zum Beispiel %s. Bitte noch einmal starten.' % (len(falsch), falsch[0]))
            ftp.senden([(t / 'q' / d[n][1], n) for n in falsch], sagen=sagen)
        if weg:
            ftp.loeschen(weg)
            for n in weg:
                del ist[n]
            merken()
    return 'Webspace: %d Dateien hochgeladen, %d entfernt.' % (len(neu), len(weg))


# ---------- Von Hand: Zugang und Passwort ----------
def frage(t, geheim=False):
    if not sys.stdin.isatty():
        print(t)
        return sys.stdin.readline().rstrip('\r\n')
    return getpass.getpass(t + ' ') if geheim else input(t + ' ')


def passwort_datei(a):
    """Inhalt von anmelden/daten/passwort.php: nur ein Prüfwert, nicht das Passwort."""
    a = unicodedata.normalize('NFC', a.strip())
    salz = secrets.token_bytes(16)
    wert = {'wert': hashlib.pbkdf2_hmac('sha256', a.encode(), salz, RUNDEN).hex(), 'salz': salz.hex(), 'runden': RUNDEN, 'kennung': secrets.token_hex(8)}
    return ('<?php exit; ?>\n' + json.dumps(wert)).encode()


def zip_bauen(a, ziel):
    """Die ganze Seite als ZIP zum Hochladen von Hand. Der Schutz steht vorn, damit er auch beim Entpacken zuerst da ist."""
    if QUELLE == 'origin/main':
        git('fetch', '-q', 'origin')
    d = soll()
    neu = ziel.with_name(ziel.name + '.neu')
    with tarfile.open(fileobj=io.BytesIO(git('archive', '--format=tar', QUELLE, text=False))) as tar, zipfile.ZipFile(neu, 'w', zipfile.ZIP_DEFLATED) as zi:
        def rein(name, inhalt):
            i = zipfile.ZipInfo(name, time.localtime()[:6])
            i.create_system, i.external_attr, i.compress_type = 3, 0o100644 << 16, zipfile.ZIP_DEFLATED
            zi.writestr(i, inhalt)
        for n in sorted(d, key=lambda n: (rang(n), n)):
            rein(n, tar.extractfile(d[n][1]).read())
            if n == SCHUTZ[1]:
                rein('anmelden/daten/passwort.php', passwort_datei(a))
        rein(STAND, json.dumps({n: d[n][0] for n in d}))     # damit das spätere Hochladen weiß, was schon da ist
    os.replace(neu, ziel)
    return len(d)


def seiten_passwort(ftp, a):
    f, n = tempfile.mkstemp()
    try:
        os.write(f, passwort_datei(a))
        os.close(f)
        ftp.senden([(n, 'anmelden/daten/passwort.php')])
    finally:
        os.unlink(n)


def passwort_mangel(a, b):
    """Was am Seitenpasswort nicht stimmt, oder ''."""
    a, b = (unicodedata.normalize('NFC', t.strip()) for t in (a, b))
    if len(a) < 8:
        return 'Das Passwort für die Spieleseite braucht mindestens 8 Zeichen.'
    if len(a.encode()) > 200:
        return 'Das Passwort für die Spieleseite ist zu lang.'
    return '' if a == b else 'Die beiden Passwörter für die Spieleseite sind verschieden.'


def zugang_pruefen(server, name, passwort, ordner):
    server = server.strip().removeprefix('ftps://').removeprefix('ftp://').strip('/')
    g = {'server': server, 'name': name.strip(), 'passwort': passwort.strip(), 'ordner': ordner.strip().strip('/')}
    if not (g['server'] and g['name'] and g['passwort']):
        raise Fehler('Server, Benutzername und FTP-Passwort werden gebraucht.')
    if any(ord(c) < 32 for t in g.values() for c in t):
        raise Fehler('In einem Feld steckt ein unsichtbares Zeichen. Bitte das Feld leeren und neu ausfüllen.')
    try:
        Ftp(g).namen()      # meldet Anmeldefehler, bevor irgendetwas übertragen wird
    except Fehler as f:
        if '(curl 67)' not in str(f):
            raise
        zusatz = '\nGesendet wurde ein Passwort mit %d Zeichen.' % len(g['passwort'])
        if passwort != passwort.strip():
            zusatz += ' Leerzeichen am Anfang oder Ende habe ich weggelassen.'
        if not g['passwort'].isascii():
            zusatz += ' Es enthält Umlaute oder andere besondere Zeichen. Nimm im KAS besser nur Buchstaben und Ziffern.'
        raise Fehler(str(f) + zusatz) from None
    return g


def zugang_speichern(g):
    KONFIG.mkdir(parents=True, exist_ok=True)
    ZUGANG.write_bytes(dpapi('CryptProtectData', json.dumps(g).encode()))


# ---------- Prüfung im Netz, ohne Anmeldung ----------
class KeineUmleitung(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a):
        return None


def pruefen(adresse):
    adresse = adresse.rstrip('/')
    oeffner = urllib.request.build_opener(KeineUmleitung)

    def ruf(p, kopf={}):
        try:
            with oeffner.open(urllib.request.Request(adresse + p, headers=kopf), timeout=20) as a:
                return a.status, a.read()
        except urllib.error.HTTPError as e:
            return e.code, e.read()
    maengel = []
    s, t = ruf('/')
    if s != 401 or b'name="passwort"' not in t:
        maengel.append('Startseite: %d statt Anmeldeseite' % s)
    offen = {'icon-', 'manifest.json', 'sw.js', 'robots.txt'}
    namen = [n for n in soll() if not n.startswith('anmelden/') and not any(n.startswith(o) for o in offen)]
    probe = [n for n in namen if n.endswith(('.html', '.htaccess'))] + ['css/stil.css', STAND, 'version.txt'] + namen[::60]
    for n in sorted(set(probe)):
        s, _ = ruf('/' + quote(n))
        if s not in (401, 403):
            maengel.append('%s ist ohne Anmeldung abrufbar (%d)' % (n, s))
    for n in ('', 'passwort.php', 'falsch.php', 'geraete/', '.htaccess'):
        s, _ = ruf('/anmelden/daten/' + n)
        if s not in (403, 404):
            maengel.append('anmelden/daten/%s: %d' % (n, s))
    s, _ = ruf('/index.html', {'Cookie': '__Host-spiele=' + '0' * 64})
    if s != 401:
        maengel.append('Ein erfundenes Kennzeichen kommt durch (%d)' % s)
    if maengel:
        raise Fehler('NICHT DICHT:\n  ' + '\n  '.join(maengel))
    return 'Dicht: %d Adressen geprüft, ohne Anmeldung kommt nichts heraus.' % (len(set(probe)) + 7)


@contextlib.contextmanager
def allein():
    """Immer nur eine Sitzung gleichzeitig; die nächste wartet."""
    with open(pathlib.Path(tempfile.gettempdir()) / 'spiele-webspace.lock', 'a+') as sperre:
        for _ in range(600):
            try:
                sperre.seek(0)
                msvcrt.locking(sperre.fileno(), msvcrt.LK_NBLCK, 1)
                break
            except OSError:
                time.sleep(1)
        else:
            raise Fehler('Eine andere Sitzung lädt seit zehn Minuten hoch.')
        try:
            yield
        finally:
            sperre.seek(0)
            msvcrt.locking(sperre.fileno(), msvcrt.LK_UNLCK, 1)


def main():
    was = sys.argv[1] if len(sys.argv) > 1 else 'hochladen'
    if was == 'pruefen':
        return pruefen(sys.argv[2])
    if was != 'hochladen':
        raise Fehler('Unbekannt: %s. Einrichten und neues Passwort: werkzeuge/webspace_fenster.py' % was)
    if not ZUGANG.exists():
        raise Fehler('Auf diesem PC ist noch kein Zugang gespeichert. Bitte "Spieleseite einrichten" starten.')
    with allein():
        return hochladen(Ftp(zugang_lesen()))


if __name__ == '__main__':
    try:
        print(main())
    except Fehler as f:
        sys.exit('FEHLER. %s' % f)
