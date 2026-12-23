// Zeichnung: Hintergrund, Roboter aus starren Einzelteilen, Funken, Schrauben, Rauch.
// Liest nur den Zustand der Regeln, ändert dort nichts. In Schritt 3 ersetzen Bilder die Formen:
// jedes Teil wird an seinen zwei Gelenkpunkten gezeichnet (siehe "glied").
(function (wurzel) {
  'use strict';
  const BK = wurzel.BK = wurzel.BK || {};
  const TAU = Math.PI * 2;

  let cv = null, g = null, himmel = null, welt = null, dpr = 1, breite = 0, hoehe = 0, m = 1, mx = 0, boden = 0;
  let funken = [], schrauben = [], rauch = [], ringe = [], schilde = [], rufe = [], deckte = [false, false];
  let ruck = 0, uhr = 0, kam = null, mass = null, hoch = 300;
  // So weit reicht der vorgezeichnete Hintergrund (Welteinheiten)
  const WELT = { l: -900, r: 900, u: -60, o: 420 };

  // oben: Höhe, die die Leisten brauchen; seite: Rand links und rechts, in den kein Roboter soll
  function groesse(canvas, oben, seite, arten) {
    cv = canvas; g = cv.getContext('2d');
    dpr = Math.min(2, wurzel.devicePixelRatio || 1);
    const r = cv.getBoundingClientRect();
    breite = Math.max(1, r.width); hoehe = Math.max(1, r.height);
    cv.width = Math.round(breite * dpr); cv.height = Math.round(hoehe * dpr);
    mass = { breite: breite, hoehe: hoehe, oben: oben, seite: seite };
    hoch = BK.Kamera.bauhoehe(arten);
    kam = BK.Kamera.neu();
    const scharf = Math.min(2.2, Math.max(1, (hoehe - oben) / (hoch + 22) * dpr));
    if (!welt || welt.scharf < scharf) malWelt(scharf);
    himmel = g.createLinearGradient(0, 0, 0, hoehe);
    himmel.addColorStop(0, '#0d2a33'); himmel.addColorStop(0.65, '#1b4a52'); himmel.addColorStop(1, '#2b5a58');
  }

  const X = x => mx + x * m;
  const Y = y => boden - y * m;

  function leeren() { funken = []; schrauben = []; rauch = []; ringe = []; schilde = []; rufe = []; deckte = [false, false]; ruck = 0; }

  // ---- Hintergrund: Trockendock am Abend (einmal gezeichnet, dann nur verschoben und vergrößert) ----
  function malWelt(scharf) {
    welt = document.createElement('canvas'); welt.scharf = scharf;
    welt.width = Math.round((WELT.r - WELT.l) * scharf); welt.height = Math.round((WELT.o - WELT.u) * scharf);
    const c = welt.getContext('2d'); c.scale(scharf, scharf);
    const W = BK.WERTE.arenaBreite;
    const fx = k => k - WELT.l, fy = k => WELT.o - k, B = WELT.r - WELT.l, unten = WELT.o - WELT.u;
    let v;
    // ferne Kräne und Speicher
    c.fillStyle = '#123640';
    for (const [x, h] of [[-860, 120], [-700, 180], [-520, 150], [-360, 100], [-180, 190], [120, 130], [300, 170], [480, 110], [650, 190], [780, 120]]) {
      c.fillRect(fx(x), fy(h), 110, h);
      c.beginPath(); c.moveTo(fx(x), fy(h)); c.lineTo(fx(x + 55), fy(h + 30)); c.lineTo(fx(x + 110), fy(h)); c.fill();
    }
    c.strokeStyle = '#143a44'; c.lineWidth = 7;
    for (const [x, h, a] of [[-640, 330, 1], [-290, 270, 1], [230, 300, -1], [620, 340, -1]]) {
      c.beginPath(); c.moveTo(fx(x), fy(0)); c.lineTo(fx(x), fy(h)); c.lineTo(fx(x + 150 * a), fy(h - 20));
      c.moveTo(fx(x), fy(h)); c.lineTo(fx(x - 50 * a), fy(h - 12)); c.moveTo(fx(x + 150 * a), fy(h - 20)); c.lineTo(fx(x + 150 * a), fy(h - 90)); c.stroke();
    }
    // Dockwand mit Steinfugen
    v = c.createLinearGradient(0, fy(120), 0, fy(0));
    v.addColorStop(0, '#264d4c'); v.addColorStop(1, '#1d3d3d');
    c.fillStyle = v; c.fillRect(0, fy(110), B, 110);
    c.fillStyle = '#3a6764'; c.fillRect(0, fy(118), B, 10);
    c.strokeStyle = 'rgba(8,24,28,0.45)'; c.lineWidth = 1.6;
    for (let r = 0; r < 4; r++) {
      const yy = fy(108 - r * 27);
      c.beginPath(); c.moveTo(0, yy); c.lineTo(B, yy); c.stroke();
      for (let x = -900 + (r % 2) * 40; x < 900; x += 80) { c.beginPath(); c.moveTo(fx(x), yy); c.lineTo(fx(x), yy + 27); c.stroke(); }
    }
    // Laternen
    for (const x of [-840, -600, -360, -120, 120, 360, 600, 840]) {
      const lx = fx(x), ly = fy(168);
      const s = c.createRadialGradient(lx, ly, 2, lx, ly, 120);
      s.addColorStop(0, 'rgba(255,190,90,0.55)'); s.addColorStop(1, 'rgba(255,190,90,0)');
      c.fillStyle = s; c.fillRect(lx - 120, ly - 120, 240, 240);
      c.fillStyle = '#0c2229'; c.fillRect(lx - 2.5, ly, 5, 52);
      c.fillStyle = '#ffd58a'; c.beginPath(); c.arc(lx, ly, 8, 0, TAU); c.fill();
      c.fillStyle = '#0c2229'; c.fillRect(lx - 11, ly - 12, 22, 5);
    }
    // Steinboden
    v = c.createLinearGradient(0, fy(0), 0, unten);
    v.addColorStop(0, '#6d7b76'); v.addColorStop(1, '#3f4d4b');
    c.fillStyle = v; c.fillRect(0, fy(0), B, unten - fy(0));
    c.fillStyle = '#8c9a92'; c.fillRect(0, fy(0), B, 3);
    c.strokeStyle = 'rgba(20,35,35,0.4)';
    for (let x = -900; x < 900; x += 95) { c.beginPath(); c.moveTo(fx(x), fy(-3)); c.lineTo(fx(x - 14), unten); c.stroke(); }
    // Poller am Rand des Kampffelds
    for (const x of [-W / 2 - 16, W / 2 + 16]) {
      c.fillStyle = '#2a2f33'; c.fillRect(fx(x - 9), fy(30), 18, 30);
      c.fillStyle = '#e0a84a'; c.fillRect(fx(x - 11), fy(36), 22, 8);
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
    const R = BK.ROBOTER[e.art];
    if (e.typ === 'treffer') {
      // Bo: kleine helle Funken, wenig Schrauben. Kralle: große Funken, viele Schrauben, das Bild wackelt.
      const schwer = !!R.wucht;
      for (let i = 0; i < R.funken + (e.stark ? 4 : 0); i++) {
        const w = zufall(0, TAU), v = zufall(0.4, 1) * R.funkenTempo;
        funken.push({ x: e.x, y: e.y, vx: Math.cos(w) * v, vy: Math.sin(w) * v, t: 0, d: zufall(0.14, schwer ? 0.45 : 0.24),
          dick: schwer ? 4.5 : 2, farbe: schwer ? (i % 3 ? '#ffb020' : '#ffe680') : (i % 3 ? '#fff6c0' : '#ffffff') });
      }
      for (let i = 0; i < R.schrauben; i++) schrauben.push({ x: e.x, y: e.y, vx: zufall(-220, 220), vy: zufall(150, 420), w: zufall(0, 6), dw: zufall(-14, 14), t: 0, gross: schwer ? 1.35 : 0.9 });
      ringe.push({ x: e.x, y: e.y, t: 0, farbe: '255,240,170', r: schwer ? 70 : 28 });
      ruck = R.wackeln;
    } else if (e.typ === 'gedeckt') {
      decke(1 - e.wer, kaempfer);
      for (let i = 0; i < 7; i++) { const w = zufall(0, TAU); funken.push({ x: e.x, y: e.y, vx: Math.cos(w) * 130, vy: Math.sin(w) * 130, t: 0, d: 0.2, dick: 3, farbe: '#7fd0ff' }); }
      if (R.wucht) ruck = R.wackeln * 0.4;
    } else if (e.typ === 'landung' || (e.typ === 'schritt' && R.wucht)) {
      const f = kaempfer[e.wer], schwer = !!R.wucht;
      for (const d of [-1, 1]) rauch.push({ x: f.x + d * (schwer ? 30 : 20), y: 4, vx: d * 45, vy: 12, r: schwer ? 9 : 6, t: 0, d: 0.4, farbe: '190,200,190' });
      if (schwer) ruck = Math.max(ruck, e.typ === 'landung' ? 6 : 2.2);
    }
  }

  // Blauer Schild leuchtet auf, dazu klein "Gedeckt!"
  function decke(wer) {
    const alt = schilde.find(s => s.wer === wer);
    if (alt && alt.t < 0.25) return;
    schilde = schilde.filter(s => s.wer !== wer); rufe = rufe.filter(s => s.wer !== wer);
    schilde.push({ wer: wer, t: 0 }); rufe.push({ wer: wer, t: 0 });
  }

  function effekte(dt, kaempfer) {
    uhr += dt; ruck *= Math.exp(-14 * dt);
    for (let i = 0; i < 2; i++) { if (kaempfer[i].decken && !deckte[i]) decke(i); deckte[i] = kaempfer[i].decken; }
    for (const f of kaempfer) if (f.aktion === 'sitzen' && Math.random() < dt * 9)
      rauch.push({ x: f.x + zufall(-10, 10), y: BK.ROBOTER[f.art].hueft * 0.45 + 24, vx: zufall(-6, 6), vy: zufall(25, 45), r: zufall(5, 9), t: 0, d: 1.5, farbe: '150,160,165' });
    for (const p of funken) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 500 * dt; }
    for (const p of schrauben) {
      p.t += dt; p.vy -= 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.w += p.dw * dt;
      if (p.y < 4) { p.y = 4; p.vy *= -0.4; p.vx *= 0.6; p.dw *= 0.5; }
    }
    for (const p of rauch) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += 10 * dt; }
    for (const p of ringe) p.t += dt;
    for (const p of schilde) p.t += dt;
    for (const p of rufe) p.t += dt;
    funken = funken.filter(p => p.t < p.d); schrauben = schrauben.filter(p => p.t < 1.1);
    rauch = rauch.filter(p => p.t < p.d); ringe = ringe.filter(p => p.t < 0.18);
    schilde = schilde.filter(p => p.t < 0.5); rufe = rufe.filter(p => p.t < 0.8);
  }

  // Schild: ein Bogen vor dem Roboter, so hoch wie er selbst
  function schild(f, staerke) {
    const R = BK.ROBOTER[f.art], h = (R.hueft + R.rumpf + R.kopfAbstand + R.kopfR) * (f.duckt ? 0.65 : 1);
    const x = X(f.x + f.richtung * (R.breite * 0.35)), y = Y(f.y + h * 0.56), rx = (R.breite + 22) * m, ry = h * 0.56 * m;
    const von = f.richtung > 0 ? -1.15 : Math.PI - 1.15, bis = von + 2.3;
    g.lineCap = 'round';
    for (const [dick, farbe] of [[18, 'rgba(70,170,255,'], [7, 'rgba(150,220,255,'], [2.5, 'rgba(240,252,255,']]) {
      g.strokeStyle = farbe + (staerke * (dick > 10 ? 0.35 : 0.9)).toFixed(3) + ')'; g.lineWidth = dick * m;
      g.beginPath(); g.ellipse(x, y, rx, ry, 0, von, bis); g.stroke();
    }
    g.fillStyle = 'rgba(90,185,255,' + (staerke * 0.16).toFixed(3) + ')';
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, von, bis); g.closePath(); g.fill();
  }

  function zeichne(spiel, dt) {
    if (!g) return;
    if (spiel.still <= 0) effekte(dt, spiel.kaempfer); else effekte(dt * 0.15, spiel.kaempfer);
    const boxen = spiel.kaempfer.map(f => BK.Posen.umriss(BK.ROBOTER[f.art], f));
    BK.Kamera.schritt(kam, dt, boxen, mass, hoch);
    m = kam.m; mx = breite / 2 - kam.cx * m; boden = kam.boden;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = himmel; g.fillRect(0, 0, breite, hoehe);
    g.save();
    if (ruck > 0.4) g.translate(Math.sin(uhr * 90) * ruck * m, Math.cos(uhr * 117) * ruck * 0.6 * m);
    g.drawImage(welt, X(WELT.l), Y(WELT.o), (WELT.r - WELT.l) * m, (WELT.o - WELT.u) * m);
    // Wer gerade angreift, liegt vorne
    const vorn = spiel.kaempfer[1].aktion === 'schlag' || spiel.kaempfer[1].aktion === 'tritt' ? 1 : 0;
    zeichneRoboter(spiel.kaempfer[1 - vorn], 1 - vorn);
    zeichneRoboter(spiel.kaempfer[vorn], vorn);
    for (const s of schilde) schild(spiel.kaempfer[s.wer], 1 - s.t / 0.5);
    for (const p of rauch) kreis(X(p.x), Y(p.y), p.r * m, 'rgba(' + p.farbe + ',' + (0.45 * (1 - p.t / p.d)).toFixed(3) + ')');
    for (const p of schrauben) {
      g.save(); g.translate(X(p.x), Y(p.y)); g.rotate(p.w); g.scale(p.gross, p.gross); g.globalAlpha = Math.min(1, (1.1 - p.t) * 3);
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
      g.strokeStyle = p.farbe; g.lineWidth = p.dick * m; g.lineCap = 'round';
      g.beginPath(); g.moveTo(X(p.x), Y(p.y)); g.lineTo(X(p.x - p.vx * 0.025), Y(p.y - p.vy * 0.025)); g.stroke();
    }
    for (const p of rufe) {
      const f = spiel.kaempfer[p.wer], R = BK.ROBOTER[f.art], b = BK.Posen.umriss(R, f);
      const groesse = Math.max(15, 17 * m), y = Math.max(mass.oben + groesse * 0.6, Y(b.o) - groesse * 0.5);
      g.font = '800 ' + groesse.toFixed(0) + 'px ui-rounded, system-ui, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.globalAlpha = Math.min(1, (0.8 - p.t) * 4);
      g.strokeStyle = '#0a2533'; g.lineWidth = 5; g.strokeText('Gedeckt!', X(f.x), y);
      g.fillStyle = '#9fdcff'; g.fillText('Gedeckt!', X(f.x), y);
      g.globalAlpha = 1;
    }
    g.restore();
  }

  // Für die Prüfung: nur diesen Roboter auf eine leere Fläche zeichnen (misst, ob der Umriss stimmt)
  function figurAuf(flaeche, f, mm, nullX, nullY) {
    const alt = [g, m, mx, boden];
    g = flaeche.getContext('2d'); m = mm; mx = nullX; boden = nullY;
    g.clearRect(0, 0, flaeche.width, flaeche.height);
    const schatten = f.y; zeichneRoboter(f, 0);
    [g, m, mx, boden] = alt;
    return schatten;
  }

  BK.Bild = { groesse: groesse, zeichne: zeichne, ereignis: ereignis, leeren: leeren, figurAuf: figurAuf, sicht: () => ({ X: X, Y: Y, m: m }) };
})(typeof window !== 'undefined' ? window : globalThis);
