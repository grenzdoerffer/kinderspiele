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

  // Auswahl auf dem Startbild: eine der drei Landschaften oder 'zufall'
  gueltig: function (wahl) {
    return wahl === 'zufall' || Rennen.LandschaftWahl.reihenfolge.indexOf(wahl) >= 0;
  },

  // Neue Nummer wuerfeln. Die Ableitung Nummer -> Landschaft bleibt unveraendert, die Wahl ist nur ein Filter:
  //  - feste Landschaft: so lange wuerfeln, bis die abgeleitete Landschaft passt
  //  - 'zufall' (oder keine Angabe): mit anderer Landschaft als die der Nummer "nicht" (wenn moeglich)
  nummerWuerfeln: function (nicht, wahl) {
    var L = Rennen.LandschaftWahl, Z = Rennen.Zufallsstrecke, n, k, alt = nicht === undefined ? null : L.schluessel(nicht);
    if (wahl !== undefined && wahl !== 'zufall' && L.reihenfolge.indexOf(wahl) >= 0) {
      for (k = 0; k < 300; k++) {
        n = Z.nummerWuerfeln(nicht);
        if (L.schluessel(n) === wahl) return n;
      }
      // Sicherheitsnetz (praktisch nie noetig): der Reihe nach suchen
      for (n = Z.ZAHLEN.nummerVon; n <= Z.ZAHLEN.nummerBis; n++) if (n !== nicht && L.schluessel(n) === wahl) return n;
      return n;
    }
    for (k = 0; k < 60; k++) {
      n = Z.nummerWuerfeln(nicht);
      if (alt === null || L.schluessel(n) !== alt) return n;
    }
    return n;
  }
};
