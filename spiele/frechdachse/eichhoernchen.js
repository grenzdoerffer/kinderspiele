// Das Eichhoernchen (darf nicht getroffen werden). Gezeichnet um die Kopfmitte (0,0).
// Zu erkennen an Umriss: grosser Buschschwanz, spitze Pinselohren, Nuss, rote Schleife.
// Bilddateien statt Zeichnung: in DATEIEN eintragen (Pfad mit ?v=). Jedes Bild deckt -1,2r..1,2r.
(function (wurzel) {
  'use strict';
  const DATEIEN = { normal: null, getroffen: null };
  const BILDER = {};
  Object.keys(DATEIEN).forEach(k => { if (DATEIEN[k]) { BILDER[k] = new Image(); BILDER[k].src = DATEIEN[k]; } });

  function oval(c, x, y, rx, ry, farbe, dreh) { c.beginPath(); c.ellipse(x, y, rx, ry, dreh || 0, 0, Math.PI * 2); c.fillStyle = farbe; c.fill(); }

  function zeichne(c, r, getroffen) {
    const b = BILDER[getroffen ? 'getroffen' : 'normal'];
    if (b && b.complete && b.naturalWidth) { c.drawImage(b, -1.2 * r, -1.2 * r, 2.4 * r, 2.4 * r); return; }
    c.save(); c.scale(r, r); c.translate(0, 0.02); c.scale(0.91, 0.91);
    // Schwanz: hoch aufgerollt neben dem Kopf
    c.beginPath(); c.moveTo(0.1, 0.95);
    c.bezierCurveTo(1.25, 0.9, 1.05, 0.15, 0.72, -0.05); c.bezierCurveTo(0.38, -0.3, 0.3, -0.75, 0.6, -0.92);
    c.bezierCurveTo(0.95, -0.98, 1.08, -0.7, 0.92, -0.56); c.bezierCurveTo(0.8, -0.5, 0.72, -0.62, 0.78, -0.68);
    c.bezierCurveTo(0.55, -0.62, 0.62, -0.34, 0.86, -0.16); c.bezierCurveTo(1.28, 0.2, 1.2, 0.95, 0.5, 1.05); c.closePath();
    c.fillStyle = '#d8742c'; c.fill(); c.strokeStyle = '#ffc27a'; c.lineWidth = 0.07; c.lineJoin = 'round'; c.stroke();
    const x = -0.2;
    oval(c, x, 0.82, 0.42, 0.5, '#b95a20'); oval(c, x, 0.9, 0.24, 0.38, '#f6dcb4');
    // spitze Ohren mit Pinseln
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(x + s * 0.12, -0.42); c.lineTo(x + s * 0.4, -0.9); c.lineTo(x + s * 0.47, -0.22); c.closePath(); c.fillStyle = '#b95a20'; c.fill();
      c.strokeStyle = '#5e2a0e'; c.lineWidth = 0.055; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + s * 0.39, -0.86); c.lineTo(x + s * 0.34, -1.02); c.moveTo(x + s * 0.4, -0.86); c.lineTo(x + s * 0.48, -1.0); c.stroke();
    }
    oval(c, x, -0.02, 0.55, 0.5, '#cf6a27'); oval(c, x, 0.19, 0.38, 0.27, '#f9e3bf');
    if (!getroffen) {
      for (const s of [-1, 1]) { oval(c, x + s * 0.23, -0.09, 0.12, 0.15, '#1c120e'); oval(c, x + s * 0.23 + 0.04, -0.14, 0.045, 0.05, '#fff'); }
      oval(c, x, 0.12, 0.08, 0.06, '#5e2a0e');
      c.strokeStyle = '#5e2a0e'; c.lineWidth = 0.035; c.beginPath(); c.moveTo(x - 0.13, 0.24); c.quadraticCurveTo(x, 0.34, x + 0.13, 0.24); c.stroke();
    } else {   // traurig und voll Schnee
      c.strokeStyle = '#1c120e'; c.lineWidth = 0.055; c.lineCap = 'round';
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 0.12, -0.04); c.quadraticCurveTo(x + s * 0.24, -0.16, x + s * 0.36, -0.04); c.stroke(); }
      oval(c, x, 0.12, 0.08, 0.06, '#5e2a0e'); c.beginPath(); c.moveTo(x - 0.12, 0.33); c.quadraticCurveTo(x, 0.22, x + 0.12, 0.33); c.stroke();
      for (const [sx, sy, q] of [[x + 0.02, -0.4, 0.23], [x - 0.34, 0.15, 0.15], [x + 0.3, 0.27, 0.1]]) { oval(c, sx, sy, q, q * 0.8, '#fff'); oval(c, sx + q * 0.2, sy + q * 0.2, q * 0.5, q * 0.4, '#d8e4fb'); }
    }
    // Nuss in den Pfoten
    oval(c, x, 0.62, 0.19, 0.21, '#c89356'); oval(c, x, 0.49, 0.22, 0.11, '#6f4421');
    for (const s of [-1, 1]) oval(c, x + s * 0.21, 0.66, 0.1, 0.085, '#e89a52');
    // rote Schleife am Ohr
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x - 0.4, -0.42); c.lineTo(x - 0.4 + s * 0.24, -0.56); c.lineTo(x - 0.4 + s * 0.24, -0.28); c.closePath(); c.fillStyle = '#e23b4e'; c.fill(); }
    oval(c, x - 0.4, -0.42, 0.07, 0.07, '#ff8292');
    c.restore();
  }

  wurzel.EichhoernchenBild = { zeichne: zeichne };
})(window);
