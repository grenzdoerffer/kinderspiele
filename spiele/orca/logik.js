// Regeln und Bewegung von "Orca-Sprung". Ohne Oberfläche, damit sich alles prüfen lässt.
// Welt in Metern: x beliebig weit (kein Rand), y = Höhe (Wasserfläche 0, nach oben positiv).
(function (wurzel) {
  'use strict';

  const PI = Math.PI, TAU = 2 * PI;
  const DT = 1 / 120;                 // feste Rechenschritte: gleiches Tempo bei 60 und 120 Bildern
  const DAUER = 120;                  // Sekunden je Runde
  const G = 15;                       // Schwerkraft
  const GRUND = -16;                  // tiefer geht es nicht
  const VMAX = 22, VZUG = 7, VRUHE = 3;
  const DREHTEMPO = 7.6;              // Salto: höchstens so viele Bogenmaß je Sekunde
  const SCHRAUBE_DAUER = 0.55;
  const NAH = 2.4;                    // so nah am Finger schwimmt der Orca einfach weiter
  const LAUF_DAUER = 1.7;

  const STUFEN = {
    leicht: { name: 'Leicht', tol: 1.25, hilfe: 2, ring: 2.3 },
    mittel: { name: 'Mittel', tol: 0.8, hilfe: 1, ring: 1.8 },
    schwer: { name: 'Schwer', tol: 0.5, hilfe: 0, ring: 1.35 }
  };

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
      versatz: 0, versatzTempo: 0, marke: 0, salti: 0, saltoRichtung: 0,
      schraube: 0, schraubeRest: 0, schrauben: 0, schraubeNoch: 0,
      luftZeit: 0, gipfel: 0,
      lauf: 0, laufBereit: 0, flach: 0,
      punkte: 0, serie: 0, hoechster: 0, bestes: null,
      sprunge: 0, sauber: 0, klatscher: 0, ringe: 0, saltiGesamt: 0, schraubenGesamt: 0, laeufe: 0,
      genommen: {}, ereignisse: []
    };
  }

  const faktor = function (st) { return 1 + Math.min(st.serie, 4) * 0.5; };

  function werten(st, name, grund) {
    const p = Math.round(grund * faktor(st));
    st.punkte += p;
    if (name !== 'Sauber!' && (!st.bestes || p > st.bestes.punkte)) st.bestes = { name: name, punkte: p };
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
    if (e.aktiv) {
      const dx = e.x - st.x, dy = e.y - st.y, weit = Math.hypot(dx, dy);
      if (weit > NAH) { wunsch = Math.atan2(dy, dx); soll = weit > 4 ? VMAX : VZUG + (weit - NAH) * 4; }
      else soll = VZUG;
    } else {
      wunsch = Math.cos(st.kurs) >= 0 ? 0 : PI;      // ohne Finger gleitet er waagrecht aus
      if (st.y > -2) wunsch += Math.cos(st.kurs) >= 0 ? -0.35 : 0.35;
    }
    // Nahe am Grund biegt er von selbst nach oben.
    const tief = klemmen((GRUND + 4 - st.y) / 4, 0, 1);
    if (tief > 0 && Math.sin(wunsch === null ? st.kurs : wunsch) < 0.3 * tief) wunsch = Math.cos(st.kurs) >= 0 ? 0.6 * tief : PI - 0.6 * tief;

    let drehSoll = 0;
    if (wunsch !== null) {
      const ab = wickeln(wunsch - st.kurs);
      const max = (e.aktiv ? 4.2 : 1.4) + tief * 3;
      drehSoll = klemmen(ab * 5, -max, max) * lenken;
    }
    st.dreh = nah(st.dreh, drehSoll, 9, dt);
    st.kurs = wickeln(st.kurs + st.dreh * dt);

    // Schwung baut sich nach und nach auf; wer nicht mehr zieht, wird langsam langsamer.
    const rate = soll > st.tempo ? 6.5 : (e.aktiv ? 3 : 4);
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
    st.versatzTempo = 0; st.marke = 0; st.salti = 0; st.saltoRichtung = 0;
    st.schraube = 0; st.schraubeRest = 0; st.schrauben = 0; st.schraubeNoch = 0;
    st.luftZeit = 0; st.gipfel = 0;
    st.seite = st.seiteZiel = Math.cos(st.winkel) >= 0 ? 0 : PI;
    st.ereignisse.push({ art: 'absprung', tempo: st.tempo });
  }

  // ---------- Luft ----------
  function zeitBisWasser(st) {
    const w = st.vy * st.vy + 2 * G * Math.max(0, st.y);
    return (st.vy + Math.sqrt(w)) / G;
  }

  function inDerLuft(st, e, dt) {
    st.luftZeit += dt;
    st.vy -= G * dt;
    st.x += st.vx * dt;
    st.y += st.vy * dt;
    st.gipfel = Math.max(st.gipfel, st.y);

    // Drehen mit dem Finger; loslassen lässt weich ausdrehen.
    const zug = klemmen(e.dreh || 0, -1, 1);
    st.versatzTempo = nah(st.versatzTempo, -zug * DREHTEMPO, zug ? 14 : 9, dt);
    st.versatz += st.versatzTempo * dt;

    const rest = zeitBisWasser(st), gerade = TAU * Math.round(st.versatz / TAU), ab = gerade - st.versatz;
    if (st.stufe.hilfe === 2) {
      // Leicht: richtet sich selbst aus, kurz vor dem Wasser auch gegen den Finger.
      if (!zug) {
        // angefangene Drehungen (mehr als ein Drittel) dreht er zu Ende
        let ziel = gerade;
        const teil = st.versatz - st.marke;
        if (Math.abs(teil) > TAU * 0.35 && Math.abs(teil) < TAU) ziel = st.marke + Math.sign(teil) * TAU;
        st.versatz += klemmen((ziel - st.versatz) * 6, -6, 6) * dt;
      }
      if (rest < 0.4) st.versatz += klemmen(ab * 12, -10, 10) * dt;
    } else if (st.stufe.hilfe === 1 && !zug && Math.abs(ab) < 1.0 && rest < 0.5) {
      st.versatz += klemmen(ab * 4, -2.2, 2.2) * dt;
    }

    const teil = st.versatz - st.marke;
    if (Math.abs(teil) >= TAU - 0.6 && st.y > 0.4) {
      const vor = (teil < 0) === (st.vx >= 0) ? 1 : -1;
      st.salti = vor === st.saltoRichtung ? st.salti + 1 : 1;
      st.saltoRichtung = vor;
      st.marke += Math.sign(teil) * TAU;
      st.saltiGesamt++;
      werten(st, saltoName(st.salti, vor), 100 * st.salti);
    }

    if (e.schraube && st.y > 0.3) {
      if (st.schraubeRest <= 0) st.schraubeRest = TAU;
      else if (st.schraubeNoch < 1) st.schraubeNoch++;
    }
    if (st.schraubeRest > 0) {
      const d = Math.min(st.schraubeRest, TAU / SCHRAUBE_DAUER * dt);
      st.schraube += d; st.schraubeRest -= d;
      if (st.schraubeRest <= 1e-9) {
        st.schraubeRest = 0;
        st.schrauben++; st.schraubenGesamt++;
        werten(st, st.schrauben < 2 ? 'Schraube' : (SALTO_NAMEN[st.schrauben] || st.schrauben + 'fach') + 'schraube', 120 * Math.min(st.schrauben, 3));
        if (st.schraubeNoch) { st.schraubeNoch--; st.schraubeRest = TAU; }
      }
    }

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

    st.winkel = wickeln(Math.atan2(st.vy, st.vx) + st.versatz);
    if (st.y <= 0 && st.vy < 0) eintauchen(st);
  }

  function eintauchen(st) {
    const schief = wickeln(st.versatz);
    // Kleine Hüpfer zählen nicht und schaden nicht.
    const sprung = st.gipfel >= 1.2;
    const sauber = !sprung || Math.abs(schief) <= st.stufe.tol;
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
    // Schraube, die noch läuft, dreht unter Wasser zu Ende (ohne Punkte).
    st.schraube = wickeln(st.schraube); st.schraubeRest = 0; st.schraubeNoch = 0;
    if (sprung) {
      st.sprunge++;
      st.hoechster = Math.max(st.hoechster, st.gipfel);
      if (sauber) {
        st.sauber++;
        werten(st, 'Sauber!', 10 + Math.round(st.gipfel) * 5);
        st.serie++;
      } else {
        st.klatscher++;
        st.serie = 0;
        st.ereignisse.push({ art: 'klatscher' });
      }
    }
    st.ereignisse.push({ art: 'eintauchen', sauber: sauber, sprung: sprung, wucht: wucht });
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

  // Ein Rechenschritt. e = { aktiv, x, y (Ziel in Metern), dreh (-1..1), schraube (einmal true) }
  function schritt(st, e) {
    if (st.ende) return;
    const dt = DT;
    st.t += dt;
    st.rest = Math.max(0, st.rest - dt);
    if (st.ort === 'wasser' && st.rest <= 0) { st.ende = true; return; }

    if (st.ort === 'wasser') imWasser(st, e, dt);
    else if (st.ort === 'luft') inDerLuft(st, e, dt);
    else aufDemSchwanz(st, e, dt);

    // Darstellung: Flossenschlag, Körperbiegung, Rolle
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

  // ---------- Fingergesten ----------
  // Punkte in Bildschirmpixeln, Zeit in Sekunden. In der Luft: seitlich ziehen = Salto, kurz hoch wischen = Schraube.
  function gesten() {
    const g = { unten: false, x: 0, y: 0, ankerX: 0, ankerY: 0, dreht: false, spur: [], wisch: false, luft: false };
    function neuAnker() { g.ankerX = g.x; g.ankerY = g.y; g.dreht = false; g.spur = []; }
    g.druecken = function (x, y, t) { g.unten = true; g.x = x; g.y = y; neuAnker(); g.spur = [{ x: x, y: y, t: t }]; };
    g.bewegen = function (x, y, t) {
      if (!g.unten) return;
      g.x = x; g.y = y;
      g.spur.push({ x: x, y: y, t: t });
      while (g.spur.length > 1 && t - g.spur[0].t > 0.16) g.spur.shift();
      if (!g.luft) return;
      const a = g.spur[0], hoch = a.y - y, quer = Math.abs(x - a.x);
      if (hoch > 55 && hoch > quer * 1.5) {
        g.wisch = true;
        neuAnker();
        g.spur = [{ x: x, y: y, t: t }];
        return;
      }
      const dx = x - g.ankerX, dy = y - g.ankerY;
      if (!g.dreht && Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy) * 0.8) g.dreht = true;
      // Der Anker läuft mit: Umkehren des Fingers kehrt die Drehung schnell um.
      if (g.dreht) g.ankerX = klemmen(g.ankerX, x - 75, x + 75);
    };
    g.loslassen = function () { g.unten = false; g.dreht = false; g.spur = []; };
    // Jeden Schritt aufrufen: beim Wechsel Wasser/Luft beginnt die Geste neu, damit nichts ungewollt auslöst.
    g.lesen = function (ort) {
      const luft = ort === 'luft';
      if (luft !== g.luft) { g.luft = luft; neuAnker(); g.wisch = false; }
      let dreh = 0;
      if (luft && g.unten && g.dreht) {
        const dx = g.x - g.ankerX;
        dreh = Math.abs(dx) < 12 ? 0 : klemmen(dx / 70, -1, 1);
      }
      const w = g.wisch; g.wisch = false;
      return { dreh: dreh, schraube: w };
    };
    return g;
  }

  const Orca = {
    DT: DT, DAUER: DAUER, GRUND: GRUND, VMAX: VMAX, G: G, NAH: NAH, STUFEN: STUFEN,
    neu: neu, schritt: schritt, ring: ring, gesten: gesten, faktor: faktor, wickeln: wickeln
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Orca;
  else wurzel.Orca = Orca;
})(this);
