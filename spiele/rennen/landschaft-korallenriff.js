// Landschaft "Korallenriff": helle Unterwasserwelt aus Bildern (Ordner bilder/korallenriff/, KI-generiert).
// Aufbau wie "Versunkene Stadt": umlaufendes Panorama, Sand und Strasse in daraus abgeleiteten Farben,
// Rand mit derselben Streuung ("vielfalt", strecke.js). Fehlt ein Bild, zeichnet das Spiel die einfache Form "art".

var Rennen = window.Rennen || {};
window.Rennen = Rennen;
Rennen.Landschaften = Rennen.Landschaften || {};

Rennen.Landschaften.korallenriff = {

  name: 'Korallenriff',

  panorama: 'bilder/korallenriff/panorama.webp',
  vorschaubild: 'bilder/korallenriff/vorschau.webp',

  symbol: '<rect x="1" y="1" width="58" height="48" rx="8" fill="#2fb4d0"/><path d="M10 1h8l-7 30H3zM34 1h7l-9 34h-5z" fill="#d8fbff" opacity="0.45"/><rect x="1" y="36" width="58" height="13" rx="5" fill="#f4d9a4"/><path d="M14 40c-3-8 0-12-3-18m3 18c1-6 5-8 5-14" stroke="#ff6f7a" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M44 40c-2-9 3-12 0-20" stroke="#3fae6a" stroke-width="3.6" fill="none" stroke-linecap="round"/><ellipse cx="30" cy="20" rx="8" ry="5" fill="#ffc928"/><path d="M37 20l6-5v10z" fill="#ffc928"/>',

  hindernisse: {
    arten: {
      fels:    { art: 'korallenblock', bild: 'bilder/korallenriff/hirnkoralle.webp', breite: 0.34, hoehe: 0.30, treffer: 0.14, wirkung: 'hart',
                 farbe: '#c9a83a', hell: '#f2dc80', dunkel: '#7d6418' },
      // Hindernis quer: eins von sechs Bildern je Stelle, Breite und Trefferflaeche wie in den anderen Welten
      stamm:   { art: 'stamm',   hoechstens: 0.30,
                 bilder: ['bilder/korallenriff/felsbrocken.webp',
                          'bilder/korallenriff/zwei-felsen.webp',
                          'bilder/korallenriff/korallenbank.webp',
                          'bilder/korallenriff/steinbogen.webp',
                          'bilder/korallenriff/muschelhaufen.webp',
                          'bilder/korallenriff/steinplatte.webp'],
                 breite: 0.85, hoehe: 0.20, treffer: 0.40, wirkung: 'hart',
                 farbe: '#8f8a7a', hell: '#c8c2ac', dunkel: '#4f4b40', schnitt: '#e6dcc0' },
      pfuetze: { art: 'algen',   breite: 0.62, hoehe: 0.10, treffer: 0.28, wirkung: 'rutschen',
                 farbe: '#3aa468', hell: '#98e6a8', rand: '#175c3c', halm: '#c4f5c8' }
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
    himmelOben: '#52d6df', himmelMitte: '#cdcbb1', himmelUnten: '#cdcbb1',
    nebel: '#cdcbb1',
    wolke: '#d6fbff', wolkenAlpha: 0.04,
    gras: { hell: '#eed2a3', dunkel: '#dcc397' },
    strasse: { hell: '#778488', dunkel: '#6f7b7e' },
    randstein: { hell: '#ffffff', dunkel: '#ff8d84' },
    linie: '#fff8e6',
    ziel: { hell: '#ffffff', dunkel: '#1d1d1d' }
  },
  // ENDE GEMESSEN

  // Rueckfall ohne Panorama
  strahlen: [
    { x: 0.12, breite: 0.07, schraeg: 0.10 }, { x: 0.52, breite: 0.09, schraeg: 0.12 }, { x: 0.90, breite: 0.07, schraeg: 0.11 }
  ],
  strahlenFarbe: 'rgba(235,255,255,0.20)',

  blasen: { anzahl: 12, farbe: '#ffffff', alpha: 0.6, groesse: 0.007, tempo: 0.06, wehen: 0.012 },

  horizont: [
    { farbe: '#3f9fc0', hoehe: 0.15, tempo: 0.0004, wellen: [[2, 0.55, 0.10], [3, 0.40, 0.55], [7, 0.20, 0.3]] },
    { farbe: '#62b3bd', hoehe: 0.09, tempo: 0.0010, wellen: [[3, 0.50, 0.3], [6, 0.30, 0.8], [13, 0.15, 0.1]] },
    { farbe: '#8cc4b8', hoehe: 0.045, tempo: 0.0018, wellen: [[3, 0.50, 0.0], [7, 0.30, 0.5], [13, 0.15, 0.2]] }
  ],
  wolkenTempo: 0.0003,

  // "schweben": Abstand ueber dem Boden. "gross": Blickfang (nur mit Abstand, nie in Gruppen).
  objekte: {
    geweihkoralle:    { art: 'koralle', bild: 'bilder/korallenriff/geweihkoralle.webp', breite: 0.80, hoehe: 0.95, farbe: '#ff7a50', hell: '#ffc0a0', dunkel: '#a8432a' },
    roehrenschwaemme: { art: 'koralle', bild: 'bilder/korallenriff/roehrenschwaemme.webp', breite: 0.75, hoehe: 0.90, farbe: '#f0b030', hell: '#ffe090', dunkel: '#a06a10' },
    seetang:          { art: 'tang',    bild: 'bilder/korallenriff/seetang.webp', breite: 0.60, hoehe: 1.20, farbe: '#38b26a', hell: '#9be8a8', dunkel: '#1c7243' },
    anemone:          { art: 'koralle', bild: 'bilder/korallenriff/anemone.webp', breite: 0.80, hoehe: 0.70, farbe: '#48c8c0', hell: '#b8f0e8', dunkel: '#1c7a78' },
    hirnkoralle:      { art: 'korallenblock', bild: 'bilder/korallenriff/hirnkoralle.webp', breite: 0.75, hoehe: 0.65, farbe: '#c9a83a', hell: '#f2dc80', dunkel: '#7d6418' },
    faecherkoralle:   { art: 'koralle', bild: 'bilder/korallenriff/faecherkoralle.webp', breite: 0.80, hoehe: 0.95, farbe: '#ff6f7a', hell: '#ffc0c4', dunkel: '#a8333f' },
    seeigel:          { art: 'muschel', bild: 'bilder/korallenriff/seeigel.webp', breite: 0.45, hoehe: 0.38, farbe: '#5d3f7a', hell: '#9d7fc0', dunkel: '#2c1c40' },
    schildkroete:     { art: 'muschel', bild: 'bilder/korallenriff/schildkroete.webp', breite: 0.80, hoehe: 0.55, schweben: 0.70, farbe: '#5a8a5c', hell: '#a6c89a', dunkel: '#2c4a32' },
    manta:            { art: 'muschel', bild: 'bilder/korallenriff/manta.webp', breite: 1.30, hoehe: 0.80, schweben: 1.00, farbe: '#4a5a70', hell: '#a0b0c8', dunkel: '#222c3c' },
    qualle:           { art: 'muschel', bild: 'bilder/korallenriff/qualle.webp', breite: 0.55, hoehe: 0.80, schweben: 0.85, farbe: '#b0c0f0', hell: '#e8f0ff', dunkel: '#7080b8' },
    fischschwarm:     { art: 'muschel', bild: 'bilder/korallenriff/fischschwarm.webp', breite: 1.10, hoehe: 0.60, schweben: 0.60, farbe: '#7fa6c4', hell: '#cfe6f5', dunkel: '#3d5a72' },
    seepferdchen:     { art: 'muschel', bild: 'bilder/korallenriff/seepferdchen.webp', breite: 0.38, hoehe: 0.75, schweben: 0.30, farbe: '#f0a828', hell: '#ffd880', dunkel: '#a06010' },
    kugelfisch:       { art: 'muschel', bild: 'bilder/korallenriff/kugelfisch.webp', breite: 0.55, hoehe: 0.45, schweben: 0.35, farbe: '#d8c060', hell: '#f8ecb0', dunkel: '#80702c' },
    felsbogen:        { art: 'korallenblock', bild: 'bilder/korallenriff/felsbogen.webp', gross: true, breite: 2.10, hoehe: 1.70, farbe: '#7a8aa0', hell: '#b8c6d8', dunkel: '#404c60' },
    riesenmuschel:    { art: 'muschel', bild: 'bilder/korallenriff/riesenmuschel.webp', gross: true, breite: 1.20, hoehe: 1.05, farbe: '#f6c9b8', hell: '#fff0e6', dunkel: '#b9776a' },
    felsnadel:        { art: 'korallenblock', bild: 'bilder/korallenriff/felsnadel.webp', gross: true, breite: 1.20, hoehe: 1.90, farbe: '#7a8aa0', hell: '#b8c6d8', dunkel: '#404c60' },
    grosseFaecher:    { art: 'koralle', bild: 'bilder/korallenriff/faecherkoralle.webp', gross: true, breite: 1.70, hoehe: 2.00, farbe: '#ff6f7a', hell: '#ffc0c4', dunkel: '#a8333f' }
  },

  vielfalt: {
    groesse: [0.8, 1.25],
    gruppe: [0.65, 0.22, 0.13],
    merke: 6,
    blickfangAbstand: 20,
    abschnitt: [30, 70],
    dichten: [
      { schritt: [16, 24], gewicht: 2 },
      { schritt: [7, 10],  gewicht: 5 },
      { schritt: [4, 6],   gewicht: 3 }
    ],
    einblenden: 0.2                    // letzter Teil der Zeichenweite: durchsichtig beginnen
  },

  // Die ersten sechs stehen auch auf der Kachel
  rand: [
    { objekt: 'geweihkoralle',    abstand: [1.9, 3.6] },
    { objekt: 'roehrenschwaemme', abstand: [1.9, 3.4] },
    { objekt: 'seetang',          abstand: [1.85, 3.4] },
    { objekt: 'anemone',          abstand: [1.9, 3.4] },
    { objekt: 'faecherkoralle',   abstand: [1.9, 4] },
    { objekt: 'hirnkoralle',      abstand: [1.9, 4] },
    { objekt: 'schildkroete',     abstand: [2, 5] },
    { objekt: 'seepferdchen',     abstand: [1.9, 3.4] },
    { objekt: 'felsbogen',        abstand: [2.2, 6] },
    { objekt: 'seeigel',          abstand: [1.85, 3] },
    { objekt: 'manta',            abstand: [2.4, 7] },
    { objekt: 'qualle',           abstand: [2, 6] },
    { objekt: 'riesenmuschel',    abstand: [2, 5] },
    { objekt: 'fischschwarm',     abstand: [2.4, 6] },
    { objekt: 'kugelfisch',       abstand: [1.9, 4] },
    { objekt: 'felsnadel',        abstand: [2.4, 8] },
    { objekt: 'grosseFaecher',    abstand: [2.6, 8] }
  ]
};
