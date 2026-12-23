// Prüft die Regeln von Blechkrawall ohne Browser. Aufruf: node werkzeuge/blechkrawall-pruefen.js
// Muss "GESAMT: OK" melden.
'use strict';
const pfad = require('path'), dir = pfad.join(__dirname, '..', 'spiele', 'blechkrawall');
const BK = require(pfad.join(dir, 'daten.js'));
require(pfad.join(dir, 'posen.js'));
require(pfad.join(dir, 'gefahr.js'));
require(pfad.join(dir, 'logik.js'));
require(pfad.join(dir, 'ki.js'));
require(pfad.join(dir, 'kamera.js'));
const K = require('./blechkrawall-kaempfe.js');
const L = BK.Logik, W = BK.WERTE, dt = W.schritt;

let fehler = 0;
function sag(name, ok, mehr) { if (!ok) fehler++; console.log((ok ? 'ok     ' : 'FEHLER ') + name + (mehr ? '  (' + mehr + ')' : '')); }

const paare = [['bo', 'kralle'], ['kralle', 'bo']];
const rob = a => BK.ROBOTER[a];

// Spiel mit frei gewählten Robotern und Abstand
function aufbau(a, b, abstand, x) {
  const s = L.neu(a, 'still');
  s.kaempfer[1] = L.neu(b, 'still').kaempfer[0];
  s.kaempfer[1].richtung = -1;
  s.kaempfer[0].x = (x || 0) - abstand / 2; s.kaempfer[1].x = (x || 0) + abstand / 2;
  lauf(s, 0.1);
  return s;
}
function lauf(s, sek, ein) { const n = Math.round(sek / dt); for (let i = 0; i < n; i++) { L.schritt(s, ein ? (typeof ein === 'function' ? ein(i) : ein) : null); if (ein && ein.drueck) ein.drueck.length = 0; } }
const typen = s => s.ereignisse.map(e => e.typ);

// Ein Angriff von Kämpfer i; liefert Ergebnis
function angriff(s, i, art, verteidiger) {
  const v = s.kaempfer[1 - i], akku = v.akku, x = v.x;
  L.starteAngriff(s, i, art, 0);
  let tTreffer = null, t = 0;
  const von = s.ereignisse.length;
  while (t < 1.2) {
    L.schritt(s, i === 1 ? verteidiger : null); t += dt;
    if (tTreffer === null && s.ereignisse.slice(von).some(e => e.typ === 'treffer' || e.typ === 'gedeckt')) tTreffer = s.kaempfer[i].t;
    if (tTreffer !== null) break;
  }
  return { schaden: akku - v.akku, t: tTreffer, weg: Math.abs(v.x - x), ereignisse: s.ereignisse.slice(von).map(e => e.typ) };
}

// ---- 1. Treffer nur in Reichweite ----
for (const [a, b] of paare) {
  const min = rob(a).breite + rob(b).breite, weiten = {};
  for (const art of ['schlag', 'tritt']) {
    let letzter = 0, luecke = false, verfehlt = false;
    for (let d = min; d <= 420; d += 2) {
      const r = angriff(aufbau(a, b, d), 0, art);
      if (r.schaden > 0) { if (verfehlt) luecke = true; letzter = d; } else verfehlt = true;
    }
    weiten[art] = letzter;
    sag(rob(a).name + ' ' + art + ': trifft aus der Nähe, daneben ab Abstand ' + (letzter + 2), letzter > min + 10 && letzter < 260 && !luecke, 'trifft von ' + min + ' bis ' + letzter);
    const fern = aufbau(a, b, letzter + 30);
    const r = angriff(fern, 0, art);
    lauf(fern, 0.5);
    sag(rob(a).name + ' ' + art + ': außer Reichweite kein Schaden, Klang "daneben"', r.schaden === 0 && typen(fern).includes('daneben'));
  }
  sag(rob(a).name + ': Tritt reicht weiter als Schlag', weiten.tritt > weiten.schlag, weiten.schlag + ' / ' + weiten.tritt);
}
sag('Kralle reicht deutlich weiter als Bo', angriff(aufbau('kralle', 'bo', 160), 0, 'schlag').schaden > 0 && angriff(aufbau('bo', 'kralle', 160), 0, 'schlag').schaden === 0);

// ---- 2. Treffermomente ----
for (const [a, b] of paare) for (const art of ['schlag', 'tritt']) {
  const r = angriff(aufbau(a, b, rob(a).breite + rob(b).breite + 20), 0, art);
  const ok = a === 'bo' ? r.t <= 0.12 + 1e-9 : r.t >= 0.3 && r.t <= 0.46;
  sag('Treffermoment ' + rob(a).name + ' ' + art, ok, r.t.toFixed(3) + ' s nach dem Tippen');
}
sag('Tritt dauert länger und ist härter', ['bo', 'kralle'].every(a => rob(a).tritt.tEnde > rob(a).schlag.tEnde && rob(a).tritt.schaden > rob(a).schlag.schaden));
sag('Schaden wie vorgegeben: Bo 6 und 8, Kralle 12 und 15', rob('bo').schlag.schaden === 6 && rob('bo').tritt.schaden === 8 && rob('kralle').schlag.schaden === 12 && rob('kralle').tritt.schaden === 15);

// Reaktion schon im ersten Rechenschritt nach dem Tippen
for (const k of ['schlag', 'tritt', 'sprung']) {
  const s = L.neu('bo', 'still'); lauf(s, 0.2);
  const alt = JSON.stringify([s.kaempfer[0].pose, s.kaempfer[0].y]);
  L.takt(s, 1 / 60, { drueck: [k] });
  sag('Sichtbare Reaktion im nächsten Bild: ' + k, JSON.stringify([s.kaempfer[0].pose, s.kaempfer[0].y]) !== alt);
}

// ---- 3. Decken ----
for (const [a, b] of paare) for (const art of ['schlag', 'tritt']) {
  const d = rob(a).breite + rob(b).breite + 30;
  const offen = angriff(aufbau(a, b, d), 0, art).schaden;
  // Kämpfer 1 steht rechts: "rechts" = weg vom Gegner
  const s = aufbau(b, a, d); const x0 = s.kaempfer[0].x;
  // Spieler (0) deckt mit "links", Gegner (1) greift an
  L.starteAngriff(s, 1, art, 0);
  const akku = s.kaempfer[0].akku; let bewegt = 0, gedeckt = false, t = 0;
  while (t < 0.45) { L.schritt(s, { links: true }); t += dt; if (s.ereignisse.some(e => e.typ === 'gedeckt')) { gedeckt = true; break; } bewegt = Math.max(bewegt, Math.abs(s.kaempfer[0].x - x0)); }
  const schaden = akku - s.kaempfer[0].akku;
  sag(rob(b).name + ' deckt ' + art + ' von ' + rob(a).name + ': höchstens ein Fünftel, bleibt stehen', gedeckt && schaden <= offen / 5 + 1e-9 && schaden >= 0 && bewegt < 0.5 && s.kaempfer[0].aktion === 'deckstarre', schaden.toFixed(2) + ' statt ' + offen + ', bewegt ' + bewegt.toFixed(2));
}
{
  const s = aufbau('bo', 'kralle', 400); const x0 = s.kaempfer[0].x;
  L.starteAngriff(s, 1, 'schlag', 0); lauf(s, 0.2, { links: true });
  sag('Außer Reichweite deckt man nicht, sondern läuft rückwärts', !s.kaempfer[0].decken && s.kaempfer[0].x < x0 - 20);
}
{
  const s = aufbau('bo', 'kralle', 130); const x0 = s.kaempfer[0].x; lauf(s, 0.2, { links: true });
  sag('Ohne Angriff des Gegners: weg laufen ist einfach laufen', !s.kaempfer[0].decken && s.kaempfer[0].x < x0 - 20);
}

// ---- 4. Ducken ----
for (const [a, b] of [['bo', 'kralle'], ['kralle', 'bo'], ['bo', 'bo'], ['kralle', 'kralle']]) {
  const min = rob(a).breite + rob(b).breite;
  // Der Verteidiger ist der Spieler (er hält "Ducken"), der Angreifer steht rechts
  let schlagTrifft = 0, trittFehlt = [];
  for (let d = min; d <= min + 170; d += 2) {
    for (const art of ['schlag', 'tritt']) {
      const messen = duck => {
        const s = aufbau(b, a, d); const ein = duck ? { runter: true } : {};
        lauf(s, 0.2, ein); const akku = s.kaempfer[0].akku;
        L.starteAngriff(s, 1, art, 0); lauf(s, 0.6, ein);
        return akku - s.kaempfer[0].akku;
      };
      const stehend = messen(false), geduckt = messen(true);
      if (art === 'schlag' && geduckt > 0) schlagTrifft++;
      if (art === 'tritt' && stehend > 0 && !geduckt) trittFehlt.push(d);
    }
  }
  sag('Ducken (' + rob(a).name + ' gegen ' + rob(b).name + '): Schlag geht vorbei', schlagTrifft === 0, schlagTrifft + ' Treffer');
  sag('Ducken (' + rob(a).name + ' gegen ' + rob(b).name + '): Tritt trifft trotzdem', trittFehlt.length === 0, 'Fehlschläge bei Abstand ' + (trittFehlt.join(' ') || 'keine'));
}
for (const [a, b] of paare) {
  // echtes Ducken mit Knopf, Gegner greift an
  const d = rob(a).breite + rob(b).breite + 30;
  for (const art of ['schlag', 'tritt']) {
    const s = aufbau(b, a, d); lauf(s, 0.2, { runter: true });
    const akku = s.kaempfer[0].akku; L.starteAngriff(s, 1, art, 0); lauf(s, 0.6, { runter: true });
    const weg = akku - s.kaempfer[0].akku;
    sag('Knopf Ducken: ' + rob(b).name + ' gegen ' + art + ' von ' + rob(a).name, art === 'schlag' ? weg === 0 : weg > 0, weg + ' Schaden');
  }
}

// ---- 5. Treffer bis zum leeren Akku ----
for (const [a, b] of paare) for (const folge of [['schlag'], ['tritt'], ['schlag', 'tritt']]) {
  const s = aufbau(a, b, 120);
  let n = 0;
  while (s.kaempfer[1].akku > 0 && n < 30) {
    lauf(s, 0.7);
    const halb = (rob(a).breite + rob(b).breite + 14) / 2;
    s.kaempfer[0].x = -halb; s.kaempfer[1].x = halb;
    for (const f of s.kaempfer) { f.schutz = 0; f.schub = 0; f.folge = 0; }
    if (angriff(s, 0, folge[n % folge.length]).schaden > 0) n++; else break;
  }
  const soll = Math.ceil(100 / (folge.reduce((s, x) => s + rob(a)[x].schaden, 0) / folge.length));
  sag(rob(a).name + ' leert Akku von ' + rob(b).name + ' mit ' + folge.join('+'), Math.abs(n - soll) <= 1, n + ' Treffer');
}
{
  const s = aufbau('kralle', 'bo', 130); s.kaempfer[1].akku = 1; angriff(s, 0, 'schlag'); lauf(s, 1);
  sag('Leerer Akku: Verlierer setzt sich hin', s.kaempfer[1].aktion === 'sitzen' && typen(s).includes('leer'));
  lauf(s, W.sitzPause + W.aufstehen + 0.2);
  sag('Nach kurzer Pause volle Akkus und weiter', s.kaempfer[1].aktion === 'frei' && s.kaempfer[1].akku === 100 && s.kaempfer[0].akku === 100);
}

// ---- 6. Kein endloses Festhalten ----
for (const [a, b] of paare) for (const art of ['schlag', 'tritt']) for (const ort of [0, 400, -400]) {
  const d = rob(a).breite + rob(b).breite + 10;
  const s = aufbau(a, b, d, ort === 0 ? 0 : ort > 0 ? 450 - rob(b).breite - d / 2 : -450 + rob(a).breite + d / 2);
  let maxFolge = 0, folge = 0, frei = false, treffer = 0;
  for (let i = 0; i < 6 / dt; i++) {
    const f = s.kaempfer[0], v = s.kaempfer[1];
    // Angreifer drückt ununterbrochen und läuft nach
    const nah = v.x - f.x < rob(a)[art].reichweite - 14;
    const ein = { rechts: !nah, drueck: nah && i % 6 === 0 ? [art] : [] };
    const n = s.ereignisse.length;
    L.schritt(s, ein);
    for (const e of s.ereignisse.slice(n)) { if (e.typ === 'treffer') { folge++; treffer++; maxFolge = Math.max(maxFolge, folge); } if (e.typ === 'weg') { folge = 0; frei = true; } }
    if (v.aktion === 'frei' && v.schutz <= 0 && L.restZeit(v) === 0 && f.aktion === 'frei' && folge > 0 && v.folgeAlter > W.folgeZeit) folge = 0;
  }
  sag(rob(a).name + ' ' + art + ' Dauerfeuer ' + (ort === 0 ? 'in der Mitte' : ort > 0 ? 'an der rechten Wand' : 'an der linken Wand') + ': höchstens ' + rob(a).folgeMax + ' in Folge', maxFolge <= rob(a).folgeMax && treffer >= 4, 'höchstens ' + maxFolge + ', gesamt ' + treffer);
}
for (const [a, b] of paare) {
  // Nach dem dritten Treffer kann der Getroffene wirklich handeln (decken/ schlagen)
  const s = aufbau(b, a, rob(a).breite + rob(b).breite + 10);
  let handelt = false;
  for (let k = 0; k < rob(a).folgeMax; k++) { s.kaempfer[0].x = -60; s.kaempfer[1].x = 60; s.kaempfer[0].schutz = 0; L.starteAngriff(s, 1, 'schlag', 0); for (let t = 0; t < 0.9; t += dt) { L.schritt(s, null); } }
  lauf(s, 0.2);
  const abstand = s.kaempfer[1].x - s.kaempfer[0].x;
  L.schritt(s, { drueck: ['schlag'] }); handelt = s.kaempfer[0].aktion === 'schlag';
  sag(rob(b).name + ' nach einer vollen Trefferfolge weit weg und handlungsfähig', handelt && abstand > rob(a).tritt.reichweite, 'Abstand ' + abstand.toFixed(0));
}

// ---- 7. Arena und Durchlaufen (wilde Eingaben) ----
for (const art of ['bo', 'kralle']) for (const geg of ['still', 'langsam', 'schnell']) {
  const s = L.neu(art, geg, 7);
  let z = 99, raus = 0, durch = 0, kaputt = 0;
  const r = () => (z = (z * 48271) % 2147483647) / 2147483647;
  let ein = {};
  for (let i = 0; i < 120 / dt; i++) {
    if (i % 24 === 0) { ein = { links: r() < 0.3, rechts: r() < 0.45, runter: r() < 0.12, drueck: [] }; const k = r(); if (k < 0.2) ein.drueck.push('schlag'); else if (k < 0.35) ein.drueck.push('tritt'); else if (k < 0.45) ein.drueck.push('sprung'); }
    L.schritt(s, ein); ein.drueck.length = 0; s.ereignisse.length = 0;
    const a = s.kaempfer[0], b = s.kaempfer[1], ra = rob(a.art).breite, rb = rob(b.art).breite;
    if (a.x < -450 + ra - 0.01 || b.x > 450 - rb + 0.01 || a.x > 450 - ra || b.x < -450 + rb) raus++;
    if (b.x - a.x < ra + rb - 0.01) durch++;
    if (![a.x, a.y, b.x, b.y, a.akku, b.akku, a.pose.hy, a.pose.vH.x].every(Number.isFinite)) kaputt++;
  }
  sag(rob(art).name + ' gegen "' + BK.GEGNER[geg].name + '": 2 Minuten wild, niemand raus oder durch den anderen', !raus && !durch && !kaputt, 'raus ' + raus + ', durch ' + durch + ', ungültig ' + kaputt);
}

for (const art of ['bo', 'kralle']) {
  const s = L.neu(art, 'still'); const f = s.kaempfer[0]; s.kaempfer[1].x = 400; lauf(s, 0.3, { rechts: true });
  const x = f.x; L.schritt(s, { rechts: true, drueck: ['schlag'] }); lauf(s, 0.2, { rechts: true });
  sag(rob(art).name + ': Laufen und Schlagen gehen gleichzeitig', f.aktion === 'schlag' && f.x > x + 10, 'weiter um ' + (f.x - x).toFixed(0));
}

// ---- 8. Puffer ----
for (const art of ['bo', 'kralle']) {
  const ende = rob(art).schlag.tEnde;
  const probe = vorEnde => {
    const s = L.neu(art, 'still'); lauf(s, 0.1);
    L.schritt(s, { drueck: ['schlag'] });
    lauf(s, ende - vorEnde - dt);
    L.schritt(s, { drueck: ['tritt'] });
    lauf(s, vorEnde + 0.05);
    return s.kaempfer[0].aktion;
  };
  sag(rob(art).name + ': Knopf 0,12 s vor Ende wird danach ausgeführt', probe(0.12) === 'tritt', probe(0.12));
  sag(rob(art).name + ': Knopf 0,25 s vor Ende verfällt', ende <= 0.3 ? probe(0.25) !== 'tritt' : probe(0.25) === 'frei' || probe(0.25) === 'schlag', probe(0.25));
}

// ---- 9. Gleiches Ergebnis bei 60 und 120 Bildern ----
for (const art of ['bo', 'kralle']) for (const geg of ['langsam', 'schnell']) {
  const lauf60 = hz => {
    const s = L.neu(art, geg, 4242);
    for (let b = 0; b < 60 * hz; b++) {
      const sek = Math.floor(b / hz * 4) / 4, ersteZeit = b % (hz / 4) === 0;
      const k = Math.floor(sek * 4) % 11;
      const ein = { rechts: k < 4, links: k === 7 || k === 8, runter: k === 9, drueck: ersteZeit ? (k === 2 || k === 5 ? ['schlag'] : k === 3 ? ['tritt'] : k === 10 ? ['sprung'] : []) : [] };
      L.takt(s, 1 / hz, ein);
    }
    return JSON.stringify(s.kaempfer.map(f => [f.x, f.y, f.akku, f.aktion, f.t, f.phase])) + s.zeit.toFixed(6) + '#' + s.ereignisse.filter(e => e.typ === 'treffer' || e.typ === 'gedeckt').length;
  };
  const a = lauf60(60), b = lauf60(120);
  sag('60 und 120 Bilder/s gleich: ' + rob(art).name + ', ' + BK.GEGNER[geg].name, a === b, 'Treffer ' + a.split('#')[1] + (a === b ? '' : ' / ' + b.split('#')[1]));
}

// ---- 10. Übungsgegner ----
{
  const zeiten = geg => { const s = L.neu('bo', geg, 5); const t = []; for (let i = 0; i < 60 / dt; i++) { L.schritt(s, null); for (const e of s.ereignisse) if (e.typ === 'schlag' || e.typ === 'tritt') t.push(s.zeit); s.ereignisse.length = 0; } return t; };
  sag('Steht still: greift nie an', zeiten('still').length === 0);
  const l = zeiten('langsam'), abst = l.slice(1).map((t, i) => t - l[i]);
  sag('Schlägt langsam: alle 2 bis 3 Sekunden', abst.length > 10 && Math.min(...abst) >= 2 - dt && Math.max(...abst) <= 3 + 2 * dt, Math.min(...abst).toFixed(1) + ' bis ' + Math.max(...abst).toFixed(1) + ' s');
  const sn = zeiten('schnell');
  sag('Schlägt schnell: öfter als langsam', sn.length > l.length * 1.6, sn.length + ' gegen ' + l.length + ' in 60 s');
  const s = L.neu('bo', 'langsam', 5); while (!s.kaempfer[1].tHit) L.schritt(s, null);
  sag('Langsamer Gegner holt gut sichtbar aus', s.kaempfer[1].tHit >= 0.55, s.kaempfer[1].tHit + ' s');
}

// ---- 11. Laufen: Füße rutschen nicht ----
for (const art of ['bo', 'kralle']) for (const richtung of ['rechts', 'links']) {
  const s = L.neu(art, 'still'); const f = s.kaempfer[0]; lauf(s, 0.3); if (richtung === 'links') f.x = 0;
  s.kaempfer[1].x = 400; lauf(s, 0.25, { [richtung]: true });
  let max = 0, alt = null, n = 0;
  for (let i = 0; i < 0.9 / dt; i++) {
    L.schritt(s, { [richtung]: true });
    const p = [f.pose.vF, f.pose.hF].map(q => ({ x: f.x + q.x, boden: q.y <= rob(art).fuss * 0.5 + 0.01 }));
    if (alt) p.forEach((q, k) => { if (q.boden && alt[k].boden) { max = Math.max(max, Math.abs(q.x - alt[k].x)); n++; } });
    alt = p;
  }
  sag(rob(art).name + ' läuft ' + richtung + ': Fuß am Boden rutscht nicht', max < 0.3 && n > 40, 'größte Bewegung ' + max.toFixed(3));
}

// ---- 12. Runden ----
const kampf = (art, stufe, saat) => L.neuKampf(art || 'bo', stufe || 'mittel', saat || 3);
const ohneGegner = s => { s.ki = [null, null]; return s; };
const zuKampf = s => { lauf(s, W.zaehlen + 0.05); return s; };
// Runde über die Zeit beenden, mit vorgegebenen Akkus und Treffern
function zeitAus(s, akku0, akku1, t0, t1) {
  if (s.phase === 'bereit') zuKampf(s);
  s.kaempfer[0].akku = akku0; s.kaempfer[1].akku = akku1; s.treffer = [t0 || 0, t1 || 0]; s.zeitRest = dt;
  L.schritt(s, null);
}
{
  const s = ohneGegner(kampf());
  const x = s.kaempfer[0].x; lauf(s, 0.5, { rechts: true, drueck: ['schlag'] });
  sag('Vor der Runde wird gezählt, Eingaben wirken noch nicht', s.phase === 'bereit' && s.kaempfer[0].x === x && s.kaempfer[0].aktion === 'frei');
  lauf(s, W.zaehlen);
  sag('Gezählt wird 3, 2, 1, Los', s.ereignisse.filter(e => e.typ === 'zaehl').map(e => e.zahl).join() === '3,2,1' && typen(s).includes('los') && s.phase === 'kampf');
  const z = s.zeitRest; lauf(s, 2);
  sag('Die Runde dauert 60 Sekunden', W.rundenZeit === 60 && Math.abs(z - s.zeitRest - 2) < 0.02);
}
{
  const s = ohneGegner(kampf()); zuKampf(s); lauf(s, 60.1);
  sag('Ohne Treffer läuft die Zeit ab und die Runde endet', s.phase !== 'kampf' && s.zeitRest < 1e-6);
}
for (const [a0, a1, w] of [[80, 40, 0], [30, 70, 1]]) {
  const s = ohneGegner(kampf()); zeitAus(s, a0, a1);
  sag('Zeit um: der vollere Akku gewinnt (' + a0 + ' gegen ' + a1 + ')', s.rundenSieger === w && s.punkte[w] === 1);
}
for (const [t0, t1, w] of [[3, 5, 1], [5, 3, 0], [4, 4, 0]]) {
  const s = ohneGegner(kampf()); zeitAus(s, 50, 50);
  const erst = s.rundenSieger === -1 && s.punkte.join() === '0,0';
  lauf(s, W.rundenPause + 0.05);
  const wieder = s.phase === 'bereit' && s.runde === 1 && s.kaempfer[0].akku === 100 && s.kaempfer[0].x === -W.startAbstand / 2 && s.kaempfer[1].x === W.startAbstand / 2;
  zeitAus(s, 50, 50, t0, t1);
  sag('Gleichstand: einmal wiederholt, dann ' + t0 + ':' + t1 + ' Treffer → ' + (w ? 'Gegner' : 'Spielerin'), erst && wieder && s.rundenSieger === w);
}
for (const w of [0, 1]) {
  const s = ohneGegner(kampf());
  for (let r = 0; r < 2; r++) {
    zuKampf(s); s.kaempfer[1 - w].akku = 1; L.starteAngriff(s, w, 'schlag'); s.kaempfer[0].x = -55; s.kaempfer[1].x = 55; s.kaempfer[w].aktion = 'schlag';
    lauf(s, 0.6);
    sag('Leerer Akku beendet Runde ' + (r + 1) + ' für ' + (w ? 'den Gegner' : 'die Spielerin'), s.phase === 'rundenende' && s.punkte[w] === r + 1);
    lauf(s, 1);
    if (r === 0) sag('Sieger jubelt, Verlierer setzt sich', s.kaempfer[w].aktion === 'jubel' && s.kaempfer[1 - w].aktion === 'sitzen');
    lauf(s, W.rundenPause);
  }
  sag('Wer zwei Runden hat, gewinnt den Kampf (' + (w ? 'Gegner' : 'Spielerin') + ')', s.phase === 'fertig' && s.sieger === w && typen(s).includes('ende') && s.kaempfer[w].aktion === 'jubel');
}

// ---- 13. Stufen und Decken von selbst ----
sag('Reaktionszeiten 0,7 / 0,45 / 0,28 s', BK.STUFEN.leicht.reaktion === 0.7 && BK.STUFEN.mittel.reaktion === 0.45 && BK.STUFEN.schwer.reaktion === 0.28);
sag('Leicht greift einzeln an, Mittel 2 bis 3 nacheinander', BK.STUFEN.leicht.folge.join() === '1,1' && BK.STUFEN.mittel.folge.join() === '2,3');
for (const stufe of ['leicht', 'mittel', 'schwer']) for (const art of ['bo', 'kralle']) {
  const s = ohneGegner(kampf(art, stufe)); zuKampf(s); s.kaempfer[0].x = -50; s.kaempfer[1].x = 50; s.ereignisse.length = 0;
  L.starteAngriff(s, 1, 'schlag'); lauf(s, 0.7, {});
  const gedeckt = typen(s).includes('gedeckt');
  sag(BK.STUFEN[stufe].name + ', ' + rob(art).name + ' bleibt stehen: ' + (stufe === 'leicht' ? 'deckt von selbst' : 'deckt nicht von selbst'), gedeckt === (stufe === 'leicht') && typen(s).includes('treffer') !== gedeckt);
}

// ---- 14. Gegner: Reaktionszeit, keine Knopfdrücke ----
function mitschrift(s, sek, ein) {
  const echt = BK.KI.eingabe, liste = [];
  BK.KI.eingabe = (sp, i, d) => { const e = echt(sp, i, d); if (i === 1) liste.push([e.links, e.rechts, e.hoch, e.runter, e.drueck.join()].join()); return e; };
  for (let n = 0; n < Math.round(sek / dt); n++) L.schritt(s, ein(n));
  BK.KI.eingabe = echt;
  return liste;
}
for (const stufe of ['leicht', 'mittel', 'schwer']) for (const art of ['bo', 'kralle']) {
  const P = BK.STUFEN[stufe], T = Math.round(0.05 / dt), verz = Math.round(P.reaktion / dt);
  let frueh = 0, spaeter = 0;
  for (let saat = 1; saat <= 20; saat++) {
    const lief = mit => { const s = zuKampf(kampf(art, stufe, saat)); return mitschrift(s, 2.5, n => ({ drueck: mit && n === T ? ['schlag'] : [] })); };
    const a = lief(false), b = lief(true);
    const erst = a.findIndex((x, k) => x !== b[k]);
    if (erst >= 0 && erst < T + verz) frueh++; if (erst >= T + verz) spaeter++;
  }
  sag('Gegner ' + P.name + ' (' + rob(art).name + ' gegenüber): merkt einen Angriff frühestens nach ' + P.reaktion + ' s', frueh === 0, 'danach anders in ' + spaeter + ' von 20');
}
{
  // Ein Knopf, der nichts Sichtbares auslöst (mitten im Schlag zu früh gedrückt), ändert beim Gegner nichts
  let gleich = true;
  for (let saat = 1; saat <= 20; saat++) {
    const lief = mit => { const s = zuKampf(kampf('kralle', 'schwer', saat)); return mitschrift(s, 3, n => ({ drueck: n === 10 ? ['tritt'] : mit && n === 20 ? ['schlag'] : [] })); };
    gleich = gleich && lief(false).join(';') === lief(true).join(';');
  }
  sag('Gegner liest keine Knopfdrücke', gleich);
  // Verteidigen erst nach der Reaktionszeit: Kralle holt aus, der Gegner deckt immer
  for (const stufe of ['mittel', 'schwer']) {
    const s = zuKampf(kampf('kralle', stufe, 9)); s.ki[1].p.deck = 1; s.ki[1].p.weich = 0; s.kaempfer[0].x = -70; s.kaempfer[1].x = 70;
    s.ki[1].ruhe = 9; s.ki[1].gehen = 0; s.ki[1].denk = 9; lauf(s, 0.6);
    let n = 0;
    const l = mitschrift(s, 0.6, k => ({ drueck: k === 0 ? ['tritt'] : [] }));
    n = l.findIndex(x => x.split(',')[1] === 'true');
    sag('Gegner ' + BK.STUFEN[stufe].name + ' geht erst nach ' + BK.STUFEN[stufe].reaktion + ' s in Deckung', n < 0 ? BK.STUFEN[stufe].reaktion >= 0.43 : n * dt >= BK.STUFEN[stufe].reaktion - 2 * dt, n < 0 ? 'zu spät für diesen Tritt' : (n * dt).toFixed(3) + ' s');
  }
}

// ---- 15. Ganze Kämpfe: niemand wird festgehalten, nichts ragt aus dem Bild ----
const ANSICHTEN = { '1180x820': { breite: 1180, hoehe: 587, oben: 70, seite: 8 }, '844x390': { breite: 844, hoehe: 252, oben: 32, seite: 124 }, '667x331': { breite: 667, hoehe: 198, oben: 32, seite: 124 }, '1366x768': { breite: 1366, hoehe: 535, oben: 70, seite: 8 } };
for (const name in ANSICHTEN) {
  const mass = ANSICHTEN[name];
  let raus = 0, maxFolge = { bo: 0, kralle: 0 }, sprung = 0, bilder = 0, haengt = 0, mMin = 99, mSteh = 0;
  for (let saat = 1; saat <= 6; saat++) for (const art of ['bo', 'kralle']) {
    const s = L.neuKampf(art, ['leicht', 'mittel', 'schwer'][saat % 3], saat * 977, K.SPIELERINNEN.geuebt);
    const hoch = BK.Kamera.bauhoehe(s.kaempfer.map(f => f.art)), kam = BK.Kamera.neu();
    const folge = [0, 0]; let alt = 0;
    for (let n = 0; n < 400 / dt && s.phase !== 'fertig'; n++) {
      L.schritt(s, null);
      for (const e of s.ereignisse) {
        if (e.typ === 'treffer') { folge[e.wer]++; folge[1 - e.wer] = 0; maxFolge[e.art] = Math.max(maxFolge[e.art], folge[e.wer]); }
        if (e.typ === 'weg' || e.typ === 'runde') folge[0] = folge[1] = 0;
      }
      s.ereignisse.length = 0;
      // Eine Folge endet auch, wenn zu lange nichts kommt
      for (let i = 0; i < 2; i++) if (s.kaempfer[1 - i].folgeAlter > rob(s.kaempfer[i].art).folgeZeit) folge[i] = 0;
      if (n % 2) continue;
      const boxen = s.kaempfer.map(f => BK.Posen.umriss(rob(f.art), f));
      BK.Kamera.schritt(kam, 2 * dt, boxen, mass, hoch);
      const X = x => mass.breite / 2 + (x - kam.cx) * kam.m, Y = y => kam.boden - y * kam.m;
      for (const b of boxen) if (X(b.l) < -0.5 || X(b.r) > mass.breite + 0.5 || Y(b.o) < mass.oben - 0.5 || Y(b.u) > mass.hoehe + 0.5) raus++;
      if (alt && Math.abs(kam.m / alt - 1) > 0.05) sprung++;
      alt = kam.m; bilder++; mMin = Math.min(mMin, kam.m);
    }
    if (s.phase !== 'fertig') haengt++;
  }
  sag(name + ': kein Teil verlässt das Bild oder ragt in die Leisten (12 ganze Kämpfe)', raus === 0 && haengt === 0, raus + ' Verstöße, ' + bilder + ' Bilder, kleinster Maßstab ' + mMin.toFixed(2));
  sag(name + ': Ansicht zoomt ohne Sprünge', sprung / bilder < 0.002, sprung + ' von ' + bilder + ' Bildern mit mehr als 5 % Änderung');
  sag(name + ': in ganzen Kämpfen höchstens 3 Treffer in Folge bei Bo, 2 bei Kralle', maxFolge.bo <= 3 && maxFolge.kralle <= 2, 'Bo ' + maxFolge.bo + ', Kralle ' + maxFolge.kralle);
}

// ---- 16. Kampf bei 60 und 120 Bildern gleich ----
for (const stufe of ['leicht', 'mittel', 'schwer']) for (const art of ['bo', 'kralle']) {
  const lauf2 = hz => {
    const s = L.neuKampf(art, stufe, 4711);
    for (let b = 0; b < 90 * hz; b++) {
      const sek = Math.floor(b / hz * 4), k = sek % 11, erst = b % (hz / 4) === 0;
      L.takt(s, 1 / hz, { rechts: k < 4, links: k === 7 || k === 8, runter: k === 9, drueck: erst ? (k === 2 || k === 5 ? ['schlag'] : k === 3 ? ['tritt'] : k === 10 ? ['sprung'] : []) : [] });
    }
    return JSON.stringify([s.kaempfer.map(f => [f.x, f.y, f.akku, f.aktion, f.t]), s.punkte, s.phase, s.runde]);
  };
  const a = lauf2(60), b = lauf2(120);
  sag('60 und 120 Bilder/s gleich: Kampf ' + BK.STUFEN[stufe].name + ' mit ' + rob(art).name, a === b, a === b ? '' : a + ' / ' + b);
}

// ---- 17. Übung ----
for (const art of ['bo', 'kralle']) {
  const s = L.neuUebung(art); const gesehen = [];
  let ausholen = 0;
  for (let n = 0; n < 60 / dt && !s.uebung.fertig; n++) {
    const a = s.kaempfer[0], b = s.kaempfer[1], u = s.uebung, ein = { drueck: [] };
    if (u.schritt < 2) { if (b.x - a.x > 100) ein.rechts = true; else if (n % 120 === 0) ein.drueck.push(u.schritt ? 'tritt' : 'schlag'); }
    else if (b.aktion === 'schlag') { ein.links = true; ausholen = Math.max(ausholen, b.tHit); }
    L.schritt(s, ein);
    if (gesehen[gesehen.length - 1] !== u.schritt) gesehen.push(u.schritt);
  }
  sag(rob(art).name + ': Übung in drei Schritten (schlagen, treten, decken), Gegner holt langsam aus', s.uebung.fertig && gesehen.join() === '0,1,2' && ausholen >= 1.5 && s.kaempfer[1].akku === 100, gesehen.join() + ', Ausholen ' + ausholen + ' s');
}
{
  const s = L.neuUebung('bo'); s.uebung.schritt = 2; let nochmal = 0;
  for (let n = 0; n < 12 / dt; n++) { L.schritt(s, {}); for (const e of s.ereignisse.splice(0)) if (e.typ === 'nochmal') nochmal++; }
  sag('Übung: wer beim Decken stehen bleibt, bekommt einen neuen Versuch', !s.uebung.fertig && s.uebung.erledigt < 0 && nochmal >= 2, nochmal + ' Versuche');
}

// ---- 17b. Gefahren der Arenen ----
const ARENEN = Object.keys(BK.ARENEN);
// Kampf in einer Arena, in dem niemand etwas tut und die Gefahr sofort beginnt
function gefahrSpiel(arena, art, x0, x1, saat) {
  const s = L.neuKampf(art, 'mittel', saat || 5, null, arena);
  s.phase = 'kampf'; s.ki = [null, null]; s.gefahr.warte = 0; s.kaempfer[0].x = x0; s.kaempfer[1].x = x1;
  return s;
}
for (const arena of ARENEN) {
  const N = BK.ARENEN[arena], G = BK.GEFAHREN[N.gefahr];
  // Vorwarnung und Pausen in ganzen Kämpfen
  let kurz = 9, frueh = 9, n = 0, zuSpaet = 0;
  for (let saat = 1; saat <= 20; saat++) {
    const s = L.neuKampf(saat % 2 ? 'bo' : 'kralle', ['leicht', 'mittel', 'schwer'][saat % 3], saat * 311, K.SPIELERINNEN.geuebt, arena);
    let warn = -1, los = 0;
    for (let i = 0; i < 400 / dt && s.phase !== 'fertig'; i++) {
      L.schritt(s, null);
      for (const e of s.ereignisse.splice(0)) {
        if (e.typ === 'los') los = s.zeit;
        if (e.typ === 'warnung') { warn = s.zeit; frueh = Math.min(frueh, s.zeit - los); }
        if (e.typ === 'gefahr') { n++; kurz = Math.min(kurz, s.zeit - warn); if (s.phase !== 'kampf') zuSpaet++; }
      }
    }
  }
  sag(N.name + ': jede Gefahr mindestens 1,4 s vorher angekündigt, nie in den ersten 7 s einer Runde', n > 20 && kurz >= 1.4 && frueh >= 7 && zuSpaet === 0, n + ' Gefahren, kürzeste Vorwarnung ' + kurz.toFixed(2) + ' s, früheste nach ' + frueh.toFixed(1) + ' s');
  // Schaden, nie der letzte Rest
  for (const art of ['bo', 'kralle']) {
    const s = gefahrSpiel(arena, art, arena === 'mole' ? -400 : -60, arena === 'mole' ? -290 : 60);
    if (N.gefahr === 'magnet') { lauf(s, 0.05); s.gefahr.x = s.kaempfer[0].x; }
    s.kaempfer[0].akku = 3;
    lauf(s, G.warnung + G.dauer + 0.8);
    const f = s.kaempfer[0], g = s.kaempfer[1];
    sag(N.name + ': wer stehen bleibt, wird erwischt (' + rob(art).name + '), der letzte Rest Akku bleibt', f.akku === 1 && (arena !== 'dock' || g.akku === 100 - G.schaden) && s.phase === 'kampf', 'Akku ' + f.akku + ' / ' + g.akku);
    sag(N.name + ': danach stehen beide wieder am Boden und sind frei (' + rob(art).name + ')', s.kaempfer.every(k => k.y === 0 && k.aktion === 'frei'), s.kaempfer.map(k => k.aktion + ' ' + k.y.toFixed(1)).join());
  }
}
// Ausweichen muss jeder Roboter schaffen, auch mit 0,6 s Bedenkzeit
for (const art of ['bo', 'kralle']) {
  const R = rob(art), W2 = BK.GEFAHREN;
  let gut = 0, alle = 0;
  for (const dir of [1, -1]) for (const x of [-250, 0, 250]) {
    const s = gefahrSpiel('dock', art, x, 430); lauf(s, 0.05); s.gefahr.dir = dir;
    for (let i = 0; i < 4.2 / dt; i++) {
      const an = s.gefahr.phase === 'aktiv' ? (s.kaempfer[0].x - s.gefahr.x) * dir / W2.welle.tempo : 9;
      L.schritt(s, { drueck: an > 0 && an < R.sprung / W.schwerkraft * 0.95 ? ['sprung'] : [] });
    }
    alle++; if (s.kaempfer[0].akku === 100) gut++;
  }
  sag('Welle: ' + R.name + ' kann von jeder Stelle darüberspringen', gut === alle, gut + ' von ' + alle);
  // Spielraum beim Absprung: so viele Sekunden lang führt ein Tipp zum Ziel
  let fenster = 0;
  for (let v = 0; v < 0.9; v += 0.02) {
    const s = gefahrSpiel('dock', art, 0, 430); lauf(s, 0.05); s.gefahr.dir = 1; let ab = false;
    for (let i = 0; i < 4.2 / dt; i++) {
      const an = s.gefahr.phase === 'aktiv' ? -s.gefahr.x / W2.welle.tempo : 9;
      const jetzt = !ab && an <= v; if (jetzt) ab = true;
      L.schritt(s, { drueck: jetzt ? ['sprung'] : [] });
    }
    if (s.kaempfer[0].akku === 100) fenster += 0.02;
  }
  sag('Welle: ' + R.name + ' hat beim Absprung mindestens 0,25 s Spielraum', fenster >= 0.25, fenster.toFixed(2) + ' s');
  const m = gefahrSpiel('schrott', art, 0, 430); lauf(m, 0.05); m.gefahr.x = 0;
  lauf(m, 0.6); lauf(m, 4, { links: true });
  sag('Magnet: ' + R.name + ' kommt aus der Mitte des Kreises rechtzeitig weg', m.kaempfer[0].akku === 100);
  const t = gefahrSpiel('mole', art, -450 + R.breite, 430); lauf(t, 0.05); t.gefahr.dir = 1;
  lauf(t, 0.6); lauf(t, 4, { rechts: true });
  sag('Sturmwelle: ' + R.name + ' kommt ganz vom Rand rechtzeitig weg', t.kaempfer[0].akku === 100);
}
for (const arena of ARENEN) for (const art of ['bo', 'kralle']) {
  const eins = hz => {
    const s = L.neuKampf(art, 'schwer', 991, null, arena);
    for (let b = 0; b < 60 * hz; b++) { const k = Math.floor(b / hz * 4) % 9; L.takt(s, 1 / hz, { rechts: k < 4, links: k === 7, drueck: b % (hz / 4) === 0 ? (k === 2 ? ['schlag'] : k === 5 ? ['sprung'] : []) : [] }); }
    return JSON.stringify([s.kaempfer.map(f => [f.x, f.y, f.akku, f.aktion]), s.gefahr, s.punkte]);
  };
  sag('60 und 120 Bilder/s gleich: ' + BK.ARENEN[arena].name + ' mit ' + rob(art).name, eins(60) === eins(120));
}
{
  // Runde endet, während jemand am Magneten hängt
  const s = gefahrSpiel('schrott', 'bo', -30, 60); lauf(s, BK.GEFAHREN.magnet.warnung + 0.8);
  const hing = s.kaempfer.some(f => f.aktion === 'haengt'); s.zeitRest = 0.01; s.kaempfer[1].akku = 50; lauf(s, 1.5);
  sag('Rundenende am Magneten: alle kommen herunter', hing && s.kaempfer.every(f => f.y === 0 && f.aktion !== 'haengt'), s.kaempfer.map(f => f.aktion).join());
}

// ---- 18. Unterschied der Roboter in Zahlen ----
console.log('\nUnterschied der Roboter        Bo        Kralle');
const zeile = (n, f) => console.log(n.padEnd(30), String(f(rob('bo'))).padEnd(9), f(rob('kralle')));
zeile('Lauftempo', R => R.tempo);
zeile('Zeit bis Treffer Schlag/Tritt', R => R.schlag.tHit + '/' + R.tritt.tHit);
zeile('Dauer Schlag/Tritt (s)', R => R.schlag.tEnde + '/' + R.tritt.tEnde);
zeile('Schaden Schlag/Tritt', R => R.schlag.schaden + '/' + R.tritt.schaden);
zeile('Rückstoß (Weg etwa)', R => Math.round(R.rueckstoss / W.reibung));
zeile('Treffer bis leer Schlag/Tritt', R => Math.ceil(100 / R.schlag.schaden) + '/' + Math.ceil(100 / R.tritt.schaden));
zeile('Treffer in Folge höchstens', R => R.folgeMax);

// ---- 19. Siegquoten (je Fall 300 Kämpfe) ----
(async () => {
  const faelle = [];
  for (const profil of ['ungenau', 'geuebt']) for (const stufe of ['leicht', 'mittel', 'schwer']) for (const art of ['bo', 'kralle']) faelle.push({ art: art, stufe: stufe, profil: profil, n: 300 });
  for (const art of ['bo', 'kralle']) faelle.push({ art: art, stufe: 'gleich', profil: 'ausgeglichen', n: 300 });
  const e = await K.viele(faelle);
  const eA = await K.viele(ARENEN.flatMap(arena => [['ungenau', 'leicht'], ['ungenau', 'mittel'], ['geuebt', 'mittel']].flatMap(([profil, stufe]) => ['bo', 'kralle'].map(art => ({ art, stufe, profil, arena, n: 150 })))));
  // Richtwerte mit 10 Punkten Spielraum
  const ZIEL = { 'ungenau leicht': [80, 100], 'ungenau mittel': [35, 60], 'ungenau schwer': [5, 25], 'geuebt mittel': [75, 100], 'geuebt schwer': [40, 65] };
  console.log('\nSiegquoten der Spielerin (300 Kämpfe je Fall)');
  for (let i = 0; i < e.length; i += 2) {
    const a = e[i], b = e[i + 1];
    if (a.stufe === 'gleich') {
      for (const r of [a, b]) sag('Zwei gleich gute Automaten (' + rob(r.art).name + ' links): im Schnitt 1,5 bis 3 Minuten', r.dauer >= 90 && r.dauer <= 180 && r.offen === 0, (r.dauer / 60).toFixed(2) + ' min');
      continue;
    }
    const name = a.profil + ' ' + a.stufe, z = ZIEL[name], text = 'Bo ' + a.quote.toFixed(0) + ' %, Kralle ' + b.quote.toFixed(0) + ' %';
    if (z) sag(name + ': ' + z[0] + ' bis ' + z[1] + ' % (±10)', [a, b].every(r => r.quote >= z[0] - 10 && r.quote <= z[1] + 10 && r.offen === 0), text);
    sag(name + ': Bo und Kralle höchstens 25 Punkte auseinander', Math.abs(a.quote - b.quote) <= 25, text);
  }
  console.log('\nMit den Gefahren der Arenen (150 Kämpfe je Fall)');
  for (let i = 0; i < eA.length; i += 2) {
    const a = eA[i], b = eA[i + 1], z = a.stufe === 'leicht' ? [80, 100] : a.profil === 'ungenau' ? [25, 75] : [65, 100];
    sag(BK.ARENEN[a.arena].name + ', ' + a.profil + ' ' + a.stufe + ': ' + z[0] + ' bis ' + z[1] + ' %', [a, b].every(r => r.quote >= z[0] && r.quote <= z[1] && r.offen === 0),
      'Bo ' + a.quote.toFixed(0) + ' %, Kralle ' + b.quote.toFixed(0) + ' %, ' + ((a.gefahren + b.gefahren) / 300).toFixed(1) + ' Gefahren je Kampf');
  }
  console.log(fehler ? 'GESAMT: FEHLER (' + fehler + ')' : 'GESAMT: OK');
  process.exit(fehler ? 1 : 0);
})();
