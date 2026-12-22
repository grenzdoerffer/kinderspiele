// Das Winterdorf: Hintergrund und die neun Verstecke. Feld 1600 x 900.
// Bilddateien statt Zeichnung: in DATEIEN eintragen (Pfad mit ?v=), sonst wird per Code gezeichnet.
//   hintergrund: Bild fuer genau das Feld 1600 x 900 (die Raender zeichnet weiter der Code)
//   deckung[i]:  Bild des Gegenstands vor Versteck i, deckt das Quadrat x-2r..x+2r, y-2r..y+2r
(function (wurzel) {
  'use strict';
  const DATEIEN = { hintergrund: null, deckung: [null, null, null, null, null, null, null, null, null] };
  const V = wurzel.FrechdachseLogik.VERSTECKE;
  const ART = ['schornstein', 'gaube', 'schornstein', 'fenster', 'haufen', 'fass', 'kiste', 'haufen', 'holz'];

  function laden(pfad) { if (!pfad) return null; const b = new Image(); b.src = pfad; return b; }
  const bildHinten = laden(DATEIEN.hintergrund), bildDeckung = DATEIEN.deckung.map(laden);
  const fertig = b => b && b.complete && b.naturalWidth > 0;

  // ---------- kleine Helfer ----------
  function form(c, punkte, farbe) {
    c.beginPath(); c.moveTo(punkte[0], punkte[1]);
    for (let i = 2; i < punkte.length; i += 2) c.lineTo(punkte[i], punkte[i + 1]);
    c.closePath(); c.fillStyle = farbe; c.fill();
  }
  function kasten(c, x, y, b, h, rund, farbe) {
    c.beginPath(); c.moveTo(x + rund, y);
    c.arcTo(x + b, y, x + b, y + h, rund); c.arcTo(x + b, y + h, x, y + h, rund);
    c.arcTo(x, y + h, x, y, rund); c.arcTo(x, y, x + b, y, rund);
    c.closePath(); c.fillStyle = farbe; c.fill();
  }
  function oval(c, x, y, rx, ry, farbe) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = farbe; c.fill(); }
  function verlauf(c, y0, y1, a, b) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
  function schein(c, x, y, r, staerke) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,190,90,' + staerke + ')'); g.addColorStop(1, 'rgba(255,190,90,0)');
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function licht(c, x, y, b, h) {   // warmes Fenster mit Sprossen
    schein(c, x + b / 2, y + h / 2, Math.max(b, h) * 1.3, 0.3);
    kasten(c, x - 3, y - 3, b + 6, h + 6, 3, '#3a2420');
    c.fillStyle = verlauf(c, y, y + h, '#ffe9a8', '#f2a244'); c.fillRect(x, y, b, h);
    c.fillStyle = '#4a2c22'; c.fillRect(x + b / 2 - 2, y, 4, h); c.fillRect(x, y + h / 2 - 2, b, 4);
    kasten(c, x - 6, y + h + 2, b + 12, 7, 3, '#e9effc');
  }
  function tanne(c, x, y, h, farbe, schnee) {
    for (let i = 0; i < 3; i++) {
      const top = y - h + i * h * 0.22, unten = y - h * 0.5 + i * h * 0.25, b = h * (0.18 + i * 0.07);
      form(c, [x, top, x + b, unten, x - b, unten], farbe);
      if (schnee) form(c, [x, top, x + b * 0.45, top + (unten - top) * 0.45, x + b * 0.1, top + (unten - top) * 0.36, x - b * 0.45, top + (unten - top) * 0.45], schnee);
    }
    c.fillStyle = '#2a1d22'; c.fillRect(x - h * 0.035, y - h * 0.02, h * 0.07, h * 0.08);
  }
  function haus(c, x, boden, b, wandH, dachH, wand, dach, fenster) {
    c.fillStyle = wand; c.fillRect(x - b / 2, boden - wandH, b, wandH);
    const t = boden - wandH;
    form(c, [x - b / 2 - 18, t + 6, x, t - dachH, x + b / 2 + 18, t + 6], dach);
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#dfe8fa'; c.lineWidth = 12;
    c.beginPath(); c.moveTo(x - b / 2 - 18, t + 4); c.lineTo(x, t - dachH); c.lineTo(x + b / 2 + 18, t + 4); c.stroke();
    (fenster || []).forEach(f => licht(c, x + f[0], t + f[1], f[2], f[3]));
  }

  // ---------- Hintergrund; (x0,y0)-(x1,y1) ist alles Sichtbare in Feld-Einheiten ----------
  function hintergrund(c, x0, y0, x1, y1) {
    const b = x1 - x0;
    c.fillStyle = verlauf(c, Math.min(y0, 0), 420, '#0e1638', '#5b4a78'); c.fillRect(x0, y0, b, 460 - y0);
    let z = 7;
    const zufall = () => (z = (z * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 130; i++) { c.globalAlpha = 0.3 + zufall() * 0.6; oval(c, x0 + zufall() * b, y0 + zufall() * (230 - y0), 1.6, 1.6, '#fff'); }
    c.globalAlpha = 1;
    schein(c, 1080, 150, 130, 0.18); oval(c, 1080, 150, 36, 36, '#f8efd2'); oval(c, 1066, 140, 8, 8, '#e6dbb8'); oval(c, 1092, 162, 6, 6, '#e6dbb8');
    // ferne Huegel mit Wald
    for (const [hoehe, farbe, baum] of [[235, '#3d4272', '#2c3360'], [300, '#4d5688', '#263058']]) {
      c.beginPath(); c.moveTo(x0, 900);
      for (let x = x0; x <= x1 + 40; x += 40) c.lineTo(x, hoehe + Math.sin(x / 190 + hoehe) * 30);
      c.lineTo(x1 + 40, 900); c.fillStyle = farbe; c.fill();
      for (let x = Math.floor(x0 / 90) * 90; x < x1; x += 90) tanne(c, x + (hoehe % 7) * 9, hoehe + 24 + Math.sin(x / 190 + hoehe) * 30, 52 + Math.abs(x % 4) * 6, baum);
    }
    // hintere Haeuserreihe
    haus(c, 60, 470, 130, 80, 70, '#4b3f62', '#352a48', [[-30, 20, 26, 30]]);
    haus(c, 540, 455, 140, 90, 85, '#564a6e', '#2f2a4c', [[-40, 22, 28, 32], [14, 22, 28, 32]]);
    haus(c, 1060, 455, 120, 100, 80, '#4a4670', '#372b4d', [[-16, 30, 30, 36]]);
    // Kirchturm
    c.fillStyle = '#3f3a62'; c.fillRect(1490, 270, 66, 190); form(c, [1482, 272, 1523, 170, 1564, 272], '#2b2546'); licht(c, 1511, 300, 24, 34);
    // Haeuser der hinteren Verstecke
    haus(c, 300, 465, 210, 55, 92, '#66516f', '#7a3d4a', [[-66, 12, 34, 30], [30, 12, 34, 30]]);
    haus(c, 1300, 465, 210, 55, 92, '#5a5679', '#436070', [[-66, 12, 34, 30], [30, 12, 34, 30]]);
    haus(c, 800, 470, 250, 55, 170, '#705468', '#5c3550', [[-80, 14, 34, 30], [46, 14, 34, 30]]);
    // Schneeboden in drei Stufen
    for (const [hoehe, a, e] of [[455, '#8f9cc8', '#a9b5da'], [630, '#aebbe0', '#c4d0ec'], [820, '#cfdaf2', '#e8eefc']]) {
      c.beginPath(); c.moveTo(x0, y1);
      for (let x = x0; x <= x1 + 40; x += 40) c.lineTo(x, hoehe + Math.sin(x / 260 + hoehe) * 12);
      c.lineTo(x1 + 40, y1); c.fillStyle = verlauf(c, hoehe, hoehe + 190, a, e); c.fill();
    }
    // Haus mit dem vorderen Fenster
    haus(c, 180, 645, 290, 215, 62, '#8a5a50', '#5a2f3c', []);
    licht(c, 52, 505, 34, 52); licht(c, 276, 505, 34, 52);
    // Lichterketten, Laternen, Baeume am Rand
    for (const x of [470, 1190]) {
      schein(c, x, 500, 130, 0.35);
      c.fillStyle = '#23233f'; c.fillRect(x - 5, 500, 10, 150);
      kasten(c, x - 16, 478, 32, 36, 6, '#23233f'); kasten(c, x - 10, 484, 20, 24, 4, '#ffd27a'); form(c, [x - 22, 480, x, 462, x + 22, 480], '#dfe8fa');
    }
    c.strokeStyle = '#2b2440'; c.lineWidth = 2; c.beginPath(); c.moveTo(405, 398); c.quadraticCurveTo(470, 440, 540, 370); c.moveTo(905, 420); c.quadraticCurveTo(1060, 470, 1195, 420); c.stroke();
    ['#ffcf6a', '#ff8f6a', '#9fd6ff'].forEach((f, k) => { for (let i = k; i < 9; i += 3) { const x = 920 + i * 33, t = i / 8; oval(c, x, 427 + 92 * t * (1 - t), 5, 6, f); } });
    for (let x = -90; x > x0 - 100; x -= 140) { tanne(c, x, 640, 230, '#1f3a4a', '#cddcf5'); tanne(c, x - 60, 880, 300, '#1a3140', '#dbe6fa'); }
    for (let x = 1690; x < x1 + 100; x += 140) { tanne(c, x, 640, 230, '#1f3a4a', '#cddcf5'); tanne(c, x + 60, 880, 300, '#1a3140', '#dbe6fa'); }
    tanne(c, 1520, 660, 220, '#1f3a4a', '#cddcf5'); tanne(c, 120, 865, 170, '#1a3140', '#dbe6fa');
    // Oeffnungen der Fenster-Verstecke (hinter den Figuren)
    V.forEach((v, i) => {
      if (ART[i] !== 'fenster' && ART[i] !== 'gaube') return;
      const o = oeffnung(i);
      if (ART[i] === 'gaube') { form(c, [v.x - v.r * 1.75, o.y + 4, v.x, o.y - v.r * 0.9, v.x + v.r * 1.75, o.y + 4], '#e3ebfb'); kasten(c, o.x - 12, o.y - 6, o.b + 24, o.h + 14, 4, '#8a6a7c'); }
      schein(c, v.x, v.y, v.r * 2.6, 0.35);
      kasten(c, o.x - 6, o.y - 6, o.b + 12, o.h + 12, 5, '#3a2420');
      c.fillStyle = verlauf(c, o.y, o.y + o.h, '#b4702f', '#5c2f22'); c.fillRect(o.x, o.y, o.b, o.h);
    });
    // Lebkuchenkruemel
    for (let i = 0; i < 40; i++) oval(c, 250 + zufall() * 1100, 856 + zufall() * 38, 3 + zufall() * 3, 3, '#a8682e');
    if (fertig(bildHinten)) c.drawImage(bildHinten, 0, 0, 1600, 900);
  }

  // Bereich, in dem eine Figur sichtbar sein kann (darunter verdeckt der Gegenstand)
  function oeffnung(i) {
    const v = V[i], r = v.r;
    if (ART[i] === 'fenster' || ART[i] === 'gaube') return { x: v.x - r * 1.2, y: v.y - r * 1.2, b: r * 2.4, h: r * 2.02 };
    return { x: v.x - r * 1.5, y: v.y - r * 1.6, b: r * 3, h: r * 2.5 };
  }

  // Gegenstand vor der Figur
  function deckung(c, i) {
    const v = V[i], r = v.r, x = v.x, o = v.y + r * 0.72;   // o = Oberkante
    if (fertig(bildDeckung[i])) { c.drawImage(bildDeckung[i], x - 2 * r, v.y - 2 * r, 4 * r, 4 * r); return; }
    const art = ART[i];
    if (art === 'schornstein') {
      c.fillStyle = verlauf(c, o, o + r * 1.5, '#a85a4c', '#6c342f'); c.fillRect(x - r, o, r * 2, r * 1.55);
      c.fillStyle = 'rgba(40,15,20,0.45)';
      for (let k = 0; k < 5; k++) { c.fillRect(x - r, o + 14 + k * r * 0.3, r * 2, 3); for (let j = k % 2; j < 4; j += 2) c.fillRect(x - r + j * r * 0.5 + r * 0.25, o + 14 + k * r * 0.3, 3, r * 0.3); }
      kasten(c, x - r * 1.15, o - r * 0.04, r * 2.3, r * 0.34, r * 0.16, '#e9f0fd');
      oval(c, x, o + r * 1.55, r * 1.4, r * 0.22, '#dfe8fa');
    } else if (art === 'gaube' || art === 'fenster') {
      const u = oeffnung(i), ub = u.y + u.h;
      kasten(c, x - r * 1.45, ub - 2, r * 2.9, r * 0.28, 5, '#5a3628');
      kasten(c, x - r * 1.5, ub - r * 0.1, r * 3, r * 0.24, r * 0.12, '#eef4ff');
      for (const s of [-1, 1]) {   // Fensterlaeden
        const lx = x + s * r * 1.55 - r * 0.27;
        kasten(c, lx, u.y - 4, r * 0.54, u.h + 4, 5, '#2f6a5c');
        c.fillStyle = 'rgba(0,0,0,0.3)'; for (let k = 1; k < 6; k++) c.fillRect(lx + 5, u.y + k * u.h / 6, r * 0.54 - 10, 3);
      }
      if (art === 'fenster') { for (let k = -2; k <= 2; k++) oval(c, x + k * r * 0.45, ub + r * 0.38, r * 0.2, r * 0.17, k % 2 ? '#27553f' : '#2f6649'); for (let k = -1; k <= 1; k++) oval(c, x + k * r * 0.7, ub + r * 0.34, r * 0.08, r * 0.08, '#e0503f'); }
    } else if (art === 'fass') {
      oval(c, x, o + r * 1.65, r * 1.25, r * 0.22, 'rgba(30,40,90,0.3)');
      c.beginPath(); c.moveTo(x - r, o + 6); c.quadraticCurveTo(x - r * 1.35, o + r * 0.85, x - r, o + r * 1.65); c.lineTo(x + r, o + r * 1.65); c.quadraticCurveTo(x + r * 1.35, o + r * 0.85, x + r, o + 6);
      const g = c.createLinearGradient(x - r * 1.2, 0, x + r * 1.2, 0); g.addColorStop(0, '#5a3320'); g.addColorStop(0.4, '#a5683a'); g.addColorStop(1, '#4c2a1c'); c.fillStyle = g; c.fill();
      c.strokeStyle = 'rgba(50,25,12,0.6)'; c.lineWidth = 3;
      for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(x + k * r * 0.36, o + 8); c.quadraticCurveTo(x + k * r * 0.48, o + r * 0.85, x + k * r * 0.36, o + r * 1.63); c.stroke(); }
      kasten(c, x - r * 1.14, o + r * 0.34, r * 2.28, r * 0.16, 4, '#333650'); kasten(c, x - r * 1.14, o + r * 1.2, r * 2.28, r * 0.16, 4, '#333650');
      oval(c, x, o + 8, r * 1.05, r * 0.17, '#eef4ff');
    } else if (art === 'haufen') {
      oval(c, x, o + r * 1.35, r * 1.8, r * 0.3, 'rgba(40,55,110,0.25)');
      c.beginPath(); c.moveTo(x - r * 1.75, o + r * 1.35);
      c.bezierCurveTo(x - r * 1.7, o + r * 0.5, x - r * 1.15, o + r * 0.05, x - r * 0.6, o + r * 0.12);
      c.bezierCurveTo(x - r * 0.3, o - r * 0.12, x + r * 0.35, o - r * 0.12, x + r * 0.65, o + r * 0.12);
      c.bezierCurveTo(x + r * 1.25, o + r * 0.05, x + r * 1.7, o + r * 0.55, x + r * 1.75, o + r * 1.35);
      c.quadraticCurveTo(x, o + r * 1.65, x - r * 1.75, o + r * 1.35);
      c.fillStyle = verlauf(c, o, o + r * 1.5, '#fbfdff', '#a9bbe3'); c.fill();
      c.strokeStyle = 'rgba(100,125,190,0.45)'; c.lineWidth = r * 0.05; c.beginPath(); c.moveTo(x - r, o + r * 0.6); c.quadraticCurveTo(x - r * 0.4, o + r * 0.95, x + r * 0.3, o + r * 0.75); c.stroke();
    } else if (art === 'kiste') {
      oval(c, x, o + r * 1.6, r * 1.45, r * 0.22, 'rgba(30,40,90,0.3)');
      kasten(c, x - r * 1.2, o, r * 2.4, r * 1.6, 8, '#9a6434');
      c.fillStyle = '#7c4c28'; c.fillRect(x - r * 1.02, o + r * 0.22, r * 2.04, r * 1.16);
      c.strokeStyle = '#b07a44'; c.lineWidth = r * 0.17; c.beginPath(); c.moveTo(x - r, o + r * 1.34); c.lineTo(x + r, o + r * 0.28); c.stroke();
      // Lebkuchenherz als Aufdruck
      const hy = o + r * 0.62; c.fillStyle = '#e6bf86'; c.beginPath(); c.moveTo(x, hy + r * 0.45); c.bezierCurveTo(x - r * 0.6, hy, x - r * 0.3, hy - r * 0.35, x, hy - r * 0.05); c.bezierCurveTo(x + r * 0.3, hy - r * 0.35, x + r * 0.6, hy, x, hy + r * 0.45); c.fill();
      kasten(c, x - r * 1.28, o - r * 0.05, r * 2.56, r * 0.22, r * 0.11, '#eef4ff');
    } else {   // Holzstapel
      oval(c, x, o + r * 1.6, r * 1.6, r * 0.22, 'rgba(30,40,90,0.3)');
      kasten(c, x - r * 1.3, o + r * 0.1, r * 2.6, r * 1.45, 10, '#3b2219');
      for (let k = 0; k < 3; k++) for (let j = 0; j < (k % 2 ? 4 : 5); j++) {
        const sx = x + (j - (k % 2 ? 1.5 : 2)) * r * 0.54, sy = o + r * (0.34 + k * 0.48);
        oval(c, sx, sy, r * 0.27, r * 0.27, '#6e4327'); oval(c, sx, sy, r * 0.2, r * 0.2, '#d9a86a'); oval(c, sx, sy, r * 0.09, r * 0.09, '#b98548');
      }
      kasten(c, x - r * 1.4, o - r * 0.04, r * 2.8, r * 0.24, r * 0.12, '#eef4ff');
    }
  }

  wurzel.Dorf = { hintergrund: hintergrund, deckung: deckung, oeffnung: oeffnung, ART: ART };
})(window);
