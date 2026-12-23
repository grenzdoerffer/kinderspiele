// Prüft die Regeln vom Pferdesport (Springreiten) ohne Browser.
// Aufruf:  node werkzeuge/pferdesport-pruefen.js      -> muss "GESAMT: OK" melden
'use strict';
const R = require('../spiele/pferdesport/logik.js');
const W = R.WERTE, HIND = R.STUFEN.leicht.hindernisse, N = HIND.length;
let alles = true;
function sag(name, ok, mehr) { if (!ok) alles = false; console.log((ok ? 'ok    ' : 'FEHLER') + ' ' + name + (mehr !== undefined ? '  (' + mehr + ')' : '')); }
const komma = (z, n) => z.toFixed(n === undefined ? 1 : n).replace('.', ',');

let saat = 12345;
const zufall = () => (saat = (saat * 1103515245 + 12345) % 2147483648) / 2147483648;
const normal = () => Math.sqrt(-2 * Math.log(zufall() || 1e-9)) * Math.cos(2 * Math.PI * zufall());

// Wie ein Spieler die Höhe wählt: so kurz wie möglich, solange noch 0,4 s Spielraum bleiben.
function klug(h, v) {
  for (const d of [0.1, 0.15, 0.2, 0.25]) {
    const f = R.fenster(h, R.bahn(v, d));
    if (f && f[1] - f[0] >= 0.4 * v) return d;
  }
  return 1;
}
const voll = () => 1;

// Ein Ritt wie in der Oberfläche: Bilder mit fps, Eingaben zu festen Uhrzeiten.
//   art: { schnell: "Schneller" halten, hoehe: Wahl der Haltedauer, streuung: Sekunden, plan(nr, versuch) -> Abweichung|null,
//          aufzeichnen: Liste für die Eingaben, abspielen: Liste vorher aufgezeichneter Eingaben }
function ritt(art, fps) {
  const st = R.neu('leicht'), bild = 1 / (fps || 60), ereignisse = [], liste = art.abspielen ? art.abspielen.slice() : [];
  let uhr = 0, rest = 0, ziel = null, schluessel = '', losBei = null, gedrueckt = 0, gasAn = false, maxV = 0;
  const ein = (e) => {
    const versatz = rest + (e.t - uhr);
    if (e.art === 'sprung') R.springen(st, versatz); else if (e.art === 'los') R.loslassen(st, e.dauer); else R.gas(st, e.an, versatz);
    if (art.aufzeichnen) art.aufzeichnen.push(e);
  };
  for (let i = 0; i < 300 * (fps || 60) && !st.ende; i++) {
    if (art.abspielen) while (liste.length && liste[0].t < uhr + bild) ein(liste.shift());
    else {
      if (art.schnell && !gasAn) { gasAn = true; ein({ art: 'gas', an: true, t: uhr }); }
      const h = st.stufe.hindernisse[st.nr];
      if (losBei !== null && losBei < uhr + bild) { ein({ art: 'los', dauer: losBei - gedrueckt, t: losBei }); losBei = null; }
      if (st.modus === 'galopp' && h && !st.wunsch) {
        const k = st.nr + '/' + st.verweigert;
        if (schluessel !== k) { schluessel = k; const d = art.plan ? art.plan(st.nr, st.verweigert) : normal() * (art.streuung || 0); ziel = d; }
        if (ziel !== null) {
          const dauer = (art.hoehe || klug)(h, st.v), f = R.fenster(h, R.bahn(st.v, dauer >= W.vollZeit ? Infinity : dauer));
          const x0 = (f[0] + f[1]) / 2 + ziel * st.v, warte = (x0 - (st.x + st.v * rest)) / st.v;
          if (warte < bild) {
            const t = uhr + Math.max(0, warte);
            ein({ art: 'sprung', t: t }); gedrueckt = t; losBei = t + dauer; ziel = null;
          }
        }
      }
      if (st.modus !== 'galopp' && st.modus !== 'sprung') schluessel = '';
    }
    uhr += bild;
    rest = R.weiter(st, rest, bild);
    maxV = Math.max(maxV, st.v);
    ereignisse.push(...st.ereignisse.splice(0));
  }
  st.alle = ereignisse; st.maxV = maxV;
  return st;
}
const kurz = s => s.fehler + ' F, ' + s.perfekt + ' P, ' + s.zeit.toFixed(2) + ' s, ' + s.ausgang.map(a => a.join('+')).join(' ');

console.log('--- Flugbahnen ---');
const hk = R.bahn(5.5, 0.05), hv = R.bahn(5.5, Infinity), hs = R.bahn(8.5, Infinity);
sag('kurz getippt: Hufe etwa ' + W.hoeheKurz + ' m', Math.abs(hk.gipfel - W.hoeheKurz) < 0.02, komma(hk.gipfel, 2));
sag('voll gehalten: 1,95 m bei Tempo 5,5 und 1,47 m bei 8,5', Math.abs(hv.gipfel - 1.95) < 0.04 && Math.abs(hs.gipfel - 1.47) < 0.04, komma(hv.gipfel, 2) + ' / ' + komma(hs.gipfel, 2));
sag('länger gehalten = höher und weiter', [0.1, 0.15, 0.2, 0.25, 0.3, 0.35].every((d, i, a) => !i || (R.bahn(7, d).gipfel > R.bahn(7, a[i - 1]).gipfel && R.bahn(7, d).T > R.bahn(7, a[i - 1]).T)));

console.log('--- Jedes Hindernis fehlerfrei zu schaffen (Spielraum in Sekunden, voll gehalten) ---');
HIND.forEach((h, i) => {
  const b = [5.5, 8.5].map(v => R.fenster(h, R.bahn(v, Infinity)));
  const s = b.map((f, k) => f ? (f[1] - f[0]) / [5.5, 8.5][k] : 0);
  // Gegenprobe mit den echten Regeln: in der Mitte des Fensters abspringen
  const echt = [5.5, 8.5].map((v, k) => {
    const st = R.neu('leicht'); st.nr = i; st.v = v; st.x = (b[k][0] + b[k][1]) / 2;
    R.springen(st, 0); while (st.modus === 'sprung') { st.gas = false; R.schritt(st); }
    return st.fehler === 0 && st.nr === i + 1;
  });
  sag((i + 1) + ' ' + h.art + ' (' + komma(h.h, 2) + ' m hoch, ' + komma(h.w) + ' m tief)', s[0] > 0.25 && s[1] > 0.2 && echt[0] && echt[1], komma(s[0], 2) + ' s langsam, ' + komma(s[1], 2) + ' s schnell');
});
sag('schnell ist der Spielraum kleiner (jedes Hindernis)', HIND.every(h => { const s = [5.5, 8.5].map(v => { const f = R.fenster(h, R.bahn(v, Infinity)); return (f[1] - f[0]) / v; }); return s[1] < s[0]; }));
let gleich = true;                                  // Fenster und echte Wertung stimmen an den Rändern überein
HIND.forEach((h, i) => [5.5, 7.3, 8.5].forEach(v => [0.1, 0.2, Infinity].forEach(d => {
  const f = R.fenster(h, R.bahn(v, d)); if (!f) return;
  [[f[0] + 0.03, true], [f[1] - 0.03, true], [f[0] - 0.05, false], [f[1] + 0.05, false]].forEach(([x0, frei]) => {
    const st = R.neu('leicht'); st.nr = i; st.v = v; st.x = x0; R.springen(st, 0); if (d !== Infinity) R.loslassen(st, d);
    while (st.modus === 'sprung') R.schritt(st);
    const ohne = !st.gefallen[i];
    // zu früh darf auch heißen: vor dem Hindernis gelandet (dann steht noch nichts in der Wertung)
    if (frei ? !(ohne && st.nr === i + 1) : (ohne && st.nr === i + 1)) { gleich = false; console.log('      Hindernis ' + (i + 1) + ' v ' + v + ' d ' + d + ' x0 ' + x0.toFixed(2) + ' frei ' + frei); }
  });
})));
sag('Markierung und Wertung stimmen überein (Ränder aller Fenster)', gleich);
sag('niedrige Hindernisse gehen mit kurzem Tippen, hohe nicht', [0, 5, 8].every(i => R.fenster(HIND[i], R.bahn(5.5, 0.1))) && [3, 7, 11].every(i => !R.fenster(HIND[i], R.bahn(5.5, 0.1))));
sag('Abstände zwischen 16 und 22 m, unregelmäßig', HIND.slice(1).every((h, i) => h.x - HIND[i].x >= 16 && h.x - HIND[i].x <= 22) && new Set(HIND.slice(1).map((h, i) => h.x - HIND[i].x)).size > 4);

console.log('--- Ausgänge ---');
function einzel(nr, v, d, lage) {                   // Sprung an einem Hindernis; lage: 0 = Fenstermitte, sonst so viele m vor (-) bzw. hinter (+) dem Fenster
  const st = R.neu('leicht'), h = HIND[nr]; st.nr = nr; st.v = v;
  const f = R.fenster(h, R.bahn(v, d));
  st.x = !f ? h.x - 3 : lage > 0 ? f[1] + lage : lage < 0 ? f[0] + lage : (f[0] + f[1]) / 2;
  R.springen(st, 0); if (d !== Infinity) R.loslassen(st, d);
  while (st.modus === 'sprung') R.schritt(st);
  st.grund = (st.ereignisse.find(e => e.art === 'stange') || {}).grund;
  return st;
}
let s = einzel(0, 5.5, 0.1, 0);
sag('niedrig, kurz getippt, Mitte: Perfekt', s.ausgang[0][0] === 'perfekt' && s.fehler === 0, s.ausgang[0][0]);
s = einzel(0, 5.5, Infinity, 0);
sag('niedrig, voll gehalten: fehlerfrei, aber unnötig hoch (nicht perfekt)', s.ausgang[0][0] === 'gut', s.ausgang[0][0]);
s = einzel(3, 5.5, Infinity, 0.4);
sag('zu spät: Stange, 4 Fehler', s.fehler === 4 && s.grund === 'Zu spät', s.grund);
s = einzel(3, 5.5, Infinity, -0.4);
sag('zu früh: Stange, 4 Fehler', s.fehler === 4 && s.grund === 'Zu früh', s.grund);
s = einzel(3, 5.5, 0.1, 0);
sag('zu niedrig: Stange, 4 Fehler', s.fehler === 4 && s.grund === 'Zu niedrig', s.grund);
s = einzel(0, 8.5, 0.1, -9);
sag('viel zu früh: vor dem Hindernis gelandet, noch einmal springen', s.fehler === 0 && s.nr === 0 && s.modus === 'galopp' && R.springen(s, 0) === true);
s = einzel(0, 8.5, Infinity, 0);
sag('hoher Sprung kostet Tempo', s.v < 8.5 - 0.5 && einzel(0, 8.5, 0.1, 0).v > 8.45, komma(s.v, 2) + ' m/s');
s = einzel(3, 8.5, Infinity, 0.4);
sag('Abwurf kostet zusätzlich Tempo', s.fehler === 4 && s.v <= 8.5 - 0.5 - W.stangeKostet + 0.2, komma(s.v, 2) + ' m/s');

let st = ritt({ plan: (nr, v) => nr === 0 && v === 0 ? null : 0 });
sag('nicht gesprungen: verweigert, neuer Anlauf', st.ausgang[0][0] === 'verweigert' && st.ausgang[0].length === 2 && st.fehler >= 4 && st.alle.some(e => e.art === 'anlauf'), st.ausgang[0].join());
st = ritt({ plan: nr => nr === 2 ? null : 0 });
sag('zweite Verweigerung: vorbeireiten, keine weiteren Punkte', st.ausgang[2].join() === 'verweigert,verweigert,vorbei' && st.ausgang[3].length === 1 && !st.gefallen[2] && st.ende, st.ausgang[2].join());
const anlaeufe = R.neu('leicht'); let enge = 99;
for (let i = 0; i < 60000 && !anlaeufe.ende; i++) {
  R.schritt(anlaeufe);
  for (const e of anlaeufe.ereignisse.splice(0)) if (e.art === 'anlauf' && e.nr) enge = Math.min(enge, anlaeufe.x - W.hufe - 0.6 - (HIND[e.nr - 1].x + HIND[e.nr - 1].w / 2));
}
sag('neuer Anlauf reicht nie ins vorige Hindernis', enge > 0, komma(enge, 2) + ' m Luft');

console.log('--- Ritte ohne oder mit unsinniger Eingabe ---');
st = ritt({ plan: () => null });
sag('nie gesprungen: Ritt endet', st.ende && st.fehler === N * 8, komma(st.zeit) + ' s, ' + st.fehler + ' Fehler');
st = ritt({ plan: () => null, schnell: true });
sag('nur "Schneller" gehalten: Ritt endet', st.ende && st.fehler === N * 8, komma(st.zeit) + ' s');
const dauernd = R.neu('leicht'); R.gas(dauernd, true, 0);
for (let i = 0; i < 100000 && !dauernd.ende; i++) { R.springen(dauernd, 0); R.schritt(dauernd); }
sag('"Schneller" gehalten und ununterbrochen gesprungen: Ritt endet', dauernd.ende, dauernd.fehler + ' Fehler');

console.log('--- 30, 60 und 120 Bilder pro Sekunde (dieselben Eingaben zu denselben Uhrzeiten) ---');
[['ruhig, genau', { plan: () => 0 }], ['schnell, gestreut', { streuung: 0.15, schnell: true }], ['gemischt', { schnell: true, plan: (nr, v) => [0.05, -0.15, -0.35, 0.3, null, 0.1, 0.6, 0, -0.9, 0.2, 0, -0.2][nr] }], ['ohne Eingabe', { plan: () => null }]].forEach(([name, art]) => {
  const liste = [];
  ritt(Object.assign({ aufzeichnen: liste }, art), 120);
  const e = [30, 60, 120].map(f => kurz(ritt({ abspielen: liste }, f)));
  const ok = e[0] === e[1] && e[1] === e[2];
  sag(name + ': gleiches Ergebnis', ok, ok ? e[0].split(', ').slice(0, 3).join(', ') : '\n  ' + e.join('\n  '));
});

console.log('--- Wertung ---');
st = ritt({ plan: () => 0 });
sag('genau geritten: 0 Fehler', st.fehler === 0, st.perfekt + ' von ' + N + ' perfekt');
st = ritt({ plan: () => 0, hoehe: (h, v) => { const n = R.noetig(h, v).dauer; return n >= W.vollZeit ? 1 : n + 0.01; } });
sag('passende Höhe und Mitte: alle perfekt, Krone möglich', R.krone(st), st.perfekt + ' von ' + N + ', ' + st.fehler + ' Fehler');
sag('Sterne 0/4/8/12 = 3/2/1/0', [0, 4, 8, 12].map(R.sterne).join() === '3,2,1,0');
sag('Rekord: weniger Fehler gewinnt, sonst kürzere Zeit', R.besser({ fehler: 0, zeit: 50 }, { fehler: 4, zeit: 30 }) && !R.besser({ fehler: 4, zeit: 30 }, { fehler: 0, zeit: 50 }) && R.besser({ fehler: 4, zeit: 30 }, { fehler: 4, zeit: 31 }) && !R.besser({ fehler: 4, zeit: 31 }, { fehler: 4, zeit: 31 }) && R.besser({ fehler: 8, zeit: 90 }, null));

console.log('--- Simulierte Spieler (je 2000 Ritte) ---');
function spieler(name, art, anzahl) {
  saat = 12345;
  let zeit = 0, fehler = 0, frei = 0, acht = 0, perfekt = 0;
  for (let i = 0; i < anzahl; i++) { const x = ritt(art); zeit += x.zeit; fehler += x.fehler; frei += x.fehler === 0; acht += x.fehler <= 8; perfekt += x.perfekt; }
  const m = { zeit: zeit / anzahl, fehler: fehler / anzahl, frei: frei / anzahl, acht: acht / anzahl };
  console.log('  ' + name.padEnd(44) + komma(m.zeit) + ' s, ' + komma(m.fehler) + ' Fehlerpunkte, fehlerfrei ' + komma(100 * m.frei) + ' %, höchstens 8: ' + komma(100 * m.acht) + ' %, perfekt ' + komma(perfekt / anzahl));
  return m;
}
const g1 = spieler('genau (0,03 s), ruhig', { streuung: 0.03 }, 500), g2 = spieler('genau (0,03 s), schnell', { streuung: 0.03, schnell: true }, 500);
const r = spieler('Streuung 0,15 s, ruhig', { streuung: 0.15 }, 2000);
const f = spieler('Streuung 0,15 s, schnell', { streuung: 0.15, schnell: true }, 2000);
const rv = spieler('Streuung 0,15 s, ruhig, immer voll halten', { streuung: 0.15, hoehe: voll }, 2000);
const fv = spieler('Streuung 0,15 s, schnell, immer voll halten', { streuung: 0.15, schnell: true, hoehe: voll }, 2000);
sag('ruhig etwa 42 s', Math.abs(g1.zeit - 42) < 3, komma(g1.zeit));
sag('schnell etwa 27 s', Math.abs(g2.zeit - 27) < 3, komma(g2.zeit));
sag('Streuung 0,15 s: ruhig etwa 5 Fehlerpunkte', r.fehler > 3.5 && r.fehler < 6.5, komma(r.fehler));
sag('Streuung 0,15 s: schnell etwa 9 Fehlerpunkte', f.fehler > 7 && f.fehler < 11, komma(f.fehler));
sag('"immer voll halten" bringt nicht die beste Zeit', f.zeit < fv.zeit - 0.5 && g2.zeit < spieler('genau, schnell, immer voll halten', { streuung: 0.03, schnell: true, hoehe: voll }, 500).zeit - 0.5);

console.log('--- Bild passt zur Wertung ---');
// Sprünge wie im Spiel: Bleibt bei einem sauberen Sprung jeder Huf über der Stange, und berührt bei einem
// Abwurf das Bild die Stange? (Die Zeichnung steht in geometrie.js.)
const G = require('../spiele/pferdesport/geometrie.js');
function ansehen(nr, v, d, x0) {
  const st = R.neu('leicht'), h = HIND[nr]; st.nr = nr; st.v = v; st.x = x0;
  R.springen(st, 0); if (d !== Infinity) R.loslassen(st, d);
  let drin = -9;
  while (st.modus === 'sprung') {
    R.schritt(st);
    const s = st.sprung; if (!s) break;
    const b = R.bahn(s.v, s.dauer), tau = Math.min(b.T, s.t), sb = G.sprungBild(tau / b.T);
    drin = Math.max(drin, G.naehe(h, s.x0 + s.v * s.t, R.hoehe(b, tau), G.lage('sprung', sb.bild, sb.winkel)).d);
  }
  return { gefallen: st.gefallen[nr], drueber: st.nr === nr + 1, drin: drin, plan: G.abwurfPlan(R, h, x0, v, d) };
}
let saubere = 0, tiefste = -9, falsch = 0, abwuerfe = 0, ohne = 0, restMax = 0, senkSumme = 0, hebSumme = 0, hebMax = 0;
HIND.forEach((h, i) => [5.5, 6.5, 7.5, 8.5].forEach(v => [0.1, 0.2, 0.3, Infinity].forEach(d => {
  const f = R.fenster(h, R.bahn(v, d)) || [h.x - 3, h.x - 3];
  const orte = [-0.5, -0.2, -0.08, 0.08, 0.2, 0.5].map(o => (o < 0 ? f[0] : f[1]) + o);
  if (f[1] > f[0]) for (let k = 0; k <= 8; k++) orte.push(f[0] + 0.005 + (f[1] - f[0] - 0.01) * k / 8);
  orte.forEach(x0 => {
    const x = ansehen(i, v, d, x0);
    if (x.gefallen) {
      abwuerfe++;
      if (!x.plan) { ohne++; return; }
      restMax = Math.max(restMax, x.plan.rest); senkSumme += x.plan.senken; hebSumme += x.plan.heben; hebMax = Math.max(hebMax, x.plan.heben);
    } else if (x.drueber) {
      saubere++; tiefste = Math.max(tiefste, x.drin);
      if (x.plan) falsch++;
    }
  });
})));
sag('sauberer Sprung: kein Huf durch die Stange', tiefste <= 0.02, saubere + ' Sprünge, engste Stelle ' + komma(-tiefste * 100) + ' cm Luft');
sag('sauberer Sprung: im Bild fällt nichts', falsch === 0, falsch);
sag('Abwurf: das Bild zeigt die Berührung', ohne === 0 && restMax < 0.06, abwuerfe + ' Abwürfe, ohne Berührung ' + ohne + ', größte Lücke ' + komma(restMax * 100) + ' cm; im Mittel Pferd ' + komma(100 * senkSumme / abwuerfe) + ' cm tiefer, Stange ' + komma(100 * hebSumme / abwuerfe) + ' cm höher (höchstens ' + komma(100 * hebMax) + ' cm)');

console.log(alles ? 'GESAMT: OK' : 'GESAMT: FEHLER');
process.exit(alles ? 0 : 1);
