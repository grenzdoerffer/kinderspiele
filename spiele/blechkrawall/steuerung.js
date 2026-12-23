// Eingabe. Bei jedem Berührungs-Ereignis wird neu aus ALLEN Fingern auf dem Glas berechnet, was gedrückt
// ist. So kann der Daumen von Pfeil zu Pfeil rutschen, und nichts bleibt hängen (Loslassen außerhalb,
// Abbruch, App-Wechsel). Die Ecken neben "Springen" zählen als Springen und Laufen zugleich.
(function (wurzel) {
  'use strict';
  const BK = wurzel.BK = wurzel.BK || {};
  const NAMEN = ['links', 'rechts', 'hoch', 'runter', 'schlag', 'tritt', 'spezial'];
  const TASTEN = { ArrowLeft: 'links', ArrowRight: 'rechts', ArrowUp: 'hoch', ArrowDown: 'runter', KeyA: 'schlag', KeyS: 'tritt', KeyD: 'spezial' };

  const gehalten = { links: false, rechts: false, hoch: false, runter: false };
  const taste = {}, finger = {}, knoepfe = {};
  let drueck = [], aktivSeit = {}, maus = null, feld = null, an = false;

  const eingabe = { links: false, rechts: false, hoch: false, runter: false, drueck: drueck };

  // Welche Knöpfe liegen unter diesem Punkt? (mit etwas Rand, damit nichts in Lücken fällt)
  function unter(x, y) {
    const liste = [];
    const rand = 14;
    let best = null, bd = 1e9;
    for (const n of NAMEN) {
      const r = knoepfe[n].getBoundingClientRect();
      const dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom);
      const d = Math.hypot(dx, dy);
      if (d <= rand && d < bd) { best = n; bd = d; }
    }
    if (best) return [best];
    const h = knoepfe.hoch.getBoundingClientRect(), l = knoepfe.links.getBoundingClientRect(), r = knoepfe.rechts.getBoundingClientRect();
    if (y >= h.top - rand && y <= h.bottom) {
      if (x >= l.left - rand && x < h.left) liste.push('hoch', 'links');
      else if (x > h.right && x <= r.right + rand) liste.push('hoch', 'rechts');
    }
    return liste;
  }

  function neu() {
    const jetzt = {};
    for (const id in finger) for (const n of unter(finger[id].x, finger[id].y)) jetzt[n] = true;
    if (maus) for (const n of unter(maus.x, maus.y)) jetzt[n] = true;
    for (const k in taste) if (taste[k]) jetzt[TASTEN[k]] = true;
    for (const n of NAMEN) {
      if (jetzt[n] && !aktivSeit[n]) {
        if (n === 'schlag' || n === 'tritt' || n === 'spezial') drueck.push(n);
        if (n === 'hoch') drueck.push('sprung');
      }
      aktivSeit[n] = !!jetzt[n];
      if (n in gehalten) eingabe[n] = gehalten[n] = !!jetzt[n];
      knoepfe[n].classList.toggle('an', !!jetzt[n]);
    }
  }

  function loslassen() {
    for (const k in finger) delete finger[k];
    for (const k in taste) delete taste[k];
    maus = null; drueck.length = 0;
    for (const n of NAMEN) { aktivSeit[n] = false; if (n in gehalten) eingabe[n] = gehalten[n] = false; if (knoepfe[n]) knoepfe[n].classList.remove('an'); }
  }

  function beruehrung(ev) {
    if (!an) return;
    for (const k in finger) delete finger[k];
    for (let i = 0; i < ev.touches.length; i++) {
      const t = ev.touches[i];
      finger[t.identifier] = { x: t.clientX, y: t.clientY };
    }
    // Zurück und Überspringen behalten ihr normales Antippen
    if (ev.cancelable && !(ev.target.closest && ev.target.closest('.tipp'))) ev.preventDefault();
    neu();
  }

  function init(wurzelElement) {
    feld = wurzelElement;
    for (const n of NAMEN) knoepfe[n] = feld.querySelector('[data-knopf="' + n + '"]');
    for (const t of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) feld.addEventListener(t, beruehrung, { passive: false });
    feld.addEventListener('mousedown', e => { if (an && !e.target.closest('.tipp') && e.button === 0) { maus = { x: e.clientX, y: e.clientY }; neu(); } });
    wurzel.addEventListener('mousemove', e => { if (an && maus) { maus = { x: e.clientX, y: e.clientY }; neu(); } });
    wurzel.addEventListener('mouseup', () => { if (an && maus) { maus = null; neu(); } });
    wurzel.addEventListener('keydown', e => {
      if (!an || !(e.code in TASTEN) || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      if (!e.repeat) { taste[e.code] = true; neu(); }
    });
    wurzel.addEventListener('keyup', e => { if (an && e.code in TASTEN) { delete taste[e.code]; neu(); } });
    for (const t of ['blur', 'pagehide', 'orientationchange', 'resize']) wurzel.addEventListener(t, loslassen);
    document.addEventListener('visibilitychange', loslassen);
    for (const t of ['contextmenu', 'gesturestart', 'gesturechange', 'dblclick', 'selectstart']) feld.addEventListener(t, e => e.preventDefault());
  }

  BK.Steuerung = {
    init: init, eingabe: eingabe, loslassen: loslassen,
    start: () => { loslassen(); an = true; }, stopp: () => { loslassen(); an = false; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
