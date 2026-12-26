# Spielt Pferdesport in der echten Oberfläche (Chrome oder Edge ohne Fenster): Auswahl, Sprungknopf, Tasten,
# Zurück, Ergebnis, Rekord, Knopfgrößen und Überlappungen bei mehreren Fenstergrößen.
# Aufruf:  python werkzeuge/pferdesport-oberflaeche-pruefen.py [--bilder ORDNER]     -> muss "GESAMT: OK" melden
import html, os, pathlib, re, shutil, subprocess, sys, tempfile
sys.stdout.reconfigure(encoding='utf-8')

wurzel = pathlib.Path(__file__).resolve().parent.parent
# PFERD_ORDNER: anderer Stand des Spiels zum Vergleich (dann nur die Messung der ruhigen Kamera).
spiel = pathlib.Path(os.environ.get('PFERD_ORDNER') or wurzel / 'spiele/pferdesport').resolve()
# Chrome zuerst: Edge ohne Fenster gibt auf manchen Rechnern nichts zurück.
browser = next((p for p in [r'C:\Program Files\Google\Chrome\Application\chrome.exe', r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
                            r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Microsoft\Edge\Application\msedge.exe']
                if os.path.exists(p)), None) or shutil.which('chrome') or shutil.which('msedge')
if not browser:
    sys.exit('GESAMT: FEHLER (weder Edge noch Chrome gefunden)')

# Eigene Uhr: die Bilder werden von Hand weitergeschaltet, damit alles sofort und immer gleich abläuft.
VOR = """<script>window.__f=null;window.__t=0;window.requestAnimationFrame=f=>{window.__f=f};performance.now=()=>window.__t;
HTMLImageElement.prototype.decode=undefined;
window.__err=[];onerror=(m,a,l)=>{__err.push(m+' '+l)};try{localStorage.clear()}catch(e){}</script>"""
GEMEINSAM = r"""
const $=i=>document.getElementById(i), T=()=>PferdTest, L=[]; const sag=(n,ok,mehr)=>L.push((ok?'ok    ':'FEHLER')+' '+n+(mehr?'  ('+mehr+')':''));
function bild(n,fps){for(let i=0;i<n;i++){__t+=1000/(fps||60);__f(__t);}}
const zeiger=(typ,id,ziel)=>(ziel||window).dispatchEvent(new PointerEvent(typ,{pointerId:id,bubbles:true,cancelable:true,button:0,pointerType:'touch'}));
const taste=(typ,code)=>{const e=new KeyboardEvent(typ,{code:code,key:code==='Space'?' ':code,bubbles:true,cancelable:true});window.dispatchEvent(e);return e;};
const Z=()=>T().zustand();
const naechstes=()=>{const s=Z();return s&&s.stufe.hindernisse[s.nr];};
const ab=()=>{const s=Z(),h=naechstes();if(!h||s.modus!=='galopp'||s.wunsch)return false;const f=Regeln.fenster(h,Regeln.bahn(s.v,Infinity));return s.x>=(f[0]+f[1])/2-s.v/120;};
const bisNah=(vor)=>{for(let i=0;i<4000;i++){const s=Z(),h=naechstes();if(s.modus==='galopp'&&h&&s.x>=h.x-(vor||5))break;bild(1);}};
// Ein ganzer Ritt: in der Mitte des Feldes springen und voll halten; mit gas=true dabei "Schneller" halten
const warte=async()=>{for(let i=0;i<1500&&T().phase()!=='spiel';i++)await new Promise(r=>setTimeout(r,20));};
const start=async k=>{$(k||'start-springen').click();await warte();__t+=1;};
function ritt(gas){let halt=0,maxV=0;if(gas)zeiger('pointerdown',9,$('gas-knopf'));for(let i=0;i<12000&&T().phase()!=='ende';i++){if(halt&&--halt===0)zeiger('pointerup',1);if(ab()){zeiger('pointerdown',1,$('sprung-knopf'));halt=30;}bild(1);if(Z())maxV=Math.max(maxV,Z().v);}zeiger('pointerup',9);return maxV;}
const figur=(art,id)=>document.querySelector('.figur[data-art="'+art+'"][data-id="'+id+'"]');
"""
# Ruhige Kamera: Aus den Zeichenbefehlen jedes Bildes wird gemessen, wo Sand, Zaunpfosten, Hindernis,
# Absprungfeld, Pferd und Marke wirklich liegen.
RUHE = GEMEINSAM + r"""
let F=null; const P=CanvasRenderingContext2D.prototype, haupt=$('buehne').getContext('2d');
const dpr=()=>Math.min(devicePixelRatio||1,2);
const um=(name,fn)=>{const alt=P[name];P[name]=function(...a){if(this===haupt&&F)fn.apply(this,a);return alt.apply(this,a);};};
let pfad=[];
um('beginPath',function(){pfad=[];});
um('moveTo',function(x,y){pfad.push([x,y]);}); um('lineTo',function(x,y){pfad.push([x,y]);});
um('fill',function(){const t=this.getTransform(),p=pfad;if(Math.abs(t.a-dpr())>1e-6)return;
  if(p.length===4&&Math.abs(p[0][1]-p[1][1])<1e-6&&Math.abs(p[2][1]-p[3][1])<1e-6&&p[1][0]>p[0][0])F.felder.push({x:(p[0][0]+p[1][0])/2,b:p[1][0]-p[0][0],p:p.slice()});
  if(p.length===3&&this.fillStyle==='#ffc61a')F.marke=p[0][0];});
um('ellipse',function(x){if(String(this.fillStyle).replace(/ /g,'')==='rgba(95,68,38,0.3)')F.schatten=x;});
um('fillRect',function(x,y,b,h){if(this.fillStyle==='#f6f3ee'&&b/h>0.12&&b/h<0.15&&F.pfosten===null)F.pfosten=x;});
um('drawImage',function(img,...a){
  if(Bilder.fest.sand===img&&!F.sand)F.sand={x:a[0],b:a[2]-0.7};
  const bp=Bilder.paar(); if(!bp||a.length!==8)return;
  for(const mo in bp.boegen) if(bp.boegen[mo].cv===img){const bo=bp.boegen[mo],i=Math.round(a[0]/bo.zb)+Math.round(a[1]/bo.zh)*bo.spalten;
    F.koerper.push(a[4]+Masse.bewegungen[mo].koerper[i][0]*a[6]/Masse.zelle[0]);}});
const stAlt=Hindernisse.staender; Hindernisse.staender=function(c,h,hinten,b){if(F&&hinten&&c===haupt){const t=c.getTransform();F.hind.push({k:h.x,x:t.e/dpr(),s:t.a/dpr(),y:t.f/dpr()});}return stAlt.call(this,c,h,hinten,b);};
const rund=(d,n)=>{d=((d%n)+n)%n;return d>n/2?d-n:d;};
(async()=>{try{
bild(3); await start();
const max={sand:0,zaun:0,feld:0,s:0,boden:0,pferd:0,marke:0}, erst={}; let bilder=0,messungen=0,vmin=9,vmax=0,spruenge=0,landungen=0,falschDrin=0,drinBilder=0;
let s0=null,boden0=null,sch0=null,mk0=null,kMin=1e9,kMax=-1e9,vorher='galopp',halt=0,gas=false,letzteNr=-1,weg=0,abwuerfe=0;
for(let i=0;i<14000&&T().phase()!=='ende';i++){
  if(i%150===75){gas=!gas;zeiger(gas?'pointerdown':'pointerup',9,$('gas-knopf'));}
  if(halt&&--halt===0)zeiger('pointerup',1);
  const s=Z(),h=naechstes();
  if(s.nr!==letzteNr){letzteNr=s.nr;weg=[0,2.0,0,-2.3][s.nr%4];}
  if(!halt&&h&&s.modus==='galopp'&&!s.wunsch){const f=Regeln.fenster(h,Regeln.bahn(s.v,Infinity));if(s.x>=(f[0]+f[1])/2+weg){zeiger('pointerdown',1,$('sprung-knopf'));halt=s.nr%3===2?9:30;weg=0;}}
  F={felder:[],hind:[],koerper:[],sand:null,pfosten:null,schatten:null,marke:null}; bild(1);
  const z=Z(); if(!z)break;
  abwuerfe=z.gefallen.filter(Boolean).length;
  if(z.modus==='sprung'&&vorher!=='sprung')spruenge++; if(z.modus==='galopp'&&vorher==='sprung')landungen++; vorher=z.modus;
  if(z.modus!=='galopp'&&z.modus!=='sprung')continue;       // Verweigern und Vorbeireiten ausgenommen
  vmin=Math.min(vmin,z.v);vmax=Math.max(vmax,z.v); bilder++;
  if(F.schatten!==null){if(sch0===null)sch0=F.schatten;max.pferd=Math.max(max.pferd,Math.abs(F.schatten-sch0));}
  F.koerper.forEach(x=>{kMin=Math.min(kMin,x);kMax=Math.max(kMax,x);});
  if(F.marke!==null){if(mk0===null)mk0=F.marke;max.marke=Math.max(max.marke,Math.abs(F.marke-mk0));}
  for(const o of F.hind){
    if(s0===null){s0=o.s;boden0=o.y;} max.s=Math.max(max.s,Math.abs(o.s-s0)*15);max.boden=Math.max(max.boden,Math.abs(o.y-boden0));
    const feld=F.felder.filter(f=>f.x<o.x&&f.x>o.x-6*o.s).sort((a,b)=>b.b-a.b)[0];
    const w={sand:F.sand&&[o.x-F.sand.x,F.sand.b],zaun:F.pfosten!==null&&[o.x-F.pfosten,2*o.s],feld:feld&&[o.x-feld.x,1e9]};
    for(const k in w){if(!w[k])continue;const n=o.k+k;if(!(n in erst))erst[n]=w[k][0];max[k]=Math.max(max[k],Math.abs(rund(w[k][0]-erst[n],w[k][1])));messungen++;}
    // Marke, Feld und Wertung benutzen denselben Punkt: das Feld leuchtet genau dann, wenn die Marke darin liegt
    if(F.marke!==null&&z.modus==='galopp'&&z.stufe.hindernisse[z.nr]&&o.k===z.stufe.hindernisse[z.nr].x&&feld&&T().drin){
      // Kanten des Felds auf der Linie der Hufe (y = Boden): dort gilt es
      const [a,b,c,d_]=feld.p, y=o.y*1, li=a[0]+(d_[0]-a[0])*(y-a[1])/(d_[1]-a[1]), re=b[0]+(c[0]-b[0])*(y-b[1])/(c[1]-b[1]);
      const d=Math.max(li-F.marke,F.marke-re); if(T().drin())drinBilder++; if(Math.abs(d)>1&&(d<0)!==T().drin())falschDrin++;}
  }
}
sag('ganzer Ritt gemessen: wechselndes Tempo, Sprünge, Abwürfe, Landungen', bilder>1200&&messungen>2000&&vmax-vmin>1.5&&spruenge>=10&&landungen>=10&&abwuerfe>=2, bilder+' Bilder, '+messungen+' Messungen, Tempo '+vmin.toFixed(1)+' bis '+vmax.toFixed(1)+', '+spruenge+' Sprünge, '+abwuerfe+' Abwürfe');
for(const [k,n] of [['feld','Hindernis zu Absprungfeld'],['zaun','Hindernis zu Zaunpfosten'],['sand','Hindernis zu festem Punkt im Sand'],['boden','Bodenlinie'],['pferd','Pferdeposition']]) sag(n+' ändert sich höchstens 1 Pixel', max[k]<=1, max[k].toFixed(2)+' px');
sag('Maßstab bleibt gleich', max.s<=0.01, max.s.toFixed(2)+' px auf 15 m');
sag('Pferdebild wandert nicht seitlich (Galopp, Sprung, Landung)', kMax-kMin<=0.06*s0, (kMax-kMin).toFixed(1)+' px = '+((kMax-kMin)/s0*100).toFixed(0)+' cm');
if(mk0!==null){sag('goldene Marke immer an derselben Stelle, unter den Vorderhufen', max.marke<=1&&Math.abs(mk0-sch0-0.55*s0)<=1, max.marke.toFixed(2)+' px');
  sag('Feld leuchtet genau, wenn die Marke darin liegt', falschDrin===0&&drinBilder>20, drinBilder+' Bilder leuchtend, '+falschDrin+' falsch');}
else sag('goldene Marke vorhanden', false);
}catch(x){L.push('FEHLER '+x.stack)}
L.push(__err.length?'FEHLER Seite: '+__err.join('; '):'ok    keine Fehlermeldungen');
const p=document.createElement('pre'); p.id='aus'; p.textContent=L.join('\n'); document.body.appendChild(p);
})();
"""
PROBE = GEMEINSAM + r"""
(async()=>{try{
bild(3);
const drin=e=>{const k=e.getBoundingClientRect();return k.left>=-0.5&&k.top>=-0.5&&k.right<=innerWidth+0.5&&k.bottom<=innerHeight+0.5&&k.width>0;};
const frei=(a,b)=>{const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();return x.right<=y.left+1||y.right<=x.left+1||x.bottom<=y.top+1||y.bottom<=x.top+1;};
const hauptTeile=[$('menue-knopf'),$('haupt-springen'),$('haupt').querySelector('h1'),$('start-springen'),$('tipp'),$('start-galopp'),...$('galopp-stufen').children,$('aussehen-knopf')];
sag('Startbild passt ins Fenster '+innerWidth+'x'+innerHeight, hauptTeile.every(drin), hauptTeile.filter(e=>!drin(e)).map(e=>e.id||e.textContent).join(','));
// Die linke obere Ecke des Pferdebilds ist leer, dort darf "Zurück" liegen
{ const s=[]; hauptTeile.forEach((a,i)=>hauptTeile.slice(i+1).forEach(b=>{if(!frei(a,b)&&!(a.id==='menue-knopf'&&b.id==='haupt-springen'))s.push((a.id||a.textContent)+'/'+(b.id||b.textContent));})); sag('Startbild: nichts überlappt', !s.length&&frei($('aussehen-knopf'),$('haupt').querySelector('.version')), s.join(' ')); }
sag('Startbild: Text passt in die Knöpfe, alles mindestens 44 px hoch', [$('start-springen'),$('start-galopp'),...$('galopp-stufen').children,$('aussehen-knopf')].every(b=>b.scrollWidth<=b.clientWidth+1&&b.scrollHeight<=b.clientHeight+1&&b.getBoundingClientRect().height>=43.5));
sag('Erklärung steht vor dem ersten Ritt da', !$('tipp').hidden&&$('rekord').textContent==='noch kein Rekord');
$('aussehen-knopf').click();
sag('"Pferd und Farbe" öffnet die Auswahl', $('haupt').hidden&&!$('start-schirm').hidden&&$('renn-start').hidden);
const startTeile=[...document.querySelectorAll('.figur'),$('wahl-zurueck'),$('vorschau'),$('start-schirm').querySelector('h1')];
sag('Auswahl passt ins Fenster', startTeile.every(drin));
sag('Vorschau ist groß', $('vorschau').getBoundingClientRect().height>=innerHeight*0.45, Math.round($('vorschau').getBoundingClientRect().height)+' px');
sag('Auswahlflächen groß genug', [...document.querySelectorAll('.figur')].every(b=>{const k=b.getBoundingClientRect();return k.width>=64&&k.height>=64;}));
sag('Auswahl und Knöpfe überlappen nicht', frei($('wahl-pferd'),$('wahl-reiterin'))&&frei($('wahl-zurueck'),$('start-schirm').querySelector('h1')));
const wisch=ziel=>{const e=new Event('touchmove',{bubbles:true,cancelable:true});e.touches=[{}];ziel.dispatchEvent(e);return !e.defaultPrevented;};
const fest=!wisch($('wahl-pferd')), hoch=document.createElement('div');hoch.style.cssText='min-height:2000px;grid-column:1';$('start-schirm').appendChild(hoch);
sag('Menü wischbar nur, wenn es nicht passt; die Spielfläche nie', fest&&wisch($('wahl-pferd'))&&!wisch($('buehne')));hoch.remove();
figur('pferd','rappe').click(); figur('reiterin','blau').click();
sag('Wahl wird gemerkt', localStorage.getItem('kinderspiele.pferdesport.pferd')==='rappe'&&localStorage.getItem('kinderspiele.pferdesport.reiterin')==='blau'&&T().paar().pferd==='rappe');
$('wahl-zurueck').click(); sag('Zurück aus der Auswahl führt zum Startbild', !$('haupt').hidden&&$('start-schirm').hidden&&$('haupt-springen').src.includes('rappe-blau'), $('haupt-springen').src.split('/').pop());
await start(); bild(30);
sag('Start', T().phase()==='spiel'&&!$('sprung-knopf').hidden&&!$('gas-knopf').hidden, T().phase()+' '+$('lade-text').textContent+' '+__err.join());
const k=$('sprung-knopf').getBoundingClientRect(), g=$('gas-knopf').getBoundingClientRect();
sag('Sprung rechts unten, Schneller links unten, beide groß', k.width>=96&&g.width>=96&&drin($('sprung-knopf'))&&drin($('gas-knopf'))&&k.right>innerWidth-60&&g.left<60&&k.bottom>innerHeight-60&&g.bottom>innerHeight-60, Math.round(k.width)+' px');
sag('Leiste passt', [...$('leiste').children].every(drin)&&frei($('leiste'),$('sprung-knopf')));
const sicht=T().sicht();
sag('Absprungfeld liegt über den Knöpfen', sicht.boden+0.34*sicht.s<=Math.min(k.top,g.top), Math.round(sicht.boden+0.34*sicht.s)+' <= '+Math.round(k.top));
sag('Pferd samt Reiterin passt beim höchsten Sprung ins Bild', sicht.boden-4.1*sicht.s>=-4, Math.round(sicht.boden-4.1*sicht.s)+' px');
// Kurz tippen und lang halten
bisNah(5); zeiger('pointerdown',1,$('sprung-knopf')); const sofort=Z().modus==='sprung'||!!Z().wunsch; bild(3); zeiger('pointerup',1);
sag('Sprung beginnt sofort bei der Berührung', sofort&&Z().modus==='sprung');
const kurz=Regeln.bahn(Z().sprung.v,Z().sprung.dauer).gipfel; bild(100);
bisNah(5); zeiger('pointerdown',1,$('sprung-knopf')); bild(30); zeiger('pointerup',1); const lang=Z().sprung?Regeln.bahn(Z().sprung.v,Z().sprung.dauer).gipfel:0;
sag('länger halten springt höher', kurz<1.2&&lang>1.89, kurz.toFixed(2)+' / '+lang.toFixed(2)+' m');
bild(100);
// Zwei Daumen gleichzeitig
const v0=Z().v; zeiger('pointerdown',7,$('gas-knopf')); bild(60); const v1=Z().v; bisNah(5); zeiger('pointerdown',8,$('sprung-knopf')); bild(2);
sag('beide Knöpfe gleichzeitig: schneller und springen', v1>v0+1&&Z().modus==='sprung'&&$('gas-knopf').classList.contains('gedrueckt')&&$('sprung-knopf').classList.contains('gedrueckt'));
zeiger('pointerup',8); sag('Sprung loslassen lässt "Schneller" gedrückt', $('gas-knopf').classList.contains('gedrueckt')&&!$('sprung-knopf').classList.contains('gedrueckt'));
zeiger('pointerup',7); bild(240); sag('Loslassen: das Pferd wird wieder ruhiger', Z().v<v1&&!$('gas-knopf').classList.contains('gedrueckt'), Z().v.toFixed(2)+' m/s');
// Tasten
$('ende-knopf').click(); await start(); bild(10);
const w0=Z().v; taste('keydown','ArrowRight'); bild(40); const w1=Z().v; taste('keyup','ArrowRight');
sag('Pfeil rechts = Schneller', w1>w0+0.5);
{ bild(120); bisNah(5); const e=taste('keydown','ArrowUp'); bild(2); sag('Pfeil hoch springt', Z().modus==='sprung'&&e.defaultPrevented); bild(25); taste('keyup','ArrowUp'); }
bild(120); { taste('keydown','Space'); taste('keyup','Space'); const x=Z().x, z=Z().zeit; bild(60);
  sag('Leertaste = Pause: Ritt und Zeit stehen, kein Sprung', !$('pause').hidden&&Z().x===x&&Z().zeit===z&&Z().modus==='galopp');
  taste('keydown','ArrowUp'); bild(2); taste('keyup','ArrowUp'); sag('in der Pause wirkt keine Taste', Z().x===x&&!Z().wunsch);
  taste('keydown','Space'); taste('keyup','Space'); bild(30); sag('noch einmal: weiter ohne Sprung in der Zeit', $('pause').hidden&&Z().x>x&&Z().zeit-z>0.4&&Z().zeit-z<0.6, (Z().zeit-z).toFixed(2)+' s'); }
zeiger('pointerdown',7,$('gas-knopf')); window.dispatchEvent(new Event('blur')); bild(2);
sag('Fensterwechsel: nichts bleibt gedrückt', !$('gas-knopf').classList.contains('gedrueckt')&&!Z().gas);
$('ende-knopf').click(); sag('Zurück im Ritt führt zum Startbild', T().phase()==='start'&&!$('haupt').hidden&&localStorage.getItem('kinderspiele.pferdesport.rekord3.springen.leicht')===null);
localStorage.setItem('kinderspiele.pferdesport.rekord2.springen.leicht','{"fehler":0,"zeit":1}'); await start(); $('ende-knopf').click();
sag('alter Rekord zählt nicht mehr', $('rekord').textContent==='noch kein Rekord'&&!$('tipp').hidden);
// Ganze Ritte
await start(); ritt(false);
sag('Ruhiger Ritt endet mit Ergebnis, 0 Fehler', T().phase()==='ende'&&!$('ergebnis-schirm').hidden&&$('e-fehler').textContent==='0', $('e-zeit').textContent+', '+$('e-fehler').textContent+' Fehler');
sag('Ergebnis passt ins Fenster', drin(document.querySelector('.karte'))&&drin($('nochmal-knopf'))&&drin($('zurueck-knopf')));
const rek=JSON.parse(localStorage.getItem('kinderspiele.pferdesport.rekord3.springen.leicht'));
sag('Rekord unter neuem Schlüssel', rek&&rek.fehler===0);
await start('nochmal-knopf'); sag('Nochmal startet neu', T().phase()==='spiel'&&Z().x<2);
const vmax=ritt(true); sag('Schneller Ritt ist deutlich kürzer', T().phase()==='ende'&&vmax>8.4&&parseInt($('e-zeit').textContent.split(':')[1],10)<34, $('e-zeit').textContent+', '+$('e-fehler').textContent+' Fehler');
await start('nochmal-knopf'); for(let i=0;i<14000&&T().phase()!=='ende';i++) bild(1);
sag('Ohne Eingabe endet der Ritt auch', T().phase()==='ende'&&$('e-fehler').textContent==='96');
$('zurueck-knopf').click(); sag('Zurück aus dem Ergebnis zum Startbild', T().phase()==='start'&&$('rekord').textContent.startsWith('Rekord: 0')&&$('tipp').hidden);
const bp=Bilder.paar();
sag('nur das gewählte Paar ist geladen', bp&&bp.schluessel==='rappe/blau'&&Object.keys(bp.boegen).length===4, bp&&bp.schluessel+' k='+bp.k);
const altCv=bp.boegen.galopp.cv; figur('pferd','fuchs').click(); figur('reiterin','rot').click(); await start();
sag('Wechsel gibt die alten Bilder frei', altCv.width===0&&Bilder.paar().schluessel==='brauner/rot', 'Bildspeicher '+Math.round(Bilder.speicher()/1e6)+' MB');
sag('gespeicherte Wahl "fuchs" heißt Brauner', T().paar().pferd==='fuchs'&&figur('pferd','fuchs').textContent==='Brauner');
$('ende-knopf').click();
sag('Das Wort iPad kommt nicht vor', !/ipad/i.test([...document.querySelectorAll('.schirm,#quer-hinweis')].map(e=>e.textContent).join(' ')));
}catch(x){L.push('FEHLER '+x.stack)}
L.push(__err.length?'FEHLER Seite: '+__err.join('; '):'ok    keine Fehlermeldungen');
document.title='x'; const p=document.createElement('pre'); p.id='aus'; p.textContent=L.join('\n'); document.body.appendChild(p);
})();
"""

def seite(ordner, skript):
    t = (spiel / 'index.html').read_text(encoding='utf-8')
    t = t.replace('<head>', '<head>\n<base href="%s/">' % spiel.as_uri()).replace('<script src="daten.js', VOR + '\n<script src="daten.js')
    t = t.replace('</body>', '<script>window.addEventListener("load",function(){%s});</script>\n</body>' % skript)
    p = pathlib.Path(ordner, 'test.html'); p.write_text(t, encoding='utf-8'); return p.as_uri()

def lauf(ordner, adresse, groesse, *extra):
    return subprocess.run([browser, '--headless=new', '--disable-gpu', '--no-first-run', '--hide-scrollbars', '--allow-file-access-from-files', '--virtual-time-budget=600000',
                           '--user-data-dir=' + str(pathlib.Path(ordner, 'profil')), '--window-size=%d,%d' % groesse, *extra, adresse],
                          capture_output=True, timeout=180)

alles = True
with tempfile.TemporaryDirectory(prefix='pferdtest-', ignore_cleanup_errors=True) as ordner:
    # Das Fenster ohne Oberfläche ist innen etwas kleiner als angegeben; gemeldet wird die innere Größe.
    for name, groesse in [('Tablet quer', (1180, 820)), ('Handy quer', (844, 390)), ('kleines Handy quer', (667, 375)), ('PC', (1920, 1000))]:
        for skript in ([RUHE] if os.environ.get('PFERD_ORDNER') else [PROBE, RUHE]):
            d = lauf(ordner, seite(ordner, skript), groesse, '--dump-dom').stdout.decode('utf-8', 'replace')
            m = re.search(r'<pre id="aus">(.*?)</pre>', d, re.S)
            text = html.unescape(m.group(1)) if m else 'FEHLER keine Ausgabe'
            alles &= 'FEHLER' not in text
            print('--- %s%s ---\n%s' % (name, ', ruhige Kamera' if skript is RUHE else '', text))
print('GESAMT: OK' if alles else 'GESAMT: FEHLER')
sys.exit(0 if alles else 1)
