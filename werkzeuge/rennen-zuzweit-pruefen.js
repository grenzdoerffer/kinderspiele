// Prüft das Rennen zu zweit (spiele/rennen/zuzweit.js, fernautos.js): zuerst den Rechenteil in Node, dann das ganze Spiel in zwei
// getrennten Edge-Fenstern (ohne Anzeige) über die echte Verbindung. Die Vermittlung läuft dabei auf diesem PC (php), die
// Adressen spiele-ag.de und verbinden.spiele-ag.de werden abgefangen: Nichts geht ins Internet.
// Braucht C:\SPIELE-LAUFMAPPE\verbinden\web. Aufruf: node werkzeuge/rennen-zuzweit-pruefen.js [Ordner für Bildschirmfotos]
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), net = require('net'), vm = require('vm');
const { spawn } = require('child_process');
const WURZEL = path.join(__dirname, '..'), R = path.join(WURZEL, 'spiele/rennen'), WEB = 'C:/SPIELE-LAUFMAPPE/verbinden/web';
const FOTOS = process.argv[2] ? path.resolve(process.argv[2]) : '';
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const TYP = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', json: 'application/json' };
const warte = ms => new Promise(r => setTimeout(r, ms));
let fehler = 0;
const ok = (bed, text) => { console.log((bed ? '  ok     ' : '  FEHLER ') + text); if (!bed) fehler++; };

// ---------- 1. Rechenteil ----------
function rechenteil() {
  console.log('1. Rechenteil');
  const g = { console, Math, Float64Array, Uint8Array, document: { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }) }) } };
  g.window = g; vm.createContext(g);
  const html = fs.readFileSync(path.join(R, 'index.html'), 'utf8');
  ['werkzeug', 'schwierigkeit', 'autos', 'strecke-daten', ...html.match(/landschaft-[\w-]+(?=\.js)/g), 'strecke', 'fahren', 'inhalte', 'tunnel', 'eistunnel', 'hochstrasse', 'kunststuecke', 'rampen', 'verkehr', 'bergverkehr',
    'strecke-zufall', 'landschaften', 'niveau', 'gegner', 'fernautos', 'rennlauf'].forEach(d => vm.runInContext(fs.readFileSync(path.join(R, d + '.js'), 'utf8'), g, { filename: d }));
  const S = g.Rennen, W = S.LandschaftWahl;
  const bauen = (n, vorher) => {
    const l = W.fuer(n), d = S.Strecke.zusammen(S.Zufallsstrecke.erzeuge(n, l, S.Daten.sommer), l), s = S.Strecke.bauen(d, S.Technik);
    S.Inhalte.setzen(s, d, S.Niveau.regeln(vorher)); S.Inhalte.setzen(s, d, S.Fern.regeln());
    return { s, d };
  };
  for (const land of W.reihenfolge) {
    const n = W.nummerWuerfeln(undefined, land), a = bauen(n, 0), b = bauen(n, 10), anders = bauen(W.nummerWuerfeln(n, land), 5);
    const r = S.Rennlauf.neu(a.s, S.Fern.regeln(), 5, { form: 'flitzer', farbe: 1 }, { nummern: [1, 2], ich: 2 });
    r.phase = 'rennen';
    for (let i = 0; i < 600; i++) S.Rennlauf.aktualisiere(r, { gas: true }, 1 / 60);
    ok(S.Fern.abdruck(a.s) === S.Fern.abdruck(b.s) && S.Fern.abdruck(a.s) !== S.Fern.abdruck(anders.s) && !r.verkehr.length && r.gegner.length === 1 && r.gegner[0].weg === -300 && r.spieler.weg > 1000 && isFinite(r.spieler.weg),
      land + ' ' + n + ': gleiche Strecke trotz verschiedener Garage, kein Verkehr, ' + a.s.hindernisse.length + ' Hindernisse, ' + a.s.sterne.length + ' Sterne, ' + a.s.rampen.length + ' Rampen');
  }
  // Das eigene Auto darf nie davon abhängen, wo das andere gerade ist (auch nicht zwischen Wänden)
  for (const land of W.reihenfolge) {
    const a = bauen(W.nummerWuerfeln(undefined, land), 3);
    const [links, rechts] = [-0.7, 0.7].map(x => {
      const r = S.Rennlauf.neu(a.s, S.Fern.regeln(), 5, { form: 'flitzer', farbe: 1 }, { nummern: [1, 2], ich: 2 }), spur = [];
      r.phase = 'rennen';
      for (let i = 0; i < 1200; i++) { Object.assign(r.gegner[0], { weg: r.spieler.weg + 50, x }); S.Rennlauf.aktualisiere(r, { gas: true, links: i % 90 < 20, rechts: i % 90 > 60 }, 1 / 60); spur.push(r.spieler.weg, r.spieler.x); }
      return spur.join();
    });
    ok(links === rechts, land + ': eigenes Auto fährt gleich, egal wo das andere ist');
  }
  // WLAN mit Verzögerung, Schwankung und Verlust: das gezeigte Auto bleibt dicht am echten
  let samen = 1; const zufall = S.Werkzeug.zufallsfolge(samen);
  const f = S.Fern.neu(2, 0, { weg: -300, x: 0 }); let weg = -300, tempo = 0, x = 0, post = [], groesst = 0, rueck = 0;
  for (let i = 0; i < 1800; i++) {
    const t = i * 1000 / 60; tempo = i % 600 < 400 ? Math.min(12000, tempo + 40) : Math.max(4000, tempo - 200); weg += tempo / 60; x = Math.sin(i / 60) * 0.8;
    if (i % 3 === 0 && zufall() > 0.1) post.push([t + 10 + zufall() * 90, S.Fern.paket({ weg, x, tempo, hoehe: 0, schleudern: 0, schleudernDauer: 1, drehRichtung: 1, rutschen: 0 }, t)]);
    post = post.filter(([an, p]) => { if (an > t) return true; S.Fern.empfangen(f, p); return false; });
    const alt = f.weg; S.Fern.schritt(f, t, 1 / 60); if (f.weg < alt - 1) rueck++;
    if (i > 60) groesst = Math.max(groesst, Math.abs(f.weg - weg));
  }
  ok(groesst < 700 && !rueck, 'schlechtes WLAN (bis 100 ms, 10 % Verlust): höchstens ' + (groesst / S.Fern.JE_METER).toFixed(1) + ' m daneben, fährt nie rückwärts (' + rueck + ')');
  ok(!S.Fern.empfangen(f, { a: 'p', t: 1e9, w: null }) && !S.Fern.empfangen(f, Object.assign({}, f.letztes)), 'kaputte und doppelte Nachrichten zählen nicht');
  const u = S.Fern.uhr(); u.probe(100, 5130, 160); u.probe(200, 5210, 210); u.probe(300, 5390, 400);
  ok(Math.abs(u.versatz - 5005) < 1e-9, 'gemeinsame Uhr nimmt die schnellste Antwort');
  ok(S.Fern.platz(10, [11]) === 1 && S.Fern.platz(11, [10]) === 2 && S.Fern.platz(10, [null]) === 1, 'Platz aus den Zeiten');
  ok(fs.readFileSync(path.join(R, 'verbindung.js'), 'utf8').replace(/\r/g, '') === fs.readFileSync(path.join(WURZEL, 'spiele/verbindungsprobe/verbindung.js'), 'utf8').replace(/\r/g, ''), 'verbindung.js ist dieselbe wie in der Verbindungsprobe');
}

// ---------- 2. Zwei Fenster ----------
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rennen-zz-')), web = path.join(tmp, 'web');
const freierPort = () => new Promise(r => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
let ws, nr = 0, phpPort, altesSpiel = null;
const offen = new Map(), seiten = new Map();
const cdp = (method, params, sessionId) => new Promise((gut, schlecht) => { const id = ++nr; offen.set(id, { gut, schlecht }); ws.send(JSON.stringify({ id, method, params: params || {}, sessionId })); });
const anPhp = req => new Promise((gut, schlecht) => {
  const k = Object.assign({ Origin: 'https://spiele-ag.de' }, req.headers); delete k['Content-Length'];
  const q = http.request({ host: '127.0.0.1', port: phpPort, method: req.method, path: '/', headers: k }, a => { const t = []; a.on('data', x => t.push(x)); a.on('end', () => gut({ status: a.statusCode, kopf: a.headers, koerper: Buffer.concat(t) })); });
  q.on('error', schlecht); q.end(req.postData || '');
});
async function abgefangen(s, e) {
  const url = new URL(e.request.url);
  const antwort = (status, kopf, koerper) => cdp('Fetch.fulfillRequest', { requestId: e.requestId, responseCode: status, responseHeaders: Object.entries(kopf).map(([name, value]) => ({ name, value: String(value) })), body: Buffer.from(koerper).toString('base64') }, s.id);
  if (url.origin === 'https://spiele-ag.de') {
    let p = decodeURIComponent(url.pathname); if (p.endsWith('/')) p += 'index.html';
    const datei = path.join(WURZEL, p);
    if (!fs.existsSync(datei)) return antwort(404, {}, 'fehlt');
    let inhalt = fs.readFileSync(datei);
    if (altesSpiel === s && p.endsWith('rennen/index.html')) inhalt = inhalt.toString().replace(/zuzweit\.js\?v=[\d.]+/, 'zuzweit.js?v=1.0');
    return antwort(200, { 'Content-Type': TYP[datei.split('.').pop()] || 'application/octet-stream' }, inhalt);
  }
  if (url.origin === 'https://verbinden.spiele-ag.de') { const a = await anPhp(e.request); delete a.kopf['content-length']; delete a.kopf.connection; return antwort(a.status, a.kopf, a.koerper); }
  return cdp('Fetch.failRequest', { requestId: e.requestId, errorReason: 'ConnectionRefused' }, s.id);
}
class Fenster {
  static async neu(name, b, h, zusatz = '', alt = false) {
    const f = new Fenster(); f.name = name; f.anfragen = []; f.konsole = [];
    f.kontext = (await cdp('Target.createBrowserContext')).browserContextId;
    const { targetId } = await cdp('Target.createTarget', { url: 'about:blank', browserContextId: f.kontext, newWindow: true });
    f.id = (await cdp('Target.attachToTarget', { targetId, flatten: true })).sessionId;
    seiten.set(f.id, f); if (alt) altesSpiel = f;
    for (const m of ['Network.enable', 'Runtime.enable', 'Page.enable']) await f.ruf(m);
    await f.ruf('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
    await f.ruf('Emulation.setDeviceMetricsOverride', { width: b, height: h, deviceScaleFactor: 1, mobile: false });
    await f.ruf('Page.navigate', { url: 'https://spiele-ag.de/spiele/rennen/' + zusatz });
    await f.bis('document.readyState === "complete" && window.Rennen && !!Rennen.ZeichnerObjekt', 20000);
    return f;
  }
  ruf(m, p) { return cdp(m, p, this.id); }
  async js(a) { const r = await this.ruf('Runtime.evaluate', { expression: a, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(this.name + ': ' + r.exceptionDetails.exception.description.split('\n')[0]); return r.result.value; }
  async bis(a, ms = 10000) { const e = Date.now() + ms; while (Date.now() < e) { if (await this.js(a)) return true; await warte(60); } return false; }
  async tipp(wahl) {
    const [x, y, trifft] = await this.js(`(()=>{const e=document.querySelector(${JSON.stringify(wahl)});e.scrollIntoView({block:"nearest"});const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,t=document.elementFromPoint(x,y);return [x,y,!!t&&(t===e||e.contains(t))]})()`);
    if (!trifft) throw new Error(this.name + ': ' + wahl + ' ist verdeckt oder nicht da');
    for (const type of ['mousePressed', 'mouseReleased']) await this.ruf('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  }
  taste(an, code = 38) { return this.ruf('Input.dispatchKeyEvent', { type: an ? 'keyDown' : 'keyUp', windowsVirtualKeyCode: code, key: { 38: 'ArrowUp' }[code] }); }
  text(id) { return this.js(`document.getElementById("${id}").textContent`); }
  da(id) { return this.js(`(()=>{const e=document.getElementById("${id}"),r=e.getBoundingClientRect();if(!r.width)return false;const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!t&&(t===e||e.contains(t))})()`); }
  bisDa(id, ms = 15000) { return this.bis(`(()=>{const e=document.getElementById("${id}"),r=e.getBoundingClientRect();if(!r.width)return false;const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return !!t&&(t===e||e.contains(t))})()`, ms); }
  async foto(name) { if (!FOTOS) return; const r = await this.ruf('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); fs.writeFileSync(path.join(FOTOS, name + '.jpg'), Buffer.from(r.data, 'base64')); }
  zu() { return cdp('Target.disposeBrowserContext', { browserContextId: this.kontext }); }
}
const vermittlung = f => f.anfragen.filter(u => u.startsWith('https://verbinden.'));

async function verbinden(a, b) {
  await a.tipp('#zz-erstellen');
  if (!await a.bis('/^\\d{4}$/.test(document.getElementById("zz-code-zahl").textContent)')) throw new Error('kein Code: ' + await a.js('document.querySelector("#zz-start .zz-meldung").textContent'));
  await a.foto('02-code');
  const code = await a.text('zz-code-zahl');
  await b.tipp('#zz-eingeben');
  for (const z of code) await b.tipp(`#zz-tasten [data-t="${z}"]`);
  await b.foto('03-eingabe');
  await b.tipp('#zz-verbinden');
}
const imRennen = f => f.bis('Rennen.Lauf.fern && Rennen.Lauf.phase === "rennen"', 25000);
const kurz = (f, weg) => f.js(`Rennen.Lauf.gesamtWeg = ${weg}`);
const mitschreiben = f => f.js(`(()=>{const m=window.__m=[];(function n(){const l=Rennen.Lauf;if(l.fern&&l.phase==='rennen')m.push([performance.timeOrigin+performance.now(),l.spieler.weg,l.gegner[0]?l.gegner[0].weg:null,l.zeit]);requestAnimationFrame(n)})()})()`);
function bei(m, t, k) { for (let i = 1; i < m.length; i++) if (m[i][0] >= t) { const q = (t - m[i - 1][0]) / (m[i][0] - m[i - 1][0]); return m[i - 1][k] + (m[i][k] - m[i - 1][k]) * q; } return null; }

async function lauf() {
  const a = await Fenster.neu('Gerät 1', 1180, 820), b = await Fenster.neu('Gerät 2', 844, 390, '?zuzweit');
  console.log('2. Verbinden');
  ok(await a.da('pille-zuzweit'), 'Knopf "Zu zweit" auf dem Startbild');
  await a.foto('00-startbild');
  await a.tipp('#pille-zuzweit');
  ok(await a.da('zz-erstellen') && await b.da('zz-erstellen'), 'Einstieg über den Knopf und über die Seite "Zu zweit"');
  await a.foto('01-start'); await b.foto('01-start-handy');
  ok(!vermittlung(a).length && !vermittlung(b).length, 'bis hierher kein Netzwerkzugriff auf die Vermittlung');
  await b.tipp('#zz-eingeben');
  for (const z of '9999') await b.tipp(`#zz-tasten [data-t="${z}"]`);
  await b.tipp('#zz-verbinden');
  ok(await b.bis('/gibt es nicht/.test(document.querySelector("#zz-eingabe .zz-meldung").textContent)'), 'falscher Code: Hinweis, Eingabe bleibt offen');
  await b.tipp('#zz-eingabe-zurueck');
  await verbinden(a, b);
  ok(await a.bis('/verbunden/.test(document.querySelector("#start-titel p").textContent)', 20000) && await b.bisDa('zz-farbe'), 'verbunden: Gerät 1 wählt die Welt, Gerät 2 wartet');
  await a.foto('04-weltwahl'); await b.foto('04-warten');
  await b.tipp('#zz-farbe'); await b.tipp('[data-farbe="3"]');

  for (const land of ['sommerwald', 'bergpass']) {
    console.log('3. Rennen: ' + land);
    await a.tipp(`[data-land="${land}"]`);
    ok(await imRennen(a) && await imRennen(b), 'beide fahren (offene Einstellungen gehen von selbst zu)');
    await mitschreiben(a); await mitschreiben(b);
    await kurz(a, 60000); await kurz(b, 60000);
    await a.taste(true); await warte(400); await b.taste(true);
    await warte(2500); await a.foto('05-' + land + '-1'); await b.foto('05-' + land + '-2');
    ok(/gleichauf|vor dir|hinter dir/.test(await a.text('abstand')), 'Abstand: "' + await a.text('abstand') + '" / "' + await b.text('abstand') + '"');
    ok(await a.js('Rennen.Lauf.gegner[0].farbe') === 3, 'die gewählte Farbe des anderen Autos stimmt');
    await a.bis('Rennen.Lauf.phase === "ziel"', 40000); await a.foto('06-' + land + '-erstes-im-ziel');
    await b.bis('Rennen.Lauf.phase === "ziel"', 40000); await a.taste(false); await b.taste(false); await warte(900);
    const [ma, mb] = [await a.js('__m'), await b.js('__m')], von = Math.max(ma[0][0], mb[0][0]) + 200, bis = Math.min(ma[ma.length - 1][0], mb[mb.length - 1][0]) - 100;
    let uhrFehler = 0, lage = 0;
    for (let t = von; t < bis; t += 50) { uhrFehler = Math.max(uhrFehler, Math.abs(bei(ma, t, 3) - bei(mb, t, 3))); lage = Math.max(lage, Math.abs(bei(ma, t, 2) - bei(mb, t, 1)), Math.abs(bei(mb, t, 2) - bei(ma, t, 1))); }
    ok(bis - von > 3000 && uhrFehler < 0.06, 'gleicher Start: Rennzeiten höchstens ' + Math.round(uhrFehler * 1000) + ' ms auseinander');
    ok(lage < 1500, 'das andere Auto steht dort, wo es wirklich ist (höchstens ' + (lage / 360).toFixed(1) + ' m daneben)');
    const e = [await a.js('Rennen.Lauf.ergebnis.zeit'), await b.js('Rennen.Lauf.ergebnis.zeit')], t = [await a.text('ziel-platz'), await b.text('ziel-platz')];
    ok(e[0] < e[1] ? t[0] === 'Gewonnen!' && t[1] === 'Platz 2 von 2' : t[1] === 'Gewonnen!' && t[0] === 'Platz 2 von 2', 'Ergebnis passt: ' + e.map(x => x.toFixed(2)) + ' -> ' + t.join(' / '));
    ok(await b.da('nochmal') && await a.da('neue-strecke'), 'Knöpfe da, wenn beide im Ziel sind');
    await a.foto('07-' + land + '-ergebnis'); await b.foto('07-' + land + '-ergebnis-2');
    ok(await a.js('localStorage.getItem("kinderspiele.rennen.platz1")') === null, 'zählt nicht für die Gegner der Garage');
    if (land === 'sommerwald') {
      const alt = await a.text('ziel-strecke');
      await b.tipp('#nochmal');
      ok(await a.bis('Rennen.Lauf.phase === "rennen"', 20000) && await imRennen(b), '"Nochmal" auf Gerät 2 startet beide');
      ok(alt.includes(String(await a.js('document.getElementById("ziel-strecke").textContent.match(/\\d+/)[0]'))), 'dieselbe Strecke');
      console.log('4. Zurück');
      await b.tipp('#zurueck');
      ok(await b.bisDa('zz-farbe') && await a.bis('!Rennen.Lauf.gegner.length'), 'Gerät 2 steigt aus: eine Stufe zurück, auf Gerät 1 ist das Auto weg');
      ok(/aufgehört/.test(await a.text('meldung')) && await a.js('Rennen.Lauf.phase') === 'rennen', 'Hinweis, Gerät 1 fährt weiter');
      await kurz(a, 20000); await a.taste(true); await a.bis('Rennen.Lauf.phase === "ziel"', 30000); await a.taste(false); await warte(900);
      ok(await a.text('ziel-platz') === 'Im Ziel!' && /aufgehört/.test(await a.text('ziel-warten')), 'Ergebnis ohne das andere Auto');
      await a.tipp('#ziel-zurueck');
      ok(await a.bisDa('start-zurueck') && /verbunden/.test(await a.js('document.querySelector("#start-titel p").textContent')), 'zurück zur Weltwahl, weiter verbunden');
    }
  }
  console.log('5. Abbruch der Verbindung');
  await a.tipp('#neue-strecke');
  ok(await imRennen(a) && await imRennen(b), '"Neue Strecke" startet beide');
  await a.zu();
  ok(await b.bis('/Verbindung ist weg/.test(document.getElementById("meldung").textContent)', 12000), 'Gerät 1 plötzlich weg: Hinweis auf Gerät 2');
  await b.foto('08-verbindung-weg');
  const vor = await b.js('Rennen.Lauf.zeit');
  await kurz(b, 25000); await b.taste(true);
  ok(await b.bis('Rennen.Lauf.phase === "ziel"', 40000), 'das Rennen läuft allein zu Ende'); await b.taste(false); await warte(900);
  ok(await b.js('Rennen.Lauf.ergebnis.zeit') > vor && await b.text('ziel-platz') === 'Im Ziel!' && !await b.da('nochmal'), 'Ergebnis ohne Platz, die Rennzeit lief ohne Sprung weiter');
  await b.foto('09-allein-im-ziel');
  await b.tipp('#ziel-zurueck');
  ok(await b.bisDa('zz-erstellen'), 'danach zurück zu "Zu zweit fahren"');
  console.log('6. Verschiedene Versionen, allein fahren');
  const c = await Fenster.neu('Altes Spiel', 1180, 820, '?zuzweit', true);
  await verbinden(b, c);
  ok(await b.bis('/alte Spiel/.test(document.querySelector("#zz-start .zz-meldung").textContent)', 20000) && await c.bis('/alte Spiel/.test(document.querySelector("#zz-start .zz-meldung").textContent)'), 'Hinweis auf beiden, wenn ein Gerät noch die alte Version hat');
  await c.foto('10-alte-version');
  const n = vermittlung(b).length + 1, d = await Fenster.neu('Allein', 1180, 820);
  await d.tipp('[data-land="wueste"]');
  ok(await d.bis('Rennen.Lauf.phase === "rennen"', 25000) && await d.js('!Rennen.Lauf.fern && Rennen.Lauf.gegner.length === 7 && !document.getElementById("abstand").textContent') && !vermittlung(d).length && n > 0, 'allein: sieben Gegner wie bisher, kein Netzwerkzugriff');
  const alle = [a, b, c, d];
  ok(!alle.flatMap(f => f.anfragen).some(u => !/^(data:|blob:|about:|https:\/\/(verbinden\.)?spiele-ag\.de\/)/.test(u)), 'keine fremden Adressen');
  ok(!alle.flatMap(f => f.konsole).length, 'keine Skriptfehler ' + alle.flatMap(f => f.konsole).join(' | '));
}

(async () => {
  rechenteil();
  if (FOTOS) fs.mkdirSync(FOTOS, { recursive: true });
  fs.cpSync(WEB, web, { recursive: true, filter: q => !/(stand|geheim)\.php$|sperre\.lock$/.test(q) });
  phpPort = await freierPort();
  const php = spawn('php', ['-S', '127.0.0.1:' + phpPort, '-t', web], { stdio: 'ignore' }), profil = path.join(tmp, 'profil');
  const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profil, '--no-first-run', '--mute-audio',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', 'about:blank'], { stdio: 'ignore' });
  try {
    const datei = path.join(profil, 'DevToolsActivePort');
    for (let i = 0; i < 100 && !fs.existsSync(datei); i++) await warte(100);
    await warte(200);
    const [port, pfad] = fs.readFileSync(datei, 'utf8').split('\n');
    ws = new WebSocket('ws://127.0.0.1:' + port + pfad);
    await new Promise((r, x) => { ws.onopen = r; ws.onerror = x; });
    ws.onmessage = ev => {
      const m = JSON.parse(ev.data);
      if (m.id) { const o = offen.get(m.id); offen.delete(m.id); if (o) m.error ? o.schlecht(new Error(m.error.message)) : o.gut(m.result); return; }
      const s = seiten.get(m.sessionId); if (!s) return;
      if (m.method === 'Fetch.requestPaused') abgefangen(s, m.params).catch(() => {});
      else if (m.method === 'Network.requestWillBeSent') s.anfragen.push(m.params.request.url);
      else if (m.method === 'Runtime.exceptionThrown') s.konsole.push(m.params.exceptionDetails.exception.description.split('\n').slice(0, 2).join(' '));
    };
    await lauf();
  } catch (e) { console.log('  FEHLER ' + e.message); for (const f of seiten.values()) if (f.konsole.length) console.log('    ' + f.name + ': ' + f.konsole.join(' | ')); fehler++; } finally {
    edge.kill(); php.kill(); await warte(1500); fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 });
  }
  console.log('GESAMT: ' + (fehler ? 'FEHLER (' + fehler + ')' : 'OK'));
  process.exit(fehler ? 1 : 0);
})();
