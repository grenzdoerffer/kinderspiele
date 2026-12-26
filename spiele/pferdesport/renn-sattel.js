// Galopprennen aus der Jockeyperspektive: zweite Zeichnung neben renn-bild.js (Seitenansicht), gleiche Aufrufe, dieselben Regeln.
// Lädt seine Bilder selbst: Landschaft und Boden des gewählten Orts, die fünf anderen Pferde von hinten, den eigenen Pferdekopf.
// Neuer Ort: Eintrag in ORT und in ORTE (renn-daten.js), Bilder renn-sattel-fern_<ort>, -<boden>1 (nah) und -<boden>4 (fern).
(function (wurzel) {
  'use strict';
  const D = wurzel.RennDaten, R = wurzel.Renn, V = '?v=9.1';
  const BAHN = 1.55, SPRUNGWEITE = 6.6, HOCH = 2.35;       // Bahnbreite, Meter je Galoppsprung, Augenhöhe
  const LINKS = -1.6, RECHTS = 5 * BAHN + 1.6;             // Geländer
  const WEISS = ['#fbfcfa', '#b9c2bd', '#e9eeea', '#f4f6f4'];
  // cut = Anteil der Landschaft über dem Horizont, boden = Bildname, farbe = Boden in der Ferne, zaun = Holm oben, Unterkante, zweiter Holm, Pfosten
  const ORT = {
    park: { cut: 655 / 832, boden: 'gras', farbe: '#5a8a3a', baum: ['renn-sattel-baum0', 'renn-sattel-baum1'], hecke: 'renn-sattel-busch', huerde: 'renn-huerde-reisig', zaun: WEISS },
    turnier: { cut: 1, boden: 'gras', farbe: '#5a8a3a', baum: ['renn-sattel-baum1', 'renn-sattel-baum0'], hecke: 'renn-sattel-busch', huerde: 'renn-huerde-hecke', zaun: WEISS },
    strand: { cut: 1, boden: 'strand', farbe: '#d9ba8c', baum: ['ritt-gras', 'ritt-gras'], hecke: 'ritt-gras', huerde: 'renn-huerde-reisig', zaun: ['#a97a4e', '#7d5735', '#97693f', '#8d623c'] },
    winter: { cut: 1, boden: 'winter', farbe: '#e2e9f3', baum: ['ritt-tanne', 'ritt-tanne'], hecke: '', huerde: 'renn-huerde-winter', zaun: ['#8a6040', '#5f402a', '#7a5437', '#6d4a30'] }
  };
  // Eigener Pferdekopf: dunkler und heller Ton des Fells (der Bildbogen zeigt einen Braunen)
  const FELL = {
    dunkelbrauner: [[5, 3, 2], [0.66, 0.42, 0.31]], rappe: [[5, 5, 6], [0.36, 0.36, 0.38]], schimmel: [[105, 105, 106], [1.25, 1.24, 1.21]],
    fuchs: [[12, 4, 2], [2.0, 0.95, 0.45]], palomino: [[40, 26, 12], [2.1, 1.5, 0.8]]
  };
  // Hindernisrennen: Hürde so hoch und so dick (m). ZEIG: Der goldene Streifen liegt so weit hinter dem besten Absprung, dass er
  // genau dann unter dem eigenen Pferd verschwindet, wenn man drücken soll.
  const HUERDE = { hoch: 1.2, tief: 0.6 }, ZEIG = 2.6;
  let nick = 0, nickUhr = 0;
  let bild = {}, boegen = null, kopf = null, ort = 'park', nummer = 0;

  const rund = function (a, n) { return ((a % n) + n) % n; };
  const rgb = function (f) { return 'rgb(' + f.join(',') + ')'; };
  function laden(name) {
    return new Promise(function (gut, schlecht) {
      const b = new Image();
      b.onload = function () { gut(b); };
      b.onerror = function () { schlecht(new Error(name)); };
      b.src = 'bilder/' + name + '.webp' + V;
    });
  }
  function flaeche(b, h) { const cv = document.createElement('canvas'); cv.width = b; cv.height = h; return cv; }
  function kopie(b) { const cv = flaeche(b.naturalWidth, b.naturalHeight); cv.getContext('2d').drawImage(b, 0, 0); return cv; }

  // Pferd von hinten, darüber das Trikot (Graustufen mal Farbe)
  function gegner(pferd, trikot, farbe) {
    const cv = kopie(pferd), t = kopie(trikot), g = t.getContext('2d');
    g.globalCompositeOperation = 'multiply'; g.fillStyle = rgb(farbe); g.fillRect(0, 0, t.width, t.height);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(trikot, 0, 0);
    cv.getContext('2d').drawImage(t, 0, 0); t.width = 0;
    return cv;
  }
  // Fell (Mitte) und Ärmel (außen) des eigenen Bildbogens umfärben, in Streifen, damit wenig Speicher gebraucht wird
  function kopfFaerben(b, pferd, farbe) {
    const cv = kopie(b), c = cv.getContext('2d'), fell = FELL[pferd], zb = cv.width / 3, STREIFEN = 160;
    const stufe = function (a, e, x) { const t = Math.max(0, Math.min(1, (x - a) / (e - a))); return t * t * (3 - 2 * t); };
    for (let y = 0; y < cv.height; y += STREIFEN) {
      const d = c.getImageData(0, y, cv.width, Math.min(STREIFEN, cv.height - y)), p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        if (!p[i + 3]) continue;
        const r = p[i], g = p[i + 1], bl = p[i + 2], m = Math.max(r, 3), x = Math.abs(((i / 4) % cv.width % zb) / zb - 0.5);
        if (x < 0.21) {
          if (!fell || r <= bl) continue;
          const l = 0.35 * r + 0.45 * g + 0.2 * bl, s = stufe(0.10, 0.38, (r - bl) / m) * stufe(10, 33, l);
          for (let k = 0; k < 3; k++) p[i + k] += (fell[0][k] + fell[1][k] * l - p[i + k]) * s;
        } else {
          const s = stufe(0.3, 0.55, (r - g) / m), h = Math.min(1.25, 0.2 + 1.05 * r / 230);
          if (s) for (let k = 0; k < 3; k++) p[i + k] += (farbe[k] * h - p[i + k]) * s;
        }
      }
      c.putImageData(d, 0, y);
    }
    return cv;
  }

  function freigeben() {
    nummer++;
    if (boegen) boegen.forEach(function (b) { if (b) b.cv.width = 0; });
    Object.keys(bild).forEach(function (n) { bild[n].width = 0; });
    if (kopf) kopf.cv.width = 0;
    boegen = null; kopf = null; bild = {};
  }
  // paare wie in renn-bilder.js, ich = Platz des eigenen Pferds darin
  function bereit(paare, neuerOrt, ich, mitHuerden) {
    const nr = ++nummer, O = ORT[neuerOrt] || ORT.park, F = 'renn-sattel-fern_' + (ORT[neuerOrt] ? neuerOrt : 'park');
    const brauche = [F, 'renn-sattel-' + O.boden + '1', 'renn-sattel-' + O.boden + '4'].concat(O.baum, O.hecke || [], mitHuerden ? O.huerde : []);
    Object.keys(bild).forEach(function (n) { if (brauche.indexOf(n) < 0) { bild[n].width = 0; delete bild[n]; } });
    if (boegen) boegen.forEach(function (b) { if (b) b.cv.width = 0; });
    boegen = null;
    const pruefe = function () { if (nr !== nummer) throw new Error('überholt'); };
    let trikot = null;
    let kette = Promise.all(brauche.filter(function (n, i) { return !bild[n] && brauche.indexOf(n) === i; }).map(function (n) {
      return laden(n).then(function (b) { if (nr === nummer) bild[n] = kopie(b); });
    })).then(function () { return laden('renn-hinten-trikot'); }).then(function (b) { pruefe(); trikot = b; });
    const neu = [];
    paare.forEach(function (paar, i) {
      kette = kette.then(function () {
        if (i === ich) { neu[i] = null; return; }
        return laden('renn-hinten-' + paar.pferd.id).then(function (b) { pruefe(); neu[i] = { cv: gegner(b, trikot, paar.trikot.farbe), paar: paar }; });
      });
    });
    const eigen = paare[ich], marke = eigen.pferd.id + '/' + eigen.trikot.id;
    return kette.then(function () {
      if (kopf && kopf.marke === marke) return;
      return laden('ritt-sicht').then(function (b) { pruefe(); if (kopf) kopf.cv.width = 0; kopf = { cv: kopfFaerben(b, eigen.pferd.id, eigen.trikot.farbe), marke: marke }; });
    }).then(function () { pruefe(); boegen = neu; ort = ORT[neuerOrt] ? neuerOrt : 'park'; }, function (e) {
      neu.forEach(function (b) { if (b) b.cv.width = 0; });
      throw e;
    });
  }

  function masse(W, H) { return { W: W, H: H, s: W / 20 }; }

  let seite = 0;                                             // eigene Stelle quer zur Bahn in m
  function zeichnen(c, M, L, st, rest, uhr, versatz) {
    const O = ORT[ort], W = M.W, H = M.H, laenge = R.WERTE.laenge, me = st.pferde[st.ich];
    if (!boegen || !kopf) return { ich: null };
    const quer = function (p) { return R.lage(p) + (versatz ? versatz[p.nr].l : 0); };
    const vorn = function (p) { return p.x + p.v * rest + (versatz ? versatz[p.nr].x : 0); };
    seite = quer(me) * BAHN;
    const mx = vorn(me), ph = rund(mx / SPRUNGWEITE, 1), gang = Math.min(1, me.v / 8);
    const kam = mx - 1.2, F = W * 0.62, flug = R.hoehe(st, me, mx), wipp = flug ? 0 : Math.sin(ph * 6.283) * gang;
    // Im Sprung steigt das Auge mit, der Blick geht erst hoch, dann hinunter; ein gestreiftes Hindernis rüttelt.
    const steil = R.hoehe(st, me, mx + 0.5) - R.hoehe(st, me, mx - 0.5), dt = Math.max(0, Math.min(0.05, uhr - nickUhr));
    nickUhr = uhr; nick += (steil - nick) * Math.min(1, dt * 11);
    const sp = me.sprung, weg = sp && sp.drueber && (sp.wie === 'gestreift' || sp.wie === 'rumpler') ? mx - st.huerden[sp.nr] : -1;
    const wack = weg >= 0 ? Math.sin(weg * 5) * Math.exp(-weg / 2.2) * (sp.wie === 'rumpler' ? 1.5 : 1) : 0;
    const hoch = HOCH + wipp * 0.07 + flug * 0.95, hz = H * 0.36 + wipp * H * 0.008 + nick * H * 0.2 + wack * H * 0.025;
    const neig = me.w < 1 ? (me.bahn - me.von) * Math.sin(me.w * 3.14) * 0.022 : 0;
    c.imageSmoothingQuality = 'low';
    c.save(); c.translate(W / 2, hz); c.rotate(-neig); c.scale(1.05, 1.05); c.translate(-W / 2, -hz);
    // Landschaft
    const f = bild['renn-sattel-fern_' + ort], hc = f.height * O.cut, fb = Math.max(W * 1.25, (hz + 30) * f.width / hc);
    c.drawImage(f, (W - fb) / 2 - (seite - 3.9) * 4, hz - fb * hc / f.width, fb, fb * f.height / f.width);
    // Boden: Zeile für Zeile in die Tiefe
    c.fillStyle = O.farbe; c.fillRect(-50, hz - 1, W + 100, H - hz + 60);
    for (let y = hz + 2; y < H + 30;) {
      const s = y - hz < 90 ? 1.5 : 3, z = F * hoch / (y - hz), b = W * 1.1 * z / F, nah = b < 23, m = nah ? 24 : 96;
      if (z < 70 && b < m) {
        const g = bild['renn-sattel-' + O.boden + (nah ? '1' : '4')], px = 1536 / m, v = rund(kam + z, 16) * 64, s0 = rund(seite - b / 2 + 500 * m, m) * px, sb = b * px;
        if (s0 + sb <= 1536) c.drawImage(g, s0, v, sb, 1, -W * 0.05, y, W * 1.1, s + 0.6);
        else {
          const t = (1536 - s0) / sb;
          c.drawImage(g, s0, v, 1536 - s0, 1, -W * 0.05, y, W * 1.1 * t + 1, s + 0.6);
          c.drawImage(g, 0, v, sb * (1 - t), 1, -W * 0.05 + W * 1.1 * t, y, W * 1.1 * (1 - t), s + 0.6);
        }
      }
      y += s;
    }
    const X = function (x, z) { return W / 2 + (x - seite) * F / z; }, Y = function (h, z) { return hz + (hoch - h) * F / z; };
    const aussen = [], innen = [], neben = [null, null];
    for (let i = Math.floor(kam / 22); i < (kam + 170) / 22; i++) {
      const z = i * 22 - kam, q = rund(i * 7, 5);
      if (z > 1) { aussen.push([z, 0, LINKS - 9 - q * 2.4, i & 1, 7.5 + q * 0.6]); aussen.push([z + 9, 0, RECHTS + 10 + rund(i * 11, 6) * 2, (i >> 1) & 1, 8 + rund(i, 3)]); }
    }
    if (O.hecke) for (let i = Math.floor(kam / 9); i < (kam + 95) / 9; i++) { const z = i * 9 - kam; if (z > 0.9) { aussen.push([z, 1, LINKS - 3.1]); aussen.push([z, 1, RECHTS + 3.1]); } }
    const ziel = laenge - kam;
    if (ziel > 0.8 && ziel < 260) innen.push([ziel, null]);
    st.pferde.forEach(function (p) {
      if (p.nr === st.ich) return;
      const x = vorn(p), z = x - 2.3 - kam, l = quer(p) * BAHN;
      if (z > 0.7) innen.push([z, p, l, x]);
      else if (x > mx - 6) neben[l < seite ? 0 : 1] = p;                    // läuft neben oder knapp hinter mir
    });
    const fern = function (a, b) { return b[0] - a[0]; };
    aussen.sort(fern); innen.sort(fern);
    aussen.forEach(function (e) {
      const k = F / e[0];
      if (e[1]) { const b = 4.4 * k; c.drawImage(bild[O.hecke], X(e[2], e[0]) - b / 2, Y(0, e[0]) - b * 0.42, b, b * 0.43); return; }
      const im = bild[O.baum[e[3]]], q = im.width / im.height, h = e[4] * k * (q > 1.5 ? 0.24 : q < 0.8 ? 1.15 : 1);
      c.globalAlpha = Math.max(0, Math.min(1, (175 - e[0]) / 40));
      c.drawImage(im, X(e[2], e[0]) - h * q / 2, Y(0, e[0]) - h * 0.96, h * q, h);
      c.globalAlpha = 1;
    });
    // Geländer links und rechts
    [LINKS, RECHTS].forEach(function (x) {
      [[1.18, 1.05, 0], [1.05, 1.0, 1], [0.62, 0.56, 2]].forEach(function (g) {
        c.fillStyle = O.zaun[g[2]]; c.beginPath();
        c.moveTo(X(x, 1.1), Y(g[0], 1.1)); c.lineTo(X(x, 170), Y(g[0], 170)); c.lineTo(X(x, 170), Y(g[1], 170)); c.lineTo(X(x, 1.1), Y(g[1], 1.1)); c.fill();
      });
      c.fillStyle = O.zaun[3];
      for (let i = Math.ceil((kam + 1.1) / 4); i * 4 - kam < 110; i++) { const z = i * 4 - kam, w = Math.max(0.8, 0.07 * F / z); c.fillRect(X(x, z) - w / 2, Y(1.1, z), w, 1.1 * F / z); }
    });
    const naechste = R.naechste(st, me);
    if (naechste && !me.sprung && st.stufe !== 'schwer') streifen(c, X, Y, naechste.x - R.SPRUNG.VOR + ZEIG - kam, R.HUERDEN[st.stufe], R.lage(me) * BAHN, st.stufe === 'leicht');
    st.huerden.forEach(function (h) { const z = h - kam; if (z > 0.55 && z < 170) innen.push([z, h]); });
    innen.sort(fern);
    // Hürden, Ziel und Pferde, von hinten nach vorn
    innen.forEach(function (e) {
      const z = e[0], k = F / z, p = e[1];
      if (typeof p === 'number') { huerde(c, bild[O.huerde], X, Y, z); return; }
      if (!p) { zielbogen(c, X(LINKS, z), X(RECHTS, z), Y(5.2, z), Y(4, z), Y(0, z), Math.max(2, Y(0, Math.max(0.8, z - 0.9)) - Y(0, z)), Math.max(2, 0.22 * k)); return; }
      const im = boegen[p.nr].cv, zb = im.width / 6, zh = im.height / 2, sprung = R.hoehe(st, p, e[3]), i = sprung ? 2 : p.x <= 0 ? 0 : Math.floor(rund(e[3] / SPRUNGWEITE + p.nr * 0.37, 1) * 12);
      const h = 2.62 * k, b = h * zb / zh, x = X(e[2], z), y = Y(sprung, z) - (sprung ? 0 : 1) * Math.abs(Math.sin(e[3] / SPRUNGWEITE * 6.283 + p.nr)) * 0.05 * k * Math.min(1, p.v / 8);
      c.globalAlpha = Math.min(1, (z - 0.7) / 1.1);
      c.fillStyle = 'rgba(16,36,18,0.38)'; c.beginPath(); c.ellipse(x, Y(0, z), 0.62 * k, 0.13 * k, 0, 0, 7); c.fill();
      c.drawImage(im, (i % 6) * zb, Math.floor(i / 6) * zh, zb, zh, x - b / 2, y - h, b, h);
      if (p.mensch) pfeil(c, x, y - h - 0.1 * k, Math.max(9, 0.2 * k), uhr);
      c.globalAlpha = 1;
    });
    if (st.wind) {                                           // Windschatten: Luftstreifen ziehen vorbei
      c.lineCap = 'round'; c.lineWidth = 2.5;
      for (let i = 0; i < 14; i++) {
        const q = rund(uhr * 1.7 + i * 0.618, 1), a = i * 2.4, r0 = W * (0.1 + 0.45 * q), r1 = r0 + 50 * q + 10;
        c.strokeStyle = 'rgba(255,255,255,' + (q * (1 - q)).toFixed(2) + ')';
        c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * r0, hz + Math.sin(a) * r0 * 0.6); c.lineTo(W / 2 + Math.cos(a) * r1, hz + Math.sin(a) * r1 * 0.6); c.stroke();
      }
      c.lineCap = 'butt';
    }
    c.restore();
    // Eigener Pferdekopf
    const s = kopf.cv, zb = s.width / 3, zh = s.height / 4, i = flug ? (steil > 0.12 ? 1 : steil > -0.12 ? 3 : 2) : me.v > 0.2 ? Math.floor(ph * 12) : 1, sh = Math.min(W * 0.47, H * 0.72) * (1 + nick * 0.22);
    c.drawImage(s, (i % 3) * zb, Math.floor(i / 3) * zh + 1, zb, zh - 1, -W * 0.01 + neig * W * 0.6, H - sh + 4 + Math.max(0, -nick) * H * 0.1, W * 1.02, sh);
    // Wer neben mir läuft, ist nicht zu sehen: Punkt in der Trikotfarbe am Rand
    neben.forEach(function (p, j) {
      if (!p) return;
      const x = j ? W - 34 : 34, y = H * 0.5;
      c.fillStyle = rgb(boegen[p.nr].paar.trikot.farbe); c.strokeStyle = p.mensch ? '#4fb4ff' : '#fff'; c.lineWidth = p.mensch ? 5 : 3;
      c.beginPath(); c.arc(x, y, 22, 0, 7); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,0,0.55)'; c.lineWidth = 2; const r = j ? 1 : -1;
      c.beginPath(); c.moveTo(x + 11 * r, y); c.lineTo(x - 7 * r, y - 10); c.lineTo(x - 7 * r, y + 10); c.closePath(); c.stroke(); c.fill();
    });
    return { kam: kam, ich: { quer: seite }, vor: innen.length, neben: neben, flug: flug };
  }
  function huerde(c, im, X, Y, z) {
    [z + HUERDE.tief, z].forEach(function (q, i) {
      if (q < 0.5) return;
      const l = X(LINKS, q), o = Y(HUERDE.hoch, q);
      c.drawImage(im, l, o, X(RECHTS, q) - l, Y(0, q) - o);
      if (!i) { c.fillStyle = 'rgba(10,14,8,0.35)'; c.fillRect(l, o + (Y(0, q) - o) * 0.12, X(RECHTS, q) - l, (Y(0, q) - o) * 0.88); }
    });
  }
  // Goldener Streifen auf der eigenen Bahn: hell = perfekt, blass (nur Leicht) = gut
  function streifen(c, X, Y, z, S, quer, breit) {
    const feld = function (weit, farbe) {
      const a = Math.max(1, z - weit), b = z + weit;
      if (b < 1.2 || a > 90) return;
      c.fillStyle = farbe; c.beginPath();
      c.moveTo(X(quer - 1.5, a), Y(0, a)); c.lineTo(X(quer + 1.5, a), Y(0, a)); c.lineTo(X(quer + 1.5, b), Y(0, b)); c.lineTo(X(quer - 1.5, b), Y(0, b)); c.fill();
    };
    if (breit) feld(S.gut, 'rgba(255,214,90,0.38)');
    feld(S.perfekt, 'rgba(255,196,20,0.9)');
  }
  function zielbogen(c, l, r, o, u, boden, tief, w) {
    for (let i = 0; i < 12; i++) { c.fillStyle = i & 1 ? '#222' : '#f8f8f2'; c.fillRect(l + (r - l) * i / 12, boden, (r - l) / 12 + 0.5, tief); }
    c.fillStyle = '#f8f8f2'; c.fillRect(l - w, o, w, boden - o); c.fillRect(r, o, w, boden - o);
    c.fillStyle = '#8b1f38'; c.fillRect(l - w, o, r - l + 2 * w, u - o);
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + Math.max(4, (u - o) * 0.78) + 'px system-ui, sans-serif';
    c.fillText('ZIEL', (l + r) / 2, (o + u) / 2);
  }
  function pfeil(c, x, y, g, uhr) {                          // blau = das andere Gerät
    y += Math.sin(uhr * 5) * g * 0.2;
    c.beginPath(); c.moveTo(x - g, y - 1.3 * g); c.lineTo(x + g, y - 1.3 * g); c.lineTo(x, y); c.closePath();
    c.fillStyle = '#4fb4ff'; c.fill(); c.strokeStyle = '#123a5c'; c.lineWidth = Math.max(2, g * 0.2); c.stroke();
  }

  wurzel.RennSattel = { masse: masse, landschaft: function () { return null; }, zeichnen: zeichnen, bereit: bereit, freigeben: freigeben, SPRUNGWEITE: SPRUNGWEITE,
    geladen: function () { return Object.keys(bild).concat(kopf ? ['kopf'] : [], boegen ? ['pferde'] : []); } };
})(this);
