// Zeichnet Nachthimmel, ferne Stadt, Dächer, Markise, Uhrturm und die Katze (alles Platzhalter per Code).
(function (ziel) {
  'use strict';
  const TAU = Math.PI * 2;
  // fester "Zufall", damit Fenster und Sterne nicht flackern
  const wahl = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

  function oval(c, x, y, rx, ry, w) { c.beginPath(); c.ellipse(x, y, rx, ry, w || 0, 0, TAU); c.fill(); }
  function form(c, punkte, farbe) {
    c.fillStyle = farbe; c.beginPath(); c.moveTo(punkte[0], punkte[1]);
    for (let i = 2; i < punkte.length; i += 2) c.lineTo(punkte[i], punkte[i + 1]);
    c.closePath(); c.fill();
  }

  function himmel(c, b, h, kx) {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0b1230'); g.addColorStop(0.6, '#1b2a57'); g.addColorStop(1, '#33436f');
    c.fillStyle = g; c.fillRect(0, 0, b, h);
    c.fillStyle = '#dfe7ff';
    for (let i = 0; i < 90; i++) {
      const x = ((wahl(i) * 2000 - kx * 0.03) % 2000 + 2000) % 2000;
      if (x > b) continue;
      c.globalAlpha = 0.25 + wahl(i + 7) * 0.6;
      c.fillRect(x, wahl(i + 3) * h * 0.6, 2, 2);
    }
    c.globalAlpha = 0.12; c.fillStyle = '#f6efd2'; oval(c, b * 0.8, h * 0.17, 62, 62);
    c.globalAlpha = 1; oval(c, b * 0.8, h * 0.17, 34, 34);
    c.fillStyle = '#e3dab8'; oval(c, b * 0.8 - 10, h * 0.17 - 6, 7, 6); oval(c, b * 0.8 + 11, h * 0.17 + 10, 5, 4);
  }

  // Zwei Reihen ferner Giebel und Türmchen, die langsamer mitziehen
  function ferne(c, b, h, kx, ky, tiefe, breite, grund, farbe, licht) {
    const versatz = kx * tiefe, erstes = Math.floor(versatz / breite) - 1;
    for (let i = erstes; i * breite - versatz < b + breite; i++) {
      const r = wahl(i + tiefe * 1000), x = i * breite - versatz;
      const oben = grund - 40 - r * 120 - ky * tiefe;
      c.fillStyle = farbe; c.fillRect(x, oben, breite + 1, h - oben);
      if (r > 0.82) {                                   // Türmchen
        c.fillRect(x + breite * 0.35, oben - 60, breite * 0.3, 62);
        form(c, [x + breite * 0.3, oben - 58, x + breite * 0.5, oben - 112, x + breite * 0.7, oben - 58], farbe);
      } else {
        form(c, [x, oben + 1, x + breite / 2, oben - 24 - wahl(i + 5) * 34, x + breite, oben + 1], farbe);
      }
      c.fillStyle = licht;
      if (wahl(i + 9) > 0.55) c.fillRect(x + breite * (0.2 + wahl(i + 2) * 0.5), oben + 24 + wahl(i + 4) * 40, 5, 8);
    }
  }

  function haus(c, d, nr, unten, links, rechts) {
    const x = d.x, y = d.y, b = d.b;
    const fassade = ['#2a2745', '#2d2a41', '#262c48', '#31283f'][nr % 4];
    c.fillStyle = fassade; c.fillRect(x, y + 10, b, unten - y);
    c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(x, y + 34, b, 8);
    for (let fx = x + 34, i = 0; fx + 26 < x + b - 20; fx += 86, i++) {
      if (fx + 30 < links || fx > rechts) continue;
      for (let fy = y + 70, j = 0; fy < Math.min(unten, y + 520); fy += 92, j++) {
        const r = wahl(nr * 31 + i * 7 + j);
        c.fillStyle = r > 0.83 ? '#d9a954' : '#171a33';
        c.beginPath(); c.moveTo(fx, fy + 40); c.lineTo(fx, fy + 9); c.quadraticCurveTo(fx + 12, fy - 7, fx + 24, fy + 9); c.lineTo(fx + 24, fy + 40); c.closePath(); c.fill();
        c.fillStyle = fassade; c.fillRect(fx + 11, fy, 2, 40);
      }
    }
    // Dachkante mit Ziegeln: hier läuft die Katze
    c.fillStyle = '#6d3f4a'; c.fillRect(x - 4, y, b + 8, 20);
    c.fillStyle = '#56303d';
    for (let tx = x; tx < x + b - 8; tx += 24) {
      if (tx + 24 < links || tx > rechts) continue;
      c.beginPath(); c.arc(tx + 12, y + 20, 11, 0, Math.PI); c.fill();
    }
    c.fillStyle = '#b3808a'; c.fillRect(x - 4, y, b + 8, 4);
  }

  function markise(c, m, stoss) {
    const x = m.x, y = m.y, b = m.b, dell = stoss * 14;
    c.strokeStyle = '#4a4766'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(x + 12, y + 8); c.lineTo(x + 12, y + 420); c.moveTo(x + b - 12, y + 8); c.lineTo(x + b - 12, y + 420); c.stroke();
    const n = 7, w = b / n, kurve = t => y + 4 * dell * t * (1 - t);
    for (let i = 0; i < n; i++) {
      const x0 = x + i * w, x1 = x0 + w, y0 = kurve(i / n), y1 = kurve((i + 1) / n);
      const farbe = i % 2 ? '#e8dcc0' : '#b5403f';
      form(c, [x0, y0, x1, y1, x1, y1 + 16, x0, y0 + 16], farbe);
      c.fillStyle = farbe; c.beginPath(); c.arc(x0 + w / 2, (y0 + y1) / 2 + 16, w / 2, 0, Math.PI); c.fill();
    }
  }

  function uhrturm(c, x, y) {
    c.fillStyle = '#3b3760'; c.fillRect(x - 75, y - 330, 150, 330);
    c.fillStyle = '#4a4675'; c.fillRect(x - 85, y - 345, 170, 18);
    form(c, [x - 90, y - 343, x, y - 480, x + 90, y - 343], '#6d3f4a');
    c.fillStyle = '#c9a85c'; c.fillRect(x - 2, y - 505, 4, 30); oval(c, x, y - 508, 7, 7);
    c.fillStyle = '#f3e3ae'; oval(c, x, y - 260, 50, 50);
    c.strokeStyle = '#2a2745'; c.lineWidth = 4;
    c.beginPath(); c.arc(x, y - 260, 50, 0, TAU); c.stroke();
    for (let i = 0; i < 12; i++) {
      const w = i * TAU / 12;
      c.beginPath(); c.moveTo(x + Math.cos(w) * 39, y - 260 + Math.sin(w) * 39); c.lineTo(x + Math.cos(w) * 45, y - 260 + Math.sin(w) * 45); c.stroke();
    }
    c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y - 260); c.lineTo(x, y - 296); c.moveTo(x, y - 260); c.lineTo(x + 24, y - 246); c.stroke();
    c.lineCap = 'butt';
    c.fillStyle = '#e0b25a';                              // offene Tür
    c.beginPath(); c.moveTo(x - 30, y); c.lineTo(x - 30, y - 55); c.quadraticCurveTo(x, y - 100, x + 30, y - 55); c.lineTo(x + 30, y); c.closePath(); c.fill();
  }

  // Die Katze, nach rechts gezeichnet, Ursprung zwischen den Pfoten
  function bein(c, x, y, fx, fy, farbe) {
    c.strokeStyle = farbe; c.lineWidth = 6.5; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + fx) / 2 - 3, (y + fy) / 2 + 2, fx, fy - 3); c.lineTo(fx + 3, fy - 3); c.stroke();
  }

  function katze(c, x, y, richtung, haltung, lauf, zeit) {
    const FELL = '#9aa1ad', DUNKEL = '#747b89', HELL = '#c3c8d1', TUCH = '#d4343c';
    c.save(); c.translate(x, y); c.scale(richtung, 1);
    const p = lauf / 17;
    let hub = 0, neig = 0, beine, schwanz, tuch;
    if (haltung === 'laufen') {
      hub = Math.abs(Math.sin(p)) * -3;
      const f = (o) => [Math.sin(p + o) * 13, -Math.max(0, Math.cos(p + o)) * 9];
      beine = [f(Math.PI), f(Math.PI + 0.9), f(0), f(0.9)];
      schwanz = [-44, -34 + Math.sin(p) * 4, -58, -30 + Math.sin(p - 1) * 5]; tuch = 1;
    } else if (haltung === 'springen') {
      neig = -0.22; beine = [[-16, -5], [-12, -2], [14, -14], [18, -10]];
      schwanz = [-42, -12, -58, -8]; tuch = 1;
    } else if (haltung === 'fallen') {
      neig = 0.16; beine = [[-4, -1], [2, 0], [10, 1], [16, 0]];
      schwanz = [-42, -44, -40, -64]; tuch = 0.6;
    } else {
      hub = Math.sin(zeit * 2.2) * 0.8; beine = [[1, 0], [4, 0], [0, 0], [3, 0]];
      schwanz = [-42, -8, -36, -38 + Math.sin(zeit * 2) * 4]; tuch = 0;
    }
    c.translate(0, -20); c.rotate(neig); c.translate(0, 20 + hub);
    // Schwanz
    c.strokeStyle = FELL; c.lineWidth = 6.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-18, -25); c.quadraticCurveTo(schwanz[0], schwanz[1], schwanz[2], schwanz[3]); c.stroke();
    bein(c, -12, -20 - hub / 2, -15 + beine[0][0], beine[0][1] - hub, DUNKEL);
    bein(c, 11, -20 - hub / 2, 10 + beine[2][0], beine[2][1] - hub, DUNKEL);
    // Rumpf
    c.fillStyle = FELL; oval(c, -1, -23, 22, 11.5, -0.04); oval(c, -13, -23, 12, 12); oval(c, 12, -25, 11, 12);
    bein(c, -15, -19, -11 + beine[1][0], beine[1][1] - hub, FELL);
    bein(c, 14, -19, 15 + beine[3][0], beine[3][1] - hub, FELL);
    // Kopf
    c.fillStyle = FELL;
    form(c, [15, -43, 15, -59, 25, -47], FELL); form(c, [24, -47, 33, -59, 34, -42], FELL);
    oval(c, 24, -38, 12, 11);
    form(c, [18, -47, 17, -54, 22, -48], '#d79aa0');
    c.fillStyle = HELL; oval(c, 31, -34, 6.5, 4.8);
    c.fillStyle = '#e8d35a'; oval(c, 28, -41, 2.9, haltung === 'stehen' && zeit % 3.4 < 0.12 ? 0.5 : 3.1);
    c.fillStyle = '#14162a'; oval(c, 28.8, -41, 1, 2.3);
    c.fillStyle = '#6b4750'; oval(c, 36.5, -36, 1.9, 1.5);
    c.strokeStyle = 'rgba(230,235,245,0.65)'; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(33, -34); c.lineTo(45, -37); c.moveTo(33, -32); c.lineTo(44, -30); c.stroke();
    // rotes Halstuch: Band, Zipfel vorn und wehende Enden hinten
    c.strokeStyle = TUCH; c.lineWidth = 5.5; c.beginPath(); c.moveTo(14, -35); c.quadraticCurveTo(21, -25, 30, -28); c.stroke();
    form(c, [18, -29, 29, -28, 24, -18], TUCH);
    const w = Math.sin(zeit * 14 + p) * 4 * tuch;
    form(c, [15, -35, 15 - 10 - 16 * tuch, -34 - 8 * tuch + 12 * (1 - tuch) + w, 15 - 7 - 13 * tuch, -27 - 3 * tuch + 10 * (1 - tuch) + w, 16, -30], '#b82a35');
    c.restore();
  }

  function welt(c, o) {
    const s = o.strecke, z = o.zustand, kx = o.kx, ky = o.ky, b = o.b, h = o.h;
    himmel(c, b, h, kx);
    const grund = h * 0.66 + (s.startY - ky - h * 0.66) * 0.3;
    ferne(c, b, h, kx, 0, 0.12, 110, grund - 40, '#1d2751', 'rgba(230,190,110,0.45)');
    ferne(c, b, h, kx, 0, 0.3, 150, grund + 40, '#182041', 'rgba(240,195,100,0.6)');
    c.save(); c.translate(-kx, -ky);
    const links = kx - 20, rechts = kx + b + 20, unten = ky + h + 20;
    const turmDach = s.daecher[s.daecher.length - 1];
    if (s.zielX + 120 > links && s.zielX - 120 < rechts) uhrturm(c, s.zielX + 45, turmDach.y);
    s.daecher.forEach((d, i) => { if (d.x + d.b > links && d.x < rechts) haus(c, d, i, unten, links, rechts); });
    s.markisen.forEach(m => { if (m.x + m.b > links && m.x < rechts) markise(c, m, o.stoss); });
    const haltung = !z.boden ? (z.vy < 0 ? 'springen' : 'fallen') : Math.abs(z.vx) > 30 ? 'laufen' : 'stehen';
    c.globalAlpha = o.blass;
    katze(c, o.x, o.y, z.richtung, haltung, z.lauf, o.zeit);
    c.globalAlpha = 1;
    c.restore();
  }

  ziel.KatzeBild = { welt: welt, katze: katze };
})(window);
