// Prüft Regeln und Bewegung von "Orca-Sprung" und lässt Test-Automaten jede Stufe spielen.
// Aufruf:  node werkzeuge/orca-pruefen.js     -> muss "GESAMT: OK" melden
'use strict';
const O = require('../spiele/orca/logik.js');
const PI = Math.PI, TAU = 2 * PI;
let fehler = 0;
function pruefe(name, ok, mehr) { if (!ok) fehler++; console.log((ok ? 'ok    ' : 'FEHLER') + ' ' + name + (mehr ? '  (' + mehr + ')' : '')); }

const RUHE = { lx: 0, ly: 0, tipp: [], halten: {} };
const E = function (o) { return Object.assign({}, RUHE, o); };
// voll in eine Richtung ziehen
const zu = function (dx, dy, mehr) { const d = Math.hypot(dx, dy) || 1; return E(Object.assign({ lx: dx / d, ly: dy / d }, mehr)); };
const TIPP = function (art, mehr) { return E(Object.assign({ tipp: [art] }, mehr)); };
const HALT = function (art) { const h = {}; h[art] = true; return E({ halten: h }); };
// einmal n Schritte nach dem Aufruf tippen
const tippenBei = function (art, wann) { let n = 0; return function () { return wann.includes(n++) ? TIPP(art) : RUHE; }; };
function laufen(st, sekunden, fn) {
  for (let i = 0; i < Math.round(sekunden / O.DT) && !st.ende; i++) O.schritt(st, fn ? fn(st, i * O.DT) : RUHE);
}
// Orca steil nach oben aus dem Wasser schicken
function sprung(stufe, tempo) {
  const st = O.neu(stufe, 1);
  Object.assign(st, { x: -500, y: -0.3, kurs: 1.25, winkel: 1.25, tempo: tempo || 19 });
  st.genommen = new Proxy({}, { get: function () { return 1; } });      // keine Ringe in den Einzelprüfungen
  for (let i = 0; i < 60 && st.ort !== 'luft'; i++) O.schritt(st, zu(0.33, 1));
  return st;
}
function bisWasser(st, fn) { let i = 0; while (st.ort === 'luft' && i < 2000) { O.schritt(st, fn ? fn(st) : RUHE); i++; } return i < 2000; }
const namen = function (st) { return st.ereignisse.filter(function (e) { return e.art === 'punkte'; }).map(function (e) { return e.name; }); };

// Ein geübter Spieler neigt die Nase dorthin, wo er eintauchen wird.
function zielen(st, fehl) {
  const unten = -Math.sqrt(st.vy * st.vy + 2 * O.G * Math.max(0, st.y));
  const soll = Math.atan2(unten, st.vx) + (fehl || 0), ab = O.wickeln(soll - st.winkel);
  return Math.abs(ab) < 0.06 ? {} : { lx: Math.cos(soll), ly: Math.sin(soll) };
}
const flugzeit = function (st) { return (st.vy + Math.sqrt(st.vy * st.vy + 2 * O.G * Math.max(0, st.y))) / O.G; };
const schief = function (st) { return Math.abs(O.wickeln(st.winkel - Math.atan2(st.vy, st.vx))); };
const punkte = function (st, name) { const p = st.ereignisse.filter(function (x) { return x.name === name; })[0]; return p ? p.punkte : 0; };
// Salto halten, rechtzeitig loslassen, dann ausrichten
function saltoHalten(anzahl, art, mehr) {
  return function (s) {
    const k = (art || 'salto') + (mehr && mehr.lx < 0 ? -1 : 1), weg = s.summe[k] ? s.summe[k].weg : 0;
    if (weg < anzahl * TAU - 0.8) { const h = {}; h[art || 'salto'] = true; return E(Object.assign({ halten: h }, mehr)); }
    return Math.abs(s.omega) > 1 ? RUHE : E(zielen(s));
  };
}

console.log('--- Kunststücke ---');
for (const id of Object.keys(O.STUFEN)) {
  const auto = O.STUFEN[id].auto;
  let st = sprung(id);
  pruefe(id + ': Absprung', st.ort === 'luft');
  st = sprung(id);
  bisWasser(st, function (s) { return E(zielen(s)); });
  pruefe(id + ': nur ausgerichtet -> Perfekt mit Extrapunkten', st.perfekt === 1 && punkte(st, 'Perfekt!') >= 100, punkte(st, 'Perfekt!') + ' Punkte, Höhe ' + st.hoechster.toFixed(1) + ' m');

  // Flugbahn bleibt, egal wohin der Daumen zieht
  const a = sprung(id), b = sprung(id);
  let gleich = true;
  O.schritt(a, RUHE); O.schritt(b, RUHE);
  for (let i = 0; i < 100; i++) { O.schritt(a, RUHE); O.schritt(b, E({ lx: -1, ly: 0.3 })); if (Math.abs(a.x - b.x) > 1e-9 || Math.abs(a.y - b.y) > 1e-9) gleich = false; }
  pruefe(id + ': Steuerkreis neigt nur, die Flugbahn bleibt', gleich && Math.abs(O.wickeln(a.winkel - b.winkel)) > 0.5);
  const neig = Math.abs(O.wickeln(a.winkel - b.winkel)) / (100 * O.DT);
  pruefe(id + ': Neigen ist viel langsamer als ein Salto', neig < TAU / O.DREHZEIT.salto / 2.5, neig.toFixed(1) + ' gegen ' + (TAU / O.DREHZEIT.salto).toFixed(1) + ' rad/s');

  st = sprung(id);
  bisWasser(st, auto ? function () { let n = 0; return function (s) { return n++ === 5 ? TIPP('salto') : s.trick ? RUHE : E(zielen(s)); }; }() : saltoHalten(1));
  pruefe(id + ': ein Salto vorwärts und sauber gelandet', st.saltiGesamt === 1 && namen(st).includes('Salto vorwärts') && st.klatscher === 0, namen(st).join(', '));
  st = sprung(id);
  bisWasser(st, auto ? function () { let n = 0; return function (s) { return n++ === 5 ? TIPP('salto', { lx: -1 }) : s.trick ? E({ lx: -1 }) : E(zielen(s)); }; }() : saltoHalten(1, 'salto', { lx: -1 }));
  pruefe(id + ': Steuerkreis gegen die Flugrichtung = Salto rückwärts', st.saltiGesamt === 1 && namen(st).includes('Salto rückwärts'), namen(st).join(', '));
  st = sprung(id);
  let n = 0;
  bisWasser(st, function (s) { return n++ === 10 ? TIPP('schraube') : s.trick ? RUHE : E(zielen(s)); });
  pruefe(id + ': Schraube tippen = eine ganze Drehung', st.schraubenGesamt === 1 && namen(st).includes('Schraube') && st.saltiGesamt === 0 && st.klatscher === 0, namen(st).join(', '));
  st = sprung(id);
  n = 0;
  bisWasser(st, auto ? function (s) { return n++ === 5 ? TIPP('beides') : s.trick ? RUHE : E(zielen(s)); } : saltoHalten(1, 'beides'));
  pruefe(id + ': Schraubensalto, mehr als Salto und Schraube zusammen', st.beidesGesamt === 1 && st.klatscher === 0 && punkte(st, 'Schraubensalto') > 100 + 120, punkte(st, 'Schraubensalto') + ' Punkte');

  if (auto) {
    st = sprung(id);
    n = 0;
    bisWasser(st, function (s) { return n++ === 5 ? TIPP('salto') : s.trick ? RUHE : E(zielen(s)); });
    pruefe(id + ': einmal tippen = eine ganze Drehung', st.saltiGesamt === 1 && st.klatscher === 0);
  } else {
    // Loslassen stoppt mitten im Salto, nach kurzem Ausschwingen
    st = sprung(id);
    laufen(st, 0.25, function () { return HALT('salto'); });
    const w0 = st.winkel;
    laufen(st, 0.4);
    const aus = Math.abs(O.wickeln(st.winkel - w0));
    pruefe(id + ': Loslassen stoppt weich mitten im Salto', Math.abs(st.omega) < 0.3 && aus > 0.3 && aus < 1.3 && st.saltiGesamt === 0, 'Ausschwingen ' + (aus * 180 / PI).toFixed(0) + ' Grad');
    // mit Pause dazwischen zählt die volle Drehung trotzdem
    laufen(st, 0.5, function () { return HALT('salto'); });
    laufen(st, 0.3);
    pruefe(id + ': Salto mit Unterbrechung zählt', st.saltiGesamt === 1, 'Salti ' + st.saltiGesamt);
    st = sprung(id, 22);
    bisWasser(st, saltoHalten(2));
    pruefe(id + ': länger halten = Doppelsalto', st.saltiGesamt === 2 && namen(st).includes('Doppelsalto vorwärts'), namen(st).join(', '));
  }

  // Daumen bleibt seit dem Absprung liegen
  const still = sprung(id), ohne = sprung(id);
  still.winkel -= 0.6; ohne.winkel -= 0.6;
  laufen(still, 1.2, function () { return zu(0.33, 1); });
  laufen(ohne, 1.2);
  const unterschied = Math.abs(O.wickeln(still.winkel - ohne.winkel));
  pruefe(id + ': liegender Daumen ' + (id === 'leicht' ? 'neigt nicht' : 'neigt'), id === 'leicht' ? unterschied < 1e-9 : unterschied > 0.3);
  if (id === 'leicht') {
    laufen(still, 0.3, function () { return zu(0, -1); });
    laufen(ohne, 0.3);
    pruefe(id + ': neu bewegt -> neigt', Math.abs(O.wickeln(still.winkel - ohne.winkel)) > 0.3);
  }

  // kurz vor dem Auftauchen gedrückt
  st = O.neu(id, 1);
  Object.assign(st, { x: -500, y: -3, kurs: 1.25, winkel: 1.25, tempo: 19 });
  n = 0;
  laufen(st, 0.6, function (s) { return s.ort === 'wasser' ? zu(0.33, 1, n++ === 0 ? { tipp: ['salto'] } : {}) : RUHE; });
  pruefe(id + ': vor dem Auftauchen getippt -> dreht gleich nach dem Absprung', st.ort === 'luft' && (auto ? !!st.trick : !!st.dreht));
  st = O.neu(id, 1);
  Object.assign(st, { x: -500, y: -12, kurs: 1.25, winkel: 1.25, tempo: 3 });
  n = 0;
  laufen(st, 1.6, function (s) { return s.ort === 'wasser' ? zu(0.33, 1, n++ === 0 ? { tipp: ['salto'] } : {}) : RUHE; });
  pruefe(id + ': viel zu früh getippt -> verfällt', !st.trick && !st.dreht && st.saltiGesamt === 0);

  // kleiner Hüpfer schadet nie
  st = O.neu(id, 1);
  Object.assign(st, { ort: 'luft', x: -500, y: 0.01, vx: 3, vy: 4.6, winkel: 2.8 });
  bisWasser(st, function () { return HALT('salto'); });
  pruefe(id + ': kleiner Hüpfer schadet nicht', st.klatscher === 0 && st.sprunge === 0);

  // Schwanzlauf
  st = O.neu(id, 1);
  laufen(st, 8, function (s) { return zu(9, -0.4 - s.y); });
  pruefe(id + ': Schwanzlauf', st.laeufe >= 1 && st.sprunge === 0, st.laeufe + ' mal');

  // Ring
  st = O.neu(id, 1);
  const g = O.ring(st, 2);
  Object.assign(st, { ort: 'luft', x: g.x - 0.5, y: g.y, vx: 8, vy: 0, winkel: 0 });
  laufen(st, 0.2);
  pruefe(id + ': Ring zählt', st.ringe === 1);
  st = O.neu(id, 1);
  Object.assign(st, { ort: 'luft', x: g.x - 0.5, y: g.y + g.r + 0.6, vx: 8, vy: 0, winkel: 0 });
  laufen(st, 0.2);
  pruefe(id + ': knapp vorbei zählt nicht', st.ringe === 0);
}

console.log('--- Perfekt, Sauber oder Platsch ---');
for (const id of Object.keys(O.STUFEN)) {
  const tol = O.STUFEN[id].tol;
  for (const [w, soll] of [[0, 'perfekt'], [O.PERFEKT - 0.05, 'perfekt'], [O.PERFEKT + 0.08, 'sauber'], [-(tol - 0.08), 'sauber'], [tol + 0.08, 'platsch'], [-(tol + 0.08), 'platsch'], [PI, 'platsch']]) {
    const st = sprung(id);
    Object.assign(st, { y: 0.01, vx: 6, vy: -12, winkel: Math.atan2(-12 - O.G * O.DT, 6) + w, gipfel: 6, serie: 2 });
    st.stufe = Object.assign({}, st.stufe, { folge: 0, rett: 0 });
    O.schritt(st, RUHE);
    const note = st.ereignisse.filter(function (e) { return e.art === 'eintauchen'; })[0].note;
    pruefe(id + ': schief ' + w.toFixed(2) + ' -> ' + soll, note === soll && (soll === 'platsch' ? st.serie === 0 && st.tempo < 8 && st.schuettel > 0 : st.serie === 3), note);
  }
}

console.log('--- Steuerkreis und Knöpfe (zwei Daumen) ---');
{
  const k = O.steuerkreis(), t = O.knoepfe();
  k.druecken(1, 900, 600);
  pruefe('aufsetzen allein lenkt nicht', k.wert().lx === 0 && k.wert().ly === 0);
  k.bewegen(1, 900 + O.KREIS, 600);
  pruefe('kleiner Zug = volle Fahrt nach rechts', k.wert().lx > 0.99 && Math.abs(k.wert().ly) < 0.01);
  k.bewegen(1, 900 + O.KREIS, 600 - 300);
  pruefe('nach oben ziehen lenkt nach oben, Mitte wandert mit', k.wert().ly > 0.9);
  k.druecken(2, 700, 500); k.bewegen(2, 100, 100); k.loslassen(2);
  pruefe('ein weiterer Finger rechts stört nicht', k.finger === 1 && k.wert().ly > 0.9);
  t.druecken('salto', 3);
  let r = t.lesen();
  pruefe('Knopf tippen während des Lenkens', r.tipp.join() === 'salto' && r.halten.salto && k.finger === 1);
  pruefe('Halten gibt keinen neuen Tipp', t.lesen().tipp.length === 0 && t.haelt('salto'));
  t.druecken('salto', 4); t.druecken('schraube', 5);
  r = t.lesen();
  pruefe('dritter Finger auf anderem Knopf zählt, auf demselben nicht doppelt', r.tipp.join() === 'schraube');
  t.loslassen(3);
  pruefe('Knopf bleibt gedrückt, solange ein Finger darauf liegt', t.haelt('salto'));
  t.loslassen(4); t.loslassen(5); k.loslassen(1);
  r = t.lesen();
  pruefe('alles losgelassen: nichts hängt', !r.halten.salto && !r.halten.schraube && k.finger === null && k.wert().lx === 0);
  t.druecken('beides', 6); t.loslassen(6);
  pruefe('sehr kurzer Tipp geht nicht verloren', t.lesen().tipp.join() === 'beides');
  t.druecken('salto', 7); k.druecken(8, 1, 1); t.verwerfen(); k.alleLos();
  r = t.lesen();
  pruefe('App-Wechsel verwirft alles', r.tipp.length === 0 && !r.halten.salto && k.finger === null);
}

console.log('--- Wildes Drücken (nichts bleibt hängen, nie außerhalb der Welt) ---');
{
  let saat = 7;
  const z = function () { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };
  const arten = ['salto', 'schraube', 'beides'];
  let ok = true, minY = 0, maxY = 0, haengt = 0, langeLuft = 0, langsam = 0, runden = 0;
  for (const id of Object.keys(O.STUFEN)) {
    for (let r = 0; r < 60; r++) {
      const st = O.neu(id, r), k = O.steuerkreis(), t = O.knoepfe();
      let ax = 0, ay = 0, luft = 0, steht = 0, halte = null;
      for (let i = 0; i < 130 / O.DT && !st.ende; i++) {
        if (z() < 0.02) { if (k.finger === null) k.druecken(1, z() * 1180, z() * 820); else k.loslassen(1); }
        if (z() < 0.3) k.bewegen(1, k.x + (z() - 0.5) * 120, k.y + (z() - 0.5) * 120);
        if (z() < 0.03) t.druecken(arten[Math.floor(z() * 3)], 2 + Math.floor(z() * 3));
        if (z() < 0.03) t.loslassen(2 + Math.floor(z() * 3));
        if (z() < 0.01) halte = z() < 0.5 ? null : { lx: z() * 2 - 1, ly: z() * 2 - 1 };
        const l = halte || k.wert(), g = t.lesen();
        O.schritt(st, { lx: l.lx, ly: l.ly, tipp: g.tipp, halten: g.halten });
        st.ereignisse.length = 0;
        minY = Math.min(minY, st.y); maxY = Math.max(maxY, st.y);
        if (![st.x, st.y, st.vx, st.vy, st.winkel, st.rolle, st.biegung, st.tempo].every(Number.isFinite)) ok = false;
        if (st.ort === 'luft') { luft += O.DT; langeLuft = Math.max(langeLuft, luft); } else luft = 0;
        if (i % 240 === 0) {                 // alle 2 s: hat er sich bewegt?
          if (i && Math.hypot(st.x - ax, st.y - ay) < 0.5) steht++; else steht = 0;
          haengt = Math.max(haengt, steht); ax = st.x; ay = st.y;
        }
        if (st.tempo < 2.5) langsam++;
      }
      if (!st.ende) ok = false;
      runden++;
    }
  }
  pruefe(runden + ' wilde Runden: Werte gültig, jede Runde endet', ok);
  pruefe('bleibt in der Welt', minY >= O.GRUND && maxY < 20, 'tiefster ' + minY.toFixed(1) + ' m, höchster ' + maxY.toFixed(1) + ' m');
  pruefe('bleibt nirgends hängen', haengt < 2 && langeLuft < 4 && langsam === 0, 'längster Flug ' + langeLuft.toFixed(1) + ' s');
}

console.log('--- Gleiches Tempo bei 60 und 120 Bildern ---');
for (const id of Object.keys(O.STUFEN)) {
  const lauf = function (fps) {
    const st = O.neu(id, 3);
    let speicher = 0, schritte = 0;
    for (let b = 0; b < 40 * fps; b++) {
      speicher += 1 / fps;
      while (speicher >= O.DT - 1e-9) {
        speicher -= O.DT;
        const t = schritte++ * O.DT;
        O.schritt(st, zu(1, (t % 5 < 2.5) ? -2 : 1.6, { halten: { salto: t % 7 > 3.4 }, tipp: schritte % 500 === 0 ? ['schraube'] : [] }));
      }
    }
    return [st.x, st.y, st.punkte, st.sprunge];
  };
  const a = lauf(60), b = lauf(120);
  pruefe(id + ': 40 s bei 60 und 120 Bildern gleich', a.every(function (v, i) { return Math.abs(v - b[i]) < 0.001; }), '60: x ' + a[0].toFixed(2) + ', Punkte ' + a[2] + ' / 120: x ' + b[0].toFixed(2) + ', Punkte ' + b[2]);
}

console.log('--- Landungen: viele verschiedene Sprünge ---');
// Absprung mit zufälligem Tempo (12 bis 22) und Winkel (35 bis 80 Grad), nach links und rechts.
function viele(id, art, anzahl) {
  let saat = 4711;
  const z = function () { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };
  const w = { n: 0, platsch: 0, perfekt: 0, hoch: 0, hochPlatsch: 0, salti: 0 };
  while (w.n < anzahl) {
    const tempo = 12 + z() * 10, winkel = 0.6 + z() * 0.8, rechts = z() < 0.5;
    const st = O.neu(id, w.n);
    st.genommen = new Proxy({}, { get: function () { return 1; } });
    const k = rechts ? winkel : PI - winkel;
    Object.assign(st, { x: -500, y: -0.001, kurs: k, winkel: k, tempo: tempo });
    O.schritt(st, art === 'oben' ? zu(Math.cos(k), Math.sin(k)) : RUHE);    // so liegt der Daumen beim Absprung
    if (st.ort !== 'luft') continue;
    const flug = flugzeit(st), gipfel = st.vy * st.vy / (2 * O.G);
    if (gipfel < 1.3) continue;
    const trick = ['salto', 'schraube', 'beides'][Math.floor(z() * 3)];
    const spaet = 0.1 + z() * 0.35;                  // so viel Zeit vor dem Wasser beginnt der Späte
    const reaktion = 0.1 + z() * 0.15, ungenau = (z() - 0.5) * 0.3, wann = (z() - 0.5) * 0.4;
    const gutArt = gipfel > 4 && flug > 1.7 ? (z() < 0.5 ? 'salto' : 'beides') : null;
    let t = 0, getippt = false;
    bisWasser(st, function (s) {
      t += O.DT;
      if (art === 'nichts') return RUHE;
      if (art === 'oben') return zu(Math.cos(k), Math.sin(k));
      if (art === 'spät') {
        if (flugzeit(s) > spaet) return RUHE;
        const e = HALT(trick);
        if (!getippt) { e.tipp = [trick]; getippt = true; }
        return e;
      }
      if (t < reaktion) return RUHE;
      if (gutArt) {
        if (s.stufe.auto) {
          if (!getippt) { getippt = true; return TIPP(gutArt); }
          if (s.trick) return RUHE;
        } else {
          const su = s.summe[gutArt + '1'];
          if ((su ? su.weg : 0) < TAU - 0.75 + wann) return HALT(gutArt);
          if (Math.abs(s.omega) > 1) return RUHE;
        }
      }
      return E(zielen(s, ungenau));
    });
    w.n++;
    if (st.klatscher) w.platsch++;
    if (st.perfekt) w.perfekt++;
    if (st.saltiGesamt || st.beidesGesamt) w.salti++;
    if (gipfel >= 5) { w.hoch++; if (st.klatscher) w.hochPlatsch++; }
  }
  return w;
}
const pz = function (a, b) { return Math.round(100 * a / b) + ' %'; };
const anteile = {};
console.log('Bauchklatscher je 500 Sprünge          Leicht   Mittel   Schwer');
for (const [art, titel] of [['nichts', 'nichts drücken, nicht lenken'], ['oben', 'Daumen bleibt nach dem Absprung oben'], ['spät', 'Kunststück viel zu spät'], ['gut', 'guter Testspieler']]) {
  const r = Object.keys(O.STUFEN).map(function (id) { return anteile[art + ' ' + id] = viele(id, art, 500); });
  const zeile = function (t, fn) { console.log((t + '                                        ').slice(0, 39) + r.map(function (x) { return (fn(x) + '         ').slice(0, 9); }).join('')); };
  zeile(titel, function (x) { return pz(x.platsch, x.n); });
  if (art === 'nichts') { zeile('  davon nur hohe Sprünge (ab 5 m)', function (x) { return pz(x.hochPlatsch, x.hoch); }); zeile('  "Perfekt!" ohne eigenes Zutun', function (x) { return pz(x.perfekt, x.n); }); }
  if (art === 'gut') { zeile('  davon "Perfekt!"', function (x) { return pz(x.perfekt, x.n); }); zeile('  Sprünge mit Salto', function (x) { return pz(x.salti, x.n); }); }
}
const q = function (k) { return anteile[k].platsch / anteile[k].n; };
pruefe('nichts drücken: Leicht unter 10 %', q('nichts leicht') < 0.1);
pruefe('nichts drücken gibt kein "Perfekt!" geschenkt', Object.keys(O.STUFEN).every(function (id) { return anteile['nichts ' + id].perfekt < 50; }));
pruefe('Daumen oben gelassen: Leicht unter 10 %', q('oben leicht') < 0.1);
pruefe('nichts drücken: Mittel etwa die Hälfte', q('nichts mittel') > 0.38 && q('nichts mittel') < 0.62);
pruefe('nichts drücken: Schwer die meisten hohen Sprünge', anteile['nichts schwer'].hochPlatsch / anteile['nichts schwer'].hoch > 0.7);
for (const id of Object.keys(O.STUFEN)) {
  pruefe(id + ': viel zu spät -> mindestens jeder vierte platscht', q('spät ' + id) >= 0.25);
  pruefe(id + ': guter Spieler höchstens 10 %', q('gut ' + id) <= 0.1);
}

console.log('--- Ganze Runde ---');
// einfach: schwimmt Bögen, tippt in jedem Sprung einmal Salto.
for (const id of Object.keys(O.STUFEN)) {
  const st = O.neu(id, 1);
  let phase = 'ab', seit = 0, vorher = 'wasser', erster = null, getippt = false;
  while (!st.ende) {
    seit += O.DT;
    let e = RUHE;
    if (st.ort === 'wasser') {
      if (vorher !== 'wasser') { phase = 'ab'; seit = 0; }
      if (phase === 'ab') { e = zu(7, -10 - st.y); if (seit > 1.3) { phase = 'auf'; seit = 0; } }
      else { e = zu(3, 9 - st.y); if (seit > 5) { phase = 'ab'; seit = 0; } }
      getippt = false;
    } else if (st.ort === 'luft' && !getippt && st.y > 0.5) { e = TIPP('salto'); getippt = true; }
    vorher = st.ort;
    O.schritt(st, e);
    if (erster === null && st.sprunge > 0) erster = st.t;
    st.ereignisse.length = 0;
  }
  pruefe(id + ': in 15 s gesprungen, Runde endet', erster !== null && erster < 15, st.punkte + ' Punkte, ' + st.sprunge + ' Sprünge, ' + st.klatscher + ' Klatscher');
}

console.log(fehler ? 'GESAMT: FEHLER (' + fehler + ')' : 'GESAMT: OK');
process.exit(fehler ? 1 : 0);
