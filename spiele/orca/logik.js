// Regeln und Bewegung von "Orca-Sprung". Ohne Oberfläche, damit sich alles prüfen lässt.
// Welt in Metern: x beliebig weit (kein Rand), y = Höhe (Wasserfläche 0, nach oben positiv).
(function (wurzel) {
  'use strict';

  const PI = Math.PI, TAU = 2 * PI;
  const DT = 1 / 120;                 // feste Rechenschritte: gleiches Tempo bei 60 und 120 Bildern
  const DAUER = 120;                  // Sekunden je Runde
  const G = 15;                       // Schwerkraft
  const GRUND = -16;                  // tiefer geht es nicht
  const VMAX = 22, VRUHE = 3;
  // Sekunden für eine ganze Drehung je Kunststück
  const DREHZEIT = { salto: 0.8, schraube: 0.55, beides: 0.95 };
  const ARTEN = ['salto', 'schraube', 'beides'];
  const VORMERKEN = 0.5;              // so lange vor dem Absprung gilt ein Tipp noch
  const KREIS = 56, TOT = 8;          // Steuerkreis in Bildschirmpixeln: voller Zug / Ruhezone
  const LAUF_DAUER = 1.7;

  // folge: wie sehr der Körper der Flugbahn folgt. tol/rolle: so schief darf er eintauchen.
  // auto: ein Tipp ist immer eine ganze Drehung (sonst dreht Salto nur, solange gehalten wird).
  // eile: höchstens so viel schneller dreht er, damit er noch fertig wird. rett: so wenig darf fehlen, dass er hilft.
  const STUFEN = {
    leicht: { name: 'Leicht', folge: 0.8, tol: 1.0, rolle: 1.4, auto: true, eile: 1.25, rett: 1.5, ring: 2.3, neuGriff: true },
    mittel: { name: 'Mittel', folge: 0.35, tol: 1.25, rolle: 1.1, auto: false, eile: 1.1, rett: 0, ring: 1.8 },
    schwer: { name: 'Schwer', folge: 0, tol: 0.7, rolle: 0.8, auto: false, eile: 1, rett: 0, ring: 1.35 }
  };
  const PERFEKT = 0.2;                // Nase so genau voran (Bogenmaß)
  const NEIGEN = 2.5;                 // Steuerkreis in der Luft: Bogenmaß je Sekunde
  const DREHEN = TAU / 0.8;           // gehaltener Salto
  const BEWEGT = 0.35;                // so weit muss sich der Daumen nach dem Absprung bewegen (Leicht)

  const wickeln = function (a) { return a - TAU * Math.round(a / TAU); };
  const klemmen = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  const nah = function (ist, soll, rate, dt) { return ist + (soll - ist) * (1 - Math.exp(-rate * dt)); };

  function zufall(saat) {             // fester Zufall je Zahl: Ringe stehen immer am selben Platz
    const s = Math.sin(saat * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  // Alle 28 Meter ein Ring in der Luft.
  function ring(st, i) {
    return {
      i: i,
      x: i * 28 + 14 + (zufall(i + st.saat) - 0.5) * 12,
      y: 3.2 + zufall(i * 3 + 1 + st.saat) * 5.8,
      r: st.stufe.ring
    };
  }

  function neu(stufeId, saat) {
    const id = STUFEN[stufeId] ? stufeId : 'leicht';
    return {
      id: id, stufe: STUFEN[id], saat: saat || 0,
      t: 0, rest: DAUER, ende: false,
      ort: 'wasser',                  // wasser | luft | lauf
      x: 0, y: -4, vx: VRUHE, vy: 0,
      kurs: 0, dreh: 0,               // Schwimmrichtung und Drehtempo im Wasser
      tempo: VRUHE,
      winkel: 0,                      // sichtbare Körperrichtung
      schwanz: 0,                     // Phase des Flossenschlags
      seite: 0, seiteZiel: 0,         // 0 = Blick nach rechts, PI = nach links (als Rolle um die Längsachse)
      rolle: 0, biegung: 0,
      nachdreh: 0,                    // Rest einer schiefen Landung, klingt weich aus
      weich: 0,                       // nach dem Eintauchen lenkt der Orca erst langsam wieder
      versatz: 0, versatzTempo: 0, salti: 0, saltoRichtung: 0,
      schraube: 0, schrauben: 0, beides: 0,
      trick: null, naechste: null, vor: null,
      halt: null, griff: [0, 0], omega: 0, dreht: null, summe: {}, rollRest: 0, anschub: {}, schuettel: 0, perfekt: 0,
      luftZeit: 0, gipfel: 0,
      lauf: 0, laufBereit: 0, flach: 0,
      punkte: 0, serie: 0, hoechster: 0, bestes: null,
      sprunge: 0, sauber: 0, klatscher: 0, ringe: 0, saltiGesamt: 0, schraubenGesamt: 0, beidesGesamt: 0, laeufe: 0,
      genommen: {}, ereignisse: []
    };
  }

  const faktor = function (st) { return 1 + Math.min(st.serie, 4) * 0.5; };

  function werten(st, name, grund) {
    const p = Math.round(grund * faktor(st));
    st.punkte += p;
    if (name !== 'Sauber!' && name !== 'Perfekt!' && (!st.bestes || p > st.bestes.punkte)) st.bestes = { name: name, punkte: p };
    st.ereignisse.push({ art: 'punkte', name: name, punkte: p });
  }

  const SALTO_NAMEN = ['', '', 'Doppel', 'Dreifach', 'Vierfach', 'Fünffach'];
  function saltoName(n, richtung) {
    const art = richtung > 0 ? 'Salto vorwärts' : 'Salto rückwärts';
    if (n < 2) return art;
    return (SALTO_NAMEN[n] || n + 'fach') + art.replace('Salto', 'salto');
  }

  // ---------- Wasser ----------
  function imWasser(st, e, dt) {
    st.weich = Math.max(0, st.weich - dt);
    const lenken = 1 - klemmen(st.weich / 0.35, 0, 1) * 0.85;
    let wunsch = null, soll = VRUHE;
    const zug = Math.min(1, Math.hypot(e.lx || 0, e.ly || 0)), aktiv = zug > 0;
    if (aktiv) {
      wunsch = Math.atan2(e.ly, e.lx);
      soll = VRUHE + (VMAX - VRUHE) * zug;
    } else {
      wunsch = Math.cos(st.kurs) >= 0 ? 0 : PI;      // losgelassen gleitet er waagrecht aus
      if (st.y > -2) wunsch += Math.cos(st.kurs) >= 0 ? -0.35 : 0.35;
    }
    // Nahe am Grund biegt er von selbst nach oben.
    const tief = klemmen((GRUND + 4 - st.y) / 4, 0, 1);
    if (tief > 0 && Math.sin(wunsch === null ? st.kurs : wunsch) < 0.3 * tief) wunsch = Math.cos(st.kurs) >= 0 ? 0.6 * tief : PI - 0.6 * tief;

    let drehSoll = 0;
    if (wunsch !== null) {
      const ab = wickeln(wunsch - st.kurs);
      const max = (aktiv ? 4.2 : 1.4) + tief * 3;
      drehSoll = klemmen(ab * 5, -max, max) * lenken;
    }
    st.dreh = nah(st.dreh, drehSoll, 9, dt);
    st.kurs = wickeln(st.kurs + st.dreh * dt);

    // Schwung baut sich nach und nach auf; wer nicht mehr zieht, wird langsam langsamer.
    const rate = soll > st.tempo ? 6.5 : (aktiv ? 3 : 4);
    st.tempo += klemmen(soll - st.tempo, -rate * dt, rate * dt);
    st.vx = Math.cos(st.kurs) * st.tempo;
    st.vy = Math.sin(st.kurs) * st.tempo;
    st.x += st.vx * dt;
    st.y += st.vy * dt;
    if (st.y < GRUND) st.y = GRUND;

    st.laufBereit = Math.max(0, st.laufBereit - dt);
    if (st.y > 0) {
      if (st.vy > 4.5) return abheben(st);
      st.y = 0;                                       // zu schwach zum Springen: er bleibt an der Oberfläche
    }
    // Schwanzlauf: flach und schnell dicht unter der Oberfläche
    const flach = st.y > -1.5 && st.tempo > 13 && Math.abs(Math.sin(st.kurs)) < 0.22 && st.laufBereit <= 0;
    st.flach = flach ? st.flach + dt : 0;
    if (st.flach > 0.55) {
      st.ort = 'lauf'; st.lauf = 0; st.flach = 0; st.dreh = 0;
      st.kurs = Math.cos(st.kurs) >= 0 ? 0 : PI;
      st.laeufe++;
      werten(st, 'Schwanzlauf', 150);
      st.ereignisse.push({ art: 'lauf' });
    }
    st.winkel = st.kurs;
    // Bauch zeigt nach unten: beim Wenden dreht er sich weich um die eigene Achse.
    const c = Math.cos(st.kurs);
    if (c > 0.3) st.seiteZiel = 0; else if (c < -0.3) st.seiteZiel = PI;
  }

  function abheben(st) {
    st.ort = 'luft';
    const r = st.vx >= 0 ? 1 : -1;
    st.vx = r * Math.max(Math.abs(st.vx), 2.6);       // nie ganz senkrecht, sonst kippt die Richtung ruckartig
    st.versatz = wickeln(st.winkel - Math.atan2(st.vy, st.vx));
    st.halt = st.griff; st.omega = 0; st.dreht = null; st.summe = {}; st.rollRest = 0; st.anschub = {}; st.schuettel = 0;
    st.versatzTempo = 0; st.salti = 0; st.saltoRichtung = 0;
    st.schraube = 0; st.schrauben = 0; st.beides = 0;
    st.trick = null;
    st.naechste = null;
    if (st.vor && st.t - st.vor.t <= VORMERKEN) vormerken(st, st.vor.art);
    st.vor = null;
    st.luftZeit = 0; st.gipfel = 0;
    st.seite = st.seiteZiel = Math.cos(st.winkel) >= 0 ? 0 : PI;
    st.ereignisse.push({ art: 'absprung', tempo: st.tempo });
  }

  // ---------- Luft ----------
  function zeitBisWasser(st) {
    const w = st.vy * st.vy + 2 * G * Math.max(0, st.y);
    return (st.vy + Math.sqrt(w)) / G;
  }

  const VIELFACH = function (n) { return n < 2 ? '' : SALTO_NAMEN[n] || n + 'fach'; };
  const mitVor = function (vorn, wort) { return vorn ? vorn + wort.toLowerCase() : wort; };

  // Eine ganze Drehung ist geschafft: Punkte geben.
  function zaehlen(st, t) {
    if (t.art === 'salto') {
      st.salti = t.vor === st.saltoRichtung ? st.salti + 1 : 1;
      st.saltoRichtung = t.vor;
      st.saltiGesamt++;
      werten(st, saltoName(st.salti, t.vor), 100 * st.salti);
    } else if (t.art === 'schraube') {
      st.schrauben++; st.schraubenGesamt++;
      werten(st, mitVor(VIELFACH(st.schrauben), 'Schraube'), 120 * Math.min(st.schrauben, 3));
    } else {
      st.beides++; st.beidesGesamt++;
      werten(st, mitVor(VIELFACH(st.beides), 'Schraubensalto'), 320 * Math.min(st.beides, 3));
    }
  }

  // Ganze Drehung (Schraube und alles auf Leicht) oder kurzer Anstoß zum Drehen
  function vormerken(st, art) {
    if (st.stufe.auto || art === 'schraube') st.naechste = art;
    else st.anschub[art] = 0.1;
  }

  const richtungVon = function (st, e) {             // Steuerkreis gegen die Flugrichtung: rückwärts
    const r = st.vx >= 0 ? 1 : -1;
    const vor = (e.lx || 0) * r < -0.35 ? -1 : 1;
    return { vor: vor, sinn: -vor * r };
  };

  // Ganze Drehungen: Schraube immer, auf Leicht auch Salto und Beides.
  function ganzeDrehung(st, e, dt, halten) {
    const ganz = function (a) { return st.stufe.auto || a === 'schraube'; };
    if (!st.trick && st.y > 0) {
      const art = st.naechste || ARTEN.filter(function (a) { return halten[a] && ganz(a); })[0];
      st.naechste = null;
      if (art) {
        const r = richtungVon(st, e);
        st.trick = { art: art, p: 0, vor: r.vor, sinn: r.sinn };
      }
    }
    const t = st.trick;
    if (!t) return;
    const dauer = DREHZEIT[t.art], fehlt = (1 - t.p) * dauer;
    const eile = klemmen(fehlt / Math.max(0.05, zeitBisWasser(st) - 0.1), 1, st.stufe.eile);
    const d = Math.min(1 - t.p, dt * eile / dauer);
    t.p += d;
    if (t.art !== 'schraube') { st.winkel += t.sinn * TAU * d; st.versatzTempo = t.sinn * TAU * d / dt; }
    if (t.art !== 'salto') st.schraube += TAU * d;
    if (t.p >= 1 - 1e-9) {
      st.trick = null;
      zaehlen(st, t);
      // gehalten oder noch einmal getippt: gleich weiter
      if (!st.naechste && halten[t.art]) st.naechste = t.art;
    }
  }

  // Mittel und Schwer: dreht, solange gehalten wird, und schwingt nach dem Loslassen kurz aus.
  function freiesDrehen(st, e, dt, halten) {
    if (st.stufe.auto) return;
    const an = ['beides', 'salto'].filter(function (a) { return halten[a] || st.anschub[a] > 0; })[0];
    for (const a in st.anschub) st.anschub[a] -= dt;
    if (an && st.y > 0) {
      if (!st.dreht || st.dreht.art !== an) {
        const r = richtungVon(st, e);
        st.dreht = { art: an, vor: r.vor, sinn: r.sinn };
      }
      st.omega = nah(st.omega, st.dreht.sinn * DREHEN, 14, dt);
      if (an === 'beides' && st.rollRest <= 0) st.rollRest = TAU;
    } else st.omega = nah(st.omega, 0, 11, dt);

    if (st.rollRest > 0) {                            // die Schraube in "Beides" dreht ihre Runde fertig
      const d = Math.min(st.rollRest, TAU / DREHZEIT.beides * dt);
      st.schraube += d; st.rollRest -= d;
    }
    const t = st.dreht;
    if (!t) return;
    st.winkel += st.omega * dt;
    st.versatzTempo = st.omega;
    // Volle Drehungen zählen, auch mit Pause dazwischen.
    const k = t.art + t.vor, s = st.summe[k] || (st.summe[k] = { weg: 0, n: 0 });
    s.weg += Math.max(0, st.omega * t.sinn) * dt;
    if (s.weg >= (s.n + 1) * TAU - 0.35) { s.n++; zaehlen(st, t); }
  }

  function kunststuecke(st, e, dt) {
    const tipp = e.tipp || [], halten = e.halten || {};
    for (let i = 0; i < tipp.length; i++) vormerken(st, tipp[i]);
    st.versatzTempo = 0;
    ganzeDrehung(st, e, dt, halten);
    freiesDrehen(st, e, dt, halten);
  }

  const dreht = function (st) { return (st.trick && st.trick.art !== 'schraube') || Math.abs(st.omega) > 1; };

  // Steuerkreis in der Luft: die Nase neigt sich langsam dorthin. Die Flugbahn bleibt.
  // wo der Daumen (oder die Maus) gerade liegt
  const griffVon = function (e) { return e.lx || e.ly ? e.zeiger || [e.lx, e.ly] : [0, 0]; };

  function neigen(st, e, dt) {
    const zug = Math.min(1, Math.hypot(e.lx || 0, e.ly || 0));
    // Leicht: ein Daumen, der seit dem Absprung still liegt, neigt nichts.
    if (st.stufe.neuGriff && st.halt !== true) {
      const p = griffVon(e);
      if (!zug) st.halt = [0, 0];                     // einmal losgelassen: jeder neue Zug zählt
      const vonNull = !st.halt[0] && !st.halt[1];
      if (!zug || (!vonNull && Math.hypot(p[0] - st.halt[0], p[1] - st.halt[1]) < BEWEGT)) return;
      st.halt = true;
    }
    if (!zug || dreht(st)) return;
    const max = NEIGEN * zug * dt;
    st.winkel += klemmen(wickeln(Math.atan2(e.ly, e.lx) - st.winkel), -max, max);
  }

  // Leicht: fehlt kurz vor dem Wasser nur wenig, hilft das Spiel.
  function helfen(st, bahn, dt) {
    if (!st.stufe.rett || st.vy >= 0 || zeitBisWasser(st) > 0.35) return;
    const ab = wickeln(bahn - st.winkel);
    // nur bis "sauber": "Perfekt!" muss man selbst schaffen
    const zuViel = ab - klemmen(ab, -PERFEKT - 0.15, PERFEKT + 0.15);
    if (!dreht(st) && Math.abs(ab) <= st.stufe.rett) st.winkel += klemmen(zuViel, -3.5 * dt, 3.5 * dt);
    const rolle = wickeln(st.schraube);
    if (!st.trick && st.rollRest <= 0 && Math.abs(rolle) <= 1.8) st.schraube -= klemmen(rolle, -4 * dt, 4 * dt);
  }

  function inDerLuft(st, e, dt) {
    st.luftZeit += dt;
    const bahnVorher = Math.atan2(st.vy, st.vx);
    st.vy -= G * dt;
    st.x += st.vx * dt;
    st.y += st.vy * dt;
    st.gipfel = Math.max(st.gipfel, st.y);
    const bahn = Math.atan2(st.vy, st.vx);
    st.winkel += st.stufe.folge * wickeln(bahn - bahnVorher);

    kunststuecke(st, e, dt);
    neigen(st, e, dt);
    helfen(st, bahn, dt);
    st.winkel = wickeln(st.winkel);
    st.versatz = wickeln(st.winkel - bahn);

    // Ringe
    const i = Math.floor(st.x / 28);
    for (let k = i - 1; k <= i + 1; k++) {
      const g = ring(st, k), vorher = st.x - st.vx * dt;
      if (!st.genommen[k] && (vorher - g.x) * (st.x - g.x) <= 0 && Math.abs(st.y - g.y) < g.r) {
        st.genommen[k] = st.t;
        st.ringe++;
        werten(st, 'Ring', 120);
        st.ereignisse.push({ art: 'ring', x: g.x, y: g.y });
      }
    }

    if (st.y <= 0 && st.vy < 0) eintauchen(st);
  }

  function eintauchen(st) {
    const schief = wickeln(st.versatz);
    const rolle = wickeln(st.schraube);
    // Kleine Hüpfer zählen nicht und schaden nicht.
    const sprung = st.gipfel >= 1.2;
    const perfekt = sprung && Math.abs(schief) <= PERFEKT && Math.abs(rolle) <= 0.5;
    const sauber = !sprung || perfekt || (Math.abs(schief) <= st.stufe.tol && Math.abs(rolle) <= st.stufe.rolle);
    // Eine fast fertige Drehung zählt bei sauberem Eintauchen mit.
    if (sprung && sauber && st.trick && st.trick.p > 0.85) zaehlen(st, st.trick);
    st.trick = null; st.naechste = null; st.versatzTempo = 0;
    st.dreht = null; st.omega = 0; st.rollRest = 0; st.anschub = {};
    const wucht = Math.hypot(st.vx, st.vy);
    st.ort = 'wasser';
    st.y = -0.01;
    st.kurs = Math.atan2(Math.min(st.vy, -2), st.vx);
    st.tempo = klemmen(wucht * (sauber ? 0.95 : 0.35), VRUHE, VMAX);
    st.dreh = 0;
    st.nachdreh = schief;
    st.winkel = st.kurs + schief;
    st.weich = 0.35;
    st.laufBereit = 1.0;
    st.schraube = rolle;                              // der Rest dreht unter Wasser weich aus
    if (sprung) {
      st.sprunge++;
      st.hoechster = Math.max(st.hoechster, st.gipfel);
      if (sauber) {
        st.sauber++;
        if (perfekt) st.perfekt++;
        werten(st, perfekt ? 'Perfekt!' : 'Sauber!', 10 + Math.round(st.gipfel) * 5 + (perfekt ? 100 : 0));
        st.serie++;
      } else {
        st.klatscher++;
        st.serie = 0;
        st.schuettel = 0.9;                           // er schüttelt sich kurz, passiert ist nichts
        st.ereignisse.push({ art: 'klatscher' });
      }
    }
    st.ereignisse.push({ art: 'eintauchen', note: !sprung ? 'klein' : perfekt ? 'perfekt' : sauber ? 'sauber' : 'platsch', sauber: sauber, sprung: sprung, wucht: wucht });
  }

  // ---------- Schwanzlauf ----------
  function aufDemSchwanz(st, e, dt) {
    st.lauf += dt;
    const r = Math.cos(st.kurs) >= 0 ? 1 : -1;
    const a = klemmen(st.lauf / 0.35, 0, 1) * klemmen((LAUF_DAUER - st.lauf) / 0.45, 0, 1);
    const weich = a * a * (3 - 2 * a);
    st.tempo = Math.max(9, st.tempo - 3.5 * dt);
    st.vx = r * st.tempo * 0.75;
    st.x += st.vx * dt;
    const yVorher = st.y;
    st.y = nah(st.y, 2.0 * weich - 0.5, 10, dt);
    st.vy = (st.y - yVorher) / dt;
    const hoch = weich * 1.32 + Math.sin(st.lauf * 15) * 0.06 * weich;
    st.winkel = r > 0 ? hoch : PI - hoch;
    st.kurs = r > 0 ? 0 : PI;
    if (st.lauf >= LAUF_DAUER) {
      st.ort = 'wasser';
      st.y = Math.min(st.y, -0.3);
      st.winkel = st.kurs;
      st.laufBereit = 3.5;
      st.weich = 0.2;
    }
  }

  // Ein Rechenschritt. e = { lx, ly (Zugrichtung mal Stärke 0..1, y nach oben),
  //   tipp: neu gedrückte Kunststücke, halten: { salto, schraube, beides } }
  function schritt(st, e) {
    if (st.ende) return;
    const dt = DT;
    st.t += dt;
    st.rest = Math.max(0, st.rest - dt);
    if (st.ort === 'wasser' && st.rest <= 0) { st.ende = true; return; }

    // Kurz vor dem Auftauchen gedrückt: für den Absprung merken.
    if (st.ort !== 'luft' && e.tipp && e.tipp.length) st.vor = { art: e.tipp[e.tipp.length - 1], t: st.t };

    if (st.ort !== 'luft') st.griff = griffVon(e);    // so liegt der Daumen beim Absprung

    if (st.ort === 'wasser') imWasser(st, e, dt);
    else if (st.ort === 'luft') inDerLuft(st, e, dt);
    else aufDemSchwanz(st, e, dt);

    // Darstellung: Flossenschlag, Körperbiegung, Rolle
    st.schuettel = Math.max(0, st.schuettel - dt);
    st.schwanz += dt * (st.ort === 'luft' ? 4 : 3.5 + st.tempo * 0.55);
    const dreht = st.ort === 'wasser' ? st.dreh * 0.17 : st.ort === 'luft' ? st.versatzTempo * 0.085 - 0.15 * Math.sign(st.vx) * Math.cos(st.seite) : 0;
    st.biegung = nah(st.biegung, klemmen(dreht, -0.75, 0.75), 8, dt);
    st.seite = nah(st.seite, st.seiteZiel, 7, dt);
    if (st.ort !== 'luft') {
      st.schraube = nah(st.schraube, 0, 7, dt);
      st.nachdreh = nah(st.nachdreh, 0, Math.abs(st.nachdreh) > 1.3 ? 3.5 : 7, dt);
      if (st.ort === 'wasser') st.winkel = st.kurs + st.nachdreh;
    }
    st.rolle = st.seite + st.schraube;
  }

  // ---------- Daumen ----------
  // Die drei Knöpfe: jeder Finger (Kennung) hält höchstens einen.
  function knoepfe() {
    const finger = new Map();
    let tipp = [];
    const haelt = function (art) { let ja = false; finger.forEach(function (a) { if (a === art) ja = true; }); return ja; };
    return {
      druecken: function (art, id) {
        if (finger.has(id)) return;
        if (!haelt(art)) tipp.push(art);
        finger.set(id, art);
      },
      loslassen: function (id) { finger.delete(id); },
      alleLos: function () { finger.clear(); },
      verwerfen: function () { finger.clear(); tipp = []; },
      haelt: haelt,
      lesen: function () {
        const t = tipp; tipp = [];
        return { tipp: t, halten: { salto: haelt('salto'), schraube: haelt('schraube'), beides: haelt('beides') } };
      }
    };
  }

  // Steuerkreis: entsteht, wo der Daumen aufsetzt. Pixelwerte, y nach unten.
  function steuerkreis() {
    const k = { finger: null, x: 0, y: 0, ax: 0, ay: 0 };
    k.druecken = function (id, x, y) { if (k.finger === null) { k.finger = id; k.x = k.ax = x; k.y = k.ay = y; } };
    k.bewegen = function (id, x, y) {
      if (id !== k.finger) return;
      k.x = x; k.y = y;
      const d = Math.hypot(x - k.ax, y - k.ay);
      if (d > KREIS) { k.ax = x - (x - k.ax) * KREIS / d; k.ay = y - (y - k.ay) * KREIS / d; }   // Mitte wandert mit
    };
    k.loslassen = function (id) { if (id === k.finger) k.finger = null; };
    k.alleLos = function () { k.finger = null; };
    k.wert = function () {
      if (k.finger === null) return { lx: 0, ly: 0 };
      const dx = k.x - k.ax, dy = k.y - k.ay, d = Math.hypot(dx, dy);
      if (d <= TOT) return { lx: 0, ly: 0 };
      const s = Math.min(1, (d - TOT) / (KREIS - TOT));
      return { lx: dx / d * s, ly: -dy / d * s };
    };
    return k;
  }

  const Orca = {
    DT: DT, DAUER: DAUER, GRUND: GRUND, VMAX: VMAX, G: G, KREIS: KREIS, DREHZEIT: DREHZEIT, PERFEKT: PERFEKT, STUFEN: STUFEN,
    neu: neu, schritt: schritt, ring: ring, knoepfe: knoepfe, steuerkreis: steuerkreis, faktor: faktor, wickeln: wickeln
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Orca;
  else wurzel.Orca = Orca;
})(this);
