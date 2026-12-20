// Welche Landschaft zu welcher Streckennummer gehoert. Aus der Nummer folgt immer dieselbe Landschaft
// (Sommerwald, Winterberge und Wueste sind gleich wahrscheinlich). Eine weitere Landschaft: Datei laden, hier eintragen.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.LandschaftWahl = {

  reihenfolge: ['sommerwald', 'winterberge', 'wueste'],

  // Name (Schluessel in Rennen.Landschaften) zur Nummer
  schluessel: function (nummer) {
    var h = Math.imul(nummer | 0, 2654435761) >>> 0;
    h = (h ^ (h >>> 15)) >>> 0;
    h = Math.imul(h, 2246822519) >>> 0;
    h = (h ^ (h >>> 13)) >>> 0;
    return Rennen.LandschaftWahl.reihenfolge[h % Rennen.LandschaftWahl.reihenfolge.length];
  },

  fuer: function (nummer) {
    return Rennen.Landschaften[Rennen.LandschaftWahl.schluessel(nummer)];
  },

  // Neue Nummer wuerfeln, mit anderer Landschaft als die der Nummer "nicht" (wenn moeglich)
  nummerWuerfeln: function (nicht) {
    var L = Rennen.LandschaftWahl, n, k, alt = nicht === undefined ? null : L.schluessel(nicht);
    for (k = 0; k < 60; k++) {
      n = Rennen.Zufallsstrecke.nummerWuerfeln(nicht);
      if (alt === null || L.schluessel(n) !== alt) return n;
    }
    return n;
  }
};
