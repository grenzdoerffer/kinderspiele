// Der Dachs (auch golden). Gezeichnet um die Kopfmitte (0,0), r = Radius des Verstecks.
// Alles Sichtbare bleibt ungefaehr im Kreis 1,1 r, damit ein Tipp darauf auch trifft.
// Bilddateien statt Zeichnung: in DATEIEN eintragen (Pfad mit ?v=). Jedes Bild deckt -1,2r..1,2r.
(function (wurzel) {
  'use strict';
  const DATEIEN = { dachs: null, dachsGetroffen: null, gold: null, goldGetroffen: null };
  const BILDER = {};
  Object.keys(DATEIEN).forEach(k => { if (DATEIEN[k]) { BILDER[k] = new Image(); BILDER[k].src = DATEIEN[k]; } });

  function oval(c, x, y, rx, ry, farbe, dreh) { c.beginPath(); c.ellipse(x, y, rx, ry, dreh || 0, 0, Math.PI * 2); c.fillStyle = farbe; c.fill(); }
  function stern(c, x, y, r, farbe) {
    c.beginPath();
    for (let i = 0; i < 8; i++) { const w = i * Math.PI / 4, s = i % 2 ? r * 0.3 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(w) * s, y + Math.sin(w) * s); }
    c.fillStyle = farbe; c.fill();
  }

  // art: 'dachs' | 'gold'; getroffen: Schnee im Gesicht und verdutzter Blick; zeit in ms
  function zeichne(c, r, art, getroffen, zeit) {
    const name = art + (getroffen ? 'Getroffen' : '');
    if (BILDER[name] && BILDER[name].complete && BILDER[name].naturalWidth) { c.drawImage(BILDER[name], -1.2 * r, -1.2 * r, 2.4 * r, 2.4 * r); return; }
    const gold = art === 'gold';
    const F = gold ? { koerper: '#b9821a', hell: '#ffe27a', hell2: '#f2b934', dunkel: '#8a5708', ohr: '#fff2b8' }
                   : { koerper: '#565b70', hell: '#f4f3f0', hell2: '#c9c9d2', dunkel: '#23242f', ohr: '#e9e6e2' };
    c.save(); c.scale(r, r);
    if (gold) { const g = c.createRadialGradient(0, 0, 0.3, 0, 0, 1.2); g.addColorStop(0, 'rgba(255,220,90,0.75)'); g.addColorStop(1, 'rgba(255,220,90,0)'); c.fillStyle = g; c.fillRect(-1.2, -1.2, 2.4, 2.4); }
    oval(c, 0, 0.9, 0.62, 0.55, F.koerper);
    for (const s of [-1, 1]) { oval(c, s * 0.57, -0.6, 0.22, 0.23, F.dunkel); oval(c, s * 0.57, -0.59, 0.11, 0.12, F.ohr); }
    // Kopf: oben breit, unten spitz
    function kopf() { c.beginPath(); c.moveTo(0, -0.78); c.bezierCurveTo(0.62, -0.8, 0.9, -0.3, 0.82, 0.08); c.bezierCurveTo(0.7, 0.5, 0.32, 0.66, 0, 0.68); c.bezierCurveTo(-0.32, 0.66, -0.7, 0.5, -0.82, 0.08); c.bezierCurveTo(-0.9, -0.3, -0.62, -0.8, 0, -0.78); }
    const g = c.createLinearGradient(0, -0.8, 0, 0.7); g.addColorStop(0, F.hell); g.addColorStop(1, F.hell2);
    kopf(); c.fillStyle = g; c.fill();
    c.save(); kopf(); c.clip();
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 0.34, -0.9); c.quadraticCurveTo(s * 0.2, -0.2, s * 0.14, 0.34); c.quadraticCurveTo(s * 0.45, 0.34, s * 0.95, 0.02); c.lineTo(s * 0.75, -0.75); c.closePath(); c.fillStyle = F.dunkel; c.fill(); }
    c.restore();
    c.lineCap = 'round';
    if (!getroffen) {
      for (const s of [-1, 1]) { oval(c, s * 0.4, -0.12, 0.155, 0.17, '#fff'); oval(c, s * 0.4 + 0.045, -0.1, 0.085, 0.095, '#14141c'); oval(c, s * 0.4 + 0.075, -0.135, 0.03, 0.03, '#fff'); }
      c.strokeStyle = F.hell; c.lineWidth = 0.075; c.beginPath(); c.moveTo(-0.57, -0.36); c.lineTo(-0.24, -0.27); c.moveTo(0.57, -0.45); c.lineTo(0.24, -0.29); c.stroke();   // freche Brauen
      oval(c, 0, 0.3, 0.16, 0.12, '#14141c'); oval(c, -0.05, 0.26, 0.045, 0.03, '#8d8fa8');
      c.beginPath(); c.moveTo(-0.24, 0.47); c.quadraticCurveTo(0.02, 0.64, 0.3, 0.42); c.strokeStyle = '#3b2a30'; c.lineWidth = 0.05; c.stroke();
      oval(c, 0.14, 0.57, 0.08, 0.07, '#e4707c', -0.4);
      // geklauter Lebkuchen in der Pfote
      oval(c, -0.62, 0.56, 0.2, 0.2, '#a5652b'); c.strokeStyle = '#fbe9d0'; c.lineWidth = 0.035; c.beginPath(); c.arc(-0.62, 0.56, 0.13, 0, Math.PI * 2); c.stroke(); oval(c, -0.62, 0.56, 0.04, 0.04, '#d9463c');
    } else {
      for (const [s, gr] of [[-1, 0.2], [1, 0.15]]) {
        oval(c, s * 0.4, -0.12, gr, gr, '#fff'); c.strokeStyle = '#14141c'; c.lineWidth = 0.035; c.beginPath();
        for (let t = 0; t < 12; t += 0.4) { const a = t * s + zeit / 90, q = gr * 0.75 * t / 12; c[t ? 'lineTo' : 'moveTo'](s * 0.4 + Math.cos(a) * q, -0.12 + Math.sin(a) * q); }
        c.stroke();
      }
      oval(c, 0, 0.29, 0.15, 0.11, '#14141c'); oval(c, 0, 0.52, 0.09, 0.11, '#3b2a30');
    }
    for (const s of [-1, 1]) oval(c, s * 0.42, 0.72, 0.17, 0.12, F.dunkel);
    if (getroffen) {   // Schnee im Gesicht
      for (const [x, y, q] of [[0.12, -0.52, 0.27], [-0.14, -0.42, 0.18], [0.36, -0.36, 0.16], [-0.56, 0.2, 0.17], [-0.42, 0.34, 0.12], [0.34, 0.14, 0.11], [0.5, 0.3, 0.07]]) { oval(c, x, y, q, q * 0.85, '#fff'); oval(c, x + q * 0.2, y + q * 0.25, q * 0.55, q * 0.4, '#d8e4fb'); }
    }
    if (gold) {
      c.beginPath(); c.moveTo(-0.34, -0.7); c.lineTo(-0.42, -1.04); c.lineTo(-0.17, -0.88); c.lineTo(0, -1.12); c.lineTo(0.17, -0.88); c.lineTo(0.42, -1.04); c.lineTo(0.34, -0.7); c.closePath();
      c.fillStyle = '#ffd23c'; c.fill(); c.strokeStyle = '#7a4a05'; c.lineWidth = 0.05; c.lineJoin = 'round'; c.stroke();
      oval(c, 0, -0.82, 0.075, 0.075, '#e0455a');
      for (const [x, y, p] of [[-0.86, -0.42, 0], [0.9, -0.2, 2], [0.72, 0.52, 4], [-0.86, 0.26, 3]]) stern(c, x, y, 0.1 + 0.08 * Math.abs(Math.sin(zeit / 180 + p)), '#fffbe0');
    }
    c.restore();
  }

  wurzel.DachsBild = { zeichne: zeichne };
})(window);
