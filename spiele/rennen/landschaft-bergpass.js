// Landschaft "Bergpass": schmale Bergstrasse mit zwei Spuren, Waenden direkt am Fahrbahnrand und Kehren.
// Bilder: bilder/bergpass/ (mit der lokalen KI erzeugt, siehe LIZENZEN.md).
// Die Welt ist "eng": eigene Breite und Spurenzahl (fahren.js, Technik.weltSetzen), eigene Streckenfuehrung und
// eigene Sterne (unten), keine Hindernisse, keine Rampen, noch kein Verkehr. Waende: Zeichnen in wand.js,
// Beruehrung in fahren.js.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;
Rennen.Landschaften = Rennen.Landschaften || {};

Rennen.Landschaften.bergpass = {

  name: 'Bergpass',
  schild: 'warnung',

  // --- Eigenschaften der Welt (andere Welten haben diese Felder nicht: 2000 breit, 3 Spuren) ---
  eng: true,
  strassenBreite: 1250,             // halbe Fahrbahnbreite
  spuren: 2,
  spurMitten: [-0.5, 0.5],          // Mitte jeder Spur (1 = Fahrbahnrand)
  wiese: { farben: ['#5c8540', '#7ca653', '#4e7438', '#8d8a5c'] },

  wand: {
    abstand: 1.07,                  // Lage der Wandflaeche (1 = Fahrbahnrand)
    fels: 3000,                     // Hoehe links (Welteinheiten)
    mauer: 2100,                    // Hoehe rechts
    niedrig: 420,                   // Mauer auf der Innenseite scharfer Kurven
    bilder: { fels: 'bilder/bergpass/felswand.webp', mauer: 'bilder/bergpass/steinmauer.webp' },
    // Beruehrung (fahren.js): Stoss beim Aufprall (Tempoverlust je Querfahrt), Schleifen (Verlust je Sekunde,
    // auch in kurzen Luecken beim Abprallen), danach kurz schwaecheres Beschleunigen (nachZeit, nachFaktor)
    stossGrund: 0.015, stossJe: 0.2, stossAb: 0.3, stossMax: 0.45,
    schleifen: 0.9, schleifenDruck: 0.22, schleifenAnlauf: 0.4, schleifenLuecke: 0.25, nachZeit: 2.5, nachFaktor: 0.15, nachAb: 0.35, mindestTempo: 0.24,
    abprall: 0.3, abprallJe: 0.25, abprallMax: 0.9
  },

  panorama: 'bilder/bergpass/panorama.webp',
  vorschaubild: 'bilder/bergpass/vorschau.webp',
  symbol: '<rect x="1" y="1" width="58" height="48" rx="8" fill="#a9c4de"/><path d="M2 36L20 12l9 12 8-10 21 22z" fill="#6c7f95"/><path d="M20 12l-6 8 5-2 3 4 4-2z" fill="#fff"/><path d="M1 49V20l18 29zM59 49V20L41 49z" fill="#8a7a60"/><path d="M22 49l6-18h4l6 18z" fill="#56555a"/>',

  hindernisse: { arten: {}, ereignisse: [], regeln: { maxKurve: 2.2, kurveUmkreis: 10, sichtVorher: 60, freiNachStart: 40, freiVorStart: 24 } },

  sterne: {
    art: { art: 'stern', breite: 0.16, hoehe: 0.16, treffer: 0.22, farbe: '#ffc928', hell: '#fff0a0', dunkel: '#d97a10' },
    muster: []
  },

  farben: {
    himmelOben: '#6f9fce', himmelUnten: '#c3d6e6',
    nebel: '#b4c6d6',
    wolke: '#ffffff', wolkenAlpha: 0.5,
    gras: { hell: '#6f9a4a', dunkel: '#679244' },
    strasse: { hell: '#5b5a5e', dunkel: '#565559' },
    randstein: { hell: '#e8e4da', dunkel: '#dcd8ce' },
    linie: '#f6f4ee',
    ziel: { hell: '#ffffff', dunkel: '#1d1d1d' }
  },

  horizont: [{ farbe: '#8da3bc', hoehe: 0.12, tempo: 0.0006, form: 'berge', wellen: [[2, 0.55, 0.15], [5, 0.35, 0.6]] }],
  wolkenTempo: 0.0003,

  objekte: {},
  rand: [],

  // Rallyewagen mit weissen Streifen; die Maske faerbt den Lack in der Garagenfarbe
  fahrzeuge: {
    kachel: true,
    breite: 100,
    bremse: [[-0.32, 0.6, 7], [0.32, 0.6, 7]],
    flammen: { x: 24, y: -14 },
    grau: 'bilder/bergpass/rallye-grau.webp',
    maske: 'bilder/bergpass/rallye-maske.webp',
    farbig: ['bilder/bergpass/rallye-rot.webp', 'bilder/bergpass/rallye-blau.webp', 'bilder/bergpass/rallye-gelb.webp'],
    verkehr: []
  }
};

// ---------------------------------------------------------------------------
// Streckenfuehrung: Kehren, dazwischen Geraden und normale Kurven. Aus der Nummer folgt immer dieselbe Strecke.
// Jede Runde steigt in der ersten Haelfte an und faellt in der zweiten.
// ---------------------------------------------------------------------------
Rennen.Landschaften.bergpass.fuehrungFuer = function (nummer, basis) {
  var Z = Rennen.Zufallsstrecke, W = Rennen.Werkzeug;
  var zufall = W.zufallsfolge(Z.samen(nummer, 300));
  function ganz(a, b) { return a + Math.floor(zufall() * (b - a + 1)); }
  var kehren = ganz(4, 6), seite = zufall() < 0.5 ? -1 : 1, k, i;
  var abschnitte = [[38, 60, 38, 0, 0, 'Start gerade']];
  var proLuecke = Math.round((3900 - 300 - kehren * 165) / (kehren + 1));
  var langeGerade = ganz(1, kehren);          // vor dieser Kehre (oder nach der letzten) eine lange Gerade zum Ueberholen
  function zwischen(l) {
    var laenge = 0, n = 0, gerade = zufall() < 0.5, a, staerke, s;
    if (l === langeGerade) { abschnitte.push([30, ganz(150, 190), 30, 0, 0, 'lange Gerade']); laenge += 230; gerade = false; }
    while (laenge < proLuecke - 60) {
      if (gerade) a = [30, ganz(60, 130), 30, 0, 0, 'Gerade'];
      else {
        staerke = ganz(20, 35) / 10; s = zufall() < 0.5 ? -1 : 1;
        a = [45, ganz(45, 80), 45, s * staerke, 0, 'Kurve ' + (s > 0 ? 'rechts' : 'links')];
      }
      abschnitte.push(a); laenge += a[0] + a[1] + a[2]; gerade = !gerade; n++;
    }
    if (!n && l !== langeGerade) abschnitte.push([30, 70, 30, 0, 0, 'Gerade']);
  }
  for (k = 0; k < kehren; k++) {
    zwischen(k);
    if (k > 0 && zufall() < 0.75) seite = -seite;       // meistens abwechselnd links und rechts
    abschnitte.push([34, ganz(85, 112), 34, seite * ganz(60, 70) / 10, 0, 'Kehre ' + (seite > 0 ? 'rechts' : 'links')]);
  }
  zwischen(kehren);
  abschnitte.push([45, 75, 45, 0, 0, 'Ausrollen zur Zielgeraden']);

  // Hoehen: bis zur Mitte der Runde hinauf, danach hinunter (Start und Zielgerade bleiben flach)
  var N = abschnitte.length, mitte = [], summe = 0;
  for (i = 0; i < N; i++) summe += abschnitte[i][0] + abschnitte[i][1] + abschnitte[i][2];
  var lauf = 0, teilung = 1, best = Infinity;
  for (i = 0; i < N - 1; i++) {
    lauf += abschnitte[i][0] + abschnitte[i][1] + abschnitte[i][2];
    if (i >= 1 && i < N - 2 && Math.abs(lauf - summe / 2) < best) { best = Math.abs(lauf - summe / 2); teilung = i; }
  }
  var hoch = ganz(170, 250);
  function verteile(von, bis, gesamt) {
    var l = 0, j, rest = gesamt, teil;
    for (j = von; j <= bis; j++) l += abschnitte[j][0] + abschnitte[j][1] + abschnitte[j][2];
    for (j = von; j <= bis; j++) {
      teil = j === bis ? rest : Math.round(gesamt * (abschnitte[j][0] + abschnitte[j][1] + abschnitte[j][2]) / l);
      abschnitte[j][4] = teil; rest -= teil;
    }
  }
  verteile(1, teilung, hoch);
  verteile(teilung + 1, N - 2, -hoch);

  var f = Z.fuehrung(nummer, abschnitte, basis, 0);
  f.name = 'Bergpass';
  f.kehren = kehren;
  return f;
};

// Sterne: nur auf den beiden Spurmitten, nie in Kehren (dort hat man genug zu tun)
Rennen.Landschaften.bergpass.sterneSetzen = function (strecke, daten, regeln) {
  var W = Rennen.Werkzeug, T = Rennen.Technik;
  var teile = strecke.teile, N = teile.length, R = daten.hindernisse.regeln;
  var zufall = W.zufallsfolge(daten.inhaltSamen);
  var spuren = daten.spurMitten, ziel = regeln.sterneProRunde, belegt = [], versuche = 0, spur = 0, an, anzahl, abstand, wechsel, ende, q, j, t, d, frei;
  while (strecke.sterne.length < ziel && versuche++ < 4000) {
    wechsel = zufall() < 0.35;
    anzahl = wechsel ? 9 : 6; abstand = wechsel ? 5 : 4;
    an = Math.floor(zufall() * N);
    ende = (anzahl - 1) * abstand;
    d = (an - strecke.ziellinie + N) % N;
    if (d < R.freiNachStart || d + ende > N - R.freiVorStart) continue;
    frei = true;
    for (q = -20; frei && q <= ende + 10; q++) if (Math.abs(teile[(an + q + N) % N].kurve) > 3.6) frei = false;
    for (q = 0; frei && q < belegt.length; q++) if (an < belegt[q][1] + 45 && an + ende > belegt[q][0] - 45) frei = false;
    if (!frei) continue;
    belegt.push([an, an + ende]);
    spur = 1 - spur;                                   // beide Spuren abwechselnd
    for (j = 0; j < anzahl; j++) {
      t = j / (anzahl - 1);
      var x = spuren[spur];
      if (wechsel) x += (spuren[1 - spur] - x) * t * t * (3 - 2 * t);
      var s = { id: strecke.sterne.length, x: x, seg: (an + j * abstand) % N, z: ((an + j * abstand) % N) * strecke.segLaenge,
                treffer: daten.sterne.art.treffer * T.breitenFaktor };
      teile[s.seg].sterne.push(s);
      strecke.sterne.push(s);
    }
  }
};

// Wandhoehen je Teilstueck (und Seite). Auf der Innenseite scharfer Kurven sinkt die Wand weich zu einer niedrigen Mauer.
Rennen.Landschaften.bergpass.wandHoehen = function (strecke, daten) {
  var teile = strecke.teile, N = teile.length, D = daten.wand;
  var p = Rennen.Zufallsstrecke.samen(daten.nummer || 0, 7) / 4294967296 * 6.28;
  var wand = { hoch: [null, null], sockel: [null, null] }, s, n, q, v, roh, weit, summe;
  function welle(n, a, b) {   // nahtlos ueber die Runde
    var u = n / N * 6.28318;
    return 0.14 * Math.sin(u * a + p) + 0.08 * Math.sin(u * b + p * 2.7) + 0.04 * Math.sin(u * (b * 2 + 7) + p);
  }
  for (s = 0; s < 2; s++) {
    var seite = s === 0 ? -1 : 1;
    roh = new Float64Array(N); weit = new Float64Array(N);
    for (n = 0; n < N; n++) roh[n] = teile[n].kurve * seite > 0 ? Math.max(0, Math.min(1, (Math.abs(teile[n].kurve) - 2.4) / 1.6)) : 0;
    // ein Stueck vor und nach der Kurve mit (Einblick), dann weich
    for (n = 0; n < N; n++) { v = 0; for (q = -14; q <= 14; q++) v = Math.max(v, roh[(n + q + N) % N]); weit[n] = v; }
    var hoch = new Float32Array(N), sockel = new Float32Array(N);
    for (n = 0; n < N; n++) {
      summe = 0; for (q = -14; q <= 14; q++) summe += weit[(n + q + N) % N];
      v = summe / 29;
      var grund = (seite < 0 ? D.fels : D.mauer) * (1 + welle(n, seite < 0 ? 37 : 29, seite < 0 ? 91 : 73));
      hoch[n] = Math.max(D.niedrig, grund * (1 - v) + D.niedrig * v);
      sockel[n] = seite < 0 ? D.niedrig * Math.min(1, v * 2) : 0;      // links: gemauerter Fuss, wenn der Fels zurueckweicht
    }
    wand.hoch[s] = hoch; wand.sockel[s] = sockel;
  }
  strecke.wandH = wand;
};
