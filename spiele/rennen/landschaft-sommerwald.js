// Landschaft "Sommerwald": Farben, Himmel, Horizont, Randobjekte, Hindernisarten und Sterne.
// Hier steht nur, WIE die Welt aussieht und WAS darin steht. Wo die Strasse langfuehrt, steht in
// strecke-daten.js (feste Strecke) und strecke-zufall.js (neue Strecke je Nummer).
// Eine weitere Landschaft (zum Beispiel Winter oder Strand) ist eine weitere Datei mit derselben Form wie diese.
// Sie traegt sich in Rennen.Landschaften ein; strecke.js, zeichnen.js und der Streckengenerator bleiben unveraendert.
// Neue Arten von Randobjekten zeichnet objekte.js.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;
Rennen.Landschaften = Rennen.Landschaften || {};

Rennen.Landschaften.sommerwald = {

  name: 'Sommerwald',
  // Kleines Bild fuer den Knopf auf dem Startbild (Innenteil einer SVG, Flaeche 60 x 50)
  symbol: '<rect x="1" y="1" width="58" height="48" rx="8" fill="#9fd6ff"/><rect x="1" y="36" width="58" height="13" rx="6" fill="#4caf50"/><rect x="27" y="28" width="6" height="14" fill="#7a4a21"/><path d="M30 6L15 26h30z" fill="#2e8b3a"/><path d="M30 14L12 36h36z" fill="#37a047"/>',


  // Hindernisse. Die Zahl je Runde steht in schwierigkeit.js.
  //   treffer: halbe Breite der Trefferflaeche (in halben Strassenbreiten, die Strasse ist -1 bis 1)
  //   wirkung: 'hart' (Tempoverlust und Schleudern) oder 'rutschen' (Pfuetze)
  hindernisse: {
    arten: {
      fels:    { art: 'fels',    breite: 0.34, hoehe: 0.27, treffer: 0.14, wirkung: 'hart',
                 farbe: '#8d8f99', hell: '#b9bcc7', dunkel: '#62646f' },
      stamm:   { art: 'stamm',   breite: 0.85, hoehe: 0.20, treffer: 0.40, wirkung: 'hart',
                 farbe: '#9a6236', hell: '#c08650', dunkel: '#6b4122', schnitt: '#e6c48f' },
      pfuetze: { art: 'pfuetze', breite: 0.62, hoehe: 0.10, treffer: 0.28, wirkung: 'rutschen',
                 farbe: '#5aa8d6', hell: '#bfe5f7' }
    },
    // Ereignisse. gewicht: wie oft im Verhaeltnis zu den anderen.
    //   einzeln: ein Hindernis in einer Spur; doppelt: zwei Felsen nebeneinander, eine Spur bleibt frei;
    //   slalom: zwei Felsen kurz hintereinander in verschiedenen Spuren.
    ereignisse: [
      { muster: 'einzeln', objekte: ['fels', 'stamm'], gewicht: 5 },
      { muster: 'einzeln', objekte: ['pfuetze'],        gewicht: 3 },
      { muster: 'doppelt', objekte: ['fels'],           gewicht: 2 },
      { muster: 'slalom',  objekte: ['fels', 'stamm'],  gewicht: 1 }
    ],
    // Wo nichts stehen darf
    regeln: {
      maxKurve: 2.2,        // keine Hindernisse in oder kurz vor engen Kurven
      kurveUmkreis: 10,     // so viele Teilstuecke davor und danach zaehlen mit
      sichtVorher: 60,      // so viele Teilstuecke vorher muss man das Hindernis schon sehen koennen (Kuppen)
      freiNachStart: 40,    // Teilstuecke nach der Ziellinie ohne Hindernisse
      freiVorStart: 24      // Teilstuecke vor der Ziellinie ohne Hindernisse (Startaufstellung)
    }
  },

  // Sterne. Muster werden auf die Strecke verteilt, dazu Reihen neben einem Teil der Hindernisse.
  sterne: {
    art: { art: 'stern', breite: 0.16, hoehe: 0.16, treffer: 0.22, farbe: '#ffc928', hell: '#fff0a0', dunkel: '#e8961a' },
    muster: [
      { name: 'reihe',    anzahl: 7, abstand: 3, gewicht: 3 },
      { name: 'bogen',    anzahl: 9, abstand: 3, gewicht: 3 },
      { name: 'zickzack', anzahl: 8, abstand: 3, gewicht: 2 }
    ],
    musterAbstand: 28,          // Teilstuecke zwischen zwei Mustern
    beiHindernis: 0.2           // Anteil der Hindernisse mit einer Sternreihe in der freien Nachbarspur
  },

  farben: {
    himmelOben: '#4d9de0',
    himmelUnten: '#d9eefb',
    nebel: '#d9eefb',
    wolke: '#ffffff',
    gras: { hell: '#5dbd51', dunkel: '#52b248' },
    strasse: { hell: '#7b7d83', dunkel: '#74767c' },
    randstein: { hell: '#e63b40', dunkel: '#ffffff' },
    linie: '#f5f5f5',
    ziel: { hell: '#ffffff', dunkel: '#1d1d1d' }
  },

  // Landschaft am Horizont, von hinten (fern) nach vorne (nah).
  // wellen: [Zacken pro Bildbreite (ganze Zahl), Staerke 0 bis 1, Verschiebung]
  // tempo: wie schnell die Ebene in Kurven mitzieht.
  horizont: [
    { farbe: '#a7bfda', hoehe: 0.20, tempo: 0.0005, wellen: [[2, 0.50, 0.3], [5, 0.28, 1.2], [11, 0.14, 2.5]] },
    { farbe: '#86b98f', hoehe: 0.11, tempo: 0.0010, wellen: [[3, 0.50, 0.0], [7, 0.30, 1.7], [13, 0.12, 0.4]] },
    { farbe: '#4f9d5b', hoehe: 0.05, tempo: 0.0018, wellen: [[17, 0.45, 0.0], [29, 0.30, 2.1], [41, 0.15, 0.9]] }
  ],
  wolkenTempo: 0.0003,

  // Aussehen der Randobjekte. breite und hoehe in halben Strassenbreiten.
  objekte: {
    laubbaum: { art: 'laubbaum', breite: 1.15, hoehe: 1.9,  stamm: '#7b4d2c', krone: '#2f9b47', kroneHell: '#52c065' },
    tanne:    { art: 'tanne',    breite: 0.85, hoehe: 2.1,  stamm: '#6d4529', nadeln: '#1e7c55', nadelnHell: '#34a36d' },
    busch:    { art: 'busch',    breite: 0.75, hoehe: 0.45, farbe: '#3f9d4b', hell: '#5fc06a' },
    rundbaum: { art: 'laubbaum', breite: 1.35, hoehe: 1.7,  stamm: '#85552f', krone: '#e0a82e', kroneHell: '#f1c95a' }
  },

  // Wo Randobjekte stehen. Jede Zeile gilt fuer die ganze Strecke:
  //   schritt: alle wie viele Teilstuecke ein Objekt kommt
  //   abstand: Abstand der Innenkante von der Strassenmitte (Strassenrand = 1)
  //   Der Abstand muss groesser als 1,75 bleiben, damit das Auto nie hineinfaehrt.
  rand: [
    { objekt: 'laubbaum', schritt: 6, versatz: 0, abstand: [1.9, 3.2], seiten: 'beide' },
    { objekt: 'tanne',    schritt: 7, versatz: 3, abstand: [1.9, 3.6], seiten: 'beide' },
    { objekt: 'busch',    schritt: 4, versatz: 1, abstand: [1.8, 2.8], seiten: 'beide' },
    { objekt: 'rundbaum', schritt: 23, versatz: 5, abstand: [2.2, 3.6], seiten: 'beide' },
    { objekt: 'tanne',    schritt: 5, versatz: 2, abstand: [4.5, 11],  seiten: 'beide' },
    { objekt: 'laubbaum', schritt: 6, versatz: 1, abstand: [6, 14],    seiten: 'beide' }
  ]
};
