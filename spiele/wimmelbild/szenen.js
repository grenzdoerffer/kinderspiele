// Alle Szenen. Eine neue Szene braucht: Teile im Katalog (werkzeuge/wimmelbild-katalog.py), erzeugen, ausschneiden und hier einen Block.
// grund = mittlere Farbe des Hintergrunds, wasser = Teile schwimmen (kein Schatten), aufbau setzt die festen Teile, ort liefert Plätze für Dinge.
(function (g) {
  'use strict';
  const S = {};
  S.markt = {
    name: 'Wochenmarkt', leiste: '#e9b48c', grund: [222, 204, 170],
    aufbau(w, ziele) {
      const oben = 490, staende = w.misch(w.art('g').filter(t => t.id.startsWith('stand'))), extra = w.misch(['brunnen', 'karussell', 'wagen', 'baum1', 'baum2', 'baum1', 'baum2']);
      const gross = w.misch(staende.map(t => t.id).concat(extra, w.misch(staende.map(t => t.id)).slice(0, 5)));
      const plaetze = []; [660, 890, 1120, 1350, 1575].forEach((y, z) => { for (let i = 0; i < 6; i++) plaetze.push([200 + i * 400 + (z % 2 ? 110 : -60), y]); });
      let k = 0; for (const [x, y] of w.misch(plaetze)) { if (k >= gross.length) break;
        if (w.versuche(12, () => w.neu(w.teil[gross[k]], x + w.zw(-70, 70), Math.min(w.H - 8, y + w.zw(-30, 30))), 0.45, 1, 14)) k++; }
      const wo = () => [w.zw(30, w.B - 30), w.zw(oben, w.H - 8)];
      const viele = w.art('p').concat(w.art('t')), n = t => ziele.has(t.id) ? 0.75 : 0.6;
      for (const t of w.misch(viele).sort((a, b) => ziele.has(b.id) - ziele.has(a.id))) w.versuche(ziele.has(t.id) ? 600 : 60, () => w.neu(t, ...wo()), n(t), 1, 6);
      for (let i = 0; i < 22; i++) { const t = w.teil[w.aus(['taube', 'taube', 'spatz', 'huhn'])]; w.versuche(20, () => w.neu(t, ...wo()), 0.7, 1, 4); }
      const st = w.liste.filter(o => o.t.art === 'g');
      for (let i = 0; i < 150; i++) { const t = w.aus(w.art('f')); w.versuche(25, () => { if (w.r() < 0.35) return w.neu(t, ...wo()); const s = w.aus(st); return w.neu(t, s.mx + w.zw(-1, 1) * (s.rx + 55), s.tief + w.zw(-50, 45)); }, 0.5, 1, 1); }
    },
    ort(w) { const st = w.liste;
      if (w.r() < 0.3) return [w.zw(30, w.B - 30), w.zw(490, w.H - 8)];
      const s = w.aus(st); return [s.mx + w.zw(-1, 1) * (s.rx + 26), s.tief - w.zw(-14, 46)]; }
  };
  const BODEN = 990;
  S.wasser = {
    name: 'Unterwasser', leiste: '#1b7f9c', wasser: true, grund: [70, 150, 170],
    aufbau(w, ziele) {
      const unten = (t, l, v) => w.versuche(l, () => w.neu(w.teil[t], w.zw(30, w.B - 30), w.zw(BODEN + 40, w.H - 10)), v, 1, 4);
      const frei = (t, n, v, y0, y1) => w.versuche(n, () => { const h = t.h / 1.8; return w.neu(t, w.zw(60, w.B - 60), w.zw((y0 || 20) + h, y1 || BODEN + 60), 1, true); }, v, 1);
      w.misch(['wrack', 'felsbogen', 'burg']).forEach((id, i) => w.versuche(60, () => w.neu(w.teil[id], 420 + i * 780 + w.zw(-90, 90), w.zw(BODEN + 40, BODEN + 170)), 0.5, 1));
      ['wal', 'uboot', 'krake'].forEach(id => frei(w.teil[id], 200, 0.6, 20, 900));
      const pfl = ['koralle1', 'koralle2', 'koralle3', 'koralle4', 'fels1', 'fels2', 'tang1', 'tang2'];
      for (let i = 0; i < 58; i++) unten(pfl[i % 8], 30, 0.5);
      const steht = { taucher3: 1, nixe1: 1, hummer: 1 }, n = t => ziele.has(t.id) ? 0.75 : 0.6;
      for (const t of w.misch(w.art('p').concat(w.art('t'))).sort((a, b) => ziele.has(b.id) - ziele.has(a.id))) for (let i = 0; i < (/qualle/.test(t.id) ? 4 : 1); i++) steht[t.id] ? unten(t.id, 600, n(t)) : frei(t, 500, n(t));
      const fische = w.art('f').filter(t => /^fisch/.test(t.id)), rest = w.art('f').filter(t => !/^fisch/.test(t.id));
      for (let s = 0; s < 30; s++) { const t = fische[s % fische.length], sp = w.r() < 0.5, mx = w.zw(120, w.B - 120), my = w.zw(140, 1150);
        for (let i = 0; i < 9; i++) w.versuche(6, () => { const o = w.neu(t, mx + w.zw(-170, 170), my + w.zw(-95, 95), 1, true); if (o.sp !== sp) { o.sp = sp; } return o; }, 0.6, 1); }
      for (let i = 0; i < 110; i++) unten(w.aus(rest).id, 12, 0.5);
    },
    ort(w, t) {
      if (w.r() < 0.15) return [w.zw(40, w.B - 40), w.zw(110, BODEN), true];
      if (w.r() < 0.3) return [w.zw(30, w.B - 30), w.zw(BODEN + 20, w.H - 8)];
      const s = w.aus(w.liste); if (s.schwimmt) return [s.mx + w.zw(-1, 1) * (s.b / 2 + 15), s.tief + w.zw(-s.h, 20), true];
      return [s.mx + w.zw(-1, 1) * (s.rx + 26), s.tief - w.zw(-14, 46)]; }
  };
  g.WimmelSzenen = S;
})(typeof window === 'undefined' ? globalThis : window);
