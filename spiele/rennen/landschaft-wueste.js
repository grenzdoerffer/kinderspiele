// Landschaft "Wueste am Abend": Sand, tiefe Sonne, Himmel von Orange ueber Rosa nach Violett, Duenen und Tafelberge, Kakteen.
// Gleiche Form wie landschaft-sommerwald.js. Die Schluessel der Hindernisse (fels, pfuetze) bleiben gleich, damit
// Streckenerzeugung und Regeln unveraendert gelten; "art" bestimmt das Bild: die "pfuetze" ist hier ein Oelfleck.
// Statt des Baumstamms steht ein Kaktus (hart, so schmal wie ein Fels).

var Rennen = window.Rennen || {};
window.Rennen = Rennen;
Rennen.Landschaften = Rennen.Landschaften || {};

Rennen.Landschaften.wueste = {

  name: 'Wüste am Abend',
  // Kleines Bild fuer den Knopf auf dem Startbild (Innenteil einer SVG, Flaeche 60 x 50)
  symbol: '<rect x="1" y="1" width="58" height="48" rx="8" fill="#f4a261"/><circle cx="46" cy="30" r="9" fill="#ffd166"/><rect x="1" y="38" width="58" height="11" rx="5" fill="#d98c4a"/><rect x="26" y="12" width="9" height="30" rx="4.5" fill="#2e7d4f"/><path d="M26 28h-6a3 3 0 0 1-3-3v-7" stroke="#2e7d4f" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M35 24h6a3 3 0 0 0 3-3v-5" stroke="#2e7d4f" stroke-width="5" fill="none" stroke-linecap="round"/>',


  hindernisse: {
    arten: {
      fels:    { art: 'fels',    breite: 0.34, hoehe: 0.27, treffer: 0.14, wirkung: 'hart',
                 farbe: '#c79a5e', hell: '#ecc98f', dunkel: '#8a5f33' },
      kaktus:  { art: 'kaktus',  breite: 0.30, hoehe: 0.50, treffer: 0.14, wirkung: 'hart',
                 farbe: '#4f9b4c', hell: '#8fd36f', dunkel: '#2b6532' },
      pfuetze: { art: 'oelfleck', breite: 0.62, hoehe: 0.10, treffer: 0.28, wirkung: 'rutschen',
                 farbe: '#241d2c', hell: '#4d4060', rand: '#120e18' }
    },
    ereignisse: [
      { muster: 'einzeln', objekte: ['fels', 'kaktus'], gewicht: 5 },
      { muster: 'einzeln', objekte: ['pfuetze'],         gewicht: 3 },
      { muster: 'doppelt', objekte: ['fels'],            gewicht: 2 },
      { muster: 'slalom',  objekte: ['fels', 'kaktus'],  gewicht: 1 }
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
    himmelOben: '#4e3a8c',
    himmelMitte: '#e07aa4',          // Rosa, bei 55 Prozent der Himmelshoehe
    himmelUnten: '#ffb56a',
    nebel: '#f6b274',
    wolke: '#ffd3c4',
    wolkenAlpha: 0.55,
    gras: { hell: '#e9c47c', dunkel: '#dcb46c' },          // Sand: zwei warme Toene
    strasse: { hell: '#4d4a54', dunkel: '#46434d' },
    randstein: { hell: '#fff1d2', dunkel: '#f0b878' },
    linie: '#f7f0dc',
    ziel: { hell: '#ffffff', dunkel: '#1d1d1d' }
  },

  // Tiefstehende Sonne am Horizont (x: Lage in der Bildbreite, hoehe/radius in Bildhoehe)
  sonne: { x: 0.64, hoehe: 0.05, radius: 0.10, farbe: '#fff4c8', rand: '#ffc070', glut: 'rgba(255,170,90,0.55)' },

  // form 'tafel': Tafelberge mit steilen Kanten (stufen); ohne form: weiche Duenen
  horizont: [
    { farbe: '#a0608c', hoehe: 0.17, tempo: 0.0005, form: 'tafel', stufen: 4, wellen: [[2, 0.60, 0.10], [3, 0.40, 0.55], [7, 0.15, 0.3]] },
    { farbe: '#d68a5c', hoehe: 0.10, tempo: 0.0010, wellen: [[2, 0.50, 0.3], [5, 0.30, 0.8], [11, 0.12, 0.1]] },
    { farbe: '#d9a05f', hoehe: 0.05, tempo: 0.0018, wellen: [[3, 0.50, 0.0], [7, 0.30, 0.5], [13, 0.15, 0.2]] }
  ],
  wolkenTempo: 0.0003,

  objekte: {
    kaktusGross:   { art: 'kaktus', breite: 0.55, hoehe: 1.30, farbe: '#4f9b4c', hell: '#8fd36f', dunkel: '#2b6532' },
    kaktusKlein:   { art: 'kaktus', breite: 0.40, hoehe: 0.85, farbe: '#5aa653', hell: '#9ad97a', dunkel: '#2f6d36' },
    steppenbusch:  { art: 'busch',  breite: 0.70, hoehe: 0.40, farbe: '#a3935a', hell: '#cdbf80' },
    randfels:      { art: 'fels',   breite: 1.10, hoehe: 0.80, farbe: '#b98655', hell: '#e3b985', dunkel: '#7a5330' },
    tafelfels:     { art: 'fels',   breite: 3.00, hoehe: 1.70, farbe: '#a8704a', hell: '#d29a6b', dunkel: '#6e432b' }
  },

  rand: [
    { objekt: 'kaktusGross',  schritt: 7,  versatz: 0, abstand: [1.9, 3.4], seiten: 'beide' },
    { objekt: 'kaktusKlein',  schritt: 6,  versatz: 3, abstand: [1.9, 3.6], seiten: 'beide' },
    { objekt: 'steppenbusch', schritt: 4,  versatz: 1, abstand: [1.8, 2.8], seiten: 'beide' },
    { objekt: 'randfels',     schritt: 17, versatz: 5, abstand: [2.2, 3.8], seiten: 'beide' },
    { objekt: 'kaktusGross',  schritt: 9,  versatz: 2, abstand: [4.5, 11],  seiten: 'beide' },
    { objekt: 'tafelfels',    schritt: 31, versatz: 7, abstand: [9, 18],    seiten: 'beide' }
  ]
};
