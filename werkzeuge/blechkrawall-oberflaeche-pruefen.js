// Prüft Blechkrawall in der echten Oberfläche (Edge ohne Fenster) mit echten Mehrfach-Berührungen, dazu
// Übung, ganzer Kampf, Sieg und Niederlage, Zurück, Tastatur, Knopfgrößen, Verdeckung, Wischen, Kachel und
// Bildschirmfotos. Braucht Node ab 22 und Edge. Dauert einige Minuten.
// Aufruf:  node werkzeuge/blechkrawall-oberflaeche-pruefen.js [Ordner für Fotos] -> "GESAMT: OK"
// Live prüfen: Umgebungsvariable LIVE=https://spiele-ag.de/spiele/blechkrawall/ setzen.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const { spawn } = require('child_process');
const wurzel = path.join(__dirname, '..');
const fotos = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'bk-fotos-'));
fs.mkdirSync(fotos, { recursive: true });
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const TYP = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', json: 'application/json', png: 'image/png', webp: 'image/webp' };
const server = http.createServer((q, a) => {
  let p = decodeURIComponent(q.url.split('?')[0]).slice(1);
  if (p === '' || p.endsWith('/')) p += 'index.html';
  let daten;
  try { daten = fs.readFileSync(path.join(wurzel, p)); } catch (e) { a.writeHead(404); return a.end(); }
  a.writeHead(200, { 'Content-Type': TYP[p.split('.').pop()] || 'application/octet-stream' });
  a.end(daten);
});

let ws, nr = 0, fehler = 0, letzte = 'Beginn';
const offen = new Map(), konsole = [], netz = [];
const sag = (name, ok, mehr) => { letzte = name; if (!ok) fehler++; console.log((ok ? 'ok     ' : 'FEHLER ') + name + (mehr ? '  (' + mehr + ')' : '')); };
const cdp = (method, params) => new Promise((gut, schlecht) => { const id = ++nr; offen.set(id, { gut, schlecht }); ws.send(JSON.stringify({ id, method, params: params || {} })); });
const warte = ms => new Promise(r => setTimeout(r, ms));
async function js(ausdruck) {
  const r = await cdp('Runtime.evaluate', { expression: ausdruck, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description + ' in ' + ausdruck.slice(0, 80));
  return r.result.value;
}
async function bis(ausdruck, was, ms) {
  for (const ende = Date.now() + (ms || 15000); Date.now() < ende; await warte(100)) if (await js(ausdruck)) return;
  throw new Error('Zeit abgelaufen: ' + was);
}
async function groesse(w, h, touch) {
  await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: !!touch });
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: !!touch, maxTouchPoints: 5 });
  await warte(300);
}
async function foto(name) {
  const r = await cdp('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(fotos, name + '.png'), Buffer.from(r.data, 'base64'));
}
async function laden(url) {
  await cdp('Page.navigate', { url });
  await warte(300);
  await bis('document.readyState==="complete" && !!window.BlechkrawallTest && BK.Bild.bereit(localStorage.getItem("kinderspiele.blechkrawall.arena")||"dock")', 'Start ' + url);
}

// Finger: Liste der aufliegenden Punkte, wie ein echtes Touch-Gerät sie meldet
const finger = new Map();
const punkte = () => [...finger].map(([id, p]) => ({ x: p.x, y: p.y, id }));
async function auf(id, p) { finger.set(id, p); await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: punkte() }); }
async function zieh(id, p) { finger.set(id, p); await cdp('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: punkte() }); }
// (touchEnd nennt die Finger, die losgelassen werden)
async function ab(id) { const p = finger.get(id); finger.delete(id); await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: p.x, y: p.y, id }] }); }
async function alleAb() { if (!finger.size) return; finger.clear(); await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
const mitte = sel => js(`(()=>{const r=document.querySelector('${sel}').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height,l:r.left,t:r.top,r:r.right,b:r.bottom}})()`);
const kn = n => mitte(`[data-knopf="${n}"]`);
const E = () => js('(()=>{const e=BK.Steuerung.eingabe;return {links:e.links,rechts:e.rechts,hoch:e.hoch,runter:e.runter}})()');
const F = () => js('(()=>{const s=BlechkrawallTest.spiel();const f=s.kaempfer[0];return {x:f.x,y:f.y,aktion:f.aktion,duckt:f.duckt,an:[...document.querySelectorAll(".knopf.an")].map(k=>k.dataset.knopf)}})()');
const nichts = e => !e.links && !e.rechts && !e.hoch && !e.runter;
// Kampf ohne Umweg starten. geg 'still'/'schnell' ist der frühere Prüfstand (ohne Runden) für die Bedienung.
async function starte(rob, geg) {
  await js(`(()=>{BlechkrawallTest.beende();document.querySelector('#roboter-wahl [data-id=${rob}]').click();BlechkrawallTest.starte();
    const s=BlechkrawallTest.spiel();s.modus='pruefstand';s.gefahr=null;s.gegner='${geg}';s.phase='kampf';s.ki=[null,null];s.autoDeckung=false;})()`);
  await warte(300);
}
const S = () => js(`(()=>{const s=BlechkrawallTest.spiel();if(!s)return null;const [a,b]=s.kaempfer;return {modus:s.modus,phase:s.phase,runde:s.runde,punkte:s.punkte,zeit:s.zeitRest,schritt:s.uebung&&s.uebung.schritt,erledigt:s.uebung&&s.uebung.erledigt,abstand:b.x-a.x,ich:a.aktion,er:b.aktion,erTreffer:b.getroffen,sieger:s.sieger,akku:[a.akku,b.akku],decken:a.decken}})()`);
const sichtbar = id => js(`!document.getElementById('${id}').hidden`);
const puls = () => js(`[...document.querySelectorAll('.knopf.puls')].map(k=>k.dataset.knopf).join()`);
const text = id => js(`document.getElementById('${id}').textContent`);
// Umriss beider Roboter liegt ganz im sichtbaren Bild (gemessen während des Spiels)
const imBild = () => js(`(()=>{const s=BlechkrawallTest.spiel();if(!s)return true;const v=BK.Bild.sicht(),r=document.getElementById('buehne').getBoundingClientRect();
  return s.kaempfer.every(f=>{const o=BK.Posen.umriss(BK.ROBOTER[f.art],f);const q=[v.X(o.l),v.X(o.r),v.Y(o.o),v.Y(o.u)],gut=q[0]>=-1&&q[1]<=r.width+1&&q[2]>=-1&&q[3]<=r.height+1;if(!gut&&!window.__raus)window.__raus=[f.art,f.aktion,q.map(Math.round),r.width,r.height,v.m,f.x,f.y].join(' ');return gut});})()`);
// Köpfe und Akkuleisten überdecken sich nicht
const unterLeisten = () => js(`(()=>{const s=BlechkrawallTest.spiel();if(!s)return true;const v=BK.Bild.sicht(),b=document.getElementById('buehne').getBoundingClientRect();
  const teile=[...document.querySelectorAll('.akku, #uhr, #ende-knopf')].filter(e=>getComputedStyle(e).visibility!=='hidden').map(e=>e.getBoundingClientRect());
  return s.kaempfer.every(f=>{const o=BK.Posen.umriss(BK.ROBOTER[f.art],f);const l=b.left+v.X(o.l),r=b.left+v.X(o.r),t=b.top+v.Y(o.o);
    return teile.every(q=>q.right<=l+2||q.left>=r-2||q.bottom<=t+2);});})()`);

// Die Übung mit den Fingern durchspielen; macht Fotos von jedem Schritt
async function uebungSpielen(k, name) {
  const gesehen = [];
  let rechts = false, links = false, letzter = -1;
  for (let i = 0; i < 700; i++) {
    const s = await S();
    if (!s || s.modus !== 'uebung') break;
    if (s.schritt !== letzter) {
      if (rechts) { await ab(1); rechts = false; }
      letzter = s.schritt; await warte(1500);
      gesehen.push({ schritt: letzter, puls: await puls(), text: await text('hinweis-text') });
      if (name) await foto(name + '-schritt' + (letzter + 1));
      continue;
    }
    if (s.schritt < 2) {
      const p = await puls();
      if (p === 'rechts' && !rechts) { await auf(1, k.rechts); rechts = true; }
      else if (p !== 'rechts' && rechts) { await ab(1); rechts = false; }
      if ((p === 'schlag' || p === 'tritt') && s.ich === 'frei') { await auf(2, k[p]); await ab(2); await warte(250); }
    } else {
      // warten, bis er ausholt, dann weg
      if (!links && (await puls()) === 'links') { await auf(3, k.links); links = true; await warte(700); if (name) await foto(name + '-ausholen'); }
      if (links && s.erledigt >= 0) { await warte(120); if (name) await foto(name + '-gedeckt'); await ab(3); links = false; }
      else if (links && (await S() || {}).er === 'frei') { await ab(3); links = false; }
    }
    await warte(60);
  }
  await alleAb();
  return gesehen;
}

// Ein ganzer Kampf, mit den Fingern gespielt: herangehen und abwechselnd schlagen und treten
async function kampfSpielen(k, name, tatenlos) {
  let rechts = false, n = 0, ok = true, leisten = true;
  const bilder = {};
  const halt = async () => { if (rechts) { await ab(1); rechts = false; } };
  for (let i = 0; i < 2500; i++) {
    const s = await S();
    if (!s || s.phase === 'fertig') break;
    if (i % 5 === 0) { ok = ok && await imBild(); leisten = leisten && await unterLeisten(); }
    if (s.phase === 'bereit' && !bilder.bereit) { bilder.bereit = await text('ansage'); if (name) await foto(name + '-zaehlen'); }
    if (s.phase === 'rundenende' && !bilder.ende) { await halt(); await warte(1200); bilder.ende = await text('ansage'); bilder.aktionen = await S(); if (name) await foto(name + '-rundenende'); continue; }
    if (s.phase === 'kampf') {
      if (i > 60 && !bilder.kampf) { bilder.kampf = true; if (name) await foto(name + '-kampf'); }
      if (!tatenlos) {
        if (s.abstand > 105 && !rechts) { await auf(1, k.rechts); rechts = true; }
        else if (s.abstand <= 105) await halt();
        if (s.ich === 'frei' && s.abstand <= 130) { const w = n++ % 3 === 2 ? k.tritt : k.schlag; await auf(2, w); await ab(2); }
      }
    } else await halt();
    await warte(tatenlos ? 200 : 40);
  }
  await halt();
  bilder.imBild = ok; bilder.leisten = leisten;
  return bilder;
}

// Beide Arten am Rand: hinsetzen, springen, jubeln - nichts darf aus dem Bild oder unter die Leisten
async function messeRand(w, h) {
  for (const [rob, was] of [['kralle', 'sitzen'], ['bo', 'sitzen'], ['kralle', 'sprung'], ['bo', 'sprung'], ['kralle', 'jubel']]) {
    for (const seite of [1, -1]) {
      await starte(rob, 'still');
      await js(`(()=>{const s=BlechkrawallTest.spiel(),[a,b]=s.kaempfer;
        if(${seite}>0){a.x=260;b.x=430;}else{a.x=-430;b.x=-260;}
        const f=${seite}>0?b:a, g=${seite}>0?a:b;
        // der gewählte Roboter gehört an den Rand
        const art=BlechkrawallTest.spiel().kaempfer[0].art; f.art=art; g.art=art==='bo'?'kralle':'bo';
        f.x=${seite}*(450-BK.ROBOTER[f.art].breite);
        if('${was}'==='sitzen'){f.aktion='sitzen';f.t=0;} else if('${was}'==='jubel'){f.aktion='jubel';f.t=0;} else {f.vy=BK.ROBOTER[f.art].sprung;f.y=0.01;g.vy=BK.ROBOTER[g.art].sprung;g.y=0.01;}
      })()`);
      let gut = true;
      for (let i = 0; i < 8; i++) { await warte(90); gut = gut && await imBild() && await unterLeisten(); }
      if (!gut) sag(w + 'x' + h + ': ' + rob + ' ' + was + ' am ' + (seite > 0 ? 'rechten' : 'linken') + ' Rand ganz im Bild', false);
      if (seite > 0 && (was === 'sitzen' || rob === 'kralle')) { if (was === 'sitzen') await warte(500); await foto('rand-' + rob + '-' + was + '-' + w + 'x' + h); }
    }
  }
  sag(w + 'x' + h + ': Sitzen, Springen und Jubeln am Rand ganz im Bild und unter den Leisten', true);
}

// Der Umriss, mit dem die Ansicht rechnet, umschließt wirklich alles Gezeichnete
async function messeUmriss() {
  const r = await js(`(()=>{const c=document.createElement('canvas');c.width=900;c.height=700;let schlimm=0,wo='';
    for(const art of ['bo','kralle'])for(const richtung of [1,-1])for(const fall of ['frei','lauf','duck','sprung','schlag','tritt','decken','getroffen','sitzen','jubel','haengt']){
      const s=BK.Logik.neu(art,'still'),f=s.kaempfer[0],R=BK.ROBOTER[art];s.kaempfer[1].x=400;f.x=0;f.richtung=richtung;
      for(let t=0;t<1.2;t+=0.05){
        f.uhr=t;f.t=t;f.aktion=['schlag','tritt','getroffen','sitzen','jubel','haengt'].includes(fall)?fall:'frei';f.duckt=fall==='duck';f.decken=fall==='decken';
        f.lauf=fall==='lauf'?1:0;f.phase=t*2;f.y=fall==='sprung'?40:fall==='haengt'?30:0;f.vy=fall==='sprung'?R.sprung*(1-2*t):0;
        const d=R[fall==='tritt'?'tritt':'schlag'];f.tHit=d.tHit;f.tEnde=d.tEnde;if((fall==='schlag'||fall==='tritt')&&t>d.tEnde)break;
        f.pose=BK.Posen.zielPose(R,f,(fall==='schlag'||fall==='tritt')?{x:d.reichweite,y:fall==='tritt'?d.hoehe:R.hueft+R.rumpf}:null);
        BK.Bild.figurAuf(c,f,1,450,600);
        const p=c.getContext('2d').getImageData(0,0,900,700).data,o=BK.Posen.umriss(R,f);
        let l=900,re=0,ob=700;
        for(let y=0;y<700;y++)for(let x=0;x<900;x++)if(p[(y*900+x)*4+3]>60&&!(y>596&&p[(y*900+x)*4]<20)){if(x<l)l=x;if(x>re)re=x;if(y<ob)ob=y;}
        const zuviel=Math.max((450+o.l)-l,re-(450+o.r),(600-o.o)-ob);
        if(zuviel>schlimm){schlimm=zuviel;wo=art+' '+fall+' '+t.toFixed(2);}
      }}
    return {schlimm,wo}})()`);
  sag('Umriss umschließt jedes gezeichnete Teil (alle Haltungen)', r.schlimm <= 2, r.schlimm.toFixed(1) + ' Punkte über den Rand ' + r.wo);
}

async function pruefen(basis) {
  const URL = basis + 'spiele/blechkrawall/';
  // ---- iPad quer mit Fingern ----
  await groesse(1180, 820, true);
  await laden(URL);
  await js('localStorage.clear()');
  await laden(URL);
  await foto('start-1180x820');
  sag('Startbild: Wer kämpft, drei Stufen, Start, Übung, Versionszeile, keine Übungsgegner mehr', await js(`document.querySelectorAll('#roboter-wahl button').length===2 && [...document.querySelectorAll('#stufen-wahl b')].map(b=>b.textContent).join()==='Leicht,Mittel,Schwer' && !!document.getElementById('start-knopf') && !!document.getElementById('uebung-knopf') && !document.getElementById('gegner-wahl') && /Version \\d+\\.\\d+/.test(document.querySelector('#start-schirm .version').textContent)`));
  const z = await mitte('#menue-knopf');
  sag('Zurück im Startbild: oben links, mindestens 112 x 52', z.w >= 112 && z.h >= 52 && z.l < 40 && z.t < 40, z.w.toFixed(0) + ' x ' + z.h.toFixed(0));
  await js(`document.querySelector('#roboter-wahl [data-id=kralle]').click();document.querySelector('#stufen-wahl [data-id=mittel]').click()`);
  await laden(URL);
  sag('Wahl wird lokal gemerkt', await js(`localStorage.getItem('kinderspiele.blechkrawall.roboter')==='kralle' && localStorage.getItem('kinderspiele.blechkrawall.stufe')==='mittel' && document.querySelector('#roboter-wahl .gewaehlt').dataset.id==='kralle' && document.querySelector('#stufen-wahl .gewaehlt').dataset.id==='mittel'`));
  await js(`document.querySelector('#roboter-wahl [data-id=bo]').click();document.querySelector('#stufen-wahl [data-id=leicht]').click()`);
  sag('Kein Ton vor der ersten Berührung', await js(`BK.Ton.zustand()==='aus'`));
  const tippe = async sel => { const p = await mitte(sel); await auf(9, p); await ab(9); await warte(350); };

  const k = {};
  if (!process.env.SCHNELL) {      // SCHNELL=1 überspringt Übung und ganze Kämpfe (nur beim Entwickeln)
  // ---- Erster Start: Übung kommt von selbst, Zurück bricht ab, ohne sie abzuhaken ----
  await tippe('#start-knopf');
  sag('Ton läuft nach der Berührung', await js(`BK.Ton.zustand()==='running'`));
  sag('Erster Start: zuerst die Übung, mit Überspringen', (await S()).modus === 'uebung' && await sichtbar('hinweis'));
  await tippe('#ende-knopf');
  sag('Zurück aus der Übung führt zum Startbild', await sichtbar('start-schirm'));
  await tippe('#start-knopf');
  sag('Abgebrochene Übung kommt beim nächsten Start wieder', (await S()).modus === 'uebung');
  for (const n of ['links', 'rechts', 'hoch', 'runter', 'schlag', 'tritt']) k[n] = await kn(n);
  const gesehen = await uebungSpielen(k, 'uebung');
  sag('Übung: drei Schritte nacheinander', gesehen.map(g => g.schritt).join() === '0,1,2', JSON.stringify(gesehen.map(g => g.schritt + ':' + g.puls)));
  sag('Übung: Satz zum Decken steht da', !!gesehen[2] && /Lauf weg, wenn er zuschlägt\. Dann deckst du dich\./.test(gesehen[2].text));
  const danach = await S();
  sag('Nach der Übung beginnt der Kampf von selbst', !!danach && danach.modus === 'kampf' && await js(`localStorage.getItem('kinderspiele.blechkrawall.uebung')==='fertig'`));

  // ---- Ganzer Kampf auf Leicht: Sieg ----
  const sieg = await kampfSpielen(k, 'sieg-bo');
  let s = await S();
  await warte(700); await foto('ergebnis-gewonnen');
  sag('Kampf auf Leicht mit Fingern gewonnen: zwei Runden', !!s && s.phase === 'fertig' && s.sieger === 0 && s.punkte[0] === 2, JSON.stringify(s && s.punkte));
  sag('Vor der Runde wird gezählt', /[123]|Los/.test(sieg.bereit || ''), sieg.bereit);
  sag('Nach der Runde: Sieger jubelt, Verlierer sitzt', !!sieg.aktionen && sieg.aktionen.ich === 'jubel' && sieg.aktionen.er === 'sitzen', sieg.ende + ' ' + JSON.stringify(sieg.aktionen && [sieg.aktionen.ich, sieg.aktionen.er]));
  sag('iPad: die Roboter waren immer ganz im Bild und unter den Leisten', sieg.imBild && sieg.leisten, sieg.imBild + ' ' + sieg.leisten + ' ' + await js('window.__raus||""'));
  sag('Ergebnis: "Gewonnen!", Rundenstand, Nochmal, Zurück', await sichtbar('ergebnis') && (await text('ergebnis-titel')) === 'Gewonnen!' && /Runden 2 : [01]/.test(await text('ergebnis-stand')), await text('ergebnis-stand'));
  sag('Sieg wird gezählt', await js(`localStorage.getItem('kinderspiele.blechkrawall.siege.bo.leicht')==='1'`));
  await tippe('#nochmal-knopf');
  s = await S();
  sag('Nochmal startet einen neuen Kampf', !!s && s.modus === 'kampf' && s.punkte.join() === '0,0' && !(await sichtbar('ergebnis')));
  await tippe('#ende-knopf');
  sag('Zurück aus dem Kampf zählt nicht als Niederlage, Sieg steht auf dem Startbild', await js(`/1 Sieg mit Bo/.test(document.querySelector('#stufen-wahl [data-id=leicht]').textContent)`));

  // ---- Niederlage: auf Schwer nur dastehen ----
  await js(`document.querySelector('#stufen-wahl [data-id=schwer]').click()`);
  await tippe('#start-knopf');
  sag('Übung kommt danach nicht mehr von selbst', (await S()).modus === 'kampf');
  const nied = await kampfSpielen(k, 'niederlage', true);
  await warte(700); await foto('ergebnis-verloren');
  sag('Niederlage: "Knapp verloren", Rundenstand, kein Sieg gezählt', (await text('ergebnis-titel')) === 'Knapp verloren' && /Runden [01] : 2/.test(await text('ergebnis-stand')) && await js(`localStorage.getItem('kinderspiele.blechkrawall.siege.bo.schwer')===null`), await text('ergebnis-stand'));
  sag('Niederlage: immer ganz im Bild', nied.imBild && nied.leisten);
  await tippe('#fertig-knopf');
  sag('Zurück aus dem Ergebnis führt zum Startbild', await sichtbar('start-schirm') && !(await sichtbar('ergebnis')));

  // ---- Übung über den Knopf, Überspringen mit zweitem Finger ----
  await tippe('#uebung-knopf');
  sag('"Übung" auf dem Startbild startet sie', (await S()).modus === 'uebung');
  await auf(1, k.rechts); await tippe('#weiter-knopf'); await alleAb();
  sag('Überspringen (auch mit zweitem Finger) führt zurück zum Startbild', await sichtbar('start-schirm'));
  }

  // Frische Seite: nach den vielen nachgestellten Berührungen verschluckt der Prüf-Browser sonst Wischbewegungen
  await groesse(1180, 820, true);
  await laden(URL);
  await starte('bo', 'still');
  for (const n of ['links', 'rechts', 'hoch', 'runter', 'schlag', 'tritt']) k[n] = await kn(n);
  const feld = await mitte('#feld'), streifen = await mitte('#streifen');
  sag('iPad: Knöpfe etwa 104 px', Object.values(k).every(r => r.w >= 100 && r.h >= 100), Object.values(k).map(r => r.w.toFixed(0)).join(','));
  sag('Knöpfe liegen unter dem Kampfbild, nichts verdeckt', Object.values(k).every(r => r.t >= feld.b - 0.5) && streifen.t >= feld.b - 0.5);
  const ende = await mitte('#ende-knopf');
  sag('Zurück im Kampf: oben links, mindestens 112 x 52', ende.w >= 112 && ende.h >= 52 && ende.l < 40 && ende.t < 40);
  await foto('kampf-1180x820');

  // laufen und schlagen gleichzeitig
  let a = await F(), e;
  await auf(1, k.rechts); await warte(250); await auf(2, k.schlag); await warte(60);
  let b = await F();
  sag('Zwei Finger: laufen und schlagen gleichzeitig', b.aktion === 'schlag' && b.x > a.x + 20 && b.an.includes('rechts') && b.an.includes('schlag'), JSON.stringify(b));
  await warte(120); let c = await F();
  sag('Beim Schlag läuft er weiter', c.x > b.x + 5, b.x.toFixed(0) + ' -> ' + c.x.toFixed(0));
  await ab(2);
  e = await E(); sag('Schlag losgelassen, der Pfeil bleibt gedrückt', e.rechts && (await F()).an.join() === 'rechts', JSON.stringify(e));
  await ab(1);
  sag('Beide losgelassen: nichts gedrückt', nichts(await E()) && (await F()).an.length === 0);

  // Daumen rutscht von Pfeil zu Pfeil
  await auf(1, k.links);
  sag('Daumen auf Links', (await E()).links);
  await zieh(1, k.runter);
  e = await E(); sag('Rutscht auf Ducken', e.runter && !e.links, JSON.stringify(e));
  await warte(150); sag('Roboter duckt sich', (await F()).duckt);
  await zieh(1, k.rechts);
  e = await E(); sag('Rutscht auf Rechts', e.rechts && !e.runter, JSON.stringify(e));
  await zieh(1, k.runter); await zieh(1, k.hoch);
  e = await E(); await warte(120); sag('Rutscht auf Springen: Roboter springt', e.hoch && !e.runter && (await F()).y > 0);
  await zieh(1, { x: k.rechts.x, y: k.hoch.y });
  e = await E(); sag('Ecke neben Springen: springen und laufen zugleich', e.hoch && e.rechts, JSON.stringify(e));
  // Loslassen weit außerhalb
  await zieh(1, { x: 590, y: 200 });
  sag('Finger ins Kampfbild gezogen: nichts gedrückt', nichts(await E()));
  await ab(1);
  sag('Außerhalb losgelassen: kein hängender Knopf', nichts(await E()) && (await F()).an.length === 0);

  // Abbruch und App-Wechsel
  await auf(1, k.rechts); await auf(2, k.schlag);
  await cdp('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }); finger.clear();
  sag('Abgebrochene Berührung: nichts hängt', nichts(await E()) && (await F()).an.length === 0);
  await auf(1, k.rechts);
  await js(`window.dispatchEvent(new Event('blur'))`);
  sag('App-Wechsel (blur) mit Finger auf dem Glas: nichts hängt', nichts(await E()) && (await F()).an.length === 0);
  await ab(1);
  await auf(1, k.links);
  await js(`document.dispatchEvent(new Event('visibilitychange'))`);
  sag('App-Wechsel (unsichtbar): nichts hängt', nichts(await E()));
  await alleAb();
  await warte(600);
  a = await F(); await warte(200); b = await F();
  sag('Danach steht der Roboter still', Math.abs(a.x - b.x) < 0.5);

  sag('Kein Scrollen, Vergrößern oder Markieren im Kampf', await js(`(()=>{const k=document.getElementById('kampf');return getComputedStyle(k).touchAction==='none' && getComputedStyle(document.body).userSelect==='none' && scrollY===0 && visualViewport.scale===1})()`));
  // Doppeltippen
  await auf(1, k.schlag); await ab(1); await auf(1, k.schlag); await ab(1);
  sag('Doppeltippen vergrößert nicht', await js('visualViewport.scale===1'));

  // Zurück mit dem Finger: nur eine Stufe
  await auf(1, ende); await ab(1); await warte(300);
  sag('Zurück im Kampf führt zum Startbild', await js(`!document.getElementById('start-schirm').hidden && document.getElementById('kampf').hidden && location.pathname.includes('blechkrawall')`));

  await starte('bo', 'still');
  await auf(1, k.rechts); await auf(2, ende); await ab(2); await warte(200);
  sag('Zurück geht auch, während ein zweiter Finger läuft', await js(`!document.getElementById('start-schirm').hidden`));
  await alleAb();

  // ---- Tastatur am PC ----
  await groesse(1366, 768, false);
  await starte('kralle', 'still');
  const taste = (t, code, key) => js(`window.dispatchEvent(new KeyboardEvent('${t}',{code:'${code}',key:'${key}',bubbles:true,cancelable:true}))`);
  a = await F(); await taste('keydown', 'ArrowRight', 'ArrowRight'); await warte(300); await taste('keydown', 'KeyS', 's'); await warte(80); b = await F();
  sag('PC: Pfeil rechts läuft, S tritt', b.x > a.x + 20 && b.aktion === 'tritt', JSON.stringify(b));
  await taste('keyup', 'ArrowRight', 'ArrowRight'); await taste('keyup', 'KeyS', 's'); await warte(800);
  await taste('keydown', 'KeyA', 'a'); await warte(80); b = await F(); await taste('keyup', 'KeyA', 'a');
  sag('PC: A schlägt', b.aktion === 'schlag', b.aktion);
  await taste('keydown', 'ArrowUp', 'ArrowUp'); await warte(150); b = await F(); await taste('keyup', 'ArrowUp', 'ArrowUp');
  await foto('kampf-pc-1366x768');
  await taste('keydown', 'Escape', 'Escape'); await warte(200);
  sag('PC: Esc im Kampf führt zum Startbild', await js(`!document.getElementById('start-schirm').hidden`));
  await foto('start-pc-1366x768');

  // ---- Handys ----
  for (const [w, h] of [[844, 390], [667, 331]]) {
    await groesse(w, h, true);
    await laden(URL);
    await foto('start-' + w + 'x' + h);
    const wisch = await js(`(()=>{const s=document.getElementById('start-schirm');return {hoch:s.scrollHeight,sicht:s.clientHeight,ta:getComputedStyle(s).touchAction,ov:getComputedStyle(s).overflowY}})()`);
    if (wisch.hoch > wisch.sicht + 1) {
      // wirklich mit dem Finger wischen
      const x = 30; await auf(1, { x, y: h - 20 });
      for (let y = h - 40; y > 20; y -= 30) { await zieh(1, { x, y }); await warte(16); }
      await ab(1); await warte(600);
      sag(w + 'x' + h + ': Startbild ist wischbar, wenn es nicht passt', await js(`document.getElementById('start-schirm').scrollTop>5`), wisch.hoch + ' in ' + wisch.sicht);
    } else sag(w + 'x' + h + ': Startbild passt ganz', true);
    await starte('bo', 'still');
    const ks = [];
    for (const n of ['links', 'rechts', 'hoch', 'runter', 'schlag', 'tritt']) ks.push(await kn(n));
    const fe = await mitte('#feld'), en = await mitte('#ende-knopf');
    sag(w + 'x' + h + ': Knöpfe mindestens 60 px, ganz im Bild, unter dem Kampfbild', ks.every(r => r.w >= 60 && r.h >= 60 && r.l >= 0 && r.r <= w && r.b <= h && r.t >= fe.b - 0.5), Math.min(...ks.map(r => r.w)).toFixed(0) + ' px, Kampfbild ' + fe.h.toFixed(0) + ' px hoch');
    let frei = true; for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) { const p = ks[i], q = ks[j]; if (p.l < q.r && q.l < p.r && p.t < q.b && q.t < p.b) frei = false; }
    sag(w + 'x' + h + ': Knöpfe überlappen nicht', frei);
    sag(w + 'x' + h + ': Zurück mindestens 112 x 52', en.w >= 112 && en.h >= 52);
    await warte(300); await foto('kampf-' + w + 'x' + h);
    await messeRand(w, h);
    await js(`BlechkrawallTest.uebung(false)`); await warte(600);
    const hin = await mitte('#hinweis'), wk = await mitte('#weiter-knopf');
    const neben = await Promise.all(['links', 'rechts', 'hoch', 'runter', 'schlag', 'tritt'].map(kn));
    sag(w + 'x' + h + ': Übungstext zwischen den Knöpfen, ganz im Bild', hin.b <= h + 1 && wk.b <= h && neben.every(r => r.r <= wk.l - 14 || r.l >= wk.r + 14));
    await foto('uebung-' + w + 'x' + h);
  }
  // hochkant
  await groesse(390, 844, true);
  await warte(300);
  sag('Handy hochkant: Hinweis, quer zu halten', await js(`!document.getElementById('quer-hinweis').hidden`));
  await foto('hochkant');
  const t0 = await js('BlechkrawallTest.spiel().zeit'); await warte(400);
  sag('Hochkant steht das Spiel still', (await js('BlechkrawallTest.spiel().zeit')) === t0);
  await groesse(844, 390, true); await warte(400);
  sag('Quer geht es weiter', await js(`document.getElementById('quer-hinweis').hidden`) && (await js('BlechkrawallTest.spiel().zeit')) > t0);

  await groesse(1180, 820, true);
  await laden(URL);
  await messeRand(1180, 820);
  await messeUmriss();

  // ---- Startseite: zwölfte Kachel ----
  for (const [w, h] of [[1180, 820], [844, 390], [667, 331]]) {
    await groesse(w, h, true);
    await cdp('Page.navigate', { url: basis + 'index.html' }); await warte(900);
    const ka = await js(`(()=>{const a=[...document.querySelectorAll('a.kachel')],k=a[a.length-1],r=k.getBoundingClientRect(),i=k.querySelector('img'),q=a[0].getBoundingClientRect();k.scrollIntoView({block:'end'});return {n:a.length,name:k.textContent.trim(),geladen:i.complete&&i.naturalWidth===720,w:r.width,h:r.height,qw:q.width,quer:document.documentElement.scrollWidth<=innerWidth}})()`);
    sag(w + 'x' + h + ': Kachel "Blechkrawall" ist die zwölfte, Bild geladen, gleich groß wie die anderen', ka.n === 12 && ka.name === 'Blechkrawall' && ka.geladen && Math.abs(ka.w - ka.qw) < 1 && ka.quer, ka.w.toFixed(0) + ' x ' + ka.h.toFixed(0));
    await warte(300); await foto('startseite-' + w + 'x' + h);
  }

  // Zurück vom Startbild zur Startseite
  await groesse(1180, 820, false);
  // ---- Arenen: Wahl, richtiges Bild, Ruf, Gefahr, alles im Bild ----
  for (const [w, h] of [[1180, 820], [844, 390]]) {
    await groesse(w, h, true);
    await laden(URL);
    for (const arena of ['dock', 'schrott', 'mole']) {
      await js(`document.querySelector('#arena-wahl [data-id=${arena}]').click()`);
      await bis(`BK.Bild.bereit('${arena}')`, 'Bild ' + arena);
      let gut = true, gepackt = false;
      for (const rob of ['bo', 'kralle']) {
        await js(`(()=>{document.querySelector('#roboter-wahl [data-id=${rob}]').click();document.getElementById('start-knopf').click();const s=BlechkrawallTest.spiel();s.phase='kampf';s.ki=[null,null];s.gefahr.warte=0.1;if('${arena}'==='mole'){s.kaempfer[0].x=-400;}})()`);
        const ruf = await js(`BK.GEFAHREN[BK.ARENEN['${arena}'].gefahr].ruf`);
        await warte(700);
        sag(w + 'x' + h + ' ' + arena + ' ' + rob + ': Vorwarnung mit Ruf "' + ruf + '"', await js(`BlechkrawallTest.spiel().gefahr.arena==='${arena}' && BlechkrawallTest.spiel().gefahr.phase==='warnung' && document.getElementById('ansage').textContent==='${ruf}'`));
        await foto('arena-' + arena + '-' + rob + '-warnung-' + w + 'x' + h);
        let fotoDa = false;
        for (let i = 0; i < 50; i++) {
          await warte(80); gut = gut && await imBild() && await unterLeisten();
          const z = await js(`(()=>{const s=BlechkrawallTest.spiel();return {p:s.gefahr.phase,a:s.kaempfer.map(f=>f.aktion),k:Math.min(s.kaempfer[0].akku,s.kaempfer[1].akku)}})()`);
          if (z.a.includes('haengt') || z.k < 100) { gepackt = true; if (!fotoDa) { fotoDa = true; await warte(250); await foto('arena-' + arena + '-' + rob + '-aktiv-' + w + 'x' + h); } }
        }
        await js('BlechkrawallTest.beende()');
      }
      sag(w + 'x' + h + ' ' + arena + ': Gefahr trifft, alle Roboter bleiben ganz im Bild und unter den Leisten', gut && gepackt);
    }
    await laden(URL);
    sag(w + 'x' + h + ': Arena wird gemerkt', await js(`document.querySelector('#arena-wahl .gewaehlt').dataset.id==='mole'`));
  }

  await laden(URL);
  await js(`document.getElementById('menue-knopf').click()`); await warte(1200);
  sag('Zurück im Startbild führt zur Startseite', await js(`!/blechkrawall/.test(location.pathname) && document.title==='Spiele'`), await js('location.pathname+" "+document.title'));

  const fremd = netz.filter(u => !u.startsWith(basis) && !u.startsWith('data:'));
  sag('Keine fremden Netzwerkzugriffe', fremd.length === 0, fremd.join(' '));
  sag('Keine Fehler in der Konsole', konsole.length === 0, konsole.join(' | '));
}

(async () => {
  if (!EDGE) throw new Error('Edge nicht gefunden');
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const basis = process.env.LIVE ? process.env.LIVE.replace(/spiele\/blechkrawall\/$/, '') : 'http://127.0.0.1:' + server.address().port + '/';
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'bk-profil-'));
  const port = 9300 + Math.floor(Math.random() * 500);
  const edge = spawn(EDGE, ['--headless=new', '--no-first-run', '--remote-debugging-port=' + port, '--user-data-dir=' + profil, '--autoplay-policy=user-gesture-required', 'about:blank'], { stdio: 'ignore' });
  try {
    let ziel;
    for (let i = 0; i < 100 && !ziel; i++) { await warte(100); try { ziel = (await (await fetch('http://127.0.0.1:' + port + '/json')).json()).find(t => t.type === 'page'); } catch (e) { /* noch nicht da */ } }
    ws = new WebSocket(ziel.webSocketDebuggerUrl);
    await new Promise((g, s) => { ws.onopen = g; ws.onerror = s; });
    ws.onmessage = m => {
      const d = JSON.parse(m.data);
      if (d.id && offen.has(d.id)) { const o = offen.get(d.id); offen.delete(d.id); d.error ? o.schlecht(new Error(d.error.message)) : o.gut(d.result); }
      else if (d.method === 'Runtime.exceptionThrown' && konsole.length < 3) konsole.push('[nach: ' + letzte + '] ' + d.params.exceptionDetails.text + ' ' + (d.params.exceptionDetails.exception || {}).description);
      else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') konsole.push(d.params.args.map(x => x.value).join(' '));
      else if (d.method === 'Network.requestWillBeSent') netz.push(d.params.request.url);
    };
    await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Network.enable');
    await cdp('Network.setCacheDisabled', { cacheDisabled: true });
    await pruefen(basis);
  } catch (e) {
    sag('Ablauf', false, e.stack);
  } finally {
    edge.kill(); server.close();
  }
  console.log('Fotos: ' + fotos);
  console.log(fehler ? 'GESAMT: FEHLER (' + fehler + ')' : 'GESAMT: OK');
  process.exit(fehler ? 1 : 0);
})();
