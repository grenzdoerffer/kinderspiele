// Zeichnung vom Galopprennen: Seitenansicht, feste Sichtweite, kein Zoom. Liest nur den Zustand der Regeln.
// Drei Ebenen: Bahn, Geländer, Blumenhecke, Zielpfosten, Pferde 1,0 | Buschreihe 0,55 | Landschaft etwa 0,30.
(function (wurzel) {
  'use strict';
  const D = wurzel.RennDaten, B = wurzel.RennBilder;
  const SICHT = 20;            // sichtbare Meter
  const ICH_BEI = 0.45;        // Nase des eigenen Pferds bei diesem Teil der Breite
  const MITTE = 0.55;
  const TRIBUENE = 0.9156;     // Mitte der Tribüne, Anteil der Gesamtbreite der Landschaft
  const SPRUNGWEITE = 6.6;     // Meter je Galoppsprung (16 Bilder)
  const VERSATZ = [0, 0.31, 0.63, 0.19, 0.81, 0.47];   // damit die Pferde nicht im Gleichschritt laufen
  const STAND = 5;             // Bild an der Startlinie (Hufe am Boden)

  // Maße für eine Fenstergröße
  function masse(W, H) {
    const s = W / SICHT, u = s / 60;
    const hz = Math.round(Math.max(H * 0.42, H - 380 * u));   // Unterkante der Landschaft
    const bahn = Math.min(33 * u, (H - hz - 130 * u) / 5);    // Abstand der Bahnen
    return { W: W, H: H, s: s, u: u, hz: hz, bahn: bahn, erste: hz + 104 * u };
  }

  // Startstelle der Landschaft so, dass bei fester Geschwindigkeit am Ziel die Tribüne in der Bildmitte steht.
  function landschaft(M, laenge) {
    const kachel = 1920 * M.hz / 525, ganz = kachel * 10, ziel = laenge - ICH_BEI * SICHT;
    const fern = 0.30;
    const start = TRIBUENE * ganz - M.W / 2 - (ziel - (-ICH_BEI * SICHT)) * M.s * fern;
    return { fern: fern, kachel: kachel, ganz: ganz, start: start, kam0: -ICH_BEI * SICHT };
  }

  const rund = function (a, n) { return ((a % n) + n) % n; };

  // Ein endlos wiederholtes Bild; "ueber" schließt die Naht.
  function reihe(c, img, weg, y, b, h, W) {
    if (!img) return;
    for (let x = -rund(weg, b); x < W; x += b) c.drawImage(img, x, y, b + 1, h);
  }

  function hintergrund(c, M, L, kam) {
    const U = B.umgebung();
    const weg = rund(L.start + (kam - L.kam0) * M.s * L.fern, L.ganz);
    let i = Math.floor(weg / L.kachel), x = i * L.kachel - weg;
    for (; x < M.W; x += L.kachel, i++) {
      const n = (i % 10) + 1, img = U['renn-landschaft-' + (n < 10 ? '0' : '') + n];
      if (img) c.drawImage(img, x, 0, L.kachel + 1, M.hz);
    }
    const bu = U['renn-buesche'], u = M.u;
    if (bu) { const b = bu.naturalWidth * 0.4 * u, h = bu.naturalHeight * 0.4 * u; reihe(c, bu, kam * M.s * MITTE, M.hz + 16 * u - h, b, h, M.W); }
  }

  // Geländer: Pfosten alle 5 m, darüber der Holm
  function gelaender(c, M, kam, y, hoch) {
    const s = M.s, u = M.u, dick = Math.max(3, 0.07 * s);
    c.fillStyle = '#d6dcde';
    for (let i = Math.floor(kam / 5); i <= (kam + SICHT) / 5 + 1; i++) c.fillRect((i * 5 - kam) * s, y - hoch, Math.max(3, 4 * u), hoch);
    c.fillStyle = '#f6f8f8'; c.fillRect(0, y - hoch - dick, M.W, dick);
    c.fillStyle = '#bec6ca'; c.fillRect(0, y - hoch - 1, M.W, 2);
  }

  function bahnBoden(c, M, kam, laenge) {
    const U = B.umgebung(), u = M.u, s = M.s;
    const ra = U['renn-rasen'];
    if (ra) { const h = M.H - M.hz, b = ra.naturalWidth * h / ra.naturalHeight; reihe(c, ra, kam * s, M.hz, b, h, M.W); }
    const bl = U['renn-blumen'];
    if (bl) { const b = bl.naturalWidth * 0.36 * u, h = bl.naturalHeight * 0.36 * u; reihe(c, bl, kam * s, M.hz - 38 * u, b, h, M.W); }
    gelaender(c, M, kam, M.hz + 62 * u, 58 * u);
    // Ziellinie (und Startlinie) auf dem Boden
    [0, laenge].forEach(function (x) {
      const zx = (x - kam) * s;
      if (zx < -220 * u || zx > M.W + 220 * u) return;
      c.fillStyle = x ? '#f8f8f5' : 'rgba(248,248,245,0.7)';
      c.beginPath();
      c.moveTo(zx + 30 * u, M.hz + 64 * u); c.lineTo(zx + 42 * u, M.hz + 64 * u);
      c.lineTo(zx - 68 * u, M.H); c.lineTo(zx - 84 * u, M.H); c.closePath(); c.fill();
    });
  }
  function zielpfosten(c, M, kam, laenge) {
    const zi = B.umgebung()['renn-zielpfosten'], u = M.u, zx = (laenge - kam) * M.s;
    if (!zi) return;
    const b = zi.naturalWidth * 0.55 * u, h = zi.naturalHeight * 0.55 * u;
    if (zx + 36 * u + b / 2 < 0 || zx + 36 * u - b / 2 > M.W) return;
    c.drawImage(zi, zx + 36 * u - b / 2, M.hz + 72 * u - h, b, h);
  }

  const lage = wurzel.Renn.lage;

  function bildNr(nr, x) {
    if (x <= 0) return STAND;
    return Math.floor(rund(STAND / D.bilder + x / SPRUNGWEITE + VERSATZ[nr] * Math.min(1, x / 8), 1) * D.bilder) % D.bilder;
  }

  // Luftstreifen hinter dem Pferd davor, in dessen Windschatten man läuft
  function streifen(c, M, x, y, t) {
    const s = M.s;
    c.lineCap = 'round'; c.lineWidth = Math.max(2, 0.05 * s);
    for (let i = 0; i < 7; i++) {
      const phase = rund(t * 2.2 + i * 0.37, 1);
      const xa = x - phase * 2.6 * s, ya = y - (0.35 + (i * 0.29) % 1.6) * s;
      c.strokeStyle = 'rgba(255,255,255,' + (0.75 * (1 - phase)).toFixed(3) + ')';
      c.beginPath(); c.moveTo(xa, ya); c.lineTo(xa - (0.5 + (i % 3) * 0.25) * s, ya); c.stroke();
    }
    c.lineCap = 'butt';
  }

  // Pfeil über einer Reiterin: golden = du, blau = das andere Gerät
  function pfeil(c, M, f, uhr, farbe, rand) {
    const s = M.s, mx = f.x + 0.70 * f.b, my = Math.max(14 * M.u + 4, f.y - 0.06 * s + 0.05 * s * Math.sin(uhr * 5));
    const g = 0.26 * s;
    c.lineJoin = 'round';
    c.beginPath(); c.moveTo(mx - g, my - 1.3 * g); c.lineTo(mx + g, my - 1.3 * g); c.lineTo(mx, my); c.closePath();
    c.fillStyle = farbe; c.fill();
    c.strokeStyle = rand; c.lineWidth = Math.max(2, 0.05 * s); c.stroke();
  }

  // st: Zustand, rest: Zeit seit dem letzten Rechenschritt, uhr: laufende Zeit für Effekte
  // versatz (nur zu zweit): je Pferd { x, l }, kleine Verschiebung, die weich verschwindet
  function zeichnen(c, M, L, st, rest, uhr, versatz) {
    const laenge = wurzel.Renn.WERTE.laenge, s = M.s;
    const xs = st.pferde.map(function (p) { return p.x + p.v * rest + (versatz ? versatz[p.nr].x : 0); });
    const kam = xs[st.ich] - ICH_BEI * SICHT;
    c.imageSmoothingQuality = 'high';
    hintergrund(c, M, L, kam);
    bahnBoden(c, M, kam, laenge);
    zielpfosten(c, M, kam, laenge);
    const boegen = B.pferde();
    let ich = null, anderes = null;
    const reihenfolge = st.pferde.map(function (p) { return { p: p, l: lage(p) + (versatz ? versatz[p.nr].l : 0) }; }).sort(function (a, b) { return a.l - b.l; });
    reihenfolge.forEach(function (e) {
      const p = e.p, bo = boegen && boegen[p.nr];
      if (!bo) return;
      const gross = 0.92 + 0.032 * e.l;
      const nx = (xs[p.nr] - kam) * s, g = M.erste + e.l * M.bahn;
      const massstab = s / D.pixelJeMeter * gross;
      const b = D.zelle[0] * massstab, h = D.zelle[1] * massstab;
      const x = nx - bo.pferd.nase * massstab, y = g - bo.pferd.boden * massstab;
      if (p.nr === st.ich) ich = { x: x, y: y, b: b, h: h, nx: nx, g: g };
      else if (p.mensch) anderes = { x: x, y: y, b: b, h: h, nx: nx, g: g };
      if (x > M.W || x + b < 0) return;
      c.fillStyle = 'rgba(20,48,30,0.45)';
      c.beginPath(); c.ellipse(nx - bo.pferd.nase * massstab * 0.5, g, 1.75 * s * gross, 0.15 * s * gross, 0, 0, Math.PI * 2); c.fill();
      const i = bildNr(p.nr, xs[p.nr]);
      c.drawImage(bo.cv, (i % D.spalten) * bo.zb, Math.floor(i / D.spalten) * bo.zh, bo.zb, bo.zh, x, y, b, h);
    });
    // Windschatten sichtbar machen
    if (st.wind && ich) streifen(c, M, ich.nx + 0.3 * s, ich.g, uhr);
    if (anderes) pfeil(c, M, anderes, uhr, '#4fb4ff', '#123a5c');
    if (ich) pfeil(c, M, ich, uhr, '#ffc828', '#5a3c14');
    gelaender(c, M, kam, M.H - 28 * M.u, 56 * M.u);
    return { kam: kam, ich: ich };
  }

  wurzel.RennBild = { masse: masse, landschaft: landschaft, zeichnen: zeichnen, lage: lage, SICHT: SICHT, ICH_BEI: ICH_BEI, SPRUNGWEITE: SPRUNGWEITE };
})(this);
