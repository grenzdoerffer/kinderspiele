// Landschaft "Versunkene Stadt": dunkle Unterwasserwelt aus Bildern (Ordner bilder/versunkene-stadt/, KI-generiert).
// Hintergrund ist ein umlaufendes Panorama, Sand und Strasse in den daraus gemessenen Farben.
// Fehlt ein Bild, zeichnet das Spiel stattdessen die einfachen Formen der Landschaft "Unterwasser"
// (Strahlen, Horizontlinien, "art" der Objekte). Die Hindernisse haben dieselben Schluessel, Trefferflaechen und Regeln.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;
Rennen.Landschaften = Rennen.Landschaften || {};

Rennen.Landschaften.versunkenestadt = {

  name: 'Versunkene Stadt',

  panorama: 'bilder/versunkene-stadt/panorama.webp',
  vorschaubild: 'bilder/versunkene-stadt/vorschau.webp',

  // Kleines Ersatzbild (Innenteil einer SVG, Flaeche 60 x 50)
  symbol: '<rect x="1" y="1" width="58" height="48" rx="8" fill="#0d3a52"/><path d="M10 38V22h5v6h5V16h6v22zM34 38l3-12h4l2 6 6-2 3 8z" fill="#06202f"/><rect x="1" y="38" width="58" height="11" rx="5" fill="#26383f"/>',

  hindernisse: {
    arten: {
      fels:    { art: 'korallenblock', bild: 'bilder/versunkene-stadt/felsbrocken.webp', breite: 0.34, hoehe: 0.36, treffer: 0.14, wirkung: 'hart',
                 farbe: '#4f6070', hell: '#8a9daa', dunkel: '#26333f' },
      stamm:   { art: 'stamm',   breite: 0.85, hoehe: 0.20, treffer: 0.40, wirkung: 'hart',
                 farbe: '#6a5a48', hell: '#a28f74', dunkel: '#32291f', schnitt: '#c2b294' },
      pfuetze: { art: 'algen',   breite: 0.62, hoehe: 0.10, treffer: 0.28, wirkung: 'rutschen',
                 farbe: '#2f8f74', hell: '#7fe0c4', rand: '#0e3f36', halm: '#aaf0da' }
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

  // GEMESSEN (tools/bilder-verarbeiten.py schreibt diesen Block, nicht von Hand aendern)
  farben: {
    himmelOben: '#1e7590', himmelMitte: '#14313e', himmelUnten: '#14313e',
    nebel: '#14313e',
    wolke: '#d6fbff', wolkenAlpha: 0.04,
    gras: { hell: '#34484b', dunkel: '#2b3d41' },
    strasse: { hell: '#1d282a', dunkel: '#192325' },
    randstein: { hell: '#a9afb1', dunkel: '#606d6f' },
    linie: '#bec2c4',
    ziel: { hell: '#ffffff', dunkel: '#1d1d1d' }
  },
  // ENDE GEMESSEN

  // Rueckfall ohne Panorama: Lichtstrahlen und Riffe wie in "Unterwasser"
  strahlen: [
    { x: 0.12, breite: 0.07, schraeg: 0.10 }, { x: 0.52, breite: 0.09, schraeg: 0.12 }, { x: 0.90, breite: 0.07, schraeg: 0.11 }
  ],
  strahlenFarbe: 'rgba(160,230,255,0.14)',

  blasen: { anzahl: 12, farbe: '#bfeaff', alpha: 0.4, groesse: 0.007, tempo: 0.06, wehen: 0.012 },

  // Das Tempo der ersten Ebene gilt auch fuer das Panorama (Anteil seiner Breite je Kurve): langsamer als der Vordergrund
  horizont: [
    { farbe: '#15506e', hoehe: 0.15, tempo: 0.0004, wellen: [[2, 0.55, 0.10], [3, 0.40, 0.55], [7, 0.20, 0.3]] },
    { farbe: '#14475c', hoehe: 0.09, tempo: 0.0010, wellen: [[3, 0.50, 0.3], [6, 0.30, 0.8], [13, 0.15, 0.1]] },
    { farbe: '#143c4a', hoehe: 0.045, tempo: 0.0018, wellen: [[3, 0.50, 0.0], [7, 0.30, 0.5], [13, 0.15, 0.2]] }
  ],
  wolkenTempo: 0.0003,

  // Objekte mit "bild": die Hoehe folgt aus dem Bild (hoehe gilt fuer den Rueckfall). "schweben": Abstand ueber dem Boden.
  objekte: {
    faecherkoralle: { art: 'koralle', bild: 'bilder/versunkene-stadt/faecherkoralle.webp', breite: 0.80, hoehe: 0.95, farbe: '#7d63b8', hell: '#b9a6e6', dunkel: '#3c2c66' },
    leuchtpflanze:  { art: 'tang',    bild: 'bilder/versunkene-stadt/leuchtpflanze.webp',  breite: 0.70, hoehe: 0.85, farbe: '#2aa0c8', hell: '#8fe6ff', dunkel: '#135878' },
    seeigel:        { art: 'muschel', bild: 'bilder/versunkene-stadt/seeigel.webp',        breite: 0.45, hoehe: 0.36, farbe: '#5d3f7a', hell: '#9d7fc0', dunkel: '#2c1c40' },
    fischschwarm:   { art: 'muschel', bild: 'bilder/versunkene-stadt/fischschwarm.webp',   breite: 1.20, hoehe: 0.60, schweben: 0.55, farbe: '#7fa6c4', hell: '#cfe6f5', dunkel: '#3d5a72' },
    wrack:          { art: 'korallenblock', bild: 'bilder/versunkene-stadt/wrack.webp',    breite: 2.60, hoehe: 1.90, farbe: '#4a4f5c', hell: '#7c8494', dunkel: '#23262f' },
    felsen:         { art: 'korallenblock', bild: 'bilder/versunkene-stadt/felsbrocken.webp', breite: 1.30, hoehe: 1.30, farbe: '#4f6070', hell: '#8a9daa', dunkel: '#26333f' }
  },

  rand: [
    { objekt: 'faecherkoralle', schritt: 7,  versatz: 0, abstand: [1.9, 3.4], seiten: 'beide' },
    { objekt: 'leuchtpflanze',  schritt: 5,  versatz: 2, abstand: [1.8, 3.0], seiten: 'beide' },
    { objekt: 'seeigel',        schritt: 9,  versatz: 3, abstand: [1.8, 2.8], seiten: 'beide' },
    { objekt: 'faecherkoralle', schritt: 13, versatz: 5, abstand: [4.0, 9],   seiten: 'beide' },
    { objekt: 'fischschwarm',   schritt: 23, versatz: 11, abstand: [2.6, 6],  seiten: 'beide' },
    { objekt: 'felsen',         schritt: 19, versatz: 4, abstand: [5, 12],    seiten: 'beide' },
    { objekt: 'wrack',          schritt: 47, versatz: 17, abstand: [6, 11],   seiten: 'beide' }
  ]
};
