// Landschaft "Winterberge": Schnee, blasser Himmel, ferne Berge mit Schneekappen, verschneite Tannen.
// Gleiche Form wie landschaft-sommerwald.js. Die Schluessel der Hindernisse (fels, stamm, pfuetze) bleiben gleich, damit
// Streckenerzeugung und Regeln unveraendert gelten; "art" bestimmt das Bild: der "fels" ist hier ein Eisblock,
// die "pfuetze" eine Eisflaeche. Trefferflaechen und Wirkungen sind wie im Sommerwald.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;
Rennen.Landschaften = Rennen.Landschaften || {};

Rennen.Landschaften.winterberge = {

  name: 'Winterberge',
  // Kleines Bild fuer den Knopf auf dem Startbild (Innenteil einer SVG, Flaeche 60 x 50)
  symbol: '<rect x="1" y="1" width="58" height="48" rx="8" fill="#cfe6f7"/><path d="M3 44L22 12l11 16 8-9 16 25z" fill="#6f87a3"/><path d="M22 12l-7 11 5-3 4 4 4-3z" fill="#fff"/><path d="M41 19l-5 9 4-2 3 3 3-3z" fill="#fff"/><rect x="1" y="42" width="58" height="7" rx="4" fill="#fff"/>',


  hindernisse: {
    arten: {
      fels:    { art: 'eisblock', breite: 0.34, hoehe: 0.27, treffer: 0.14, wirkung: 'hart',
                 farbe: '#8ccdee', hell: '#e6f8ff', dunkel: '#3f93cb', rand: '#2d74ad' },
      stamm:   { art: 'stamm',    breite: 0.85, hoehe: 0.20, treffer: 0.40, wirkung: 'hart',
                 farbe: '#9a6236', hell: '#c08650', dunkel: '#6b4122', schnitt: '#e6c48f' },
      pfuetze: { art: 'eis',      breite: 0.62, hoehe: 0.10, treffer: 0.28, wirkung: 'rutschen',
                 farbe: '#8fd0f2', hell: '#e4f6ff', rand: '#4c98cc' }
    },
    ereignisse: [
      { muster: 'einzeln', objekte: ['fels', 'stamm'], gewicht: 5 },
      { muster: 'einzeln', objekte: ['pfuetze'],        gewicht: 3 },
      { muster: 'doppelt', objekte: ['fels'],           gewicht: 2 },
      { muster: 'slalom',  objekte: ['fels', 'stamm'],  gewicht: 1 }
    ],
    regeln: {
      maxKurve: 2.2, kurveUmkreis: 10, sichtVorher: 60, freiNachStart: 40, freiVorStart: 24
    }
  },

  sterne: {
    art: { art: 'stern', breite: 0.16, hoehe: 0.16, treffer: 0.22, farbe: '#ffc928', hell: '#fff0a0', dunkel: '#d97a10' },
    muster: [
      { name: 'reihe',    anzahl: 7, abstand: 3, gewicht: 3 },
      { name: 'bogen',    anzahl: 9, abstand: 3, gewicht: 3 },
      { name: 'zickzack', anzahl: 8, abstand: 3, gewicht: 2 }
    ],
    musterAbstand: 28,
    beiHindernis: 0.2
  },

  // Leichter Schneefall (alle Zahlen hier): anzahl Flocken, groesse und wehen als Anteil der Bildhoehe/-breite,
  // tempo = Bildhoehen pro Sekunde, hoehe = bis wohin sie fallen (Anteil der Bildhoehe).
  schnee: { anzahl: 40, farbe: '#ffffff', alpha: 0.8, groesse: 0.006, tempo: 0.16, wehen: 0.02, hoehe: 0.62 },
  farben: {
    himmelOben: '#aebfd6',
    himmelUnten: '#f1f6fb',
    nebel: '#e9f0f8',
    wolke: '#ffffff',
    gras: { hell: '#f3f8fd', dunkel: '#e0eaf5' },          // Schnee: zwei Weissblau-Toene
    strasse: { hell: '#6c6f76', dunkel: '#65686f' },
    randstein: { hell: '#c3d6e8', dunkel: '#f8fbff' },
    linie: '#f5f5f5',
    ziel: { hell: '#ffffff', dunkel: '#1d1d1d' }
  },

  // form 'berge': spitze Gipfel; kappe: Schnee oben (ab = ab welcher Hoehe von 0 bis 1)
  horizont: [
    { farbe: '#a4b9d3', hoehe: 0.26, tempo: 0.0005, form: 'berge', kappe: { farbe: '#ffffff', ab: 0.55 }, wellen: [[2, 0.55, 0.15], [4, 0.35, 0.6], [9, 0.16, 0.2]] },
    { farbe: '#8aa3c4', hoehe: 0.15, tempo: 0.0010, form: 'berge', kappe: { farbe: '#f4f8fd', ab: 0.60 }, wellen: [[3, 0.50, 0.4], [6, 0.34, 0.1], [11, 0.14, 0.7]] },
    { farbe: '#c4d4e6', hoehe: 0.06, tempo: 0.0018, wellen: [[5, 0.45, 0.0], [9, 0.30, 0.6], [17, 0.15, 0.3]] }
  ],
  wolkenTempo: 0.0003,

  objekte: {
    schneetanne:  { art: 'schneetanne', breite: 0.85, hoehe: 2.1, stamm: '#5d4a3c', nadeln: '#2a6a58', nadelnHell: '#3f8f78', schnee: '#f7fbff' },
    schneetanne2: { art: 'schneetanne', breite: 1.10, hoehe: 2.5, stamm: '#5d4a3c', nadeln: '#25604f', nadelnHell: '#38806b', schnee: '#ffffff' },
    schneebusch:  { art: 'busch',       breite: 0.75, hoehe: 0.45, farbe: '#b3c8de', hell: '#ffffff' },
    schneefels:   { art: 'fels',        breite: 0.95, hoehe: 0.70, farbe: '#8e99ab', hell: '#f4f8fc', dunkel: '#5b6578' }
  },

  rand: [
    { objekt: 'schneetanne',  schritt: 6,  versatz: 0, abstand: [1.9, 3.2], seiten: 'beide' },
    { objekt: 'schneetanne2', schritt: 7,  versatz: 3, abstand: [1.9, 3.6], seiten: 'beide' },
    { objekt: 'schneebusch',  schritt: 4,  versatz: 1, abstand: [1.8, 2.8], seiten: 'beide' },
    { objekt: 'schneefels',   schritt: 19, versatz: 5, abstand: [2.2, 3.6], seiten: 'beide' },
    { objekt: 'schneetanne',  schritt: 5,  versatz: 2, abstand: [4.5, 11],  seiten: 'beide' },
    { objekt: 'schneetanne2', schritt: 6,  versatz: 1, abstand: [6, 14],    seiten: 'beide' }
  ]
};
