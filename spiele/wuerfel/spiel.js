// Oberfläche: Auswahl (ein oder zwei Würfel) und Würfeln.
(function () {
  'use strict';
  const W = window.Wuerfel;
  const $ = function (id) { return document.getElementById(id); };
  const MENUE = '../../index.html?v=4.8';
  // Augen im 3x3-Raster:  0 1 2 / 3 4 5 / 6 7 8
  const AUGEN = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  let wuerfel = [];       // die Würfel-Elemente auf dem Tisch
  let lauf = null;        // Zeitgeber, solange die Würfel rollen

  function zeigen(el, n) {
    el.dataset.wert = n;
    Array.prototype.forEach.call(el.children, function (auge, i) { auge.classList.toggle('an', AUGEN[n].indexOf(i) >= 0); });
  }

  function anhalten() { if (lauf !== null) { clearInterval(lauf); lauf = null; } }

  function aufbauen(anzahl) {
    anhalten();
    const platz = $('wuerfel');
    platz.textContent = '';
    wuerfel = [];
    for (let k = 0; k < anzahl; k++) {
      const el = document.createElement('span');
      el.className = 'wuerfel' + (k ? ' b' : '');
      for (let i = 0; i < 9; i++) el.appendChild(document.createElement('i'));
      platz.appendChild(el);
      wuerfel.push(el);
      zeigen(el, W.wurf());
    }
    $('spiel-schirm').classList.toggle('zwei', anzahl === 2);
    $('zahl').textContent = '';
    $('hinweis').textContent = 'Tippen zum Würfeln';
    $('ansage').textContent = '';
    $('start-schirm').hidden = true;
    $('spiel-schirm').hidden = false;
  }

  function fertig(werte) {
    werte.forEach(function (n, k) { zeigen(wuerfel[k], n); });
    if (werte.length === 1) {
      $('zahl').textContent = werte[0];
      $('hinweis').textContent = '';
      $('ansage').textContent = 'Gewürfelt: ' + werte[0];
    } else {
      const a = werte[0], b = werte[1], pasch = a === b;
      $('zahl').textContent = a + ' + ' + b + ' = ' + (a + b);
      $('hinweis').textContent = pasch ? 'Pasch!' : '';
      $('ansage').textContent = 'Gewürfelt: ' + a + ' und ' + b + ', zusammen ' + (a + b) + (pasch ? ', Pasch' : '');
    }
  }

  function wuerfeln() {
    if (lauf !== null) return;           // noch am Rollen: weiteres Tippen zählt nicht
    const werte = wuerfel.map(W.wurf);   // Ergebnis steht sofort fest, die Bewegung ist nur Schau
    if (navigator.vibrate) { try { navigator.vibrate(30); } catch (e) { /* ignorieren */ } }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { fertig(werte); return; }
    $('zahl').textContent = '';
    $('hinweis').textContent = '';
    wuerfel.forEach(function (el) { el.classList.remove('rollt'); void el.offsetWidth; el.classList.add('rollt'); });
    let schritt = 0;
    lauf = setInterval(function () {
      schritt++;
      if (schritt <= 6) {
        wuerfel.forEach(function (el, k) { zeigen(el, ((schritt + 3 * k) % 6) + 1); });
      } else {
        anhalten();
        fertig(werte);
      }
    }, 70);
  }

  $('tisch').addEventListener('click', wuerfeln);
  $('ende-knopf').addEventListener('click', function () {
    anhalten();
    $('spiel-schirm').hidden = true;
    $('start-schirm').hidden = false;
  });
  $('menue-knopf').addEventListener('click', function () { window.location.href = MENUE; });
  Array.prototype.forEach.call(document.querySelectorAll('.wahl-knopf'), function (knopf) {
    knopf.addEventListener('click', function () { aufbauen(Number(knopf.dataset.anzahl)); });
  });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
})();
