// Verkehr: langsamere Autos, die in unsere Fahrtrichtung fahren (kein Gegenverkehr).
// Alle Zahlen stehen in schwierigkeit.js (Block "verkehr"). Alles folgt nur aus der Streckennummer:
//   - erzeuge() plant beim Setzen der Hindernisse (inhalte.js) jedes Auto: Startstelle, Tempo, Spur und Spurwechsel.
//   - Ein Auto faehrt mit gleichbleibendem Tempo im Kreis. Wo es nach der Rennzeit t ist, rechnet zustand() direkt aus
//     (Weg = Start + Tempo * t). Es gibt keinen Zufall und keine schrittweise Rechnung: dieselbe Nummer ergibt immer denselben
//     Verkehr, bei jeder Bildrate, und "Nochmal" faehrt genau dasselbe.
//   - Spurwechsel: hoechstens zwei je Runde, langsam (wechselZeit), mit Blinker (blinkerZeit) davor. Nie in oder kurz vor engen
//     Kurven und nicht auf Kuppen ohne Sicht (dieselben erlaubten Stellen wie bei den Hindernissen).
//   - Durchfahrt: Zusammen mit den harten Hindernissen bleibt an jeder Stelle ein freier Weg (siehe frei() unten). Faehrt ein
//     Verkehrsauto ueber ein Hindernis, so ist es nur ein Bild: Verkehrsautos stossen an keinem Hindernis an.
// Wer ein Verkehrsauto von hinten oder der Seite trifft (und schneller ist), wird wie von einem Fels getroffen (rennlauf.js).

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Verkehr = {

  SPUREN: [-0.667, 0, 0.667],
  zaehler: { start: 0, spur: 0, wechselSpur: 0, wechselOrt: 0, paar: 0 },     // nur zur Diagnose: warum Kandidaten abgelehnt wurden

  // Formen und gedaempfte Farben (Aussehen: objekte.js). Bewusst anders als die Rennautos: eckig oder ruhig, blasse Farben.
  FORMEN: ['lieferwagen', 'kleinbus', 'limousine'],
  FARBEN: [
    { name: 'Salbei',     oben: '#a7bba9', unten: '#78937d', dach: '#8fa893' },
    { name: 'Sand',       oben: '#d6c8a4', unten: '#ae9f7a', dach: '#c2b28d' },
    { name: 'Stahlblau',  oben: '#9db2c8', unten: '#6c86a3', dach: '#869db6' },
    { name: 'Altrosa',    oben: '#cfa8a6', unten: '#a07977', dach: '#b98f8d' }
  ],

  // Wo ist das Auto c nach dem Weg d (seit dem Start), und blinkt es? Ergebnis in out: x, xZiel (Spur, in die es wechselt), blinker (-1 links, 1 rechts, 0 aus)
  spurBei: function (c, d, out) {
    var x = c.xStart, blink = 0, ziel = c.xStart, i, w, t, wl = c.wechsel;
    for (i = 0; i < wl.length; i++) {
      w = wl[i];
      if (d < w.von - c.blinkerWeg) { ziel = x; break; }
      if (d < w.von) { blink = w.x1 > w.x0 ? 1 : -1; ziel = w.x1; x = w.x0; break; }
      if (d < w.bis) {
        t = (d - w.von) / (w.bis - w.von);
        t = t * t * (3 - 2 * t);
        x = w.x0 + (w.x1 - w.x0) * t;
        blink = w.x1 > w.x0 ? 1 : -1;
        ziel = w.x1;
        break;
      }
      x = w.x1; ziel = x;
    }
    out.x = x; out.xZiel = ziel; out.blinker = blink;
    return out;
  },

  // ---------------------------------------------------------------------------------------------
  // Planung (beim Setzen der Hindernisse)
  // ---------------------------------------------------------------------------------------------
  erzeuge: function (strecke, daten, regeln) {
    var Vk = Rennen.Verkehr, I = Rennen.Inhalte, T = Rennen.Technik, W = Rennen.Werkzeug;
    var V = regeln.verkehr, D = regeln.durchfahrt || { reaktion: 4, luecke: 2 };
    strecke.verkehr = [];
    if (!V || !(V.proRunde > 0) || !strecke.erlaubt) return strecke.verkehr;
    var teile = strecke.teile, N = teile.length, L = strecke.segLaenge, laenge = strecke.laenge;
    var zufall = W.zufallsfolge((Math.imul(daten.inhaltSamen | 0, 2654435761) + 977) >>> 0);
    var erlaubt = strecke.erlaubt, hoechst = T.hoechstTempo;
    var breit = (D.luecke - 1) * T.autoBreite, hw = V.treffer + I.AUTO_HALB;
    var q, w, i, k, j, o, lo, hi, s;

    // Harte Hindernisse je Teilstueck (wie in Inhalte.durchfahrbar: in den Teilstuecken, in denen sie ein Auto beruehren koennen)
    var sperr = new Array(N);
    for (s = 0; s < N; s++) sperr[s] = null;
    for (q = 0; q < N; q++) {
      for (i = 0; i < teile[q].hindernisse.length; i++) {
        o = teile[q].hindernisse[i];
        if (o.wirkung !== 'hart') continue;
        lo = o.x - o.treffer - I.AUTO_HALB; hi = o.x + o.treffer + I.AUTO_HALB;
        for (w = q - 2 - D.reaktion; w <= q + 1 + D.reaktion; w++) {
          s = ((w % N) + N) % N;
          if (!sperr[s]) sperr[s] = [];
          sperr[s].push([lo, hi]);
        }
      }
    }
    // Bleibt im Teilstueck s neben einem Auto bei x noch ein Weg von mindestens "breit"?
    function lueckeMax(liste, extra) {
      var l = liste.slice(), m = 0, cur = -1, e;
      if (extra) l.push(extra);
      l.sort(function (a, b) { return a[0] - b[0]; });
      for (e = 0; e < l.length; e++) {
        if (l[e][0] > cur) m = Math.max(m, l[e][0] - cur);
        cur = Math.max(cur, l[e][1]);
      }
      return Math.max(m, 1 - cur);
    }
    var infrei = [new Uint8Array(N), new Uint8Array(N), new Uint8Array(N)];      // 1 = ein Auto in dieser Spur liesse keinen Weg
    for (s = 0; s < N; s++) {
      if (!sperr[s]) continue;
      if (lueckeMax(sperr[s], null) < breit) continue;                              // ohnehin schon eng: das regelt die Hindernispruefung
      for (k = 0; k < 3; k++)
        if (lueckeMax(sperr[s], [Vk.SPUREN[k] - hw, Vk.SPUREN[k] + hw]) < breit + V.lueckeExtra) infrei[k][s] = 1;
    }
    // Ein Auto, das gerade ueberholt wird, steht eine Weile neben uns: die Stelle gilt auch dann als eng, wenn kurz davor oder danach (ueberholen dauert etwas) eine Hindernis-Enge kommt
    var dil = [new Uint8Array(N), new Uint8Array(N), new Uint8Array(N)], u;
    for (k = 0; k < 3; k++) for (s = 0; s < N; s++) if (infrei[k][s]) for (u = -V.nachlauf; u <= V.nachlauf; u++) dil[k][((s + u) % N + N) % N] = 1;
    infrei = dil;
    // Summen ueber vier Runden Teilstuecke (Index j = Teilstueck j mod N), damit jeder Streckenabschnitt mit einer Abfrage geprueft wird
    var J = Math.ceil(V.horizont * N) + N + 16;
    var pf = [new Int32Array(J + 1), new Int32Array(J + 1), new Int32Array(J + 1)], pe = new Int32Array(J + 1);
    for (j = 0; j < J; j++) {
      s = j % N;
      for (k = 0; k < 3; k++) pf[k][j + 1] = pf[k][j] + infrei[k][s];
      pe[j + 1] = pe[j] + (erlaubt[s] ? 0 : 1);
    }
    function frei(k, a, b) { return pf[k][b + 1] - pf[k][a] === 0; }            // Spur k von Teilstueck a bis b (Index j) ohne Sperre?
    function gut(a, b) { return pe[b + 1] - pe[a] === 0; }                         // alles erlaubt (keine enge Kurve, keine Kuppe)?
    function laneIndex(x) { return x < -0.3 ? 0 : (x > 0.3 ? 2 : 1); }

    var M = Math.ceil(V.horizont * N), liste = [], vmin = V.tempo[0] * hoechst;
    var tMax = V.horizont * laenge / vmin, tmp1 = {}, tmp2 = {};
    var formVersatz = Math.floor(zufall() * 3), farbVersatz = Math.floor(zufall() * Vk.FARBEN.length);

    // Lange Strecken ohne Kurve und Kuppe (nur dort darf gewechselt werden): [von, bis] als Teilstueck-Nummern ueber mehrere Runden
    var laeufe = [], lauf = -1;
    for (j = 0; j < J; j++) {
      if (erlaubt[j % N]) { if (lauf < 0) lauf = j; }
      else if (lauf >= 0) { laeufe.push([lauf, j - 1]); lauf = -1; }
    }
    if (lauf >= 0) laeufe.push([lauf, J - 1]);
    var startStellen = [];
    for (s = 0; s < N; s++) if (erlaubt[s]) startStellen.push(s);
    if (startStellen.length === 0) return strecke.verkehr;

    function kandidat(id) {
      var v = hoechst * (V.tempo[0] + zufall() * (V.tempo[1] - V.tempo[0]));
      var s0 = startStellen[Math.floor(zufall() * startStellen.length)];
      var c = {
        id: id, form: (id + formVersatz) % Vk.FORMEN.length, farbe: (id + farbVersatz) % Vk.FARBEN.length,
        v: v, w0: ((s0 - strecke.ziellinie + N) % N) * L + Math.floor(zufall() * L), treffer: V.treffer,
        blinkerWeg: v * V.blinkerZeit, wechselWeg: v * V.wechselZeit, xStart: 0, wechsel: [], s0: s0
      };
      var k0 = Math.floor(zufall() * 3), kk = k0, n, von, bis, k2, vorn, mitte, hinten, brauch, r, m, jv, lage;
      c.xStart = Vk.SPUREN[k0];
      if (zufall() < V.wechselWahrscheinlichkeit) {
        n = 1 + (zufall() < 0.5 ? 1 : 0) + (zufall() < 0.2 ? 1 : 0);
        vorn = Math.ceil(c.blinkerWeg / L) + 3; mitte = Math.ceil(c.wechselWeg / L); hinten = 6; brauch = vorn + mitte + hinten;
        m = Math.floor((0.1 + 0.6 * zufall()) * N);                     // fruehestens hier (Teilstuecke nach dem Start des Autos)
        for (i = 0; i < n; i++) {
          // erster passender Lauf, in dem das ganze Fenster (Blinker, Wechsel, Auslauf) Platz hat
          jv = -1;
          for (r = 0; r < laeufe.length; r++) {
            lage = Math.max(laeufe[r][0] + vorn, s0 + m);
            if (lage + mitte + hinten <= laeufe[r][1]) { jv = lage; break; }
          }
          if (jv < 0) break;
          von = (jv - s0 + zufall() * 0.9) * L;
          bis = von + c.wechselWeg;
          if (bis + hinten * L > V.horizont * laenge - 20 * L) break;
          k2 = kk === 1 ? (zufall() < 0.5 ? 0 : 2) : 1;                   // nur in die Nachbarspur
          c.wechsel.push({ von: von, bis: bis, x0: Vk.SPUREN[kk], x1: Vk.SPUREN[k2] });
          kk = k2;
          m = Math.ceil(bis / L) + Math.floor((V.wechselAbstand[0] + zufall() * (V.wechselAbstand[1] - V.wechselAbstand[0])) * N);
        }
      }
      return c;
    }

    // Wie viele Teilstuecke blockiert das Auto (zusammen mit Hindernissen die ganze Strasse) auf seiner Fahrt? -1 = Wechsel auf unerlaubter Stelle.
    function sperrzahl(c) {
      var s0 = c.s0, kk = laneIndex(c.xStart), m0 = 0, m1, m2, k2, e, w, z = 0;
      for (e = 0; e < c.wechsel.length; e++) {
        w = c.wechsel[e];
        k2 = laneIndex(w.x1);
        m1 = Math.floor(w.von / L); m2 = Math.ceil(w.bis / L);
        z += pf[kk][s0 + m1 + 1] - pf[kk][s0 + m0];
        z += Math.max(pf[kk][s0 + m2 + 1] - pf[kk][s0 + m1], pf[k2][s0 + m2 + 1] - pf[k2][s0 + m1]);
        if (!gut(s0 + Math.floor((w.von - c.blinkerWeg) / L) - 2, s0 + m2 + 4)) return -1;
        m0 = m2; kk = k2;
      }
      return z + pf[kk][s0 + M + 1] - pf[kk][s0 + m0];
    }

    // Kommen sich zwei Verkehrsautos je zu nah?
    function paarOK(c) {
      var t, d1, d2, dw, p, o2, Zl = Rennen.Verkehr.zaehler;
      for (t = 0; t <= tMax; t += 0.4) {
        d1 = c.v * t;
        if (d1 > V.horizont * laenge) break;
        Vk.spurBei(c, d1, tmp1);
        for (p = 0; p < liste.length; p++) {
          o2 = liste[p];
          d2 = o2.v * t;
          if (d2 > V.horizont * laenge) continue;
          dw = (c.w0 + d1) - (o2.w0 + d2);
          dw -= laenge * Math.round(dw / laenge);
          if (Math.abs(dw) >= V.abstand) continue;
          Vk.spurBei(o2, d2, tmp2);
          if (Math.abs(tmp1.x - tmp2.x) < V.spurAbstand) { Zl.paar++; return false; }
        }
      }
      return true;
    }

    // Je Auto: aus vielen Versuchen der mit den wenigsten blockierten Teilstuecken (und ohne Beinahe-Zusammenstoss mit anderem Verkehr)
    var id, versuch, c, best, bestZ, z;
    for (id = 0; id < V.proRunde; id++) {
      best = null; bestZ = 1e9;
      for (versuch = 0; versuch < V.versuche; versuch++) {
        c = kandidat(id);
        z = sperrzahl(c);
        if (z < 0) { Rennen.Verkehr.zaehler.wechselOrt++; continue; }
        if (z >= bestZ) continue;
        if (!paarOK(c)) continue;
        best = c; bestZ = z;
        if (z === 0) break;
      }
      if (best && bestZ <= V.sperrMax) { best.sperrteile = bestZ; liste.push(best); }
      else Rennen.Verkehr.zaehler.start++;
    }
    for (i = 0; i < liste.length; i++) liste[i].id = i;
    strecke.verkehr = liste;
    return liste;
  },

  // ---------------------------------------------------------------------------------------------
  // Im Rennen
  // ---------------------------------------------------------------------------------------------

  // Lebendige Zustaende (eines je Auto) fuer ein Rennen
  neu: function (strecke) {
    var liste = strecke.verkehr || [], aus = [], i, c;
    for (i = 0; i < liste.length; i++) {
      c = liste[i];
      aus.push({ id: i, art: 'verkehr', form: Rennen.Verkehr.FORMEN[c.form], farbe: c.farbe, tempo: c.v, treffer: c.treffer,
                 weg: c.w0, x: c.xStart, xZiel: c.xStart, blinker: 0 });
    }
    return aus;
  },

  // Zustand zur Rennzeit t (Sekunden seit dem Start)
  setze: function (r, t) {
    var liste = r.strecke.verkehr, V = r.verkehr, i, c, z, d;
    if (!liste) return;
    for (i = 0; i < V.length; i++) {
      c = liste[i]; z = V[i]; d = c.v * t;
      z.weg = c.w0 + d;
      Rennen.Verkehr.spurBei(c, d, z);
    }
  }
};
