// Landschaft "Wueste am Abend": warme Abendwueste aus Bildern (Ordner bilder/wueste/, KI-generiert).
// Aufbau wie "Winterberge": umlaufendes Panorama, Sandboden, Rand mit Streuung ("vielfalt", strecke.js), eigene
// Fahrzeuge (fahrzeuge.js) und eine Sandpiste ("piste", zeichnen.js). Die harten Hindernisse (fels, kaktus) behalten
// Lage, Breite und Trefferflaeche; sie zeigen je Stelle eines von sechs Bildern. Die "pfuetze" bleibt ein Oelfleck.
// Fehlt ein Bild, zeichnet das Spiel die einfache Form "art" beziehungsweise das Auto.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;
Rennen.Landschaften = Rennen.Landschaften || {};

Rennen.Landschaften.wueste = {

  name: 'Wüste am Abend',
  schild: 'blech',   // Material der Kurvenschilder (schilder.js)

  panorama: 'bilder/wueste/panorama.webp',
  vorschaubild: 'bilder/wueste/vorschau.webp',
  // Kleines Bild fuer den Knopf auf dem Startbild (Innenteil einer SVG, Flaeche 60 x 50)
  symbol: '<rect x="1" y="1" width="58" height="48" rx="8" fill="#f4a261"/><circle cx="46" cy="30" r="9" fill="#ffd166"/><rect x="1" y="38" width="58" height="11" rx="5" fill="#d98c4a"/><rect x="26" y="12" width="9" height="30" rx="4.5" fill="#2e7d4f"/><path d="M26 28h-6a3 3 0 0 1-3-3v-7" stroke="#2e7d4f" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M35 24h6a3 3 0 0 0 3-3v-5" stroke="#2e7d4f" stroke-width="5" fill="none" stroke-linecap="round"/>',


  hindernisse: {
    arten: {
      // beide harten Hindernisse zeigen eins von sechs Bildern je Stelle (nicht hoeher als "hoechstens")
      fels:    { art: 'fels',    breite: 0.34, hoehe: 0.27, treffer: 0.14, wirkung: 'hart', hoechstens: 0.34,
                 bilder: ['bilder/wueste/felsbrocken.webp',
                          'bilder/wueste/felsbloecke.webp',
                          'bilder/wueste/baumstamm.webp',
                          'bilder/wueste/sandhaufen.webp',
                          'bilder/wueste/kaktusstamm.webp',
                          'bilder/wueste/steinbruecke.webp'],
                 farbe: '#c79a5e', hell: '#ecc98f', dunkel: '#8a5f33' },
      kaktus:  { art: 'kaktus',  breite: 0.30, hoehe: 0.50, treffer: 0.14, wirkung: 'hart', hoechstens: 0.34,
                 bilder: ['bilder/wueste/felsbrocken.webp',
                          'bilder/wueste/felsbloecke.webp',
                          'bilder/wueste/baumstamm.webp',
                          'bilder/wueste/sandhaufen.webp',
                          'bilder/wueste/kaktusstamm.webp',
                          'bilder/wueste/steinbruecke.webp'],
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

  // GEMESSEN (tools/bilder-verarbeiten.py schreibt diesen Block, nicht von Hand aendern)
  farben: {
    himmelOben: '#554b77', himmelMitte: '#c98a68', himmelUnten: '#c98a68',
    nebel: '#c98a68',
    wolke: '#d6fbff', wolkenAlpha: 0.04,
    gras: { hell: '#e2ab6d', dunkel: '#d9a163' },
    strasse: { hell: '#a97450', dunkel: '#a16d4a' },
    randstein: { hell: '#fff0cc', dunkel: '#6e3f30' },
    linie: '#d4a67c',
    ziel: { hell: '#ffffff', dunkel: '#1d1d1d' }
  },
  // ENDE GEMESSEN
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
    saeulenkaktus:  { art: 'kaktus', bild: 'bilder/wueste/saeulenkaktus.webp', breite: 0.80, hoehe: 1.54, farbe: '#4f9b4c', hell: '#8fd36f', dunkel: '#2b6532' },
    kugelkakteen:   { art: 'kaktus', bild: 'bilder/wueste/kugelkakteen.webp', breite: 0.80, hoehe: 0.54, farbe: '#4f9b4c', hell: '#8fd36f', dunkel: '#2b6532' },
    agave:          { art: 'busch', bild: 'bilder/wueste/agave.webp', breite: 0.90, hoehe: 0.71, farbe: '#a3935a', hell: '#cdbf80' },
    dornbusch:      { art: 'busch', bild: 'bilder/wueste/dornbusch.webp', breite: 0.90, hoehe: 0.66, farbe: '#a3935a', hell: '#cdbf80' },
    trockengras:    { art: 'busch', bild: 'bilder/wueste/trockengras.webp', breite: 0.70, hoehe: 0.65, farbe: '#a3935a', hell: '#cdbf80' },
    steinmaennchen: { art: 'fels', bild: 'bilder/wueste/steinmaennchen.webp', breite: 0.65, hoehe: 0.75, farbe: '#b98655', hell: '#e3b985', dunkel: '#7a5330' },
    yucca:          { art: 'kaktus', bild: 'bilder/wueste/yucca.webp', breite: 1.35, hoehe: 1.57, farbe: '#4f9b4c', hell: '#8fd36f', dunkel: '#2b6532' },
    lehmmauer:      { art: 'fels', bild: 'bilder/wueste/lehmmauer.webp', gross: true, breite: 1.30, hoehe: 1.17, farbe: '#b98655', hell: '#e3b985', dunkel: '#7a5330' },
    felsbogen:      { art: 'fels', bild: 'bilder/wueste/felsbogen.webp', gross: true, breite: 2.20, hoehe: 1.97, farbe: '#b98655', hell: '#e3b985', dunkel: '#7a5330' },
    kamel:          { art: 'busch', bild: 'bilder/wueste/kamel.webp', einzeln: true, breite: 1.20, hoehe: 1.15, farbe: '#a3935a', hell: '#cdbf80' },
    fennek:         { art: 'busch', bild: 'bilder/wueste/fennek.webp', einzeln: true, breite: 0.55, hoehe: 0.63, farbe: '#a3935a', hell: '#cdbf80' },
    adler:          { art: 'busch', bild: 'bilder/wueste/adler.webp', einzeln: true, schweben: 1.50, breite: 1.00, hoehe: 0.71, farbe: '#a3935a', hell: '#cdbf80' },
    eidechse:       { art: 'fels', bild: 'bilder/wueste/eidechse.webp', einzeln: true, breite: 0.80, hoehe: 0.62, farbe: '#b98655', hell: '#e3b985', dunkel: '#7a5330' },
    palmen:         { art: 'busch', bild: 'bilder/wueste/palmen.webp', gross: true, breite: 1.60, hoehe: 1.84, farbe: '#a3935a', hell: '#cdbf80' },
    felsturm:       { art: 'fels', bild: 'bilder/wueste/felsturm.webp', gross: true, breite: 1.80, hoehe: 1.95, farbe: '#b98655', hell: '#e3b985', dunkel: '#7a5330' },
    erdmaennchen:   { art: 'busch', bild: 'bilder/wueste/erdmaennchen.webp', einzeln: true, breite: 0.60, hoehe: 0.73, farbe: '#a3935a', hell: '#cdbf80' }
  },

  // Werte wie im Korallenriff
  vielfalt: {
    groesse: [0.8, 1.25],
    gruppe: [0.45, 0.33, 0.22],
    merke: 6,
    blickfangAbstand: 20,
    abschnitt: [30, 70],
    dichten: [
      { schritt: [6, 8], gewicht: 1 },
      { schritt: [4, 6], gewicht: 5 },
      { schritt: [3, 4], gewicht: 4 }
    ],
    gewicht: { saeulenkaktus: 3, yucca: 2, agave: 2 },
    begleiter: { anteil: 0.6, anzahl: [2, 3], groesse: [0.4, 0.7],
                 auch: ['saeulenkaktus', 'yucca', 'steinmaennchen'],
                 arten: ['trockengras', 'agave', 'kugelkakteen', 'dornbusch'] },
    reihe: { schritt: [4, 6], abstand: [3.2, 6], groesse: [0.55, 0.85],
             arten: ['saeulenkaktus', 'yucca', 'dornbusch', 'agave', 'kugelkakteen'] },
    fueller: { schritt: [4, 6], abstand: [1.3, 2.2], groesse: [0.35, 0.6],
               arten: ['trockengras', 'kugelkakteen', 'agave', 'dornbusch'] },
    einblenden: 0.12,
    ausduennen: { anteil: 0.5, ab: 90 },
    mindestBreite: 0.007
  },

  // Die ersten sechs stehen auch auf der Kachel
  rand: [
    { objekt: 'saeulenkaktus', abstand: [1.35, 3] },
    { objekt: 'kugelkakteen', abstand: [1.35, 2.8] },
    { objekt: 'lehmmauer', abstand: [1.8, 5] },
    { objekt: 'agave', abstand: [1.35, 2.8] },
    { objekt: 'kamel', abstand: [1.6, 3.5] },
    { objekt: 'yucca', abstand: [1.5, 4] },
    { objekt: 'trockengras', abstand: [1.3, 2.6] },
    { objekt: 'fennek', abstand: [1.3, 2.6] },
    { objekt: 'dornbusch', abstand: [1.4, 3.5] },
    { objekt: 'steinmaennchen', abstand: [1.3, 2.8] },
    { objekt: 'erdmaennchen', abstand: [1.35, 2.8] },
    { objekt: 'eidechse', abstand: [1.45, 3] },
    { objekt: 'adler', abstand: [1.8, 6] },
    { objekt: 'felsbogen', abstand: [2.2, 7] },
    { objekt: 'felsturm', abstand: [2.0, 7] },
    { objekt: 'palmen', abstand: [1.9, 6] }
  ],

  // Eigene Fahrzeuge dieser Welt. Der graue Buggy bekommt die gewaehlte Farbe (Maske = lackierte Stellen).
  fahrzeuge: {
    // Salto-Bilder: 12 Ansichten (6 x 2), Bild 0 = von hinten, Reihenfolge = Salto rueckwaerts (kunstbild.js)
    salto: { grau: 'bilder/wueste/salto-buggy-grau.webp', maske: 'bilder/wueste/salto-buggy-maske.webp', zelle: [388, 414], breiteRuhe: 359, spalten: 6, bilder: 12 },
    kachel: true,     // auch auf der Kachel steht der Buggy
    grau: 'bilder/wueste/buggy-grau.webp',
    maske: 'bilder/wueste/buggy-maske.webp',
    farbig: ['bilder/wueste/buggy-rot.webp', 'bilder/wueste/buggy-blau.webp', 'bilder/wueste/buggy-gelb.webp'],     // Rot, Blau, Gelb (Gegner)
    verkehr: ['bilder/wueste/laster-sand.webp', 'bilder/wueste/laster-rost.webp'],
    // Lage der Lampen als Anteil von Fahrzeugbreite (von der Mitte) und -hoehe (von oben)
    bremse: [[-0.30, 0.43, 7], [0.30, 0.43, 7]],
    flammen: { x: 14, y: -28 },
    blinker: { x: 0.41, y: 0.43 },
    stauchen: 0.9
  },

  // Sandpiste: festgefahrener Sand mit hellen Reifenspuren, dunkle Randlinie, helle und dunkle Randsteine
  piste: {
    rille: '#bd8b63',
    rillen: [-0.70, -0.52, -0.09, 0.09, 0.52, 0.70],
    rillenBreite: 0.035,
    steine: true,
    linie: '#4a281c'
  }
};
