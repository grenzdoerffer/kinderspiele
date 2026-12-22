// Zeichnet ein Hindernis von der Seite, genau in den Maßen, mit denen gerechnet wird: Es ist h Meter hoch und
// w Meter tief. Die oberste Stange reicht über die ganze Tiefe, ihre Oberkante liegt bei h. Boden bei y = 0.
(function (wurzel) {
  'use strict';
  const PI = Math.PI;
  function box(c, x, y, b, h, farbe) { c.fillStyle = farbe; c.fillRect(x, y, b, h); }
  function oval(c, x, y, a, b, farbe) { c.fillStyle = farbe; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 2 * PI); c.fill(); }
  // Gestreifte Stange von x = -w/2 bis w/2, Mitte auf Höhe y (nach oben negativ)
  function stange(c, w, y, farben) {
    const n = Math.max(3, Math.round(w / 0.16));
    box(c, -w / 2, y - 0.04, w, 0.11, 'rgba(0,0,0,0.22)');
    for (let i = 0; i < n; i++) box(c, -w / 2 + w * i / n, y - 0.055, w / n + 0.005, 0.11, farben[i % 2]);
    box(c, -w / 2, y - 0.04, w, 0.025, 'rgba(255,255,255,0.35)');
  }
  function stuetze(c, x, h, farbe, kopf) {
    box(c, x - 0.09, -0.05, 0.18, 0.05, '#5d4a3a');
    box(c, x - 0.045, -h + 0.05, 0.09, h - 0.05, farbe);
    box(c, x - 0.012, -h + 0.05, 0.022, h - 0.05, 'rgba(255,255,255,0.3)');
    oval(c, x, -h + 0.06, 0.06, 0.06, kopf);
  }
  function wasser(c, w) {
    box(c, -w / 2, -0.13, w, 0.13, '#e9e6dd'); box(c, -w / 2 + 0.05, -0.11, w - 0.1, 0.09, '#3a9cc4');
    for (let i = 0; i < 3; i++) box(c, -w / 2 + 0.12 + i * w * 0.3, -0.095 + (i % 2) * 0.035, w * 0.16, 0.014, 'rgba(255,255,255,0.75)');
  }
  function blumen(c, w, y) {
    const n = Math.max(3, Math.round(w / 0.11));
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + 0.07 + (w - 0.14) * i / (n - 1), yy = y - (i % 3) * 0.05;
      oval(c, x, yy + 0.04, 0.065, 0.05, '#3c7f47'); oval(c, x, yy, 0.05, 0.05, ['#d4628f', '#f2c14e', '#8a63b8'][i % 3]); oval(c, x, yy, 0.017, 0.017, '#fff6d8');
    }
  }

  const ARTEN = {
    rotweiss: { pfosten: '#f4f1ea', kopf: '#c0303c', stange: ['#c0303c', '#f7f4ee'], unter: function (c, w, h) { stange(c, w, -h * 0.5, ['#f7f4ee', '#c0303c']); } },
    blauweiss: { pfosten: '#2a4d86', kopf: '#f4f1ea', stange: ['#2a4d86', '#f7f4ee'], unter: function (c, w, h) { stange(c, w, -h * 0.38, ['#2a4d86', '#f7f4ee']); stange(c, w, -h * 0.68, ['#f7f4ee', '#2a4d86']); } },
    wasser: { pfosten: '#f4f1ea', kopf: '#1f7ea8', stange: ['#1f7ea8', '#f7f4ee'], unter: function (c, w, h) { wasser(c, w); stange(c, w, -h * 0.55, ['#f7f4ee', '#1f7ea8']); } },
    mauer: { pfosten: '#8d4a35', kopf: '#d9cbb4', stange: ['#f7f4ee', '#8d4a35'], unter: function (c, w, h) {
      box(c, -w / 2, -h + 0.11, w, h - 0.11, '#d9cbb4');
      for (let r = 0; r * 0.15 < h - 0.13; r++) for (let x = -w / 2 + (r % 2) * 0.1 - 0.2; x < w / 2; x += 0.2) {
        const a = Math.max(x, -w / 2) + 0.01, e = Math.min(x + 0.19, w / 2) - 0.01, hoch = Math.min(0.13, h - 0.12 - r * 0.15);
        if (e > a) box(c, a, -r * 0.15 - hoch - 0.01, e - a, hoch, r % 2 ? '#a5583f' : '#96503a');
      } } },
    hecke: { pfosten: '#f4f1ea', kopf: '#2f6b3c', stange: ['#f7f4ee', '#2f6b3c'], unter: function (c, w, h) {
      box(c, -w / 2, -0.16, w, 0.16, '#7b5533'); box(c, -w / 2 + 0.03, -h + 0.22, w - 0.06, h - 0.36, '#2f6b3c');
      for (let x = -w / 2 + 0.12, i = 0; x < w / 2 - 0.05; x += 0.15, i++) { oval(c, x, -h + 0.24, 0.12, 0.12, ['#3c7f47', '#27572f', '#2f6b3c'][i % 3]); oval(c, x + 0.05, -h * 0.4, 0.09, 0.09, '#3c7f47'); } } },
    holz: { pfosten: '#7b5533', kopf: '#a87c50', stange: ['#a87c50', '#8f6640'], unter: function (c, w, h) {
      box(c, -w / 2, -h * 0.55, w, 0.13, '#97704a'); oval(c, 0, -h * 0.55 + 0.065, 0.05, 0.065, '#d4b183'); } },
    blumen: { pfosten: '#f4f1ea', kopf: '#d4628f', stange: ['#4d8a52', '#f7f4ee'], unter: function (c, w, h) {
      stange(c, w, -h * 0.66, ['#f7f4ee', '#4d8a52']); box(c, -w / 2, -0.24, w, 0.24, '#f4f1ea'); box(c, -w / 2, -0.24, w, 0.05, '#cfc8ba'); blumen(c, w, -0.3); } },
    planken: { pfosten: '#f4f1ea', kopf: '#22457e', stange: ['#f7f4ee', '#b3293a'], unter: function (c, w, h) {
      for (let y = 0.02, i = 0; y < h - 0.14; y += 0.17, i++) box(c, -w / 2, -y - Math.min(0.15, h - 0.12 - y), w, Math.min(0.15, h - 0.12 - y), i % 2 ? '#f7f4ee' : '#22457e'); } },
    stroh: { pfosten: '#8f6a3a', kopf: '#e0b04c', stange: ['#e0b04c', '#8f6a3a'], unter: function (c, w, h) {
      const hoch = h - 0.16;
      box(c, -w / 2, -hoch, w, hoch, '#d8b45a');
      c.strokeStyle = '#a8842f'; c.lineWidth = 0.018; c.beginPath();
      for (let i = 0; i < 26; i++) { const x = -w / 2 + 0.03 + (i * 0.137) % (w - 0.12), y = -0.04 - (i * 0.091) % (hoch - 0.08); c.moveTo(x, y); c.lineTo(x + 0.08, y - 0.02); }
      c.stroke(); box(c, -w * 0.22, -hoch, 0.03, hoch, '#8a5a2b'); box(c, w * 0.19, -hoch, 0.03, hoch, '#8a5a2b'); } },
    graben: { pfosten: '#4d8a52', kopf: '#f4f1ea', stange: ['#f7f4ee', '#4d8a52'], unter: function (c, w) {
      wasser(c, w);
      c.strokeStyle = '#4d7d3a'; c.lineWidth = 0.022; c.beginPath();
      [-1, 1].forEach(function (seite) { for (let i = 0; i < 6; i++) { const x = seite * (w / 2 - 0.04 - i * 0.035); c.moveTo(x, -0.08); c.lineTo(x + (i % 3 - 1) * 0.05, -0.3 - (i % 3) * 0.07); } });
      c.stroke(); } },
    kisten: { pfosten: '#f4f1ea', kopf: '#7b5533', stange: ['#f7f4ee', '#7b5533'], unter: function (c, w, h) {
      const hoch = h - 0.14, n = Math.max(1, Math.round(w / 0.4));
      for (let i = 0; i < n; i++) for (let r = 0; r < 2; r++) {
        const x = -w / 2 + w * i / n + 0.01, y = -hoch * (r + 1) / 2 + 0.01, b = w / n - 0.02, hh = hoch / 2 - 0.02;
        box(c, x, y, b, hh, '#a87c50'); box(c, x + 0.04, y + 0.04, b - 0.08, hh - 0.08, '#8f6640');
        c.strokeStyle = '#c29a6c'; c.lineWidth = 0.035; c.beginPath(); c.moveTo(x + 0.04, y + hh - 0.04); c.lineTo(x + b - 0.04, y + 0.04); c.stroke();
      } } },
    gold: { pfosten: '#fbf7ee', kopf: '#d6a93f', stange: ['#d6a93f', '#fbf7ee'], unter: function (c, w, h) {
      stange(c, w, -h * 0.68, ['#fbf7ee', '#d6a93f']); stange(c, w, -h * 0.42, ['#d6a93f', '#fbf7ee']);
      [-w * 0.27, w * 0.27].forEach(function (x) { oval(c, x, -0.17, 0.18, 0.17, '#2f6b3c'); oval(c, x - 0.05, -0.22, 0.045, 0.045, '#fbf7ee'); oval(c, x + 0.07, -0.13, 0.045, 0.045, '#fbf7ee'); }); } }
  };

  function zeichnen(c, hind, gefallen, seit) {
    const a = ARTEN[hind.art] || ARTEN.rotweiss, w = hind.w, h = hind.h;
    a.unter(c, w, h);
    stuetze(c, -w / 2 + 0.05, h, a.pfosten, a.kopf);
    stuetze(c, w / 2 - 0.05, h, a.pfosten, a.kopf);
    const y = -h + 0.055, q = gefallen ? Math.min(1, (seit || 0) / 0.35) : 0;
    c.save();
    c.translate(q * 0.35, y + q * q * (-y - 0.06));
    c.rotate(q * 0.12);
    stange(c, w, 0, a.stange);
    c.restore();
  }
  wurzel.Hindernisse = { zeichnen: zeichnen };
})(this);
