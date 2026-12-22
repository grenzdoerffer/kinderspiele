// Prüft die Dächerkatze mit den echten Spielregeln: Testautomat bis ins Ziel (auch mit ungenauem Timing),
// Sprunghöhen bei 60/120 Bildern und Rucklern, Kantengnade, Sprungpuffer, Doppelsprung-Stelle, Festhängen.
// Aufruf:  node werkzeuge/daecherkatze-pruefen.js        -> muss "GESAMT: OK" melden
const path = require('path');
const K = require(path.join(__dirname, '..', 'spiele', 'daecherkatze', 'logik.js'));
const STRECKEN = require(path.join(__dirname, '..', 'spiele', 'daecherkatze', 'strecke.js'));
const W = K.WERTE, DT = W.SCHRITT;
let fehler = 0;
const sag = (name, ok, mehr) => { if (!ok) fehler++; console.log((ok ? 'ok     ' : 'FEHLER ') + name + (mehr ? '  (' + mehr + ')' : '')); };
const zufall = saat => () => (saat = (saat * 48271) % 2147483647) / 2147483647;
const eing = () => ({ links: false, rechts: false, sprung: false, druck: false });

const flach = K.bauen({ name: 'flach', zielAb: 90000, teile: [{ breite: 100000, hoehe: 0 }] });

// Sprunghöhe: Knopf "halten" Sekunden drücken, Bilder mit der Länge bild()
function hoehe(bild, halten, doppelNach) {
  const z = K.neuerZustand(flach), e = eing();
  let t = 0, oben = 0, doppelt = false;
  e.sprung = e.druck = true;
  while (t < 2) {
    const dt = bild();
    e.sprung = t < halten - 1e-9 || (doppelt && t < doppelNach + 0.6);
    if (doppelNach && !doppelt && t >= doppelNach - 1e-9) { doppelt = true; e.sprung = e.druck = true; }
    K.vorlaufen(z, dt, e, flach);
    t += dt;
    oben = Math.max(oben, -z.y);
  }
  return oben;
}
const B60 = () => 1 / 60, B120 = () => 1 / 120;
const ruckel = saat => { const r = zufall(saat); return () => r() < 0.1 ? 0.05 + r() * 0.07 : 1 / 60; };

const g60 = hoehe(B60, 0.6), g120 = hoehe(B120, 0.6), gr = hoehe(ruckel(7), 0.6);
sag('Langer Sprung: gleiche Höhe bei 60 und 120 Bildern', Math.abs(g60 - g120) < 0.5, g60.toFixed(1) + ' / ' + g120.toFixed(1));
sag('Langer Sprung: gleiche Höhe bei Rucklern', Math.abs(g60 - gr) < 0.5, gr.toFixed(1));
const k60 = hoehe(B60, 0.1), k120 = hoehe(B120, 0.1);
sag('Kurzer Sprung: gleiche Höhe bei 60 und 120 Bildern', Math.abs(k60 - k120) < 0.5, k60.toFixed(1) + ' / ' + k120.toFixed(1));
const winzig = hoehe(B60, 0.001);
sag('Kurz und lang deutlich verschieden', g60 / k60 > 1.6 && g60 / winzig > 2, 'ganz kurz ' + winzig.toFixed(0) + ', 0,1 s ' + k60.toFixed(0) + ', lang ' + g60.toFixed(0));
const d = hoehe(B60, 0.6, 0.4);
sag('Doppelsprung kommt höher', d > g60 + 80, d.toFixed(0));

// Kantengnade und Puffer auf einem einzelnen Dach mit Kante
const kante = K.bauen({ name: 'kante', zielAb: 9000, teile: [{ breite: 500, hoehe: 0 }, { luecke: 3000, breite: 500, hoehe: 0 }] });
function nachKante(wartezeit) {
  const z = K.neuerZustand(kante), e = eing();
  e.rechts = true;
  while (z.boden) K.schritt(z, e, kante);
  for (let i = 1; i < Math.round(wartezeit / DT); i++) K.schritt(z, e, kante);
  z.ereignisse.length = 0;
  e.druck = e.sprung = true;
  K.schritt(z, e, kante);
  return z.ereignisse[0];
}
sag('Sprung 0,09 s nach der Kante zählt', nachKante(0.09) === 'sprung', nachKante(0.09));
sag('Sprung 0,14 s nach der Kante ist der Doppelsprung', nachKante(0.14) === 'doppel', nachKante(0.14));
function vorLandung(vorher, verbraucht) {
  const lauf = (druckBei) => {
    const z = K.neuerZustand(flach), e = eing();
    e.sprung = e.druck = true;
    let n = 0, landung = 0;
    for (; n < 400; n++) {
      if (verbraucht && n === 30) { e.druck = true; }
      if (n === druckBei) { e.druck = true; e.sprung = true; }
      K.schritt(z, e, flach); e.druck = false;
      if (n === druckBei - 1) e.sprung = false;
      if (z.ereignisse.includes('landung') && !landung) landung = n;
      if (landung && n > landung + 3) break;
    }
    return { landung: landung, z: z };
  };
  const L = lauf(-9).landung;
  const r = lauf(L - Math.round(vorher / DT));
  return r.z.ereignisse.filter(x => x === 'sprung').length === 2;
}
sag('Druck 0,10 s vor der Landung zählt (ohne Doppelsprung-Rest)', vorLandung(0.1, true));
sag('Druck 0,10 s vor der Landung zählt (Doppelsprung noch frei)', vorLandung(0.1, false));
sag('Druck 0,20 s vor der Landung zählt nicht', !vorLandung(0.2, true));

// Laufen und Bremsen
{
  const z = K.neuerZustand(flach), e = eing();
  e.rechts = true;
  let n = 0; while (z.vx < W.TEMPO && n < 999) { K.schritt(z, e, flach); n++; }
  const x = z.x; e.rechts = false; while (z.vx > 0) K.schritt(z, e, flach);
  sag('Zügig beschleunigen, kaum nachrutschen', n * DT < 0.2 && z.x - x < 25, 'volles Tempo nach ' + (n * DT).toFixed(2) + ' s, Nachrutschen ' + (z.x - x).toFixed(0));
}

// Testautomat: läuft nach rechts, springt vor Kanten und Mauern, nutzt den Doppelsprung nur, wenn er sonst nicht ankäme
function automat(s, stil) {
  let halten = 0, warten = -1, plan = null, planDach = null;
  return function (z) {
    const e = eing();
    e.rechts = true;
    const dach = z.boden ? s.daecher.find(f => z.x + 22 > f.x && z.x - 22 < f.x + f.b && Math.abs(f.y - z.y) < 0.01 && f.art !== 'mauer') : null;
    if (dach) { if (dach !== planDach) { planDach = dach; plan = null; } warten = -1; }
    let druck = false;
    if (planDach && z.gnade > 0) {
      const i = s.daecher.indexOf(planDach), naechstes = s.daecher[i + 1];
      if (naechstes) {
        if (!plan) plan = stil.plan();
        const mauer = naechstes.x - planDach.x - planDach.b < 1 && naechstes.y < planDach.y - 10;
        const luecke = naechstes.x - planDach.x - planDach.b > 1;
        if (mauer && planDach.x + planDach.b - (z.x + 22) <= plan.wand) druck = true;
        if (luecke && z.x >= planDach.x + planDach.b - plan.vorKante) druck = true;
      }
    }
    if (!z.boden && z.gnade <= 0 && z.luftsprung && z.vy > -150) {
      if (warten < 0 && !kommtAn(z, s, halten > 0, planDach)) warten = stil.doppelWarten();
      if (warten >= 0) { warten -= DT; if (warten < 0) druck = true; }
    }
    if (druck && halten < stil.minHalten() - 0.05) { e.druck = true; halten = stil.halten(); }
    e.sprung = halten > 0;
    halten -= DT;
    return e;
  };
}
function kommtAn(z, s, haelt, von) {
  const c = Object.assign({}, z, { ereignisse: [], puffer: 0 }), e = eing();
  e.rechts = true; e.sprung = haelt;
  const i = von ? s.daecher.indexOf(von) : 0;
  for (let n = 0; n < 360; n++) {
    K.schritt(c, e, s);
    if (c.stuerze > z.stuerze) return false;
    if (c.fertig || c.ereignisse.includes('feder')) return true;
    if (c.boden) return s.daecher.some((f, j) => j > i && c.x + 22 > f.x && c.x - 22 < f.x + f.b && Math.abs(f.y - c.y) < 0.01);
  }
  return false;
}
const genau = { plan: () => ({ wand: 50, vorKante: 20 }), halten: () => 0.45, minHalten: () => 0.1, doppelWarten: () => 0 };
function ungenau(saat) {
  const r = zufall(saat);
  return {
    plan: () => ({ wand: 5 + r() * 85, vorKante: -24 + r() * 100 }),   // bis 0,08 s zu spät oder 0,25 s zu früh
    halten: () => 0.12 + r() * 0.35, minHalten: () => 0.1,
    doppelWarten: () => r() * 0.12
  };
}
function fahren(s, stil, z, maxSek) {
  const bot = automat(s, stil);
  z = z || K.neuerZustand(s);
  const ende = z.zeit + (maxSek || 200);
  while (!z.fertig && z.zeit < ende) { K.schritt(z, bot(z), s); z.ereignisse.length = 0; }
  return z;
}

for (const key of Object.keys(STRECKEN)) {
  const s = K.bauen(STRECKEN[key]);
  console.log('--- Strecke ' + s.name + ': ' + (s.daecher.length - 1) + ' Dächer, ' + s.markisen.length + ' Markise(n), Ziel bei ' + s.zielX);
  const a = fahren(s, genau);
  sag('Automat (genau) erreicht das Ziel ohne Absturz', a.fertig && a.stuerze === 0, a.zeit.toFixed(1) + ' s, ' + a.stuerze + ' Abstürze, x=' + a.x.toFixed(0));
  sag('Dauer 45 bis 60 Sekunden', a.zeit >= 45 && a.zeit <= 60, a.zeit.toFixed(1) + ' s');
  let an = 0, stuerze = 0, schlimm = 0, orte = {};
  for (let i = 1; i <= 300; i++) {
    const z = fahren(s, ungenau(i * 7919));
    if (z.fertig) an++; else orte[Math.round(z.x)] = 1;
    stuerze += z.stuerze; schlimm = Math.max(schlimm, z.stuerze);
  }
  sag('Automat (ungenau) erreicht in 300 Läufen immer das Ziel', an === 300, an + '/300, im Mittel ' + (stuerze / 300).toFixed(2) + ' Abstürze, höchstens ' + schlimm + (an < 300 ? ', stecken bei ' + Object.keys(orte).slice(0, 8) : ''));

  // Festhängen: von jedem Dach aus und nach wildem Drücken muss es weitergehen
  let haengt = [];
  s.daecher.slice(1).forEach((f, i) => {
    for (const x of [f.x + 24, f.x + f.b / 2, f.x + f.b - 24]) {
      const z = K.neuerZustand(s); z.x = x; z.y = f.y; z.sicher = { x: x, y: f.y };
      if (x >= s.zielX) continue;
      if (!fahren(s, genau, z).fertig) haengt.push((i + 1) + '@' + Math.round(x));
    }
  });
  sag('Von jedem Dach aus (Anfang, Mitte, Ende) kommt man ins Ziel', haengt.length === 0, haengt.slice(0, 6).join(' '));
  let fest = 0;
  for (let i = 1; i <= 150; i++) {
    const r = zufall(i * 104729), z = K.neuerZustand(s), e = eing();
    let richtung = 1;
    const bis = 10 + r() * 60;
    while (z.zeit < bis && !z.fertig) {
      if (r() < 0.01) richtung = r() < 0.75 ? 1 : r() < 0.5 ? -1 : 0;
      if (r() < 0.02) { e.sprung = !e.sprung; e.druck = e.sprung; }
      e.rechts = richtung === 1; e.links = richtung === -1;
      K.schritt(z, e, s); e.druck = false; z.ereignisse.length = 0;
    }
    if (!z.fertig && !fahren(s, genau, z).fertig) fest++;
  }
  sag('Nach 150 Läufen mit wildem Drücken hängt die Katze nirgends', fest === 0, fest + ' hängen');

  // Doppelsprung-Stelle: mit nur einem Sprung auf keine Weise zu schaffen
  const j = s.daecher.findIndex(f => f.name === 'doppel');
  if (j > 0) {
    const ziel = s.daecher[j], davor = s.daecher[j - 1];
    const versuch = (abstand, halten, doppelNach) => {
      const z = K.neuerZustand(s), e = eing();
      z.x = davor.x + 30; z.y = davor.y; z.sicher = { x: z.x, y: z.y };
      e.rechts = true;
      let t = -1;
      for (let n = 0; n < 700; n++) {
        if (t < 0 && davor.x + davor.b - (z.x + 22) <= abstand) { t = 0; e.druck = true; }
        if (t >= 0) {
          e.sprung = t < halten;
          if (doppelNach && Math.abs(t - doppelNach) < DT / 2) e.druck = true;
          if (doppelNach && t >= doppelNach) e.sprung = true;
          t += DT;
        }
        K.schritt(z, e, s); e.druck = false;
        if (z.boden && Math.abs(z.y - ziel.y) < 0.01 && z.x + 22 > ziel.x) return true;
      }
      return false;
    };
    let einfach = 0, doppelt = 0, proben = 0;
    for (let ab = -4; ab <= Math.min(360, davor.b - 80); ab += 4) {
      for (const h of [0.05, 0.15, 0.3, 0.6, 1.5]) if (versuch(ab, h, 0)) einfach++;
      if (ab >= 0 && ab <= 80) for (const n of [0.2, 0.3, 0.4, 0.5]) { proben++; if (versuch(ab, 0.45, n)) doppelt++; }
    }
    sag('Doppelsprung-Stelle: mit einfachem Sprung nicht zu schaffen', einfach === 0, einfach + ' Treffer');
    sag('Doppelsprung-Stelle: mit Doppelsprung gut zu schaffen', doppelt / proben > 0.9, doppelt + '/' + proben);
  } else sag('Doppelsprung-Stelle vorhanden', false);

  // Absturz: ohne zu springen in die erste Lücke laufen, dann geht es auf dem Dach davor weiter
  {
    const z = K.neuerZustand(s), e = eing();
    e.rechts = true;
    let n = 0; while (!z.stuerze && n < 1200) { K.schritt(z, e, s); n++; }
    const dach = s.daecher[1];
    sag('Absturz: sofort zurück aufs letzte sichere Dach', z.stuerze === 1 && z.boden && z.y === dach.y && z.x > dach.x && z.x < dach.x + dach.b - 100, 'x=' + z.x.toFixed(0) + ' nach ' + z.zeit.toFixed(1) + ' s');
  }

  // Markise: federt hoch
  const m = s.markisen[0];
  if (m) {
    const z = K.neuerZustand(s), davor = s.daecher.filter(f => f.x + f.b <= m.x).pop(), e = eing();
    z.x = davor.x + davor.b - 80; z.y = davor.y; z.sicher = { x: z.x, y: z.y };
    e.rechts = true;
    let gefedert = false;
    for (let n = 0; n < 600 && !(gefedert && z.boden); n++) { K.schritt(z, e, s); if (z.ereignisse.includes('feder')) gefedert = true; }
    sag('Markise: ohne Springen hinablaufen, abfedern, nächstes Dach erreicht', gefedert && z.boden && z.stuerze === 0 && z.x > m.x + m.b);
  }
}

console.log(fehler ? 'GESAMT: FEHLER (' + fehler + ')' : 'GESAMT: OK');
process.exit(fehler ? 1 : 0);
