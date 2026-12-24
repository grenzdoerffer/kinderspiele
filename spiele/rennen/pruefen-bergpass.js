// Pruefwerkzeug (wird im Spiel NICHT geladen): die Welt "Bergpass".
// Aufruf (im Projektordner):   node spiele/rennen/pruefen-bergpass.js [Anzahl Nummern=320] [Rennen mit Gegnern=60]
//   1. Strecken: 4 bis 6 Kehren der Staerke 6 bis 7, Hoehen geschlossen (erst hinauf, dann hinunter), Sterne erreichbar, sonst nichts auf der Strasse.
//   2. Wand: flach wenig Verlust, steil viel; nie hindurch, auch bei wilden Eingaben; gleiches Verhalten bei 30, 60 und 120 Bildern je Sekunde.
//   3. Rechtzeitig bremsen gegen Vollgas an der Wand (mindestens 4 Prozent schneller).
//   4. Rennen mit Gegnern: keine Gegner in der Wand, alle kommen an, kein Dauerstau.
const vm = require('vm'), fs = require('fs'), path = require('path');
globalThis.window = globalThis;
globalThis.document = { createElement() { return { getContext() { return new Proxy({}, { get: () => () => ({ addColorStop() {} }) }); } }; } };
['werkzeug', 'schwierigkeit', 'strecke-daten', ...fs.readFileSync(path.join(__dirname, ['index', 'html'].join('.')), 'utf8').match(/landschaft-[\w-]+(?=\.js)/g), 'strecke', 'strecke-zufall',
 'schilder', 'landschaften', 'fahren', 'inhalte', 'rampen', 'verkehr', 'autos', 'gegner', 'niveau', 'rennlauf', 'pruefen-simulation']
  .forEach(d => vm.runInThisContext(fs.readFileSync(path.join(__dirname, d + '.js'), 'utf8'), { filename: d }));
const R = globalThis.Rennen, T = R.Technik, WAHL = R.LandschaftWahl, Z = R.Zufallsstrecke, L = R.Landschaften.bergpass;
const ANZAHL = parseInt(process.argv[2] || '320', 10), RENNEN = parseInt(process.argv[3] || '60', 10);
const [VON, BIS] = WAHL.bereiche.bergpass;
let fehler = 0, meldungen = 0;
function pruefe(ok, text) { if (!ok) { fehler++; if (meldungen++ < 25) console.log('FEHLER: ' + text); } }
const nummern = [];
for (let k = 0; k < ANZAHL; k++) nummern.push(VON + Math.floor(k * (BIS - VON + 1) / ANZAHL));

function bauen(n, niveau) {
  const l = WAHL.fuer(n), daten = R.Strecke.zusammen(Z.erzeuge(n, l, R.Daten.sommer), l);
  const S = R.Strecke.bauen(daten, T);
  R.Inhalte.setzen(S, daten, R.Niveau.regeln(niveau));
  return { S, daten, regeln: R.Niveau.vorbereiten(S, daten, niveau) };
}

console.log('== 1. Strecken (' + nummern.length + ' Nummern von ' + VON + ' bis ' + BIS + ')');
const anzahlKehren = {}, s1 = { min: 99, max: 0, kurz: 1e9, lang: 0, hoch: 0, laengeMin: 1e9, laengeMax: 0, sterne: 1e9, wechsel: 0, paare: 0 };
nummern.forEach(n => {
  pruefe(Z.nummerGueltig(n) && WAHL.schluessel(n) === 'bergpass', n + ': Nummer gehoert nicht zum Bergpass');
  const { S, daten } = bauen(n, 5), teile = S.teile, N = teile.length;
  pruefe(T.strassenBreite === 1250 && T.spuren === 2, n + ': Breite oder Spuren falsch');
  // Kehren: zusammenhaengende Stuecke mit Kurve ab 4.5 (nur Kehren sind so scharf)
  const kehren = []; let lauf = null;
  for (let i = 0; i < N; i++) {
    const k = teile[i].kurve;
    if (Math.abs(k) >= 4.5) { if (!lauf || Math.sign(k) !== lauf.s) kehren.push(lauf = { s: Math.sign(k), max: 0, l: 0, voll: 0 }); lauf.max = Math.max(lauf.max, Math.abs(k)); lauf.l++; }
    else lauf = null;
  }
  anzahlKehren[kehren.length] = (anzahlKehren[kehren.length] || 0) + 1;
  pruefe(kehren.length >= 4 && kehren.length <= 6, n + ': ' + kehren.length + ' Kehren');
  kehren.forEach((k, i) => {
    s1.min = Math.min(s1.min, k.max); s1.max = Math.max(s1.max, k.max); s1.kurz = Math.min(s1.kurz, k.l); s1.lang = Math.max(s1.lang, k.l);
    pruefe(k.max >= 5.95 && k.max <= 7.05, n + ': Kehre mit Staerke ' + k.max.toFixed(2));
    pruefe(k.l >= 90, n + ': Kehre nur ' + k.l + ' Teilstuecke');
    if (i) { s1.paare++; if (k.s !== kehren[i - 1].s) s1.wechsel++; }
  });
  // Hoehen
  const y = teile.map(t => t.p1.welt.y), y0 = y[0];
  let top = 0; for (let i = 1; i < N; i++) if (y[i] > y[top]) top = i;
  s1.hoch = Math.max(s1.hoch, y[top] - y0); s1.laengeMin = Math.min(s1.laengeMin, N); s1.laengeMax = Math.max(s1.laengeMax, N);
  pruefe(Math.abs(teile[N - 1].p2.welt.y - y0) < 1, n + ': Hoehe nicht geschlossen');
  pruefe(y[top] - y0 > 1000 && top / N > 0.3 && top / N < 0.7, n + ': hoechste Stelle bei ' + (100 * top / N).toFixed(0) + ' %');
  let runter = 0, rauf = 0;
  for (let i = 1; i < N; i++) { const d = y[i] - y[i - 1]; if (i <= top) runter = Math.max(runter, -d); else rauf = Math.max(rauf, d); }
  pruefe(runter < 1 && rauf < 1, n + ': vor der Kuppe faellt oder danach steigt die Strecke');
  // Inhalte
  pruefe(teile.every(t => !t.hindernisse.length) && !(S.rampen && S.rampen.length), n + ': Hindernis oder Rampe auf der Strasse');
  s1.sterne = Math.min(s1.sterne, S.sterne.length);
  pruefe(S.sterne.length >= 30, n + ': nur ' + S.sterne.length + ' Sterne');
  const grenze = daten.wand.abstand - T.autoHalb;
  pruefe(S.sterne.every(s => Math.abs(s.x) <= grenze), n + ': Stern ausser Reichweite');
  pruefe(S.sterne.some(s => s.x === -0.5) && S.sterne.some(s => s.x === 0.5), n + ': Sterne nicht auf beiden Spuren');
  pruefe(S.wandH.hoch.every(a => a.every(v => v >= daten.wand.niedrig)), n + ': Luecke in der Wand');
});
console.log('  Kehren je Runde: ' + Object.keys(anzahlKehren).map(k => k + ' Kehren ' + anzahlKehren[k] + 'x').join(', ') +
  ' | Staerke ' + s1.min.toFixed(1) + ' bis ' + s1.max.toFixed(1) + ', Laenge ' + s1.kurz + ' bis ' + s1.lang + ' Teilstuecke, Richtungswechsel ' + (100 * s1.wechsel / s1.paare).toFixed(0) + ' %');
console.log('  Rundenlaenge ' + s1.laengeMin + ' bis ' + s1.laengeMax + ' Teilstuecke, hoechste Stelle bis ' + s1.hoch.toFixed(0) + ' ueber dem Start, mindestens ' + s1.sterne + ' Sterne');

console.log('== 2. Wand');
// a) ein einzelner Aufprall mit fester Querfahrt
function aufprall(quer) {
  const { S, regeln } = bauen(VON, 5), r = R.Rennlauf.neu(S, regeln, 1), z = r.spieler;
  const grenze = S.daten.wand.abstand - T.autoHalb, dt = 1 / 120;
  z.tempo = T.hoechstTempo; z.wandFrei = 9; z.x = grenze + quer * dt;
  R.Fahren.wand(z, S.daten.wand, grenze, dt);
  return { verlust: 1 - z.tempo / T.hoechstTempo, stoss: -z.stoss, x: z.x, grenze };
}
const flach = aufprall(0.2), mittelQ = aufprall(1), steil = aufprall(2.2);
console.log('  Aufprall bei Hoechsttempo: flach ' + (100 * flach.verlust).toFixed(1) + ' %, schraeg ' + (100 * mittelQ.verlust).toFixed(1) + ' %, steil ' + (100 * steil.verlust).toFixed(1) + ' % Tempoverlust');
pruefe(flach.verlust < 0.05 && steil.verlust > 4 * flach.verlust && steil.verlust <= 0.4, 'Verlust beim Aufprall passt nicht');
pruefe(flach.stoss > 0 && flach.x === flach.grenze, 'kein Abprallen zur Strasse');

// Rechtzeitig bremsen: so schnell, dass man jede Kurve voraus ohne Wandberuehrung schafft, wenn man innen anfaehrt
// (das geht 28 Prozent ueber dem Tempo, das man in der Spur halten koennte; Bremsweg mit 90 Prozent der Bremskraft)
function bremsTempo(S, z, flieh) {
  const N = S.teile.length, seg = S.segLaenge, n0 = Math.floor(R.Werkzeug.schleife(S.ziellinie * seg, z.weg, S.laenge) / seg);
  let best = Infinity;
  for (let k = 0; k <= 70; k++) {
    const lim = Math.min(1, +1.28 / (Math.abs(S.teile[(n0 + k) % N].kurve) * flieh + 1e-6)) * T.hoechstTempo;
    best = Math.min(best, Math.sqrt(lim * lim + 2 * T.hoechstTempo * Math.max(0, k - 2) * seg * 0.9));
  }
  return best;
}
// Ein Fahrer allein (ohne Gegner). art: 'bremst' (rechtzeitig), 'vollgas' (lenkt, bremst nie), 'wild' (zufaellige Eingaben)
function allein(n, art, bild, niveau) {
  const { S, regeln } = bauen(n, niveau), r = R.Rennlauf.neu(S, regeln, 1017), z = r.spieler;
  r.gegner = []; r.autos = [z];
  const e = { links: false, rechts: false, gas: true, bremse: false, lenkAnalog: 0 };
  const grenze = S.daten.wand.abstand - T.autoHalb, zufall = R.Werkzeug.zufallsfolge(n + 5);
  let naechste = 0, t = 0, aus = 0, kontakt = 0, tief = 1, sterne = 0, haengt = 0, haengtMax = 0;
  R.Rennlauf.starten(r);
  while (r.phase !== 'ziel' && t < 600) {
    if (r.phase === 'rennen' && r.zeit >= naechste - 1e-6) {
      naechste += 0.1;
      if (art === 'wild') { e.lenkAnalog = zufall() < 0.33 ? -1 : zufall() < 0.5 ? 1 : 0; e.gas = zufall() < 0.85; e.bremse = zufall() < 0.05; }
      else {
        // der rechtzeitig Bremsende nutzt die Breite: vor und in der Kurve innen, die Fliehkraft traegt ihn nach aussen
        let ziel = 0;
        if (art === 'bremst') {
          const nk = S.teile.length, n0 = Math.floor(R.Werkzeug.schleife(S.ziellinie * S.segLaenge, z.weg, S.laenge) / S.segLaenge);
          for (let k = 0; k <= 45; k++) { const c = S.teile[(n0 + k) % nk].kurve; if (Math.abs(c) > 3) { ziel = Math.sign(c) * 0.8; break; } }
        }
        e.lenkAnalog = R.Werkzeug.begrenze((ziel - z.x) * 5, -1, 1);
        if (art === 'bremst') { const g = bremsTempo(S, z, regeln.fliehkraft); e.gas = z.tempo < g; e.bremse = z.tempo > g + 300; }
      }
    }
    R.Rennlauf.aktualisiere(r, e, bild);
    t += bild;
    if (Math.abs(z.x) > grenze + 1e-9) aus++;
    if (r.phase === 'rennen') {
      if (z.wandFrei === 0) kontakt += bild;
      if (r.zeit > 8) tief = Math.min(tief, z.tempo / T.hoechstTempo);
      if (z.tempo < 0.1 * T.hoechstTempo && e.gas && !e.bremse && r.zeit > 3) { haengt += bild; haengtMax = Math.max(haengtMax, haengt); } else haengt = 0;
    }
    r.ereignisse.length = 0;
  }
  return { zeit: r.ergebnis ? r.ergebnis.zeit : null, aus, kontakt, tief, stoesse: z.wandStoesse || 0, haengtMax };
}

// b) nie durch die Wand, nie haengen bleiben
let wildStoesse = 0;
nummern.filter((n, i) => i % 8 === 0).forEach(n => {
  const a = allein(n, 'wild', 1 / 60, 5);
  wildStoesse += a.stoesse;
  pruefe(a.aus === 0, n + ': Auto in der Wand');
  pruefe(a.zeit !== null, n + ': mit wilden Eingaben nicht im Ziel');
  pruefe(a.haengtMax < 1, n + ': bleibt haengen');
});
console.log('  Wilde Eingaben auf ' + Math.ceil(nummern.length / 8) + ' Strecken: ' + wildStoesse + ' Wandstoesse, nie hindurch, nie haengengeblieben');

// c) gleiches Verhalten bei 30, 60 und 120 Bildern je Sekunde
let ab = 0, abZeit = 0, abStoss = 0;
nummern.filter((n, i) => i % 20 === 0).forEach(n => {
  const a = [30, 60, 120].map(hz => allein(n, 'vollgas', 1 / hz, 5));
  const z = a.map(v => v.zeit), st = a.map(v => v.stoesse);
  abZeit = Math.max(abZeit, (Math.max(...z) - Math.min(...z)) / z[2]);
  abStoss = Math.max(abStoss, Math.max(...st) - Math.min(...st));
  ab++;
});
console.log('  30 / 60 / 120 Bilder je Sekunde auf ' + ab + ' Strecken (Vollgas an der Wand): groesster Zeitunterschied ' + (100 * abZeit).toFixed(3) + ' %, Unterschied Wandstoesse hoechstens ' + abStoss);
pruefe(abZeit < 0.002 && abStoss <= 1, 'Wandverhalten haengt von der Bildrate ab');

console.log('== 3. Rechtzeitig bremsen gegen Vollgas an der Wand (allein, 2 Runden)');
[1, 5, 10].forEach(niveau => {
  let b = 0, v = 0, schlecht = 99, kb = 0, kv = 0, cnt = 0, tief = 1;
  nummern.filter((n, i) => i % 6 === 0).forEach(n => {
    const x = allein(n, 'bremst', 1 / 60, niveau), y = allein(n, 'vollgas', 1 / 60, niveau);
    b += x.zeit; v += y.zeit; kb += x.kontakt; kv += y.kontakt; cnt++; tief = Math.min(tief, y.tief);
    schlecht = Math.min(schlecht, (y.zeit - x.zeit) / x.zeit);
  });
  console.log('  Niveau ' + niveau + ', ' + cnt + ' Strecken: bremsen ' + (b / cnt).toFixed(1) + ' s (Wandkontakt ' + (kb / cnt).toFixed(1) + ' s), Vollgas ' + (v / cnt).toFixed(1) +
    ' s (Wandkontakt ' + (kv / cnt).toFixed(1) + ' s): bremsen ist ' + (100 * (v - b) / b).toFixed(1) + ' % schneller, knappste Strecke ' + (100 * schlecht).toFixed(1) + ' %, langsamstes Tempo ' + (100 * tief).toFixed(0) + ' %');
  pruefe((v - b) / b >= 0.04, 'Niveau ' + niveau + ': Bremsen nur ' + (100 * (v - b) / b).toFixed(1) + ' % schneller');
});

console.log('== 4. Rennen mit Gegnern (' + RENNEN + ' Rennen)');
let stauMax = 0, anWand = 0, proben = 0, fertig = 0, gesamt = 0, plaetze = 0;
for (let k = 0; k < RENNEN; k++) {
  const n = nummern[(k * 17) % nummern.length], niveau = [2, 5, 8][k % 3];
  const { S, regeln } = bauen(n, niveau), r = R.Rennlauf.neu(S, regeln, 100 + k), z = r.spieler;
  const f = R.Sim.fahrer[['gut', 'mittel', 'anfaenger'][k % 3]](), e = { links: false, rechts: false, gas: false, bremse: false };
  const grenze = S.daten.wand.abstand - T.autoHalb, dt = 1 / 60, stau = r.gegner.map(() => 0);
  let naechste = 0, t = 0;
  const schauen = () => {
    r.gegner.forEach((g, i) => {
      proben++;
      pruefe(Math.abs(g.x) <= grenze + 1e-9, n + ': Gegner in der Wand');
      if (Math.abs(g.x) > grenze - 0.002) anWand++;
      // Stau: deutlich langsamer, als Kurven und eigenes Koennen erlauben
      const frei = Math.min(g.vf * T.hoechstTempo * 0.9, R.Gegner.kurvenTempo(r, g, 70, regeln.gegnerKurve));
      stau[i] = r.zeit > 8 && g.tempo < 0.75 * frei ? stau[i] + dt : 0;
      stauMax = Math.max(stauMax, stau[i]);
    });
  };
  R.Rennlauf.starten(r);
  while (r.phase !== 'ziel' && t < 600) {
    if (r.phase === 'rennen' && r.zeit >= naechste - 1e-6) { f.waehle(r, z, e); naechste = r.zeit + f.takt; }
    R.Rennlauf.aktualisiere(r, e, dt);
    t += dt;
    if (r.phase === 'rennen') schauen();
    r.ereignisse.length = 0;
  }
  plaetze += r.ergebnis ? r.ergebnis.platz : 8;
  let rest = 0;
  while (rest < 150 && r.gegner.some(g => !g.ziel)) { r.zeit += dt; rest += dt; r.gegner.forEach(g => R.Gegner.schritt(g, r, dt)); schauen(); }
  gesamt += r.gegner.length; fertig += r.gegner.filter(g => g.ziel).length;
  pruefe(r.phase === 'ziel', n + ': Spieler nicht im Ziel');
}
console.log('  Gegner im Ziel ' + fertig + ' von ' + gesamt + ', an der Wand ' + (100 * anWand / proben).toFixed(3) + ' % der Zeit, laengster Stau ' + stauMax.toFixed(1) + ' s, mittlerer Platz des Testfahrers ' + (plaetze / RENNEN).toFixed(1));
pruefe(fertig === gesamt, 'nicht alle Gegner im Ziel');
pruefe(anWand / proben < 0.001, 'Gegner beruehren die Wand');
pruefe(stauMax < 6, 'Dauerstau: ein Gegner haengt ' + stauMax.toFixed(1) + ' s fest');

console.log('GESAMT: ' + (fehler === 0 ? 'OK' : 'FEHLER (' + fehler + ')'));
process.exit(fehler === 0 ? 0 : 1);
