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
  const SENKEN_MAX = 0.3, HEBEN_MAX = 0.45;   // bei einem Abwurf: Pferd kurz tiefer, Stange kurz höher
  const WINKEL = 11 * Math.PI / 180;

  // Wo stehen die hinteren Ständer (= hinteres Ende der Stangen)?
  function paare(h) {
    return h.w < WEIT ? [h.x + h.w / 2] : [h.x - h.w / 2 + 0.12, h.x + h.w / 2];
  }

  // Welches Bild des Sprungbogens, und wie weit ist der Körper gedreht? q = Anteil der Flugzeit.
  function sprungBild(q) {
    const n = M.bewegungen.sprung.bilder;
    q = Math.max(0, Math.min(1, q));
    // Ganz am Anfang und Ende ungedreht, damit die Bilder nahtlos in den Galopp übergehen.
    const weich = Math.min(1, q / 0.15, (1 - q) / 0.15);
    return { bild: Math.min(n - 1, Math.floor(M.sprungStart + q * (n - 1 - M.sprungStart) + 1e-9)), winkel: -WINKEL * Math.cos(Math.PI * q) * weich };
  }

  // Lage eines Bildes: gedreht um einen Punkt im Sattel. Zurück kommen die Bezugspunkte in Zellenpixeln:
  // ankerX liegt auf der Pferdemitte, ankerY ist die Zeile, die auf die Höhe der Hufe kommt.
  function lage(mo, i, winkel) {
    const cw = M.zelle[0], ch = M.zelle[1], px = cw * 0.45, py = ch * 0.5;
    const c = Math.cos(winkel || 0), s = Math.sin(winkel || 0);
    const drehX = function (x, y) { return px + c * (x - px) - s * (y - py); };
    const drehY = function (x, y) { return py + s * (x - px) + c * (y - py); };
    const unten = M.bewegungen[mo].unterkante[i];
    const l = { px: px, py: py, winkel: winkel || 0, ankerX: M.mitteX, ankerY: mo === 'galopp' ? M.boden : unten, punkte: null };
    if (mo === 'sprung') {
      const h = M.sprungHuelle[i], punkte = [];
      let tief = -1e9;
      for (let k = 0; k < h.length; k += 2) {
        const x = drehX(h[k], h[k + 1]), y = drehY(h[k], h[k + 1]);
        punkte.push(x, y);
        if (y > tief) tief = y;
      }
      l.ankerX = drehX(M.mitteX, py); l.ankerY = tief; l.punkte = punkte;
    }
    return l;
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

  // Der Pferde-Umriss im Sprungbild gegen die Stange: d > 0 = so weit drin, d < 0 = so viel Luft; X = wo.
  function naehe(h, mitte, y, l) {
    let d = -9, wo = mitte;
    const p = l.punkte;
    for (let k = 0; k < p.length; k += 2) {
      const X = mitte + (p[k] - l.ankerX) / M.pixelJeMeter, n = noetigeHoehe(h, X);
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
      const s = sprungBild(t / b.T), n = naehe(h, x0 + v * t, R.hoehe(b, t), lage('sprung', s.bild, s.winkel));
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
