// Eistunnel (tunnel.js, form 'bogen'): gewoelbte Eishoehle im Gletscher. Waende und Decke aus unregelmaessigen Eisplatten
// mit hellen Kanten, Violett in der Tiefe, Eiszapfen an der Decke, leuchtende Eiskristalle am Rand, Eisboegen statt
// Lichtringe (alle Tunnel.RING Teilstuecke: bei Turbo unter 3 je Sekunde). Alles folgt fest aus der Streckennummer des
// Teilstuecks: nichts flackert. Masse quer und in der Hoehe in halben Strassenbreiten. Kein "shadowBlur".

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Eistunnel = {

  WINKEL: [180, 150, 120, 90, 60, 30, 0],  // Ecken des Bogens
  PLATTE: 12,            // Laenge einer Eisplatte in Teilstuecken
  RAUH: 0.16,            // so weit steht eine Ecke hoechstens nach AUSSEN (nie nach innen: Sicht und Fahrbahn bleiben frei)
  ZAPFEN_ALLE: 9,        // alle so viele Teilstuecke eine Gruppe Eiszapfen (etwa zwei von drei Stellen besetzt)
  KRISTALL_ALLE: 11,
  SCHMUCK_WEIT: 80,      // weiter weg (Teilstuecke) werden Zapfen und Kristalle nicht gezeichnet (nur wenige Punkte gross)
  ZAPFEN_SPITZE: 1.25,   // tiefer haengt kein Zapfen (Kamera: 0,5 ueber der Fahrbahn)
  KRISTALL_HOCH: [0.30, 0.55],

  zahl: function (a, b) {                  // feste Zahl 0..1
    var h = Math.imul(a * 73856093 ^ b * 19349663, -1640531535);
    h ^= h >>> 15; h = Math.imul(h, 0x2545F491);
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  },

  // Ecken des Querschnitts [quer, hoch] ohne Rauheit, links unten bis rechts unten
  ecken: function (D) {
    if (D._ecken) return D._ecken;
    var E = Rennen.Eistunnel, H = D.halb, K = D.kaempfer * D.hoch, liste = [[-H, 0]], i, a;
    for (i = 0; i < E.WINKEL.length; i++) {
      a = E.WINKEL[i] * Math.PI / 180;
      liste.push([H * Math.cos(a), K + (D.hoch - K) * Math.sin(a)]);
    }
    liste.push([H, 0]);
    return (D._ecken = liste);
  },

  // Ecken an der Teilstueckgrenze m: nach aussen verschoben, zwischen zwei Stuetzstellen weich (in jeder Aufloesung gleich)
  rauh: function (D, m) {
    var E = Rennen.Eistunnel, ecken = E.ecken(D), k = Math.floor(m / E.PLATTE), f = m / E.PLATTE - k;
    var K = D.kaempfer * D.hoch, out = [], i, r, e, dx, dy, l;
    for (i = 0; i < ecken.length; i++) {
      e = ecken[i];
      r = E.RAUH * (E.zahl(k, i) * (1 - f) + E.zahl(k + 1, i) * f);
      dx = e[0]; dy = Math.max(0, e[1] - K); l = Math.sqrt(dx * dx + dy * dy) || 1;
      out.push([e[0] + r * dx / l, e[1] + (e[1] > 0 ? r * dy / l : 0)]);
    }
    return out;
  },

  // Glatter Bogen (Einfahrt, Ausfahrt) in den laufenden Pfad
  umriss: function (ctx, P, D, weiter) {
    var w = P.w * weiter, H = D.halb, K = D.kaempfer * D.hoch, x = P.x, y = P.y;
    ctx.moveTo(x - H * w, y);
    ctx.lineTo(x - H * w, y - K * P.w);
    ctx.ellipse(x, y - K * P.w, H * w, (D.hoch - K) * w, 0, Math.PI, 2 * Math.PI);
    ctx.lineTo(x + H * w, y);
  },

  // Wo Kristalle die Sicht auf Hindernisse, Sterne oder Schilder stoeren wuerden, stehen keine (teile[n].kristallZu:
  // 1 = links, 2 = rechts, 3 = beide). Gleiche Rechnung wie Tunnel.sicht.
  freihalten: function (strecke) {
    var teile = strecke.teile, N = teile.length, W = Rennen.Technik.strassenBreite, T = Rennen.Tunnel;
    var E = Rennen.Eistunnel, F = strecke.daten.tunnel, innen = F.halb - E.KRISTALL_HOCH[1] * 0.5 - 0.04;
    function strahl(ziel, u, hoch, weit, start) {
      var c = (ziel - weit + N) % N, xs = [], ys = [], x = 0, dx = 0, k, t, f, q;
      for (k = 0; k <= weit; k++) {
        t = teile[(c + k) % N];
        xs[k] = x; ys[k] = t.p1.welt.y; x += dx; dx += t.kurve;
      }
      var y0 = ys[0] + Rennen.Technik.kameraHoehe, y1 = ys[weit] + hoch, x0 = start * W, x1 = xs[weit] + u * W;
      for (k = 1; k < weit; k++) {
        f = k / weit; q = (x0 + (x1 - x0) * f - xs[k]) / W;
        if (Math.abs(q) > innen && (y0 + (y1 - y0) * f - ys[k]) / W < E.KRISTALL_HOCH[1] + 0.05)
          teile[(c + k) % N].kristallZu |= q < 0 ? 1 : 2;
      }
    }
    strecke.tunnel.forEach(function (tu) {
      var i, j, k, n, t, dinge;
      for (i = 0; i < tu.laenge + 59; i++) {
        n = (tu.von + i) % N; t = teile[n]; dinge = [];
        for (j = 0; t.hindernisse && j < t.hindernisse.length; j++) dinge.push([t.hindernisse[j].x, 120]);
        for (j = 0; t.sterne && j < t.sterne.length; j++) dinge.push([t.sterne[j].x, 150]);
        if (t.schild) dinge.push([t.schild.seite * T.SCHILD_SICHT, 450]);
        for (j = 0; j < dinge.length; j++)
          for (k = -1; k <= 1; k++) { strahl(n, dinge[j][0], dinge[j][1], 60, k * 0.67); strahl(n, dinge[j][0], dinge[j][1], 25, k * 0.67); }
      }
    });
  },

  // Eine Scheibe: Boden, Eisplatten mit hellen Kanten; dann Eisboegen, Zapfen und Kristalle (fern zuerst)
  scheibe: function (Z, v, a, b) {
    var T = Rennen.Tunnel, E = Rennen.Eistunnel, ctx = Z.ctx, D = Z.daten.tunnel, F = D.farben;
    var cache = Z.tunnelFarben || (Z.tunnelFarben = {});
    var e = T.enden(Z, v, a, b);
    if (!e) return;
    var P = e[0], Q = e[1], t = v.teil(a), nebel = t.nebel, index = t.index, ende = v.teil(b - 1).index + 1;
    var p = E.rauh(D, index), q = E.rauh(D, ende), n = p.length, i, k;
    function f(hex, neb) { return T.farbe(cache, hex, neb === undefined ? nebel : neb, F.dunkel); }
    function X(R, c) { return R.x + c[0] * R.w; }
    function Y(R, c) { return R.y - c[1] * R.w; }

    // Boden: Schnee, Piste mit Kanten und Spuren; im Dunkel weniger stark als die Waende (Hindernisse bleiben klar)
    var sf = Z.daten.farben, piste = Z.daten.piste, hell = 0.45 + 0.55 * nebel;
    function band(u1, u2) {                                    // Streifen laengs in den laufenden Pfad
      ctx.moveTo(P.x + u1 * P.w, P.y); ctx.lineTo(P.x + u2 * P.w, P.y);
      ctx.lineTo(Q.x + u2 * Q.w, Q.y); ctx.lineTo(Q.x + u1 * Q.w, Q.y);
      ctx.closePath();
    }
    function streifen(u1, u2, farbe) { ctx.fillStyle = farbe; ctx.beginPath(); band(u1, u2); ctx.fill(); }
    var breit = D.halb + E.RAUH;
    ctx.fillStyle = f(F.boden, hell); ctx.beginPath(); band(-breit, -1.07); band(1.07, breit); ctx.fill();
    ctx.fillStyle = f(piste.kante, hell); ctx.beginPath(); band(-1.08, -0.99); band(0.99, 1.08); ctx.fill();
    streifen(-1, 1, f(t.hell ? sf.strasse.hell : sf.strasse.dunkel, hell));
    if (P.w > 70) {                                            // alle Spuren in einem Zug
      ctx.fillStyle = f(piste.rille, hell); ctx.beginPath();
      for (i = 0; i < piste.rillen.length; i++) band(piste.rillen[i] - piste.rillenBreite, piste.rillen[i] + piste.rillenBreite);
      ctx.fill();
    }

    // Eisplatten: jede Flaeche wechselt ihre Farbe versetzt, so entsteht ein unregelmaessiges Muster
    for (i = 0; i < n - 1; i++) {
      var platte = Math.floor((index + i * 5) / E.PLATTE);
      var liste = i < 1 || i > n - 3 ? F.wand : F.decke;
      ctx.fillStyle = f(liste[Math.floor(E.zahl(platte, i + 20) * liste.length)]);
      ctx.beginPath();
      ctx.moveTo(X(P, p[i]), Y(P, p[i])); ctx.lineTo(X(P, p[i + 1]), Y(P, p[i + 1]));
      ctx.lineTo(X(Q, q[i + 1]), Y(Q, q[i + 1])); ctx.lineTo(X(Q, q[i]), Y(Q, q[i]));
      ctx.closePath(); ctx.fill();
      // Lichtflecken im Eis: eigene, kuerzere und versetzte Flaechen
      if (a < 24 && E.zahl(Math.floor((index + i * 7) / 6), i + 40) < 0.22) {
        ctx.fillStyle = 'rgba(190,240,255,0.14)';
        ctx.fill();
      }
    }

    // helle Kanten: laengs an den Ecken, quer am Anfang jeder Platte
    ctx.beginPath();
    for (i = 1; i < n - 1; i++) {
      if (i % 2 === 0 && i !== 1 && i !== n - 2) continue;
      ctx.moveTo(X(P, p[i]), Y(P, p[i])); ctx.lineTo(X(Q, q[i]), Y(Q, q[i]));
    }
    for (k = a; k < b; k++) {
      var tk = v.teil(k).index;
      for (i = 0; i < n - 1; i++) {
        if ((tk + i * 5) % E.PLATTE !== 0) continue;
        var kam = v.teil(k).p1.kamera;
        if (kam.z <= T.NAH) continue;
        var R = T.punkt(Z, kam, kam, 0, v.tiefe), r = k === a ? p : E.rauh(D, tk);
        ctx.moveTo(X(R, r[i]), Y(R, r[i])); ctx.lineTo(X(R, r[i + 1]), Y(R, r[i + 1]));
      }
    }
    ctx.strokeStyle = F.kante;
    ctx.globalAlpha = 0.55 * Math.min(1, nebel * 1.3);
    ctx.lineWidth = Math.max(0.8, Math.min(P.w * 0.014, 5));
    ctx.stroke();
    ctx.globalAlpha = 1;

    for (k = b - 1; k >= a; k--) E.schmuck(Z, v, k);
    ctx.globalAlpha = 1;
  },

  // Was am Teilstueck k haengt oder steht
  schmuck: function (Z, v, k) {
    var T = Rennen.Tunnel, E = Rennen.Eistunnel, D = Z.daten.tunnel, teil = v.teil(k), n = teil.index;
    var bogen = n % T.RING === 0, zapfen = !bogen && n % E.ZAPFEN_ALLE === 3, kristall = n % E.KRISTALL_ALLE === 0;
    if (k > E.SCHMUCK_WEIT) zapfen = kristall = false;
    if (!bogen && !zapfen && !kristall) return;
    var kam = teil.p1.kamera;
    if (kam.z <= T.NAH) return;
    var R = T.punkt(Z, kam, kam, 0, v.tiefe), B = Z.breite;
    if (R.w > B * 3) return;
    var alpha = Math.min(1, teil.nebel * 1.6);
    if (bogen) E.bogen(Z, R, D, n, teil.nebel);
    if (zapfen && E.zahl(n, 1) < 0.7) {
      var anzahl = 1 + Math.floor(E.zahl(n, 2) * 3), i, u, lang, oben, bild, seite = E.zahl(n, 3) < 0.5 ? -1 : 1;
      for (i = 0; i < anzahl; i++) {
        u = seite * (1.15 - i * 0.55 - E.zahl(n, 4 + i) * 0.25);
        oben = D.kaempfer * D.hoch + (D.hoch - D.kaempfer * D.hoch) * Math.sqrt(1 - (u / D.halb) * (u / D.halb)) + 0.1;
        lang = Math.min(oben - E.ZAPFEN_SPITZE, 0.34 + E.zahl(n, 7 + i) * 0.5);
        bild = Rennen.Bilder.holen(D.zapfen[Math.floor(E.zahl(n, 10 + i) * D.zapfen.length)]);
        E.stueck(Z, bild, R.x + u * R.w, R.y - oben * R.w, lang * R.w, false, E.zahl(n, 13 + i) < 0.5, alpha);
      }
    }
    if (kristall) for (var s = -1; s <= 1; s += 2) {
      if (E.zahl(n, 30 + s) < 0.25 || (teil.kristallZu & (s < 0 ? 1 : 2))) continue;
      var hoch = E.KRISTALL_HOCH[0] + E.zahl(n, 33 + s) * (E.KRISTALL_HOCH[1] - E.KRISTALL_HOCH[0]);
      var bk = Rennen.Bilder.holen(D.kristalle[Math.floor(E.zahl(n, 36 + s) * D.kristalle.length)]);
      var x = R.x + s * (D.halb - hoch * 0.26 - 0.01) * R.w, g = hoch * R.w * 1.1;
      if (x + g < 0 || x - g > B) continue;
      if (g > 8 && k < 45) {
        Z.ctx.globalAlpha = alpha * 0.8;
        Z.ctx.drawImage(E.schein(Z), x - g * 0.7, R.y - hoch * R.w * 0.45 - g * 0.6, 1.4 * g, 1.2 * g);
        Z.ctx.globalAlpha = 1;
      }
      E.stueck(Z, bk, x, R.y, hoch * R.w, true, E.zahl(n, 39 + s) < 0.5, alpha);
    }
  },

  // Bild mit fester Hoehe hoehe (Bildpunkte): unten = steht auf y, sonst haengt es ab y
  stueck: function (Z, bild, x, y, hoehe, unten, spiegel, alpha) {
    if (!bild || hoehe < 6) return;
    var ctx = Z.ctx, w = hoehe * bild.naturalWidth / bild.naturalHeight, oben = unten ? y - hoehe : y;
    if (x + w < 0 || x - w > Z.breite || oben > Z.hoehe || oben + hoehe < 0) return;
    bild = Rennen.Eistunnel.klein(Z, bild, hoehe);
    ctx.globalAlpha = alpha;
    if (spiegel) {
      ctx.save(); ctx.translate(x, 0); ctx.scale(-1, 1);
      ctx.drawImage(bild, -w / 2, oben, w, hoehe);
      ctx.restore();
    } else ctx.drawImage(bild, x - w / 2, oben, w, hoehe);
    ctx.globalAlpha = 1;
  },

  // Kleine Fassungen der Bilder, einmal gezeichnet und gemerkt (stark verkleinertes Zeichnen kostet sonst jedes Mal Zeit)
  klein: function (Z, bild, hoehe) {
    var stufe = hoehe <= 56 ? 56 : hoehe <= 128 ? 128 : 0;
    if (!stufe) return bild;
    var merk = Z.eisKlein || (Z.eisKlein = {}), key = bild.src + stufe, c = merk[key];
    if (c) return c;
    c = document.createElement('canvas');
    c.height = stufe; c.width = Math.round(stufe * bild.naturalWidth / bild.naturalHeight);
    c.getContext('2d').drawImage(bild, 0, 0, c.width, c.height);
    return (merk[key] = c);
  },

  // weicher Schein hinter den Kristallen, einmal gezeichnet und gemerkt
  schein: function (Z) {
    if (Z.eisSchein) return Z.eisSchein;
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(130,235,255,0.55)');
    g.addColorStop(0.5, 'rgba(110,190,255,0.22)');
    g.addColorStop(1, 'rgba(110,190,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return (Z.eisSchein = c);
  },

  // Sanft leuchtender Eisbogen: breiter schwacher Schein, heller Kern; in der Ferne blasser statt duenner
  bogen: function (Z, R, D, n, nebel) {
    var ctx = Z.ctx, E = Rennen.Eistunnel, F = D.farben;
    var breit = Math.min(R.w * 0.11, Z.breite * 0.022), alpha = Math.min(1, nebel * 1.4) * Math.min(1, breit / 1.5);
    if (alpha < 0.03) return;
    var r = E.rauh(D, n), i;
    ctx.beginPath();
    ctx.moveTo(R.x + r[0][0] * 0.99 * R.w, R.y);
    for (i = 1; i < r.length; i++) ctx.lineTo(R.x + r[i][0] * 0.99 * R.w, R.y - r[i][1] * 0.99 * R.w);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = F.bogen[0];
    ctx.globalAlpha = alpha * 0.28;
    ctx.lineWidth = Math.max(3, breit * 1.8);
    ctx.stroke();
    ctx.strokeStyle = F.bogen[1];
    ctx.globalAlpha = alpha * 0.8;
    ctx.lineWidth = Math.max(1.5, breit * 0.5);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineJoin = 'miter';
  },

  // Rand der Ausfahrt: weicher heller Saum (nichts blendet)
  ausfahrt: function (Z, v, ende) {
    var ctx = Z.ctx, T = Rennen.Tunnel, D = Z.daten.tunnel, i;
    var saum = [[0.34, 0.10], [0.2, 0.18], [0.09, 0.45]];
    ctx.strokeStyle = D.farben.ausfahrt;
    for (i = 0; i < saum.length; i++) {
      T.umriss(ctx, ende, true, D);
      ctx.globalAlpha = saum[i][1];
      ctx.lineWidth = Math.max(2, ende.w * saum[i][0]);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
};
