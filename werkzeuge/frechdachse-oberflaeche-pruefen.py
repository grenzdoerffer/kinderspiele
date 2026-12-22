# Spielt Frechdachse in der echten Oberflaeche (Edge ohne Fenster): Groessen, Knoepfe, alle neun Verstecke,
# je Stufe eine ganze Runde, zwei Finger, Pause, Zurueck, Rekord.
# Aufruf:  python werkzeuge/frechdachse-oberflaeche-pruefen.py               -> muss "GESAMT: OK" melden
#          python werkzeuge/frechdachse-oberflaeche-pruefen.py fotos ORDNER  -> Bildschirmfotos zum Ansehen
import html, os, pathlib, re, shutil, subprocess, sys, tempfile

wurzel = pathlib.Path(__file__).resolve().parent.parent
spiel = wurzel / 'spiele/frechdachse'
browser = next((p for p in [r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
                            r'C:\Program Files\Google\Chrome\Application\chrome.exe'] if os.path.exists(p)), None) or shutil.which('msedge') or shutil.which('chrome')
if not browser:
    sys.exit('GESAMT: FEHLER (weder Edge noch Chrome gefunden)')

VOR = """<script>window.__f=null;window.requestAnimationFrame=f=>{window.__f=f};window.__err=[];onerror=(m,a,l)=>{__err.push(m+' '+l)};
console.error=(...a)=>__err.push(a.join(' '));</script>"""
GEMEINSAM = r"""
const $=i=>document.getElementById(i), T=()=>FrechTest, Lg=window.FrechdachseLogik, V=Lg.VERSTECKE, Z=[]; let jetzt=0;
const sag=(n,ok,mehr)=>Z.push((ok?'ok    ':'FEHLER')+' '+innerWidth+'x'+innerHeight+' '+n+(mehr?'  ('+mehr+')':''));
function bild(n){for(let i=0;i<(n||1);i++){jetzt+=1000/60;__f(jetzt);}}
const client=(x,y)=>{const q=T().sicht();return [q.ox+x*q.m,q.oy+y*q.m];};
const zeiger=(ziel,x,y,nr)=>{const e=new PointerEvent('pointerdown',{pointerId:nr||1,clientX:x,clientY:y,bubbles:true,cancelable:true,button:0,pointerType:'touch'});ziel.dispatchEvent(e);return e;};
const tipp=(x,y,nr)=>{const p=client(x,y);return zeiger(document.elementFromPoint(p[0],p[1])||document.body,p[0],p[1],nr);};
const setze=(typ,i)=>{const s=T().zustand();const f={id:1000+i,typ:typ,versteck:i,zustand:'oben',alter:400,lebenMs:100000};s.figuren=[f];return f;};
"""
SKRIPT = GEMEINSAM + r"""
try{
localStorage.clear(); $('stufe-leicht').click(); bild(2);
const R=el=>el.getBoundingClientRect();
const ganz=el=>{const r=R(el);return r.width>0&&r.left>=-0.5&&r.top>=-0.5&&r.right<=innerWidth+0.5&&r.bottom<=innerHeight+0.5;};
const q=T().sicht();
sag('Feld ganz sichtbar und unverzerrt', q.ox>=-0.5&&q.oy>=-0.5&&Math.abs(q.m-Math.min(innerWidth/1600,innerHeight/900))<1e-9, 'Massstab '+q.m.toFixed(3));
const startTeile=['stufe-leicht','stufe-mittel','stufe-schwer','los-knopf','menue-knopf'];
sag('Startbild Leicht: alles sichtbar', startTeile.every(i=>ganz($(i)))&&ganz(document.querySelector('h1')), '');
sag('Startbild Leicht: kein Eichhörnchen-Hinweis', getComputedStyle($('warnung')).visibility==='hidden');
$('stufe-mittel').click();
sag('Startbild Mittel: Hinweis mit Bild', getComputedStyle($('warnung')).visibility==='visible'&&ganz($('warnung'))&&startTeile.every(i=>ganz($(i))));
sag('Version unten nicht über Knöpfen', R(document.querySelector('.version')).top>=R($('los-knopf')).bottom-1);
sag('Wort "iPad" kommt nicht vor', !/ipad/i.test(document.body.innerText));
sag('Startbild: Zurück führt zur Startseite', /\.\.\/\.\.\/index\.html\?v=/.test($('menue-knopf').getAttribute('href')));

// Knöpfe nie über einem Versteck
for(const st of ['leicht','mittel','schwer']){
  $('stufe-'+st).click(); $('los-knopf').click(); bild(2);
  const knoepfe=['ende-knopf','lade-knopf'].filter(i=>!$(i).hidden);
  sag(st+': Nachlade-Knopf nur ab Mittel', (st==='leicht')===$('lade-knopf').hidden);
  sag(st+': Knöpfe ganz sichtbar', knoepfe.every(i=>ganz($(i))));
  const tafeln=Array.from($('anzeige').children).filter(e=>!e.hidden);
  sag(st+': Anzeige ganz sichtbar, nichts überlappt', tafeln.every(ganz)&&tafeln.every((a,i)=>tafeln.every((b,j)=>i>=j||R(a).right<=R(b).left+0.5||R(b).right<=R(a).left+0.5)));
  let frei=true, wo='';
  for(const el of knoepfe.map($).concat(tafeln)) for(let i=0;i<9;i++){
    const p=client(V[i].x,V[i].y), rad=V[i].r*Math.max(1.2,Lg.STUFEN[st].toleranz)*q.m, r=R(el);
    const dx=Math.max(r.left-p[0],0,p[0]-r.right), dy=Math.max(r.top-p[1],0,p[1]-r.bottom);
    if(Math.hypot(dx,dy)<rad){frei=false;wo+=el.id+'/'+i+' ';}
  }
  sag(st+': kein Knopf und keine Tafel über einem Versteck', frei, wo);
  $('ende-knopf').click(); sag(st+': Zurück aus dem Spiel führt zum Startbild', T().phase()==='start'&&!$('start-schirm').hidden);
}

// Alle neun Verstecke: jeder sichtbare Punkt der Figur liegt in der Trefferfläche (knappste Stufe), Tipp trifft
$('stufe-schwer').click(); $('los-knopf').click(); bild(1);
const cv=$('buehne'), cx=cv.getContext('2d');
const pixel=()=>cx.getImageData(0,0,cv.width,cv.height).data;
for(const typ of ['dachs','gold','freund']){
  let schlecht='', kleinst=1, tipps=0;
  for(let i=0;i<9;i++){
    T().zustand().figuren=[]; T().zeichnen(true); const leer=pixel();
    setze(typ,i); T().zeichnen(true); const voll=pixel();
    let alle=0, innen=0, sx=0, sy=0; const punkte=[];
    for(let y=0;y<cv.height;y+=2) for(let x=0;x<cv.width;x+=2){
      const k=(y*cv.width+x)*4;
      if(Math.abs(voll[k]-leer[k])+Math.abs(voll[k+1]-leer[k+1])+Math.abs(voll[k+2]-leer[k+2])<60) continue;
      const fx=(x/q.dpr-q.ox)/q.m, fy=(y/q.dpr-q.oy)/q.m;
      alle++; punkte.push([fx,fy]); if(Math.hypot(fx-V[i].x,fy-V[i].y)<=V[i].r*1.1) innen++;
    }
    const anteil=alle?innen/alle:0; kleinst=Math.min(kleinst,anteil);
    if(alle<40||anteil<0.95) schlecht+=i+':'+alle+'/'+anteil.toFixed(2)+' ';
    // echter Tipp auf die Mitte der sichtbaren Figur
    const m=punkte.reduce((a,p)=>[a[0]+p[0]/alle,a[1]+p[1]/alle],[0,0]);
    setze(typ,i); T().zustand().baelle=6; T().zustand().laedt=0; tipp(m[0],m[1]);
    if(T().zustand().figuren[0].zustand==='getroffen') tipps++;
  }
  sag(typ+': an allen 9 Verstecken trifft ein Tipp auf die sichtbare Figur', tipps===9&&!schlecht, tipps+'/9, Anteil in Trefferfläche mindestens '+(kleinst*100).toFixed(0)+' % '+schlecht);
}
$('ende-knopf').click();

// Zwei Finger, Knöpfe werfen nicht, Nachladen, Pause
$('stufe-mittel').click(); $('los-knopf').click(); bild(2);
let s=T().zustand();
tipp(100,200,1); tipp(1500,200,2); sag('Zwei Finger: beide werfen', s.baelle===4);
zeiger($('ende-knopf'),10,10,3); zeiger($('lade-knopf'),...[R($('lade-knopf')).left+5,R($('lade-knopf')).top+5],4);
sag('Tipp auf Knöpfe wirft nicht, Nachladen startet', s.baelle===4&&s.laedt>0); bild(90); sag('Nachgeladen', s.baelle===6&&s.laedt===0);
for(let i=0;i<6;i++) tipp(100,200); bild(2);
sag('Leer: Knopf fällt auf', $('lade-knopf').classList.contains('leer')&&$('ball-tafel').classList.contains('leer'));
tipp(100,200); sag('Leer: Wurf ändert nichts', s.baelle===0);
const z0=s.zeit; window.dispatchEvent(new Event('blur')); bild(60);
sag('Verdeckt: Pause, Zeit steht', T().phase()==='pause'&&!$('pause-schirm').hidden&&s.zeit===z0);
tipp(800,450); sag('Pause: Tipp wirft nicht', s.baelle===0&&T().phase()==='pause'); $('pause-schirm').click(); bild(30);
sag('Nach Tipp geht es weiter', T().phase()==='spiel'&&s.zeit>z0&&s.zeit<z0+700);
$('ende-knopf').click(); sag('Abbruch zählt nicht als Rekord', localStorage.getItem('kinderspiele.frechdachse.rekord.mittel')===null);

// Je Stufe eine ganze Runde, nur mit Berührungen
for(const st of ['leicht','mittel','schwer']){
  $('stufe-'+st).click(); $('los-knopf').click(); s=T().zustand();
  let n=0, wuerfe=0, daneben=false, serie3=false;
  while(T().phase()==='spiel'&&n++<6000){
    bild(1); if(T().phase()!=='spiel') break;
    if(!$('lade-knopf').hidden&&s.baelle===0&&s.laedt===0){const r=R($('lade-knopf'));zeiger($('lade-knopf'),r.left+r.width/2,r.top+r.height/2,5);}
    if(n%4===0){const f=s.figuren.find(f=>f.zustand==='oben'&&f.typ!=='freund');
      if(f&&s.laedt===0&&s.baelle>0){tipp(V[f.versteck].x,V[f.versteck].y);wuerfe++;}}
    if($('serie').textContent==='x3'&&!$('serie').hidden) serie3=true;
  }
  const e=Lg.ergebnis(s), r=JSON.parse(localStorage.getItem('kinderspiele.frechdachse.rekord.'+st)||'null');
  sag(st+': Runde bis zum Ergebnis', T().phase()==='ergebnis'&&s.ende, (n/60).toFixed(0)+' s, '+wuerfe+' Würfe');
  sag(st+': Ergebnis stimmt', +$('e-punkte').textContent===e.punkte&&$('e-text').textContent===e.getroffen+' von '+e.erschienen+' Dachsen getroffen'&&$('e-sterne').querySelector('.stern').textContent.length===e.sterne&&$('e-krone').hidden===!e.krone&&e.punkte>0, e.punkte+' Punkte, '+e.getroffen+'/'+e.erschienen+', '+e.sterne+' Sterne, Krone '+e.krone+(serie3?', x3 gesehen':''));
  sag(st+': Rekord gespeichert und "Neuer Rekord"', !!r&&r.punkte===e.punkte&&r.sterne===e.sterne&&r.krone===e.krone&&!$('e-rekord').hidden);
  sag(st+': Ergebnis passt ins Bild', ['e-sterne','e-punkte','nochmal-knopf','zurueck-knopf','e-rekord'].every(i=>ganz($(i)))&&($('e-krone').hidden||ganz($('e-krone'))));
  $('zurueck-knopf').disabled=false; $('zurueck-knopf').click();
  sag(st+': Rekord steht am Startbild', T().phase()==='start'&&$('stufe-'+st).textContent.includes(String(e.punkte)));
}
// Schlechtere Runde überschreibt den Rekord nicht; Nochmal
const alt=localStorage.getItem('kinderspiele.frechdachse.rekord.leicht');
$('stufe-leicht').click(); $('los-knopf').click(); for(let i=0;i<5600&&T().phase()==='spiel';i++) bild(1);
sag('Ohne Wurf: Rekord bleibt, kein "Neuer Rekord"', localStorage.getItem('kinderspiele.frechdachse.rekord.leicht')===alt&&$('e-rekord').hidden);
sag('Ergebnis: Knöpfe kurz gesperrt', $('nochmal-knopf').disabled);
$('nochmal-knopf').disabled=false; $('nochmal-knopf').click(); sag('Nochmal startet neu', T().phase()==='spiel'&&T().zustand().zeit<100);
}catch(x){ sag('AUSNAHME',false,x.stack); }
sag('keine Fehler in der Konsole', __err.length===0, __err.join(';'));
$('aus').textContent='@@'+Z.join('\n')+'@@';
"""
BILD = GEMEINSAM + r"""
const was=location.hash.slice(1).split('-'); localStorage.clear();
localStorage.setItem('kinderspiele.frechdachse.rekord.leicht',JSON.stringify({punkte:640,sterne:3,krone:true}));
localStorage.setItem('kinderspiele.frechdachse.rekord.mittel',JSON.stringify({punkte:420,sterne:2,krone:false}));
$('stufe-leicht').click(); bild(2);
const lege=liste=>{const s=T().zustand(); s.figuren=liste.map(([i,typ,zu],k)=>({id:k+1,typ:typ,versteck:i,zustand:zu||'oben',alter:zu?250:400,lebenMs:100000}));};
if(was[0]==='start'){ $('stufe-mittel').click(); }
else if(was[0]==='ergebnis'){ $('stufe-mittel').click(); $('los-knopf').click(); const s=T().zustand(); s.zeit=89990; s.figuren=[]; s.erschienen=40; s.getroffen=38; s.punkte=1180; bild(3); }
else { $('stufe-'+(was[0]==='alle'?'schwer':was[0])).click(); $('los-knopf').click(); bild(2); const s=T().zustand(); s._naechsteZeit=1e9;
  if(was[0]==='leicht') lege([[0,'dachs'],[4,'gold'],[6,'dachs'],[8,'dachs']]);
  else if(was[0]==='mittel') lege([[1,'dachs'],[3,'freund'],[5,'gold'],[7,'dachs'],[8,'freund']]);
  else if(was[0]==='schwer') { lege([[0,'freund'],[2,'gold'],[3,'dachs'],[4,'freund'],[6,'dachs'],[7,'gold']]); s.serie=10; const f=s.figuren[4]; tipp(V[6].x,V[6].y); bild(14); }
  else lege([0,1,2,3,4,5,6,7,8].map(i=>[i,['dachs','gold','freund'][i%3]]));
  bild(1); T().anzeigen();
}
const img=new Image(), cv=$('buehne'); img.src=cv.toDataURL(); img.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%'; cv.replaceWith(img);
"""

# Fenstergroesse mit Rahmen -> sichtbare Flaeche
GROESSEN = {'1180x820': '1204,912', '844x390': '868,482', '667x375': '691,467', '1920x1080': '1944,1172'}


def edge(skript, hash_, groesse, mehr):
    with tempfile.TemporaryDirectory(prefix='dachstest-', ignore_cleanup_errors=True) as ordner:
        t = (spiel / 'index.html').read_text(encoding='utf-8')
        t = t.replace('<head>', '<head><base href="%s/">' % spiel.as_uri() + VOR, 1)
        t = t.replace('</body>', '<pre id="aus" hidden></pre><script>' + skript + '</script></body>')
        seite = pathlib.Path(ordner, 'test.html'); seite.write_text(t, encoding='utf-8')
        return subprocess.run([browser, '--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + ordner + '/profil',
                               '--window-size=' + groesse, *mehr, seite.as_uri() + '#' + hash_], capture_output=True, timeout=900)


def lauf(name):
    r = edge(SKRIPT, '', GROESSEN[name], ['--dump-dom'])
    m = re.search(r'<pre id="aus"[^>]*>(.*?)</pre>', r.stdout.decode('utf-8', 'replace'), re.S)
    return html.unescape(m.group(1)).strip().replace('@@', '') if m and m.group(1) else 'FEHLER keine Ausgabe bei ' + name


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    if len(sys.argv) > 2 and sys.argv[1] == 'fotos':
        ziel = pathlib.Path(sys.argv[2]).resolve(); ziel.mkdir(parents=True, exist_ok=True)
        for name, g in GROESSEN.items():
            for h in ('start', 'leicht', 'mittel', 'schwer', 'alle', 'ergebnis'):
                edge(BILD, h, g, ['--screenshot=' + str(ziel / ('%s-%s.png' % (h, name)))])
        print('Fotos in', ziel); sys.exit(0)
    text = '\n'.join(lauf(g) for g in GROESSEN)
    gut = 'FEHLER' not in text and text.count('ok   ') >= 4 * 40
    print(text); print('GESAMT: OK' if gut else 'GESAMT: FEHLER')
    sys.exit(0 if gut else 1)
