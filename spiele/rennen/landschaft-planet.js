// Landschaft "Roter Planet": schwarzer Sternenhimmel mit grossem Planeten (mit Ring) und zwei kleinen Monden, rotbrauner Boden,
// dunkelgraue Strasse, Kraterguppen, Felsnadeln und Kristalle am Rand, ferne Berge im Staub.
// Gleiche Form wie landschaft-sommerwald.js. Die Schluessel der Hindernisse (fels, stamm, pfuetze) bleiben gleich, damit
// Streckenerzeugung und Regeln unveraendert gelten; "art" bestimmt das Bild:
// Gesteinsbrocken statt Fels, Kristallblock statt Baumstamm, Staubfeld statt Pfuetze (rutschen).

var Rennen = window.Rennen || {};
window.Rennen = Rennen;
Rennen.Landschaften = Rennen.Landschaften || {};

Rennen.Landschaften.planet = {

  name: 'Roter Planet',

  // Kleines Bild fuer den Knopf auf dem Startbild (Innenteil einer SVG, Flaeche 60 x 50)
  symbol: '<rect x="1" y="1" width="58" height="48" rx="8" fill="#14101f"/><circle cx="10" cy="9" r="1" fill="#fff"/><circle cx="50" cy="8" r="1.2" fill="#fff"/><circle cx="44" cy="20" r="0.9" fill="#fff"/><circle cx="20" cy="22" r="0.9" fill="#fff"/><circle cx="23" cy="17" r="9" fill="#c4682f"/><ellipse cx="23" cy="17" rx="15" ry="3.6" fill="none" stroke="#f1c995" stroke-width="2" transform="rotate(-18 23 17)"/><circle cx="48" cy="12" r="3" fill="#cfc6d8"/><rect x="1" y="36" width="58" height="13" rx="6" fill="#a8442f"/><path d="M34 44l3-13 3 13zM42 44l2-8 3 8z" fill="#ff9ec7" stroke="#7a2b57" stroke-width="1"/>',

  hindernisse: {
    arten: {
      fels:    { art: 'fels',    breite: 0.34, hoehe: 0.27, treffer: 0.14, wirkung: 'hart',
                 farbe: '#8a5a52', hell: '#c79a8c', dunkel: '#51302e' },
      stamm:   { art: 'kristall', breite: 0.85, hoehe: 0.50, treffer: 0.40, wirkung: 'hart',
                 farbe: '#e25ab4', hell: '#ffb4e6', dunkel: '#8a2a78', rand: '#5e1a58' },
      pfuetze: { art: 'staub',   breite: 0.62, hoehe: 0.10, treffer: 0.28, wirkung: 'rutschen',
                 farbe: '#c9805f', hell: '#f0c4a4', rand: '#7e4733' }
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
    art: { art: 'stern', breite: 0.16, hoehe: 0.16, treffer: 0.22, farbe: '#ffc928', hell: '#fff0a0', dunkel: '#c4600a' },
    muster: [
      { name: 'reihe',    anzahl: 7, abstand: 3, gewicht: 3 },
      { name: 'bogen',    anzahl: 9, abstand: 3, gewicht: 3 },
      { name: 'zickzack', anzahl: 8, abstand: 3, gewicht: 2 }
    ],
    musterAbstand: 28,
    beiHindernis: 0.2
  },

  farben: {
    himmelOben: '#03030d',
    himmelMitte: '#160a24',
    himmelUnten: '#4a1a2e',
    nebel: '#8c3b30',
    wolke: '#d38a70',
    wolkenAlpha: 0.001,
    gras: { hell: '#b24a33', dunkel: '#a0412d' },          // roter Boden: zwei Toene
    strasse: { hell: '#4a4a52', dunkel: '#43434b' },
    randstein: { hell: '#f2ece4', dunkel: '#d9b3a4' },
    linie: '#f0ebe2',
    ziel: { hell: '#ffffff', dunkel: '#1d1d1d' }
  },

  // Sterne im Himmelsbild (feste Verteilung, kein Zufall), Planet mit Ring und Monde
  sternenhimmel: { anzahl: 150, farbe: '#ffffff', groesse: 0.0028 },
  himmelskoerper: [
    { art: 'planet', x: 0.28, y: 0.40, radius: 0.30, farbe: '#d2703a', hell: '#f6b27a', dunkel: '#7a2e1a', ring: '#f2d3a0', ringDunkel: '#b68a5a', neigung: -0.32 },
    { art: 'mond', x: 0.74, y: 0.22, radius: 0.045, farbe: '#d8d0e0', hell: '#ffffff', dunkel: '#8b82a0' },
    { art: 'mond', x: 0.88, y: 0.52, radius: 0.026, farbe: '#9fd0d8', hell: '#e8fdff', dunkel: '#4f8590' }
  ],

  horizont: [
    { farbe: '#6a2a44', hoehe: 0.16, tempo: 0.0005, form: 'berge', wellen: [[2, 0.60, 0.10], [4, 0.40, 0.55], [9, 0.20, 0.3]] },
    { farbe: '#8c3b3c', hoehe: 0.10, tempo: 0.0010, wellen: [[2, 0.50, 0.3], [5, 0.30, 0.8], [11, 0.12, 0.1]] },
    { farbe: '#a0482f', hoehe: 0.05, tempo: 0.0018, wellen: [[3, 0.50, 0.0], [7, 0.30, 0.5], [13, 0.15, 0.2]] }
  ],
  wolkenTempo: 0.0003,

  objekte: {
    kraterGross:  { art: 'krater',    breite: 1.60, hoehe: 0.55, farbe: '#923b2a', hell: '#c8654a', dunkel: '#5c2218' },
    kraterKlein:  { art: 'krater',    breite: 0.90, hoehe: 0.32, farbe: '#9a4230', hell: '#d06f52', dunkel: '#632619' },
    felsnadel:    { art: 'felsnadel', breite: 0.60, hoehe: 2.20, farbe: '#8a4a3a', hell: '#c98a72', dunkel: '#4e2620' },
    felsnadel2:   { art: 'felsnadel', breite: 0.80, hoehe: 3.00, farbe: '#7a4034', hell: '#b87a66', dunkel: '#44201c' },
    kristallBlau: { art: 'kristall',  breite: 0.70, hoehe: 1.10, farbe: '#4fd0e8', hell: '#c0f6ff', dunkel: '#1e7e9e', rand: '#115870' },
    kristallPink: { art: 'kristall',  breite: 0.55, hoehe: 0.80, farbe: '#e25ab4', hell: '#ffb4e6', dunkel: '#8a2a78', rand: '#5e1a58' },
    randfels:     { art: 'fels',      breite: 0.95, hoehe: 0.70, farbe: '#8a5a52', hell: '#c79a8c', dunkel: '#51302e' }
  },

  rand: [
    { objekt: 'kraterKlein',  schritt: 8,  versatz: 0, abstand: [2.0, 3.6], seiten: 'beide' },
    { objekt: 'kristallPink', schritt: 7,  versatz: 3, abstand: [1.9, 3.2], seiten: 'beide' },
    { objekt: 'felsnadel',    schritt: 9,  versatz: 1, abstand: [2.0, 3.8], seiten: 'beide' },
    { objekt: 'randfels',     schritt: 11, versatz: 5, abstand: [1.9, 3.0], seiten: 'beide' },
    { objekt: 'kristallBlau', schritt: 13, versatz: 6, abstand: [2.4, 5],   seiten: 'beide' },
    { objekt: 'kraterGross',  schritt: 17, versatz: 2, abstand: [4.5, 11],  seiten: 'beide' },
    { objekt: 'felsnadel2',   schritt: 19, versatz: 4, abstand: [6, 14],    seiten: 'beide' }
  ]
};
