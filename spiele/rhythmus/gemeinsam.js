// Gemeinsamer Start ohne Netz: Alle Geräte starten zur selben Uhrzeit (Geräteuhr).
// Genutzt vom Spiel (spiel.js) und von der Mitsing-Ansicht (mitsingen.js).
// Dieses Skript gibt keinen Ton aus und legt kein Audio an.
const Gemeinsam = (function () {
  const MIN_VORLAUF = 10000;   // mindestens 10 Sekunden bis zum Start
  const RASTER = 30000;        // volle halbe Minute (:00 oder :30)

  // Nächste volle halbe Minute, die mindestens 10 Sekunden entfernt ist (Millisekunden seit 1970).
  function naechsterStart(jetzt) {
    return Math.ceil((jetzt + MIN_VORLAUF) / RASTER) * RASTER;
  }
  function zwei(n) { return (n < 10 ? '0' : '') + n; }
  function uhrzeit(ms) {
    const d = new Date(ms);
    return zwei(d.getHours()) + ':' + zwei(d.getMinutes()) + ':' + zwei(d.getSeconds());
  }

  // Bildschirm anlassen, wo der Browser es kann (Safari/iPadOS ab 16.4, als Web-App vom Home-Bildschirm ab 18.4).
  let sperre = null, will = false;
  function anfordern() {
    if (!will || sperre || document.hidden) return;
    try {
      if (navigator.wakeLock && navigator.wakeLock.request) {
        navigator.wakeLock.request('screen').then(function (s) {
          if (!will) { s.release(); return; }
          sperre = s;
          s.addEventListener('release', function () { if (sperre === s) sperre = null; });
        }, function () { /* nicht erlaubt: egal */ });
      }
    } catch (e) { /* ignorieren */ }
  }
  function wachhalten() { will = true; anfordern(); }
  function freigeben() {
    will = false;
    try { if (sperre) sperre.release(); } catch (e) { /* ignorieren */ }
    sperre = null;
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) anfordern(); });

  return { naechsterStart: naechsterStart, uhrzeit: uhrzeit, wachhalten: wachhalten, freigeben: freigeben };
})();
