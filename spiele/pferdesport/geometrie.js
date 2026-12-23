// Wo steht was im Bild? Reine Rechnung ohne Zeichnung, damit das Prüfwerkzeug sie mitbenutzen kann.
// Alle Längen in Metern. X = entlang der Strecke, Y = Höhe über dem Boden, auf dem das Pferd läuft.
//
// Tiefe: Das Pferd läuft auf der hinteren Linie. Jede Stange kommt von dort schräg nach vorn unten links
// (TIEFE_X nach links, TIEFE_Y nach unten). Ihr hinteres Ende liegt genau auf Höhe h, alles andere darunter.
// Darum berührt ein Huf, der im Hindernis mindestens h hoch ist, die Stange auch im Bild nicht.
(function (wurzel) {
  'use strict';
  const M = typeof module !== 'undefined' && module.exports ? require('./bildmasse.js') : wurzel.Masse;
  const TIEFE_X = 0.9, TIEFE_Y = 0.66;
  const WEIT = 0.6;                     // ab dieser Tiefe stehen zwei Ständerpaare
  const SENKEN_MAX = 0.5, HEBEN_MAX = 0.52;   // bei einem Abwurf: Pferd kurz tiefer, Stange kurz höher

  // Wo stehen die hinteren Ständer (= hinteres Ende der Stangen)?
  function paare(h) {
    return h.w < WEIT ? [h.x + h.w / 2] : [h.x - h.w / 2 + 0.12, h.x + h.w / 2];
  }

  // Welches Bild des Sprungbogens? q = Anteil der Flugzeit. u = dasselbe stufenlos, für die Höhe.
  function sprungBild(q) {
    const n = M.bewegungen.sprung.bilder;
    q = Math.max(0, Math.min(1, q));
    return { bild: Math.min(n - 1, Math.floor(q * n + 1e-9)), u: Math.max(0, Math.min(n - 1, q * n - 0.5)) };
  }

  // Wert einer Liste an der Stelle u, zwischen zwei Bildern gleitend.
  function zwischen(liste, u) {
    const i = Math.max(0, Math.min(liste.length - 1, Math.floor(u))), j = Math.min(liste.length - 1, i + 1);
    return liste[i] + (liste[j] - liste[i]) * Math.max(0, Math.min(1, u - i));
  }

  // Damit das Pferd im Bild nie seitlich wandert, liegt in jedem Bild die Körpermitte (Fell, leicht geglättet)
  // an derselben Stelle: so weit rechts der Pferdemitte wie im Galopp im Mittel.
  const KOERPER = {};
  const galoppMitte = M.bewegungen.galopp.koerper.reduce(function (s, k) { return s + k[0]; }, 0) / M.bewegungen.galopp.bilder;
  Object.keys(M.bewegungen).forEach(function (mo) {
    const k = M.bewegungen[mo].koerper, n = k.length;
    KOERPER[mo] = k.map(function (p, i) {
      const j = function (a) { return mo === 'galopp' ? (a + n) % n : Math.max(0, Math.min(n - 1, a)); };
      return (k[j(i - 1)][0] + p[0] * 2 + k[j(i + 1)][0]) / 4;
    });
  });

  // Lage eines Bildes (nichts wird gedreht). Zurück kommen die Bezugspunkte in Zellenpixeln: ankerX liegt auf der
  // Pferdemitte, ankerY ist die Zeile, die auf die Höhe der Hufe kommt. Galopp und Landung: fester Boden.
  function lage(mo, i, u) {
    const fest = mo === 'galopp' || mo === 'landung';
    return { ankerX: M.mitteX + KOERPER[mo][i] - galoppMitte, ankerY: fest ? M.boden : zwischen(M.bewegungen[mo].glatt, u === undefined ? i : u),
      punkte: mo === 'sprung' ? M.sprungHuelle[i] : null };
  }

  // Wie hoch muss ein Punkt an der Stelle X mindestens sein, damit er im Bild über der Stange bleibt?
  function noetigeHoehe(h, X) {
    let n = 0;
    paare(h).forEach(function (xb) {
      const d = X - xb;
      if (d <= 0 && d >= -TIEFE_X) n = Math.max(n, h.h + d * TIEFE_Y / TIEFE_X);
      else if (d > 0 && d < h.h / 2) n = Math.max(n, h.h - d * 2);
    });
    return n;
  }

  // Wo darf eine Berührung gezeigt werden? Nur dort, wo das Pferd die Stange wirklich kreuzt (am hinteren Ende, auf
  // seiner Linie). Weiter vorn läge die Stange näher beim Betrachter, da sähe eine Überschneidung nicht nach Treffer aus.
  const TREFF = 0.25;
  function treffHoehe(h, X) {
    let n = 0;
    paare(h).forEach(function (xb) {
      const d = X - xb;
      if (d <= 0.05 && d >= -TREFF) n = Math.max(n, h.h + Math.min(0, d) * TIEFE_Y / TIEFE_X);
    });
    return n;
  }

  // Der Pferde-Umriss im Sprungbild gegen die Stange: d > 0 = so weit drin, d < 0 = so viel Luft; X = wo.
  function naehe(h, mitte, y, l, hoeheAn) {
    let d = -9, wo = mitte;
    const p = l.punkte, an = hoeheAn || noetigeHoehe;
    for (let k = 0; k < p.length; k += 2) {
      const X = mitte + (p[k] - l.ankerX) / M.pixelJeMeter, n = an(h, X);
      if (n > 0) { const a = n - (y + (l.ankerY - p[k + 1]) / M.pixelJeMeter); if (a > d) { d = a; wo = X; } }
    }
    return { d: d, X: wo };
  }

  // Wirft dieser Sprung ab? Dann: wann berührt das Bild die Stange sichtbar, und was ist dafür zu tun?
  // Gerechnet wird mit denselben Stellen wie in den Regeln. Im Bild sind die Beine oft höher angezogen als dort,
  // darum sinkt das Pferd kurz etwas (senken) und die getroffene Stange hüpft ihm entgegen (heben).
  function abwurfPlan(R, h, x0, v, dauer) {
    const b = R.bahn(v, dauer), hufe = R.WERTE.hufe, a = h.x - h.w / 2, e = h.x + h.w / 2;
    let tc = null;
    [(a - x0 - hufe) / v, (e - x0 - hufe) / v, (a - x0 + hufe) / v, (e - x0 + hufe) / v].forEach(function (t) {
      if (tc === null && t > 0 && t <= b.T && R.hoehe(b, t) < h.h - 1e-6) tc = t;
    });
    if (tc === null && (e - x0 + hufe) / v > b.T && x0 + v * b.T + hufe > a && x0 + hufe < a) tc = b.T;   // Landung im Hindernis
    if (tc === null) return null;
    const stellen = [];
    for (let t = 0; t <= b.T + 1e-9; t += 1 / 60) {
      const s = sprungBild(t / b.T), n = naehe(h, x0 + v * t, R.hoehe(b, t), lage('sprung', s.bild, s.u), treffHoehe);
      if (n.d > -9) stellen.push({ t: t, d: n.d, X: n.X });
    }
    if (!stellen.length) return null;
    const best = stellen.reduce(function (m, s) { return Math.max(m, s.d); }, -9);
    // unter den deutlichsten Stellen die, die zeitlich am nächsten an der Wertung liegt
    const w = stellen.filter(function (s) { return s.d >= Math.min(0.02, best - 0.04); })
      .sort(function (p, q) { return Math.abs(p.t - tc) - Math.abs(q.t - tc); })[0];
    const fehlt = Math.max(0, 0.03 - w.d), senken = Math.min(fehlt, SENKEN_MAX, R.hoehe(b, w.t));
    const P = paare(h);
    let paar = 0;
    P.forEach(function (xb, i) { if (Math.abs(w.X - (xb - TIEFE_X / 2)) < Math.abs(w.X - (P[paar] - TIEFE_X / 2))) paar = i; });
    return { t: w.t, X: w.X, paar: paar, senken: senken, heben: Math.min(fehlt - senken, HEBEN_MAX), rest: Math.max(0, fehlt - senken - HEBEN_MAX) };
  }

  const Geometrie = { TIEFE_X: TIEFE_X, TIEFE_Y: TIEFE_Y, WEIT: WEIT, paare: paare, sprungBild: sprungBild, lage: lage, noetigeHoehe: noetigeHoehe, naehe: naehe, abwurfPlan: abwurfPlan };
  if (typeof module !== 'undefined' && module.exports) module.exports = Geometrie;
  else wurzel.Geometrie = Geometrie;
})(this);
