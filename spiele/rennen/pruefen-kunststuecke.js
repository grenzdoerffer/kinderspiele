// Pruefwerkzeug (wird im Spiel NICHT geladen): Kunststuecke im Sprung (kunststuecke.js, steuerung.js, rampen.js).
// Aufruf (im Projektordner):   node spiele/rennen/pruefen-kunststuecke.js   -> muss "GESAMT: OK" melden
//   1. Rechenteil (Ablauf, Vormerken, Sterne, Landung)
//   2. Eingabe: beim Absprung Gehaltenes loest nichts aus, neues Druecken schon; Sperre nach der Landung
//   3. Im Spiel: Sterne und Turbo, Wackler mit genau einmal minus 20 Prozent, gleich bei 30, 60 und 120 Bildern,
//      ohne Druecken derselbe Sprung wie vor den Kunststuecken (Vergleich mit dem Stand in git)
// Echte Touch-Ereignisse im Browser prueft pruefen-kunststuecke-touch.js.
const vm = require('vm'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const VORHER = 'f37ed4d';      // Rennen 6.7, ohne Kunststuecke
let fehler = 0;
const sag = (name, ok, mehr) => { if (!ok) fehler++; console.log((ok ? 'ok     ' : 'FEHLER ') + name + (mehr ? '  (' + mehr + ')' : '')); };

// --- eine Spielwelt mit nachgebautem Bildschirm ----------------------------------------------------
function welt(alt) {
  const horcher = {}, klassen = new Set();
  const merken = ziel => (art, f) => (horcher[ziel + art] = horcher[ziel + art] || []).push(f);
  // iPad quer 1180 x 820: links die Lenkfelder, rechts Bremse und Gas
  const kasten = (l, o, r, u) => ({ left: l, top: o, right: r, bottom: u });
  const RECHTECKE = { lenkpad: kasten(18, 620, 376, 798), pedalpad: kasten(834, 590, 1162, 798), 'knopf-links': kasten(18, 620, 190, 798),
    'knopf-rechts': kasten(204, 620, 376, 798), 'knopf-bremse': kasten(834, 683, 927, 798), 'knopf-gas': kasten(941, 590, 1162, 798) };
  const elemente = {};
  const element = id => elemente[id] = elemente[id] || { id, nodeType: 1, hasAttribute: () => false, className: '', getBoundingClientRect: () => RECHTECKE[id] || kasten(0, 0, 0, 0),
    classList: { toggle: (k, an) => an ? klassen.add(k) : klassen.delete(k), remove: k => klassen.delete(k), contains: k => klassen.has(k) } };
  const umfeld = { console, Math, innerWidth: 1180, innerHeight: 820, getComputedStyle: () => ({}),
    addEventListener: merken('w:'), document: { getElementById: element, addEventListener: merken('d:') } };
  umfeld.window = umfeld;
  vm.createContext(umfeld);
  const lies = d => alt ? execFileSync('git', ['show', VORHER + ':spiele/rennen/' + d], { encoding: 'utf8', maxBuffer: 1e7, cwd: __dirname })
    : fs.readFileSync(path.join(__dirname, d), 'utf8');
  const seite = lies(['index', 'html'].join('.'));
  ['werkzeug', 'schwierigkeit', 'strecke-daten', ...seite.match(/landschaft-[\w-]+(?=\.js)/g), 'strecke', 'strecke-zufall', 'landschaften', 'fahren', 'inhalte',
    ...(alt ? [] : ['kunststuecke']), 'rampen', 'verkehr', 'autos', 'gegner', 'niveau', 'rennlauf', 'steuerung']
    .forEach(d => vm.runInContext(lies(d + '.js'), umfeld, { filename: d }));
  const R = umfeld.Rennen;
  R.Eingabe.start();
  R.Eingabe.setzeModus('tasten');

  const ereignis = (ziel, art, daten) => (horcher[ziel + art] || []).forEach(f => f(Object.assign({ type: art, preventDefault() {}, target: element('buehne') }, daten)));
  const finger = new Map();
  const touch = (art, id, x, y) => {
    const t = { identifier: id, clientX: x, clientY: y, target: element('buehne') };
    if (art === 'touchend') finger.delete(id); else finger.set(id, t);
    ereignis('d:', art, { touches: [...finger.values()], changedTouches: [t] });
  };
  const mitte = id => { const r = RECHTECKE[id]; return [(r.left + r.right) / 2, (r.top + r.bottom) / 2]; };
  return { R, klassen, E: R.Eingabe,
    ab: (id, feld) => touch('touchstart', id, ...(Array.isArray(feld) ? feld : mitte('knopf-' + feld))),
    los: id => touch('touchend', id, 0, 0),
    taste: (art, code, repeat) => ereignis('w:', art, { keyCode: code, repeat: !!repeat }) };
}

// Ein Rennen ohne Gegner und Verkehr, der Spieler kurz vor der ersten Rampe
function rennen(w, tempoAnteil, neben) {
  const R = w.R, T = R.Technik, nr = 1234, land = R.LandschaftWahl.fuer(nr);
  const daten = R.Strecke.zusammen(R.Zufallsstrecke.erzeuge(nr, land, R.Daten.sommer), land);
  const s = R.Strecke.bauen(daten, T), regeln = R.Niveau.regeln(5);
  R.Inhalte.setzen(s, daten, regeln);
  const lauf = R.Rennlauf.neu(s, regeln, 7), z = lauf.spieler, r = s.rampen[0];
  lauf.gegner.length = 0; lauf.verkehr.length = 0; lauf.autos = [z];
  lauf.phase = 'rennen'; lauf.letzteRunde = 1;
  z.weg = r.seg * s.segLaenge - s.ziellinie * s.segLaenge - 1500; z.x = r.x + (neben || 0); z.tempo = T.hoechstTempo * (tempoAnteil || 1);
  z.runde = 1;
  return { lauf, z };
}

// Bis zum Absprung (mit dem, was gerade gedrueckt ist), dann der Flug: plan(t, z) wird vor jedem Bild aufgerufen
function fliege(w, p, bild, plan) {
  const E = w.E, meldungen = [];
  let t = 0, i;
  for (i = 0; i < 600 && !p.z.flug; i++) w.R.Rennlauf.aktualisiere(p.lauf, E, bild);
  if (!p.z.flug) throw new Error('kein Absprung');
  const vor = { tempo: p.z.tempo, sterne: p.z.sterneGesamt };
  for (i = 0; i < 600 && p.z.flug; i++, t += bild) {
    if (plan) plan(Math.round(t * 1000) / 1000, p.z);
    w.R.Rennlauf.aktualisiere(p.lauf, E, bild);
  }
  for (const e of p.lauf.ereignisse) meldungen.push(e);
  return { vor, meldungen, dauer: t };
}
const zeitpunkt = (t, soll, bild) => t >= soll - bild / 2 && t < soll + bild / 2;

// --- 1. Rechenteil ------------------------------------------------------------------------------
{
  const K = welt().R.Kunststuecke;
  let k = K.neu();
  K.druck(k, 'salto-vor'); K.druck(k, 'schraube-links'); K.druck(k, 'schraube-rechts');
  K.schritt(k, K.DAUER * 2);
  sag('genau eines wird vorgemerkt, der letzte Druck gilt', k.fertig.join() === 'salto-vor,schraube-rechts', k.fertig.join());
  sag('Sterne: 1, neues 2, gleiches 1', K.sterne(['salto-vor', 'schraube-links', 'salto-vor']) === 4);
  k = K.neu(); K.druck(k, 'salto-vor'); K.schritt(k, K.DAUER * 0.9);
  let e = K.landen(k);
  sag('ab 85 Prozent zaehlt die Drehung noch', !e.wackelig && e.sterne === 1);
  k = K.neu(); K.druck(k, 'salto-vor'); K.schritt(k, K.DAUER); K.druck(k, 'schraube-links'); K.schritt(k, K.DAUER * 0.5);
  e = K.landen(k);
  sag('Wackler: Fertiges zaehlt trotzdem', e.wackelig && e.sterne === 1 && e.fertig.length === 1);
}

// --- 2. Eingabe ---------------------------------------------------------------------------------
{
  let w = welt(), p = rennen(w, 1, 0.15), e;      // etwas rechts, denn das gehaltene linke Feld lenkt
  w.ab(1, 'gas'); w.ab(2, 'links'); w.taste('keydown', 38);
  e = fliege(w, p, 1 / 60, t => { if (zeitpunkt(t, 0.2, 1 / 60)) w.taste('keydown', 38, true); });
  sag('beim Absprung Gehaltenes (Finger, Taste, Tastenwiederholung) loest nichts aus', !e.meldungen.includes('kunst') && p.z.sterneGesamt === e.vor.sterne && !p.z.wackler);

  w = welt(); p = rennen(w); w.ab(1, 'gas');
  let art = null;
  e = fliege(w, p, 1 / 60, t => {
    if (zeitpunkt(t, 0.1, 1 / 60)) w.ab(2, 'links');           // zweiter Finger, Gas bleibt
    if (zeitpunkt(t, 0.2, 1 / 60)) art = p.z.kunst.laeuft && p.z.kunst.laeuft.art;
  });
  sag('Gas halten und mit zweitem Finger druecken loest aus', art === 'schraube-links' && e.meldungen.includes('kunst'), art);

  w = welt(); p = rennen(w); w.ab(1, 'gas');
  art = null;
  e = fliege(w, p, 1 / 60, t => {
    if (zeitpunkt(t, 0.05, 1 / 60)) w.los(1);
    if (zeitpunkt(t, 0.15, 1 / 60)) w.ab(3, 'gas');
    if (zeitpunkt(t, 0.25, 1 / 60)) art = p.z.kunst.laeuft && p.z.kunst.laeuft.art;
  });
  sag('Gas loslassen und neu druecken gibt Salto vorwaerts', art === 'salto-vor', art);
  sag('... und nach der Landung gibt das gehaltene Feld Gas', w.E.gas === true);

  const PAARE = [['links', 'schraube-links', 'links'], ['rechts', 'schraube-rechts', 'rechts'], ['bremse', 'salto-rueck', 'bremse'], ['gas', 'salto-vor', 'gas']];
  for (const [feld, soll, wirkung] of PAARE) {
    w = welt(); p = rennen(w);
    let ist = null;
    fliege(w, p, 1 / 60, t => { if (zeitpunkt(t, 0.3, 1 / 60)) w.ab(5, feld); if (zeitpunkt(t, 0.4, 1 / 60)) ist = p.z.kunst.laeuft && p.z.kunst.laeuft.art; });
    const nach = w.E[wirkung];
    w.los(5); w.ab(6, feld);
    sag('Feld ' + feld + ' = ' + soll + (feld === 'gas' ? '' : ', nach der Landung wirkt der Druck nicht nach, neu gedrueckt schon'),
      ist === soll && nach === (feld === 'gas') && w.E[wirkung] === true, ist + ' / ' + nach);
  }
  for (const [code, soll] of [[37, 'schraube-links'], [39, 'schraube-rechts'], [38, 'salto-vor'], [40, 'salto-rueck']]) {
    w = welt(); p = rennen(w);
    let ist = null;
    fliege(w, p, 1 / 60, t => { if (zeitpunkt(t, 0.2, 1 / 60)) w.taste('keydown', code); if (zeitpunkt(t, 0.3, 1 / 60)) ist = p.z.kunst.laeuft && p.z.kunst.laeuft.art; });
    const nach = w.E.links || w.E.rechts || w.E.bremse;
    w.taste('keyup', code);
    sag('Pfeiltaste ' + code + ' = ' + soll, ist === soll && !nach, ist);
  }

  // Neigung: links tippen = Schraube (Richtung nach der Lenkung, Mitte = rechts), rechts tippen = Salto vorwaerts
  for (const modus of ['lenkrad', 'kippen']) {
    for (const [lenk, punkt, soll] of [[0, [200, 300], 'schraube-rechts'], [-0.5, [200, 700], 'schraube-links'], [0.5, [200, 700], 'schraube-rechts'], [0, [900, 300], 'salto-vor'], [-1, [900, 700], 'salto-vor']]) {
      w = welt(); p = rennen(w); w.E.setzeModus(modus);
      let ist = null;
      fliege(w, p, 1 / 60, t => {
        if (zeitpunkt(t, 0.2, 1 / 60)) { w.E.lenkAnalog = lenk; w.ab(8, punkt); }
        if (zeitpunkt(t, 0.3, 1 / 60)) ist = p.z.kunst.laeuft && p.z.kunst.laeuft.art;
      });
      sag(modus + ': Tippen bei x=' + punkt[0] + ', Lenkung ' + lenk + ' = ' + soll, ist === soll && !w.E.bremse, ist);
    }
    w = welt(); p = rennen(w); w.E.setzeModus(modus);
    const e2 = fliege(w, p, 1 / 60, () => { w.E.lenkAnalog = 1; });
    sag(modus + ': Neigen allein loest nichts aus', !e2.meldungen.includes('kunst'));
  }
}

// --- 3. Im Spiel --------------------------------------------------------------------------------
{
  // Sterne und Turbo: zwei Kunststuecke geben 3 Sterne, bei 8 gesammelten also Turbo
  let w = welt(), p = rennen(w);
  p.z.sterne = p.lauf.regeln.turbo.sterne - 2;
  p.z.sterneGeholt.fill(1);                                  // keine Luftsterne, nur die Kunststuecke zaehlen
  let e = fliege(w, p, 1 / 60, t => { if (zeitpunkt(t, 0.05, 1 / 60)) w.ab(1, 'gas'); if (zeitpunkt(t, 0.15, 1 / 60)) w.ab(2, 'links'); });
  sag('Salto + Schraube = 3 Sterne und Turbo', p.z.sterneGesamt - e.vor.sterne === 3 && p.z.turbo > 0 && p.z.sterne === 1 && e.meldungen.includes('turbo'),
    (p.z.sterneGesamt - e.vor.sterne) + ' Sterne, Zaehler ' + p.z.sterne);
  sag('Meldung', p.lauf.kunstMeldung.fertig.join() === 'salto-vor,schraube-links' && !p.lauf.kunstMeldung.wackelig);

  // Wackler: kurz vor der Landung gedrueckt
  w = welt(); p = rennen(w);
  e = fliege(w, p, 1 / 60, t => { if (zeitpunkt(t, 0.8, 1 / 60)) w.ab(1, 'gas'); });
  const direkt = p.z.tempo;
  sag('Wackler: Tempo genau einmal minus 20 Prozent', Math.abs(direkt - e.vor.tempo * 0.8) < 1e-6 && p.z.wackler > 0.5 && p.lauf.kunstMeldung.wackelig,
    Math.round(e.vor.tempo) + ' -> ' + Math.round(direkt));
  sag('Wackler: kein Schleudern, kein Unfall', p.z.schleudern === 0 && p.z.rutschen === 0);
  w.los(1);                                                  // ohne Gas rollt das Auto nur aus
  const ausrollen = w.R.Technik.ausrollen;
  for (let i = 0; i < 42; i++) w.R.Rennlauf.aktualisiere(p.lauf, w.E, 1 / 60);
  sag('Wackler: danach kein weiterer Abzug, nach 0,6 s vorbei', Math.abs(p.z.tempo - (direkt + ausrollen * 0.7)) < Math.abs(ausrollen) * 0.05 && p.z.wackler === 0);
  w.ab(2, 'links'); const x0 = p.z.x; for (let i = 0; i < 20; i++) w.R.Rennlauf.aktualisiere(p.lauf, w.E, 1 / 60);
  sag('Lenken geht nach dem Wackler', p.z.x < x0 - 0.02);

  // gleich bei 30, 60 und 120 Bildern
  const ergebnisse = [1 / 30, 1 / 60, 1 / 120].map(b => {
    const liste = [];
    for (const zeiten of [[0.1, 0.2], [0.1, 0.6], [0.5, null], [0.7, null]]) {
      const v = welt(), q = rennen(v);
      const r = fliege(v, q, b, t => {
        if (zeitpunkt(t, zeiten[0], b)) v.ab(1, 'gas');
        if (zeiten[1] && zeitpunkt(t, zeiten[1], b)) v.ab(2, 'links');
      });
      liste.push({ s: q.z.sterneGesamt - r.vor.sterne, w: !!q.lauf.kunstMeldung.wackelig, f: q.lauf.kunstMeldung.fertig.join(), t: Math.round(q.z.tempo) });
    }
    return liste;
  });
  // Tempo auf 1 Prozent genau: der Absprung selbst faellt je nach Bildrate um ein Bild frueher oder spaeter (war schon so)
  const gleichWie = (a, b) => a.every((x, i) => x.s === b[i].s && x.w === b[i].w && x.f === b[i].f && Math.abs(x.t - b[i].t) <= x.t * 0.01);
  sag('gleiches Ergebnis bei 30, 60 und 120 Bildern', gleichWie(ergebnisse[0], ergebnisse[1]) && gleichWie(ergebnisse[1], ergebnisse[2]),
    ergebnisse[1].map(x => (x.f || '-') + (x.w ? ' Wackler' : '') + ' ' + x.s + ' Sterne').join('; '));

  // ohne Druecken derselbe Sprung wie vorher
  function bahn(alt, bild, tempo) {
    const v = welt(alt), q = rennen(v, tempo), spur = [];
    v.ab(1, 'gas'); v.ab(2, 'rechts');
    for (let i = 0; i < 4 / bild; i++) {
      v.R.Rennlauf.aktualisiere(q.lauf, v.E, bild);
      spur.push([q.z.weg, q.z.x, q.z.hoehe, q.z.tempo, q.z.sterneGesamt, q.z.flug ? 1 : 0]);
    }
    return JSON.stringify(spur);
  }
  let gleich = true;
  for (const b of [1 / 30, 1 / 60, 1 / 120]) for (const t of [0.45, 1, 1.28]) if (bahn(true, b, t) !== bahn(false, b, t)) gleich = false;
  sag('ohne neues Druecken derselbe Sprung wie vorher (3 Tempi, 30/60/120 Bilder, Gas und Lenken gehalten)', gleich);
}

console.log('GESAMT: ' + (fehler === 0 ? 'OK' : 'FEHLER (' + fehler + ')'));
process.exit(fehler === 0 ? 0 : 1);
