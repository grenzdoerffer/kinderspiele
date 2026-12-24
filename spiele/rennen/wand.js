// Waende direkt am Fahrbahnrand (Landschaft mit "wand", z. B. Bergpass): links Fels, rechts Steinmauer.
// Gezeichnet wird je Teilstueck, von hinten nach vorn zusammen mit den Autos (zeichnen.js). Die Flaeche wird in schmale
// senkrechte Streifen geteilt; Lage der Textur perspektivisch richtig, Fuss schraeg wie die Wandlinie.
// Die Oberkante bekommt eine durchgehende Krone, so gibt es keine Treppenstufen.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Wand = {

  STREIFEN: 4,          // schmalster Streifen in Bildpunkten
  STREIFEN_HOECHST: 64, // breitester Streifen
  TOLERANZ: 5,          // so viele Bildpunkte darf die Hoehe je Streifen und Band danebenliegen (die Krone verdeckt das)
  NAH: 40,              // naeher an der Kamera wird abgeschnitten

  // je Seite: Textur, so viele Teilstuecke je Wiederholung, Hoehe der ganzen Textur, Krone, Schatten
  SEITE: {
    fels:  { teile: 30, hoch: 3900, krone: '#5f5b57', kante: '#8d8881', schatten: 'rgba(20,16,30,0.20)' },
    mauer: { teile: 12, hoch: 2500, krone: '#a99a7c', kante: '#d6c9a8', schatten: null }
  },

  bilder: function (daten) {
    var B = Rennen.Bilder, D = daten.wand;
    if (!B) return {};
    var fels = B.holen(D.bilder.fels);
    return { fels: fels && Rennen.Wand.abgedunkelt(fels), mauer: B.holen(D.bilder.mauer) };
  },

  // Der Schatten auf der Felsseite wird einmal in das Bild gerechnet (nicht in jedem Teilstueck darueber gelegt)
  abgedunkelt: function (bild) {
    if (bild.wandSchatten) return bild.wandSchatten;
    var c = document.createElement('canvas');
    c.width = bild.naturalWidth || bild.width; c.height = bild.naturalHeight || bild.height;
    var x = c.getContext('2d');
    x.drawImage(bild, 0, 0);
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = Rennen.Wand.SEITE.fels.schatten;
    x.fillRect(0, 0, c.width, c.height);
    bild.wandSchatten = c;
    return c;
  },

  // n: Entfernung in Teilstuecken. In der Ferne werden 2, 3 oder 6 Teilstuecke zu einer Flaeche zusammengefasst
  // (Zeichenzeit). Die Gruppen liegen fest auf der Strecke, gezeichnet wird mit dem fernsten Teilstueck der Gruppe.
  zeichne: function (zeichner, t, n) {
    var W = Rennen.Wand, S = zeichner.strecke, wand = S.wandH, D = zeichner.daten.wand;
    if (!wand) return;
    if (t.p2.kamera.z <= W.NAH) return;
    var N = S.teile.length, m = (t.index + 1) % N;
    var block = n - t.index % 6;                       // Entfernung des Anfangs des Sechserblocks
    var lang = block > 110 ? 6 : block > 55 ? 3 : block > 24 ? 2 : 1;
    if (t.index % lang !== lang - 1 && t.index !== N - 1) return;
    var nah = S.teile[t.index - t.index % lang];
    lang = t.index - nah.index + 1;
    var flaeche = lang === 1 ? t : { p1: nah.p1, p2: t.p2, index: nah.index, hinten: nah.hinten, nebel: t.nebel };
    var bilder = zeichner.wandBilder || (zeichner.wandBilder = W.bilder(zeichner.daten));
    if (!bilder.fels || !bilder.mauer) zeichner.wandBilder = null;
    var halb = Rennen.Technik.strassenBreite * D.abstand, k, seite;
    for (k = 0; k < 2; k++) {
      seite = k === 0 ? -1 : 1;
      var art = k === 0 ? 'fels' : 'mauer', i = nah.index;
      W.flaeche(zeichner, flaeche, seite * halb, wand.hoch[k][i], wand.hoch[k][m], art, bilder[art], lang);
      if (wand.sockel[k][i] > 1 || wand.sockel[k][m] > 1)
        W.flaeche(zeichner, flaeche, seite * halb * 0.997, wand.sockel[k][i], wand.sockel[k][m], 'mauer', bilder.mauer, lang);
    }
  },

  // Eine Wandflaeche eines Teilstuecks. versatz: seitliche Lage in Welteinheiten, h1/h2: Hoehe vorne und hinten
  flaeche: function (zeichner, t, versatz, h1, h2, art, bild, lang) {
    var W = Rennen.Wand, A = W.SEITE[art], ctx = zeichner.ctx, B = zeichner.breite, H = zeichner.hoehe;
    var p1 = t.p1.kamera, p2 = t.p2.kamera, tiefe = t.p1.schirm.scale * p1.z;
    var u1 = 0, z1 = p1.z, x1 = p1.x, y1 = p1.y, w1 = h1;
    if (z1 < W.NAH) {                                  // vorderes Ende vor der Kamera: abschneiden
      u1 = (W.NAH - z1) / (p2.z - z1);
      x1 += (p2.x - x1) * u1; y1 += (p2.y - y1) * u1; w1 += (h2 - h1) * u1; z1 = W.NAH;
      tiefe = t.p2.schirm.scale * p2.z;
    }
    if (!(tiefe > 0)) return;
    var s1 = tiefe / z1, s2 = tiefe / p2.z;
    var xa = B / 2 + s1 * (x1 + versatz) * B / 2, xb = B / 2 + s2 * (p2.x + versatz) * B / 2;
    if ((xa < 0 && xb < 0) || (xa > B && xb > B)) return;
    var ya = H / 2 - s1 * y1 * H / 2, yb = H / 2 - s2 * p2.y * H / 2;
    var ha = w1 * s1 * H / 2, hb = h2 * s2 * H / 2;
    var oben = t.hinten;
    if (Math.min(ya - ha, yb - hb) >= oben || Math.max(ha, hb) < 0.6) return;
    var breit = xb - xa, abs = Math.abs(breit);
    if (abs < 0.05) return;
    // sichtbarer Ausschnitt (Anteile 0 bis 1 entlang der Flaeche im Bild)
    var a0 = Math.max(0, Math.min((0 - xa) / breit, (B - xa) / breit)), a1 = Math.min(1, Math.max((0 - xa) / breit, (B - xa) / breit));
    if (a1 <= a0) return;
    var kappen = Math.max(ya, yb) > oben;
    if (kappen) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, B, Math.max(0, oben)); ctx.clip(); }

    // So wenige Streifen wie moeglich (Zeichenzeit): genug fuer die Perspektive in der Flaeche und fuer die Schraege
    // der Oberkante. Ferne Teilstuecke bekommen einen einzigen Streifen.
    var steig = (yb - ya) / breit, waechst = (hb - ha) / breit, i, j, a, b, m;
    var za = 1 / s1, zb = 1 / s2;
    var sichtbar = (a1 - a0) * abs, aendert = Math.abs(hb - ha) * (a1 - a0), schief = Math.abs(s1 / s2 - 1) * (a1 - a0);
    // Wo sich die Hoehe im Bild schnell aendert, wird jeder Streifen in Baender geteilt, jedes mit eigener Schraege:
    // so laufen die Steinreihen durch und bilden keine Treppen.
    var baender = aendert < W.TOLERANZ ? 1 : Math.max(1, Math.min(3, Math.ceil(Math.abs(waechst) * 3)));
    var anzahl = Math.max(1, Math.ceil(aendert / (baender * W.TOLERANZ)), Math.ceil(schief * 8), Math.ceil(sichtbar / W.STREIFEN_HOECHST));
    anzahl = Math.min(anzahl, Math.max(1, Math.ceil(sichtbar / W.STREIFEN)));
    var schritt = (a1 - a0) / anzahl, pa, pb, xl, xr, sh;
    if (bild) {
      var quelle = bild.naturalWidth || bild.width, hoeheQ = bild.naturalHeight || bild.height;
      var index = t.index % A.teile, je = quelle / A.teile, weit = je * lang;
      for (i = 0; i < anzahl; i++) {
        a = a0 + i * schritt; b = a + schritt;
        pa = a * za / ((1 - a) * zb + a * za); pb = b * za / ((1 - b) * zb + b * za);
        var mitte = (a + b) / 2, pm = mitte * za / ((1 - mitte) * zb + mitte * za);
        xl = xa + breit * (breit > 0 ? a : b); xr = xa + breit * (breit > 0 ? b : a);
        var w = xr - xl, xm = (xl + xr) / 2, fuss = ya + steig * (xm - xa), h = ha + (hb - ha) * mitte;
        if (h <= 0.3) continue;
        sh = Math.max(1, hoeheQ * Math.min(1, (w1 + (h2 - w1) * pm) / A.hoch));     // Ausschnitt der Textur fuer diese Hoehe
        var qa = u1 + (1 - u1) * pa, qb = u1 + (1 - u1) * pb;
        var qx = index * je + qa * weit, qw = Math.max(0.05, (qb - qa) * weit);
        if (qx + qw > quelle) qx = quelle - qw;
        for (j = 0; j < baender; j++) {
          var f0 = j / baender, f1 = (j + 1) / baender, fm = (f0 + f1) / 2, halbH = h / baender / 2;
          m = steig - waechst * fm;
          ctx.setTransform(1, m, 0, 1, xl, fuss - fm * h - m * w / 2);
          ctx.drawImage(bild, qx, hoeheQ - sh * f1, qw, sh / baender, 0, -halbH - 1, w + 0.7, 2 * halbH + 2);      // Baender ueberlappen: keine Naehte
        }
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }

    // Schatten und Dunst, dann die Krone (verdeckt die kleinen Stufen der Streifen)
    var xA = xa + breit * a0, xB = xa + breit * a1, yA = ya + (yb - ya) * a0, yB = ya + (yb - ya) * a1;
    var hA = ha + (hb - ha) * a0, hB = ha + (hb - ha) * a1, r = breit > 0 ? 0.6 : -0.6;
    function vier(farbe, o1, u_1, o2, u_2) {
      ctx.fillStyle = farbe;
      ctx.beginPath();
      ctx.moveTo(xA, o1); ctx.lineTo(xB + r, o2); ctx.lineTo(xB + r, u_2); ctx.lineTo(xA, u_1);
      ctx.fill();
    }
    if (!bild) vier(A.krone, yA - hA, yA, yB - hB, yB);
    var dicke = Math.max(Math.abs(hB - hA) / anzahl + 1.5, 130 * Math.max(s1, s2) * H / 2 * 0.5);
    var dA = Math.max(1, Math.min(dicke, 110 * s1 * H / 2 + Math.abs(hb - ha) / abs * W.STREIFEN)), dB = Math.max(1, 110 * s2 * H / 2 + Math.abs(hb - ha) / abs * W.STREIFEN);
    var oA = yA - hA, oB = yB - hB;
    vier(A.krone, oA - 0.5, oA + dA, oB - 0.5, oB + dB);
    if (dA > 3) vier(A.kante, oA - 0.5, oA + dA * 0.35, oB - 0.5, oB + dB * 0.35);
    var dunst = Math.min(0.92, 1 - t.nebel);
    if (dunst > 0.02) {
      ctx.globalAlpha = dunst;
      vier(zeichner.daten.farben.nebel, oA - 0.5, yA + 0.5, oB - 0.5, yB + 0.5);
      ctx.globalAlpha = 1;
    }
    if (kappen) ctx.restore();
  },

  // Funken an der Seite, die die Wand beruehrt (in Zeicheneinheiten des Autos: Breite 100, Fuss bei 0)
  funken: function (ctx, z) {
    var seite = z.funkSeite, staerke = Math.min(1, z.funken * 5), i, f, w, x, y, dx, dy, mx = seite * 50, my = -22;
    ctx.save();
    ctx.lineCap = 'round';
    // gluehende Stelle, wo das Auto die Wand beruehrt
    ctx.globalAlpha = staerke * (0.7 + 0.3 * Math.sin(z.zeitGesamt * 40));
    var g = ctx.createRadialGradient(mx, my, 0, mx, my, 22);
    g.addColorStop(0, 'rgba(255,246,200,0.95)');
    g.addColorStop(0.45, 'rgba(255,170,40,0.6)');
    g.addColorStop(1, 'rgba(255,120,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(mx, my, 22, 0, Math.PI * 2); ctx.fill();
    // Funken spruehen nach hinten, oben und unten weg
    for (i = 0; i < 26; i++) {
      f = (z.zeitGesamt * 3.7 + i * 0.6180339) % 1;
      w = (i * 0.7548776) % 1;
      dx = -seite * (w - 0.35) * 52;
      dy = ((i * 0.3819) % 1 - 0.65) * 66;
      x = mx + dx * f;
      y = my + dy * f + 34 * f * f;
      ctx.globalAlpha = staerke * (1 - f * f);
      ctx.strokeStyle = i % 3 ? '#ffd23c' : '#fff8d8';
      ctx.lineWidth = i % 3 ? 2.6 : 3.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - dx * 0.22, y - (dy + 68 * f) * 0.22);
      ctx.stroke();
    }
    ctx.restore();
  }
};
