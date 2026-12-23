// Hindernisse aus Ständern (Bild), Stangen und Wassergraben (gezeichnet) und Füllungen (Bild oder gezeichnet).
// Gezeichnet in Metern: c ist so verschoben, dass x = 0 die Hindernismitte und y = 0 die Linie des Pferdes ist
// (y nach unten). Die Maße stehen in geometrie.js; die oberste Stange ist genau h hoch.
(function (wurzel) {
  'use strict';
  const G = wurzel.Geometrie, TX = G.TIEFE_X, TY = G.TIEFE_Y;
  const STAENDER_HOCH = 1.62, STAUCHEN = 0.62, DICK = 0.1;

  // Ständerfarbe, Stangenfarbe und was darunter steht. hoehen = weitere Stangen als Anteil von h.
  const ARTEN = {
    rotweiss: { staender: 'rot', farbe: '#b8232f', hoehen: [0.55] },
    blauweiss: { staender: 'blau', farbe: '#1f4fa8', hoehen: [0.68, 0.38] },
    wasser: { staender: 'blau', farbe: '#1f6f98', hoehen: [0.55], graben: true },
    mauer: { staender: 'blau', farbe: '#1f4fa8', fuellung: ['mauer', 0.88] },
    hecke: { staender: 'rot', farbe: '#2f6b3c', fuellung: ['hecke', 0.86] },
    holz: { staender: 'rot', farbe: '#8a5a2e', hoehen: [0.5] },
    blumen: { staender: 'blau', farbe: '#2f7a4a', fuellung: ['blumen', 0.62] },
    planken: { staender: 'blau', farbe: '#b8232f', bretter: ['#1f4fa8', '#eee9dd'] },
    stroh: { staender: 'rot', farbe: '#b07d1c', ballen: true },
    graben: { staender: 'rot', farbe: '#2f6b3c', hoehen: [0.5], graben: true, schilf: true },
    kisten: { staender: 'rot', farbe: '#8a5a2e', kisten: true },
    gold: { staender: 'blau', farbe: '#c29327', hoehen: [0.74], fuellung: ['blumen', 0.46] }
  };
  const art = function (h) { return ARTEN[h.art] || ARTEN.rotweiss; };

  function vieleck(c, punkte, farbe) {
    c.fillStyle = farbe; c.beginPath();
    for (let i = 0; i < punkte.length; i += 2) c.lineTo(punkte[i], punkte[i + 1]);
    c.closePath(); c.fill();
  }

  // Liegt auf dem Sand: Wassergraben und Schlagschatten.
  function boden(c, h) {
    const a = art(h), x0 = -h.w / 2, x1 = h.w / 2;
    G.paare(h).forEach(function (xb) {                       // Schatten unter jedem Ständerpaar
      const x = xb - h.x;
      vieleck(c, [x + 0.04, -0.03, x + 0.4, -0.03, x + 0.4 - TX, TY + 0.03, x - TX + 0.02, TY + 0.03], 'rgba(95,68,38,0.2)');
    });
    if (!a.graben) return;
    const ecken = function (r) { return [x0 - r, -0.04 - r * 0.6, x1 + r, -0.04 - r * 0.6, x1 + r - TX, TY + r * 0.6, x0 - r - TX, TY + r * 0.6]; };
    vieleck(c, ecken(0.08), '#ebe3d0');
    const g = c.createLinearGradient(0, -0.04, 0, TY);
    g.addColorStop(0, '#a9cfe0'); g.addColorStop(0.45, '#5595b8'); g.addColorStop(1, '#2d6488');
    vieleck(c, ecken(0), g);
    c.strokeStyle = 'rgba(255,250,230,0.75)'; c.lineWidth = 0.018; c.lineCap = 'round'; c.beginPath();
    for (let i = 0; i < 7; i++) {
      const t = (i * 0.37 + 0.12) % 0.9 + 0.05, q = (i * 0.53) % 0.8;
      const x = x0 + q * (h.w - 0.25) - TX * t, y = -0.04 + t * (TY + 0.04);
      c.moveTo(x, y); c.lineTo(x + 0.16, y - 0.004);
    }
    c.stroke();
    if (a.schilf) {
      c.strokeStyle = '#4f7a2f'; c.lineWidth = 0.022; c.beginPath();
      [x0 - TX * 0.9, x1 - 0.05].forEach(function (x, s) {
        for (let i = 0; i < 6; i++) { const y = s ? -0.02 : TY * 0.85; c.moveTo(x + i * 0.035, y); c.quadraticCurveTo(x + i * 0.035, y - 0.15, x + i * 0.05 - 0.05, y - 0.22 - (i % 3) * 0.06); }
      });
      c.stroke();
    }
  }

  function staender(c, h, hinten, bilder) {
    const b = bilder['staender-' + art(h).staender], hoch = STAENDER_HOCH, breit = hoch * b.naturalWidth / b.naturalHeight * STAUCHEN;
    G.paare(h).forEach(function (xb) {
      const x = xb - h.x - (hinten ? 0 : TX), y = hinten ? 0 : TY;
      c.drawImage(b, x - breit / 2, y - hoch + 0.015, breit, hoch);
    });
  }

  // Schräges Feld zwischen vorderem und hinterem Ständer, Unterkante auf dem Boden, oben "hoch".
  function schraeg(c, xb, hoch, zeichne) {
    const a = 0.09, e = 0.91;
    c.save();
    c.transform(TX, -TY, 0, 1, xb - TX, TY);          // (u, v): u = 0 vorn .. 1 hinten, v = Höhe nach oben negativ
    zeichne(a, e - a, hoch);
    c.restore();
  }

  function fuellung(c, h, xb, bilder) {
    const a = art(h), x = xb - h.x;
    if (a.fuellung) {
      const b = bilder[a.fuellung[0]], hoch = Math.min(h.h - DICK - 0.02, h.h * a.fuellung[1]);
      schraeg(c, x, hoch, function (u, breit) { c.drawImage(b, u, -hoch, breit, hoch); });
    } else if (a.bretter) {
      const hoch = h.h - DICK - 0.05, n = Math.max(3, Math.round(hoch / 0.2));
      schraeg(c, x, hoch, function (u, breit) {
        for (let i = 0; i < n; i++) {
          const y = -hoch * (i + 1) / n;
          c.fillStyle = a.bretter[i % 2]; c.fillRect(u, y, breit, hoch / n - 0.012);
          c.fillStyle = 'rgba(255,238,200,0.28)'; c.fillRect(u, y, breit, 0.025);
          c.fillStyle = 'rgba(40,25,10,0.3)'; c.fillRect(u, y + hoch / n - 0.045, breit, 0.033);
        }
      });
    } else if (a.ballen) {
      const hoch = h.h - DICK - 0.06;
      schraeg(c, x, hoch, function (u, breit) {
        for (let r = 0; r < 2; r++) {
          const y = -hoch * (r + 1) / 2;
          c.fillStyle = r ? '#e2bd5c' : '#cfa446'; c.fillRect(u, y + 0.01, breit, hoch / 2 - 0.012);
          c.lineWidth = 0.009;
          for (let i = 0; i < 46; i++) {
            const px = u + (i * 0.1373) % (breit - 0.1), py = y + 0.04 + (i * 0.0611) % (hoch / 2 - 0.07);
            c.strokeStyle = i % 3 ? '#a67d27' : '#f6dc8e'; c.beginPath(); c.moveTo(px, py); c.lineTo(px + 0.1, py - 0.012 + (i % 2) * 0.02); c.stroke();
          }
          c.fillStyle = '#7d5122'; c.fillRect(u + breit * 0.24, y + 0.01, 0.035, hoch / 2 - 0.012); c.fillRect(u + breit * 0.72, y + 0.01, 0.035, hoch / 2 - 0.012);
        }
      });
    } else if (a.kisten) {
      const hoch = h.h - DICK - 0.06;
      schraeg(c, x, hoch, function (u, breit) {
        for (let r = 0; r < 2; r++) for (let i = 0; i < 2; i++) {
          const b = breit / 2, hh = hoch / 2, px = u + i * b, py = -hh * (r + 1);
          c.fillStyle = '#b9854e'; c.fillRect(px + 0.006, py + 0.008, b - 0.012, hh - 0.012);
          c.fillStyle = '#8d5c33'; c.fillRect(px + 0.06, py + 0.06, b - 0.12, hh - 0.12);
          c.strokeStyle = '#d3a56c'; c.lineWidth = 0.045; c.beginPath(); c.moveTo(px + 0.06, py + hh - 0.06); c.lineTo(px + b - 0.06, py + 0.06); c.stroke();
          c.fillStyle = 'rgba(255,230,185,0.35)'; c.fillRect(px + 0.006, py + 0.008, b - 0.012, 0.022);
        }
      });
    }
  }

  // Eine Stange vom vorderen Ende (x1, y1) zum hinteren (x2, y2), y ist die Oberkante. Rund, gestreift,
  // Licht von links oben wie auf den Bildern.
  function stange(c, x1, y1, x2, y2, farbe) {
    const n = 7;
    const teil = function (q0, q1, von, bis, f) {
      const ax = x1 + (x2 - x1) * q0, ay = y1 + (y2 - y1) * q0, bx = x1 + (x2 - x1) * q1, by = y1 + (y2 - y1) * q1;
      const d0 = 1 - 0.08 * q0, d1 = 1 - 0.08 * q1;
      vieleck(c, [ax, ay + von * d0, bx, by + von * d1, bx, by + bis * d1, ax, ay + bis * d0], f);
    };
    for (let i = 0; i < n; i++) teil(i / n, (i + 1) / n + 0.004, 0, DICK * 1.15, i % 2 ? '#f6f1e4' : farbe);
    teil(0, 1, 0, DICK * 0.3, 'rgba(255,240,205,0.45)');
    teil(0, 1, DICK * 0.66, DICK * 1.15, 'rgba(45,28,20,0.34)');
    c.strokeStyle = 'rgba(40,28,20,0.45)'; c.lineWidth = 0.012; c.beginPath();
    c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x2, y2 + DICK * 1.05); c.lineTo(x1, y1 + DICK * 1.15); c.closePath(); c.stroke();
    c.fillStyle = '#d9d1c0'; c.beginPath(); c.ellipse(x1, y1 + DICK * 0.575, 0.028, DICK * 0.575, 0, 0, 2 * Math.PI); c.fill();
  }

  // Alles zwischen den Ständern vor dem Pferd. fall = null oder { paar, seit, heben }: diese oberste Stange
  // hüpft erst um "heben" dem Huf entgegen und fällt dann.
  function vorn(c, h, fall, bilder) {
    const a = art(h);
    G.paare(h).forEach(function (xb, i) {
      const x2 = xb - h.x, x1 = x2 - TX;
      fuellung(c, h, xb, bilder);
      (a.hoehen || []).forEach(function (q) {
        const y = -Math.max(DICK + 0.02, h.h * q);
        stange(c, x1, y + TY, x2, y, a.farbe);
      });
      let y1 = -h.h + TY, y2 = -h.h, dx = 0;
      if (fall && fall.paar === i) {
        const t = fall.seit;
        const sinken = function (start) {                     // Ende fällt, prallt einmal kurz auf
          const q = Math.max(0, t - start) / 0.34;
          return q < 1 ? q * q : 1 - 0.09 * Math.max(0, Math.sin(Math.min(1, (q - 1) * 1.8) * Math.PI));
        };
        const hoch = fall.heben * Math.min(1, t / 0.07), tief = h.h + hoch - DICK;
        y2 += tief * sinken(0.08) - hoch; y1 += tief * sinken(0.17) - hoch;
        dx = 0.28 * Math.min(1, t / 0.45);
      }
      stange(c, x1 + dx, y1, x2 + dx, y2, a.farbe);
    });
  }

  wurzel.Hindernisse = { boden: boden, staender: staender, vorn: vorn, ARTEN: ARTEN };
})(this);
