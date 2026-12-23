// Eigene Fahrzeuge einer Landschaft (Feld "fahrzeuge"): Schneemobile oder Buggys fuer Spieler und Gegner,
// Pistenraupen oder Laster als Verkehr.
// Die Bilder werden einmal fertig gemacht (auch das Einfaerben) und dann nur noch skaliert.
// Jede Flaeche ist 128 Einheiten breit, der Fuss liegt 5 Einheiten ueber dem unteren Rand (wie bei den Autos).
// Fehlt ein Bild, kommt null zurueck und das Spiel nimmt das Auto.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Fahrzeuge = (function () {
  var PX = 3;             // Bildpunkte je Einheit
  var BREITE = 100;       // Fahrzeugbreite in Einheiten (Trefferflaeche bleibt die des Autos)
  var STAUCHEN = 0.86;    // Pistenraupe etwas flacher, damit sie nicht zu viel verdeckt

  function holen(p) { return Rennen.Bilder && Rennen.Bilder.holen(p); }

  function flaeche(b, h) {
    var c = document.createElement('canvas');
    c.width = b;
    c.height = h;
    return c;
  }

  // graues Schneemobil: nur die lackierten Stellen (Maske) in der Farbe, Helligkeit bleibt
  function faerben(grau, maske, farbe) {
    var w = grau.naturalWidth, h = grau.naturalHeight;
    var c = flaeche(w, h), x = c.getContext('2d'), m = flaeche(w, h).getContext('2d');
    x.drawImage(grau, 0, 0);
    m.drawImage(maske, 0, 0, w, h);
    try {
      var bild = x.getImageData(0, 0, w, h), d = bild.data, md = m.getImageData(0, 0, w, h).data;
      var n = parseInt(farbe.slice(1), 16), f = [n >> 16, n >> 8 & 255, n & 255], i, k, a, hell, v;
      for (i = 0; i < d.length; i += 4) {
        a = md[i + 3] / 255;
        if (!a) continue;
        hell = (d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15) / 175;
        for (k = 0; k < 3; k++) {
          v = hell <= 1 ? f[k] * hell : f[k] + (255 - f[k]) * Math.min(1, (hell - 1) * 1.6);
          d[i + k] += (v - d[i + k]) * a;
        }
      }
      x.putImageData(bild, 0, 0);
    } catch (e) { return null; }
    return c;
  }

  // Licht unter einem schwebenden Fahrzeug. (mx, my) = Mitte, px = Bildpunkte je Einheit
  function licht(x, farbe, mx, my, px) {
    x.save();
    x.translate(mx, my);
    x.scale(1, 0.14);
    var g = x.createRadialGradient(0, 0, 0, 0, 0, 56 * px);
    g.addColorStop(0, farbe);
    g.addColorStop(1, 'rgba(90,230,255,0)');
    x.fillStyle = g;
    x.beginPath();
    x.arc(0, 0, 56 * px, 0, Math.PI * 2);
    x.fill();
    x.restore();
  }

  // F (wahlweise): schweben = Abstand zum Boden, leuchtfleck = Farbe des Lichts darunter (Raumschiffe)
  function setzen(quelle, stauchen, F, breite) {
    var B = breite || BREITE;           // gezeichnete Breite in Einheiten
    var w = quelle.naturalWidth || quelle.width, h = quelle.naturalHeight || quelle.height;
    var hoch = B * h / w * stauchen;
    var frei = F && F.schweben || 0;
    var c = flaeche(128 * PX, Math.round((hoch + 6 + frei) * PX));
    var x = c.getContext('2d');
    if (F && F.leuchtfleck) licht(x, F.leuchtfleck, c.width / 2, c.height - 8 * PX, PX);
    c.oben = c.height - (5 + frei) * PX - hoch * PX;     // wo im Bild das Fahrzeug beginnt
    x.drawImage(quelle, (128 - B) / 2 * PX, c.oben, B * PX, hoch * PX);
    c.hoch = hoch * PX;
    c.breit = B * PX;
    return c;
  }

  function leuchte(x, px, py, r, farbe) {
    var g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, farbe);
    g.addColorStop(0.45, farbe);
    g.addColorStop(1, 'rgba(255,60,0,0)');
    x.fillStyle = g;
    x.beginPath();
    x.arc(px, py, r, 0, Math.PI * 2);
    x.fill();
  }

  return {
    faerben: faerben,
    licht: licht,
    // farbe: Nummer in Rennen.Autos.FARBEN; spieler: immer das eingefaerbte graue Schneemobil
    mobil: function (daten, farbe, bremst, spieler) {
      var F = daten.fahrzeuge;
      if (!F) return null;
      var quelle = !spieler && holen(F.farbig[F.mischen ? farbe % F.farbig.length : farbe]);
      if (!quelle) {
        var grau = holen(F.grau), maske = holen(F.maske);
        quelle = grau && maske && faerben(grau, maske, Rennen.Autos.FARBEN[farbe].oben);
      }
      if (!quelle) return null;
      var c = setzen(quelle, F.mischen ? F.stauchen : 1, F, F.breite);
      // Bremslicht: [Anteil der Breite von der Mitte, Anteil der Hoehe, Radius]; ohne Angabe wie beim Schneemobil
      if (bremst) (F.bremse || [[0, 0.615, 13]]).forEach(function (l) {
        leuchte(c.getContext('2d'), c.width / 2 + l[0] * c.breit, c.oben + c.hoch * l[1], l[2] * PX, 'rgba(255,40,30,0.95)');
      });
      return c;
    },

    // Pistenraupe von hinten; blink: -1 links, 1 rechts, 0 aus
    verkehr: function (daten, farbe, blink, form) {
      var F = daten.fahrzeuge;
      var nr = F && F.mischen ? farbe * 3 + Rennen.Verkehr.FORMEN.indexOf(form) : farbe;
      var foto = F && holen(F.verkehr[nr % F.verkehr.length]);
      if (!foto) return null;
      var c = setzen(foto, F.stauchen || STAUCHEN, F), l = F.blinker || { x: 0.27, y: 0.15 };
      if (blink) leuchte(c.getContext('2d'), c.width / 2 + blink * BREITE * l.x * PX, c.oben + c.hoch * l.y, 10 * PX, 'rgba(255,190,0,1)');
      return c;
    }
  };
})();
