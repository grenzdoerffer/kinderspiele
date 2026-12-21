// Prüft Regeln und Bewegung von "Orca-Sprung" und lässt Test-Automaten jede Stufe spielen.
// Aufruf:  node werkzeuge/orca-pruefen.js     -> muss "GESAMT: OK" melden
'use strict';
const O = require('../spiele/orca/logik.js');
const PI = Math.PI, TAU = 2 * PI;
let fehler = 0;
function pruefe(name, ok, mehr) { if (!ok) fehler++; console.log((ok ? 'ok    ' : 'FEHLER') + ' ' + name + (mehr ? '  (' + mehr + ')' : '')); }

const RUHE = { aktiv: false, x: 0, y: 0, dreh: 0, schraube: false };
const E = function (o) { return Object.assign({}, RUHE, o); };
function laufen(st, sekunden, fn) {
  for (let i = 0; i < Math.round(sekunden / O.DT) && !st.ende; i++) O.schritt(st, fn ? fn(st, i * O.DT) : RUHE);
}
// Orca steil nach oben aus dem Wasser schicken
function sprung(stufe, tempo) {
  const st = O.neu(stufe, 1);
  Object.assign(st, { x: -500, y: -0.3, kurs: 1.25, winkel: 1.25, tempo: tempo || 19 });
  st.genommen = new Proxy({}, { get: function () { return 1; } });      // keine Ringe in den Einzelprüfungen
  for (let i = 0; i < 60 && st.ort !== 'luft'; i++) O.schritt(st, E({ aktiv: true, x: st.x + 3.3, y: 10 }));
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

  for (const [dreh, erwartet] of [[1, 'Salto vorwärts'], [-1, 'Salto rückwärts']]) {
    st = sprung(id);
    bisWasser(st, function (s) { return E({ dreh: Math.abs(s.versatz) < TAU - 1.0 ? dreh : 0 }); });
    pruefe(id + ': ' + erwartet, st.saltiGesamt === 1 && namen(st).includes(erwartet) && st.sauber === 1, namen(st).join(', ') + ', schief ' + O.wickeln(st.versatz).toFixed(2));
  }
  st = sprung(id, 22);
  bisWasser(st, function (s) { return E({ dreh: Math.abs(s.versatz) < 2 * TAU - 1.0 ? 1 : 0 }); });
  pruefe(id + ': Doppelsalto', st.saltiGesamt === 2 && namen(st).includes('Doppelsalto vorwärts') && st.sauber === 1, namen(st).join(', '));

  st = sprung(id);
  let n = 0;
  bisWasser(st, function () { return E({ schraube: n++ === 10 }); });
  pruefe(id + ': Schraube', st.schraubenGesamt === 1 && namen(st).includes('Schraube') && st.saltiGesamt === 0, namen(st).join(', '));
  st = sprung(id, 22); n = 0;
  bisWasser(st, function () { n++; return E({ schraube: n === 10 || n === 30 }); });
  pruefe(id + ': Doppelschraube', st.schraubenGesamt === 2 && namen(st).includes('Doppelschraube'));

  // Schwanzlauf
  st = O.neu(id, 1);
  laufen(st, 8, function (s) { return E({ aktiv: true, x: s.x + 9, y: -0.4 }); });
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
  // Halb losgelassene Drehung: Leicht rettet, Schwer nicht
  const st = sprung(id);
  bisWasser(st, function (s) { return E({ dreh: Math.abs(s.versatz) < 2.4 ? 1 : 0 }); });
  pruefe(id + ': halber Salto losgelassen -> ' + (id === 'leicht' ? 'wird gerettet' : 'Klatscher'), id === 'leicht' ? st.sauber === 1 && st.saltiGesamt === 1 : st.klatscher === 1);
}

console.log('--- Fingergesten ---');
{
  const g = O.gesten();
  g.lesen('wasser'); g.druecken(100, 300, 0);
  for (let i = 1; i <= 10; i++) g.bewegen(100 + i * 30, 300 - i * 25, i * 0.016);
  let r = g.lesen('wasser');
  pruefe('im Wasser löst Wischen nichts aus', r.dreh === 0 && !r.schraube);
  r = g.lesen('luft');
  pruefe('Wechsel in die Luft mit liegendem Finger löst nichts aus', r.dreh === 0 && !r.schraube);
  g.bewegen(403, 49, 0.2);
  pruefe('kleines Zittern dreht nicht', g.lesen('luft').dreh === 0);
  g.bewegen(500, 55, 0.4);
  pruefe('nach rechts ziehen dreht', g.lesen('luft').dreh > 0.9);
  g.bewegen(380, 55, 0.6);
  pruefe('nach links ziehen dreht andersherum', g.lesen('luft').dreh < -0.5);
  g.loslassen();
  pruefe('loslassen beendet die Drehung', g.lesen('luft').dreh === 0);
  g.druecken(300, 400, 1);
  for (let i = 1; i <= 6; i++) g.bewegen(302, 400 - i * 18, 1 + i * 0.016);
  r = g.lesen('luft');
  pruefe('kurz nach oben wischen = Schraube', r.schraube && r.dreh === 0);
  pruefe('Schraube nur einmal je Wisch', !g.lesen('luft').schraube);
  g.druecken(300, 400, 2);
  for (let i = 1; i <= 20; i++) g.bewegen(300, 400 - i * 4, 2 + i * 0.05);
  pruefe('langsames Hochziehen ist keine Schraube', !g.lesen('luft').schraube);
}

console.log('--- Wildes Wischen (nichts bleibt hängen, nie außerhalb der Welt) ---');
{
  let saat = 7;
  const z = function () { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };
  let ok = true, minY = 0, maxY = 0, haengt = 0, langeLuft = 0, langsam = 0, runden = 0;
  for (const id of Object.keys(O.STUFEN)) {
    for (let r = 0; r < 60; r++) {
      const st = O.neu(id, r), g = O.gesten();
      let fx = 500, fy = 400, unten = false, t = 0, ax = 0, ay = 0, luft = 0, steht = 0, halte = null;
      for (let i = 0; i < 130 / O.DT && !st.ende; i++) {
        t += O.DT;
        if (z() < 0.025) { unten = !unten; if (unten) { fx = z() * 1180; fy = z() * 820; g.druecken(fx, fy, t); } else g.loslassen(); }
        if (unten && z() < 0.3) { fx += (z() - 0.5) * 260; fy += (z() - 0.5) * 260; g.bewegen(fx, fy, t); }
        if (z() < 0.01) halte = z() < 0.5 ? null : { dx: (z() - 0.5) * 30, dy: (z() - 0.5) * 30 };
        const gl = g.lesen(st.ort);
        const ziel = halte ? { x: st.x + halte.dx, y: st.y + halte.dy } : { x: st.x + (fx - 590) / 50, y: st.y - (fy - 410) / 50 };
        O.schritt(st, { aktiv: unten || !!halte, x: ziel.x, y: ziel.y, dreh: gl.dreh, schraube: gl.schraube });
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
{
  const lauf = function (fps) {
    const st = O.neu('mittel', 3);
    let speicher = 0, schritte = 0;
    for (let b = 0; b < 20 * fps; b++) {
      speicher += 1 / fps;
      while (speicher >= O.DT - 1e-9) {
        speicher -= O.DT;
        const t = schritte++ * O.DT;
        O.schritt(st, E({ aktiv: true, x: st.x + 6, y: (t % 5 < 2.5) ? -12 : 8, dreh: t % 5 > 3.4 ? 0.6 : 0 }));
      }
    }
    return [st.x, st.y, st.punkte, st.sprunge];
  };
  const a = lauf(60), b = lauf(120);
  pruefe('20 s bei 60 und 120 Bildern gleich', a.every(function (v, i) { return Math.abs(v - b[i]) < 0.001; }), '60: x ' + a[0].toFixed(2) + ', Punkte ' + a[2] + ' / 120: x ' + b[0].toFixed(2) + ', Punkte ' + b[2]);
}

console.log('--- Test-Automaten (je Stufe 5 Runden) ---');
// einfach: taucht schräg ab, zieht dann nach oben, ein Salto je Sprung, keine Ringe.
// gut: holt tiefer Schwung, dreht so viele Saltos wie passen, dazu Schraube und ab und zu Schwanzlauf.
function automat(art, id, runde) {
  const st = O.neu(id, runde);
  let phase = 'ab', seit = 0, richtung = 1, ersterSprung = null, ersterSalto = null, gedreht = false, schraubt = false, wieviele = 0, zaehler = 0, vorher = 'wasser';
  while (!st.ende) {
    seit += O.DT;
    let e = RUHE;
    if (st.ort === 'wasser') {
      if (vorher !== 'wasser') { phase = 'ab'; seit = 0; zaehler++; }
      if (art === 'gut' && zaehler % 6 === 5) e = E({ aktiv: true, x: st.x + richtung * 9, y: -0.4 });
      else if (phase === 'ab') {
        e = E({ aktiv: true, x: st.x + richtung * 7, y: art === 'gut' ? -13 : -10 });
        if (seit > (art === 'gut' ? 1.7 : 1.3)) { phase = 'auf'; seit = 0; }
      } else {
        e = E({ aktiv: true, x: st.x + richtung * 3, y: 9 });
        if (seit > 5) { phase = 'ab'; seit = 0; }
      }
      gedreht = false; schraubt = false;
    } else if (st.ort === 'luft') {
      if (ersterSprung === null && st.y > 1.2) ersterSprung = st.t;
      const flug = (st.vy + Math.sqrt(st.vy * st.vy + 2 * O.G * Math.max(0, st.y))) / O.G;
      // wie viele Saltos passen in diesen Sprung? Kurz vor dem Ziel loslassen.
      if (vorher !== 'luft') wieviele = art === 'einfach' ? 1 : Math.max(0, Math.floor((flug - 0.25) / 0.95));
      if (Math.abs(st.versatz) < wieviele * TAU - 1.0 && !gedreht) e = E({ dreh: 1 }); else { gedreht = true; e = E({}); }
      if (art === 'gut' && !schraubt && st.y > 1) { schraubt = true; e.schraube = true; }
    }
    vorher = st.ort;
    O.schritt(st, e);
    if (ersterSalto === null && st.saltiGesamt > 0) ersterSalto = st.t;
    st.ereignisse.length = 0;
  }
  return { st: st, ersterSprung: ersterSprung, ersterSalto: ersterSalto };
}
for (const art of ['einfach', 'gut']) {
  for (const id of Object.keys(O.STUFEN)) {
    const r = [0, 1, 2, 3, 4].map(function (i) { return automat(art, id, i * 17); });
    const f = function (fn) { return r.map(fn).join(' / '); };
    console.log(art + ' · ' + id + ': Punkte ' + f(function (x) { return x.st.punkte; }) + ' | höchster Sprung ' + f(function (x) { return x.st.hoechster.toFixed(1); }) + ' m');
    console.log('      Sprünge ' + f(function (x) { return x.st.sprunge; }) + ', davon Klatscher ' + f(function (x) { return x.st.klatscher; }) + ' | Saltos ' + f(function (x) { return x.st.saltiGesamt; }) + ' | Schrauben ' + f(function (x) { return x.st.schraubenGesamt; }) + ' | Ringe ' + f(function (x) { return x.st.ringe; }) + ' | Läufe ' + f(function (x) { return x.st.laeufe; }));
    console.log('      erster Sprung nach ' + r[0].ersterSprung.toFixed(1) + ' s, erster Salto nach ' + (r[0].ersterSalto === null ? '-' : r[0].ersterSalto.toFixed(1) + ' s'));
    if (art === 'einfach' && id === 'leicht') pruefe('einfacher Spieler auf Leicht: in 15 s aus dem Wasser und ein Salto', r.every(function (x) { return x.ersterSprung !== null && x.ersterSprung < 15 && x.ersterSalto !== null && x.ersterSalto < 15; }));
  }
}

console.log(fehler ? 'GESAMT: FEHLER (' + fehler + ')' : 'GESAMT: OK');
process.exit(fehler ? 1 : 0);
