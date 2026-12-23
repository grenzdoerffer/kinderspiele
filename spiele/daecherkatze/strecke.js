// Die Strecken als Daten, getrennt vom Programm. Weitere Strecken = weiterer Eintrag.
// Werte dürfen [leicht, mittel, schwer] sein.
// Je Teil: l = Lücke zum Dach davor, b = Breite, dh = Höhenunterschied zum Dach davor (nach oben).
// gw: Glühwürmchen auf dem Dach [Anteil der Breite, Höhe darüber]; lg: in der Lücke davor [Anteil, Höhe über dem Dach davor].
// laterne: Anteil der Breite. markise: ab = Abstand vom vorigen Dach (liegt 140 tiefer).
// welt: Name und Bilder der Welt (Ordner bilder/), siehe bilder.js. Neue Welt = neuer Eintrag mit eigenen Bildern.
// korb: bewegte Plattform in der Lücke (achse 'x' oder 'y', weg = Ausschlag, periode in Sekunden).
// broeckel: 1 = Ziegel, die nach dem Betreten wackeln und fallen. name 'turm' = Dach mit dem Uhrturm.
(function (ziel) {
  'use strict';
  const STRECKEN = {
    strecke1: {
      name: 'Altstadt',
      welt: { hintergrund: 'hintergrund-stadt', grund: '#0c1535', waende: ['wand-fachwerk', 'wand-ziegel', 'wand-blau'], kante: 'dachkante',
        laterne: ['laterne-aus', 'laterne-an'], feder: 'markise', korb: 'korb', turm: 'uhrturm',
        // Erzählkarten: erste = beim ersten Start auf dem Gerät (und über "Geschichte"), davor = vor dieser Welt, danach = nach dem letzten Turm
        karten: { erste: [
          { bild: 'karte-1-dunkle-stadt', text: 'Das Licht ist aus! In der ganzen Stadt brennt keine Lampe mehr.' },
          { bild: 'karte-2-gluehwuermchen', text: 'Sammle die Glühwürmchen! Sie bringen das Licht zurück.' },
          { bild: 'karte-3-laterne', text: 'Zünde die Laternen an und lauf zum Uhrturm. Seine Tür führt weiter.' }
        ] } },
      zielAb: 640,
      teile: [
        { b: 900, gw: [[0.7, 25]] },
        { l: [80, 135, 145], b: [520, 375, 325], lg: [[0.5, 90]] },
        { b: [400, 275, 240], dh: 45 },
        { b: [380, 260, 220], dh: 45 },
        { l: [110, 200, 205], b: [500, 340, 270], dh: -40, lg: [[0.5, 100]] },
        { l: [130, 225, 230], b: [460, 310, 255], gw: [[0.5, 230]] },
        { l: [100, 185, 190], b: [560, 405, 375], dh: -50, laterne: 0.35, gw: [[0.8, 25]] },
        { b: 460, dh: 45 },
        { b: 440, dh: -45 },
        { l: [130, 225, 240], b: [420, 275, 220], lg: [[0.5, 110]] },
        { b: [600, 405, 355], dh: [172, 182, 192], name: 'doppel', gw: [[0.6, 25]] },
        { l: [100, 200, 205], b: [420, 285, 240], dh: -90, lg: [[0.5, 80]] },
        { l: [110, 200, 205], b: [320, 145, 130], broeckel: [0, 0, 1] },
        { l: [110, 200, 205], b: [480, 325, 270], dh: 20, gw: [[0.7, 130]] },
        { l: [130, 420, 440], b: [520, 355, 305], lg: [[0.5, 120]],
          korb: [null, { ab: 135, b: 160, achse: 'x', weg: 85, periode: 3.6 }, { ab: 160, b: 130, achse: 'x', weg: 100, periode: 3.2 }] },
        { l: [110, 200, 215], b: [560, 405, 375], dh: 30, laterne: 0.3, gw: [[0.75, 25]] },
        { b: 460, dh: 45 },
        { b: 440, dh: -45 },
        { b: [440, 310, 270], dh: [172, 182, 194], name: 'doppel', gw: [[0.5, 25]] },
        { l: [140, 240, 250], b: [420, 275, 220], dh: -100, lg: [[0.5, 60]] },
        { l: [120, 215, 230], b: [420, 275, 220], dh: -60, gw: [[0.5, 230]] },
        { l: [110, 0, 0], b: [360, 265, 245], dh: [60, 176, 186], name: 'stufe' },
        { l: [100, 185, 190], b: [420, 290, 255], dh: -30, lg: [[0.5, 90]] },
        { l: [150, 240, 240], b: 1100, name: 'turm' }
      ]
    },
    strecke2: {
      name: 'Hafen',
      welt: { hintergrund: 'hintergrund-hafen', grund: '#396e79', waende: ['wand-holz', 'wand-stein', 'wand-ziegel'], kante: 'stegkante',
        laterne: ['schiffslaterne-aus', 'schiffslaterne-an'], feder: 'segel', korb: 'korb', turm: 'leuchtturm', strahl: true,
        karten: {
          davor: [{ bild: 'karte-4-hafen', text: 'Hinter der Tür liegt der Hafen. Auch hier ist es dunkel. Lauf zum Leuchtturm!' }],
          danach: [{ bild: 'karte-5-alles-leuchtet', text: 'Stadt und Hafen leuchten wieder. Doch da ist noch eine Tür!' }]
        } },
      zielAb: 640,
      teile: [
        { b: 900 },
        { l: [360, 370, 380], b: [620, 420, 375], dh: -30, markise: { ab: 80, b: [220, 155, 145] }, lg: [[0.45, 60], [0.75, 120]] },
        { l: [120, 215, 215], b: [560, 405, 375], gw: [[0.8, 25]] },
        { b: 460, dh: 45 },
        { b: 440, dh: -45 },
        { l: [150, 255, 265], b: [380, 245, 205], lg: [[0.5, 120]] },
        { l: [140, 300, 320], b: [420, 275, 240], gw: [[0.5, 25]],
          korb: [null, { ab: 85, b: 140, achse: 'y', weg: 55, periode: 3 }, { ab: 100, b: 120, achse: 'y', weg: 70, periode: 2.8 }] },
        { laterne: 0.4, b: [420, 290, 255], dh: [172, 184, 194], name: 'doppel', gw: [[0.6, 25]] },
        { l: [150, 255, 265], b: [360, 225, 185], dh: -70, lg: [[0.5, 90]] },
        { l: [110, 200, 205], b: [300, 145, 130], dh: -40, broeckel: [0, 0, 1], gw: [[0.5, 25]] },
        { l: [100, 185, 180], b: [300, 145, 130], broeckel: [0, 0, 1], gw: [[0.5, 130]] },
        { l: [120, 225, 230], b: [560, 390, 355], dh: 20 },
        { b: 460, dh: 45, gw: [[0.5, 120]] },
        { b: 440, dh: -45 },
        { laterne: 0.35, l: [160, 265, 275], b: [360, 225, 195], lg: [[0.5, 120]] },
        { b: [300, 200, 180], dh: 55 },
        { b: [300, 200, 180], dh: 55, gw: [[0.5, 230]] },
        { l: [170, 280, 290], b: [420, 275, 220], dh: -120, lg: [[0.5, 40]] },
        { l: [150, 430, 450], b: [420, 290, 255], lg: [[0.5, 120]],
          korb: [null, { ab: 140, b: 150, achse: 'x', weg: 90, periode: 3 }, { ab: 165, b: 130, achse: 'x', weg: 105, periode: 2.8 }] },
        { l: [180, 280, 275], b: [380, 245, 205], dh: -30, lg: [[0.5, 130]] },
        { b: 460, dh: 45 },
        { b: 440, dh: -45 },
        { l: [150, 240, 240], b: 1100, name: 'turm' }
      ]
    },
    strecke3: {
      name: 'Rummelplatz',
      welt: { hintergrund: 'hintergrund-rummel', grund: '#332256', waende: ['wand-streifen', 'wand-bullauge', 'wand-nachtblau'], kante: 'budenkante-aus', kanteAn: 'budenkante-an',
        laterne: ['kugellampe-aus', 'kugellampe-an'], feder: 'trampolin', korb: 'gondel', turm: 'station', rad: ['riesenrad-aus', 'riesenrad-an'], dinge: ['dampfrohr', 'taube'],
        karten: {
          davor: [{ bild: 'karte-6-rummelplatz', text: 'Hinter der Tür schläft der alte Rummelplatz. Weck das Riesenrad!' }],
          danach: [{ bild: 'karte-7-riesenrad', text: 'Alles leuchtet wieder: Stadt, Hafen und Rummelplatz. Danke, kleine Katze!' }]
        } },
      zielAb: 640,
      teile: [
        { b: 900, gw: [[0.7, 25]], tauben: { at: 0.6, n: 3 } },
        { l: [90, 164, 150], b: [480, 302, 300], dh: 50, lg: [[0.5, 90]] },
        { b: [360, 212, 220], dh: 55 },
        { b: [360, 212, 220], dh: 55, gw: [[0.5, 120]] },
        { l: [110, 234, 220], b: [460, 282, 280], dh: -130, lg: [[0.5, 60]] },
        // zwei Trampoline hintereinander
        { l: [560, 664, 660], b: [560, 362, 360], lg: [[0.42, 80], [0.76, 110]],
          markise: { ab: [70, 80, 90], b: [240, 180, 160] }, markise2: { ab: [350, 370, 385], b: [240, 170, 150] } },
        { b: 450, dh: 45, dampf: [null, null, { at: 0.64, periode: 3.3, phase: 1.6 }] },
        { b: [440, 310, 270], dh: [172, 182, 194], name: 'doppel', gw: [[0.5, 25]] },
        { l: [120, 234, 220], b: [380, 212, 210], dh: -110 },
        { l: [110, 224, 210], b: [420, 252, 250], dh: -110, laterne: 0.4 },
        // ab Mittel eine Kette aus zwei Gondeln
        { l: [130, 644, 640], b: [480, 302, 300], lg: [[0.5, 110]],
          korb: [null, { ab: 105, b: 150, achse: 'x', weg: 55, periode: 3.4 }, { ab: 110, b: 130, achse: 'x', weg: 65, periode: 3 }],
          korb2: [null, { ab: 365, b: 150, achse: 'y', weg: 50, periode: 3 }, { ab: 380, b: 130, achse: 'y', weg: 65, periode: 2.8 }] },
        { b: 460, dh: 45, dampf: [{ at: 0.62, periode: 5.2 }, { at: 0.62, periode: 4.2 }, { at: 0.62, periode: 3.3 }] },
        { b: 440, dh: 45, tauben: { at: 0.45, n: 3 } },
        { l: [120, 244, 230], b: [320, 112, 130], dh: -80, broeckel: [0, 0, 1], gw: [[0.5, 130]] },
        { l: [100, 214, 195], b: [500, 312, 300], dh: -60 },
        { l: [360, 380, 390], b: [520, 360, 330], dh: 40, markise: { ab: 80, b: [220, 160, 150] }, lg: [[0.45, 60], [0.75, 120]], tauben: { at: 0.5, n: 2 } },
        { b: [300, 162, 180], dh: 55 },
        { b: [300, 162, 180], dh: 55, gw: [[0.5, 230]] },
        { l: [170, 304, 290], b: [420, 237, 230], dh: -150, lg: [[0.5, 40]] },
        { l: [140, 264, 250], b: [420, 237, 230], laterne: 0.35 },
        { b: [440, 310, 270], dh: [172, 182, 194], name: 'doppel', gw: [[0.5, 25]] },
        { l: [150, 284, 270], b: [400, 232, 230], dh: -100 },
        { l: [130, 454, 450], b: [420, 252, 255], lg: [[0.5, 120]],
          korb: [null, { ab: 140, b: 150, achse: 'x', weg: 90, periode: 3 }, { ab: 165, b: 130, achse: 'x', weg: 105, periode: 2.8 }] },
        { l: [150, 264, 240], b: 1100, name: 'turm', dampf: [null, { at: 0.3, periode: 4.2, phase: 2 }, { at: 0.3, periode: 3.3, phase: 0.8 }] }
      ]
    }
  };
  if (typeof module !== 'undefined') module.exports = STRECKEN; else ziel.STRECKEN = STRECKEN;
})(typeof window !== 'undefined' ? window : globalThis);
