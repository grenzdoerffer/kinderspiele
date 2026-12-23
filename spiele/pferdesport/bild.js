// Turnierplatz: Hintergrund und Sand (Bilder), weißer Zaun, Markierungen, Hindernisse, Staub und das Paar.
(function (wurzel) {
  'use strict';
  const PI = Math.PI;
  const M = wurzel.Masse, G = wurzel.Geometrie, B = wurzel.Bilder, Hind = wurzel.Hindernisse;
  const LINKS = 0.15;          // so weit links im Bild läuft das Pferd
  const BLENDE = 0.08;         // Überblendung beim Wechsel der Bewegung
  const GLEITEN = 0.2;         // so lange gleicht der Körper einen Versatz zwischen zwei Bewegungen aus
  const VORBEI = 0.85;         // so viel weiter vorn läuft das Pferd beim Vorbeireiten
  const SICHT = 15.5;          // sichtbare Strecke in Metern, immer gleich
  const FERNE = 0.15;          // so langsam zieht die Landschaft hinter dem Zaun vorbei (Sand, Zaun, Hindernisse = 1)
  const SCHRAEG = 0.8;         // Schräge des Absprungfelds (Pixel seitlich je Pixel Höhe)
  const rest = function (x, n) { return ((x % n) + n) % n; };

  function neu() {
    return { zeit: 0, fiel: {}, tiefe: 0, kamera: null, versatz: 0, modus: 'galopp', zuletzt: null, blende: null, landung: null, koerper: null, gleit: null, staub: [], plan: null };
  }
  function massstab(W, H, meter) { return Math.min(H / 6.2, W / meter); }
  // Gerätepixel je Bildpixel, die höchstens gebraucht werden: danach werden die Pferdebilder verkleinert.
  function bedarf(W, H, dpr) { return massstab(W, H, SICHT) * dpr / M.pixelJeMeter; }

  function oval(c, x, y, a, b, farbe) { c.fillStyle = farbe; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 2 * PI); c.fill(); }
  function box(c, x, y, b, h, farbe) { c.fillStyle = farbe; c.fillRect(x, y, b, h); }

  // Seitlich endloses Bild: Höhe "hoch" ab "oben", um "weg" Pixel verschoben.
  function endlos(c, bild, W, oben, hoch, weg) {
    const b = bild.naturalWidth * hoch / bild.naturalHeight;
    for (let x = -rest(weg, b); x < W; x += b) c.drawImage(bild, x, oben, b + 0.7, hoch);
  }

  function hintergrund(c, W, H, boden, s, kam) {
    const horizont = boden - 0.56 * s;
    box(c, 0, 0, W, H, '#dcc49b');
    if (!B.fest.hintergrund) return;
    endlos(c, B.fest.hintergrund, W, 0, horizont, kam * s * FERNE);
    endlos(c, B.fest.sand, W, horizont - 1, H - horizont + 1, kam * s);
    const zaun = kam, pfosten = function (y1, y2) {                       // weißer Zaun
      for (let k = Math.floor(zaun / 2) - 1; (k * 2 - zaun) * s < W + s; k++) {
        const x = (k * 2 - zaun) * s;
        box(c, x, y1, 0.092 * s, y2 - y1, '#f6f3ee'); box(c, x + 0.07 * s, y1, 0.022 * s, y2 - y1, '#d0c8be');
      }
    };
    box(c, 0, boden - 0.46 * s, W, 0.07 * s, 'rgba(70,55,35,0.16)');
    pfosten(boden - 1.14 * s, boden - 0.45 * s);
    [1.05, 0.79].forEach(function (h) {
      box(c, 0, boden - h * s, W, 0.08 * s, '#f8f5f0'); box(c, 0, boden - (h - 0.075) * s, W, 0.022 * s, '#cdc4b9');
    });
  }

  // Absprungfeld, wie aufgemalt und fest am Boden. An der Linie der Hufe (y = boden) reicht es genau von x1 bis x2,
  // der helle Streifen in der Mitte (xm +- halb) ist "Perfekt". naechstes = kräftig, sonst blass; an = Marke liegt drin.
  function markierung(c, x1, x2, xm, halb, boden, s, naechstes, an, t) {
    const oben = boden - 0.18 * s, unten = boden + 0.34 * s, o = (boden - oben) * SCHRAEG, u = (unten - boden) * SCHRAEG;
    const feld = function (a, b) {
      c.beginPath(); c.moveTo(a + o, oben); c.lineTo(b + o, oben); c.lineTo(b - u, unten); c.lineTo(a - u, unten); c.closePath();
    };
    const puls = an ? 0.5 + 0.5 * Math.sin(t * 9) : 0;
    c.save();
    c.globalAlpha = naechstes ? 1 : 0.45;
    feld(x1, x2);
    c.fillStyle = an ? 'rgba(255,214,40,' + (0.86 + 0.12 * puls).toFixed(3) + ')' : 'rgba(250,184,30,0.62)'; c.fill();
    feld(xm - halb, xm + halb);
    c.fillStyle = an ? '#fff4b8' : 'rgba(226,120,12,0.85)'; c.fill();
    c.strokeStyle = '#fffaf0'; c.lineWidth = Math.max(1.5, 0.03 * s); c.stroke();
    feld(x1, x2);
    c.strokeStyle = an ? '#ffffff' : 'rgba(255,250,235,0.85)'; c.lineWidth = Math.max(2, (an ? 0.09 : 0.04) * s); c.stroke();
    c.strokeStyle = 'rgba(140,92,0,0.6)'; c.lineWidth = Math.max(1, 0.018 * s); c.stroke();
    c.restore();
  }

  // Kleine goldene Marke auf dem Sand unter den Vorderhufen: dieser Punkt zählt beim Absprung. x = Spitze.
  function marke(c, x, boden, s, an) {
    const g = (an ? 1.2 : 1) * s;
    c.save(); c.lineJoin = 'round';
    c.beginPath(); c.moveTo(x, boden + 0.02 * s); c.lineTo(x + 0.17 * g, boden + 0.02 * s + 0.27 * g); c.lineTo(x - 0.17 * g, boden + 0.02 * s + 0.27 * g); c.closePath();
    c.fillStyle = '#ffc61a'; c.strokeStyle = '#6b4300'; c.lineWidth = Math.max(2, 0.045 * s); c.stroke(); c.fill();
    c.beginPath(); c.moveTo(x, boden + 0.07 * s); c.lineTo(x + 0.045 * g, boden + 0.02 * s + 0.2 * g); c.lineTo(x - 0.045 * g, boden + 0.02 * s + 0.2 * g); c.closePath();
    c.fillStyle = '#fff6cf'; c.fill();
    c.restore();
  }

  // Die ruhige Kamera: ein Maßstab und eine Bodenlinie, neu berechnet nur bei anderer Fenstergröße.
  function kamera(bild, W, H, unten) {
    const k = bild.kamera;
    if (k && k.W === W && k.H === H && k.unten === unten) return k;
    let s = massstab(W, H, SICHT);
    // Der Boden liegt über den Knöpfen: Hindernisse und Absprungfeld verschwinden nie dahinter.
    const boden = H - Math.max(H * 0.2, (unten || 0) + 0.55 * s);
    s = Math.min(s, boden / 4.5);          // auch der höchste Sprung bleibt im Bild
    return (bild.kamera = { W: W, H: H, unten: unten, s: s, boden: boden });
  }

  function linie(c, x, boden, s, text) {                                       // Start- und Zielfahnen
    if (x < -2 * s || x > c.canvas.width) return;
    box(c, x - 0.04 * s, boden - 0.1 * s, 0.08 * s, 0.4 * s, 'rgba(255,255,255,0.85)');
    [[-0.12, 0], [0.36, 1]].forEach(function (p) {
      const y = boden + p[0] * s;
      box(c, x - 0.035 * s, y - 2.1 * s, 0.07 * s, 2.1 * s, '#f6f3ee');
      c.fillStyle = p[1] ? '#9c2436' : '#1f3f73'; c.fillRect(x + 0.035 * s, y - 2.1 * s, 0.95 * s, 0.48 * s);
    });
    c.fillStyle = '#fff'; c.font = '700 ' + Math.round(0.28 * s) + 'px system-ui, sans-serif'; c.textAlign = 'center';
    c.fillText(text, x + 0.51 * s, boden - 1.62 * s);
  }

  // Was das Pferd gerade tut, aus dem Regelstand abgeleitet. vor = Sekunden seit dem letzten Rechenschritt.
  function pose(st, R, t, vor) {
    const lauf = st.modus === 'galopp' ? st.v : st.modus === 'vorbei' ? R.WERTE.tempoMin : 0;
    const p = { x: st.x + lauf * vor, t: t, art: 'galopp', phase: rest(st.phase + lauf * vor / R.WERTE.schritt, 1), y: 0 };
    if (st.modus === 'sprung') {
      const s = st.sprung, b = R.bahn(s.v, s.dauer), tau = Math.max(0, Math.min(b.T, s.t + vor));
      p.art = 'sprung'; p.tau = tau; p.T = b.T; p.x = s.x0 + s.v * (s.t + vor);
      p.y = R.hoehe(b, tau);
    } else if (st.modus === 'stopp') p.art = 'steht';
    return p;
  }

  // Ein Bild aus den Bögen zeichnen. X = Pferdemitte in Pixeln, Y = Höhe, auf die die Zeile l.ankerY kommt.
  // f.dx, f.dy = Ausgleich in Zellenpixeln.
  function figur(c, f, X, Y, sk, alpha) {
    const paar = B.paar(); if (!paar) return;
    const bo = paar.boegen[f.mo], l = f.lage;
    c.globalAlpha = alpha;
    c.drawImage(bo.cv, (f.i % bo.spalten) * bo.zb, Math.floor(f.i / bo.spalten) * bo.zh, bo.zb, bo.zh,
      X + (f.dx - l.ankerX) * sk, Y + (f.dy - l.ankerY) * sk, M.zelle[0] * sk, M.zelle[1] * sk);
    c.globalAlpha = 1;
  }

  // Damit das Pferd beim Wechsel der Bewegung nicht hüpft: Liegt der Körper (Fellmitte) im neuen Bild höher oder
  // tiefer als im zuletzt gezeigten, läuft der Unterschied in GLEITEN Sekunden weg. Seitlich gibt es nichts
  // auszugleichen, dort liegt jedes Bild schon richtig (geometrie.js).
  function angleichen(bild, f) {
    const y = M.bewegungen[f.mo].koerper[f.i][1] - f.lage.ankerY;
    if (bild.koerper && bild.koerper.mo !== f.mo) bild.gleit = { y: bild.koerper.y - y, t: bild.zeit };
    f.dx = 0; f.dy = 0;
    if (bild.gleit) {
      const q = (bild.zeit - bild.gleit.t) / GLEITEN;
      if (q >= 1) bild.gleit = null;
      else f.dy = bild.gleit.y * (1 - q * q * (3 - 2 * q));
    }
    bild.koerper = { mo: f.mo, y: y + f.dy };
  }

  // Ein Bild des Ritts. st = Regelstand, unten = Platz für die Knöpfe in Pixeln.
  function zeichnen(c, W, H, st, bild, R, dt, vor, unten) {
    bild.zeit += dt;
    const k = kamera(bild, W, H, unten), s = k.s, boden = k.boden;
    const P = pose(st, R, bild.zeit, vor || 0);

    // Wechsel der Bewegung
    if (st.modus !== bild.modus) {
      if (bild.modus === 'sprung') { bild.landung = { t: bild.zeit }; bild.staub.push({ x: P.x + 0.45, t: bild.zeit, n: 9 }); }
      if (st.modus !== 'galopp') bild.landung = null;
      if (st.modus === 'sprung') bild.staub.push({ x: P.x - 0.55, t: bild.zeit, n: 8 });
      if (st.modus === 'stopp') { bild.stoppX = P.x; bild.staub.push({ x: P.x + 0.6, t: bild.zeit, n: 7 }); }
      if (st.modus === 'galopp' && (bild.modus === 'zurueck' || bild.modus === 'stopp')) bild.versatz = -st.phase;
      bild.modus = st.modus;
    }
    // Die Landung läuft, während das Pferd schon weitergaloppiert. Danach geht der Galopp mit Bild 8 weiter.
    if (bild.landung && bild.zeit - bild.landung.t >= M.landungZeit) {
      bild.versatz = M.weiterBild / M.bewegungen.galopp.bilder - st.phase; bild.landung = null;
      P.landete = true;
    }
    P.landung = !!bild.landung;
    P.phase = rest(P.phase + bild.versatz, 1);

    // Verweigern: erst stehen, dann kurz ausblenden und am neuen Anlauf wieder einblenden (nie rückwärts laufen).
    let pferdX = P.x, schleier = 0;
    if (st.modus === 'zurueck') {
      const h = st.stufe.hindernisse[st.nr], davor = st.stufe.hindernisse[st.nr - 1];
      const ab = Math.max(h.x - R.WERTE.anlauf, davor ? davor.x + davor.w / 2 + 1.5 : 0);
      const ein = 0.3;                                                       // Sekunden aus- und wieder einblenden
      pferdX = st.t < ein ? st.x + R.WERTE.tempoZurueck * st.t : ab;
      schleier = st.t < ein ? st.t / ein : Math.max(0, 1 - (st.t - ein) / ein);
    }

    const kam = pferdX - W * LINKS / s;
    const sx = function (x) { return (x - kam) * s; };
    bild.sicht = { boden: boden, s: s, kam: kam };
    hintergrund(c, W, H, boden, s, kam);
    const stufe = st.stufe;
    linie(c, sx(4), boden, s, 'START');
    linie(c, sx(stufe.ziel), boden, s, 'ZIEL');
    const vorderhufe = P.x + R.WERTE.hufe;          // derselbe Punkt zählt in den Regeln
    let drin = false;
    stufe.hindernisse.forEach(function (h, i) {
      if (i < st.nr) return;
      const f = R.feld(h);
      if (!f) return;
      const x1 = sx(f.von), x2 = sx(f.bis);
      if (x2 < -200 || x1 > W + 200) return;
      const an = i === st.nr && st.modus === 'galopp' && vorderhufe >= f.von && vorderhufe <= f.bis;
      if (an) drin = true;
      markierung(c, x1, x2, sx(f.mitte), R.WERTE.perfektStreifen * s, boden, s, i === st.nr, an, bild.zeit);
    });
    bild.drin = drin;

    const nah = stufe.hindernisse.map(function (h, i) { return { h: h, i: i, x: sx(h.x) }; })
      .filter(function (e) { return e.x > -3 * s && e.x < W + 3 * s && B.fest.sand; });
    const imBild = function (e, fn) { c.save(); c.translate(e.x, boden); c.scale(s, s); fn(e.h, e.i); c.restore(); };
    nah.forEach(function (e) { imBild(e, function (h) { Hind.boden(c, h); Hind.staender(c, h, true, B.fest); }); });

    // Das Pferd
    let f;
    if (st.modus === 'sprung') {
      const sb = G.sprungBild(P.tau / P.T);
      f = { mo: 'sprung', i: sb.bild, lage: G.lage('sprung', sb.bild, sb.u) };
    } else if (st.modus === 'stopp' || st.modus === 'zurueck') {       // am neuen Anlauf steht es, bis es losgaloppiert
      const n = M.bewegungen.stopp.bilder, u = st.modus === 'stopp' ? Math.min(n - 1, st.t / (R.WERTE.haltZeit * 0.85) * n) : n - 1, i = Math.floor(u);
      f = { mo: 'stopp', i: i, lage: G.lage('stopp', i, u) };
    } else if (bild.landung) {
      const n = M.bewegungen.landung.bilder, i = Math.min(n - 1, Math.floor((bild.zeit - bild.landung.t) / M.landungZeit * n));
      f = { mo: 'landung', i: i, lage: G.lage('landung', i) };
    } else {
      const i = Math.floor(P.phase * M.bewegungen.galopp.bilder) % M.bewegungen.galopp.bilder;
      f = { mo: 'galopp', i: i, lage: G.lage('galopp', i) };
    }
    if (st.modus === 'zurueck' && st.t >= 0.3) { bild.koerper = null; bild.gleit = null; bild.blende = null; }   // neuer Anlauf, verdeckt
    angleichen(bild, f);

    // Was man sieht, passt zur Wertung: Saubere Sprünge bleiben im Bild von selbst über der Stange.
    // Bei einem Abwurf berührt ein Huf sie sichtbar, und erst dann fällt sie.
    if (st.modus === 'sprung') {
      const sp = st.sprung, schluessel = sp.x0 + '/' + sp.dauer;
      if (!bild.plan || bild.plan.schluessel !== schluessel) {
        const nr = bild.plan && bild.plan.x0 === sp.x0 ? bild.plan.nr : st.nr, h = stufe.hindernisse[nr];
        bild.plan = { schluessel: schluessel, x0: sp.x0, nr: nr, p: h ? G.abwurfPlan(R, h, sp.x0, sp.v, sp.dauer) : null };
      }
    } else if (bild.plan && !st.gefallen[bild.plan.nr]) bild.plan = null;
    const plan = bild.plan && bild.plan.p;
    let senken = 0;
    if (plan && st.modus === 'sprung') {
      const q = Math.max(0, 1 - Math.abs(P.tau - plan.t) / 0.38);
      senken = Math.min(P.y, plan.senken * q * q * (3 - 2 * q));
    }

    // Beim Verweigern bleibt das Pferd sichtbar vor dem Hindernis stehen.
    let zurueck = 0;
    if (st.modus === 'stopp') zurueck = 0.55 * Math.min(1, st.t / 0.25);
    else if (st.modus === 'zurueck' && st.t < 0.3) zurueck = 0.55;

    bild.tiefe += ((st.modus === 'vorbei' ? 1 : 0) - bild.tiefe) * Math.min(1, dt * 5);
    const px = sx(st.modus === 'zurueck' ? pferdX - zurueck : P.x - zurueck), grund = boden + bild.tiefe * VORBEI * s;
    const sk = s / M.pixelJeMeter;
    const paarZeichnen = function () {
      const klein = 1 - Math.min(0.5, P.y * 0.3);
      oval(c, px, grund + 0.02 * s, 1.1 * s * klein, 0.1 * s * klein, 'rgba(95,68,38,0.3)');
      const Y = grund - (P.y - senken) * s;
      let alpha = 1;
      if (bild.zuletzt && bild.zuletzt.mo !== f.mo) bild.blende = { f: bild.zuletzt, t: bild.zeit };
      bild.zuletzt = f;
      if (bild.blende) {
        const q = (bild.zeit - bild.blende.t) / BLENDE;
        if (q >= 1) bild.blende = null;
        else { figur(c, bild.blende.f, px, Y, sk, 1); alpha = Math.max(0.15, q); }
      }
      figur(c, f, px, Y, sk, alpha);
    };
    bild.pferd = { mo: f.mo, i: f.i, dx: f.dx, dy: f.dy, mitte: st.modus === 'zurueck' ? pferdX : P.x - zurueck, y: P.y - senken, senken: senken };

    const vorbei = bild.tiefe > 0.5;
    if (!vorbei) paarZeichnen();
    nah.forEach(function (e) {
      const geplant = bild.plan && bild.plan.nr === e.i && bild.plan.p;
      if (st.gefallen[e.i] && !bild.fiel[e.i] && !(geplant && st.modus === 'sprung' && P.tau < geplant.t)) {
        const paare = G.paare(e.h), nr = geplant ? geplant.paar : 0;
        const X = geplant ? geplant.X : paare[nr] - G.TIEFE_X / 2;
        bild.fiel[e.i] = { t: bild.zeit, paar: nr, x: X - e.h.x, heben: geplant ? geplant.heben : 0 };
      }
      const fiel = st.gefallen[e.i] ? bild.fiel[e.i] || null : null;
      imBild(e, function (h) {
        Hind.vorn(c, h, fiel && { paar: fiel.paar, seit: bild.zeit - fiel.t, heben: fiel.heben }, B.fest);
        Hind.staender(c, h, false, B.fest);
      });
      // Berührung deutlich zeigen: Funken an der Stange
      if (fiel && bild.zeit - fiel.t < 0.4) {
        const q = (bild.zeit - fiel.t) / 0.4, xb = G.paare(e.h)[fiel.paar] - e.h.x;
        const fx = e.x + fiel.x * s, fy = boden - (e.h.h + fiel.heben + Math.min(0, fiel.x - xb) * G.TIEFE_Y / G.TIEFE_X) * s;
        c.save(); c.globalAlpha = 1 - q; c.lineCap = 'round';
        for (let k = 0; k < 9; k++) {
          const w = k * 2 * PI / 9 + 0.3, r1 = (0.1 + 0.3 * q) * s, r2 = (0.24 + 0.4 * q) * s;
          c.strokeStyle = k % 2 ? '#fff6d0' : '#ffb000'; c.lineWidth = Math.max(2, 0.05 * s);
          c.beginPath(); c.moveTo(fx + Math.cos(w) * r1, fy + Math.sin(w) * r1); c.lineTo(fx + Math.cos(w) * r2, fy + Math.sin(w) * r2); c.stroke();
        }
        c.restore();
      }
    });
    if (vorbei) paarZeichnen();
    if (st.modus === 'galopp' || st.modus === 'sprung') marke(c, px + R.WERTE.hufe * s, boden, s, drin);

    // Staub bei Absprung, Landung und Bremsen
    bild.staub = bild.staub.filter(function (p) { return bild.zeit - p.t < 0.6; });
    bild.staub.forEach(function (p) {
      const q = (bild.zeit - p.t) / 0.6;
      for (let i = 0; i < p.n; i++) {
        const r = rest(i * 0.618, 1), x = sx(p.x) + (r - 0.5) * (0.5 + 1.5 * q) * s;
        oval(c, x, grund - (0.04 + rest(i * 0.37, 1) * 0.3 * q) * s, (0.07 + 0.17 * q) * s, (0.045 + 0.11 * q) * s, 'rgba(232,212,172,' + (0.6 * (1 - q)).toFixed(3) + ')');
      }
    });

    if (st.modus === 'stopp') {
      c.fillStyle = '#8c2f45'; c.strokeStyle = '#fff8e8'; c.lineWidth = 0.14 * s; c.lineJoin = 'round';
      c.font = '800 ' + Math.round(0.85 * s) + 'px system-ui, sans-serif'; c.textAlign = 'center';
      c.strokeText('!', px + 1.55 * s, boden - 2.2 * s); c.fillText('!', px + 1.55 * s, boden - 2.2 * s);
    }
    if (schleier > 0) box(c, 0, 0, W, H, 'rgba(247,240,224,' + Math.min(1, schleier).toFixed(3) + ')');
    return P;
  }

  // Jedes Bild einmal zeichnen, bevor der Ritt beginnt: so ruckelt nichts beim ersten Absprung.
  function aufwaermen(c) {
    Object.keys(B.fest).forEach(function (k) { c.drawImage(B.fest[k], 0, 0, 2, 2); });
    const p = B.paar();
    if (p) Object.keys(p.boegen).forEach(function (m) { c.drawImage(p.boegen[m].cv, 0, 0, 2, 2); });
  }

  wurzel.Bild = { neu: neu, zeichnen: zeichnen, pose: pose, bedarf: bedarf, aufwaermen: aufwaermen };
})(this);
