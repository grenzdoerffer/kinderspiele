// Turnierplatz im Freien: Himmel, Landschaft, Sandplatz, Markierungen, Hindernisse und das Paar.
(function (wurzel) {
  'use strict';
  const PI = Math.PI;
  const LINKS = 0.14;          // so weit links im Bild läuft das Pferd
  // Sichtbare Strecke in Metern: je schneller, desto weiter voraus.
  function breite(R, v) { return 17 + 7 * (v - R.WERTE.tempoMin) / (R.WERTE.tempoMax - R.WERTE.tempoMin); }

  function neu() { return { zeit: 0, fiel: {}, tiefe: 0, breite: 17 }; }
  function massstab(W, H, meter) { return Math.min(H / 6.6, W / meter); }

  function oval(c, x, y, a, b, farbe) { c.fillStyle = farbe; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 2 * PI); c.fill(); }
  function box(c, x, y, b, h, farbe) { c.fillStyle = farbe; c.fillRect(x, y, b, h); }
  const rest = function (x, n) { return ((x % n) + n) % n; };
  // wiederholt fn(x, nummer) über die Bildbreite, mit eigener Verschiebung (Parallaxe)
  function reihe(W, verschoben, abstand, rand, fn) {
    const i0 = Math.floor((verschoben - rand) / abstand);
    for (let i = i0; i * abstand - verschoben < W + rand; i++) fn(i * abstand - verschoben, i);
  }

  function hintergrund(c, W, H, boden, s, kam) {
    const g = c.createLinearGradient(0, 0, 0, boden);
    g.addColorStop(0, '#8fc0ea'); g.addColorStop(0.7, '#cfe6f4'); g.addColorStop(1, '#f3eee0');
    box(c, 0, 0, W, boden, g);
    reihe(W, kam * 1.6, 330, 200, function (x, i) {                    // Wolken
      const y = H * (0.09 + 0.09 * rest(i * 7, 3) / 2);
      [[0, 0, 62, 17], [34, -11, 36, 18], [-32, -5, 32, 13]].forEach(function (p) { oval(c, x + p[0], y + p[1], p[2], p[3], 'rgba(255,255,255,0.75)'); });
    });
    const h1 = boden - 1.5 * s;                                                // ferne Hügel und Bäume
    reihe(W, kam * s * 0.10, 7 * s, 8 * s, function (x, i) { oval(c, x, h1 + 0.2 * s, 6 * s, (1.3 + rest(i * 5, 3) * 0.35) * s, '#a9c6a4'); });
    reihe(W, kam * s * 0.18, 1.9 * s, 2 * s, function (x, i) {
      const r = (0.62 + rest(i * 3, 4) * 0.13) * s, y = boden - 1.45 * s - rest(i * 7, 5) * 0.08 * s;
      box(c, x - 0.07 * s, y, 0.14 * s, 1.0 * s, '#6d5a45');
      oval(c, x, y, r, r * 1.15, rest(i, 3) ? '#6f9e70' : '#5f9066');
      oval(c, x - r * 0.3, y - r * 0.35, r * 0.6, r * 0.55, 'rgba(255,255,230,0.12)');
    });
    // Zelte, Tribüne mit Zuschauern, Fahnen
    reihe(W, kam * s * 0.35, 13 * s, 8 * s, function (x, i) {
      const u = boden - 0.55 * s;
      if (rest(i, 2) === 0) {
        box(c, x, u - 1.35 * s, 4.6 * s, 1.35 * s, '#8b7d72');
        for (let r = 0; r < 3; r++) for (let k = 0; k < 13; k++) {
          const px = x + (0.22 + k * 0.345 + (r % 2) * 0.12) * s, py = u - (1.08 - r * 0.36) * s;
          oval(c, px, py + 0.17 * s, 0.13 * s, 0.14 * s, ['#c8565f', '#4d6fa8', '#e0b04c', '#5f9a78', '#ece7dc', '#8a6aa8'][rest(k * 5 + r * 3 + i, 6)]);
          oval(c, px, py - 0.01 * s, 0.075 * s, 0.085 * s, '#e8bd98');
        }
        for (let r = 0; r < 3; r++) box(c, x, u - (0.72 - r * 0.36) * s, 4.6 * s, 0.07 * s, '#d8cfc0');
        for (let k = 0; k < 10; k++) { c.fillStyle = k % 2 ? '#fbf7ee' : '#2e5d50'; c.beginPath(); c.moveTo(x - 0.2 * s + k * 0.5 * s, u - 1.9 * s); c.lineTo(x - 0.2 * s + (k + 1) * 0.5 * s, u - 1.9 * s); c.lineTo(x - 0.2 * s + (k + 0.5) * 0.5 * s, u - 1.5 * s); c.fill(); }
        box(c, x - 0.25 * s, u - 2.02 * s, 5.1 * s, 0.14 * s, '#2e5d50');
        [0, 4.55].forEach(function (p) { box(c, x + p * s, u - 1.9 * s, 0.07 * s, 1.9 * s, '#efe9dc'); });
      } else {
        [0, 2.4].forEach(function (o, k) {
          const zx = x + o * s;
          box(c, zx, u - 0.95 * s, 1.9 * s, 0.95 * s, '#f6f2e8');
          c.fillStyle = k ? '#b8455a' : '#33578c'; c.beginPath(); c.moveTo(zx - 0.15 * s, u - 0.95 * s); c.lineTo(zx + 0.95 * s, u - 1.85 * s); c.lineTo(zx + 2.05 * s, u - 0.95 * s); c.fill();
          box(c, zx + 0.7 * s, u - 0.65 * s, 0.5 * s, 0.65 * s, '#cfc5b2');
          box(c, zx + 0.93 * s, u - 2.3 * s, 0.04 * s, 0.5 * s, '#777'); box(c, zx + 0.97 * s, u - 2.3 * s, 0.4 * s, 0.22 * s, '#e0b04c');
        });
      }
    });
    box(c, 0, boden - 0.62 * s, W, 0.2 * s, '#7fab6c');                        // Rasen hinten
    box(c, 0, boden - 0.45 * s, W, 0.45 * s, '#8bb873');
    reihe(W, kam * s * 0.7, 1.6 * s, s, function (x) {                          // weißer Zaun
      box(c, x, boden - 0.95 * s, 0.07 * s, 0.6 * s, '#f7f4ec');
      box(c, x, boden - 0.88 * s, 1.6 * s, 0.07 * s, '#f7f4ec');
      box(c, x, boden - 0.62 * s, 1.6 * s, 0.05 * s, '#e9e4d8');
    });
    const sand = c.createLinearGradient(0, boden - 0.4 * s, 0, H);
    sand.addColorStop(0, '#d9bd8e'); sand.addColorStop(0.35, '#e8cfa0'); sand.addColorStop(1, '#c9a873');
    box(c, 0, boden - 0.38 * s, W, H - boden + 0.38 * s, sand);
    reihe(W, kam * s, 0.47 * s, s, function (x, i) {                             // Körnung: so sieht man das Tempo
      for (let k = 0; k < 3; k++) {
        const r = rest(i * 37 + k * 53, 97) / 97, t = rest(i * 71 + k * 29, 89) / 89;
        oval(c, x + r * 0.4 * s, boden - 0.25 * s + t * (H - boden + 0.2 * s), (0.03 + r * 0.05) * s, 0.018 * s, k === 1 ? 'rgba(255,248,225,0.55)' : 'rgba(150,115,70,0.28)');
      }
    });
  }

  // Absprungfeld: Sind die Vorderhufe beim Tippen hier und hält man voll, wird nichts berührt.
  // Es gehört zum aktuellen Tempo und verschiebt sich mit ihm.
  function markierung(c, x1, x2, boden, s, aktiv, t) {
    const feld = function (rand, farbe) {
      c.fillStyle = farbe; c.beginPath();
      c.moveTo(x1 - rand + 0.12 * s, boden - 0.14 * s - rand); c.lineTo(x2 + rand + 0.12 * s, boden - 0.14 * s - rand);
      c.lineTo(x2 + rand - 0.12 * s, boden + 0.22 * s + rand); c.lineTo(x1 - rand - 0.12 * s, boden + 0.22 * s + rand); c.fill();
    };
    feld(3, 'rgba(255,255,255,0.9)');
    feld(0, aktiv ? '#f0b323' : '#f3d38a');
    if (aktiv) {
      const x = (x1 + x2) / 2, y = boden + 0.3 * s + Math.sin(t * 6) * 0.03 * s;
      c.fillStyle = '#f0b323'; c.strokeStyle = '#7a5410'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 0.18 * s, y + 0.22 * s); c.lineTo(x - 0.18 * s, y + 0.22 * s); c.closePath(); c.fill(); c.stroke();
    }
  }

  function linie(c, x, boden, s, text) {                                       // Start- und Zielfahnen
    box(c, x - 0.05 * s, boden - 0.2 * s, 0.1 * s, 0.46 * s, '#fff');
    [[-0.22, 0], [0.24, 1]].forEach(function (p) {
      const y = boden + p[0] * s;
      box(c, x - 0.04 * s, y - 2.2 * s, 0.08 * s, 2.2 * s, '#f4f1ea');
      c.fillStyle = p[1] ? '#c0303c' : '#2a4d86'; c.fillRect(x + 0.04 * s, y - 2.2 * s, 0.85 * s, 0.5 * s);
    });
    c.fillStyle = '#fff'; c.font = '700 ' + Math.round(0.28 * s) + 'px system-ui, sans-serif'; c.textAlign = 'center';
    c.fillText(text, x + 0.46 * s, boden - 1.93 * s);
  }

  // Was das Pferd gerade tut, aus dem Regelstand abgeleitet. vor = Sekunden seit dem letzten Rechenschritt.
  function pose(st, R, t, vor) {
    const lauf = st.modus === 'galopp' ? st.v : st.modus === 'vorbei' ? R.WERTE.tempoMin : st.modus === 'zurueck' ? -R.WERTE.tempoZurueck : 0;
    const p = { x: st.x + lauf * vor, t: t, art: 'galopp', phase: rest(st.phase + lauf * vor / R.WERTE.schritt, 1), y: 0 };
    if (st.modus === 'sprung') {
      const s = st.sprung, b = R.bahn(s.v, s.dauer), tau = Math.max(0, Math.min(b.T, s.t + vor));
      p.art = 'sprung'; p.tau = tau; p.T = b.T; p.x = s.x0 + s.v * (s.t + vor);
      p.y = R.hoehe(b, tau);
      p.vy = (R.hoehe(b, tau + 0.02) - R.hoehe(b, tau - 0.02)) / 0.04;
    } else if (st.modus === 'stopp') p.art = 'steht';
    return p;
  }

  // Ein Bild des Ritts. st = Regelstand, paar = { pferd, reiterin }, unten = Platz für die Knöpfe in Pixeln.
  function zeichnen(c, W, H, st, bild, paar, R, dt, vor, unten) {
    bild.zeit += dt;
    const v = st.sprung ? st.sprung.v : st.v;
    bild.breite += (breite(R, v) - bild.breite) * Math.min(1, dt * 2.5);
    let s = massstab(W, H, bild.breite);
    // Der Boden liegt über den Knöpfen: Hindernisse und Absprungfeld verschwinden nie dahinter.
    const boden = H - Math.max(H * 0.2, (unten || 0) + 0.55 * s);
    s = Math.min(s, boden / 4.9);          // auch der höchste Sprung bleibt im Bild
    const P = pose(st, R, bild.zeit, vor || 0);
    const kam = P.x - W * LINKS / s;
    const sx = function (x) { return (x - kam) * s; };
    bild.sicht = { boden: boden, s: s, kam: kam };
    hintergrund(c, W, H, boden, s, kam);
    const stufe = st.stufe;
    linie(c, sx(4), boden, s, 'START');
    linie(c, sx(stufe.ziel), boden, s, 'ZIEL');
    const voll = R.bahn(v, Infinity);
    stufe.hindernisse.forEach(function (h, i) {
      if (i < st.nr) return;
      const f = R.fenster(h, voll);
      if (!f) return;
      const x1 = sx(f[0] + R.WERTE.hufe), x2 = sx(f[1] + R.WERTE.hufe);
      if (x2 > -200 && x1 < W + 200) markierung(c, x1, x2, boden, s, i === st.nr, bild.zeit);
    });
    // Hindernisse liegen ganz hinter dem Pferd, damit man jede Berührung sieht.
    stufe.hindernisse.forEach(function (h, i) {
      const x = sx(h.x); if (x < -3 * s || x > W + 3 * s) return;
      if (st.gefallen[i] && bild.fiel[i] === undefined) bild.fiel[i] = bild.zeit;
      c.save(); c.translate(x, boden); c.scale(s, s);
      wurzel.Hindernisse.zeichnen(c, h, st.gefallen[i], st.gefallen[i] ? bild.zeit - bild.fiel[i] : 0);
      c.restore();
    });
    bild.tiefe += ((st.modus === 'vorbei' ? 1 : 0) - bild.tiefe) * Math.min(1, dt * 6);
    const px = sx(P.x), tief = bild.tiefe * 0.6 * s;
    const sk = 1 - Math.min(0.5, P.y * 0.3);
    oval(c, px, boden + tief + 0.05 * s, 1.15 * s * sk, 0.13 * s * sk, 'rgba(90,60,30,0.28)');
    // Staub hinter den Hufen
    if (st.modus !== 'sprung' && st.modus !== 'stopp' && !st.ende) for (let i = 0; i < 5; i++) {
      const a = rest(bild.zeit * 2.2 + i * 0.2, 1), richt = st.modus === 'zurueck' ? -1 : 1;
      oval(c, px - richt * (0.8 + a * 1.3) * s, boden + tief - (0.05 + a * 0.25) * s, (0.08 + a * 0.17) * s, (0.06 + a * 0.12) * s, 'rgba(225,200,150,' + (0.55 * (1 - a)).toFixed(2) + ')');
    }
    c.save();
    c.translate(px, boden + tief);
    c.scale(st.modus === 'zurueck' ? -s : s, s);
    wurzel.Pferd.zeichnen(c, paar.pferd, paar.reiterin, P);
    c.restore();
    if (st.modus === 'stopp') {
      c.fillStyle = '#7a2638'; c.font = '800 ' + Math.round(0.8 * s) + 'px system-ui, sans-serif'; c.textAlign = 'center';
      c.fillText('!', px + 1.35 * s, boden - 2.7 * s);
    }
    reihe(W, kam * s * 1.35, 6.5 * s, s, function (x) {                          // Grasbüschel ganz vorn
      c.strokeStyle = '#6f9b55'; c.lineWidth = Math.max(2, 0.05 * s); c.lineCap = 'round';
      for (let k = 0; k < 7; k++) { c.beginPath(); c.moveTo(x + k * 0.09 * s, H + 4); c.quadraticCurveTo(x + k * 0.09 * s, H - 0.18 * s, x + (k * 0.11 - 0.12) * s, H - (0.25 + rest(k * 3, 4) * 0.07) * s); c.stroke(); }
    });
    return P;
  }

  // Vorschau: Paar im Galopp auf der Stelle (Startbild) oder stehend (kleine Auswahlbilder).
  function vorschau(c, W, H, paar, t, steht) {
    const s = Math.min(W / 3.6, H / 3.35);
    c.clearRect(0, 0, W, H);
    const boden = H - (H - 3.1 * s) / 2 - 0.12 * s;
    oval(c, W / 2, boden + 0.03 * s, 1.25 * s, 0.13 * s, 'rgba(90,60,30,0.22)');
    c.save(); c.translate(W / 2 + 0.03 * s, boden); c.scale(s, s);
    wurzel.Pferd.zeichnen(c, paar.pferd, paar.reiterin, { art: steht ? 'steht' : 'galopp', phase: rest(t * 1.45, 1), t: steht ? 0 : t });
    c.restore();
  }

  wurzel.Bild = { neu: neu, zeichnen: zeichnen, vorschau: vorschau, pose: pose };
})(this);
