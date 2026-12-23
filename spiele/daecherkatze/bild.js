// Zeichnet Nachthimmel, ferne Stadt, Dächer, Körbe, Ziegel, Laternen, Glühwürmchen, Uhrturm und die Katze (alles per Code).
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
  function ferne(c, b, h, kx, ky, tiefe, breite, grund, farbe, licht, fest) {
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
      if (fest > 0) {
        c.fillStyle = '#ffd27a';
        for (let k = 0; k < 9; k++) {
          if (wahl(i * 13 + k) > fest) continue;
          c.fillRect(x + 12 + (k % 3) * (breite - 32) / 2, oben + 14 + Math.floor(k / 3) * 30, 7, 11);
        }
      }
    }
  }

  function haus(c, d, nr, unten, links, rechts, hell) {
    const x = d.x, y = d.y, b = d.b;
    const fassade = ['#2a2745', '#2d2a41', '#262c48', '#31283f'][nr % 4];
    c.fillStyle = fassade; c.fillRect(x, y + 10, b, unten - y);
    c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(x, y + 34, b, 8);
    for (let fx = x + 34, i = 0; fx + 26 < x + b - 20; fx += 86, i++) {
      if (fx + 30 < links || fx > rechts) continue;
      for (let fy = y + 70, j = 0; fy < Math.min(unten, y + 520); fy += 92, j++) {
        const r = wahl(nr * 31 + i * 7 + j);
        c.fillStyle = r > 0.83 - hell(fx) * 0.85 ? (hell(fx) > 0.3 ? '#f2c163' : '#d9a954') : '#171a33';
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

  // Lastkorb an Seilen: oben ist die Trittfläche
  function korb(c, p, hochHinaus) {
    c.strokeStyle = '#8a7a58'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(p.x + 8, p.y); c.lineTo(p.x + p.b / 2, p.y - 190); c.lineTo(p.x + p.b - 8, p.y);
    c.moveTo(p.x + p.b / 2, p.y - 190); c.lineTo(p.x + p.b / 2, hochHinaus); c.stroke();
    c.fillStyle = '#8a5f36';
    c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + p.b, p.y); c.lineTo(p.x + p.b - 14, p.y + 46); c.lineTo(p.x + 14, p.y + 46); c.closePath(); c.fill();
    c.strokeStyle = '#6a4526'; c.lineWidth = 3; c.beginPath();
    for (let i = 1; i * 18 < p.b - 14; i++) { c.moveTo(p.x + i * 18, p.y + 6); c.lineTo(p.x + i * 18 + 3, p.y + 44); }
    c.moveTo(p.x + 7, p.y + 24); c.lineTo(p.x + p.b - 7, p.y + 24); c.stroke();
    c.fillStyle = '#c9a066'; c.fillRect(p.x - 3, p.y, p.b + 6, 7);
  }

  // Lose Ziegel auf einem Balken: erst wackeln, dann fallen
  function ziegel(c, m, seit, wackeln) {
    const faellt = seit >= wackeln, weg = faellt ? (seit - wackeln) : 0;
    if (weg > 1.2) return;
    const n = Math.max(3, Math.round(m.b / 34)), w = m.b / n;
    for (let i = 0; i < n; i++) {
      const zittern = seit >= 0 && !faellt ? Math.sin(seit * 55 + i * 2) * (1 + 4 * seit / wackeln) : 0;
      const tief = faellt ? 900 * weg * weg * (0.6 + wahl(i) * 0.5) : 0;
      c.save(); c.translate(m.x + i * w + w / 2 + zittern, m.y + tief); c.rotate(faellt ? weg * (wahl(i + 4) - 0.5) * 5 : zittern * 0.01);
      c.fillStyle = i % 2 ? '#a35546' : '#8f473c'; c.fillRect(-w / 2 + 1, 0, w - 2, 18);
      c.fillStyle = '#d08a70'; c.fillRect(-w / 2 + 1, 0, w - 2, 4);
      c.restore();
    }
    if (!faellt) {
      c.fillStyle = '#4a3a3a'; c.fillRect(m.x + 6, m.y + 20, m.b - 12, 7);
      c.fillRect(m.x + 14, m.y + 27, 6, 22); c.fillRect(m.x + m.b - 20, m.y + 27, 6, 22);
    }
  }

  function schein(c, x, y, r, staerke) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,190,90,' + staerke + ')'); g.addColorStop(1, 'rgba(255,160,60,0)');
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function laterne(c, l, an) {
    c.fillStyle = '#171a2e'; c.fillRect(l.x - 3, l.y - 92, 6, 92); c.fillRect(l.x - 12, l.y - 6, 24, 6);
    c.fillStyle = an ? '#ffe7a3' : '#3b4266'; c.fillRect(l.x - 11, l.y - 118, 22, 28);
    form(c, [l.x - 17, l.y - 116, l.x, l.y - 132, l.x + 17, l.y - 116], '#171a2e');
    c.fillStyle = '#171a2e'; c.fillRect(l.x - 13, l.y - 92, 26, 5); c.fillRect(l.x - 1, l.y - 118, 2, 28);
    if (an) { c.save(); c.globalCompositeOperation = 'lighter'; schein(c, l.x, l.y - 104, 330, 0.3); schein(c, l.x, l.y - 104, 60, 0.6); c.restore(); }
  }

  function gluehwurm(c, x, y, zeit, nr) {
    const dx = Math.sin(zeit * 1.7 + nr) * 3, dy = Math.cos(zeit * 2.3 + nr * 2) * 4, puls = 0.75 + 0.25 * Math.sin(zeit * 5 + nr * 3);
    const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, 20);
    g.addColorStop(0, 'rgba(220,255,130,' + 0.75 * puls + ')'); g.addColorStop(1, 'rgba(180,255,90,0)');
    c.fillStyle = g; c.fillRect(x + dx - 20, y + dy - 20, 40, 40);
    c.fillStyle = '#f6ffc8'; oval(c, x + dx, y + dy, 4, 4);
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
    const s = o.strecke, z = o.zustand, kx = o.kx, ky = o.ky, b = o.b, h = o.h, fest = o.fest || 0, K = window.Katze;
    himmel(c, b, h, kx);
    if (fest > 0) { c.fillStyle = 'rgba(255,170,90,' + 0.16 * fest + ')'; c.fillRect(0, 0, b, h); }
    const grund = h * 0.66 + (s.startY - ky - h * 0.66) * 0.12;
    const am = Math.max(-80, Math.min(140, grund - h * 0.66));
    ferne(c, b, h, kx, 0, 0.12, 110, h * 0.66 - 40 + am * 0.3, '#1d2751', 'rgba(230,190,110,0.45)', fest);
    ferne(c, b, h, kx, 0, 0.3, 150, h * 0.66 + 40 + am * 0.5, '#182041', 'rgba(240,195,100,0.6)', fest);
    c.save(); c.translate(-kx, -ky);
    const links = kx - 340, rechts = kx + b + 340, unten = ky + h + 20;
    const nahe = [];
    s.laternen.forEach((l, i) => { if (i <= z.laterne && l.x > links - 400 && l.x < rechts + 400) nahe.push(l.x); });
    const hell = x => fest > 0 ? fest : nahe.some(lx => Math.abs(lx - x) < 320) ? 0.6 : 0;
    if (s.zielX + 120 > links && s.zielX - 120 < rechts) {
      uhrturm(c, s.zielX + 45, s.turmY);
      if (fest > 0) { c.save(); c.globalCompositeOperation = 'lighter'; schein(c, s.zielX + 45, s.turmY - 260, 420, 0.45 * fest); c.restore(); }
    }
    s.daecher.forEach((d, i) => { if (d.x + d.b > links && d.x < rechts) haus(c, d, i, unten, links, rechts, hell); });
    s.stege.forEach((m, i) => {
      if (m.x + m.b + 150 < links || m.x - 150 > rechts) return;
      if (m.art === 'markise') markise(c, m, o.stoss);
      else if (m.art === 'korb') korb(c, K.lage(m, z.zeit), ky - 20);
      else ziegel(c, m, z.bruch[i] === undefined ? -1 : z.zeit - z.bruch[i], K.WERTE.WACKELN);
    });
    s.laternen.forEach((l, i) => { if (l.x > links && l.x < rechts) laterne(c, l, i <= z.laterne || fest > 0); });
    s.gluehwuerm.forEach((g, i) => { if (!z.gesammelt[i] && g.x > links && g.x < rechts) gluehwurm(c, g.x, g.y, o.zeit, i); });
    const haltung = !z.boden ? (z.vy < 0 ? 'springen' : 'fallen') : Math.abs(z.vx) > 30 ? 'laufen' : 'stehen';
    c.globalAlpha = o.blass;
    katze(c, o.x, o.y, z.richtung, haltung, z.lauf, o.zeit);
    c.globalAlpha = 1;
    c.restore();
  }

  ziel.KatzeBild = { welt: welt, katze: katze };
})(window);
