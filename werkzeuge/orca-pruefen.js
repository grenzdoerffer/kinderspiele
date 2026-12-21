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

console.log('--- Kunststücke ---');
for (const id of Object.keys(O.STUFEN)) {
  let st = sprung(id);
  pruefe(id + ': Absprung', st.ort === 'luft');
  bisWasser(st);
  pruefe(id + ': gerader Sprung taucht sauber ein', st.sauber === 1 && st.klatscher === 0 && st.saltiGesamt === 0 && st.schraubenGesamt === 0, 'Höhe ' + st.hoechster.toFixed(1) + ' m');

  st = sprung(id);
  bisWasser(st, tippenBei('salto', [5]));
  pruefe(id + ': ein Tipp = genau ein Salto vorwärts', st.saltiGesamt === 1 && namen(st).includes('Salto vorwärts') && st.sauber === 1, namen(st).join(', ') + ', schief ' + O.wickeln(st.versatz).toFixed(2));
  st = sprung(id); let n = 0;
  bisWasser(st, function () { return n++ === 5 ? TIPP('salto', { lx: -1 }) : E({ lx: -1 }); });
  pruefe(id + ': Steuerkreis gegen die Flugrichtung = Salto rückwärts', st.saltiGesamt === 1 && namen(st).includes('Salto rückwärts') && st.sauber === 1, namen(st).join(', '));
  st = sprung(id, 22); n = 0;
  bisWasser(st, function (s) { const h = s.saltiGesamt === 0 || (s.saltiGesamt === 1 && s.trick && s.trick.p < 0.5); return n++ === 0 ? TIPP('salto', { halten: { salto: true } }) : E({ halten: { salto: h } }); });
  pruefe(id + ': gehalten dreht weiter, Loslassen dreht zu Ende (Doppelsalto)', st.saltiGesamt === 2 && namen(st).includes('Doppelsalto vorwärts') && st.sauber === 1, namen(st).join(', '));
  st = sprung(id);
  bisWasser(st, tippenBei('schraube', [10]));
  pruefe(id + ': Schraube', st.schraubenGesamt === 1 && namen(st).includes('Schraube') && st.saltiGesamt === 0 && st.sauber === 1, namen(st).join(', '));
  st = sprung(id, 22);
  bisWasser(st, tippenBei('schraube', [10, 30]));
  pruefe(id + ': zweimal tippen = Doppelschraube', st.schraubenGesamt === 2 && namen(st).includes('Doppelschraube'));
  st = sprung(id);
  bisWasser(st, tippenBei('beides', [5]));
  const punkte = function (name) { const p = st.ereignisse.filter(function (x) { return x.name === name; })[0]; return p ? p.punkte : 0; };
  pruefe(id + ': Beides = Schraubensalto, mehr als Salto und Schraube zusammen', st.beidesGesamt === 1 && st.sauber === 1 && punkte('Schraubensalto') > 100 + 120, punkte('Schraubensalto') + ' Punkte');

  // kurz vor dem Auftauchen gedrückt
  st = O.neu(id, 1);
  Object.assign(st, { x: -500, y: -3, kurs: 1.25, winkel: 1.25, tempo: 19 });
  n = 0;
  laufen(st, 0.6, function (s) { return s.ort === 'wasser' ? zu(0.33, 1, n++ === 0 ? { tipp: ['salto'] } : {}) : RUHE; });
  pruefe(id + ': vor dem Auftauchen getippt -> Salto gleich nach dem Absprung', st.ort === 'luft' && !!st.trick && st.trick.art === 'salto');
  st = O.neu(id, 1);
  Object.assign(st, { x: -500, y: -12, kurs: 1.25, winkel: 1.25, tempo: 3 });
  n = 0;
  laufen(st, 1.6, function (s) { return s.ort === 'wasser' ? zu(0.33, 1, n++ === 0 ? { tipp: ['salto'] } : {}) : RUHE; });
  pruefe(id + ': viel zu früh getippt -> verfällt', !st.trick && st.saltiGesamt === 0);
  // zu spät gedrückt
  st = sprung(id); n = 0;
  bisWasser(st, function (s) { return s.vy < 0 && s.y < 2.5 && n++ === 0 ? TIPP('salto') : RUHE; });
  pruefe(id + ': viel zu spät getippt -> ' + (id === 'schwer' ? 'Klatscher' : 'sauber'), id === 'schwer' ? st.klatscher === 1 : st.sauber === 1, 'Salti ' + st.saltiGesamt);
  // zu lange gehalten: verschieden hohe Sprünge, bis ins Wasser gehalten
  let platsch = 0;
  const tempi = [15, 16, 17, 18, 19, 20, 21, 22];
  tempi.forEach(function (v) { const h = sprung(id, v); bisWasser(h, function () { return HALT('salto'); }); platsch += h.klatscher; });
  pruefe(id + ': bis ins Wasser gehalten', id === 'leicht' ? platsch === 0 : id === 'schwer' ? platsch >= 5 : true, platsch + ' von ' + tempi.length + ' Sprüngen sind Klatscher');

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

console.log('--- Sauber oder Bauchklatscher ---');
for (const id of Object.keys(O.STUFEN)) {
  const tol = O.STUFEN[id].tol;
  for (const [schief, soll] of [[0, true], [tol - 0.08, true], [-(tol - 0.08), true], [tol + 0.08, false], [-(tol + 0.08), false], [PI, false]]) {
    const st = sprung(id);
    Object.assign(st, { y: 0.01, vx: 6, vy: -12, versatz: schief, versatzTempo: 0, gipfel: 6, serie: 2 });
    st.stufe = Object.assign({}, st.stufe, { hilfe: 0 });
    O.schritt(st, RUHE);
    const sauber = st.klatscher === 0 && st.serie === 3;
    const klatsch = st.klatscher === 1 && st.serie === 0 && st.tempo < 6;
    pruefe(id + ': schief ' + schief.toFixed(2) + ' -> ' + (soll ? 'sauber' : 'Klatscher'), soll ? sauber : klatsch);
  }
  // Kurz vor dem Wasser getippt, Drehung nicht fertig: nur Leicht rettet immer
  const st = sprung(id);
  bisWasser(st, function (s) { return s.vy < 0 && s.y < 8 && !s.trick && !s.saltiGesamt ? TIPP('salto') : RUHE; });
  pruefe(id + ': später Salto -> ' + (id === 'schwer' ? 'darf klatschen' : 'sauber'), id === 'schwer' || st.sauber === 1, 'Klatscher ' + st.klatscher);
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

console.log('--- Test-Automaten ---');
// einfach: schwimmt Bögen, tippt in jedem Sprung einmal Salto.
// gut: holt tiefer Schwung, tippt genau so oft, wie in den Sprung passt.
// wackelig: wie ein Kind – drückt irgendwann, irgendeinen Knopf, hält mal kurz, mal viel zu lange.
function automat(art, id, runde) {
  const st = O.neu(id, runde);
  let saat = runde * 7919 + 17;
  const z = function () { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };
  let phase = 'ab', seit = 0, ersterSprung = null, ersterSalto = null, vorher = 'wasser', zaehler = 0;
  let inLuft = 0, plan = null, getippt = 0, warte = 0;
  while (!st.ende) {
    seit += O.DT;
    let e = RUHE;
    if (st.ort === 'wasser') {
      if (vorher !== 'wasser') { phase = 'ab'; seit = 0; zaehler++; }
      if (art === 'gut' && zaehler % 6 === 5) e = zu(9, -0.4 - st.y);
      else if (phase === 'ab') {
        e = zu(7, (art === 'einfach' ? -10 : -13) - st.y);
        if (seit > (art === 'einfach' ? 1.3 : 1.7)) { phase = 'auf'; seit = 0; }
      } else {
        e = zu(3, 9 - st.y);
        if (seit > 5) { phase = 'ab'; seit = 0; }
      }
      plan = null;
    } else if (st.ort === 'luft') {
      if (ersterSprung === null && st.y > 1.2) ersterSprung = st.t;
      const flug = (st.vy + Math.sqrt(st.vy * st.vy + 2 * O.G * Math.max(0, st.y))) / O.G;
      if (!plan) {
        inLuft = 0; getippt = 0; warte = 0;
        if (art === 'einfach') plan = { art: 'salto', n: 1, ab: 0.15, halten: 0 };
        else if (art === 'gut') { const beides = flug > 1.2; plan = { art: beides ? 'beides' : 'salto', n: Math.max(0, Math.floor((flug - 0.2) / O.DREHZEIT[beides ? 'beides' : 'salto'])), ab: 0.08, halten: 0 }; }
        else plan = { art: ['salto', 'schraube', 'beides'][Math.floor(z() * 3)], n: 1, ab: z() * flug, halten: 0.1 + z() * 1.5 };      // irgendwann im Flug, auch viel zu spät
      }
      inLuft += O.DT;
      e = E({ tipp: [], halten: {} });
      if (plan.halten) {                               // wackelig: einmal drücken und eine Weile halten
        if (inLuft >= plan.ab && inLuft < plan.ab + plan.halten) { e.halten[plan.art] = true; if (!getippt) { e.tipp = [plan.art]; getippt = 1; } }
      } else if (inLuft >= plan.ab && !st.trick && getippt < plan.n) { e.tipp = [plan.art]; getippt++; }
    }
    vorher = st.ort;
    O.schritt(st, e);
    if (ersterSalto === null && (st.saltiGesamt > 0 || st.beidesGesamt > 0)) ersterSalto = st.t;
    st.ereignisse.length = 0;
  }
  return { st: st, ersterSprung: ersterSprung, ersterSalto: ersterSalto };
}
const mittelwerte = {};
for (const art of ['einfach', 'gut', 'wackelig']) {
  for (const id of Object.keys(O.STUFEN)) {
    const r = [];
    for (let i = 0; i < 20; i++) r.push(automat(art, id, i * 17 + 1));
    const m = function (fn) { return r.reduce(function (a, x) { return a + fn(x); }, 0) / r.length; };
    const w = mittelwerte[art + ' ' + id] = { punkte: m(function (x) { return x.st.punkte; }), klatscher: m(function (x) { return x.st.klatscher; }), sprunge: m(function (x) { return x.st.sprunge; }) };
    console.log(art + ' · ' + id + ' (20 Runden, Mittel): ' + Math.round(w.punkte) + ' Punkte | Sprünge ' + w.sprunge.toFixed(1) + ', Klatscher ' + w.klatscher.toFixed(1) + ' | Saltos ' + m(function (x) { return x.st.saltiGesamt; }).toFixed(1) + ', Schrauben ' + m(function (x) { return x.st.schraubenGesamt; }).toFixed(1) + ', Schraubensaltos ' + m(function (x) { return x.st.beidesGesamt; }).toFixed(1) + ' | höchster Sprung ' + m(function (x) { return x.st.hoechster; }).toFixed(1) + ' m');
    if (art === 'einfach' && id === 'leicht') pruefe('einfacher Spieler auf Leicht: in 15 s aus dem Wasser und ein Salto', r.every(function (x) { return x.ersterSprung !== null && x.ersterSprung < 15 && x.ersterSalto !== null && x.ersterSalto < 15; }));
  }
}
const wl = mittelwerte['wackelig leicht'], ws = mittelwerte['wackelig schwer'];
pruefe('ungenaues Timing: Leicht deutlich mehr Punkte als Schwer', wl.punkte > ws.punkte * 1.5, Math.round(wl.punkte) + ' gegen ' + Math.round(ws.punkte));
pruefe('ungenaues Timing: Leicht viel weniger Klatscher als Schwer', wl.klatscher * 3 < ws.klatscher, wl.klatscher.toFixed(1) + ' gegen ' + ws.klatscher.toFixed(1));

console.log(fehler ? 'GESAMT: FEHLER (' + fehler + ')' : 'GESAMT: OK');
process.exit(fehler ? 1 : 0);
