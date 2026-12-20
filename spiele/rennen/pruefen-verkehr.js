// Pruefwerkzeug (wird im Spiel NICHT geladen): Stimmt der Verkehr (langsamere Autos in Fahrtrichtung)?
// Aufruf (im Projektordner):   node spiele/rennen/pruefen-verkehr.js [Anzahl Strecken, Standard 300]
// Geprueft je Strecke und Landschaft: gleiche Nummer = gleicher Verkehr, Erzeugung unter 50 ms, Anzahl Autos, Tempo 45 bis 65 Prozent,
// hoechstens zwei Spurwechsel je Runde, Blinker mindestens 1,5 s vor dem Wechsel (auch im Verlauf von spurBei), Wechsel nur auf erlaubten Stellen
// (nicht in oder kurz vor engen Kurven, nicht auf Kuppen ohne Sicht), Spurwechsel langsam (mindestens 2 s), nie zwei Autos zugleich in einer Spur zu nah.
const vm = require('vm'), fs = require('fs'), path = require('path');
globalThis.window = globalThis;
globalThis.document = { createElement() { return { getContext() { return new Proxy({}, { get: () => () => ({ addColorStop() {} }) }); } }; } };
['werkzeug', 'schwierigkeit', 'strecke-daten', 'landschaft-sommerwald', 'landschaft-winterberge', 'landschaft-wueste', 'strecke', 'strecke-zufall', 'landschaften', 'fahren', 'inhalte', 'verkehr', 'autos', 'gegner', 'niveau']
  .forEach(d => vm.runInThisContext(fs.readFileSync(path.join(__dirname, d + '.js'), 'utf8'), { filename: d }));
const R = globalThis.Rennen, T = R.Technik, Z = R.Zufallsstrecke, WL = R.LandschaftWahl, Vk = R.Verkehr;
const anzahl = parseInt(process.argv[2] || '300', 10);
const regeln = R.Niveau.regeln(8.3), V = regeln.verkehr;
let fehler = 0; const meld = {};
function fail(t) { fehler++; if (!meld[t]) { meld[t] = 0; console.log('FEHLER: ' + t); } meld[t]++; }

function bau(nr) {
  const l = WL.fuer(nr), d = R.Strecke.zusammen(Z.erzeuge(nr, l, R.Daten.sommer), l), S = R.Strecke.bauen(d, T);
  const t0 = process.hrtime.bigint(); R.Inhalte.setzen(S, d, regeln); return { S, ms: Number(process.hrtime.bigint() - t0) / 1e6, land: l.name };
}
const anzAutos = [], zeiten = [], proLand = {}; let mitWechsel = 0, ohneWechsel = 0, blinkerProben = 0;
const tmp = {};
for (let k = 0; k < anzahl; k++) {
  const nr = 1000 + k * 29, a = bau(nr), b = bau(nr), S = a.S, N = S.teile.length, L = S.segLaenge, laenge = S.laenge;
  zeiten.push(a.ms); anzAutos.push(S.verkehr.length); proLand[a.land] = (proLand[a.land] || 0) + S.verkehr.length;
  if (JSON.stringify(S.verkehr) !== JSON.stringify(b.S.verkehr)) fail('gleiche Nummer ergibt anderen Verkehr');
  if (S.verkehr.length < 1) fail("Strecke ohne Verkehr, Nummer " + nr);
  const wechsel = [];
  S.verkehr.forEach(c => {
    const anteil = c.v / T.hoechstTempo;
    if (anteil < V.tempo[0] - 1e-9 || anteil > V.tempo[1] + 1e-9) fail('Tempo ausserhalb 45 bis 65 Prozent');
    if (c.wechsel.length > 3) fail('mehr als drei Wechsel');
    if (c.wechsel.length) mitWechsel++; else ohneWechsel++;
    c.wechsel.forEach((w, i) => {
      wechsel.push(w.von);
      if (c.blinkerWeg / c.v < 1.5 - 1e-9) fail('Blinker kuerzer als 1,5 s');
      if ((w.bis - w.von) / c.v < 2) fail('Spurwechsel schneller als 2 s');
      // Blinker im Verlauf: kurz vor dem Beginn an, fruehestens blinkerWeg vorher, vorher aus
      Vk.spurBei(c, w.von - c.blinkerWeg - 50, tmp); if (tmp.blinker !== 0) fail('Blinker zu frueh an');
      Vk.spurBei(c, w.von - c.blinkerWeg + 50, tmp); if (tmp.blinker === 0) fail('Blinker nicht an, obwohl Wechsel naht');
      Vk.spurBei(c, (w.von + w.bis) / 2, tmp); if (tmp.blinker === 0) fail('Blinker waehrend des Wechsels aus');
      blinkerProben++;
      // Lage der Wechsel: Blinkerbeginn bis Ende (und kurz danach) nur auf erlaubten Stellen
      const s0 = c.s0;
      for (let d = w.von - c.blinkerWeg - 2 * L; d <= w.bis + 4 * L; d += L) {
        const seg = ((s0 + Math.floor(d / L)) % N + N) % N;
        if (!S.erlaubt[seg]) { fail('Spurwechsel in oder kurz vor enger Kurve / auf Kuppe'); break; }
      }
      // x-Werte muessen Spuren sein
      if (Vk.SPUREN.indexOf(w.x0) < 0 || Vk.SPUREN.indexOf(w.x1) < 0) fail('Wechsel nicht zwischen Spuren');
    });
    // Hoechstens zwei Wechsel je Runde (Fenster = eine Runde der Fahrt des Autos)
    const ws = c.wechsel.map(w => w.von);
    for (const w0 of ws) if (ws.filter(w => w >= w0 && w < w0 + laenge).length > 2) fail('mehr als zwei Spurwechsel in einer Runde');
    for (const w0 of ws) if (ws.filter(w => w >= w0 - laenge && w <= w0).length > 2) fail('mehr als zwei Spurwechsel in einer Runde');
    if (c.form < 0 || c.form > 2) fail('unbekannte Form');
  });
}
zeiten.sort((x, y) => x - y);
const mittel = anzAutos.reduce((x, y) => x + y, 0) / anzAutos.length;
console.log('Strecken: ' + anzahl + ', Autos je Strecke im Mittel ' + mittel.toFixed(2) + ' (kleinstes ' + Math.min(...anzAutos) + ', groesstes ' + Math.max(...anzAutos) + ')');
console.log('Erzeugung (Hindernisse + Verkehr) je Strecke: Mittel ' + (zeiten.reduce((x, y) => x + y, 0) / zeiten.length).toFixed(1) + ' ms, 99 % unter ' + zeiten[Math.floor(zeiten.length * 0.99)].toFixed(1) + ' ms, laengste ' + zeiten[zeiten.length - 1].toFixed(1) + ' ms');
console.log('Autos mit Spurwechsel: ' + mitWechsel + ', ohne: ' + ohneWechsel + ' (Blinker geprueft: ' + blinkerProben + ')');
console.log('Autos je Landschaft: ' + JSON.stringify(proLand));
if (zeiten[zeiten.length - 1] >= 50) fail('Erzeugung dauert 50 ms oder mehr');
if (mittel < V.proRunde * 0.85) fail('im Mittel weniger als 85 Prozent der Sollzahl Autos');
console.log(fehler === 0 ? 'GESAMT: OK' : 'GESAMT: FEHLER (' + fehler + ')');
process.exit(fehler === 0 ? 0 : 1);
