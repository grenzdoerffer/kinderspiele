// Tunnel: wo sie liegen (nur Verlauf und Streckennummer zaehlen) und wie Waende, Decke, Licht und Einfahrt aussehen.
// Welche Welt Tunnel bekommt, steht in ihrer Landschaft (Feld "tunnel"). Ohne das Feld gibt es keine Tunnel.
// Aussehen allein: Fahren, Hindernisse, Sterne, Gegner und Verkehr wissen nichts vom Tunnel.
//
// Alle Masse quer und in der Hoehe in halben Strassenbreiten, gleiche Einheit in beiden Richtungen (wie die Bilder der
// Randobjekte: Pixel bleiben quadratisch), ab der Strassenmitte bzw. ueber der Fahrbahn.

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Tunnel = {

  // ---------------------------------------------------------------------------------------------
  // Zahlen (Laengen in Teilstuecken)
  // ---------------------------------------------------------------------------------------------
  LAENGE: [360, 480],
  ZAHL: [1, 2],          // Tunnel je Runde
  NACH_START: 150,       // fruehestens so weit nach der Ziellinie
  VOR_ZIEL: 120,         // Ausfahrt mindestens so weit vor der Ziellinie
  SCHARF: 4,             // scharfe Kurven (wie strecke-zufall.js, ZAHLEN.engAb) nie in Einfahrt oder Tunnel
  EINFAHRT_KURVE: 2,     // rund um die Einfahrt hoechstens so stark (sonst sieht man das Innere zu spaet)
  SPRUNG: 130,           // eine Rampe endet (mit Sprung und Turbo) so weit nach ihrem Anfang; sie liegt davor oder dahinter
  ZWISCHEN: 300,         // zwischen zwei Tunneln mindestens so weit im Freien
  FREI_DAVOR: 60,        // so weit vor der Einfahrt stehen keine Haeuser (sonst ragten sie vor die Fassade)

  HALB: 1.75,            // halbe lichte Breite (Leitplanke liegt bei 1,62, das Auto kommt bis 1,45)
  HOCH: 1.47,            // lichte Hoehe
  SCHRAEG: 0.2,          // abgeschraegte Ecken
  RING: 30,              // ein Lichtring alle so viele Teilstuecke: bei Turbo (77 je Sekunde) hoechstens 2,6 je Sekunde
  SCHILD_QUER: 1.36,     // Schildmitte im Tunnel (draussen 1,62)
  SCHILD_BREIT: 0.6,     // Schildbreite im Tunnel (draussen 0,8)
  SCHILD_SICHT: 1.2,     // diese Stelle des Schilds muss zu sehen sein
  NAH: 60,               // naeher als so (Welteinheiten) wird nicht gezeichnet

  // Tunnel fuer diese Strecke waehlen. Nach Hindernissen und Rampen (inhalte.js); benutzt eine eigene Zufallsfolge.
  setzen: function (strecke, daten) {
    var T = Rennen.Tunnel, teile = strecke.teile, N = teile.length, i, n;
    strecke.tunnel = [];
    for (n = 0; n < N; n++) { teile[n].tunnel = null; teile[n].ohneStadt = false; }
    if (!daten.tunnel) return;
    var zufall = Rennen.Werkzeug.zufallsfolge((Math.imul(daten.inhaltSamen | 0, 3266489917) + 7177) >>> 0);
    var soll = zufall() < 0.45 ? T.ZAHL[1] : T.ZAHL[0];
    var versuch, laenge, liste, s;
    while (strecke.tunnel.length < soll) {
      laenge = T.LAENGE[0] + Math.floor(zufall() * (T.LAENGE[1] - T.LAENGE[0] + 1));
      liste = [];
      // Findet sich keine Stelle: erst kuerzer, dann auch eine staerkere (nicht scharfe) Kurve an der Einfahrt erlauben
      for (versuch = 0; versuch < 3 && !liste.length; versuch++) {
        if (versuch) laenge = T.LAENGE[0];
        for (s = 0; s < N; s++) if (T.passtBei(strecke, s, laenge, versuch > 1 ? T.SCHARF - 0.1 : T.EINFAHRT_KURVE)) liste.push(s);
      }
      if (!liste.length) break;
      s = liste[Math.floor(zufall() * liste.length)];
      var tunnel = { von: s, laenge: laenge };
      strecke.tunnel.push(tunnel);
      for (i = 0; i < laenge; i++) teile[s + i].tunnel = tunnel;
      for (i = -T.FREI_DAVOR; i < laenge; i++) teile[(s + i + N) % N].ohneStadt = true;
    }
    strecke.tunnel.sort(function (a, b) { return a.von - b.von; });
  },

  // Ist der Punkt (Teilstueck ziel, quer u, Hoehe in Welteinheiten) 60 Teilstuecke vorher zu sehen, wenn ab "von" (laenge
  // Teilstuecke) Tunnel ist? Verlauf wie im Zeichner: die Kurven summieren sich zur Seite. start: Lage der Kamera quer.
  // Gibt '' zurueck oder was im Weg ist. Seitenverhaeltnis 1 ist fuer die Decke der unguenstigste Fall.
  sicht: function (strecke, von, laenge, ziel, u, hoch, start) {
    var T = Rennen.Tunnel, teile = strecke.teile, N = teile.length, D = 60, W = Rennen.Technik.strassenBreite;
    var c = (ziel - D + N) % N, xs = [], ys = [], x = 0, dx = 0, k, t, f, y;
    for (k = 0; k <= D; k++) {
      t = teile[(c + k) % N];
      xs[k] = x; ys[k] = t.p1.welt.y; x += dx; dx += t.kurve;
    }
    var y0 = ys[0] + Rennen.Technik.kameraHoehe, y1 = ys[D] + hoch, x0 = start * W, x1 = xs[D] + u * W;
    for (k = 1; k < D; k++) {
      if ((c + k - von + N) % N >= laenge) continue;
      f = k / D; y = y0 + (y1 - y0) * f - ys[k];
      if (Math.abs(x0 + (x1 - x0) * f - xs[k]) > (T.HALB - 0.02) * W) return 'Wand';
      if (y > T.HOCH * W) return 'Decke';
    }
    return '';
  },

  // Sind alle Hindernisse und Kurvenschilder im und am Tunnel so frueh zu sehen wie im Freien?
  allesSichtbar: function (strecke, s, laenge) {
    var T = Rennen.Tunnel, teile = strecke.teile, N = teile.length, i, j, k, t, n, dinge;
    for (i = 0; i < laenge + 59; i++) {
      n = (s + i) % N; t = teile[n];
      dinge = [];
      for (j = 0; t.hindernisse && j < t.hindernisse.length; j++) dinge.push([t.hindernisse[j].x, 120]);
      if (t.schild) dinge.push([t.schild.seite * T.SCHILD_SICHT, 450]);
      for (j = 0; j < dinge.length; j++)
        for (k = -1; k <= 1; k++)
          if (T.sicht(strecke, s, laenge, n, dinge[j][0], dinge[j][1], k * 0.67)) return false;
    }
    return true;
  },

  // Darf ein Tunnel dieser Laenge bei Teilstueck s beginnen?
  passtBei: function (strecke, s, laenge, einfahrtKurve) {
    var T = Rennen.Tunnel, teile = strecke.teile, N = teile.length, i, q, r;
    var d = (s - strecke.ziellinie + N) % N;
    if (d < T.NACH_START || d + laenge > N - T.VOR_ZIEL || s + laenge > N) return false;
    for (i = -40; i <= laenge + 30; i++)
      if (Math.abs(teile[(s + i + N) % N].kurve) >= T.SCHARF) return false;
    for (i = -60; i <= 40; i++)
      if (Math.abs(teile[(s + i + N) % N].kurve) > einfahrtKurve + 0.01) return false;
    for (i = 0; strecke.rampen && i < strecke.rampen.length; i++) {
      r = strecke.rampen[i];
      q = (r.seg - s + N) % N;                  // Rampenbeginn ab der Einfahrt
      if (q <= laenge + 10 || q >= N - T.SPRUNG) return false;
    }
    for (i = 0; i < strecke.tunnel.length; i++) {
      r = strecke.tunnel[i];
      if (s < r.von + r.laenge + T.ZWISCHEN && r.von < s + laenge + T.ZWISCHEN) return false;
    }
    return T.allesSichtbar(strecke, s, laenge);
  },

  // ---------------------------------------------------------------------------------------------
  // Zeichnen
  // ---------------------------------------------------------------------------------------------

  // Was ist in diesem Bild vom Tunnel zu sehen? (nach dem Projizieren). null = nichts.
  blick: function (zeichner, basis, tiefe) {
    var T = Rennen.Tunnel, S = zeichner.strecke, teile = S.teile, N = teile.length, sicht = Rennen.Technik.sichtweite;
    var n, a = -1, b, t, tunnel = null;
    if (!S.tunnel || !S.tunnel.length) return null;
    for (n = 0; n < sicht; n++) {
      t = teile[(basis.index + n) % N];
      if (t.tunnel) { a = n; tunnel = t.tunnel; break; }
    }
    if (a < 0) return null;
    for (b = a; b < sicht && teile[(basis.index + b) % N].tunnel === tunnel; b++);
    var v = {
      von: a, bis: b,                                   // Teilstuecke a bis b-1 (Abstand zur Kamera)
      innen: a === 0,                                    // die Kamera ist im Tunnel
      ausfahrt: b < sicht,                               // das Ende ist zu sehen
      teil: function (k) { return teile[(basis.index + k) % N]; },
      tiefe: tiefe, stuecke: {}
    };
    v.aussenSichtbar = !v.innen || v.ausfahrt;
    // Scheiben: nah jedes Teilstueck, fern zusammengefasst (nach der Streckennummer, damit nichts wandert)
    var k = a, e, schritt;
    while (k < b) {
      schritt = k < 30 ? 1 : k < 70 ? 2 : k < 130 ? 4 : 8;
      for (e = k + 1; e < b && v.teil(e).index % schritt !== 0; e++);
      v.stuecke[e - 1] = k;
      k = e;
    }
    return v;
  },

  // Querschnitt an einer Stelle: Kamerakoordinaten zu Bildschirm. f: Anteil zwischen den Punkten p und q.
  punkt: function (Z, p, q, f, tiefe) {
    var x = p.x + (q.x - p.x) * f, y = p.y + (q.y - p.y) * f, z = p.z + (q.z - p.z) * f;
    var s = tiefe / z, B = Z.breite, H = Z.hoehe;
    return { x: B / 2 + s * x * B / 2, y: H / 2 - s * y * H / 2, w: s * Rennen.Technik.strassenBreite * B / 2 };
  },

  // Vorne und hinten einer Scheibe; liegt das vordere Ende hinter der Kamera, wird es nach vorn geschoben
  enden: function (Z, v, a, b) {
    var T = Rennen.Tunnel, p = v.teil(a).p1.kamera, q = v.teil(b - 1).p2.kamera;
    if (q.z <= T.NAH) return null;
    var f = p.z < T.NAH ? (T.NAH - p.z) / (q.z - p.z) : 0;
    // hinten ein wenig laenger, damit zwischen zwei Scheiben keine feine Fuge bleibt
    return [T.punkt(Z, p, q, f, v.tiefe), T.punkt(Z, p, q, 1.03, v.tiefe)];
  },

  // Umriss der Oeffnung: von links unten ueber die Decke nach rechts unten
  umriss: function (ctx, P, neu) {
    var T = Rennen.Tunnel, w = P.w, x = P.x, y = P.y, H = T.HALB, h = T.HOCH, c = T.SCHRAEG;
    if (neu) ctx.beginPath();
    ctx.moveTo(x - H * w, y);
    ctx.lineTo(x - H * w, y - (h - c) * w);
    ctx.lineTo(x - (H - c) * w, y - h * w);
    ctx.lineTo(x + (H - c) * w, y - h * w);
    ctx.lineTo(x + H * w, y - (h - c) * w);
    ctx.lineTo(x + H * w, y);
  },

  // Farbe mit zunehmender Entfernung ins Tunneldunkel mischen (12 Stufen, gemerkt)
  farbe: function (cache, hex, nebel, dunkel) {
    var stufe = Math.round((1 - nebel) * 12);
    if (stufe <= 0) return hex;
    var key = hex + stufe, c = cache[key];
    if (c) return c;
    var t = Math.min(0.92, stufe / 12), i, a, b, out = [];
    for (i = 0; i < 3; i++) {
      a = parseInt(hex.substr(1 + i * 2, 2), 16); b = parseInt(dunkel.substr(1 + i * 2, 2), 16);
      out.push(Math.round(a + (b - a) * t));
    }
    return (cache[key] = 'rgb(' + out.join(',') + ')');
  },

  // Von innen mit sichtbarer Ausfahrt muss draussen nur das Rechteck um die Ausfahrt gezeichnet werden
  ausfahrtRahmen: function (Z, v) {
    var T = Rennen.Tunnel, p = v.teil(v.bis - 1).p2.kamera, P = T.punkt(Z, p, p, 0, v.tiefe), rand = 4 + 0.1 * P.w;
    return [P.x - T.HALB * P.w - rand, P.y - T.HOCH * P.w - rand, 2 * (T.HALB * P.w + rand), T.HOCH * P.w + 2 * rand];
  },

  // Bevor das erste (fernste) Stueck Tunnel gezeichnet wird: Untergrund, damit nirgends etwas durchscheint
  anfang: function (Z, v) {
    var T = Rennen.Tunnel, ctx = Z.ctx, B = Z.breite, H = Z.hoehe, D = Z.daten.tunnel;
    var vorn, ende;
    if (!v.innen) {
      // von draussen: alles Innere nur durch die Oeffnung der Einfahrt
      var t = v.teil(v.von), e = t.p1.kamera;
      vorn = e.z > T.NAH ? T.punkt(Z, e, e, 0, v.tiefe) : null;
      v.geklemmt = false;
      if (vorn) {
        ctx.save();
        // Rechteck um die Oeffnung (schneller als der Umriss; die Ecken deckt die Fassade ab)
        var oben = vorn.y - T.HOCH * vorn.w;
        ctx.beginPath(); ctx.rect(vorn.x - T.HALB * vorn.w, oben, 2 * T.HALB * vorn.w, Math.max(0, Math.min(vorn.y, t.hinten) - oben)); ctx.clip();
        v.geklemmt = true;
      }
      ctx.fillStyle = D.farben.dunkel;
      ctx.fillRect(0, 0, B, H);
      return;
    }
    ctx.fillStyle = D.farben.dunkel;
    if (!v.ausfahrt) { ctx.fillRect(0, 0, B, H); return; }
    var letztes = v.teil(v.bis - 1).p2.kamera;
    ende = T.punkt(Z, letztes, letztes, 0, v.tiefe);
    ctx.beginPath();
    ctx.rect(0, 0, B, H);
    T.umriss(ctx, ende, false);
    ctx.closePath();
    ctx.fill('evenodd');
    // heller Rahmen um die Ausfahrt
    T.umriss(ctx, ende, true);
    ctx.strokeStyle = D.farben.ausfahrt;
    ctx.lineWidth = Math.max(2, ende.w * 0.1);
    ctx.stroke();
  },

  // Eine Scheibe: Boden, Waende, Decke, Lichtstreifen; dazu Fugen und Lichtring
  scheibe: function (Z, v, a, b) {
    var T = Rennen.Tunnel, ctx = Z.ctx, D = Z.daten.tunnel, F = D.farben, cache = Z.tunnelFarben || (Z.tunnelFarben = {});
    var e = T.enden(Z, v, a, b);
    if (!e) return;
    var P = e[0], Q = e[1], t = v.teil(a), nebel = t.nebel, H = T.HALB, h = T.HOCH, c = T.SCHRAEG, B = Z.breite;
    var index = t.index, i, k, u;
    function f(hex) { return T.farbe(cache, hex, nebel, F.dunkel); }
    function quad(u1, h1, u2, h2, farbe) {       // Flaeche entlang der Strecke zwischen zwei Linien (u1,h1) und (u2,h2)
      ctx.fillStyle = farbe;
      ctx.beginPath();
      ctx.moveTo(P.x + u1 * P.w, P.y - h1 * P.w);
      ctx.lineTo(P.x + u2 * P.w, P.y - h2 * P.w);
      ctx.lineTo(Q.x + u2 * Q.w, Q.y - h2 * Q.w);
      ctx.lineTo(Q.x + u1 * Q.w, Q.y - h1 * Q.w);
      ctx.closePath();
      ctx.fill();
    }
    var wechsel = Math.floor(index / 15) % 2;    // Paneele: etwa viermal je Sekunde, nur wenig Unterschied

    // Boden: Standstreifen, Fahrbahn, Leuchtlinien
    var hs = Z.daten.hochstrasse, sf = Z.daten.farben;
    quad(-H, 0, H, 0, f(t.hell ? hs.streifen.hell : hs.streifen.dunkel));
    quad(-1, 0, 1, 0, f(t.hell ? sf.strasse.hell : sf.strasse.dunkel));
    if (a < 60) for (i = 0; i < hs.spiegel.length; i++) {      // nasser Asphalt wie draussen (zeichnen.js, nassSpiegel)
      var sp = hs.spiegel[i];
      if (((index >> 2) + i * 3) % 5 === 0) continue;
      u = sp[1] * (0.7 + 0.3 * (((index >> 1) + i) % 3) / 2);
      quad(sp[0] - u, 0, sp[0] + u, 0, sp[2]);
    }
    quad(-0.977, 0, -0.953, 0, f(hs.randlinie[0]));
    quad(0.953, 0, 0.977, 0, f(hs.randlinie[1]));
    if (t.hell && a < 90) {
      var spuren = Rennen.Technik.spuren;
      for (i = 1; i < spuren; i++) { u = -1 + 2 * i / spuren; quad(u - 0.016, 0, u + 0.016, 0, f(sf.linie)); }
    }
    // Waende: Betonsockel, Metall darueber
    for (k = -1; k <= 1; k += 2) {
      quad(k * H, 0, k * H, 0.34, f(F.sockel[wechsel]));
      quad(k * H, 0.34, k * H, h - c, f(F.wand[wechsel]));
      quad(k * H, h - c, k * (H - c), h, f(F.schraege[wechsel]));
    }
    quad(-(H - c), h, H - c, h, f(F.decke[wechsel]));
    // durchlaufende Lichtstreifen: links Cyan, rechts Magenta, Deckenmitte warmes Orange
    for (k = -1; k <= 1; k += 2) {
      var licht = k < 0 ? F.cyan : F.magenta;
      quad(k * H, 0.86, k * H, 0.98, f(licht[1]));
      quad(k * H, 0.895, k * H, 0.945, f(licht[0]));
      quad(k * H, 0.30, k * H, 0.34, f(F.orange[1]));
    }
    quad(-0.14, h, 0.14, h, f(F.orange[1]));
    quad(-0.05, h, 0.05, h, f(F.orange[0]));

    // Fugen zwischen den Paneelen und Lichtring (am vorderen Ende der Teilstuecke)
    for (i = a; i < b; i++) {
      var n = v.teil(i).index;
      if (n % 15 !== 0) continue;
      var p = v.teil(i).p1.kamera;
      if (p.z <= T.NAH) continue;
      var R = T.punkt(Z, p, p, 0, v.tiefe), nebelR = v.teil(i).nebel;
      if (R.w > B * 3) continue;
      if (n % T.RING === 0) T.ring(Z, R, n % (2 * T.RING) === 0 ? F.cyan : F.magenta, nebelR);
      else {
        T.umriss(ctx, R, true);
        ctx.strokeStyle = T.farbe(cache, F.fuge, nebelR, F.dunkel);
        ctx.lineWidth = Math.max(1, R.w * 0.025);
        ctx.stroke();
      }
    }
  },

  // Sanfter Lichtring: breiter schwacher Schein, schmaler Kern; in der Ferne blasser statt duenner (kein Flimmern)
  ring: function (Z, P, licht, nebel) {
    var ctx = Z.ctx, T = Rennen.Tunnel;
    var breit = P.w * 0.09, alpha = Math.min(1, nebel * 1.4) * Math.min(1, breit / 1.5);
    if (alpha < 0.03) return;
    T.umriss(ctx, P, true);
    ctx.strokeStyle = licht[0];
    ctx.globalAlpha = alpha * 0.22;
    ctx.lineWidth = Math.max(3, breit * 1.6);
    ctx.stroke();
    ctx.globalAlpha = alpha * 0.8;
    ctx.lineWidth = Math.max(1.5, breit * 0.4);
    ctx.stroke();
    ctx.globalAlpha = 1;
  },

  // Sockel unter der Einfahrt (hinter der Fahrbahn gezeichnet, sonst schwebte die Fassade ueber der Tiefe)
  sockel: function (Z, v) {
    var T = Rennen.Tunnel, ctx = Z.ctx, D = Z.daten.tunnel;
    var p = v.teil(v.von).p1.kamera;
    if (v.innen || p.z <= T.NAH) return;
    var P = T.punkt(Z, p, p, 0, v.tiefe), M = D.einfahrt, breit = 2 * T.HALB / (M.rechts - M.links) * P.w;
    var x = P.x - (M.links + M.rechts) / 2 * breit;
    var g = ctx.createLinearGradient(0, P.y, 0, P.y + 1.8 * P.w);
    g.addColorStop(0, D.farben.fassade);
    g.addColorStop(1, 'rgba(29,34,58,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, P.y - 1, breit, 1.8 * P.w);
  },

  // Die Einfahrt: Bild quer ueber der Strasse (nur von draussen). Ihre Oeffnung deckt sich mit dem Querschnitt.
  einfahrt: function (Z, v) {
    var T = Rennen.Tunnel, ctx = Z.ctx, D = Z.daten.tunnel, B = Z.breite, H = Z.hoehe;
    if (v.geklemmt) { ctx.restore(); v.geklemmt = false; }
    var t = v.teil(v.von), p = t.p1.kamera;
    if (p.z <= T.NAH) return;
    var P = T.punkt(Z, p, p, 0, v.tiefe);
    // so nah, dass die Oeffnung das ganze Bild fuellt: nichts mehr zu zeichnen
    if (P.x - T.HALB * P.w < -2 && P.x + T.HALB * P.w > B + 2 && P.y - (T.HOCH - T.SCHRAEG) * P.w < -2) return;
    var M = D.einfahrt, breit = 2 * T.HALB / (M.rechts - M.links) * P.w;
    var x = P.x - (M.links + M.rechts) / 2 * breit, unten = P.y, sicht = Math.min(unten, t.hinten);
    var bild = Rennen.Bilder && Rennen.Bilder.holen(M.bild);
    var alpha = Math.min(1, t.nebel * 2.6);
    if (alpha < 1) ctx.globalAlpha = alpha;
    if (bild) {
      var hoch = breit * bild.naturalHeight / bild.naturalWidth, oben = unten - hoch;
      if (sicht > oben) {
        // nur den sichtbaren Ausschnitt zeichnen (nah ist das Bild viel groesser als der Bildschirm)
        var x1 = Math.max(0, x), x2 = Math.min(B, x + breit), y1 = Math.max(0, oben), y2 = Math.min(H, sicht);
        var sx = bild.naturalWidth / breit, sy = bild.naturalHeight / hoch;
        if (x2 > x1 && y2 > y1)
          ctx.drawImage(bild, (x1 - x) * sx, (y1 - oben) * sy, (x2 - x1) * sx, (y2 - y1) * sy, x1, y1, x2 - x1, y2 - y1);
      }
    } else {
      // ohne Bild: dunkle Wand mit leuchtendem Rahmen
      ctx.beginPath();
      ctx.rect(x, unten - 2.6 * P.w, breit, 2.6 * P.w);
      T.umriss(ctx, P, false);
      ctx.closePath();
      ctx.fillStyle = D.farben.fassade;
      ctx.fill('evenodd');
      T.umriss(ctx, P, true);
      ctx.strokeStyle = D.farben.cyan[0];
      ctx.lineWidth = Math.max(1, P.w * 0.06);
      ctx.stroke();
    }
    if (alpha < 1) ctx.globalAlpha = 1;
  }
};
