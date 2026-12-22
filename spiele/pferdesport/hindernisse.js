// Zeichnet Hindernisse von der Seite (leicht schräg), Maße in Metern, Boden bei y = 0. Für spätere Disziplinen mitbenutzbar.
(function (wurzel) {
  'use strict';
  const PI = Math.PI;
  function box(c, x, y, b, h, farbe, r) {
    c.fillStyle = farbe; c.beginPath();
    if (r && c.roundRect) c.roundRect(x, y, b, h, r); else c.rect(x, y, b, h);
    c.fill();
  }
  function oval(c, x, y, a, b, farbe) { c.fillStyle = farbe; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 2 * PI); c.fill(); }
  // Gestreifte Stange. Von der Seite sieht man sie schräg nach hinten: links unten vorn, rechts oben hinten.
  function stange(c, y, farben, gefallen, seit) {
    const w = gefallen ? Math.min(1, (seit || 0) / 0.35) : 0;
    const x1 = -0.42, x2 = 0.42, y1 = y + 0.07, y2 = y - 0.07;
    c.save(); c.translate(w * 0.75, w * w * (-y - 0.07)); c.rotate(w * (PI * 0.052));
    const ny1 = y1 - y, ny2 = y2 - y;
    c.translate(0, y); c.lineCap = 'round';
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 0.14; c.beginPath(); c.moveTo(x1, ny1 + 0.015); c.lineTo(x2, ny2 + 0.015); c.stroke();
    for (let i = 0; i < 5; i++) {
      c.lineCap = i === 0 || i === 4 ? 'round' : 'butt';
      c.strokeStyle = farben[i % 2]; c.lineWidth = 0.11; c.beginPath();
      c.moveTo(x1 + (x2 - x1) * i / 5, ny1 + (ny2 - ny1) * i / 5); c.lineTo(x1 + (x2 - x1) * (i + 1) / 5, ny1 + (ny2 - ny1) * (i + 1) / 5); c.stroke();
    }
    c.restore();
  }
  function pfosten(c, x, hoehe, farbe, kopf, dy) {
    box(c, x - 0.19, dy - 0.07, 0.38, 0.07, '#5d4a3a', 0.02);
    box(c, x - 0.065, dy - hoehe, 0.13, hoehe - 0.05, farbe, 0.03);
    box(c, x - 0.02, dy - hoehe, 0.03, hoehe - 0.05, 'rgba(255,255,255,0.3)');
    oval(c, x, dy - hoehe - 0.03, 0.085, 0.085, kopf);
  }

  const ARTEN = {
    rotweiss: { pfosten: '#f4f1ea', kopf: '#c0303c', stangen: ['#c0303c', '#f7f4ee'] },
    blauweiss: { pfosten: '#2a4d86', kopf: '#f4f1ea', stangen: ['#2a4d86', '#f7f4ee'] },
    hecke: { pfosten: '#f4f1ea', kopf: '#2f6b3c', stangen: ['#f7f4ee', '#2f6b3c'] },
    mauer: { pfosten: '#8d4a35', kopf: '#d9cbb4', stangen: ['#f7f4ee', '#8d4a35'] },
    holz: { pfosten: '#7b5533', kopf: '#a87c50', stangen: ['#a87c50', '#8f6640'] },
    wasser: { pfosten: '#f4f1ea', kopf: '#1f7ea8', stangen: ['#1f7ea8', '#f7f4ee'] },
    blumen: { pfosten: '#f4f1ea', kopf: '#d4628f', stangen: ['#4d8a52', '#f7f4ee'] },
    gold: { pfosten: '#fbf7ee', kopf: '#d6a93f', stangen: ['#d6a93f', '#fbf7ee'] }
  };

  function unterbau(c, art) {
    if (art === 'rotweiss') stange(c, -0.55, ['#c0303c', '#f7f4ee']);
    else if (art === 'blauweiss') { stange(c, -0.42, ['#f7f4ee', '#2a4d86']); stange(c, -0.7, ['#2a4d86', '#f7f4ee']); }
    else if (art === 'hecke') {
      box(c, -0.45, -0.18, 0.9, 0.18, '#7b5533', 0.03);
      for (let i = 0; i < 17; i++) oval(c, -0.38 + (i % 6) * 0.152 + (i > 11 ? 0.03 : 0), -0.24 - Math.floor(i / 6) * 0.18, 0.13, 0.13, ['#2f6b3c', '#3c7f47', '#27572f'][i % 3]);
    } else if (art === 'mauer') {
      box(c, -0.42, -0.72, 0.84, 0.72, '#d9cbb4', 0.02);
      for (let r = 0; r < 4; r++) for (let i = -1; i < 4; i++) {
        const x = Math.max(-0.40, -0.40 + i * 0.27 + (r % 2) * 0.13), e = Math.min(0.40, -0.40 + i * 0.27 + (r % 2) * 0.13 + 0.245);
        if (e > x) box(c, x, -0.70 + r * 0.175, e - x, 0.15, r % 2 ? '#a5583f' : '#96503a', 0.015);
      }
      box(c, -0.47, -0.79, 0.94, 0.09, '#6f3b2b', 0.03);
    } else if (art === 'holz') {
      [-0.26, 0.26].forEach(function (x) { box(c, x - 0.05, -0.75, 0.1, 0.75, '#6a472a', 0.02); });
      [-0.3, -0.57].forEach(function (y) { box(c, -0.45, y, 0.9, 0.13, '#97704a', 0.06); oval(c, -0.45, y + 0.065, 0.045, 0.065, '#d4b183'); });
    } else if (art === 'wasser') {
      box(c, -0.75, -0.09, 1.5, 0.11, '#e9e6dd', 0.04); box(c, -0.69, -0.075, 1.38, 0.07, '#3a9cc4', 0.03);
      box(c, -0.45, -0.062, 0.4, 0.014, 'rgba(255,255,255,0.7)'); box(c, 0.15, -0.035, 0.3, 0.012, 'rgba(255,255,255,0.6)');
      stange(c, -0.55, ['#f7f4ee', '#1f7ea8']);
    } else if (art === 'blumen') {
      stange(c, -0.68, ['#f7f4ee', '#4d8a52']);
      box(c, -0.46, -0.24, 0.92, 0.24, '#f4f1ea', 0.03); box(c, -0.46, -0.24, 0.92, 0.05, '#cfc8ba');
      for (let i = 0; i < 12; i++) { const x = -0.39 + i * 0.071, y = -0.30 - (i % 3) * 0.055; oval(c, x, y + 0.04, 0.06, 0.045, '#3c7f47'); oval(c, x, y, 0.048, 0.048, ['#d4628f', '#f2c14e', '#8a63b8'][i % 3]); oval(c, x, y, 0.016, 0.016, '#fff6d8'); }
    } else if (art === 'gold') {
      stange(c, -0.40, ['#fbf7ee', '#d6a93f']); stange(c, -0.68, ['#d6a93f', '#fbf7ee']);
      [-0.3, 0.3].forEach(function (x) { oval(c, x, -0.17, 0.19, 0.17, '#2f6b3c'); oval(c, x - 0.05, -0.22, 0.05, 0.05, '#fbf7ee'); oval(c, x + 0.07, -0.14, 0.05, 0.05, '#fbf7ee'); });
    }
  }

  // teil: 'hinten' (vor dem Pferd zeichnen) und 'vorn' (nach dem Pferd: der nahe Pfosten liegt davor).
  function zeichnen(c, art, teil, gefallen, seit) {
    const a = ARTEN[art] || ARTEN.rotweiss;
    if (teil === 'hinten') {
      pfosten(c, 0.5, 1.35, a.pfosten, a.kopf, -0.14);
      unterbau(c, art);
      stange(c, -1.0, a.stangen, gefallen, seit);
    } else pfosten(c, -0.5, 1.35, a.pfosten, a.kopf, 0.06);
  }
  wurzel.Hindernisse = { zeichnen: zeichnen };
})(this);
