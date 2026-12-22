// Die Strecken als Daten, getrennt vom Programm. Weitere Strecken = weiterer Eintrag.
// Je Dach: luecke = Abstand zum Dach davor, breite, hoehe (nach oben; 0 = Starthöhe).
// markise (liegt in der Lücke davor): ab = Abstand vom Ende des vorigen Dachs, breite, hoehe.
// zielAb: Lage des Uhrturms auf dem letzten Dach.
(function (ziel) {
  'use strict';
  const STRECKEN = {
    test: {
      name: 'Teststrecke',
      zielAb: 640,
      teile: [
        { breite: 760, hoehe: 0 },                                   // Anlauf
        { luecke: 90, breite: 520, hoehe: 0 },                       // schmale Lücke
        { breite: 380, hoehe: 50 },                                  // Stufe hoch
        { breite: 320, hoehe: 100 },                                 // noch eine Stufe
        { luecke: 120, breite: 460, hoehe: 60 },                     // Stufe runter
        { luecke: 150, breite: 400, hoehe: 60 },
        { breite: 360, hoehe: -20 },
        { luecke: 130, breite: 420, hoehe: 30 },
        { luecke: 180, breite: 460, hoehe: 30 },
        { breite: 380, hoehe: 100 },
        { luecke: 210, breite: 520, hoehe: 40 },                     // breite Lücke
        { breite: 540, hoehe: 240, name: 'doppel' },                 // nur mit Doppelsprung
        { luecke: 120, breite: 380, hoehe: 140 },
        { breite: 380, hoehe: 60 },
        { luecke: 170, breite: 340, hoehe: 60 },
        { luecke: 100, breite: 330, hoehe: 110 },
        { luecke: 360, breite: 560, hoehe: 80, markise: { ab: 80, breite: 210, hoehe: -30 }, name: 'nachMarkise' },
        { luecke: 160, breite: 340, hoehe: 40 },
        { luecke: 190, breite: 360, hoehe: 40 },
        { breite: 260, hoehe: 90 },
        { breite: 260, hoehe: 140 },
        { luecke: 150, breite: 400, hoehe: 80 },
        { luecke: 230, breite: 480, hoehe: 20 },                     // breiteste Lücke, abwärts
        { luecke: 120, breite: 320, hoehe: 70 },
        { luecke: 150, breite: 320, hoehe: 20 },
        { luecke: 140, breite: 1100, hoehe: 40, name: 'turm' }       // Ziel am Uhrturm
      ]
    }
  };
  if (typeof module !== 'undefined') module.exports = STRECKEN; else ziel.STRECKEN = STRECKEN;
})(typeof window !== 'undefined' ? window : globalThis);
