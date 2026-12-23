# Prüft die Dächerkatze in der echten Oberfläche (Edge ohne Fenster): Startbild, Zurück, Tasten, nachgestellte Berührungen,
# Anzeige, Leben, Ergebnis mit Sternen und Bestzeit, Speichern (auch wenn es nicht geht), Kachel auf der Startseite.
# Ob die Strecke zu schaffen ist, prüft werkzeuge/daecherkatze-pruefen.js.
# Aufruf:  python werkzeuge/daecherkatze-oberflaeche-pruefen.py               -> muss "GESAMT: OK" melden
#          python werkzeuge/daecherkatze-oberflaeche-pruefen.py fotos ORDNER  -> Bildschirmfotos zum Ansehen
import html, os, pathlib, re, shutil, subprocess, sys, tempfile

wurzel = pathlib.Path(__file__).resolve().parent.parent
spiel = wurzel / 'spiele/daecherkatze'
browser = next((p for p in [r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
                            r'C:\Program Files\Google\Chrome\Application\chrome.exe'] if os.path.exists(p)), None) or shutil.which('msedge') or shutil.which('chrome')
if not browser:
    sys.exit('GESAMT: FEHLER (weder Edge noch Chrome gefunden)')

VOR = """<script>window.__f=null;window.requestAnimationFrame=f=>{window.__f=f};window.__err=[];onerror=(m,a,l)=>{__err.push(m+' '+l)};
try{localStorage.clear()}catch(e){}
if(location.hash==='#ohnespeicher'){Object.defineProperty(window,'localStorage',{get(){throw new Error('gesperrt')}});}</script>"""
GEMEINSAM = r"""
const $=i=>document.getElementById(i), T=()=>KatzeTest, L=[]; let jetzt=0; const sag=(n,ok,mehr)=>L.push((ok?'ok    ':'FEHLER')+' '+innerWidth+'x'+innerHeight+' '+n+(mehr?'  ('+mehr+')':''));
function bild(n,hz){for(let i=0;i<n;i++){jetzt+=1000/(hz||60);__f(jetzt);}}
const taste=(t,code)=>{const e=new KeyboardEvent(t,{code:code,key:code,bubbles:true,cancelable:true});window.dispatchEvent(e);return e;};
const mitte=id=>{const k=$(id).getBoundingClientRect();return [k.left+k.width/2,k.top+k.height/2];};
const zeiger=(t,nr,x,y,ziel)=>{const e=new PointerEvent(t,{pointerId:nr,clientX:x,clientY:y,bubbles:true,cancelable:true,button:0,pointerType:'touch'});(ziel||window).dispatchEvent(e);return e;};
const laufen=(t,id)=>{const m=mitte(id);zeiger(t,11,m[0],m[1],$('lauf-feld'));};
const sprung=t=>{const m=mitte('k-sprung');zeiger(t,12,m[0],m[1],t==='pointerdown'?$('k-sprung'):window);};
const sichtbar=el=>{const r=el.getBoundingClientRect();return r.width>0&&r.left>=-0.5&&r.top>=-0.5&&r.right<=innerWidth+0.5&&r.bottom<=innerHeight+0.5;};
"""
SKRIPT = GEMEINSAM + r"""
addEventListener('load',async()=>{ await KatzeBilder.fertig;
try{
const ohne=location.hash==='#ohnespeicher';
bild(3);
const knoepfe=['menue-knopf'].concat(...['strecke1','strecke2'].map(w=>['leicht','mittel','schwer'].map(s=>'k-'+w+'-'+s)));
sag('Startbild: zwei Reihen mit je drei Stufen und Zurück ganz sichtbar, ohne Scrollen, große Flächen', knoepfe.every(i=>sichtbar($(i))&&$(i).getBoundingClientRect().height>=50)&&$('start-schirm').scrollHeight<=innerHeight+1&&sichtbar(document.querySelector('#start-schirm h1'))&&sichtbar(document.querySelector('.klein')));
sag('Startbild: Satz zum Doppelsprung', /Doppelsprung/.test($('start-schirm').innerText));
sag('Alle Bilder geladen', ['katze','dachkante','stegkante','uhrturm','leuchtturm','wand-holz-licht'].every(n=>KatzeBilder.bild(n)));
sag('Startbild: Wort "iPad" kommt nicht vor', !/ipad/i.test(document.body.innerText));
sag('Startbild: Zurück führt zur Startseite', /\.\.\/\.\.\/index\.html\?v=/.test($('menue-knopf').getAttribute('href')));
for(const w of ['strecke1','strecke2']) for(const [st,leben] of [['leicht',0],['mittel',3],['schwer',2]]){
  $('k-'+w+'-'+st).click(); bild(3); let z=T().zustand(), s=T().strecke();
  sag(st+': ein Tipp startet', T().phase()==='spiel'&&T().stufe()===st&&s.stufe===st&&T().welche()===w);
  sag(st+': Anzeige Glühwürmchen und Leben', $('a-licht').textContent==='0/15'&&sichtbar($('a-licht'))&&(leben?$('a-leben').textContent==='●'.repeat(leben):$('a-leben-feld').hidden));
  const ids=['k-links','k-rechts','k-sprung','ende-knopf'];
  const k=$('a-licht').parentElement.getBoundingClientRect(), e=$('ende-knopf').getBoundingClientRect();
  sag(st+': Knöpfe sichtbar, Anzeige überlappt Zurück nicht', ids.every(i=>sichtbar($(i)))&&k.left>e.right);
  const x0=z.x; laufen('pointerdown','k-rechts'); bild(30); sprung('pointerdown'); bild(10);
  sag(st+': Laufen und Springen mit zwei Fingern', z.x>x0+100&&!z.boden); sprung('pointerup'); bild(60);
  // erstes Glühwürmchen einsammeln, dann hinunterfallen
  const g=s.gluehwuerm[0]; z.x=g.x-10; z.y=g.y+20; z.boden=false; z.vy=0; bild(3); z.x=Math.max(200,z.x-200); z.y=s.startY; z.boden=true; z.vx=0; bild(2);
  sag(st+': Glühwürmchen wird gezählt', z.anzahl>=1&&$('a-licht').textContent===z.anzahl+'/15', $('a-licht').textContent);
  laufen('pointerup','k-rechts');
  const hatte=z.anzahl, fall=()=>{ z.y=2000; z.boden=false; z.auf=-1; bild(4); };
  fall();
  if(leben){ sag(st+': Absturz kostet ein Leben, Glühwürmchen bleiben', z.leben===leben-1&&z.anzahl===hatte&&$('a-leben').textContent.startsWith('●'.repeat(leben-1)+'○'));
    for(let i=1;i<leben;i++) fall();
    sag(st+': ohne Leben "Leider abgestürzt"', T().phase()==='verloren'&&!$('aus-schirm').hidden&&sichtbar($('wieder-knopf'))&&sichtbar($('zurueck2-knopf')));
    $('wieder-knopf').click(); bild(2); z=T().zustand();
    sag(st+': Nochmal beginnt von vorn', T().phase()==='spiel'&&z.leben===leben&&z.anzahl===0&&z.x<200);
  } else { for(let i=0;i<9;i++) fall(); sag(st+': beliebig viele Versuche', T().phase()==='spiel'&&z.stuerze===10&&z.anzahl===hatte); }
  // Laterne, Ziel und Ergebnis
  z=T().zustand(); s=T().strecke();
  const l=s.laternen[0]; z.x=l.x-20; z.y=l.y; z.boden=true; laufen('pointerdown','k-rechts'); bild(20); laufen('pointerup','k-rechts');
  sag(st+': Laterne geht an', z.laterne>=0);
  z.y=2000; z.boden=false; bild(3); sag(st+': weiter an der Laterne', Math.abs(z.x-s.laternen[z.laterne].x)<1);
  if(st==='leicht'){ z.stuerze=0; z.gesammelt=z.gesammelt.map(()=>true); z.anzahl=15; }
  z.x=s.zielX-40; z.y=s.turmY; z.boden=true; z.zeit=75; laufen('pointerdown','k-rechts'); bild(30); laufen('pointerup','k-rechts');
  sag(st+': am Uhrturm leuchtet erst die Stadt', T().phase()==='fest'&&$('ziel-schirm').hidden);
  bild(200);
  sag(st+': Ergebnis mit Sternen, Zahlen und Nochmal', T().phase()==='ziel'&&['nochmal-knopf','zurueck-knopf','e-sterne'].every(i=>sichtbar($(i)))&&/\/15/.test($('e-licht').textContent)&&$('e-best').textContent==='neu!', $('e-sterne').textContent+' '+$('e-licht').textContent+' '+$('e-zeit').textContent);
  if(st==='leicht') sag('alle drei Sterne', $('e-sterne').textContent==='★★★');
  else sag(st+': mit Absturz nur der Zielstern', $('e-sterne').textContent==='★☆☆');
  sag(w+' '+st+': Knopf "Hafen" nur nach der Altstadt', w==='strecke1'?sichtbar($('weiter-knopf'))&&$('weiter-knopf').textContent==='Hafen':$('weiter-knopf').hidden);
  if(w==='strecke1'){ $('weiter-knopf').click(); bild(2); sag(st+': "Strecke 2" startet in derselben Stufe', T().phase()==='spiel'&&T().welche()==='strecke2'&&T().stufe()===st); $('ende-knopf').click(); } else $('zurueck-knopf').click();
  bild(2);
  sag(st+': Zurück zum Startbild, Sterne dort sichtbar', T().phase()==='start'&&$('sterne-'+w+'-'+st).textContent===(st==='leicht'?'★★★':'★☆☆'));
  if(!ohne) sag(w+' '+st+': gespeichert', localStorage.getItem('kinderspiele.daecherkatze.sterne.'+w+'.'+st)===(st==='leicht'?'7':'1')&&+localStorage.getItem('kinderspiele.daecherkatze.bestzeit.'+w+'.'+st)>70);
}
// Sterne bleiben aus früheren Läufen
$('k-strecke1-leicht').click(); bild(2); let z=T().zustand(), s=T().strecke(); z.stuerze=2; z.x=s.zielX-30; z.y=s.turmY; z.zeit=99; laufen('pointerdown','k-rechts'); bild(30); laufen('pointerup','k-rechts'); bild(200);
sag('Sterne bleiben, Bestzeit bleibt die bessere', $('e-sterne').textContent==='★☆☆'&&$('e-best').textContent!=='neu!');
$('zurueck-knopf').click(); sag('Startbild behält drei Sterne', $('sterne-strecke1-leicht').textContent==='★★★');
// Tasten
const e1=taste('keydown','Space'); taste('keyup','Space'); bild(2); sag('Leertaste startet', T().phase()==='spiel'&&e1.defaultPrevented);
z=T().zustand(); taste('keydown','ArrowRight'); bild(30); taste('keydown','ArrowUp'); bild(8); sag('Pfeiltasten laufen und springen', z.x>200&&!z.boden); taste('keyup','ArrowUp'); taste('keyup','ArrowRight');
taste('keydown','Escape'); sag('Zurück aus dem Spiel: Startbild', T().phase()==='start');
for(const was of ['contextmenu','dblclick','touchmove','selectstart']){ const e=new Event(was,{bubbles:true,cancelable:true}); $('buehne').dispatchEvent(e); sag(was+' wird abgefangen', e.defaultPrevented); }
}catch(x){ sag('AUSNAHME',false,x.stack); }
sag('keine Programmfehler'+(location.hash?' (ohne Speichern)':''), __err.length===0, __err.join(';'));
$('aus').textContent='@@'+L.join('\n')+'@@';
});
"""
HOCH = GEMEINSAM + r"""
bild(3); sag('Hochformat (schmal): Hinweis quer halten', !$('quer-hinweis').hidden);
$('aus').textContent='@@'+L.join('\n')+'@@';
"""
BILD = GEMEINSAM + r"""
const was=location.hash.slice(1); bild(3);
const stufe={korb:'mittel',ziegel:'schwer'}[was]||'mittel';
const welche={korb:'strecke2',ziegel:'strecke2'}[was]||'strecke1';
if(was!=='start'){
  $('k-'+welche+'-'+stufe).click(); bild(2); const z=T().zustand(), s=T().strecke();
  const setze=(x,y)=>{z.x=x;z.y=y;z.boden=true;z.auf=-1;z.laterne=s.laternen.filter(l=>l.x<x).length-1;bild(100);};
  if(was==='spiel'){ setze(200,s.startY); laufen('pointerdown','k-rechts'); bild(40); sprung('pointerdown'); bild(18); }
  if(was==='laterne'){ const l=s.laternen[1]; setze(l.x+40,l.y); }
  if(was==='korb'){ const m=s.stege.find(m=>m.art==='korb'); const d=s.daecher.filter(d=>d.x+d.b<=m.x).pop(); setze(d.x+d.b-60,d.y); }
  if(was==='ziegel'){ const m=s.stege.find(m=>m.art==='broeckel'); z.x=m.x+m.b/2;z.y=m.y;z.boden=true;z.laterne=0;bild(1);z.x=m.x+m.b/2;bild(55); }
  if(was==='ergebnis'){ z.gesammelt=z.gesammelt.map((v,i)=>i<13); z.anzahl=13; setze(s.zielX-30,s.turmY); laufen('pointerdown','k-rechts'); bild(30); bild(200); }
}
try{ const img=new Image(), cv=$('buehne'); img.src=cv.toDataURL(); img.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%'; cv.replaceWith(img); }catch(e){}
"""

# Fenstergröße mit Rahmen, damit die sichtbare Fläche 1180x820, 1366x768 und 844x390 misst
GROESSEN = ('1204,912', '1390,860', '868,482')


def seite_bauen(ordner, skript):
    t = (spiel / 'index.html').read_text(encoding='utf-8')
    t = t.replace('<head>', '<head><base href="%s/">' % spiel.as_uri() + VOR, 1)
    t = t.replace('</body>', '<pre id="aus" hidden></pre><script>' + skript + '</script></body>')
    seite = pathlib.Path(ordner, 'test.html'); seite.write_text(t, encoding='utf-8')
    return seite


def edge(adresse, groesse, mehr, ordner):
    return subprocess.run([browser, '--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + ordner + '/profil',
                           '--window-size=' + groesse, *mehr, adresse], capture_output=True, timeout=300)


def lauf(skript, groesse, hash_=''):
    with tempfile.TemporaryDirectory(prefix='katzetest-', ignore_cleanup_errors=True) as ordner:
        r = edge(seite_bauen(ordner, skript).as_uri() + hash_, groesse, ['--dump-dom'], ordner)
    m = re.search(r'<pre id="aus"[^>]*>(.*?)</pre>', r.stdout.decode('utf-8', 'replace'), re.S)
    return html.unescape(m.group(1)).strip().replace('@@', '') if m and m.group(1) else 'FEHLER keine Ausgabe bei ' + groesse


def foto(adresse, groesse, datei, ordner):
    edge(adresse, groesse, ['--screenshot=' + str(datei)], ordner)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    if len(sys.argv) > 2 and sys.argv[1] == 'fotos':
        ziel = pathlib.Path(sys.argv[2]).resolve(); ziel.mkdir(parents=True, exist_ok=True)
        for g in GROESSEN:
            name = g.replace(',', 'x')
            for h in ('start', 'spiel', 'laterne', 'korb', 'ziegel', 'ergebnis'):
                with tempfile.TemporaryDirectory(prefix='katzetest-', ignore_cleanup_errors=True) as o:
                    foto(seite_bauen(o, BILD).as_uri() + '#' + h, g, ziel / ('%s-%s.png' % (h, name)), o)
            with tempfile.TemporaryDirectory(prefix='katzetest-', ignore_cleanup_errors=True) as o:
                foto((wurzel / 'index.html').as_uri(), g, ziel / ('startseite-%s.png' % name), o)
        print('Fotos in', ziel); sys.exit(0)
    ausgaben = [lauf(SKRIPT, g) for g in GROESSEN]
    ausgaben.append(lauf(SKRIPT, GROESSEN[0], '#ohnespeicher'))
    ausgaben.append(lauf(HOCH, '520,900'))
    start = (wurzel / 'index.html').read_text(encoding='utf-8')
    ok = bool(re.search(r'href="spiele/daecherkatze/\?v=%s"' % (spiel / 'version.txt').read_text().strip(), start))
    ausgaben.append(('ok    ' if ok else 'FEHLER') + ' Kachel auf der Startseite zeigt auf die aktuelle Version')
    text = '\n'.join(ausgaben)
    gut = 'FEHLER' not in text and text.count('ok   ') >= 300
    print(text); print('GESAMT: OK' if gut else 'GESAMT: FEHLER')
    sys.exit(0 if gut else 1)
