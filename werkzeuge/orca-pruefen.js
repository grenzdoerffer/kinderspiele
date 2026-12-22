// Prüft Regeln und Bewegung von "Orca-Sprung" (Steuerung nur mit vier Pfeilen) und lässt Test-Spieler jede Stufe spielen.
// Aufruf:  node werkzeuge/orca-pruefen.js     -> muss "GESAMT: OK" melden
'use strict';
const O = require('../spiele/orca/logik.js');
const PI = Math.PI, TAU = 2 * PI;
let fehler = 0;
function pruefe(name, ok, mehr) { if (!ok) fehler++; console.log((ok ? 'ok    ' : 'FEHLER') + ' ' + name + (mehr ? '  (' + mehr + ')' : '')); }

const RUHE = {};
const K = function () { const o = {}; Array.prototype.forEach.call(arguments, function (n) { o[n] = true; }); return o; };
const STUFEN = Object.keys(O.STUFEN);
const gleich = function (a, b, d) { return Math.abs(a - b) <= (d || 1e-9); };

function laufen(st, sekunden, fn) {
  for (let i = 0; i < Math.round(sekunden / O.DT) && !st.ende; i++) O.schritt(st, fn ? fn(st, i) : RUHE);
}
// Orca steil nach oben aus dem Wasser schicken (ohne Tasten)
function sprung(stufe, tempo, richtung) {
  const st = O.neu(stufe, 1);
  const k = richtung < 0 ? PI - 1.25 : 1.25;
  Object.assign(st, { x: -500, y: -0.3, kurs: k, winkel: k, tempo: tempo || 19 });
  for (let i = 0; i < 60 && st.ort !== 'luft'; i++) O.schritt(st, RUHE);
  return st;
}
function bisWasser(st, fn) { let i = 0; while (st.ort === 'luft' && i < 3000) { O.schritt(st, fn ? fn(st, i) : RUHE); i++; } return i < 3000; }
const namen = function (st) { return st.ereignisse.filter(function (e) { return e.art === 'punkte'; }).map(function (e) { return e.name; }); };
const punkte = function (st, name) { const p = st.ereignisse.filter(function (x) { return x.name === name; })[0]; return p ? p.punkte : 0; };
const note = function (st) { const e = st.ereignisse.filter(function (x) { return x.art === 'eintauchen'; })[0]; return e ? e.note : null; };
const flugzeit = function (st) { return (st.vy + Math.sqrt(st.vy * st.vy + 2 * O.G * Math.max(0, st.y))) / O.G; };
const vorTaste = function (st) { return st.vx >= 0 ? 'rechts' : 'links'; };       // Rechts = im Uhrzeigersinn = vorwärts, wenn er nach rechts fliegt
const rueckTaste = function (st) { return st.vx >= 0 ? 'links' : 'rechts'; };
const kopie = function (st) { return structuredClone(st); };
// n Schritte lang diese Tasten halten, danach nichts mehr
// (zwei Schritte vorher los, damit beim Absprung gedrückte Pfeile freigegeben sind)
const halten = function (n, tasten) { return function (s, i) { return i >= 2 && i < n + 2 ? tasten : RUHE; }; };

// Ein geübter Spieler probiert im Kopf aus, wie lange er halten muss: Vorlauf mit einer Kopie.
function vorlauf(st, fn) { const c = kopie(st); bisWasser(c, fn); return c; }
// Sucht die Haltezeit, die gelingt, und nimmt die Mitte des gelingenden Bereichs (nicht den Rand).
function besterHalt(st, tasten, von, bis, ok) {
  let erste = -1;
  for (let n = von; n <= bis; n++) {
    const gut = ok(vorlauf(st, halten(n, tasten)));
    if (gut && erste < 0) erste = n;
    if (!gut && erste >= 0) return Math.round((erste + n - 1) / 2);
  }
  return erste < 0 ? -1 : Math.round((erste + bis) / 2);
}

console.log('--- Unter Wasser: Links, Rechts, Hoch, Runter ---');
for (const id of STUFEN) {
  let st = O.neu(id, 1);
  laufen(st, 0.5, function () { return K('links'); });
  pruefe(id + ': Links dreht gegen den Uhrzeigersinn', st.kurs > 0.5, 'Kurs ' + st.kurs.toFixed(2));
  st = O.neu(id, 1);
  laufen(st, 0.5, function () { return K('rechts'); });
  pruefe(id + ': Rechts dreht im Uhrzeigersinn', st.kurs < -0.5, 'Kurs ' + st.kurs.toFixed(2));
  st = O.neu(id, 1);
  let vorher = st.kurs, ruck = 0;
  for (let i = 0; i < 240; i++) { O.schritt(st, K(i < 120 ? 'links' : 'rechts')); ruck = Math.max(ruck, Math.abs(O.wickeln(st.kurs - vorher))); vorher = st.kurs; }
  pruefe(id + ': Drehen setzt weich ein und ohne Ruck um', ruck < 0.04, 'größter Schritt ' + ruck.toFixed(3) + ' rad');
  st = O.neu(id, 1);
  laufen(st, 5, function () { return K('hoch'); });
  pruefe(id + ': Hoch baut Schwung auf', st.tempo > 21, st.tempo.toFixed(1) + ' m/s nach 5 s');
  laufen(st, 2, function () { return K('runter'); });
  pruefe(id + ': Runter bremst', st.tempo < 2, st.tempo.toFixed(1) + ' m/s nach 2 s');
  st = O.neu(id, 1); st.tempo = 20; st.y = -8;
  const k0 = st.kurs;
  laufen(st, 3);
  pruefe(id + ': ohne Taste gleitet er geradeaus und wird langsam langsamer', gleich(st.kurs, k0, 1e-6) && st.tempo < 17.5 && st.tempo > 13, st.tempo.toFixed(1) + ' m/s nach 3 s');
  // Immer Hoch und Rechts: Kreise, aber nie aus der Welt
  st = O.neu(id, 1);
  let minY = 0, maxY = 0;
  laufen(st, 30, function () { minY = Math.min(minY, st.y); maxY = Math.max(maxY, st.y); return K('hoch', 'rechts'); });
  pruefe(id + ': im Kreis schwimmen bleibt in der Welt', minY >= O.GRUND && Number.isFinite(st.x), 'tiefster ' + minY.toFixed(1) + ' m, höchster ' + maxY.toFixed(1) + ' m');
}

console.log('--- Kunststücke ---');
for (const id of STUFEN) {
  let st = sprung(id);
  pruefe(id + ': Absprung', st.ort === 'luft');

  // Flugbahn bleibt, egal was gedrückt wird
  const a = sprung(id), b = sprung(id);
  let bahn = true;
  for (let i = 0; i < 100; i++) { O.schritt(a, RUHE); O.schritt(b, K(i > 20 ? 'rechts' : 'hoch', 'hoch')); if (!gleich(a.x, b.x) || !gleich(a.y, b.y)) bahn = false; }
  pruefe(id + ': Pfeile drehen nur, die Flugbahn bleibt', bahn && Math.abs(O.wickeln(a.winkel - b.winkel)) > 0.5);

  // Perfekt ist erreichbar: ein geübter Spieler probiert die Haltezeit aus
  st = sprung(id);
  let n = besterHalt(st, K(vorTaste(st)), 0, 60, function (c) { return note(c) === 'perfekt'; });
  if (n < 0) n = besterHalt(st, K(rueckTaste(st)), 0, 60, function (c) { return note(c) === 'perfekt'; });
  if (O.STUFEN[id].auto) pruefe(id + ': Leicht: "Perfekt!" ist selten (kein Muss), Sauber ist leicht', true);
  else pruefe(id + ': mit der richtigen Haltezeit "Perfekt!"', n >= 0, 'Haltezeit ' + n + ' Schritte');

  // Salto vorwärts / rückwärts
  for (const [tf, soll] of [[vorTaste, 'Salto vorwärts'], [rueckTaste, 'Salto rückwärts']]) {
    st = sprung(id);
    const taste = tf(st);
    n = besterHalt(st, K(taste), 60, 200, function (c) { return c.saltiGesamt === 1 && c.klatscher === 0; });
    if (n >= 0) bisWasser(st, halten(n, K(taste)));
    pruefe(id + ': ' + taste + ' halten = ' + soll + ', sauber gelandet', n >= 0 && namen(st).includes(soll) && st.klatscher === 0, namen(st).join(', ') + ', Haltezeit ' + n);
  }
  // nach links fliegen: vorwärts bleibt vorwärts
  st = sprung(id, 19, -1);
  n = besterHalt(st, K(vorTaste(st)), 60, 200, function (c) { return c.saltiGesamt === 1 && c.klatscher === 0; });
  if (n >= 0) bisWasser(st, halten(n, K(vorTaste(st))));
  pruefe(id + ': beim Flug nach links ist Links vorwärts', st.vx < 0 && vorTaste(st) === 'links' && namen(st).includes('Salto vorwärts'), namen(st).join(', '));

  // Doppelsalto durch längeres Halten
  st = sprung(id, 22);
  n = besterHalt(st, K(vorTaste(st)), 150, 300, function (c) { return c.saltiGesamt === 2 && c.klatscher === 0; });
  if (n >= 0) bisWasser(st, halten(n, K(vorTaste(st))));
  pruefe(id + ': länger halten = Doppelsalto', n >= 0 && namen(st).includes('Doppelsalto vorwärts'), namen(st).join(', '));

  // Schraube: Tippen = ganze Drehung, Hoch und Runter drehen verschieden herum
  for (const [taste, vz] of [['hoch', 1], ['runter', -1]]) {
    st = sprung(id);
    let lo = 0, hi = 0;
    bisWasser(st, function (s, i) { lo = Math.min(lo, s.schraube); hi = Math.max(hi, s.schraube); return i < 12 ? K(taste) : RUHE; });
    pruefe(id + ': ' + taste + ' tippen = eine ganze Schraube' + (vz > 0 ? '' : ' in die andere Richtung'), st.schraubenGesamt === 1 && namen(st).includes('Schraube') && st.saltiGesamt === 0 && (vz > 0 ? hi > 5 && lo > -0.5 : lo < -5 && hi < 0.5), namen(st).join(', ') + ', Rolle ' + lo.toFixed(1) + ' bis ' + hi.toFixed(1));
  }
  st = sprung(id, 22);
  bisWasser(st, halten(150, K('hoch')));
  pruefe(id + ': Hoch halten = Schrauben gehen weiter', st.schraubenGesamt >= 2 && namen(st).some(function (x) { return /schraube$/.test(x) && x !== 'Schraube'; }), namen(st).join(', '));

  // Schraubensalto
  st = sprung(id);
  n = besterHalt(st, K(vorTaste(st), 'hoch'), 60, 200, function (c) { return c.beidesGesamt === 1 && c.klatscher === 0; });
  if (n >= 0) bisWasser(st, halten(n, K(vorTaste(st), 'hoch')));
  pruefe(id + ': Links/Rechts + Hoch = Schraubensalto, mehr als Salto und Schraube zusammen', n >= 0 && st.beidesGesamt === 1 && st.saltiGesamt === 0 && punkte(st, 'Schraubensalto') > 220, punkte(st, 'Schraubensalto') + ' Punkte');
  st = sprung(id);
  bisWasser(st, function (s, i) { return i < 130 ? K('runter', rueckTaste(s)) : RUHE; });
  pruefe(id + ': Runter + Links/Rechts zählt auch als Schraubensalto', st.beidesGesamt >= 1 && st.schraubenGesamt === 0, namen(st).join(', '));
  // nicht ganz gleichzeitig gedrückt: kein zusätzlicher Salto oder Schraube
  st = sprung(id);
  bisWasser(st, function (s, i) { return i < 2 ? K('hoch') : i < 100 ? K('hoch', vorTaste(s)) : RUHE; });
  pruefe(id + ': Hoch und Rechts um ein Haar versetzt = nur Schraubensalto', st.schraubenGesamt === 0 && st.saltiGesamt === 0 && st.beidesGesamt >= 1, 'Schrauben ' + st.schraubenGesamt + ', Saltos ' + st.saltiGesamt + ', Schraubensaltos ' + st.beidesGesamt);

  // Loslassen stoppt weich nach kurzem Ausschwingen
  st = sprung(id);
  laufen(st, 0.25, function () { return K(vorTaste(st)); });
  const w0 = st.winkel;
  laufen(st, 0.4);
  const aus = Math.abs(O.wickeln(st.winkel - w0));
  if (O.STUFEN[id].auto) {
    laufen(st, 1);
    pruefe(id + ': Leicht: kurzes Drücken dreht trotzdem eine ganze Drehung zu Ende', st.saltiGesamt === 1 && Math.abs(st.omega) < 0.3, 'Salti ' + st.saltiGesamt);
  } else {
    pruefe(id + ': Loslassen stoppt weich mitten im Salto', Math.abs(st.omega) < 0.3 && aus > 0.05 && aus < 1.3 && st.saltiGesamt === 0, 'Ausschwingen ' + (aus * 180 / PI).toFixed(0) + ' Grad');
    // mit Pause dazwischen zählt die volle Drehung trotzdem
    laufen(st, 0.5, function () { return K(vorTaste(st)); });
    laufen(st, 0.3);
    pruefe(id + ': Salto mit Unterbrechung zählt', st.saltiGesamt === 1, 'Salti ' + st.saltiGesamt);
  }

  // Was beim Absprung schon gedrückt ist, löst nichts aus
  st = O.neu(id, 1);
  Object.assign(st, { x: -500, y: -1.5, kurs: 1.25, winkel: 1.25, tempo: 19 });
  laufen(st, 0.6, function () { return K('hoch', 'rechts'); });
  const inLuft = st.ort === 'luft';
  laufen(st, 0.3, function () { return K('hoch', 'rechts'); });
  pruefe(id + ': beim Absprung gedrückte Pfeile lösen nichts aus', inLuft && st.saltiGesamt === 0 && st.schraubenGesamt === 0 && st.beidesGesamt === 0 && !st.trick && Math.abs(st.omega) < 0.01);
  laufen(st, 0.1);
  laufen(st, 0.3, function () { return K('rechts'); });
  pruefe(id + ': nach Loslassen und neuem Drücken dreht er', Math.abs(st.omega) > 1 || !!st.trick);

  // kleiner Hüpfer schadet nie
  st = O.neu(id, 1);
  Object.assign(st, { ort: 'luft', x: -500, y: 0.01, vx: 3, vy: 4.6, winkel: 2.8 });
  bisWasser(st, function () { return K('rechts'); });
  pruefe(id + ': kleiner Hüpfer schadet nicht', st.klatscher === 0 && st.sprunge === 0);

  // Schwanzlauf: flach und schnell an der Oberfläche, mit Hoch gedrückt
  st = O.neu(id, 1); st.y = -0.6;
  laufen(st, 10, function (s) { return K('hoch', s.y < -0.6 ? 'links' : s.kurs > 0.05 ? 'rechts' : 'x'); });
  pruefe(id + ': Schwanzlauf mit Hoch gedrückt', st.laeufe >= 1 && st.sprunge === 0, st.laeufe + ' mal');
  st = O.neu(id, 1); Object.assign(st, { y: -0.3, tempo: 17 });
  laufen(st, 3, function (s) { return K(s.y < -0.4 ? 'links' : 'rechts'); });
  pruefe(id + ': ohne Hoch kein Schwanzlauf', st.laeufe === 0);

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
for (const id of STUFEN) {
  const tol = O.STUFEN[id].tol;
  for (const [w, soll] of [[0, 'perfekt'], [O.PERFEKT - 0.05, 'perfekt'], [O.PERFEKT + 0.08, 'sauber'], [-(tol - 0.08), 'sauber'], [tol + 0.08, 'platsch'], [-(tol + 0.08), 'platsch'], [PI, 'platsch']]) {
    const st = sprung(id);
    Object.assign(st, { y: 0.01, vx: 6, vy: -12, winkel: Math.atan2(-12 - O.G * O.DT, 6) + w, gipfel: 6, serie: 2 });
    st.stufe = Object.assign({}, st.stufe, { folge: 0, rett: 0 });
    O.schritt(st, RUHE);
    pruefe(id + ': schief ' + w.toFixed(2) + ' -> ' + soll, note(st) === soll && (soll === 'platsch' ? st.serie === 0 && st.tempo < 8 && st.schuettel > 0 : st.serie === 3), note(st));
  }
}

console.log('--- Pfeile: Tasten und Finger (Mehrfach-Berührung) ---');
{
  const t = O.tasten();
  t.druecken('taste-ArrowLeft', 'links'); t.druecken('taste-ArrowUp', 'hoch');
  let k = t.lesen();
  pruefe('zwei Pfeile gleichzeitig', k.links && k.hoch && !k.rechts && !k.runter);
  t.druecken('finger1', 'rechts'); t.druecken('finger2', 'runter');
  k = t.lesen();
  pruefe('Finger und Tasten zugleich, vier Pfeile', k.links && k.hoch && k.rechts && k.runter);
  t.druecken('finger1', 'hoch');                       // Finger rutscht von Rechts auf Hoch
  k = t.lesen();
  pruefe('Wischen auf einen anderen Knopf wechselt die Taste', !k.rechts && k.hoch && k.runter);
  t.loslassen('taste-ArrowUp');
  pruefe('Hoch bleibt, solange ein Finger darauf liegt', t.lesen().hoch);
  t.druecken('finger1', null);                         // Finger rutscht vom Knopf
  k = t.lesen();
  pruefe('vom Knopf gerutscht: Taste los', !k.hoch && !k.rechts && k.links && k.runter);
  t.druecken('finger3', 'quatsch');
  pruefe('unbekannte Taste wird ignoriert', !t.lesen().hoch && t.gedrueckt());
  t.alleLos();
  k = t.lesen();
  pruefe('Fensterwechsel (alles los): nichts hängt', !k.links && !k.rechts && !k.hoch && !k.runter && !t.gedrueckt());
}

console.log('--- Wildes Drücken (nichts bleibt hängen, nie außerhalb der Welt) ---');
{
  let saat = 7;
  const z = function () { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };
  const N = ['links', 'rechts', 'hoch', 'runter'];
  let ok = true, minY = 0, maxY = 0, haengt = 0, langeLuft = 0, runden = 0;
  for (const id of STUFEN) {
    for (let r = 0; r < 60; r++) {
      const st = O.neu(id, r), t = O.tasten();
      let ax = 0, ay = 0, luft = 0, steht = 0;
      for (let i = 0; i < 130 / O.DT && !st.ende; i++) {
        if (z() < 0.03) { const n = N[Math.floor(z() * 4)]; if (t.lesen()[n]) t.loslassen('q' + n); else t.druecken('q' + n, n); }
        if (z() < 0.002) t.alleLos();
        O.schritt(st, t.lesen());
        st.ereignisse.length = 0;
        minY = Math.min(minY, st.y); maxY = Math.max(maxY, st.y);
        if (![st.x, st.y, st.vx, st.vy, st.winkel, st.rolle, st.biegung, st.tempo].every(Number.isFinite)) ok = false;
        if (st.ort === 'luft') { luft += O.DT; langeLuft = Math.max(langeLuft, luft); } else luft = 0;
        if (i % 480 === 0) {                 // alle 4 s: hat er sich bewegt?
          if (i && Math.hypot(st.x - ax, st.y - ay) < 0.5) steht++; else steht = 0;
          haengt = Math.max(haengt, steht); ax = st.x; ay = st.y;
        }
      }
      if (!st.ende) ok = false;
      runden++;
    }
  }
  pruefe(runden + ' wilde Runden: Werte gültig, jede Runde endet', ok);
  pruefe('bleibt in der Welt', minY >= O.GRUND && maxY < 20, 'tiefster ' + minY.toFixed(1) + ' m, höchster ' + maxY.toFixed(1) + ' m');
  pruefe('bleibt nirgends hängen (auch nicht am Boden oder an der Oberfläche)', haengt < 2 && langeLuft < 4, 'längster Flug ' + langeLuft.toFixed(1) + ' s');
}

console.log('--- Gleiches Tempo bei 60 und 120 Bildern ---');
for (const id of STUFEN) {
  const lauf = function (fps) {
    const st = O.neu(id, 3);
    let speicher = 0, schritte = 0;
    for (let b = 0; b < 40 * fps; b++) {
      speicher += 1 / fps;
      while (speicher >= O.DT - 1e-9) {
        speicher -= O.DT;
        const t = schritte++ * O.DT;
        const m = Math.floor(t / 0.7);              // wechselnde Tasten, unabhängig von der Bildrate
        O.schritt(st, { hoch: m % 3 !== 1, links: m % 4 === 0 || m % 7 === 3, rechts: m % 5 === 2, runter: m % 9 === 8 });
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
  const w = { n: 0, platsch: 0, perfekt: 0, hoch: 0, hochPlatsch: 0, salti: 0, kunst: 0 };
  while (w.n < anzahl) {
    const tempo = 12 + z() * 10, winkel = 0.6 + z() * 0.8, rechts = z() < 0.5;
    const st = O.neu(id, w.n);
    st.genommen = {};
    const k = rechts ? winkel : PI - winkel;
    Object.assign(st, { x: -500, y: -0.001, kurs: k, winkel: k, tempo: tempo });
    O.schritt(st, art === 'hoch' ? K('hoch') : RUHE);              // so liegen die Tasten beim Absprung
    if (st.ort !== 'luft') continue;
    const flug = flugzeit(st), gipfel = st.vy * st.vy / (2 * O.G);
    if (gipfel < 1.3) continue;
    const vor = vorTaste(st);
    let fn = null;
    if (art === 'nichts') fn = null;
    else if (art === 'hoch') fn = function () { return K('hoch'); };                          // Hoch bleibt gedrückt
    else if (art === 'zulang') {                                                              // Drehen und zu spät loslassen
      const bis = Math.floor((0.35 + z() * 0.65) * flug / O.DT);
      fn = function (s, i) { return i < 10 ? RUHE : i < bis ? K(vor) : RUHE; };
    } else if (art === 'gut') {
      // übt vorher im Kopf; die Hand ist auf etwa 30 Millisekunden genau
      const wunsch = gipfel > 4 && flug > 1.7 ? (z() < 0.5 ? 'salto' : 'beides') : null;
      const jitter = Math.round((z() - 0.5) * 8);
      if (wunsch) {
        const tt = wunsch === 'salto' ? K(vor) : K(vor, 'hoch');
        const ziel = function (c) { return c.klatscher === 0 && c.saltiGesamt + c.beidesGesamt >= 1; };
        const n = besterHalt(st, tt, 60, Math.min(260, Math.floor(flug / O.DT)), ziel);
        fn = n >= 0 ? halten(Math.max(1, n + jitter), tt) : null;
      }
      if (!fn) {
        const bis = Math.min(110, Math.floor(flug / O.DT) - 30);
        let taste = vor, m = besterHalt(st, K(vor), 0, bis, function (c) { return note(c) === 'perfekt'; });
        if (m < 0) { taste = rueckTaste(st); m = besterHalt(st, K(taste), 0, bis, function (c) { return note(c) === 'perfekt'; }); }
        if (m < 0) { taste = vor; m = besterHalt(st, K(vor), 0, bis, function (c) { return c.klatscher === 0; }); }
        fn = m > 0 ? halten(Math.max(1, m + jitter), K(taste)) : null;
      }
    }
    bisWasser(st, fn);
    w.n++;
    if (st.klatscher) w.platsch++;
    if (st.perfekt) w.perfekt++;
    if (st.saltiGesamt || st.beidesGesamt) w.salti++;
    if (st.saltiGesamt + st.beidesGesamt + st.schraubenGesamt) w.kunst++;
    if (gipfel >= 5) { w.hoch++; if (st.klatscher) w.hochPlatsch++; }
  }
  return w;
}
const pz = function (a, b) { return Math.round(100 * a / b) + ' %'; };
const anteile = {};
console.log('Bauchklatscher je 500 Sprünge          Leicht   Mittel   Schwer');
for (const [art, titel] of [['nichts', 'nichts drücken'], ['hoch', 'Hoch bleibt dauernd gedrückt'], ['zulang', 'Drehen und zu lange halten'], ['gut', 'guter Testspieler']]) {
  const r = STUFEN.map(function (id) { return anteile[art + ' ' + id] = viele(id, art, 500); });
  const zeile = function (t, fn) { console.log((t + '                                        ').slice(0, 39) + r.map(function (x) { return (fn(x) + '         ').slice(0, 9); }).join('')); };
  zeile(titel, function (x) { return pz(x.platsch, x.n); });
  if (art === 'nichts') { zeile('  davon nur hohe Sprünge (ab 5 m)', function (x) { return pz(x.hochPlatsch, x.hoch); }); zeile('  "Perfekt!" ohne eigenes Zutun', function (x) { return pz(x.perfekt, x.n); }); }
  if (art === 'hoch') zeile('  Sprünge mit Kunststück ohne Zutun', function (x) { return pz(x.kunst, x.n); });
  if (art === 'gut') { zeile('  davon "Perfekt!"', function (x) { return pz(x.perfekt, x.n); }); zeile('  Sprünge mit Salto', function (x) { return pz(x.salti, x.n); }); }
}
const q = function (k) { return anteile[k].platsch / anteile[k].n; };
pruefe('nichts drücken: Leicht unter 10 %', q('nichts leicht') < 0.1);
pruefe('nichts drücken gibt kein "Perfekt!" geschenkt', STUFEN.every(function (id) { return anteile['nichts ' + id].perfekt < 50; }));
pruefe('Hoch dauernd gedrückt löst keine Kunststücke aus und ändert nichts', STUFEN.every(function (id) { return anteile['hoch ' + id].kunst === 0 && Math.abs(anteile['hoch ' + id].platsch - anteile['nichts ' + id].platsch) <= 25; }));
pruefe('nichts drücken: Mittel etwa die Hälfte', q('nichts mittel') > 0.38 && q('nichts mittel') < 0.62);
pruefe('nichts drücken: Schwer die meisten hohen Sprünge', anteile['nichts schwer'].hochPlatsch / anteile['nichts schwer'].hoch > 0.7);
for (const id of STUFEN) {
  pruefe(id + ': zu langes Drehen kann platschen', q('zulang ' + id) > 0, Math.round(100 * q('zulang ' + id)) + ' %');
  pruefe(id + ': guter Spieler höchstens 10 %', q('gut ' + id) <= 0.1, Math.round(100 * q('gut ' + id)) + ' %');
}
pruefe('zu langes Drehen: auf Leicht selten, auf Mittel und Schwer häufiger', q('zulang leicht') < 0.25 && q('zulang leicht') < q('zulang mittel') && q('zulang mittel') <= q('zulang schwer') + 0.02, 'Leicht ' + Math.round(100 * q('zulang leicht')) + ' %, Mittel ' + Math.round(100 * q('zulang mittel')) + ' %, Schwer ' + Math.round(100 * q('zulang schwer')) + ' %');

console.log('--- Ganze Runde ---');
// Steuert mit Links/Rechts auf einen Kurswinkel zu, Hoch bleibt gedrückt.
const lenke = function (st, ziel, mehr) { const ab = O.wickeln(ziel - st.kurs); return Object.assign({}, ab > 0.12 ? { links: true } : ab < -0.12 ? { rechts: true } : {}, mehr); };
for (const art of ['einfach', 'gut']) {
  for (const id of STUFEN) {
    const ergebnisse = [];
    for (let runde = 0; runde < 5; runde++) {
      const st = O.neu(id, runde * 17);
      let phase = 'ab', seit = 0, vorher = 'wasser', erster = null, ersterSalto = null, plan = null, zaehler = 0, richtung = 1;
      while (!st.ende) {
        seit += O.DT;
        let e = RUHE;
        if (st.ort === 'wasser') {
          if (vorher !== 'wasser') { phase = 'ab'; seit = 0; plan = null; }
          if (phase === 'ab' && (seit > 1.4 || st.y < -11)) { phase = 'auf'; seit = 0; }
          else if (phase === 'auf' && seit > 5) { phase = 'ab'; seit = 0; }
          richtung = Math.cos(st.kurs) >= 0 ? 1 : -1;
          const ziel = phase === 'ab' ? (richtung > 0 ? -0.9 : -PI + 0.9) : (richtung > 0 ? 1.15 : PI - 1.15);
          e = lenke(st, ziel, { hoch: true });
        } else if (st.ort === 'luft') {
          if (vorher !== 'luft') {
            zaehler++;
            const basis = { k: st.klatscher, t: st.saltiGesamt + st.beidesGesamt + st.schraubenGesamt };
            const fl = flugzeit(st);
            const tasten = art === 'einfach' ? K(vorTaste(st)) : K.apply(null, zaehler % 3 === 0 ? [vorTaste(st), 'hoch'] : zaehler % 3 === 1 ? [vorTaste(st)] : ['hoch']);
            const bis = Math.min(Math.floor(fl / O.DT) - 12, 320);
            const n = art === 'einfach' ? Math.round(0.82 / O.DT) : besterHalt(st, tasten, 20, Math.max(20, bis), function (c) { return c.klatscher === basis.k && c.saltiGesamt + c.beidesGesamt + c.schraubenGesamt > basis.t; });
            plan = { n: n, tasten: tasten, i: 0 };
          }
          if (plan && plan.n > 0 && plan.i++ < plan.n + 2 && plan.i > 2) e = plan.tasten;
        }
        vorher = st.ort;
        O.schritt(st, e);
        if (erster === null && st.sprunge > 0) erster = st.t;
        if (ersterSalto === null && st.saltiGesamt > 0) ersterSalto = st.t;
        st.ereignisse.length = 0;
      }
      ergebnisse.push({ p: st.punkte, h: st.hoechster, s: st.sprunge, k: st.klatscher, salti: st.saltiGesamt, schr: st.schraubenGesamt, b: st.beidesGesamt, r: st.ringe, l: st.laeufe, erster: erster, ersterSalto: ersterSalto });
    }
    const f = function (fn) { return ergebnisse.map(fn).join(' / '); };
    console.log(art + ' · ' + id + ': Punkte ' + f(function (x) { return x.p; }) + ' | höchster Sprung ' + f(function (x) { return x.h.toFixed(1); }) + ' m');
    console.log('      Sprünge ' + f(function (x) { return x.s; }) + ', davon Bauchklatscher ' + f(function (x) { return x.k; }) + ' | Saltos ' + f(function (x) { return x.salti; }) + ' | Schrauben ' + f(function (x) { return x.schr; }) + ' | Schraubensaltos ' + f(function (x) { return x.b; }) + ' | Ringe ' + f(function (x) { return x.r; }) + ' | Läufe ' + f(function (x) { return x.l; }));
    console.log('      erster Sprung nach ' + (ergebnisse[0].erster === null ? '-' : ergebnisse[0].erster.toFixed(1)) + ' s, erster Salto nach ' + (ergebnisse[0].ersterSalto === null ? '-' : ergebnisse[0].ersterSalto.toFixed(1)) + ' s');
    if (art === 'einfach') {
      pruefe(id + ': einfacher Spieler: in den ersten 15 s aus dem Wasser und ein Salto', ergebnisse.every(function (x) { return x.erster !== null && x.erster < 15 && x.ersterSalto !== null && x.ersterSalto < 15; }));
    }
    pruefe(art + ' ' + id + ': Runde endet, es gibt Punkte und Sprünge', ergebnisse.every(function (x) { return x.p > 0 && x.s >= 3; }));
  }
}

console.log(fehler ? 'GESAMT: FEHLER (' + fehler + ')' : 'GESAMT: OK');
process.exit(fehler ? 1 : 0);
