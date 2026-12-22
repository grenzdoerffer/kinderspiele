// Prüft die Regeln vom Pferdesport (Springreiten) ohne Browser.
// Aufruf:  node werkzeuge/pferdesport-pruefen.js      -> muss "GESAMT: OK" melden
'use strict';
const R = require('../spiele/pferdesport/logik.js');
const W = R.WERTE;
let alles = true;
function sag(name, ok, mehr) { if (!ok) alles = false; console.log((ok ? 'ok    ' : 'FEHLER') + ' ' + name + (mehr ? '  (' + mehr + ')' : '')); }

// Spielt einen Ritt wie die Oberfläche: Bilder mit fps, der Spieler tippt zu festen Uhrzeiten.
// plan(nr, versuch) gibt die Abweichung in Sekunden vom idealen Augenblick zurück oder null (nie tippen).
function ritt(stufeId, plan, fps) {
  const st = R.neu(stufeId), bild = 1 / (fps || 60), v = st.stufe.tempo, ereignisse = [];
  let uhr = 0, rest = 0, tipp = null, schluessel = '';
  for (let i = 0; i < 400 * (fps || 60) && !st.ende; i++) {
    const h = st.stufe.hindernisse[st.nr], k = st.nr + '/' + st.verweigert;
    if (st.modus === 'galopp' && h && schluessel !== k + '/' + st.modus) {
      schluessel = k + '/' + st.modus;
      const d = plan(st.nr, st.verweigert);
      tipp = d === null ? null : uhr + rest + (h.x - W.abstand - st.x) / v + d;   // Uhr des Stands + Weg + Abweichung
    }
    if (st.modus !== 'galopp') schluessel = '';
    // Berührung fällt in dieses Bild: wird vor dem nächsten Bild verarbeitet (wie ein Ereignis im Browser)
    if (tipp !== null && tipp < uhr + bild) { R.tippen(st, rest + Math.max(0, tipp - uhr)); tipp = null; }
    uhr += bild;
    rest = R.weiter(st, rest, bild);
    ereignisse.push(...st.ereignisse.splice(0));
  }
  st.alle = ereignisse;
  return st;
}
const n = R.STUFEN.leicht.hindernisse.length;
const immer = d => () => d;
const nurErstes = d => (nr) => nr === 0 ? d : 0;

console.log('--- Sprungausgänge (am ersten Hindernis, alle anderen genau) ---');
[[0, 'perfekt', 0], [0.07, 'perfekt', 0], [-0.07, 'perfekt', 0], [0.15, 'gut', 0], [-0.2, 'gut', 0],
 [-0.3, 'frueh', 4], [-0.48, 'frueh', 4], [0.27, 'spaet', 4]].forEach(([d, art, fehler]) => {
  const st = ritt('leicht', nurErstes(d));
  sag('Abweichung ' + d + ' s -> ' + art, st.ausgang[0].join() === art && st.fehler === fehler && st.ende, st.ausgang[0].join() + ', ' + st.fehler + ' Fehler');
});
let st = ritt('leicht', (nr, v) => nr === 0 && v === 0 ? 0.5 : 0);
sag('viel zu spät -> verweigert, neuer Anlauf, dann Sprung', st.ausgang[0].join() === 'verweigert,perfekt' && st.fehler === 4 && st.alle.some(e => e.art === 'anlauf'), st.ausgang[0].join());
st = ritt('leicht', (nr, v) => nr === 0 && v === 0 ? null : 0);
sag('nicht getippt -> verweigert', st.ausgang[0].join() === 'verweigert,perfekt' && st.fehler === 4);
st = R.neu('leicht');
while (st.x < 10) R.schritt(st);
sag('Tippen weit vor dem Hindernis löst nichts aus', R.tippen(st, 0) === null && st.modus === 'galopp' && st.fehler === 0);
while (st.x < 26 - W.abstand) R.schritt(st);
R.tippen(st, 0);
sag('Tippen in der Luft bewirkt nichts', R.tippen(st, 0) === null);
st = ritt('leicht', (nr) => nr === 2 ? null : 0);
sag('zweite Verweigerung: vorbeireiten, keine weiteren Punkte', st.ausgang[2].join() === 'verweigert,verweigert,vorbei' && st.fehler === 8 && !st.gefallen[2] && st.ausgang[3].join() === 'perfekt' && st.ende, st.ausgang[2].join() + ', ' + st.fehler);

console.log('--- Ganze Ritte ---');
const genau = ritt('leicht', immer(0));
sag('fehlerfrei und alle perfekt', genau.fehler === 0 && genau.perfekt === n && R.krone(genau) && R.sterne(genau.fehler) === 3);
sag('fehlerfreier Ritt dauert etwa 1 Minute', genau.zeit > 50 && genau.zeit < 70, genau.zeit.toFixed(2) + ' s');
const nie = ritt('leicht', immer(null));
sag('nie getippt: Ritt endet trotzdem', nie.ende && nie.fehler === n * 8 && nie.ausgang.every(a => a.join() === 'verweigert,verweigert,vorbei'), nie.zeit.toFixed(1) + ' s, ' + nie.fehler + ' Fehler');
const dauernd = (() => { const s = R.neu('leicht'); let i = 0; while (!s.ende && i++ < 100000) { R.tippen(s, 0); R.schritt(s); } return s; })();
sag('ununterbrochen getippt: Ritt endet', dauernd.ende, dauernd.fehler + ' Fehler');

console.log('--- 30, 60 und 120 Bilder pro Sekunde ---');
[['genau', immer(0)], ['gemischt', nr => [0.05, -0.15, -0.35, 0.27, null, 0.1, 0.6, 0][nr]], ['nie', immer(null)]].forEach(([name, plan]) => {
  const e = [30, 60, 120].map(f => { const s = ritt('leicht', plan, f); return s.fehler + ' F, ' + s.perfekt + ' P, ' + s.zeit.toFixed(2) + ' s, ' + s.ausgang.map(a => a.join('+')).join(' '); });
  sag(name + ': gleiches Ergebnis', e[0] === e[1] && e[1] === e[2], e[0] === e[1] && e[1] === e[2] ? e[0].split(', ').slice(0, 3).join(', ') : '\n  ' + e.join('\n  '));
});

console.log('--- Wertung ---');
sag('Sterne 0/4/8/12 = 3/2/1/0', [0, 4, 8, 12].map(R.sterne).join() === '3,2,1,0');
sag('Krone nur bei 0 Fehlern und 8 perfekten', !R.krone(ritt('leicht', nurErstes(0.15))) && !R.krone(ritt('leicht', nurErstes(0.27))));
sag('Rekord: weniger Fehler gewinnt, sonst kürzere Zeit', R.besser({ fehler: 0, zeit: 70 }, { fehler: 4, zeit: 50 }) && !R.besser({ fehler: 4, zeit: 50 }, { fehler: 0, zeit: 70 }) &&
  R.besser({ fehler: 4, zeit: 57 }, { fehler: 4, zeit: 58 }) && !R.besser({ fehler: 4, zeit: 58 }, { fehler: 4, zeit: 58 }) && R.besser({ fehler: 8, zeit: 90 }, null));

console.log('--- Simulierte Spieler (je 5000 Ritte) ---');
let saat = 12345;
const zufall = () => (saat = (saat * 1103515245 + 12345) % 2147483648) / 2147483648;
const normal = () => Math.sqrt(-2 * Math.log(zufall() || 1e-9)) * Math.cos(2 * Math.PI * zufall());
function spieler(streuung, anzahl) {
  let ziel = 0, null_ = 0, summe = 0, perfekt = 0; const sternZahl = [0, 0, 0, 0];
  for (let i = 0; i < anzahl; i++) {
    const s = ritt('leicht', () => normal() * streuung);
    ziel += s.fehler <= 8; null_ += s.fehler === 0; summe += s.fehler; perfekt += s.perfekt; sternZahl[R.sterne(s.fehler)]++;
  }
  const p = x => (100 * x / anzahl).toFixed(1) + ' %';
  console.log('  Streuung ' + streuung + ' s: höchstens 8 Fehler ' + p(ziel) + ', fehlerfrei ' + p(null_) + ', im Mittel ' + (summe / anzahl).toFixed(1) + ' Fehler, ' + (perfekt / anzahl).toFixed(1) + ' perfekte Sprünge, Sterne 3/2/1/0: ' + sternZahl.slice().reverse().map(p).join(' / '));
  return { ziel: ziel / anzahl, null_: null_ / anzahl };
}
sag('genauer Spieler (Streuung 0,03 s): 0 Fehler', spieler(0.03, 5000).null_ > 0.99);
sag('ungenauer Spieler (0,15 s): meistens höchstens 8 Fehler', spieler(0.15, 5000).ziel > 0.75);
spieler(0.25, 5000);

console.log(alles ? 'GESAMT: OK' : 'GESAMT: FEHLER');
process.exit(alles ? 0 : 1);
