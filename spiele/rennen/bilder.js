// Bilder der Landschaften (nur eigene Dateien vom selben Server). Sie werden einmal beim Oeffnen der Seite geladen,
// nie im laufenden Rennen. Fehlt eine Datei, bleibt es beim gezeichneten Bild.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Bilder = (function () {
  var geladen = {};
  // dasselbe Versionsanhaengsel wie diese Datei, damit das iPad nach einem Update auch neue Bilder holt
  var src = (document.currentScript && document.currentScript.src) || '';
  var anhang = src.indexOf('?') >= 0 ? src.slice(src.indexOf('?')) : '';

  var B = {
    stand: 0,   // zaehlt mit, sobald alle Bilder da (oder ausgefallen) sind

    holen: function (pfad) { return pfad && geladen[pfad] || null; },

    laden: function (landschaften, fertig) {
      var pfade = {}, k, n, L, offen;
      for (k in landschaften) {
        L = landschaften[k];
        if (L.panorama) pfade[L.panorama] = true;
        if (L.vorschaubild) pfade[L.vorschaubild] = true;
        for (n in L.objekte) if (L.objekte[n].bild) pfade[L.objekte[n].bild] = true;
        for (n in L.hindernisse.arten) {
          if (L.hindernisse.arten[n].bild) pfade[L.hindernisse.arten[n].bild] = true;
          (L.hindernisse.arten[n].bilder || []).forEach(function (p) { pfade[p] = true; });
        }
      }
      pfade = Object.keys(pfade);
      offen = pfade.length;
      if (!offen) return;
      function einer() {
        if (--offen === 0) { B.stand++; fertig(); }
      }
      pfade.forEach(function (pfad) {
        var img = new Image();
        img.onload = function () { geladen[pfad] = img; einer(); };
        img.onerror = einer;
        img.src = pfad + anhang;
      });
    }
  };
  return B;
})();
