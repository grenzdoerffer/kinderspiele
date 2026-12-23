// Pruefwerkzeug (wird im Spiel NICHT geladen): Kunststuecke mit echten Touch-Ereignissen (Chrome ohne Fenster) in allen
// drei Steuerungsarten auf iPad quer und Handy quer, dazu Bildfolgen von Salto und Schraube fuer alle Fahrzeuge.
// Aufruf:  node spiele/rennen/pruefen-kunststuecke-touch.js [Ordner fuer Bildschirmfotos]  -> "GESAMT: OK"
// Live pruefen: Umgebungsvariable LIVE=https://…/ (Adresse der Startseite) setzen.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const { spawn } = require('child_process');
const wurzel = path.join(__dirname, '..', '..');
const fotos = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'kunst-fotos-'));
fs.mkdirSync(fotos, { recursive: true });
const BROWSER = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const TYP = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', json: 'application/json' };
const server = http.createServer((q, a) => {
  let daten, p = decodeURIComponent(q.url.split('?')[0]).slice(1);
  if (p.endsWith('/')) p += ['index', 'html'].join('.');
  try { daten = fs.readFileSync(path.join(wurzel, p)); } catch (e) { a.writeHead(404); return a.end(); }
  a.writeHead(200, { 'Content-Type': TYP[p.split('.').pop()] || 'application/octet-stream' });
  a.end(daten);
});
let ws, nr = 0, fehler = 0;
const offen = new Map(), konsole = [];
const sag = (name, ok, mehr) => { if (!ok) fehler++; console.log((ok ? 'ok     ' : 'FEHLER ') + name + (mehr ? '  (' + mehr + ')' : '')); };
const cdp = (method, params) => new Promise((gut, schlecht) => { const id = ++nr; offen.set(id, { gut, schlecht }); ws.send(JSON.stringify({ id, method, params: params || {} })); });
const warte = ms => new Promise(r => setTimeout(r, ms));
async function js(ausdruck) {
  const r = await cdp('Runtime.evaluate', { expression: ausdruck, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description + ' in ' + ausdruck.slice(0, 80));
  return r.result.value;
}
async function bis(ausdruck, was) {
  for (const ende = Date.now() + 30000; Date.now() < ende; await warte(100)) if (await js(ausdruck)) return;
  throw new Error('Zeit abgelaufen: ' + was);
}
async function foto(name) {
  const r = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 80 });
  fs.writeFileSync(path.join(fotos, name + '.jpg'), Buffer.from(r.data, 'base64'));
}

// Eigene Uhr: die Bilder werden von Hand weitergeschaltet, damit alles immer gleich ablaeuft.
const VOR = `window.__q=[];window.__t=1000;window.requestAnimationFrame=f=>{__q.push(f)};performance.now=()=>window.__t;
window.bild=(n)=>{for(let i=0;i<n;i++){__t+=1000/60;__q.splice(0).forEach(f=>f(__t));}};
window.anSprung=(tempo)=>{const L=Rennen.Lauf,z=L.spieler,S=z.strecke,r=S.rampen[0];
  L.gegner.length=0;L.verkehr.length=0;L.autos=[z];
  z.weg=r.seg*S.segLaenge-S.ziellinie*S.segLaenge-1500;z.x=r.x;z.tempo=Rennen.Technik.hoechstTempo*(tempo||1);z.turbo=0;z.sterne=0;z.flug=null;z.hoehe=0;z.aufRampe=null;};
window.biszumAbsprung=()=>{for(let i=0;i<300&&!Rennen.Zustand.flug;i++)bild(1);return !!Rennen.Zustand.flug;};
window.bisLandung=()=>{for(let i=0;i<300&&Rennen.Zustand.flug;i++)bild(1);};
window.art=()=>{const k=Rennen.Zustand.kunst.laeuft;return k?k.art:null;};`;

async function laden(basis, w, h, welt) {
  await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.navigate', { url: basis + 'spiele/rennen/' + ['index', 'html'].join('.') });
  await warte(200);
  await bis('document.readyState==="complete" && !!window.Rennen && !!Rennen.Lauf && !!document.querySelector(".welt")', 'Seite');
  await js(`document.querySelector('.welt[data-land=${welt}]').click()`);
  await bis('Rennen.Lauf.phase==="zaehlen"', 'Rennen in ' + welt);
  await js('bild(230)');
}

const liegt = new Map();   // Finger auf dem Bildschirm
const punkte = () => [...liegt.values()];
async function tippe(id, x, y) { liegt.set(id, { id, x, y }); await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: punkte() }); }
async function hebe(id) { liegt.delete(id); await cdp('Input.dispatchTouchEvent', { type: liegt.size ? 'touchMove' : 'touchEnd', touchPoints: punkte() }); }
async function alleHoch() { if (liegt.size) { liegt.clear(); await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); } }
const mitte = id => js(`(()=>{const r=document.getElementById('${id}').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`);
const sichtbar = () => js(`[...document.querySelectorAll('.kunsttext, .kipp-hinweis, .knopf span, .knopf .pfeil')].filter(e=>e.getClientRects().length).map(e=>e.textContent||e.className).join('|')`);
const eingabe = () => js('(()=>{const E=Rennen.Eingabe;return {gas:E.gas,bremse:E.bremse,links:E.links,rechts:E.rechts,luft:E.luft}})()');
const meldung = () => js(`document.getElementById('kunst-meldung').textContent`);
const freiVonTempo = () => js(`(()=>{const a=document.getElementById('kunst-meldung'),r=document.createRange();r.selectNodeContents(a);const m=r.getBoundingClientRect(),t=document.getElementById('tempo').getBoundingClientRect(),x=document.getElementById('anzeige');
  const u=Math.max(...[...x.children].map(e=>e.getBoundingClientRect().bottom));return (m.right<t.left||m.top>t.bottom)&&m.top>=u&&m.bottom<innerHeight*0.5})()`);

async function steuerung(basis, w, h, gname, modus) {
  const wo = gname + ', ' + modus + ': ';
  await laden(basis, w, h, 'sommerwald');
  await js(`Rennen.Eingabe.setzeModus('${modus}')`);
  const P = modus === 'tasten' ? { gas: await mitte('knopf-gas'), bremse: await mitte('knopf-bremse'), links: await mitte('knopf-links'), rechts: await mitte('knopf-rechts') }
    : { gas: [w * 0.82, h * 0.8], bremse: [w * 0.18, h * 0.8], links: [w * 0.25, h * 0.55], rechts: [w * 0.75, h * 0.55] };
  const gas = modus !== 'kippen';

  // Gas beim Absprung gehalten: loest nichts aus
  await js('anSprung(1)');
  if (gas) await tippe(1, ...P.gas);
  sag(wo + 'Absprung', await js('biszumAbsprung()'));
  await js('bild(12)');
  sag(wo + 'gehaltenes Gas loest nichts aus', await js('art()') === null);
  const texte = await sichtbar();
  const soll = modus === 'tasten' ? 'Schraube|Schraube|Salto↓|Salto↑' : modus === 'lenkrad' ? 'Schraube|Salto' : 'Tippen: Schraube|Tippen: Salto';
  sag(wo + 'Felder zeigen Schraube und Salto', texte === soll, texte);
  await foto(gname + '-' + modus + '-felder');

  // mit zweitem Finger, waehrend Gas gehalten wird
  await tippe(2, ...P.links);
  await js('bild(6)');
  sag(wo + 'zweiter Finger links = Schraube' + (gas ? ' (Gas bleibt gehalten)' : ''), await js('art()') === 'schraube-rechts' || await js('art()') === 'schraube-links', await js('art()'));
  await js('bisLandung()');
  await js('bild(2)');
  let e = await eingabe();
  sag(wo + 'nach der Landung: Meldung', /Schraube! \+1/.test(await meldung()), await meldung());
  sag(wo + 'Meldung verdeckt weder Tempo noch Anzeige noch Fahrbahnmitte', await freiVonTempo());
  sag(wo + 'nach der Landung: kein Nachlenken, kein Bremsen, Gas wie gehalten', !e.links && !e.rechts && !e.bremse && e.gas === gas && !e.luft, JSON.stringify(e));
  await foto(gname + '-' + modus + '-meldung');
  await alleHoch();

  // Gas in der Luft loslassen und neu druecken
  await js('anSprung(1)');
  if (gas) await tippe(1, ...P.gas);
  await js('biszumAbsprung()');
  await js('bild(3)');
  await alleHoch();
  await js('bild(3)');
  await tippe(3, ...P.gas);
  await js('bild(6)');
  sag(wo + (gas ? 'Gas loslassen und neu druecken' : 'rechts tippen') + ' = Salto vorwaerts', await js('art()') === 'salto-vor', await js('art()'));
  await foto(gname + '-' + modus + '-salto');
  await js('bisLandung()');
  await js('bild(2)');
  e = await eingabe();
  sag(wo + 'danach Meldung Salto, Feld gibt Gas', /Salto! \+1/.test(await meldung()) && e.gas === gas, await meldung() + ' ' + JSON.stringify(e));
  await alleHoch();

  // Salto rueckwaerts (nur Tasten) und zwei verschiedene
  if (modus === 'tasten') {
    await js('anSprung(1)'); await js('biszumAbsprung()');
    await tippe(4, ...P.bremse); await js('bild(3)');
    await tippe(5, ...P.rechts); await js('bild(3)');
    sag(wo + 'Bremse = Salto rueckwaerts, zweiter Druck vorgemerkt', await js('art()') === 'salto-rueck' && await js('Rennen.Zustand.kunst.vorgemerkt') === 'schraube-rechts');
    await js('bisLandung()'); await js('bild(2)');
    e = await eingabe();
    sag(wo + 'Salto + Schraube! +3, Bremse und Lenken wirken nicht nach', await meldung() === 'Salto + Schraube! +3' && !e.bremse && !e.rechts, await meldung() + ' ' + JSON.stringify(e));
    await alleHoch();
  }

  // Wackler
  await js('anSprung(1)'); await js('biszumAbsprung()'); await js('bild(48)');
  const vorher = await js('Rennen.Zustand.tempo');
  await tippe(6, ...P.gas); await js('bisLandung()'); await js('bild(1)');
  sag(wo + 'Wackler', await meldung() === 'Wackler!' && await js('Rennen.Zustand.wackler') > 0.4 && await js('Rennen.Zustand.tempo') < vorher * 0.85, await meldung());
  await js('bild(5)'); await foto(gname + '-' + modus + '-wackler');
  await alleHoch();

  // Zurueck mitten im Flug
  await js('anSprung(1)'); await js('biszumAbsprung()'); await js('bild(5)');
  const z = await mitte('zurueck');
  await tippe(7, ...z); await hebe(7); await warte(200);
  sag(wo + '"Zurueck" im Flug geht zum Startbild, keine Drehung ausgeloest',
    await js(`document.getElementById('startschirm').style.display!=='none' && !document.getElementById('spiel').classList.contains('flug') && !Rennen.Eingabe.kunst.length`));
}

// Bildfolgen: je Fahrzeug eine Zeile, je Kunststueck ein Blatt
const FAHRZEUGE = [['sommerwald', 'flitzer', 'Gokart'], ['winterberge', 'flitzer', 'Schneemobil'], ['wueste', 'flitzer', 'Buggy'], ['planet', 'flitzer', 'Raumschiff'],
  ['hochstadt', 'flitzer', 'Stadtauto'], ['unterwasser', 'flitzer', 'Flitzer'], ['unterwasser', 'gelaende', 'Gelaendewagen'], ['unterwasser', 'klein', 'Kleinwagen'],
  ['versunkenestadt', 'flitzer', 'Versunkene Stadt'], ['korallenriff', 'gelaende', 'Korallenriff']];
const ARTEN = ['salto-vor', 'salto-rueck', 'schraube-rechts', 'schraube-links'];
async function bildfolgen(basis, w, h, gname) {
  await cdp('Page.navigate', { url: 'about:blank' });
  const blaetter = {};
  for (const [welt, form, name] of FAHRZEUGE) {
    await laden(basis, w, h, welt);
    for (const art of ARTEN.concat(['turbo-salto', 'turbo-schraube'])) {
      const zeile = await js(`(()=>{const L=Rennen.Lauf,z=L.spieler,Z=Rennen.ZeichnerObjekt,cv=document.getElementById('buehne');
        L.auto.form='${form}';L.gegner.length=0;L.verkehr.length=0;
        const art='${art}',turbo=art.indexOf('turbo')===0,echt=art==='turbo-salto'?'salto-vor':art==='turbo-schraube'?'schraube-rechts':art;
        const bw=cv.width*0.24,bh=cv.height*0.6,aus=document.createElement('canvas'),B=220,H=Math.round(B*bh/bw);aus.width=B*9;aus.height=H;const x=aus.getContext('2d');
        for(let i=0;i<9;i++){z.flug={p:0.5,start:z.weg-100,weite:1000,k:1};z.hoehe=330;z.turboAnteil=turbo?1:0;z.wackler=0;z.landung=0;z.lenkung=0;
          z.kunst.laeuft=i<8?{art:echt,p:i/8}:{art:echt,p:0.9999};Z.zeichne(z,L);x.drawImage(cv,(cv.width-bw)/2,cv.height-bh,bw,bh,i*B,0,B,H);}
        x.fillStyle='#000';x.fillRect(0,0,120,18);x.fillStyle='#fff';x.font='14px sans-serif';x.fillText('${name}',4,14);
        z.flug=null;z.kunst.laeuft=null;return aus.toDataURL('image/png');})()`);
      (blaetter[art] = blaetter[art] || []).push(zeile);
    }
  }
  for (const art of Object.keys(blaetter)) {
    const bild = await js(`new Promise(async r=>{const q=${JSON.stringify(blaetter[art])},b=await Promise.all(q.map(u=>new Promise(g=>{const i=new Image();i.onload=()=>g(i);i.src=u;})));
      const c=document.createElement('canvas');c.width=b[0].width;c.height=b.reduce((s,i)=>s+i.height,0);const x=c.getContext('2d');let y=0;for(const i of b){x.drawImage(i,0,y);y+=i.height;x.fillStyle='#fff';x.fillRect(0,y-1,c.width,2);}r(c.toDataURL('image/jpeg',0.82).split(',')[1]);})`);
    fs.writeFileSync(path.join(fotos, 'folge-' + gname + '-' + art + '.jpg'), Buffer.from(bild, 'base64'));
  }
  sag('Bildfolgen ' + gname + ' geschrieben', Object.keys(blaetter).length === 6);
}

// Fahrer in den drei Welten: alle sechs Farben (mit Bremslicht und Turbo), dazu Gegner und Verkehr im Rennen
async function fahrer(basis, w, h, gname) {
  for (const welt of ['sommerwald', 'winterberge', 'wueste', 'hochstadt', 'planet']) {
    await laden(basis, w, h, welt);
    const farben = await js(`(()=>{const L=Rennen.Lauf,z=L.spieler,Z=Rennen.ZeichnerObjekt,cv=document.getElementById('buehne');
      L.gegner.length=0;L.verkehr.length=0;const bw=cv.width*0.24,bh=cv.height*0.46,B=260,H=Math.round(B*bh/bw),aus=document.createElement('canvas');aus.width=B*6;aus.height=H*3;const x=aus.getContext('2d');
      for(let f=0;f<6;f++)for(let v=0;v<3;v++){L.auto.farbe=f;z.flug=null;z.hoehe=0;z.landung=0;z.lenkung=0;z.bremst=v===1;z.turboAnteil=v===2?1:0;Z.zeichne(z,L);
        x.drawImage(cv,(cv.width-bw)/2,cv.height-bh,bw,bh,f*B,v*H,B,H);}
      L.auto.farbe=0;z.bremst=false;z.turboAnteil=0;return aus.toDataURL('image/jpeg',0.85).split(',')[1];})()`);
    fs.writeFileSync(path.join(fotos, 'farben-' + gname + '-' + welt + '.jpg'), Buffer.from(farben, 'base64'));
    await laden(basis, w, h, welt);
    await js(`(()=>{const L=Rennen.Lauf,z=L.spieler,Z=Rennen.ZeichnerObjekt,S=z.strecke;
      L.gegner.forEach((g,i)=>{g.weg=z.weg+700+i*520;g.x=[-0.66,0,0.66][i%3];g.bremst=i===1;});
      L.verkehr.forEach((c,i)=>{if(i<3){c.aktiv=true;c.deck=1;c.weg=z.weg+1500+i*900;c.x=[0.66,-0.66,0][i];c.blinker=i===0?-1:1;}else c.aktiv=false;});
      Z.zeichne(z,L);})()`);
    await foto('fahrer-' + gname + '-' + welt);
  }
  await cdp('Page.navigate', { url: basis + 'spiele/rennen/' + ['index', 'html'].join('.') });
  await warte(1500);
  await foto('kacheln-' + gname);
}

// Salto-Bild 0 und Standbild: gleiche Breite, Hoehe und Lage (auf 3 Prozent der Fahrzeugbreite)
async function uebergang(basis, welt, name) {
  await laden(basis, 1180, 820, welt);
  const m = await js(`(()=>{const L=Rennen.Lauf,z=L.spieler,Z=Rennen.ZeichnerObjekt,cv=document.getElementById('buehne'),c=cv.getContext('2d');
    L.gegner.length=0;L.verkehr.length=0;
    const bild=(laeuft,leer)=>{z.flug={p:0.5,start:z.weg-100,weite:1000,k:1};z.hoehe=330;z.turboAnteil=0;z.landung=0;z.lenkung=0;z.bremst=false;z.kunst.laeuft=laeuft;
      const sb=Z.spielerBild,oa=Rennen.Objekte.auto;
      if(leer){if(Z.daten.fahrzeuge)Z.spielerBild=()=>document.createElement('canvas');else Rennen.Objekte.auto=()=>{};
        if(Z.daten.fahrzeuge){const e=document.createElement('canvas');e.width=384;e.height=1;Z.spielerBild=()=>e;}}
      Z.zeichne(z,L);Z.spielerBild=sb;Rennen.Objekte.auto=oa;return c.getImageData(0,0,cv.width,cv.height).data;};
    Z.zeichne(z,L);
    const leer=bild(null,true),rahmen=d=>{let x0=1e9,x1=0,y0=1e9,y1=0;for(let y=0;y<cv.height;y++)for(let x=0;x<cv.width;x++){const i=(y*cv.width+x)*4;
      if(Math.abs(d[i]-leer[i])+Math.abs(d[i+1]-leer[i+1])+Math.abs(d[i+2]-leer[i+2])>60){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}}return [x1-x0,y1-y0,(x0+x1)/2,(y0+y1)/2];};
    const a=rahmen(bild(null)),b=rahmen(bild({art:'salto-rueck',p:0.0001}));z.flug=null;z.kunst.laeuft=null;return [a,b];})()`);
  const [a, b] = m, grenze = a[0] * 0.035 + 2;
  sag(name + ': Salto-Bild 0 passt zum Standbild (Breite, Hoehe, Lage)', a.every((v, i) => Math.abs(v - b[i]) <= grenze), m.map(r => r.map(Math.round).join('/')).join(' gegen '));
}

async function lauf() {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const basis = process.env.LIVE || 'http://127.0.0.1:' + server.address().port + '/';
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'kunst-profil-'));
  const chrome = spawn(BROWSER, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profil, '--mute-audio', '--no-first-run', 'about:blank']);
  try {
    const portDatei = path.join(profil, 'DevToolsActivePort');
    for (let i = 0; i < 100 && !fs.existsSync(portDatei); i++) await warte(100);
    await warte(300);
    const port = fs.readFileSync(portDatei, 'utf8').split('\n')[0];
    const ziele = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
    ws = new WebSocket(ziele.find(z => z.type === 'page').webSocketDebuggerUrl);
    await new Promise(r => ws.onopen = r);
    ws.onmessage = m => {
      const d = JSON.parse(m.data);
      if (d.method === 'Runtime.exceptionThrown') konsole.push(d.params.exceptionDetails.exception.description);
      const o = offen.get(d.id);
      if (!o) return;
      offen.delete(d.id);
      d.error ? o.schlecht(new Error(d.error.message)) : o.gut(d.result);
    };
    await cdp('Runtime.enable'); await cdp('Page.enable');
    await cdp('Network.enable'); await cdp('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: VOR });
    for (const [gname, w, h] of [['ipad', 1180, 820], ['handy', 844, 390]]) {
      for (const modus of ['tasten', 'lenkrad', 'kippen']) await steuerung(basis, w, h, gname, modus);
      await bildfolgen(basis, w, h, gname);
      await fahrer(basis, w, h, gname);
    }
    for (const [welt, form, name] of FAHRZEUGE) if (form === 'flitzer' || welt === 'korallenriff') await uebergang(basis, welt, name);
    sag('keine Fehlermeldungen', !konsole.length, konsole.slice(0, 3).join('; '));
  } finally {
    chrome.kill();
    server.close();
  }
}
lauf().catch(e => { fehler++; console.log('FEHLER ' + e.stack); }).then(() => {
  console.log('Fotos: ' + fotos);
  console.log('GESAMT: ' + (fehler ? 'FEHLER (' + fehler + ')' : 'OK'));
  process.exit(fehler ? 1 : 0);
});
