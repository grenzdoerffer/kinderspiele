// Zeichnung: Hintergrund, Roboter aus starren Einzelteilen, Funken, Schrauben, Rauch.
// Liest nur den Zustand der Regeln, ändert dort nichts. In Schritt 3 ersetzen Bilder die Formen:
// jedes Teil wird an seinen zwei Gelenkpunkten gezeichnet (siehe "glied").
(function (wurzel) {
  'use strict';
  const BK = wurzel.BK = wurzel.BK || {};
  const TAU = Math.PI * 2;

  let cv = null, g = null, hinter = null, dpr = 1, breite = 0, hoehe = 0, m = 1, mx = 0, boden = 0;
  let funken = [], schrauben = [], rauch = [], ringe = [], ruck = 0, uhr = 0;
  const SICHT_H = 325, BODEN_RAND = 28;

  function groesse(canvas) {
    cv = canvas; g = cv.getContext('2d');
    dpr = Math.min(2, wurzel.devicePixelRatio || 1);
    const r = cv.getBoundingClientRect();
    breite = Math.max(1, r.width); hoehe = Math.max(1, r.height);
    cv.width = Math.round(breite * dpr); cv.height = Math.round(hoehe * dpr);
    const W = BK.WERTE.arenaBreite;
    // Kampffeld passt immer ganz hinein; oben bleibt Platz für die Akkuleisten
    // auf dem Handy darf ein hoher Sprung kurz hinter die Akkuleisten reichen, dafür sind die Roboter größer
    const oben = hoehe < 360 ? 16 : 58;
    m = Math.min(breite / W, (hoehe - oben) / SICHT_H);
    mx = breite / 2;
    boden = hoehe - BODEN_RAND * m;
    malHintergrund();
  }

  const X = x => mx + x * m;
  const Y = y => boden - y * m;

  function leeren() { funken = []; schrauben = []; rauch = []; ringe = []; ruck = 0; }

  // ---- Hintergrund: Trockendock am Abend ----
  function malHintergrund() {
    hinter = document.createElement('canvas'); hinter.width = cv.width; hinter.height = cv.height;
    const c = hinter.getContext('2d'); c.scale(dpr, dpr);
    const W = BK.WERTE.arenaBreite;
    let v = c.createLinearGradient(0, 0, 0, boden);
    v.addColorStop(0, '#0d2a33'); v.addColorStop(0.65, '#1b4a52'); v.addColorStop(1, '#2b5a58');
    c.fillStyle = v; c.fillRect(0, 0, breite, hoehe);
    // ferne Kräne und Speicher
    c.fillStyle = '#123640';
    const fx = k => mx + k * m, fy = k => boden - k * m;
    for (const [x, h] of [[-520, 150], [-360, 100], [-180, 190], [120, 130], [300, 170], [480, 110]]) {
      c.fillRect(fx(x), fy(h), 110 * m, h * m);
      c.beginPath(); c.moveTo(fx(x), fy(h)); c.lineTo(fx(x + 55), fy(h + 30)); c.lineTo(fx(x + 110), fy(h)); c.fill();
    }
    c.strokeStyle = '#143a44'; c.lineWidth = 7 * m;
    for (const [x, h, a] of [[-290, 270, 1], [230, 300, -1]]) {
      c.beginPath(); c.moveTo(fx(x), fy(0)); c.lineTo(fx(x), fy(h)); c.lineTo(fx(x + 150 * a), fy(h - 20));
      c.moveTo(fx(x), fy(h)); c.lineTo(fx(x - 50 * a), fy(h - 12)); c.moveTo(fx(x + 150 * a), fy(h - 20)); c.lineTo(fx(x + 150 * a), fy(h - 90)); c.stroke();
    }
    // Dockwand mit Steinfugen
    v = c.createLinearGradient(0, fy(120), 0, boden);
    v.addColorStop(0, '#264d4c'); v.addColorStop(1, '#1d3d3d');
    c.fillStyle = v; c.fillRect(0, fy(110), breite, boden - fy(110));
    c.fillStyle = '#3a6764'; c.fillRect(0, fy(118), breite, 10 * m);
    c.strokeStyle = 'rgba(8,24,28,0.45)'; c.lineWidth = Math.max(1, 1.6 * m);
    for (let r = 0; r < 4; r++) {
      const yy = fy(108 - r * 27);
      c.beginPath(); c.moveTo(0, yy); c.lineTo(breite, yy); c.stroke();
      for (let x = -700 + (r % 2) * 40; x < 700; x += 80) { c.beginPath(); c.moveTo(fx(x), yy); c.lineTo(fx(x), yy + 27 * m); c.stroke(); }
    }
    // Laternen
    for (const x of [-360, -120, 120, 360]) {
      const lx = fx(x), ly = fy(168);
      const s = c.createRadialGradient(lx, ly, 2, lx, ly, 120 * m);
      s.addColorStop(0, 'rgba(255,190,90,0.55)'); s.addColorStop(1, 'rgba(255,190,90,0)');
      c.fillStyle = s; c.fillRect(lx - 120 * m, ly - 120 * m, 240 * m, 240 * m);
      c.fillStyle = '#0c2229'; c.fillRect(lx - 2.5 * m, ly, 5 * m, 52 * m);
      c.fillStyle = '#ffd58a'; c.beginPath(); c.arc(lx, ly, 8 * m, 0, TAU); c.fill();
      c.fillStyle = '#0c2229'; c.fillRect(lx - 11 * m, ly - 12 * m, 22 * m, 5 * m);
    }
    // Steinboden
    v = c.createLinearGradient(0, boden, 0, hoehe);
    v.addColorStop(0, '#6d7b76'); v.addColorStop(1, '#3f4d4b');
    c.fillStyle = v; c.fillRect(0, boden, breite, hoehe - boden);
    c.fillStyle = '#8c9a92'; c.fillRect(0, boden, breite, Math.max(2, 3 * m));
    c.strokeStyle = 'rgba(20,35,35,0.4)';
    for (let x = -760; x < 760; x += 95) { c.beginPath(); c.moveTo(fx(x), boden + 3 * m); c.lineTo(fx(x - 14), hoehe); c.stroke(); }
    // Poller am Rand des Kampffelds
    for (const x of [-W / 2 - 16, W / 2 + 16]) {
      c.fillStyle = '#2a2f33'; c.fillRect(fx(x - 9), fy(30), 18 * m, 30 * m);
      c.fillStyle = '#e0a84a'; c.fillRect(fx(x - 11), fy(36), 22 * m, 8 * m);
    }
  }

  // ---- Grundformen ----
  // Rundes Band von a nach b (Ober- oder Unterteil eines Glieds)
  function glied(a, b, dicke, farbe, rand) {
    g.lineCap = 'round';
    g.strokeStyle = rand; g.lineWidth = dicke + 4;
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    g.strokeStyle = farbe; g.lineWidth = dicke;
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
  }
  function kreis(x, y, r, farbe, rand, dicke) {
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = farbe; g.fill();
    if (rand) { g.strokeStyle = rand; g.lineWidth = dicke || 2; g.stroke(); }
  }
  function feder(a, b, dicke, windungen, farbe) {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
    g.strokeStyle = farbe; g.lineWidth = 3; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(a.x, a.y);
    for (let i = 1; i < windungen * 2; i++) {
      const k = i / (windungen * 2), s = (i % 2 ? 1 : -1) * dicke / 2;
      g.lineTo(a.x + dx * k + nx * s, a.y + dy * k + ny * s);
    }
    g.lineTo(b.x, b.y); g.stroke();
  }
  // Gitterträger (Kran)
  function traeger(a, b, dicke, farbe, rand) {
    glied(a, b, dicke, farbe, rand);
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
    g.strokeStyle = 'rgba(90,62,0,0.55)'; g.lineWidth = 2; g.beginPath();
    const n = Math.max(2, Math.round(d / (dicke * 0.9)));
    for (let i = 0; i <= n; i++) {
      const k = i / n, s = (i % 2 ? 1 : -1) * dicke * 0.38;
      const x = a.x + dx * k + nx * s, y = a.y + dy * k + ny * s;
      if (i) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.stroke();
  }

  // ---- Roboter ----
  function zeichneRoboter(f, i) {
    const R = BK.ROBOTER[f.art], sk = BK.Posen.skelett(R, f.pose);
    const zittern = (f.aktion === 'getroffen' && f.t < 0.1) ? Math.sin(uhr * 140) * 3.5 : 0;
    const P = p => ({ x: X(f.x + p.x * f.richtung) + zittern * m, y: Y(f.y + p.y) });
    // Schatten
    const s = Math.max(0.45, 1 - f.y / 320);
    g.fillStyle = 'rgba(5,15,18,0.38)';
    g.beginPath(); g.ellipse(X(f.x), Y(0) + 2 * m, R.breite * 1.25 * m * s, 6 * m * s, 0, 0, TAU); g.fill();
    g.globalAlpha = f.schutz > 0 && Math.floor(uhr * 16) % 2 ? 0.65 : 1;
    if (R.bild === 'boje') boje(f, R, sk, P); else kran(f, R, sk, P);
    g.globalAlpha = 1;
  }

  function boje(f, R, sk, P) {
    const k = R.rumpfR, rand = '#3a1418';
    const bein = (b, hinten) => {
      const a = P(b.start), n = P(b.knick), e = P(b.ende);
      feder(a, n, 13 * m, 3, hinten ? '#7d8b92' : '#c6d3da');
      feder(n, e, 13 * m, 3, hinten ? '#7d8b92' : '#c6d3da');
      kreis(n.x, n.y, 4 * m, hinten ? '#68757c' : '#98a7af', rand, 1.5);
      // Fuß: flache Scheibe
      g.fillStyle = hinten ? '#7a1d22' : '#b8262e'; g.strokeStyle = rand; g.lineWidth = 2;
      g.beginPath(); g.ellipse(e.x + f.richtung * 3 * m, e.y + 1 * m, R.fuss * 1.15 * m, R.fuss * 0.55 * m, 0, 0, TAU); g.fill(); g.stroke();
    };
    const arm = (b, hinten) => {
      const a = P(b.start), n = P(b.knick), e = P(b.ende);
      glied(a, n, 8 * m, hinten ? '#93a1a8' : '#d5e0e6', rand);
      glied(n, e, 8 * m, hinten ? '#93a1a8' : '#d5e0e6', rand);
      kreis(n.x, n.y, 4.5 * m, '#8a999f', rand, 1.5);
      // Boxhandschuh
      kreis(e.x, e.y, R.hand * m, hinten ? '#9c1d26' : '#e4333d', rand, 2.5);
      kreis(e.x - f.richtung * R.hand * 0.75 * m, e.y + 3 * m, R.hand * 0.5 * m, hinten ? '#9c1d26' : '#e4333d', rand, 2);
      kreis(e.x + f.richtung * R.hand * 0.25 * m, e.y - R.hand * 0.35 * m, R.hand * 0.22 * m, 'rgba(255,255,255,0.55)');
    };
    arm(sk.hArm, true); bein(sk.hBein, true); bein(sk.vBein, false);
    // Rumpf: die Boje
    const mitte = P({ x: (sk.huefte.x + sk.schulter.x) / 2, y: (sk.huefte.y + sk.schulter.y) / 2 + 3 });
    const hoch = Math.min(1, sk.stauchen + 0.06), rx = k * m * (1 + (1 - hoch) * 0.45), ry = k * m * hoch;
    g.save(); g.translate(mitte.x, mitte.y); g.rotate(sk.neigung * f.richtung);
    g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.fillStyle = '#e4333d'; g.fill();
    g.save(); g.clip();
    g.fillStyle = '#fbf6ee'; g.fillRect(-rx, -ry * 0.3, rx * 2, ry * 0.62);
    g.fillStyle = 'rgba(60,0,10,0.18)'; g.fillRect(-rx, ry * 0.45, rx * 2, ry);
    g.restore();
    g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.strokeStyle = rand; g.lineWidth = 3; g.stroke();
    for (const nx of [-0.6, -0.2, 0.2, 0.6]) kreis(nx * rx, ry * 0.55, 1.6 * m, '#8a1520');
    g.restore();
    // Kopf mit Augen und grüner Lampe
    const kp = P(sk.kopf), r = R.kopfR * m;
    g.save(); g.translate(kp.x, kp.y); g.rotate(sk.kopfKipp * f.richtung); g.scale(f.richtung, 1);
    const lg = g.createRadialGradient(0, -r * 1.25, 1, 0, -r * 1.25, r * 1.4);
    lg.addColorStop(0, f.akku > 0 ? 'rgba(120,255,150,0.55)' : 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(120,255,150,0)');
    g.fillStyle = lg; g.beginPath(); g.arc(0, -r * 1.25, r * 1.4, 0, TAU); g.fill();
    kreis(0, -r * 1.08, r * 0.38, f.akku > 0 ? '#5df07a' : '#345b3c', rand, 2);
    kreis(0, 0, r, '#fbf6ee', rand, 2.5);
    g.fillStyle = '#e4333d'; g.beginPath(); g.arc(0, 0, r, Math.PI * 1.12, Math.PI * 1.88); g.closePath(); g.fill();
    augen(f, r * 0.3, r * 0.1, r * 0.25, r * 0.62);
    g.restore();
    arm(sk.vArm, false);
  }

  function augen(f, x, y, r, abstand) {
    for (const dx of [x - abstand * 0.15, x + abstand * 0.85]) {
      if (f.aktion === 'sitzen' || (f.aktion === 'getroffen' && f.t < 0.18)) {
        g.strokeStyle = '#1b2430'; g.lineWidth = Math.max(1.5, r * 0.55);
        g.beginPath(); g.moveTo(dx - r, y - r * 0.7); g.lineTo(dx + r * 0.6, y); g.lineTo(dx - r, y + r * 0.7); g.stroke();
      } else {
        kreis(dx, y, r, '#1b2430'); kreis(dx + r * 0.3, y - r * 0.3, r * 0.35, '#fff');
      }
    }
  }

  function kran(f, R, sk, P) {
    const rand = '#4a3400', gelb = '#f5bd1f', dunkel = '#b88a0e';
    const bein = (b, hinten) => {
      const a = P(b.start), n = P(b.knick), e = P(b.ende);
      traeger(a, n, 13 * m, hinten ? dunkel : gelb, rand);
      traeger(n, e, 10 * m, hinten ? dunkel : gelb, rand);
      kreis(n.x, n.y, 6 * m, '#4c5560', '#20262c', 2);
      const fr = R.fuss * m, d = f.richtung;
      g.fillStyle = hinten ? '#333a42' : '#4c5560'; g.strokeStyle = '#1b2026'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(e.x - d * fr * 0.8, e.y - fr * 0.4); g.lineTo(e.x + d * fr * 0.6, e.y - fr * 0.4);
      g.lineTo(e.x + d * fr * 1.3, e.y + fr * 0.5); g.lineTo(e.x - d * fr * 1.0, e.y + fr * 0.5); g.closePath(); g.fill(); g.stroke();
    };
    bein(sk.hBein, true);
    // Gegengewichts-Arm
    const ha = sk.hArm;
    traeger(P(ha.start), P(ha.knick), 9 * m, dunkel, rand); traeger(P(ha.knick), P(ha.ende), 7 * m, dunkel, rand);
    const he = P(ha.ende);
    g.fillStyle = '#4c5560'; g.strokeStyle = '#1b2026'; g.lineWidth = 2;
    g.beginPath(); g.rect(he.x - 9 * m, he.y - 8 * m, 18 * m, 16 * m); g.fill(); g.stroke();
    bein(sk.vBein, false);
    // Rumpf: schlanker Gitterturm
    const h = P(sk.huefte), s = P(sk.schulter);
    traeger(h, s, 30 * m, gelb, rand);
    // Warnstreifen an der Hüfte
    g.save(); g.translate(h.x, h.y); g.rotate(sk.neigung * f.richtung);
    g.beginPath(); g.rect(-20 * m, -9 * m, 40 * m, 18 * m); g.fillStyle = '#f5bd1f'; g.fill(); g.save(); g.clip();
    g.strokeStyle = '#24282d'; g.lineWidth = 6 * m;
    for (let x = -30; x < 30; x += 13) { g.beginPath(); g.moveTo(x * m, 12 * m); g.lineTo((x + 12) * m, -12 * m); g.stroke(); }
    g.restore(); g.beginPath(); g.rect(-20 * m, -9 * m, 40 * m, 18 * m); g.strokeStyle = rand; g.lineWidth = 2; g.stroke(); g.restore();
    // Kopf: Führerkabine
    const kp = P(sk.kopf), r = R.kopfR * m;
    glied(s, kp, 7 * m, '#4c5560', '#1b2026');
    g.save(); g.translate(kp.x, kp.y); g.rotate(sk.kopfKipp * f.richtung); g.scale(f.richtung, 1);
    g.fillStyle = gelb; g.strokeStyle = rand; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(-r, -r * 0.8); g.lineTo(r * 0.75, -r * 0.8); g.lineTo(r * 1.25, r * 0.05); g.lineTo(r * 1.1, r * 0.85); g.lineTo(-r, r * 0.85); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#bfe9f2'; g.beginPath(); g.moveTo(-r * 0.45, -r * 0.55); g.lineTo(r * 0.65, -r * 0.55); g.lineTo(r * 1.02, r * 0.08); g.lineTo(r * 0.95, r * 0.45); g.lineTo(-r * 0.45, r * 0.45); g.closePath(); g.fill(); g.stroke();
    augen(f, r * 0.15, -r * 0.05, r * 0.17, r * 0.6);
    kreis(-r * 0.3, -r * 1.02, r * 0.2, f.akku > 0 ? '#ff9a3c' : '#6a4a30', rand, 1.5);
    g.restore();
    // langer Greifarm
    const va = sk.vArm, a = P(va.start), n = P(va.knick), e = P(va.ende);
    traeger(a, n, 14 * m, gelb, rand); traeger(n, e, 11 * m, gelb, rand);
    kreis(a.x, a.y, 9 * m, '#4c5560', '#1b2026', 2); kreis(n.x, n.y, 7 * m, '#4c5560', '#1b2026', 2);
    greifer(f, R, n, e);
  }

  function greifer(f, R, von, e) {
    const w = Math.atan2(e.y - von.y, e.x - von.x), r = R.hand * m;
    const zu = f.aktion === 'schlag' ? 0.28 : 0.62;
    g.save(); g.translate(e.x, e.y); g.rotate(w);
    g.lineCap = 'round';
    for (const s of [-1, 1]) {
      g.strokeStyle = '#1b2026'; g.lineWidth = 8 * m;
      g.beginPath(); g.moveTo(-r * 0.3, s * r * 0.35); g.quadraticCurveTo(r * 0.55, s * r * (0.45 + zu), r * 0.95, s * r * zu * 0.6); g.stroke();
      g.strokeStyle = '#8a96a3'; g.lineWidth = 5 * m;
      g.stroke();
    }
    kreis(-r * 0.3, 0, r * 0.55, '#4c5560', '#1b2026', 2);
    g.restore();
  }

  // ---- Effekte ----
  function zufall(a, b) { return a + Math.random() * (b - a); }

  function ereignis(e, kaempfer) {
    if (e.typ === 'treffer') {
      for (let i = 0; i < (e.stark ? 16 : 11); i++) {
        const w = zufall(0, TAU), v = zufall(120, 330);
        funken.push({ x: e.x, y: e.y, vx: Math.cos(w) * v, vy: Math.sin(w) * v, t: 0, d: zufall(0.14, 0.3), farbe: i % 3 ? '#ffd23c' : '#fff6c0' });
      }
      for (let i = 0; i < 4; i++) schrauben.push({ x: e.x, y: e.y, vx: zufall(-170, 170), vy: zufall(150, 360), w: zufall(0, 6), dw: zufall(-14, 14), t: 0 });
      ringe.push({ x: e.x, y: e.y, t: 0, farbe: '255,240,170', r: e.stark ? 46 : 34 });
      ruck = e.stark ? 7 : 5;
    } else if (e.typ === 'gedeckt') {
      ringe.push({ x: e.x, y: e.y, t: 0, farbe: '110,200,255', r: 24 });
      for (let i = 0; i < 5; i++) { const w = zufall(0, TAU); funken.push({ x: e.x, y: e.y, vx: Math.cos(w) * 110, vy: Math.sin(w) * 110, t: 0, d: 0.16, farbe: '#7fd0ff' }); }
    } else if (e.typ === 'landung') {
      const f = kaempfer[e.wer];
      for (const d of [-1, 1]) rauch.push({ x: f.x + d * 20, y: 4, vx: d * 45, vy: 12, r: 6, t: 0, d: 0.35, farbe: '190,200,190' });
    }
  }

  function effekte(dt, kaempfer) {
    uhr += dt; ruck *= Math.exp(-14 * dt);
    for (const f of kaempfer) if (f.aktion === 'sitzen' && Math.random() < dt * 9)
      rauch.push({ x: f.x + zufall(-10, 10), y: BK.ROBOTER[f.art].hueft * 0.45 + 24, vx: zufall(-6, 6), vy: zufall(25, 45), r: zufall(5, 9), t: 0, d: 1.5, farbe: '150,160,165' });
    for (const p of funken) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 500 * dt; }
    for (const p of schrauben) {
      p.t += dt; p.vy -= 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.w += p.dw * dt;
      if (p.y < 4) { p.y = 4; p.vy *= -0.4; p.vx *= 0.6; p.dw *= 0.5; }
    }
    for (const p of rauch) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += 10 * dt; }
    for (const p of ringe) p.t += dt;
    funken = funken.filter(p => p.t < p.d); schrauben = schrauben.filter(p => p.t < 1.1);
    rauch = rauch.filter(p => p.t < p.d); ringe = ringe.filter(p => p.t < 0.18);
  }

  function zeichne(spiel, dt) {
    if (!g) return;
    if (spiel.still <= 0) effekte(dt, spiel.kaempfer); else effekte(dt * 0.15, spiel.kaempfer);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(hinter, 0, 0);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.save();
    if (ruck > 0.4) g.translate(Math.sin(uhr * 90) * ruck * m, Math.cos(uhr * 117) * ruck * 0.6 * m);
    // Wer gerade angreift, liegt vorne
    const vorn = spiel.kaempfer[1].aktion === 'schlag' || spiel.kaempfer[1].aktion === 'tritt' ? 1 : 0;
    zeichneRoboter(spiel.kaempfer[1 - vorn], 1 - vorn);
    zeichneRoboter(spiel.kaempfer[vorn], vorn);
    for (const p of rauch) kreis(X(p.x), Y(p.y), p.r * m, 'rgba(' + p.farbe + ',' + (0.45 * (1 - p.t / p.d)).toFixed(3) + ')');
    for (const p of schrauben) {
      g.save(); g.translate(X(p.x), Y(p.y)); g.rotate(p.w); g.globalAlpha = Math.min(1, (1.1 - p.t) * 3);
      g.fillStyle = '#c3ccd4'; g.strokeStyle = '#3a434b'; g.lineWidth = 1;
      g.beginPath(); g.rect(-2 * m, -5 * m, 4 * m, 10 * m); g.fill(); g.stroke();
      g.beginPath(); g.rect(-4.5 * m, -7.5 * m, 9 * m, 4 * m); g.fill(); g.stroke();
      g.restore(); g.globalAlpha = 1;
    }
    for (const p of ringe) {
      const k = p.t / 0.18;
      g.strokeStyle = 'rgba(' + p.farbe + ',' + (1 - k).toFixed(3) + ')'; g.lineWidth = 5 * m * (1 - k) + 1;
      g.beginPath(); g.arc(X(p.x), Y(p.y), p.r * (0.3 + 0.7 * k) * m, 0, TAU); g.stroke();
    }
    for (const p of funken) {
      g.strokeStyle = p.farbe; g.lineWidth = 2.5 * m; g.lineCap = 'round';
      g.beginPath(); g.moveTo(X(p.x), Y(p.y)); g.lineTo(X(p.x - p.vx * 0.025), Y(p.y - p.vy * 0.025)); g.stroke();
    }
    g.restore();
  }

  BK.Bild = { groesse: groesse, zeichne: zeichne, ereignis: ereignis, leeren: leeren, sicht: () => ({ X: X, Y: Y, m: m }) };
})(typeof window !== 'undefined' ? window : globalThis);
