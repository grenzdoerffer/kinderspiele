// Verkehr: langsamere Autos, die in unsere Fahrtrichtung fahren (kein Gegenverkehr).
// Alle Zahlen stehen in schwierigkeit.js (Block "verkehr"). Alles folgt nur aus der Streckennummer:
//   - erzeuge() plant beim Setzen der Hindernisse (inhalte.js) jedes Auto: Einsatzstelle, Tempo, Spur und Spurwechsel. Alles folgt nur
//     aus der Streckennummer: dieselbe Nummer ergibt immer denselben Plan.
//   - Regel: Ein Verkehrsauto beruehrt nie die Trefferflaeche eines harten Hindernisses (Fels, Stamm, Eisblock). Dazu plant erzeuge() fuer jedes
//     Auto einen Spurplan, bei dem seine Spur (und die Zielspur eines Wechsels) frei von harten Hindernissen ist; es weicht durch Spurwechsel
//     aus (mit Blinker, langsam, nie in oder kurz vor engen Kurven). Die Hindernisse stehen so dicht, dass ein Auto nicht eine ganze Runde
//     frei bleibt: Am Ende seines freien Weges setzt es den Blinker, faehrt auf den Seitenstreifen und ist dann aus dem Spiel.
//   - Eingesetzt wird ein Auto, wenn der Spieler noch ausserhalb der Sichtweite davor ist (setze()): es springt nie ins Bild.
//     Danach faehrt es mit gleichbleibendem Tempo; sein Weg folgt aus der Zeit seit dem Einsetzen (Weg = Start + Tempo * Zeit).
//     Je Runde wird jedes Auto einmal eingesetzt.
// Wer ein Verkehrsauto von hinten oder der Seite trifft (und schneller ist), wird wie von einem Fels getroffen (rennlauf.js).

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Verkehr = {

  SPUREN: [-0.667, 0, 0.667],
  SCHULTER: 1.45,          // Seitenstreifen (x): dorthin faehrt ein Auto am Ende seines freien Weges
  zaehler: { start: 0, spur: 0, wechselSpur: 0, wechselOrt: 0, paar: 0 },     // nur zur Diagnose: warum Kandidaten abgelehnt wurden

  // Formen und gedaempfte Farben (Aussehen: objekte.js). Bewusst anders als die Rennautos: eckig oder ruhig, blasse Farben.
  FORMEN: ['lieferwagen', 'kleinbus', 'limousine'],
  FARBEN: [
    { name: 'Salbei',     oben: '#a7bba9', unten: '#78937d', dach: '#8fa893' },
    { name: 'Sand',       oben: '#d6c8a4', unten: '#ae9f7a', dach: '#c2b28d' },
    { name: 'Stahlblau',  oben: '#9db2c8', unten: '#6c86a3', dach: '#869db6' },
    { name: 'Altrosa',    oben: '#cfa8a6', unten: '#a07977', dach: '#b98f8d' }
  ],

  // Wo ist das Auto c nach dem Weg d (seit dem Einsetzen), und blinkt es? Ergebnis in out: x, xZiel (Spur, in die es wechselt), blinker (-1 links, 1 rechts, 0 aus)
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
    var V = regeln.verkehr;
    strecke.verkehr = [];
    if (!V || !(V.proRunde > 0) || !strecke.erlaubt) return strecke.verkehr;
    var teile = strecke.teile, N = teile.length, L = strecke.segLaenge, laenge = strecke.laenge;
    var zufall = W.zufallsfolge((Math.imul(daten.inhaltSamen | 0, 2654435761) + 977) >>> 0);
    var erlaubt = strecke.erlaubt, hoechst = T.hoechstTempo, rand = V.hindernisRand;
    var q, w, i, k, j, o, s, SCH = Vk.SCHULTER;

    // Gesperrt fuer ein Verkehrsauto: Spur k (0 bis 2) oder Seitenstreifen (3 links, 4 rechts) im Teilstueck q, wenn dort ein hartes Hindernis
    // das Auto beruehren wuerde (mit Rand; das Auto ist 260 lang, ein Hindernis wirkt auf die Teilstuecke q-3 bis q+3).
    var X = [Vk.SPUREN[0], Vk.SPUREN[1], Vk.SPUREN[2], -SCH, SCH];
    var B = [], PB = [], LEN = 2 * N + 600;
    for (k = 0; k < 5; k++) B.push(new Uint8Array(N));
    for (q = 0; q < N; q++) {
      var hl = teile[q].hindernisse;
      for (i = 0; i < hl.length; i++) {
        o = hl[i];
        if (o.wirkung !== 'hart') continue;
        for (k = 0; k < 5; k++) {
          if (Math.abs(o.x - X[k]) >= o.treffer + I.AUTO_HALB + rand) continue;
          for (w = q - 3; w <= q + 3; w++) B[k][((w % N) + N) % N] = 1;
        }
      }
    }
    // Summen ueber zwei Runden (Index mod N), damit jede Strecke mit einer Abfrage geprueft wird
    for (k = 0; k < 5; k++) {
      PB.push(new Int32Array(LEN + 1));
      for (j = 0; j < LEN; j++) PB[k][j + 1] = PB[k][j] + B[k][j % N];
    }
    var PE = new Int32Array(LEN + 1);
    for (j = 0; j < LEN; j++) PE[j + 1] = PE[j] + (erlaubt[j % N] ? 0 : 1);
    function frei(k, a, b) { return PB[k][b + 1] - PB[k][a] === 0; }
    function ortOK(a, b) { return PE[b + 1] - PE[a] === 0; }

    var JMAX = Math.min(N - 40, Math.floor(V.laengeMax * N)), INF = 1e9;
    var kost = new Float64Array((JMAX + 1) * 3), vor = new Int32Array((JMAX + 1) * 3);

    // Plan eines Autos ab Teilstueck e mit Tempo v: von Spur k0 aus so weit wie moeglich fahren (wenige Wechsel), am Ende auf den Seitenstreifen.
    // Zustand (j, k): j Teilstuecke nach dem Einsetzen in Spur k. Wechsel: Blinker bl Teilstuecke, dann Wechsel ch Teilstuecke (beide Spuren frei, Ort erlaubt).
    function plane(e, v, k0, vorliebe, rausch) {
      var blinkerWeg = v * V.blinkerZeit, wechselWeg = v * V.wechselZeit;
      var bl = Math.ceil(blinkerWeg / L), ch = Math.ceil(wechselWeg / L) + 1, dauer = bl + ch;
      var j, k, k2, c0, idx, j2, best = -INF, bj = -1, bk = -1, bs = 0, side, sc;
      kost.fill(INF); vor.fill(-1);
      if (!frei(k0, e, e)) return null;
      kost[k0] = 0;
      for (j = 0; j <= JMAX; j++) {
        for (k = 0; k < 3; k++) {
          c0 = kost[j * 3 + k];
          if (c0 >= INF) continue;
          j2 = j + dauer;
          // Ende: von einer Aussenspur auf den Seitenstreifen
          if (k !== 1) {
            side = k === 0 ? 3 : 4;
            if (frei(k, e + j, e + j2) && frei(side, e + j + bl, e + j2) && ortOK(e + j - 1, e + j2 + 4)) {
              sc = j - 40 * c0;
              if (sc > best && j >= V.minLeben) { best = sc; bj = j; bk = k; bs = side; }
            }
          }
          if (j >= JMAX) continue;
          if (frei(k, e + j + 1, e + j + 1)) {                                    // weiterfahren
            idx = (j + 1) * 3 + k;
            if (c0 + (k === vorliebe ? 0 : 0.004) < kost[idx]) { kost[idx] = c0 + (k === vorliebe ? 0 : 0.004); vor[idx] = j * 3 + k; }
          }
          if (j2 > JMAX) continue;
          for (k2 = k - 1; k2 <= k + 1; k2 += 2) {                                  // Wechsel in die Nachbarspur
            if (k2 < 0 || k2 > 2) continue;
            if (!frei(k, e + j, e + j2) || !frei(k2, e + j + bl, e + j2) || !ortOK(e + j - 1, e + j2 + 4)) continue;
            idx = j2 * 3 + k2;
            if (c0 + 1 + rausch < kost[idx]) { kost[idx] = c0 + 1 + rausch; vor[idx] = j * 3 + k; }
          }
        }
      }
      if (bj < 0) return null;
      var wechsel = [], cur = bj * 3 + bk, pv, pj, pk;
      while (vor[cur] >= 0) {
        pv = vor[cur]; pj = Math.floor(pv / 3); pk = pv % 3;
        if (Math.floor(cur / 3) - pj === dauer) wechsel.unshift({ von: pj * L + blinkerWeg, bis: pj * L + blinkerWeg + wechselWeg, x0: X[pk], x1: X[cur % 3] });
        cur = pv;
      }
      var nWechsel = wechsel.length;
      wechsel.push({ von: bj * L + blinkerWeg, bis: bj * L + blinkerWeg + wechselWeg, x0: X[bk], x1: X[bs] });     // Ausfahrt
      if (nWechsel > V.wechselMax) return null;
      return { leben: bj + dauer, wechsel: wechsel, blinkerWeg: blinkerWeg, wechselWeg: wechselWeg, wechsel0: nWechsel };
    }

    var liste = [], formVersatz = Math.floor(zufall() * 3), farbVersatz = Math.floor(zufall() * Vk.FARBEN.length), n = V.proRunde;
    var tempos = [];
    for (i = 0; i < n; i++) tempos.push(V.tempo[0] + zufall() * (V.tempo[1] - V.tempo[0]));
    tempos.sort(function (a, b) { return a - b; });      // weiter vorn (spaeter eingesetzt) faehrt das schnellere Auto: so holen sich Verkehrsautos nicht untereinander ein
    var erl = [];
    for (s = 0; s < N; s++) if (erlaubt[s]) erl.push(s);
    var id, versuch, e, kk, p, bestP, bestE, bestK, bestV, lo, hi;
    for (id = 0; id < n; id++) {
      // Einsatzstelle in "ihrem" Teil der Runde, dort mit dem laengsten freien Weg
      bestP = null;
      lo = Math.floor(id * N / n); hi = Math.floor((id + 1) * N / n);
      for (versuch = 0; versuch < V.versuche; versuch++) {
        e = lo + Math.floor(zufall() * (hi - lo));
        if (!erlaubt[e % N]) continue;
        kk = Math.floor(zufall() * 3);
        p = plane(e, hoechst * tempos[id], kk, Math.floor(zufall() * 3), zufall() * 0.4);
        if (!p) continue;
        if (!bestP || p.leben > bestP.leben) { bestP = p; bestE = e; bestK = kk; }
        if (p.leben >= V.gutLeben) break;
      }
      if (!bestP) { Rennen.Verkehr.zaehler.start++; continue; }
      liste.push({
        id: liste.length, form: (id + formVersatz) % Vk.FORMEN.length, farbe: (id + farbVersatz) % Vk.FARBEN.length,
        v: hoechst * tempos[id], treffer: V.treffer, blinkerWeg: bestP.blinkerWeg, wechselWeg: bestP.wechselWeg, laenge: laenge,
        e: bestE, w0: (((bestE - strecke.ziellinie) % N + N) % N) * L + Math.floor(zufall() * L),
        xStart: X[bestK], wechsel: bestP.wechsel, leben: bestP.leben * L, wechsel0: bestP.wechsel0
      });
    }
    strecke.verkehr = liste;
    return liste;
  },

  // ---------------------------------------------------------------------------------------------
  // Im Rennen
  // ---------------------------------------------------------------------------------------------

  // Lebendige Zustaende (eines je Auto) fuer ein Rennen. aktiv = ist gerade auf der Strecke (eingesetzt).
  neu: function (strecke) {
    var liste = strecke.verkehr || [], aus = [], i, c;
    for (i = 0; i < liste.length; i++) {
      c = liste[i];
      aus.push({ id: i, art: 'verkehr', form: Rennen.Verkehr.FORMEN[c.form], farbe: c.farbe, tempo: c.v, treffer: c.treffer,
                 weg: c.w0, x: c.xStart, xZiel: c.xStart, blinker: 0, aktiv: false, runde: 0, start: 0, seit: 0 });
    }
    return aus;
  },

  // Verkehr fuer die Rennzeit t. Ein Auto wird eingesetzt, wenn sein Einsatzort noch ausserhalb der Sichtweite des Spielers liegt,
  // aber nicht weiter als "vorlauf" Welteinheiten davon (und nur, wenn er zu Rennbeginn noch nicht zu sehen waere). Es ist aus dem Spiel,
  // wenn sein Weg zu Ende ist.
  setze: function (r, t) {
    var liste = r.strecke.verkehr, V = r.verkehr, i, c, z, d, dist, sp = r.spieler, T = Rennen.Technik, S = r.strecke;
    var reg = r.regeln.verkehr, sicht = (T.sichtweite + 15) * S.segLaenge, vorlauf = reg.vorlauf * S.segLaenge;
    if (!liste) return;
    for (i = 0; i < V.length; i++) {
      c = liste[i]; z = V[i];
      if (!z.aktiv) {
        if (z.runde >= r.regeln.runden) continue;
        dist = c.w0 + z.runde * S.laenge - sp.weg;            // so weit liegt der Einsatzort vor dem Spieler
        if (dist < sicht) { z.runde++; continue; }           // schon zu nah (oder vorbei): in dieser Runde nicht einsetzen
        if (dist > sicht + vorlauf) continue;
        z.aktiv = true; z.start = t;
      }
      d = c.v * (t - z.start);
      z.weg = c.w0 + z.runde * S.laenge + d;
      Rennen.Verkehr.spurBei(c, d, z);
      if (d > c.leben && z.x === z.xZiel && Math.abs(z.x) > 1) {
        dist = z.weg - sp.weg;                                // aus dem Spiel, sobald es nicht mehr zu sehen ist (weit vorn oder hinter uns)
        if (dist > sicht || dist < -3 * S.segLaenge * 10) { z.aktiv = false; z.runde++; z.blinker = 0; }
      }
    }
  }
};
