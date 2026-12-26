// Welche Sportart ist gewählt? Gemerkt auf dem Gerät, Springreiten ist voreingestellt.
// Dazu die eine Pause-Taste (js/pause.js) für beide Sportarten: Jede meldet mit pauseFuer an, was beim Anhalten geschieht.
(function (wurzel) {
  'use strict';
  const KEY = 'kinderspiele.pferdesport.sportart';
  let art = 'springen';
  try { if (localStorage.getItem(KEY) === 'galopp') art = 'galopp'; } catch (e) { /* ignorieren */ }
  if (/[?&]zuzweit\b/.test(location.search)) art = 'galopp';     // über die Seite "Zu zweit", wird nicht gemerkt
  const hoerer = [], el = function (id) { return document.getElementById(id); };
  let seite = 'haupt';
  wurzel.Sport = {
    art: function () { return art; },
    galopp: function () { return art === 'galopp'; },
    waehlen: function (neu) {
      art = neu === 'galopp' ? 'galopp' : 'springen';
      try { localStorage.setItem(KEY, art); } catch (e) { /* ignorieren */ }
      wurzel.Sport.zeigen(seite);
      hoerer.forEach(function (f) { f(art); });
    },
    // Welches Menü ist zu sehen: 'haupt' (Startbild), 'wahl' ("Pferd und Farbe" der gewählten Sportart) oder '' (keins)?
    seite: function () { return seite; },
    zeigen: function (neu) {
      seite = neu;
      el('haupt').hidden = seite !== 'haupt';
      el('start-schirm').hidden = seite !== 'wahl' || art !== 'springen';
      el('renn-start').hidden = seite !== 'wahl' || art !== 'galopp';
      el('haupt-springen').hidden = art !== 'springen';
      el('haupt-galopp').hidden = art !== 'galopp';
    },
    beiWechsel: function (f) { hoerer.push(f); },
    // regeln: { anhalten, weiter, zurueck, darfWeiter } wie in js/pause.js
    pauseFuer: function (sportart, regeln) { fuer[sportart] = regeln; },
    pause: null,
    pauseText: function (text) { zeile.textContent = text || ''; }          // Zeile unter "Pause", nur zu zweit
  };
  const fuer = {};
  const pause = wurzel.Pause.neu({
    nach: el('ende-knopf'),
    anhalten: function () { fuer[art].anhalten(); },
    weiter: function () { fuer[art].weiter(); },
    zurueck: function () { fuer[art].zurueck(); },
    darfWeiter: function () { return fuer[art].darfWeiter(); }
  });
  wurzel.Sport.pause = pause;
  el('spiel').insertBefore(el('pause-knopf'), el('haupt'));          // aus der Leiste vom Springreiten heraus, gilt für beide
  const zeile = document.createElement('p');
  zeile.id = 'pause-zeile';
  zeile.setAttribute('role', 'status');
  el('pause').insertBefore(zeile, el('pause-weiter'));
})(this);
