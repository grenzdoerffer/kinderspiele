// Prüft die Regeln vom Galopprennen mit vielen gerechneten Rennen.
// Aufruf:  node werkzeuge/pferderennen-pruefen.js        -> muss "GESAMT: OK" melden
'use strict';
const R = require('../spiele/pferdesport/renn-logik.js');
const W = R.WERTE, ANZAHL = 300;
let alles = true;
const sag = (n, ok, mehr) => { alles = alles && ok; console.log((ok ? 'ok    ' : 'FEHLER') + ' ' + n + (mehr ? '  (' + mehr + ')' : '')); };

let engste = 99, offen = 0, hindurch = 0;
// Reitweisen: nie, immer, wild (planlos drücken), einteilen, profi (einteilen und Windschatten suchen)
function rennen(art, stufe, saat) {
  const st = R.neu(stufe, saat), r = R.zufall(saat * 7919 + 13), ich = st.pferde[0];
  let an = false, wart = 0, wz = 0, windZeit = 0, vorher = null;
  while (!st.ende) {
    const rest = W.laenge - ich.x, dt = W.schritt;
    if (art === 'immer') an = true;
    else if (art === 'wild') { wart -= dt; if (wart < 0) { an = !an; wart = 0.5 + r() * 2.5; } }
    else if (art !== 'nie') {
      if (rest < W.spurtAb) an = true;
      else if (an && st.kraft < 0.55) an = false;
      else if (!an && st.kraft > 0.8) an = true;
    }
    R.gas(st, an);
    wz -= dt;
    if (art !== 'nie' && art !== 'immer' && wz < 0 && ich.zeit === null) {
      // vor und in den Bögen nach innen, wenn dort Platz ist
      if (art !== 'wild' && wz < 0 && R.BOEGEN.stellen.some((b) => ich.x > b[0] - 45 && ich.x < b[1] - 25) && R.frei(st, ich, ich.bahn + st.richtung, 7)) { R.bahnwechsel(st, st.richtung); wz = 0.6; }
      const vorn = (b) => st.pferde.filter((p) => p !== ich && R.belegt(p, b) && p.x > ich.x).map((p) => p.x - ich.x);
      const block = Math.min(99, ...vorn(ich.bahn));
      if (art === 'profi' && !st.wind) {
        for (const d of [-1, 1]) {
          if (R.frei(st, ich, ich.bahn + d) && vorn(ich.bahn + d).some((x) => x > 4 && x < 9)) { R.bahnwechsel(st, d); wz = 0.8; break; }
        }
      }
      if (wz < 0 && (block < 4 || (block < 6.5 && rest < 220))) {
        for (const d of [-1, 1]) {
          if (R.frei(st, ich, ich.bahn + d, 6.5)) { R.bahnwechsel(st, d); wz = 0.6; break; }
        }
      }
    }
    R.schritt(st);
    if (st.wind) windZeit += dt;
    // Nie zwei Pferde derselben Bahn ineinander, und keines zieht durch ein anderes hindurch
    const jetzt = st.pferde.map((p) => ({ x: p.x, bahn: p.bahn }));
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) {
      const a = st.pferde[i], b = st.pferde[j];
      if (R.belegt(b, a.bahn) || (a.w < 1 && R.belegt(b, a.von))) engste = Math.min(engste, Math.abs(a.x - b.x));
      if (vorher && jetzt[i].bahn === jetzt[j].bahn && vorher[i].bahn === vorher[j].bahn && jetzt[i].bahn === vorher[i].bahn &&
          (vorher[i].x - vorher[j].x) * (jetzt[i].x - jetzt[j].x) < 0) hindurch++;
    }
    vorher = jetzt;
  }
  if (st.pferde.some((p) => p.zeit === null)) offen++;
  return { zeit: ich.zeit === null ? 999 : ich.zeit, platz: R.platz(st), wind: windZeit };
}

const erg = {};
for (const s of Object.keys(R.STUFEN)) {
  erg[s] = {};
  for (const a of ['nie', 'immer', 'wild', 'einteilen', 'profi']) {
    const l = [];
    for (let i = 1; i <= ANZAHL; i++) l.push(rennen(a, s, i));
    const m = (f) => l.reduce((n, q) => n + f(q), 0) / l.length;
    erg[s][a] = { zeit: m((q) => q.zeit), platz: m((q) => q.platz), siege: 100 * m((q) => (q.platz === 1 ? 1 : 0)), podest: 100 * m((q) => (q.platz <= 3 ? 1 : 0)), wind: m((q) => q.wind) };
    const e = erg[s][a];
    console.log(`      ${s.padEnd(8)}${a.padEnd(10)} Zeit ${e.zeit.toFixed(2)}  Platz ${e.platz.toFixed(2)}  Siege ${e.siege.toFixed(0)} %  Podest ${e.podest.toFixed(0)} %  Windschatten ${e.wind.toFixed(1)} s`);
  }
}
for (const s of Object.keys(erg)) {
  const e = erg[s];
  sag(s + ': Nichtstun und Dauerdrücken gewinnen nie', e.nie.siege === 0 && e.immer.siege === 0);
  sag(s + ': Einteilen ist schneller als wildes Drücken, Windschatten noch schneller', e.einteilen.zeit < e.wild.zeit && e.profi.zeit < e.einteilen.zeit,
    e.wild.zeit.toFixed(2) + ' > ' + e.einteilen.zeit.toFixed(2) + ' > ' + e.profi.zeit.toFixed(2));
}
const quote = (n, w, von, bis) => sag(n + ' ' + von + ' bis ' + bis + ' %', w >= von && w <= bis, w.toFixed(0) + ' %');
quote('Leicht, wildes Drücken: Siege', erg.leicht.wild.siege, 50, 75);
quote('Mittel, Einteilen: Siege', erg.mittel.einteilen.siege, 50, 75);
quote('Schwer, Einteilen und Windschatten: Siege', erg.schwer.profi.siege, 45, 70);
quote('Meister (im Spiel allein "Schwer"), Einteilen und Windschatten: Siege', erg.meister.profi.siege, 20, 40);
sag('nie zwei Pferde derselben Bahn ineinander', engste >= W.mindest - 0.001, 'engster Abstand ' + engste.toFixed(3) + ' m');
sag('kein Pferd läuft durch ein anderes hindurch', hindurch === 0, String(hindurch));
sag('jedes Rennen endet, alle kommen ins Ziel', offen === 0, ANZAHL * 5 * Object.keys(erg).length + ' Rennen');

// Einzelne Regeln
{ const weg = (bahn, saat) => { const s = R.neu('leicht', saat); s.pferde.forEach((p, i) => { p.x = i ? -300 - 9 * i : 100; }); const p = s.pferde[0]; p.bahn = p.von = bahn; p.v = W.ruhig; while (p.x < 520) R.schritt(s); return { t: s.t, r: s.richtung }; };
  const l = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => { const a = weg(0, n), b = weg(5, n); return a.r < 0 ? b.t - a.t : a.t - b.t; }), beide = new Set([1, 2, 3, 4, 5, 6, 7, 8].map((n) => weg(0, n).r));
  sag('im Bogen ist innen der kürzere Weg, links und rechts gleich viel', beide.size === 2 && l.every((d) => d > 0.4 && d < 0.75), 'ganz innen ' + l[0].toFixed(2) + ' s früher als ganz außen'); }
{ const s = R.neu('leicht', 1); sag('Start, Mitte und die letzten 300 m sind gerade', [0, 100, 160, 300, 385, 500, 600, 799].every((x) => R.kruemmung(s, x) === 0) && Math.abs(R.kruemmung(s, 200)) > 0.019); }
let st = R.neu('leicht', 5); st.pferde[1].bahn = st.pferde[1].von = 1; st.pferde[1].x = 0;
sag('belegte Bahn: kein Wechsel, Hinweis', !R.bahnwechsel(st, -1) && st.ereignisse.some((e) => e.art === 'belegt') && st.pferde[0].bahn === 2);
st = R.neu('leicht', 5); st.pferde.slice(1).forEach((p) => { p.x = 100; });
R.bahnwechsel(st, -1); let n = 0; while (st.pferde[0].w < 1) { R.schritt(st); n++; }
sag('Bahnwechsel dauert etwa 0,4 s', Math.abs(n / 60 - 0.4) < 0.04, (n / 60).toFixed(2) + ' s');
const ein = (bilder) => { const s = R.neu('schwer', 9); let rest = 0; for (let i = 0; i < 90 * bilder && !s.ende; i++) { R.gas(s, i / bilder % 20 < 12); rest = R.weiter(s, rest, 1 / bilder); } return s.pferde[0].zeit; };
sag('gleiches Ergebnis bei 30, 60 und 120 Bildern', Math.abs(ein(30) - ein(60)) < 0.05 && Math.abs(ein(120) - ein(60)) < 0.05);
st = R.neu('leicht', 3); R.gas(st, true); let leerBei = 0; while (!st.leer && st.t < 60) R.schritt(st); leerBei = st.t; while (st.pferde[0].v > W.leer + 0.01 && st.leer) R.schritt(st);
sag('Dauerdrücken macht müde und langsam', leerBei > 17 && leerBei < 30 && st.pferde[0].v <= W.leer + 0.05, 'müde nach ' + leerBei.toFixed(1) + ' s');
while (st.leer && !st.ende) R.schritt(st);
sag('müde bis wieder ein Viertel Kraft da ist', st.kraft > 0.248 && st.kraft < 0.26, st.kraft.toFixed(3));
sag('Rekord: erst Platz, dann Zeit', R.besser({ platz: 1, zeit: 60 }, { platz: 2, zeit: 50 }) && R.besser({ platz: 2, zeit: 50 }, { platz: 2, zeit: 51 }) && !R.besser({ platz: 3, zeit: 1 }, { platz: 2, zeit: 90 }));
sag('Sterne 3, 2, 1 für Platz 1, 2, 3', [1, 2, 3, 4].map(R.sterne).join() === '3,2,1,0');

console.log(alles ? 'GESAMT: OK' : 'GESAMT: FEHLER');
process.exit(alles ? 0 : 1);
