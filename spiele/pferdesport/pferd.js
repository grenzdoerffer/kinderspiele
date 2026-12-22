// Zeichnet Pferd und Reiterin von der Seite (Blick nach rechts). Maße in Metern, Boden bei y = 0, oben ist minus.
// Wird von späteren Disziplinen mitbenutzt: nur die "Haltung" (pose) sagt, was das Pferd gerade tut.
//   pose = { art: 'galopp'|'sprung'|'steht', phase: 0..1 (Galopp), u: 0..1 (Sprung), t: Sekunden }
(function (wurzel) {
  'use strict';
  const PI = Math.PI;

  function ton(hex, f) {                 // f < 0 dunkler, f > 0 heller
    const n = parseInt(hex.slice(1), 16), z = f < 0 ? 0 : 255, a = Math.abs(f);
    const m = function (w) { return Math.round(w + (z - w) * a); };
    return 'rgb(' + m(n >> 16) + ',' + m((n >> 8) & 255) + ',' + m(n & 255) + ')';
  }
  const misch = function (a, b, w) { return a + (b - a) * w; };
  const rund = function (w) { return w * w * (3 - 2 * w); };
  function stuetzen(u, liste) {          // Werte zwischen festen Punkten [u, ...werte] weich überblenden
    let i = 0;
    while (i < liste.length - 2 && u > liste[i + 1][0]) i++;
    const a = liste[i], b = liste[i + 1], w = rund(Math.max(0, Math.min(1, (u - a[0]) / (b[0] - a[0]))));
    return a.slice(1).map(function (v, k) { return misch(v, b[k + 1], w); });
  }

  // Gelenk eines zweiteiligen Beins: seite -1 knickt nach vorn (Vorderbein), +1 nach hinten (Hinterbein).
  function gelenk(wx, wy, fx, fy, a, b, seite) {
    let dx = fx - wx, dy = fy - wy, d = Math.hypot(dx, dy) || 0.001;
    const max = a + b - 0.002, min = Math.abs(a - b) + 0.05;
    if (d > max) { fx = wx + dx * max / d; fy = wy + dy * max / d; d = max; }
    if (d < min) { fx = wx + dx * min / d; fy = wy + dy * min / d; d = min; }
    const w = Math.atan2(fy - wy, fx - wx) + seite * Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))));
    return [wx + a * Math.cos(w), wy + a * Math.sin(w), fx, fy];
  }

  // Fußfolge im Galopp: hinten außen, hinten innen, vorn außen, vorn innen, dann Schwebephase.
  const AUFSETZEN = [0, 0.13, 0.30, 0.43];
  const DAUER = 0.30;
  function galoppFuss(phase, ab, weite, hoch) {
    const p = ((phase - ab) % 1 + 1) % 1;
    if (p < DAUER) return [weite - 2 * weite * (p / DAUER), 0];
    const q = (p - DAUER) / (1 - DAUER);
    return [-weite + 2 * weite * rund(q), -Math.sin(PI * q) * hoch];
  }

  function haltung(pose) {
    const vorn = { x: 0.56, y: -1.12 }, hinten = { x: -0.62, y: -1.22 };
    const h = { dy: 0, neig: 0, hals: 0, fuesse: [], reiter: 0.25, wehen: 0.6 };
    const ph = pose.phase || 0;
    const galopp = {
      dy: -0.07 * Math.sin(2 * PI * (ph - 0.55)), neig: 0.065 * Math.sin(2 * PI * (ph - 0.2)),
      fuesse: [
        [hinten.x + 0.0, galoppFuss(ph, AUFSETZEN[0], 0.52, 0.42)], [hinten.x + 0.0, galoppFuss(ph, AUFSETZEN[1], 0.52, 0.42)],
        [vorn.x + 0.04, galoppFuss(ph, AUFSETZEN[2], 0.50, 0.55)], [vorn.x + 0.04, galoppFuss(ph, AUFSETZEN[3], 0.50, 0.55)]
      ].map(function (f) { return [f[0] + f[1][0], f[1][1] - 0.09]; })
    };
    if (pose.art === 'steht') {
      h.fuesse = [[-0.55, -0.09], [-0.35, -0.09], [0.98, -0.09], [0.82, -0.09]];
      h.neig = -0.06; h.hals = -0.22; h.reiter = -0.05; h.wehen = 0.1;
      return h;
    }
    h.dy = galopp.dy; h.neig = galopp.neig; h.fuesse = galopp.fuesse;
    h.hals = 0.07 * Math.sin(2 * PI * (ph - 0.35));
    h.reiter = 0.3 + 0.08 * Math.sin(2 * PI * (ph - 0.1));
    if (pose.art === 'sprung') {
      const u = pose.u;
      const w = rund(Math.min(1, Math.min(u / 0.12, (1 - u) / 0.12)));
      const neig = stuetzen(u, [[0, -0.30], [0.2, -0.33], [0.5, -0.02], [0.8, 0.27], [1, 0.12]])[0];
      // Fußziele im Körper (vor dem Neigen): hinten x/y, vorn x/y
      const f = stuetzen(u, [
        [0, -0.95, -0.12, 0.98, -0.45], [0.25, -1.28, -0.38, 0.92, -0.80], [0.5, -1.15, -0.62, 0.95, -0.78],
        [0.75, -0.85, -0.55, 1.20, -0.35], [1, -0.25, -0.12, 0.98, -0.09]]);
      const kippen = function (x, y) { const c = Math.cos(neig), s = Math.sin(neig), ry = y + 1.2; return [x * c - ry * s, x * s + ry * c - 1.2]; };
      const sprungFuesse = [kippen(f[0] - 0.08, f[1]), kippen(f[0] + 0.1, f[1] + 0.03), kippen(f[2] - 0.06, f[3] - 0.04), kippen(f[2] + 0.1, f[3] + 0.02)];
      h.neig = misch(h.neig, neig, w); h.dy *= 1 - w;
      h.fuesse = h.fuesse.map(function (g, i) { return [misch(g[0], sprungFuesse[i][0], w), misch(g[1], sprungFuesse[i][1], w)]; });
      h.hals = misch(h.hals, stuetzen(u, [[0, 0], [0.45, 0.28], [1, -0.08]])[0], w);
      h.reiter = misch(h.reiter, stuetzen(u, [[0, 0.55], [0.45, 0.9], [0.8, 0.25], [1, 0.2]])[0], w);
      h.wehen = 1;
    }
    return h;
  }

  function strich(c, punkte, breiten, farbe) {       // Bein oder Arm: runde, sich verjüngende Stücke
    c.strokeStyle = farbe; c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 0; i < breiten.length; i++) {
      c.lineWidth = breiten[i];
      c.beginPath(); c.moveTo(punkte[i][0], punkte[i][1]); c.lineTo(punkte[i + 1][0], punkte[i + 1][1]); c.stroke();
    }
  }
  function form(c, farbe, weg) { c.fillStyle = farbe; c.beginPath(); weg(); c.closePath(); c.fill(); }
  function oval(c, x, y, a, b, w, farbe) { c.fillStyle = farbe; c.beginPath(); c.ellipse(x, y, a, b, w, 0, 2 * PI); c.fill(); }

  function bein(c, h, i, pferd, dunkel, nurUnten) {
    const vorn = i >= 2, f = pferd.farben, fuss = h.fuesse[i];
    const cs = Math.cos(h.neig), sn = Math.sin(h.neig);
    const bx = vorn ? 0.56 : -0.62, by = (vorn ? -1.12 : -1.22) + 1.2;
    const wx = bx * cs - by * sn, wy = bx * sn + by * cs - 1.2 + h.dy;
    const g = gelenk(wx, wy, fuss[0], fuss[1], vorn ? 0.54 : 0.63, vorn ? 0.52 : 0.60, vorn ? -1 : 1);
    const fell = ton(f.fell, dunkel);
    const punkte = [[wx, wy], [g[0], g[1]], [g[2], g[3]]];
    if (!nurUnten) strich(c, punkte, vorn ? [0.19, 0.105] : [0.25, 0.115], fell);
    else strich(c, [punkte[1], punkte[2]], [vorn ? 0.105 : 0.115], fell);
    oval(c, g[0], g[1], 0.072, 0.072, 0, fell);
    // Fessel (helles Abzeichen) und Huf, in Richtung des unteren Beinteils
    const dx = g[2] - g[0], dy = g[3] - g[1], l = Math.hypot(dx, dy) || 1, ex = dx / l, ey = dy / l;
    if (pferd.zeichen.fesseln && (i === 1 || i === 3)) strich(c, [[g[2] - ex * 0.17, g[3] - ey * 0.17], [g[2], g[3]]], [0.112], ton(f.abzeichen, dunkel));
    c.save(); c.translate(g[2], g[3]); c.rotate(Math.atan2(ey, ex) - PI / 2);
    form(c, ton('#3a2f29', dunkel), function () { c.moveTo(-0.065, -0.01); c.lineTo(0.065, -0.01); c.lineTo(0.095, 0.1); c.lineTo(-0.075, 0.1); });
    c.restore();
  }

  function schweif(c, h, f, t) {
    const w = h.wehen, s = Math.sin(t * 9) * 0.07 * w;
    for (let k = 0; k < 3; k++) {
      const v = k * 0.06;
      form(c, ton(f.maehne, k === 1 ? 0.12 : 0), function () {
        c.moveTo(-0.9, -1.52);
        c.bezierCurveTo(-1.25 - v, -1.62 + s, -1.35 - 0.3 * w, -1.25 + s * 2 + v, -1.25 - 0.55 * w - v, -0.75 - 0.4 * w + s * 2 + v * 2);
        c.bezierCurveTo(-1.3 - 0.2 * w, -1.05 + s + v, -1.1, -1.2 + v, -0.86, -1.34);
      });
    }
  }

  function kopfUndHals(c, h, pferd, t) {
    const f = pferd.farben;
    c.save(); c.translate(0.55, -1.42); c.rotate(h.hals);
    form(c, f.fell, function () {                              // Hals
      c.moveTo(-0.22, -0.18); c.bezierCurveTo(0.12, -0.30, 0.30, -0.66, 0.54, -0.76);
      c.lineTo(0.72, -0.56); c.bezierCurveTo(0.52, -0.36, 0.48, 0.06, 0.24, 0.30);
    });
    form(c, f.fell, function () {                              // Kopf
      c.moveTo(0.50, -0.78); c.bezierCurveTo(0.66, -0.90, 0.80, -0.76, 0.90, -0.58);
      c.lineTo(1.08, -0.30); c.bezierCurveTo(1.13, -0.17, 1.01, -0.10, 0.93, -0.16);
      c.bezierCurveTo(0.82, -0.30, 0.66, -0.34, 0.60, -0.48); c.lineTo(0.55, -0.55);
    });
    oval(c, 1.02, -0.19, 0.09, 0.075, 0.7, ton(f.fell, -0.3));                                  // Maul
    if (pferd.zeichen.blesse) form(c, f.abzeichen, function () { c.moveTo(0.73, -0.76); c.quadraticCurveTo(0.93, -0.60, 1.08, -0.30); c.quadraticCurveTo(1.04, -0.27, 1.01, -0.30); c.quadraticCurveTo(0.86, -0.55, 0.69, -0.72); });
    oval(c, 1.04, -0.21, 0.018, 0.028, 0.6, '#2a1c18');                                          // Nüster
    oval(c, 0.73, -0.58, 0.040, 0.030, 0.5, '#1b1210'); oval(c, 0.745, -0.59, 0.010, 0.010, 0, '#fff');
    form(c, ton(f.fell, -0.2), function () { c.moveTo(0.50, -0.75); c.quadraticCurveTo(0.46, -0.98, 0.56, -1.04); c.quadraticCurveTo(0.66, -0.92, 0.64, -0.79); });   // Ohr
    // Zaumzeug
    c.strokeStyle = '#4a2a18'; c.lineWidth = 0.035; c.beginPath();
    c.moveTo(0.57, -0.79); c.lineTo(0.70, -0.45); c.lineTo(0.95, -0.24); c.moveTo(0.86, -0.46); c.lineTo(0.99, -0.34); c.moveTo(0.86, -0.46); c.lineTo(0.90, -0.23); c.stroke();
    // Mähne: einzelne Strähnen, die nach hinten wehen
    const w = h.wehen;
    for (let i = 0; i < 7; i++) {
      const q = i / 6, x = misch(0.56, -0.16, q), y = misch(-0.80, -0.22, q) - Math.sin(q * PI) * 0.03;
      const s = Math.sin(t * 11 + i * 1.3) * 0.04 * w;
      form(c, ton(f.maehne, i % 2 ? 0.1 : 0), function () {
        c.moveTo(x + 0.07, y - 0.02);
        c.quadraticCurveTo(x - 0.12 - 0.1 * w, y - 0.08 + s, x - 0.22 - 0.16 * w, y + 0.20 - 0.14 * w + s);
        c.quadraticCurveTo(x - 0.10, y + 0.08, x - 0.09, y + 0.09);
      });
    }
    form(c, f.maehne, function () { c.moveTo(0.60, -0.83); c.quadraticCurveTo(0.80, -0.82, 0.78, -0.66); c.quadraticCurveTo(0.68, -0.76, 0.56, -0.76); });   // Schopf
    c.restore();
    // Maulpunkt im Pferdekörper, für die Zügel
    const cs = Math.cos(h.hals), sn = Math.sin(h.hals);
    return [0.55 + 0.95 * cs + 0.24 * sn, -1.42 + 0.95 * sn - 0.24 * cs];
  }

  function rumpf(c, pferd) {
    const f = pferd.farben;
    const g = c.createLinearGradient(0, -1.75, 0, -0.8);
    g.addColorStop(0, ton(f.fell, 0.14)); g.addColorStop(0.55, f.fell); g.addColorStop(1, ton(f.fell, -0.22));
    form(c, g, function () {
      c.moveTo(0.42, -1.64);
      c.bezierCurveTo(0.15, -1.44, -0.18, -1.50, -0.45, -1.58);          // Rücken
      c.bezierCurveTo(-0.80, -1.72, -1.06, -1.48, -0.96, -1.18);         // Kruppe
      c.bezierCurveTo(-0.90, -0.96, -0.62, -0.92, -0.40, -0.99);
      c.bezierCurveTo(-0.10, -0.86, 0.28, -0.84, 0.52, -0.92);           // Bauch
      c.bezierCurveTo(0.82, -0.98, 0.94, -1.24, 0.83, -1.44);            // Brust
      c.bezierCurveTo(0.74, -1.62, 0.56, -1.70, 0.42, -1.64);
    });
    if (pferd.id === 'schimmel') {                                       // zarte Apfelflecken
      [[-0.68, -1.35], [-0.52, -1.20], [-0.76, -1.16], [-0.40, -1.40], [0.55, -1.15], [0.68, -1.30]].forEach(function (p) { oval(c, p[0], p[1], 0.065, 0.055, 0, 'rgba(130,130,140,0.18)'); });
    }
    c.strokeStyle = 'rgba(0,0,0,0.14)'; c.lineWidth = 0.025; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-0.45, -1.02); c.quadraticCurveTo(-0.30, -1.30, -0.62, -1.50); c.stroke();
    c.beginPath(); c.moveTo(0.42, -1.00); c.quadraticCurveTo(0.34, -1.28, 0.54, -1.46); c.stroke();
  }

  function reiterin(c, h, pferd, rt, maul, t) {
    const f = rt.farben, v = h.reiter;                   // v: 0 aufrecht, 1 weit nach vorn
    const hx = -0.14 + v * 0.14, hy = -1.72 - v * 0.14;  // Hüfte (hebt sich beim Sprung aus dem Sattel)
    const w = -PI / 2 + 0.12 + v * 0.95;                 // Richtung des Oberkörpers
    const sx = hx + 0.52 * Math.cos(w), sy = hy + 0.52 * Math.sin(w);
    const kx = sx + 0.11 * Math.cos(w + 0.3) + 0.04, ky = sy + 0.11 * Math.sin(w + 0.3) - 0.14;   // Kopf
    // Haare hinter dem Kopf
    const s = Math.sin(t * 10) * 0.035 * h.wehen, ww = h.wehen;
    const haar = f.haare;
    if (rt.frisur === 'pferdeschwanz') {
      form(c, haar, function () { c.moveTo(kx - 0.10, ky - 0.02); c.bezierCurveTo(kx - 0.34, ky - 0.10 + s, kx - 0.34 - 0.2 * ww, ky + 0.06 + s, kx - 0.34 - 0.24 * ww, ky + 0.36 - 0.18 * ww + s * 2); c.quadraticCurveTo(kx - 0.26, ky + 0.12, kx - 0.09, ky + 0.08); });
    } else if (rt.frisur === 'zopf') {
      for (let i = 0; i < 5; i++) oval(c, kx - 0.12 - i * (0.035 + 0.045 * ww), ky + 0.07 + i * (0.09 - 0.05 * ww) + s * i * 0.4, 0.066 - i * 0.006, 0.056 - i * 0.005, 0.5, ton(haar, i % 2 ? -0.12 : 0));
      oval(c, kx - 0.14 - 5 * (0.033 + 0.043 * ww), ky + 0.07 + 5 * (0.087 - 0.05 * ww) + s * 2, 0.035, 0.05, 0.7, '#c7364a');
    } else {
      [[-0.12, 0.03, 0.09], [-0.19, 0.10, 0.085], [-0.11, 0.15, 0.085], [-0.22, 0.20, 0.07], [-0.14, 0.23, 0.065], [-0.05, 0.14, 0.07]].forEach(function (p, i) { oval(c, kx + p[0] - 0.03 * ww * (i > 2), ky + p[1] + s * (i > 2), p[2], p[2], 0, ton(haar, i % 2 ? 0.14 : 0)); });
    }
    // Bein: Oberschenkel zum Knie, Stiefel zum Steigbügel
    const bx = 0.05, by = -1.02;
    const knie = gelenk(hx, hy, bx, by, 0.46, 0.44, -1);
    strich(c, [[hx, hy], [knie[0], knie[1]]], [0.19], f.hose);
    strich(c, [[knie[0], knie[1]], [knie[2], knie[3]]], [0.125], '#231a17');
    form(c, '#231a17', function () { c.moveTo(knie[2] - 0.06, knie[3] - 0.04); c.lineTo(knie[2] + 0.17, knie[3] + 0.04); c.lineTo(knie[2] + 0.15, knie[3] + 0.09); c.lineTo(knie[2] - 0.07, knie[3] + 0.07); });
    c.strokeStyle = '#b9bcc4'; c.lineWidth = 0.028; c.beginPath(); c.moveTo(knie[2] - 0.01, knie[3] - 0.12); c.lineTo(knie[2] + 0.06, knie[3] + 0.09); c.stroke();
    // Oberkörper
    oval(c, hx, hy, 0.125, 0.11, 0, f.hose);
    strich(c, [[hx + 0.13 * Math.cos(w), hy + 0.13 * Math.sin(w)], [sx, sy]], [0.25], f.jacke);
    // Kopf und Helm
    oval(c, kx, ky, 0.125, 0.135, 0, '#f0c4a0');
    oval(c, kx + 0.065, ky - 0.005, 0.014, 0.018, 0, '#3a241c');
    c.strokeStyle = '#a4564a'; c.lineWidth = 0.014; c.beginPath(); c.arc(kx + 0.06, ky + 0.04, 0.035, 0.4, 1.9); c.stroke();
    form(c, haar, function () { c.moveTo(kx + 0.03, ky - 0.08); c.quadraticCurveTo(kx - 0.04, ky + 0.01, kx - 0.04, ky + 0.09); c.lineTo(kx - 0.14, ky + 0.05); c.lineTo(kx - 0.13, ky - 0.07); });
    form(c, f.helm, function () { c.moveTo(kx - 0.15, ky - 0.02); c.bezierCurveTo(kx - 0.19, ky - 0.22, kx + 0.14, ky - 0.25, kx + 0.14, ky - 0.055); });
    strich(c, [[kx + 0.08, ky - 0.062], [kx + 0.20, ky - 0.045]], [0.03], f.helm);
    strich(c, [[kx - 0.02, ky - 0.05], [kx + 0.035, ky + 0.12]], [0.018], '#2a2020');
    oval(c, kx - 0.04, ky - 0.15, 0.05, 0.022, -0.3, 'rgba(255,255,255,0.28)');
    // Arm und Zügel
    const hand = [sx + 0.30 + v * 0.06, sy + 0.30 - v * 0.04];
    const arm = gelenk(sx, sy + 0.02, hand[0], hand[1], 0.27, 0.27, 1);
    c.strokeStyle = '#3b2418'; c.lineWidth = 0.022; c.beginPath(); c.moveTo(arm[2], arm[3]); c.quadraticCurveTo((arm[2] + maul[0]) / 2, (arm[3] + maul[1]) / 2 + 0.07, maul[0], maul[1]); c.stroke();
    strich(c, [[sx, sy + 0.02], [arm[0], arm[1]], [arm[2], arm[3]]], [0.11, 0.09], ton(f.jacke, -0.14));
    oval(c, arm[2], arm[3], 0.052, 0.045, 0, '#f4efe2');
  }

  // Zeichnet das Paar; (0,0) ist der Boden unter der Pferdemitte.
  function zeichnen(c, pferd, rt, pose) {
    const h = haltung(pose), f = pferd.farben, t = pose.t || 0;
    bein(c, h, 0, pferd, -0.3); bein(c, h, 2, pferd, -0.3);
    c.save(); c.translate(0, h.dy - 1.2); c.rotate(h.neig); c.translate(0, 1.2);
    schweif(c, h, f, t);
    c.restore();
    bein(c, h, 1, pferd, -0.06); bein(c, h, 3, pferd, -0.06);
    c.save(); c.translate(0, h.dy - 1.2); c.rotate(h.neig); c.translate(0, 1.2);
    rumpf(c, pferd);
    const maul = kopfUndHals(c, h, pferd, t);
    c.restore();
    bein(c, h, 1, pferd, -0.06, true); bein(c, h, 3, pferd, -0.06, true);
    c.save(); c.translate(0, h.dy - 1.2); c.rotate(h.neig); c.translate(0, 1.2);
    form(c, f.satteldecke, function () { c.moveTo(-0.45, -1.57); c.quadraticCurveTo(-0.1, -1.47, 0.30, -1.58); c.lineTo(0.34, -1.20); c.quadraticCurveTo(-0.05, -1.10, -0.44, -1.18); });
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 0.025; c.beginPath(); c.moveTo(0.29, -1.23); c.quadraticCurveTo(-0.05, -1.14, -0.40, -1.22); c.stroke();
    form(c, '#4d2b1a', function () { c.moveTo(-0.36, -1.66); c.quadraticCurveTo(-0.14, -1.50, 0.12, -1.55); c.quadraticCurveTo(0.20, -1.68, 0.27, -1.62); c.lineTo(0.22, -1.48); c.quadraticCurveTo(0.04, -1.40, 0.04, -1.28); c.lineTo(-0.18, -1.30); c.quadraticCurveTo(-0.20, -1.46, -0.36, -1.52); });
    strich(c, [[0.02, -1.30], [0.05, -0.93]], [0.045], '#3b2418');      // Gurt
    reiterin(c, h, pferd, rt, maul, t);
    c.restore();
  }

  wurzel.Pferd = { zeichnen: zeichnen, AUFSETZEN: AUFSETZEN, ton: ton };
})(this);
