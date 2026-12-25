// Pruefwerkzeug (wird im Spiel NICHT geladen): der Bergpass im echten Zeichner (Edge ohne Fenster).
// Aufruf (im Projektordner):
//   node spiele/rennen/pruefen-bergpass-bild.js fotos <Ordner> [Nummer]   Bildschirmfotos (iPad quer, Handy quer) und Startbild
//   node spiele/rennen/pruefen-bergpass-bild.js zeit                      Zeichenzeit je Bild: Bergpass gegen Hochstadt
//   node spiele/rennen/pruefen-bergpass-bild.js vergleich <alter Stand>   andere Welten Bild fuer Bild gegen einen
//        zweiten Projektordner (z. B. "git worktree add <Ordner> HEAD~1") vergleichen
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const { spawn } = require('child_process');
const wurzel = path.join(__dirname, '..', '..');
const art = process.argv[2] || 'fotos';
const EDGE = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
const TYP = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css', webp: 'image/webp', png: 'image/png' };
function diener(basis) {
  return new Promise(fertig => {
    const s = http.createServer((q, a) => {
      let p = decodeURIComponent(q.url.split('?')[0]).slice(1);
      if (p === '' || p.endsWith('/')) p += ['index', 'html'].join('.');
      let daten;
      try { daten = fs.readFileSync(path.join(basis, p)); } catch (e) { a.writeHead(404); return a.end(); }
      a.writeHead(200, { 'Content-Type': TYP[p.split('.').pop()] || 'application/octet-stream' });
      a.end(daten);
    });
    s.listen(0, '127.0.0.1', () => fertig(s));
  });
}
let ws, nr = 0;
const offen = new Map(), konsole = [];
const warte = ms => new Promise(r => setTimeout(r, ms));
const cdp = (method, params) => new Promise((gut, schlecht) => { const id = ++nr; offen.set(id, { gut, schlecht }); ws.send(JSON.stringify({ id, method, params: params || {} })); });
async function js(ausdruck) {
  const r = await cdp('Runtime.evaluate', { expression: ausdruck, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception || {}).description + ' in ' + ausdruck.slice(0, 80));
  return r.result.value;
}

// laeuft in der Seite
function seite() {
  var R = window.Rennen, P = window.P = {};
  var T = R.Technik;
  P.aufbau = async function (nummer, bw, bh) {
    var land = R.LandschaftWahl.fuer(nummer);
    var daten = R.Strecke.zusammen(R.Zufallsstrecke.erzeuge(nummer, land, R.Daten.sommer), land);
    var s = R.Strecke.bauen(daten, T), regeln = R.Niveau.regeln(7);
    R.Inhalte.setzen(s, daten, regeln);
    await new Promise(function (ok) { R.Bilder.laden(R.Bilder.pfade(land), null, ok); });
    var c = document.getElementById('pruefbild');
    if (!c) { c = document.createElement('canvas'); c.id = 'pruefbild'; c.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:99999'; document.body.appendChild(c); }
    var z = new R.Zeichner(c, s);
    z.groesse(1024, Math.max(420, Math.min(820, Math.round(1024 * bh / bw))));
    z.flach = bh < 500;
    P.z = z; P.s = s; P.lauf = R.Rennlauf.neu(s, regeln, 7, { form: R.Autos.ERSATZ_FORM, farbe: 0 });
    return { teile: s.teile.length, ziel: s.ziellinie, sterne: s.sterne.length };
  };
  // Bild an Teilstueck seg (null = Startaufstellung); o: x, tempo, funken (Seite), gegner (vorne aufstellen)
  P.bild = function (seg, o) {
    o = o || {};
    var r = P.lauf, sp = r.spieler, S = P.s, N = S.teile.length, L = S.segLaenge;
    if (seg !== null) {
      sp.position = ((seg + N) % N) * L + 7;
      var weg = (sp.position + T.autoZ) - S.ziellinie * L;
      sp.weg = ((weg % S.laenge) + S.laenge) % S.laenge;
      if (o.gegner !== false) r.gegner.forEach(function (g, i) { g.weg = sp.weg + 900 + i * 2100; g.x = i % 2 ? 0.5 : -0.5; });
    }
    var q, dreh = 0;
    for (q = 0; seg !== null && q < ((seg + N) % N); q++) dreh += S.teile[q].kurve / 200;
    sp.richtung = dreh;
    sp.x = o.x || 0; sp.tempo = o.tempo === undefined ? 8000 : o.tempo;
    sp.funken = o.funken ? 0.25 : 0; sp.funkSeite = o.funken || 0; sp.zeitGesamt = 1.234;
    r.zeit = 3;
    P.z.zeichne(sp, r);
  };
  // Kehren der Strecke: { an, mitte, aus, seite (-1 links, 1 rechts), rauf }
  P.kehren = function () {
    var S = P.s, t = S.teile, N = t.length, liste = [], n;
    for (n = 0; n < N; n++) {
      if (Math.abs(t[n].kurve) < 4.5) continue;
      var w = liste[liste.length - 1], seite = Math.sign(t[n].kurve);
      if (w && n - w.aus <= 2 && w.seite === seite) w.aus = n; else liste.push({ an: n, aus: n, seite: seite });
    }
    liste.forEach(function (k) { k.mitte = Math.round((k.an + k.aus) / 2); k.rauf = S.steigung[k.mitte] > 0; });
    return liste;
  };
  P.pass = function () { var y = P.s.teile.map(function (t) { return t.p1.welt.y; }); return y.indexOf(Math.max.apply(null, y)); };
  // fuer den Vergleich: Uhr anhalten (Schnee, Blasen)
  P.uhr = function () { performance.now = function () { return 5000; }; };
  P.daten = function () { return P.z.ctx.getImageData(0, 0, P.z.breite, P.z.hoehe).data; };
  P.pruefsumme = function () {
    var d = P.daten(), h = 2166136261, i;
    for (i = 0; i < d.length; i += 4) h = Math.imul(h ^ (d[i] | d[i + 1] << 8 | d[i + 2] << 16), 16777619);
    return (h >>> 0) + ':' + d.length;
  };
  // Zeichenzeit je Bild mit Grafikkarte (wie auf dem Geraet). Kein Auslesen waehrend der Messung: sonst schaltet der
  // Browser auf reines Software-Zeichnen um.
  P.messen = async function () {
    var alt = document.getElementById('pruefbild'), neu = alt.cloneNode();
    alt.replaceWith(neu);
    neu.getContext('2d', { willReadFrequently: false });
    var z = new R.Zeichner(neu, P.s);
    z.groesse(P.z.breite, P.z.hoehe); z.flach = P.z.flach; P.z = z;
    var liste = [], s, k, i, t0, zeiten = [];
    for (s = 0; s < P.s.teile.length; s += 41) liste.push(s);
    var rahmen = function () { return new Promise(requestAnimationFrame); };
    for (i = 0; i < liste.length; i++) P.bild(liste[i], {});           // vorwaermen
    for (k = 0; k < 6; k++) {
      for (i = 0; i < liste.length; i++) {
        await rahmen();             // ein Bild je Bildschirmtakt, wie im Spiel
        t0 = performance.now();
        P.bild(liste[i], { x: [-0.7, 0, 0.7][(i + k) % 3] });
        zeiten.push(performance.now() - t0);
      }
    }
    zeiten.sort(function (a, b) { return a - b; });
    return { mittel: zeiten.reduce(function (a, b) { return a + b; }, 0) / zeiten.length, p95: zeiten[Math.floor(zeiten.length * 0.95)] };
  };
}

async function main() {
  const server = await diener(wurzel);
  const alt = art === 'vergleich' ? await diener(path.resolve(process.argv[3])) : null;
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'bp-profil-')), port = 9300 + Math.floor(Math.random() * 500);
  const edge = spawn(EDGE, ['--headless=new', '--no-first-run', ...(art === 'vergleich' || process.env.OHNE_GPU ? ['--disable-gpu', '--disable-accelerated-2d-canvas'] : []), '--remote-debugging-port=' + port, '--user-data-dir=' + profil, 'about:blank'], { stdio: 'ignore' });
  let fehler = 0;
  try {
    let ziel;
    for (let i = 0; i < 100 && !ziel; i++) { await warte(100); try { ziel = (await (await fetch('http://127.0.0.1:' + port + '/json')).json()).find(t => t.type === 'page'); } catch (e) { /* noch nicht da */ } }
    ws = new WebSocket(ziel.webSocketDebuggerUrl);
    await new Promise((g, s) => { ws.onopen = g; ws.onerror = s; });
    ws.onmessage = m => {
      const d = JSON.parse(m.data);
      if (d.id && offen.has(d.id)) { const o = offen.get(d.id); offen.delete(d.id); d.error ? o.schlecht(new Error(d.error.message)) : o.gut(d.result); }
      else if (d.method === 'Runtime.exceptionThrown') konsole.push((d.params.exceptionDetails.exception || {}).description);
    };
    await cdp('Page.enable'); await cdp('Runtime.enable');
    const groesse = (w, h) => cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    const laden = async s => {
      await cdp('Page.navigate', { url: 'http://127.0.0.1:' + s.address().port + '/spiele/rennen/' });
      await warte(300);
      for (let i = 0; i < 100; i++) { await warte(100); if (await js('document.readyState === "complete" && !!(window.Rennen && Rennen.StreckeGebaut)')) break; }
      await js('(' + seite + ')()');
    };
    const foto = async datei => {
      await warte(60);
      const r = await cdp('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(datei, Buffer.from(r.data, 'base64'));
    };
    const GERAETE = [['ipad', 1180, 820], ['handy', 844, 390]];
    await groesse(1180, 820);

    if (art === 'fotos') {
      const ordner = process.argv[3]; fs.mkdirSync(ordner, { recursive: true });
      const nummer = parseInt(process.argv[4] || '13007', 10);
      for (const [name, w, h] of GERAETE) {
        await groesse(w, h);
        await laden(server);
        await warte(500);
        await foto(path.join(ordner, name + '-0-startbild.png'));
        await js('(()=>{const e=document.getElementById("welten");e.scrollTop=9999;document.getElementById("startschirm").scrollTop=9999;})()');
        await foto(path.join(ordner, name + '-0-startbild-unten.png'));
        const a = await js(`P.aufbau(${nummer}, ${w}, ${h})`);
        const kehren = await js('P.kehren()'), pass = await js('P.pass()');
        const bilder = [['1-start', null, { tempo: 0 }], ['2-ziel', a.ziel - 12, {}], ['3-passhoehe', pass - 30, {}]];
        for (const rauf of [true, false]) for (const seite of [-1, 1]) {
          const k = kehren.find(x => x.rauf === rauf && x.seite === seite);
          if (!k) continue;
          const n = (rauf ? 'rauf' : 'runter') + '-' + (seite < 0 ? 'links' : 'rechts');
          bilder.push(['4-' + n + '-a-vor', k.an - 40, {}], ['4-' + n + '-a2-anfahrt', k.an - 5, {}], ['4-' + n + '-b2-innen', k.an + Math.round((k.aus - k.an) * 0.25), { x: 0.5 * k.seite * -1 }], ['4-' + n + '-b-in', k.mitte, {}], ['4-' + n + '-c-nach', k.aus + 15, {}]);
        }
        const g = kehren[0].an - 140;
        bilder.push(['6-wand-links', g, { x: -1, funken: -1 }], ['7-wand-rechts', g, { x: 1, funken: 1 }]);
        if (process.env.FOLGE) for (let i = 0; i <= 24; i++) {
          const k = kehren[1];
          bilder.push(['8-folge-' + String(i).padStart(2, '0'), Math.round(k.an - 40 + (k.aus - k.an + 80) * i / 24), { gegner: true }]);
        }
        const rand = await js('(1.07 - Rennen.Technik.autoHalb)');
        for (const [b, seg, o] of bilder) {
          if (o.x) o.x = Math.sign(o.x) * rand;
          await js(`P.bild(${seg}, ${JSON.stringify(o)})`);
          await foto(path.join(ordner, name + '-' + b + '.png'));
        }
        console.log(name + ': Nr. ' + nummer + ', ' + kehren.length + ' Kehren, ' + JSON.stringify(a));
      }
    }

    if (art === 'zeit') {
      for (const [name, w, h] of GERAETE) {
        await groesse(w, h);
        const erg = {};
        for (const [welt, nummern] of [['Bergpass', [13007, 13250, 13600, 14100]], ['Hochstadt', [11507, 11750, 12100, 12600]]]) {
          let m = 0, p = 0;
          await laden(server);            // jede Welt auf einer frisch geladenen Seite, damit keine die andere beeinflusst
          for (const n of nummern) {
            await js(`P.aufbau(${n}, ${w}, ${h})`);
            const z = await js(`P.messen()`);
            m += z.mittel / nummern.length; p += z.p95 / nummern.length;
          }
          erg[welt] = { m, p };
          console.log('Zeichenzeit ' + name + (process.env.OHNE_GPU ? ' (ohne Grafikkarte)' : '') + ' ' + welt + ': im Mittel ' + m.toFixed(2) + ' ms, 95 Prozent unter ' + p.toFixed(2) + ' ms');
        }
        if (erg.Bergpass.m > erg.Hochstadt.m) { fehler++; console.log('FEHLER: Bergpass langsamer als Hochstadt (' + name + ')'); }
      }
    }

    if (art === 'vergleich') {
      const welten = [['sommerwald', 1000], ['winterberge', 1001], ['wueste', 1003], ['unterwasser', 1004], ['planet', 1008], ['versunkenestadt', 1002], ['korallenriff', 10123], ['hochstadt', 11623]];
      const summen = [[], []];
      let k = 0;
      for (const s of [alt, server]) {
        await laden(s);
        await js('P.uhr()');
        for (const [name, w, h] of GERAETE) {
          await groesse(w, h);
          // je Welt eine Nummer dieser Welt (die ersten sechs teilen sich die vierstelligen Nummern)
          for (const [welt] of welten) {
            const n = await js(`(()=>{const W=Rennen.LandschaftWahl;let n=W.bereiche['${welt}']?W.bereiche['${welt}'][0]+123:1000;while(W.schluessel(n)!=='${welt}')n++;return n;})()`);
            const a = await js(`P.aufbau(${n}, ${w}, ${h})`);
            for (let i = 0; i < 10; i++) {
              const seg = i === 0 ? null : Math.floor(a.teile * i / 10), x = [0, -0.7, 0.7, 1.3, -1.3][i % 5];
              await js(`P.bild(${seg}, { x: ${x} })`);
              await js(`P.bild(${seg}, { x: ${x} })`);      // zweimal: weiches Einblenden des Schnees ist dann gleich
              summen[k].push(name + ' ' + welt + ' Nr. ' + n + ' Bild ' + i + ' ' + await js('P.pruefsumme()'));
            }
          }
        }
        k++;
      }
      const anders = summen[0].filter((z, i) => z !== summen[1][i]);
      console.log('Bildvergleich: ' + summen[0].length + ' Bilder aus ' + welten.length + ' Welten, anders: ' + anders.length);
      anders.slice(0, 10).forEach(z => console.log('  FEHLER: ' + z));
      if (anders.length || summen[0].length !== summen[1].length) fehler++;
    }
    if (konsole.length) { fehler++; console.log('Fehler in der Seite: ' + konsole.slice(0, 3).join('\n')); }
  } catch (e) {
    fehler++; console.log(e.stack);
  } finally {
    edge.kill(); server.close(); if (alt) alt.close();
  }
  console.log(fehler ? 'GESAMT: FEHLER' : 'GESAMT: OK');
  process.exit(fehler ? 1 : 0);
}
main();
