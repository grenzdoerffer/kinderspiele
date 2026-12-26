// Prüft die Regeln vom Hindernisrennen (spiele/pferdesport/renn-logik.js mit Hürden) mit vielen gerechneten Rennen.
// Aufruf:  node werkzeuge/hindernisrennen-pruefen.js        -> muss "GESAMT: OK" melden
'use strict';
const R = require('../spiele/pferdesport/renn-logik.js');
const W = R.WERTE, S = R.SPRUNG, ANZAHL = 300;
let alles = true;
const sag = (n, ok, mehr) => { alles = alles && ok; console.log((ok ? 'ok    ' : 'FEHLER') + ' ' + n + (mehr ? '  (' + mehr + ')' : '')); };

// Reiter: Kraft (immer, wild, einteilen, profi mit Windschatten), Streuung beim Tippen in Sekunden, Anteil vergessener Sprünge
const ARTEN = { nieSpringen: ['einteilen', 0, 1], hämmern: ['einteilen', 'hammer', 0], dauergas: ['immer', 0.10, 0], anfang: ['wild', 0.18, 0.08], geübt: ['einteilen', 0.10, 0], sehrGut: ['profi', 0.06, 0] };
function rennen(art, stufe, saat) {
  const [gas, streu, vergisst] = ARTEN[art], st = R.neu(stufe, saat, 1, 0, true), r = R.zufall(saat * 7919 + 13), ich = st.pferde[0];
  const gauss = () => { let s = 0; for (let i = 0; i < 12; i++) s += r(); return s - 6; };
  let an = false, wart = 0, wz = 0, tipp = 0, plan = null, planNr = -1, hoch = 0;
  while (!st.ende) {
    const rest = W.laenge - ich.x, dt = W.schritt, h = R.naechste(st, ich);
    if (gas === 'immer') an = true;
    else if (gas === 'wild') { wart -= dt; if (wart < 0) { an = !an; wart = 0.5 + r() * 2.5; } }
    else if (rest < W.spurtAb) an = true;
    else if (an && st.kraft < 0.55) an = false;
    else if (!an && st.kraft > 0.8) an = true;
    R.gas(st, an);
    if (h) {
      if (planNr !== h.nr) { planNr = h.nr; plan = r() < vergisst ? null : streu === 'hammer' ? 0 : gauss() * streu; }
      if (streu === 'hammer') { tipp -= dt; if (tipp < 0) { tipp = 0.16; R.springen(st); } }
      else if (plan !== null && h.rest + ich.v * S.FINGER <= -plan * ich.v) { R.springen(st); }
    }
    wz -= dt;
    if (gas !== 'immer' && wz < 0 && ich.zeit === null && !ich.sprung) {
      const vorn = (b) => st.pferde.filter((p) => p !== ich && R.belegt(p, b) && p.x > ich.x).map((p) => p.x - ich.x), block = Math.min(99, ...vorn(ich.bahn));
      if (gas === 'profi' && !st.wind) for (const d of [-1, 1]) if (R.frei(st, ich, ich.bahn + d) && vorn(ich.bahn + d).some((x) => x > 4 && x < 9)) { R.bahnwechsel(st, d); wz = 0.8; break; }
      if (wz < 0 && (block < 4 || (block < 6.5 && rest < 220))) for (const d of [-1, 1]) if (R.frei(st, ich, ich.bahn + d, 6.5)) { R.bahnwechsel(st, d); wz = 0.6; break; }
    }
    R.schritt(st);
    st.pferde.forEach((p) => { hoch = Math.max(hoch, R.hoehe(st, p, p.x)); });
  }
  return { zeit: ich.zeit, platz: R.platz(st), zahl: ich.zahl, summe: Object.values(ich.zahl).reduce((a, b) => a + b, 0) === st.huerden.length, hoch: hoch };
}
const erg = {}; let gezaehlt = true, fertig = true, hoch = 0;
for (const s of Object.keys(R.HUERDEN)) {
  erg[s] = {};
  for (const a of Object.keys(ARTEN)) {
    const l = [];
    for (let i = 1; i <= ANZAHL; i++) l.push(rennen(a, s, i));
    const m = (f) => l.reduce((n, q) => n + f(q), 0) / l.length;
    gezaehlt = gezaehlt && l.every((q) => q.summe); fertig = fertig && l.every((q) => q.zeit !== null); hoch = Math.max(hoch, ...l.map((q) => q.hoch));
    const e = erg[s][a] = { zeit: m((q) => q.zeit), siege: 100 * m((q) => (q.platz === 1 ? 1 : 0)), podest: 100 * m((q) => (q.platz <= 3 ? 1 : 0)), perfekt: m((q) => q.zahl.perfekt), gut: m((q) => q.zahl.gut), gestreift: m((q) => q.zahl.gestreift), rumpler: m((q) => q.zahl.rumpler) };
    console.log(`      ${s.padEnd(8)}${a.padEnd(12)} Zeit ${e.zeit.toFixed(2)}  Siege ${e.siege.toFixed(0)} %  Podest ${e.podest.toFixed(0)} %  perfekt ${e.perfekt.toFixed(1)}  gut ${e.gut.toFixed(1)}  gestreift ${e.gestreift.toFixed(1)}  Rumpler ${e.rumpler.toFixed(1)}`);
  }
  const e = erg[s];
  sag(s + ': nie springen, Hämmern und Dauerdrücken gewinnen nie', !e.nieSpringen.siege && !e.hämmern.siege && !e.dauergas.siege);
  sag(s + ': genauer springen ist schneller', e.sehrGut.zeit < e.geübt.zeit && e.geübt.zeit < e.anfang.zeit && e.geübt.zeit < e.nieSpringen.zeit);
}
const quote = (n, w, von, bis) => sag(n + ' ' + von + ' bis ' + bis + ' %', w >= von && w <= bis, w.toFixed(0) + ' %');
quote('Leicht, geübt: Siege', erg.leicht.geübt.siege, 55, 85);
quote('Leicht, Anfang: Podest', erg.leicht.anfang.podest, 25, 70);
quote('Mittel, geübt: Siege', erg.mittel.geübt.siege, 15, 45);
quote('Mittel, sehr gut: Siege', erg.mittel.sehrGut.siege, 60, 90);
quote('Schwer, sehr gut: Siege', erg.schwer.sehrGut.siege, 20, 45);
sag('jede Hürde zählt genau einmal, alle kommen ins Ziel', gezaehlt && fertig);
sag('Sprunghöhe höchstens ' + S.HOCH + ' m', hoch <= S.HOCH + 1e-9 && hoch > S.HOCH * 0.98, hoch.toFixed(2));
sag('Hürden: 6, 8, 10', Object.values(R.HUERDEN).map((h) => h.stellen.length).join() === '6,8,10');

// Einzelne Regeln
const vor = (d) => { const st = R.neu('leicht', 3, 1, 0, true), p = st.pferde[0]; p.v = 15; p.x = st.huerden[0] - S.VOR - d + 15 * S.FINGER; const ok = R.springen(st); return { st, p, ok, wie: p.sprung && p.sprung.wie }; };
sag('am Punkt perfekt, daneben gut, weit daneben gestreift', vor(0).wie === 'perfekt' && vor(1.5).wie === 'perfekt' && vor(-1.5).wie === 'perfekt' && vor(3).wie === 'gut' && vor(-3).wie === 'gut' && vor(4.5).wie === 'gestreift' && vor(-4.5).wie === 'gestreift');
{ const q = vor(9); sag('viel zu früh: kein Sprung, Hinweis, danach geht es noch', !q.ok && !q.p.sprung && q.st.ereignisse.some((e) => e.art === 'zufrueh') && ((q.p.x += 9), R.springen(q.st))); }
{ const q = vor(0); sag('im Sprung kein zweiter Sprung und kein Bahnwechsel', !R.springen(q.st) && !R.bahnwechsel(q.st, -1)); }
{ const q = vor(4.5); let v = 0, land = false; while (!land) { R.schritt(q.st); if (q.p.sprung && q.p.sprung.drueber && !v) v = q.p.v; land = q.st.ereignisse.some((e) => e.art === 'land'); } sag('gestreift bremst', v <= S.gestreift.v + 0.01 && q.p.sprung === null, v.toFixed(1) + ' m/s'); }
{ const st = R.neu('leicht', 3, 1, 0, true); let v = 99; for (let i = 0; i < 1200 && st.pferde[0].x < 140; i++) { R.schritt(st); if (st.pferde[0].x > 100) v = Math.min(v, st.pferde[0].v); } sag('nicht gedrückt: Rumpler, deutlich langsamer, kein Sturz', st.pferde[0].zahl.rumpler === 1 && v <= 9.6 && st.pferde[0].x >= 140, v.toFixed(1) + ' m/s'); }
{ const st = R.neu('leicht', 3, 1, 0, true); R.gas(st, true); for (let i = 0; i < 300; i++) R.schritt(st); const v = st.pferde[0].v; R.gas(st, false); for (let i = 0; i < 60; i++) R.schritt(st); sag('„Schneller“ loslassen: das Pferd wird langsamer', st.pferde[0].v < v - 1.5, v.toFixed(1) + ' auf ' + st.pferde[0].v.toFixed(1) + ' m/s'); }
{ const st = R.neu('leicht', 3); sag('Galopprennen bleibt ohne Hürden', !st.huerden.length && !R.springen(st) && !st.pferde[0].zahl); }
console.log(alles ? 'GESAMT: OK' : 'GESAMT: FEHLER');
process.exit(alles ? 0 : 1);
