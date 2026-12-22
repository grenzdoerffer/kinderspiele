# Spielt die Dächerkatze in der echten Oberfläche (Edge ohne Fenster): Start, Zurück, Tasten, nachgestellte Berührungen
# (zwei Daumen, Rutschen von ◀ nach ▶), ganze Strecke bei Tablet, Notebook und Handy quer, Knöpfe und Katze.
# Aufruf:  python werkzeuge/daecherkatze-oberflaeche-pruefen.py               -> muss "GESAMT: OK" melden
#          python werkzeuge/daecherkatze-oberflaeche-pruefen.py fotos ORDNER  -> Bildschirmfotos zum Ansehen
import html, os, pathlib, re, shutil, subprocess, sys, tempfile

wurzel = pathlib.Path(__file__).resolve().parent.parent
spiel = wurzel / 'spiele/daecherkatze'
browser = next((p for p in [r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
                            r'C:\Program Files\Google\Chrome\Application\chrome.exe'] if os.path.exists(p)), None) or shutil.which('msedge') or shutil.which('chrome')
if not browser:
    sys.exit('GESAMT: FEHLER (weder Edge noch Chrome gefunden)')

VOR = """<script>window.__f=null;window.requestAnimationFrame=f=>{window.__f=f};window.__err=[];onerror=(m,a,l)=>{__err.push(m+' '+l)};</script>"""
GEMEINSAM = r"""
const $=i=>document.getElementById(i), T=()=>KatzeTest, L=[]; let jetzt=0; const sag=(n,ok,mehr)=>L.push((ok?'ok    ':'FEHLER')+' '+innerWidth+'x'+innerHeight+' '+n+(mehr?'  ('+mehr+')':''));
function bild(n,hz){for(let i=0;i<n;i++){jetzt+=1000/(hz||60);__f(jetzt);}}
const taste=(t,code)=>{const e=new KeyboardEvent(t,{code:code,key:code,bubbles:true,cancelable:true});window.dispatchEvent(e);return e;};
const mitte=id=>{const k=$(id).getBoundingClientRect();return [k.left+k.width/2,k.top+k.height/2];};
const zeiger=(t,nr,x,y,ziel,art)=>{const e=new PointerEvent(t,{pointerId:nr,clientX:x,clientY:y,bubbles:true,cancelable:true,button:0,pointerType:art||'touch'});(ziel||window).dispatchEvent(e);return e;};
const laufen=(t,id,art)=>{const m=mitte(id);zeiger(t,11,m[0],m[1],$('lauf-feld'),art);};
const sprung=(t,art)=>{const m=mitte('k-sprung');zeiger(t,12,m[0],m[1],t==='pointerdown'?$('k-sprung'):window,art);};
"""
SKRIPT = GEMEINSAM + r"""
try{
const K=window.Katze, W=K.WERTE, DT=1/60, eing=()=>({links:false,rechts:false,sprung:false,druck:false});
/*AUTOMAT*/
bild(3);
const sichtbar=el=>{const r=el.getBoundingClientRect();return r.width>0&&r.left>=0&&r.top>=0&&r.right<=innerWidth+0.5&&r.bottom<=innerHeight+0.5;};
sag('Startbild: Los und Zurück ganz sichtbar', sichtbar($('los-knopf'))&&sichtbar($('menue-knopf')));
sag('Startbild: Zurück führt zur Startseite', /\.\.\/\.\.\/index\.html\?v=/.test($('menue-knopf').getAttribute('href')));
sag('Startbild: Wort "iPad" kommt nicht vor', !/ipad/i.test(document.body.innerText));
$('los-knopf').click(); bild(3);
sag('Los startet das Spiel', T().phase()==='spiel');
const ids=['k-links','k-rechts','k-sprung'], rs=()=>ids.map(i=>$(i).getBoundingClientRect());
const mn=Math.min(...rs().map(r=>r.width));
sag('Knöpfe ganz sichtbar und groß', ids.every(i=>sichtbar($(i)))&&sichtbar($('ende-knopf'))&&mn>=60, 'kleinster '+mn.toFixed(0)+' px, Sprung '+rs()[2].width.toFixed(0)+' px');
let s=T().zustand();
// Berührungen: zwei Daumen, Rutschen
let x0=s.x; laufen('pointerdown','k-rechts'); bild(30);
sag('◀ ▶: rechts halten läuft', s.x>x0+100);
sprung('pointerdown'); bild(12);
sag('Laufen und Springen gleichzeitig', !s.boden&&s.vx>250&&s.y<T().strecke().startY-40);
sprung('pointerup'); bild(60);
laufen('pointermove','k-links'); bild(20);
sag('Daumen rutscht ohne Absetzen von ▶ nach ◀', s.vx<-250&&T().eingabe().links&&!T().eingabe().rechts);
laufen('pointerup','k-links'); bild(20);
sag('Loslassen: Katze steht', s.vx===0&&!T().eingabe().links);
const hoch=halten=>{ bild(60); const y0=s.y; let o=0; sprung('pointerdown'); for(let i=0;i<70;i++){ if(i===halten) sprung('pointerup'); bild(1); o=Math.max(o,y0-s.y);} sprung('pointerup'); return o; };
const kurz=hoch(5), lang=hoch(60);
sag('Kurz = klein, lang = hoch', lang>kurz*1.6, kurz.toFixed(0)+' / '+lang.toFixed(0));
sprung('pointerdown','mouse'); bild(8); sag('Sprungknopf geht mit der Maus', !s.boden); sprung('pointerup','mouse'); bild(60);
laufen('pointerdown','k-rechts','mouse'); x0=s.x; bild(10); sag('Laufknopf geht mit der Maus', s.x>x0+20); laufen('pointerup','k-rechts','mouse'); bild(10);
for(const [was,ziel] of [['contextmenu',$('buehne')],['touchmove',$('k-sprung')],['touchstart',$('k-sprung')],['dblclick',$('buehne')],['selectstart',$('steuer')]]){
  const e=new Event(was,{bubbles:true,cancelable:true}); ziel.dispatchEvent(e); sag(was+' wird abgefangen', e.defaultPrevented); }
// Tasten
x0=s.x; const e1=taste('keydown','ArrowRight'); bild(20); taste('keyup','ArrowRight');
sag('Pfeiltaste rechts läuft', s.x>x0+50&&e1.defaultPrevented); bild(20);
for(const k of ['Space','ArrowUp']){ const e=taste('keydown',k); bild(8); sag('Taste '+k+' springt', !s.boden&&e.defaultPrevented); taste('keyup',k); bild(70); }
x0=s.x; taste('keydown','ArrowLeft'); bild(20); taste('keyup','ArrowLeft'); sag('Pfeiltaste links läuft', s.x<x0-50);
taste('keydown','ArrowRight'); window.dispatchEvent(new Event('blur')); bild(2); sag('Fensterwechsel: nichts bleibt hängen', !T().eingabe().rechts);
taste('keydown','Escape'); sag('Zurück aus dem Spiel: Startbild', T().phase()==='start'&&!$('start-schirm').hidden&&$('steuer').hidden);
// Katze nie verdeckt
let verdeckt=0, draussen=0, frames=0;
const pruefe=()=>{ frames++; const k=T().katze();
  if(rs().concat([$('ende-knopf').getBoundingClientRect()]).some(r=>k.rechts>r.left&&k.links<r.right&&k.unten>r.top&&k.oben<r.bottom)) verdeckt++;
  if(k.links<0||k.rechts>innerWidth||k.oben<0||k.unten>innerHeight) draussen++; };
function ganz(hz){
  $('los-knopf').click(); bild(2,hz); s=T().zustand();
  const bot=automat(T().strecke(),{plan:()=>({wand:50,vorKante:20}),halten:()=>0.45,minHalten:()=>0.1,doppelWarten:()=>0});
  let gedrueckt=false; laufen('pointerdown','k-rechts');
  for(let f=0;f<60*200&&T().phase()==='spiel';f++){
    const e=bot(s);
    if(e.druck){ if(gedrueckt) sprung('pointerup'); sprung('pointerdown'); gedrueckt=true; }
    else if(!e.sprung&&gedrueckt){ sprung('pointerup'); gedrueckt=false; }
    bild(hz/60,hz); if(T().phase()==='spiel') pruefe();
  }
  sprung('pointerup'); laufen('pointerup','k-rechts');
  return s;
}
let z=ganz(60);
sag('Ganze Strecke nur mit Berührungen: Ziel erreicht', T().phase()==='ziel'&&z.stuerze===0, z.zeit.toFixed(1)+' s, '+z.stuerze+' Abstürze');
sag('"Geschafft!" mit Zeit und Nochmal', !$('ziel-schirm').hidden&&/\d,\d s/.test($('e-zeit').textContent)&&sichtbar($('nochmal-knopf'))&&sichtbar($('zurueck-knopf')), $('e-zeit').textContent);
sag('nach dem Ziel hängt kein Knopf', !T().eingabe().rechts&&!T().eingabe().sprung);
$('nochmal-knopf').click(); sag('Nochmal startet neu', T().phase()==='spiel'&&T().zustand().zeit<0.1);
$('ende-knopf').click(); $('los-knopf').click(); bild(2); $('ende-knopf').click();
sag('Knopf Zurück im Spiel: Startbild', T().phase()==='start');
z=ganz(120);
sag('Bei 120 Bildern ebenfalls im Ziel', T().phase()==='ziel'&&z.stuerze===0, z.zeit.toFixed(1)+' s');
$('zurueck-knopf').click(); sag('Ergebnis: Zurück führt zum Startbild', T().phase()==='start');
// Hinunterfallen und zurücklaufen: Katze bleibt sichtbar
$('los-knopf').click(); bild(2); s=T().zustand(); laufen('pointerdown','k-rechts'); for(let i=0;i<400;i++){bild(1);pruefe();}
laufen('pointermove','k-links'); for(let i=0;i<400;i++){bild(1);pruefe();} laufen('pointerup','k-links');
sag('Absturz geprüft', s.stuerze>0, s.stuerze+' Abstürze');
sag('Katze nie von Knöpfen verdeckt', verdeckt===0, verdeckt+' von '+frames+' Bildern');
sag('Katze immer im Bild', draussen===0, draussen+' Bilder');
}catch(x){ sag('AUSNAHME',false,x.stack); }
sag('keine Programmfehler', __err.length===0, __err.join(';'));
$('aus').textContent='@@'+L.join('\n')+'@@';
"""
HOCH = GEMEINSAM + r"""
bild(3); sag('Hochformat (schmal): Hinweis quer halten', !$('quer-hinweis').hidden);
$('aus').textContent='@@'+L.join('\n')+'@@';
"""
BILD = GEMEINSAM + r"""
const was=location.hash.slice(1); bild(3);
if(was!=='start'){
  $('los-knopf').click(); bild(2); const z=T().zustand(), s=T().strecke();
  const wo={spiel:[1,200,0],doppel:[11,-150,0],markise:[16,-190,0],turm:[s.daecher.length-1,420,0]}[was];
  const d=s.daecher[wo[0]]; z.x=wo[1]<0?d.x+d.b+wo[1]:d.x+wo[1]; z.y=d.y; z.sicher={x:z.x,y:z.y}; bild(90);
  laufen('pointerdown','k-rechts'); if(was!=='turm'){ bild(15); sprung('pointerdown'); bild(was==='spiel'?20:32); } else bild(6);
}
// Das Foto ohne Fenster lässt die Zeichenfläche weg: deshalb als Bild daruntergelegt
const img=new Image(), cv=$('buehne'); img.src=cv.toDataURL(); img.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%'; cv.replaceWith(img);
"""

# Fenstergröße mit Rahmen, damit die sichtbare Fläche 1180x820, 1366x768 und 844x390 misst
GROESSEN = ('1204,912', '1390,860', '868,482')


def seite_bauen(ordner, skript):
    t = (spiel / 'index.html').read_text(encoding='utf-8')
    t = t.replace('<head>', '<head><base href="%s/">' % spiel.as_uri() + VOR, 1)
    t = t.replace('</body>', '<pre id="aus" hidden></pre><script>' + skript + '</script></body>')
    seite = pathlib.Path(ordner, 'test.html'); seite.write_text(t, encoding='utf-8')
    return seite


def edge(skript, hash_, groesse, mehr):
    with tempfile.TemporaryDirectory(prefix='katzetest-', ignore_cleanup_errors=True) as ordner:
        seite = seite_bauen(ordner, skript)
        return subprocess.run([browser, '--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + ordner + '/profil',
                               '--window-size=' + groesse, *mehr, seite.as_uri() + '#' + hash_], capture_output=True, timeout=600)


def lauf(skript, groesse):
    r = edge(skript, '', groesse, ['--dump-dom'])
    m = re.search(r'<pre id="aus"[^>]*>(.*?)</pre>', r.stdout.decode('utf-8', 'replace'), re.S)
    return html.unescape(m.group(1)).strip().replace('@@', '') if m and m.group(1) else 'FEHLER keine Ausgabe bei ' + groesse


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    if len(sys.argv) > 2 and sys.argv[1] == 'fotos':
        ziel = pathlib.Path(sys.argv[2]).resolve(); ziel.mkdir(parents=True, exist_ok=True)
        for g in GROESSEN:
            for h in ('start', 'spiel', 'doppel', 'markise', 'turm'):
                edge(BILD, h, g, ['--screenshot=' + str(ziel / ('%s-%s.png' % (h, g.replace(',', 'x'))))])
        print('Fotos in', ziel); sys.exit(0)
    pruefer = (wurzel / 'werkzeuge/daecherkatze-pruefen.js').read_text(encoding='utf-8')
    automat = pruefer[pruefer.index('// Testautomat'):pruefer.index('const genau =')]
    ausgaben = [lauf(SKRIPT.replace('/*AUTOMAT*/', automat), g) for g in GROESSEN]
    ausgaben.append(lauf(HOCH, '520,900'))
    text = '\n'.join(ausgaben)
    gut = 'FEHLER' not in text and text.count('ok   ') >= 100
    print(text); print('GESAMT: OK' if gut else 'GESAMT: FEHLER')
    sys.exit(0 if gut else 1)
