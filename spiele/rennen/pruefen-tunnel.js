// Pruefwerkzeug (wird im Spiel NICHT geladen): prueft die Tunnel (tunnel.js).
// Aufruf (im Projektordner):   node spiele/rennen/pruefen-tunnel.js [Schritt=4: jede vierte Hochstadt-Nummer]
//   Je Streckennummer: 1 oder 2 Tunnel, 360 bis 480 Teilstuecke, nicht bei Start und Ziel, keine scharfe Kurve in Einfahrt
//   oder Tunnel, gerade genug an der Einfahrt, keine Rampe und kein Sprung hinein, gleiche Nummer = gleiche Lage, unabhaengig vom Niveau.
//   Sicht: Hindernisse und Schilder sind 60 Teilstuecke vorher zu sehen (weder Wand noch Decke dazwischen).
//   Andere Welten haben keine Tunnel. Lichtringe hoechstens 3 je Sekunde (mit Turbo).
require('./pruefen-zeitlimit.js');
const vm = require('vm'), fs = require('fs'), path = require('path');
globalThis.window = globalThis;
const seite = fs.readFileSync(path.join(__dirname, ['index', 'html'].join('.')), 'utf8');
['werkzeug', 'schwierigkeit', 'strecke-daten', ...seite.match(/landschaft-[\w-]+(?=\.js)/g), 'strecke', 'strecke-zufall', 'landschaften', 'fahren', 'inhalte', 'rampen', 'tunnel', 'schilder', 'verkehr', 'niveau']
  .forEach(d => vm.runInThisContext(fs.readFileSync(path.join(__dirname, d + '.js'), 'utf8'), { filename: d }));
const R = globalThis.Rennen, T = R.Technik, Z = R.Zufallsstrecke, WAHL = R.LandschaftWahl, TU = R.Tunnel, P = R.Rampen;
const schritt = parseInt(process.argv[2] || '4', 10);
let fehler = 0;
const fail = t => { fehler++; if (fehler <= 30) console.log('  FEHLER: ' + t); };
if (!/src="tunnel\.js/.test(seite)) fail('tunnel.js ist nicht in der Spielseite eingebunden');
if (TU.SCHARF !== Z.ZAHLEN.engAb) fail('Grenze fuer scharfe Kurven weicht ab');

// laengste Sprungweite (Turbo) in Teilstuecken, ab Rampenbeginn
const faktor = R.Schwierigkeit.waehle('mittel').turbo.faktor;
const sprung = P.LAENGE + Math.ceil(P.weite(T.hoechstTempo * faktor) / T.segmentLaenge);
if (sprung >= TU.SPRUNG) fail('Sprung (' + sprung + ') reicht weiter als SPRUNG');
const ringeJeSekunde = 60 * faktor / TU.RING;
if (ringeJeSekunde > 3) fail('Lichtringe: ' + ringeJeSekunde.toFixed(2) + ' je Sekunde');

function streckeFuer(nr, niveau) {
  const land = WAHL.fuer(nr), daten = R.Strecke.zusammen(Z.erzeuge(nr, land, R.Daten.sommer), land);
  const s = R.Strecke.bauen(daten, T);
  R.Inhalte.setzen(s, daten, R.Niveau.regeln(niveau));
  return { s, land };
}
const lage = s => s.tunnel.map(t => t.von + '+' + t.laenge).join(' ');

const nummern = [];
for (let n = WAHL.bereiche.hochstadt[0]; n <= WAHL.bereiche.hochstadt[1]; n += schritt) nummern.push(n);
const zahl = {}, laengen = [];
let geprueft = 0, rampen = 0, starkeEinfahrt = 0;
nummern.forEach((nr, i) => {
  const tag = 'Nr. ' + nr + ': ';
  const { s, land } = streckeFuer(nr, 10), N = s.teile.length;
  if (land.name !== 'Hochstadt') return fail(tag + 'keine Hochstadt');
  zahl[s.tunnel.length] = (zahl[s.tunnel.length] || 0) + 1;
  rampen += s.rampen.length;
  if (s.tunnel.length < 1 || s.tunnel.length > 2) fail(tag + s.tunnel.length + ' Tunnel');
  s.tunnel.forEach((t, k) => {
    laengen.push(t.laenge);
    const d = (t.von - s.ziellinie + N) % N;
    if (t.laenge < 360 || t.laenge > 480) fail(tag + 'Laenge ' + t.laenge);
    if (d < TU.NACH_START || d + t.laenge > N - TU.VOR_ZIEL) fail(tag + 'bei Start und Ziel');
    for (let j = -30; j < t.laenge; j++) if (Math.abs(s.teile[(t.von + j + N) % N].kurve) >= 4) { fail(tag + 'scharfe Kurve bei ' + j); break; }
    for (let j = -60; j <= 40; j++) if (Math.abs(s.teile[(t.von + j + N) % N].kurve) > 2.01) { starkeEinfahrt++; break; }
    s.rampen.forEach(r => {
      for (let q = r.seg; q <= r.seg + sprung; q++) {
        const j = (q - t.von + N) % N;
        if (j < t.laenge || j > N - 20) { fail(tag + 'Sprung von Rampe ' + r.seg + ' reicht in Tunnel ' + t.von); break; }
      }
    });
    if (k && t.von - (s.tunnel[k - 1].von + s.tunnel[k - 1].laenge) < TU.ZWISCHEN) fail(tag + 'Tunnel zu dicht');
    for (let j = 0; j < t.laenge; j++) if (s.teile[t.von + j].tunnel !== t) { fail(tag + 'Teilstueck nicht markiert'); break; }
  });
  // Sicht auf Hindernisse (von allen Spuren aus) und Kurvenschilder
  s.teile.forEach((t, n) => {
    const tu = t.tunnel || s.teile[(n - 59 + N) % N].tunnel;
    if (!tu) return;
    const dinge = t.hindernisse.map(o => [o.x, 120]);
    if (t.schild) dinge.push([t.schild.seite * TU.SCHILD_SICHT, 450]);
    dinge.forEach(([u, hoch]) => {
      geprueft++;
      for (const start of [-0.67, 0, 0.67]) {
        const was = TU.sicht(s, tu.von, tu.laenge, n, u, hoch, start);
        if (was) { fail(tag + was + ' verdeckt etwas bei ' + n); break; }
      }
    });
  });
  if (i % 25 === 0) {
    const zweit = streckeFuer(nr, 1).s;
    if (lage(zweit) !== lage(s)) fail(tag + 'Lage aendert sich: ' + lage(s) + ' / ' + lage(zweit));
  }
});
for (const nr of [1000, 4321, 7777, 10001, 11499]) if (streckeFuer(nr, 10).s.tunnel.length) fail('Nr. ' + nr + ': Tunnel ausserhalb der Hochstadt');

console.log('Strecken: ' + nummern.length + ', Tunnel je Runde: ' + JSON.stringify(zahl) + ', Laenge ' + Math.min(...laengen) + ' bis ' + Math.max(...laengen));
console.log('Rampen je Runde im Mittel: ' + (rampen / nummern.length).toFixed(2) + '; Sicht geprueft: ' + geprueft + ' Hindernisse/Schilder');
if (starkeEinfahrt > nummern.length * 0.05) fail('zu oft eine staerkere Kurve an der Einfahrt');
console.log('Einfahrt in staerkerer (nicht scharfer) Kurve: ' + starkeEinfahrt + ' Tunnel');
console.log('Lichtringe je Sekunde mit Turbo: ' + ringeJeSekunde.toFixed(2) + ', laengster Sprung: ' + sprung + ' Teilstuecke');
console.log(fehler ? 'GESAMT: FEHLER (' + fehler + ')' : 'GESAMT: OK');
process.exit(fehler ? 1 : 0);
