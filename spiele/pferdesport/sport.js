// Welche Sportart ist gewählt? Gemerkt auf dem Gerät, Springreiten ist voreingestellt.
(function (wurzel) {
  'use strict';
  const KEY = 'kinderspiele.pferdesport.sportart';
  let art = 'springen';
  try { if (localStorage.getItem(KEY) === 'galopp') art = 'galopp'; } catch (e) { /* ignorieren */ }
  if (/[?&]zuzweit\b/.test(location.search)) art = 'galopp';     // über die Seite "Zu zweit", wird nicht gemerkt
  const hoerer = [];
  wurzel.Sport = {
    art: function () { return art; },
    galopp: function () { return art === 'galopp'; },
    waehlen: function (neu) {
      art = neu === 'galopp' ? 'galopp' : 'springen';
      try { localStorage.setItem(KEY, art); } catch (e) { /* ignorieren */ }
      hoerer.forEach(function (f) { f(art); });
    },
    beiWechsel: function (f) { hoerer.push(f); }
  };
})(this);
