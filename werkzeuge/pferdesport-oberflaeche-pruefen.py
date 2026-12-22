# Spielt Pferdesport in der echten Oberfläche (Chrome oder Edge ohne Fenster): Auswahl, Sprungknopf, Tasten,
# Zurück, Ergebnis, Rekord, Knopfgrößen und Überlappungen bei mehreren Fenstergrößen.
# Aufruf:  python werkzeuge/pferdesport-oberflaeche-pruefen.py [--bilder ORDNER]     -> muss "GESAMT: OK" melden
import html, os, pathlib, re, shutil, subprocess, sys, tempfile
sys.stdout.reconfigure(encoding='utf-8')

wurzel = pathlib.Path(__file__).resolve().parent.parent
spiel = wurzel / 'spiele/pferdesport'
# Chrome zuerst: Edge ohne Fenster gibt auf manchen Rechnern nichts zurück.
browser = next((p for p in [r'C:\Program Files\Google\Chrome\Application\chrome.exe', r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
                            r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Microsoft\Edge\Application\msedge.exe']
                if os.path.exists(p)), None) or shutil.which('chrome') or shutil.which('msedge')
if not browser:
    sys.exit('GESAMT: FEHLER (weder Edge noch Chrome gefunden)')

# Eigene Uhr: die Bilder werden von Hand weitergeschaltet, damit alles sofort und immer gleich abläuft.
VOR = """<script>window.__f=null;window.__t=0;window.requestAnimationFrame=f=>{window.__f=f};performance.now=()=>window.__t;
window.__err=[];onerror=(m,a,l)=>{__err.push(m+' '+l)};try{localStorage.clear()}catch(e){}</script>"""
GEMEINSAM = r"""
const $=i=>document.getElementById(i), T=()=>PferdTest, L=[]; const sag=(n,ok,mehr)=>L.push((ok?'ok    ':'FEHLER')+' '+n+(mehr?'  ('+mehr+')':''));
function bild(n,fps){for(let i=0;i<n;i++){__t+=1000/(fps||60);__f(__t);}}
const taste=(code,key)=>{const e=new KeyboardEvent('keydown',{code:code,key:key,bubbles:true,cancelable:true});window.dispatchEvent(e);return e;};
const tippen=()=>$('sprung-knopf').dispatchEvent(new PointerEvent('pointerdown',{pointerId:1,bubbles:true,cancelable:true,button:0,pointerType:'touch'}));
const nah=()=>{const s=T().zustand(),h=s&&s.stufe.hindernisse[s.nr];return s&&h&&s.modus==='galopp'&&s.x>=h.x-Regeln.WERTE.abstand-0.05;};
const bisNah=()=>{for(let i=0;i<4000&&!nah();i++)bild(1);};
const figur=(art,id)=>document.querySelector('.figur[data-art="'+art+'"][data-id="'+id+'"]');
"""
PROBE = GEMEINSAM + r"""
try{
bild(3);
const drin=e=>{const k=e.getBoundingClientRect();return k.left>=-0.5&&k.top>=-0.5&&k.right<=innerWidth+0.5&&k.bottom<=innerHeight+0.5&&k.width>0;};
const frei=(a,b)=>{const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();return x.right<=y.left+1||y.right<=x.left+1||x.bottom<=y.top+1||y.bottom<=x.top+1;};
const startTeile=[...document.querySelectorAll('.figur'),$('start-knopf'),$('menue-knopf'),$('vorschau'),document.querySelector('h1'),document.querySelector('.tipp')];
sag('Startbild passt ins Fenster '+innerWidth+'x'+innerHeight, startTeile.every(drin));
sag('Vorschau ist groß', $('vorschau').getBoundingClientRect().height>=innerHeight*0.45, Math.round($('vorschau').getBoundingClientRect().height)+' px');
sag('Auswahlflächen groß genug', [...document.querySelectorAll('.figur')].every(b=>{const k=b.getBoundingClientRect();return k.width>=64&&k.height>=64;}));
sag('Auswahl und Knöpfe überlappen nicht', frei($('wahl-reiterin'),document.querySelector('.tipp'))&&frei(document.querySelector('.tipp'),$('start-knopf'))&&frei($('start-knopf'),document.querySelector('.version')));
figur('pferd','rappe').click(); figur('reiterin','blau').click();
sag('Wahl wird gemerkt', localStorage.getItem('kinderspiele.pferdesport.pferd')==='rappe'&&localStorage.getItem('kinderspiele.pferdesport.reiterin')==='blau'&&T().paar().pferd==='rappe');
$('start-knopf').click(); bild(30);
sag('Start', T().phase()==='spiel'&&!$('sprung-knopf').hidden);
const k=$('sprung-knopf').getBoundingClientRect();
sag('Sprungknopf groß, rechts unten, im Fenster', k.width>=100&&drin($('sprung-knopf'))&&k.right>innerWidth-60&&k.bottom>innerHeight-60, Math.round(k.width)+' px');
sag('Leiste passt', [...$('leiste').children].every(drin)&&frei($('leiste'),$('sprung-knopf')));
tippen(); sag('Tippen weit vor dem Hindernis: kein Sprung', T().zustand().modus==='galopp');
bisNah(); tippen();
sag('Sprung zählt ab der Berührung', T().zustand().modus==='sprung', T().zustand().sprung&&T().zustand().sprung.art);
bild(90); bisNah(); const e=taste('Space',' '); sag('Leertaste springt', T().zustand().modus==='sprung'&&e.defaultPrevented);
bild(90); bisNah(); taste('ArrowUp','ArrowUp'); sag('Pfeil hoch springt', T().zustand().modus==='sprung');
$('ende-knopf').click(); sag('Zurück im Ritt führt zum Startbild', T().phase()==='start'&&!$('start-schirm').hidden&&localStorage.getItem('kinderspiele.pferdesport.rekord.springen.leicht')===null);
// Ganzer Ritt, immer genau
$('start-knopf').click();
for(let i=0;i<8000&&T().phase()!=='ende';i++){bild(1); if(nah()) tippen();}
sag('Ritt endet mit Ergebnis', T().phase()==='ende'&&!$('ergebnis-schirm').hidden);
sag('0 Fehler, 3 Sterne, Krone', $('e-fehler').textContent==='0'&&$('e-perfekt').textContent==='8'&&!$('e-krone').hidden&&document.querySelectorAll('#e-sterne .leer').length===0, $('e-zeit').textContent);
sag('Ergebnis passt ins Fenster', drin(document.querySelector('.karte'))&&drin($('nochmal-knopf'))&&drin($('zurueck-knopf')));
const r=JSON.parse(localStorage.getItem('kinderspiele.pferdesport.rekord.springen.leicht'));
sag('Rekord gespeichert', r&&r.fehler===0);
$('nochmal-knopf').click(); sag('Nochmal startet neu', T().phase()==='spiel'&&T().zustand().x<2);
for(let i=0;i<12000&&T().phase()!=='ende';i++) bild(1);
sag('Ohne Tippen endet der Ritt auch', T().phase()==='ende'&&$('e-fehler').textContent==='64'&&$('e-rekord').textContent.startsWith('Rekord: 0'));
$('zurueck-knopf').click(); sag('Zurück aus dem Ergebnis zum Startbild', T().phase()==='start'&&$('rekord').textContent.startsWith('Rekord: 0'));
sag('Das Wort iPad kommt nicht vor', !/ipad/i.test(document.body.textContent.replace(/const [\s\S]*/,'')));
}catch(x){L.push('FEHLER '+x.stack)}
L.push(__err.length?'FEHLER Seite: '+__err.join('; '):'ok    keine Fehlermeldungen');
document.title='x'; const p=document.createElement('pre'); p.id='aus'; p.textContent=L.join('\n'); document.body.appendChild(p);
"""

def seite(ordner, skript):
    t = (spiel / 'index.html').read_text(encoding='utf-8')
    t = t.replace('<head>', '<head>\n<base href="%s/">' % spiel.as_uri()).replace('<script src="daten.js', VOR + '\n<script src="daten.js')
    t = t.replace('</body>', '<script>window.addEventListener("load",function(){%s});</script>\n</body>' % skript)
    p = pathlib.Path(ordner, 'test.html'); p.write_text(t, encoding='utf-8'); return p.as_uri()

def lauf(ordner, adresse, groesse, *extra):
    return subprocess.run([browser, '--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', '--allow-file-access-from-files',
                           '--user-data-dir=' + str(pathlib.Path(ordner, 'profil')), '--window-size=%d,%d' % groesse, *extra, adresse],
                          capture_output=True, timeout=180)

alles = True
with tempfile.TemporaryDirectory(prefix='pferdtest-', ignore_cleanup_errors=True) as ordner:
    # Das Fenster ohne Oberfläche ist innen etwas kleiner als angegeben; gemeldet wird die innere Größe.
    for name, groesse in [('Tablet quer', (1180, 820)), ('Handy quer', (844, 390)), ('kleines Handy quer', (667, 375)), ('PC', (1920, 1000))]:
        d = lauf(ordner, seite(ordner, PROBE), groesse, '--dump-dom').stdout.decode('utf-8', 'replace')
        m = re.search(r'<pre id="aus">(.*?)</pre>', d, re.S)
        text = html.unescape(m.group(1)) if m else 'FEHLER keine Ausgabe'
        alles &= 'FEHLER' not in text
        print('--- %s ---\n%s' % (name, text))
print('GESAMT: OK' if alles else 'GESAMT: FEHLER')
sys.exit(0 if alles else 1)
