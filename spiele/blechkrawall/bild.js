// Zeichnung: Hintergrund, Roboter aus starren Einzelteilen, Funken, Schrauben, Rauch.
// Liest nur den Zustand der Regeln, ändert dort nichts. Die Teile sind
// Bilder und hängen an den Gelenkpunkten der Regeln (siehe "strecke").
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
    const fx = k => k - WELT.l, fy = k => WELT.o - k;
    // Gemaltes Trockendock, leicht abgedunkelt, damit die Roboter davor gut zu sehen sind
    c.imageSmoothingQuality = 'high';
    c.drawImage(bilder.dock, 0, 0, WELT.r - WELT.l, WELT.o - WELT.u);
    c.fillStyle = 'rgba(6,24,30,0.18)'; c.fillRect(0, 0, WELT.r - WELT.l, WELT.o - WELT.u);
    // Poller am Rand des Kampffelds
    for (const x of [-W / 2 - 16, W / 2 + 16]) {
      c.fillStyle = '#101c22'; c.fillRect(fx(x - 9), fy(30), 18, 30);
      c.fillStyle = '#a8752c'; c.fillRect(fx(x - 11), fy(36), 22, 8);
    }
  }

  // ---- Grundformen ----
  function kreis(x, y, r, farbe, rand, dicke) {
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = farbe; g.fill();
    if (rand) { g.strokeStyle = rand; g.lineWidth = dicke || 2; g.stroke(); }
  }
  // ---- Roboter ----
  function zeichneRoboter(f, i) {
    const R = BK.ROBOTER[f.art], sk = BK.Posen.skelett(R, f.pose);
    const zittern = (f.aktion === 'getroffen' && f.t < 0.1) ? Math.sin(uhr * 140) * 3.5 : 0;
    const P = p => ({ x: p.x * m, y: -p.y * m });   // um den Fußpunkt, nach rechts schauend
    // Schatten
    const s = Math.max(0.45, 1 - f.y / 320);
    g.fillStyle = 'rgba(5,15,18,0.38)';
    g.beginPath(); g.ellipse(X(f.x), Y(0) + 2 * m, R.breite * 1.25 * m * s, 6 * m * s, 0, 0, TAU); g.fill();
    g.globalAlpha = f.schutz > 0 && Math.floor(uhr * 16) % 2 ? 0.8 : 1;
    g.save(); g.translate(X(f.x) + zittern * m, Y(f.y)); g.scale(f.richtung, 1); g.imageSmoothingQuality = 'high';
    if (R.bild === 'boje') boje(f, R, sk, P); else kran(f, R, sk, P);
    g.restore();
    g.globalAlpha = 1;
  }

  // ---- Bildteile ----
  // Jedes Teil hängt an seinen Gelenkpunkten (BK.TEILE, siehe teile.js). Gezeichnet wird nach rechts
  // schauend um den Fußpunkt des Roboters; zeichneRoboter spiegelt das Ganze.
  const VERSION = (document.currentScript && document.currentScript.src.split('?')[1]) || '';
  const bilder = {}, dunkel = {};
  let bereit = null;
  // Bricht die Verbindung kurz ab, wird jedes Bild noch bis zu dreimal geholt
  function lade(name, versuch) {
    const nr = versuch || 1;
    return new Promise((gut, schlecht) => {
      const b = new Image(); b.onload = () => { bilder[name] = b; gut(); };
      b.onerror = () => { if (nr > 3) schlecht(new Error(name)); else setTimeout(() => lade(name, nr + 1).then(gut, schlecht), 400 * nr); };
      b.src = 'bilder/' + name + '.webp?' + (VERSION || 'v') + (nr > 1 ? '&n=' + nr : '');
    });
  }
  function laden() {
    if (!bereit) bereit = Promise.all(Object.keys(BK.TEILE).concat('dock').map(n => lade(n))).then(() => {
      // Arm und Bein auf der abgewandten Seite: dieselben Bilder, abgedunkelt
      for (const n in BK.TEILE) {
        const b = bilder[n], c = document.createElement('canvas'); c.width = b.naturalWidth; c.height = b.naturalHeight;
        const z = c.getContext('2d'); z.drawImage(b, 0, 0);
        z.globalCompositeOperation = 'source-atop'; z.fillStyle = 'rgba(8,30,40,0.46)'; z.fillRect(0, 0, c.width, c.height);
        dunkel[n] = c;
      }
      welt = null;
    });
    bereit.catch(() => { bereit = null; });   // beim nächsten Versuch neu laden
    return bereit;
  }

  // Teil zwischen zwei Gelenken: die Länge folgt den Gelenken, die Breite (in Welteinheiten) bleibt.
  function strecke(name, a, b, breit, hinten) {
    const T = BK.TEILE[name], vx = T.q[0] - T.p[0], vy = T.q[1] - T.p[1], l = Math.hypot(vx, vy);
    g.save(); g.translate(a.x, a.y); g.rotate(Math.atan2(b.y - a.y, b.x - a.x));
    g.scale(Math.max(0.5, Math.hypot(b.x - a.x, b.y - a.y)) / l, breit * m / T.b);
    g.rotate(-Math.atan2(vy, vx)); g.translate(-T.p[0], -T.p[1]);
    g.drawImage((hinten ? dunkel : bilder)[name], 0, 0); g.restore();
  }
  // Teil an einem Punkt, gedreht, mit fester Breite
  function setze(name, a, winkel, breit, hinten, danach) {
    const T = BK.TEILE[name], k = breit * m / T.b;
    g.save(); g.translate(a.x, a.y); g.rotate(winkel); g.scale(k, k); g.translate(-T.p[0], -T.p[1]);
    g.drawImage((hinten ? dunkel : bilder)[name], 0, 0);
    if (danach) danach(T);
    g.restore();
  }
  const winkel = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  const benommen = f => f.aktion === 'sitzen' || (f.aktion === 'getroffen' && f.t < 0.18);
  function zugekniffen(x, y, r, dick, farbe) {
    g.strokeStyle = farbe; g.lineWidth = dick; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(x - r * 0.6, y - r * 0.6); g.lineTo(x + r * 0.5, y); g.lineTo(x - r * 0.6, y + r * 0.6); g.stroke();
  }

  function boje(f, R, sk, P) {
    const bein = (b, hinten) => {
      const a = P(b.start), n = P(b.knick), e = P(b.ende);
      strecke('bo-feder', a, n, 15, hinten); strecke('bo-feder', n, e, 15, hinten);
      const kipp = f.y > 0 || f.aktion === 'tritt' ? Math.max(-0.7, Math.min(0.5, -(b.ende.y - R.fuss * 0.5) * 0.012)) : 0;
      setze('bo-stiefel', { x: e.x, y: e.y - 15 * m }, kipp, 29, hinten);
    };
    const rohr = (a, b, hinten) => {
      for (const [d, c] of hinten ? [[8, '#0f1f27'], [5.5, '#43545d']] : [[8, '#1c2a31'], [5.5, '#8495a0'], [2, '#c9d6dd']]) {
        g.strokeStyle = c; g.lineWidth = d * m; g.lineCap = 'round'; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
      }
    };
    const arm = (b, hinten) => {
      const a = P(b.start), n = P(b.knick), e = P(b.ende);
      rohr(a, n, hinten); rohr(n, e, hinten);
      kreis(n.x, n.y, 5 * m, hinten ? '#33434b' : '#5d6d77', '#1c2a31', 1.2 * m);
      const w = winkel(n, e), T = BK.TEILE['bo-handschuh'], k = 35 / T.b;
      setze('bo-handschuh', { x: e.x - Math.cos(w) * 18 * m, y: e.y - Math.sin(w) * 18 * m }, w, T.b * k, hinten);
    };
    arm(sk.hArm, true); bein(sk.hBein, true); bein(sk.vBein, false);
    // Rumpf: die Boje, wird beim Ducken flacher und breiter
    const mitte = P({ x: (sk.huefte.x + sk.schulter.x) / 2, y: (sk.huefte.y + sk.schulter.y) / 2 + 3 });
    const hoch = Math.min(1, sk.stauchen + 0.06), T = BK.TEILE['bo-rumpf'], k = R.rumpfR * 2.04 * m / T.h;
    g.save(); g.translate(mitte.x, mitte.y); g.rotate(sk.neigung); g.scale(k * (1 + (1 - hoch) * 0.45), k * hoch);
    g.drawImage(bilder['bo-rumpf'], -T.p[0], -T.p[1]); g.restore();
    // Kopf
    const kp = P(sk.kopf);
    setze('bo-kopf', kp, sk.kopfKipp, 38, false, t => {
      if (f.akku <= 0) { g.fillStyle = 'rgba(20,50,35,0.8)'; g.beginPath(); g.arc(t.lampe[0], t.lampe[1], 27, 0, TAU); g.fill(); }
      if (benommen(f)) {
        g.fillStyle = '#efe2cd'; g.beginPath(); g.ellipse(t.auge[0], t.auge[1], 43, 57, 0, 0, TAU); g.fill();
        zugekniffen(t.auge[0] + 3, t.auge[1], 40, 13, '#23303a');
      }
    });
    if (f.akku > 0) {
      const w = sk.kopfKipp, x = kp.x + (Math.cos(w) * -11 + Math.sin(w) * 27) * m, y = kp.y + (Math.sin(w) * -11 - Math.cos(w) * 27) * m;
      const lg = g.createRadialGradient(x, y, 1, x, y, 15 * m);
      lg.addColorStop(0, 'rgba(120,255,150,0.5)'); lg.addColorStop(1, 'rgba(120,255,150,0)');
      g.fillStyle = lg; g.beginPath(); g.arc(x, y, 15 * m, 0, TAU); g.fill();
    }
    arm(sk.vArm, false);
  }

  function kran(f, R, sk, P) {
    const bein = (b, hinten) => {
      const a = P(b.start), n = P(b.knick), e = P(b.ende);
      strecke('kralle-unterschenkel', n, e, 21, hinten);
      const kipp = f.y > 0 || f.aktion === 'tritt' ? Math.max(-0.7, Math.min(0.5, -(b.ende.y - R.fuss * 0.5) * 0.008)) : 0;
      setze('kralle-fuss', { x: e.x, y: e.y - 12 * m }, kipp, 42, hinten);
      strecke('kralle-oberschenkel', a, n, 24, hinten);
    };
    bein(sk.hBein, true);
    // Gegengewichts-Arm
    const ha = sk.hArm, he = P(ha.ende);
    strecke('kralle-oberarm', P(ha.start), P(ha.knick), 13, true); strecke('kralle-unterarm', P(ha.knick), he, 12, true);
    setze('kralle-gewicht', he, 0, 22, true);
    bein(sk.vBein, false);
    // Hals, Rumpf, Kopf
    const h = P(sk.huefte), s = P(sk.schulter), kp = P(sk.kopf);
    g.strokeStyle = '#2a2622'; g.lineWidth = 10 * m; g.lineCap = 'round'; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(kp.x, kp.y); g.stroke();
    strecke('kralle-rumpf', s, h, 37, false);
    setze('kralle-kopf', kp, sk.kopfKipp, 37, false, t => {
      if (f.akku <= 0) { g.fillStyle = 'rgba(40,25,20,0.75)'; g.beginPath(); g.arc(t.lampe[0], t.lampe[1], 20, 0, TAU); g.fill(); }
      if (benommen(f)) {
        g.fillStyle = f.akku > 0 ? '#58c9d6' : '#39636b'; g.save(); g.translate(t.auge[0], t.auge[1]); g.rotate(0.08); g.fillRect(-43, -52, 88, 96); g.restore();
        zugekniffen(t.auge[0] - 19, t.auge[1] + 2, 19, 9, '#1c2a31'); zugekniffen(t.auge[0] + 24, t.auge[1] + 6, 19, 9, '#1c2a31');
      }
    });
    // langer Greifarm
    const va = sk.vArm, a = P(va.start), n = P(va.knick), e = P(va.ende);
    strecke('kralle-oberarm', a, n, 22, false); strecke('kralle-unterarm', n, e, 20, false);
    setze('kralle-greifer', { x: e.x - Math.cos(winkel(n, e)) * 3 * m, y: e.y - Math.sin(winkel(n, e)) * 3 * m }, winkel(n, e), 37, false);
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

  BK.Bild = { laden: laden, bereit: () => !!bilder.dock && !!dunkel['bo-kopf'], groesse: groesse, zeichne: zeichne, ereignis: ereignis, leeren: leeren, figurAuf: figurAuf, sicht: () => ({ X: X, Y: Y, m: m }) };
})(typeof window !== 'undefined' ? window : globalThis);
