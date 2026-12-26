// Regeln für das Galopprennen, ohne Zeichnung und ohne Oberfläche. Gerechnet wird in festen kleinen
// Zeitschritten, deshalb ist das Ergebnis bei 30, 60 oder 120 Bildern pro Sekunde gleich.
// Längen in Metern, Zeiten in Sekunden. x = Stelle der Nase. Bahn 0 ist die hinterste, 5 die vorderste.
// Später kommen Hürden als eigene Einträge in STUFEN bzw. eigene Regeln dazu; die Zeichnung liest nur den Zustand.
(function (wurzel) {
  'use strict';

  // ---------- Alle Stellschrauben an einer Stelle ----------
  const WERTE = {
    laenge: 800, spurtAb: 200, bahnen: 6,
    ruhig: 14.0, schnell: 16.4, spurt: 17.6, leer: 12.6, auslauf: 11.0,
    anziehen: 5, bremsen: 3,          // m/s je Sekunde
    verbrauch: 1 / 20,                // Kraft je Sekunde bei "Schneller"
    verbrauchSpurt: 1.25,             // im Endspurt so viel mal mehr
    erholung: 1 / 34,
    windVerbrauch: 0.55, windErholung: 2,
    windWeit: 9,                      // Windschatten: höchstens so weit hinter einem Pferd derselben Bahn
    mindest: 3.4,                     // so dicht laufen zwei Pferde einer Bahn höchstens hintereinander
    wachAb: 0.25,                     // müde, bis wieder so viel Kraft da ist
    wechselZeit: 0.4,
    schritt: 1 / 60,
    foto: 0.10                        // Fotofinish: so knapp (Sekunden)
  };

  // Zielzeiten der fünf Gegner je Stufe (Sekunden, ohne Behinderung). Mit dem Prüfprogramm abgestimmt.
  const STUFEN = {
    leicht: { name: 'Leicht', zeiten: [54.2, 55.0, 55.8, 56.6, 57.6] },
    mittel: { name: 'Mittel', zeiten: [53.1, 53.7, 54.4, 55.1, 56.0] },
    schwer: { name: 'Schwer', zeiten: [52.5, 52.9, 53.3, 53.8, 54.6] },
    meister: { name: 'Meister', zeiten: [52.2, 52.6, 53.0, 53.5, 54.3] }
  };
  // Angezeigte Stufen: allein ohne die leichteste, dafür mit "meister" als Schwer; zu zweit mit den alten Namen.
  // An den Kennungen hängen die Rekorde, nie ändern.
  const ALLEIN = [['mittel', 'Leicht'], ['schwer', 'Mittel'], ['meister', 'Schwer']];
  const ZU_ZWEIT = [['leicht', 'Leicht'], ['mittel', 'Mittel'], ['schwer', 'Schwer']];
  // Einteilung der Gegner: positiv = vorn schneller, negativ = hinten schneller
  const EINTEILUNG = [-0.035, -0.02, 0, 0.02, 0.035];

  function zufall(saat) {             // kleiner Zufallsgenerator (mulberry32), damit Prüfläufe wiederholbar sind
    let a = saat >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function mischen(liste, r) {
    for (let i = liste.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = liste[i]; liste[i] = liste[j]; liste[j] = t; }
    return liste;
  }

  // Zustand eines Rennens. Kraft, Müdigkeit, Windschatten und Endspurt gehören zum Pferd; st.kraft usw. sind die Werte
  // des eigenen Pferds (st.ich).
  function Zustand() {}
  ['kraft', 'leer', 'gas', 'wind', 'spurt'].forEach(function (name) {
    Object.defineProperty(Zustand.prototype, name, {
      get: function () { return this.pferde[this.ich][name]; },
      set: function (w) { this.pferde[this.ich][name] = w; }
    });
  });
  function kopie(st) {
    const k = Object.assign(new Zustand(), st);
    k.pferde = st.pferde.map(function (p) { return Object.assign({}, p); });
    k.ereignisse = [];
    return k;
  }

  // pferde[0] reitet ein Mensch, bei menschen = 2 auch pferde[1] (es ersetzt einen Computergegner). ich: das eigene Pferd.
  // Gleiche Stufe, Saat und Eingaben ergeben auf jedem Gerät genau dasselbe Rennen: hier nur + - * / und Vergleiche
  // benutzen, nie Math.sin, Math.pow oder Ähnliches (das rechnen Browser verschieden).
  // Aussehen (Pferd, Trikot) vergibt die Oberfläche.
  function neu(stufe, saat, menschen, ich) {
    const S = STUFEN[stufe] || STUFEN.leicht, r = zufall(saat === undefined ? 1 : saat);
    const zeiten = mischen(S.zeiten.map(function (z) { return z + (r() * 0.7 - 0.35); }), r);
    const teil = mischen(EINTEILUNG.slice(), r);
    const zwei = menschen === 2;
    const bahnen = mischen(zwei ? [0, 1, 4, 5] : [0, 1, 3, 4, 5], r);
    const reiten = function (p) { return Object.assign(p, { mensch: true, kraft: 1, leer: false, gas: false, wind: false, spurt: false }); };
    const pferd = function (nr, bahn) { return { nr: nr, bahn: bahn, von: bahn, w: 1, x: 0, v: 0, zeit: null, warte: 0 }; };
    const liste = [reiten(pferd(0, 2))];
    if (zwei) liste.push(reiten(pferd(1, 3)));
    for (let i = liste.length - 1; i < 5; i++) {
      const g = pferd(i + 1, bahnen[zwei ? i - 1 : i]);
      g.ziel = zeiten[i]; g.a = teil[i];
      liste.push(g);
    }
    return Object.assign(new Zustand(), { stufe: STUFEN[stufe] ? stufe : 'leicht', t: 0, pferde: liste, ich: ich || 0, ende: false, ereignisse: [] });
  }

  // Gemeldet wird nur, was das eigene Pferd betrifft.
  function melden(st, p, art, mehr) { if (p.nr === st.ich) st.ereignisse.push(Object.assign({ art: art }, mehr || {})); }
  // Während eines Bahnwechsels belegt ein Pferd beide Bahnen.
  function belegt(p, bahn) { return p.bahn === bahn || (p.w < 1 && p.von === bahn); }
  function teiltBahn(p, q) { return belegt(q, p.bahn) || (p.w < 1 && belegt(q, p.von)); }

  function frei(st, p, bahn, vorn) {
    if (bahn < 0 || bahn >= WERTE.bahnen) return false;
    return !st.pferde.some(function (q) {
      if (q === p || !belegt(q, bahn)) return false;
      const d = q.x - p.x;
      return d > -WERTE.mindest && d < (vorn || WERTE.mindest);
    });
  }

  function wechseln(st, p, richtung) {
    if (p.w < 1 || st.ende) return false;
    const ziel = p.bahn + richtung;
    if (!frei(st, p, ziel)) return false;
    p.von = p.bahn; p.bahn = ziel; p.w = 0;
    return true;
  }
  // Eigener Bahnwechsel: -1 = nach hinten (▲), +1 = nach vorn (▼)
  function bahnwechsel(st, richtung, nr) {
    const p = st.pferde[nr === undefined ? st.ich : nr];
    if (p.w < 1 || p.zeit !== null) return false;
    const ok = wechseln(st, p, richtung);
    if (!ok) melden(st, p, 'belegt');
    return ok;
  }
  function gas(st, an, nr) { st.pferde[nr === undefined ? st.ich : nr].gas = !!an; }

  // Nächstes Pferd vor p auf einer gemeinsamen Bahn
  function vordermann(st, p) {
    let v = null;
    st.pferde.forEach(function (q) {
      if (q !== p && q.x > p.x && teiltBahn(p, q) && (!v || q.x < v.x)) v = q;
    });
    return v;
  }

  function wunschTempo(st, p, dt) {
    if (p.mensch) {
      if (p.zeit !== null) return WERTE.auslauf;
      const rest = WERTE.laenge - p.x;
      return p.leer ? WERTE.leer : p.gas ? (rest <= WERTE.spurtAb ? WERTE.spurt : WERTE.schnell) : WERTE.ruhig;
    }
    if (p.zeit !== null) return WERTE.auslauf;
    // Gegner: festes Tempoprofil, unabhängig davon, was die Spielerin tut
    const vm = WERTE.laenge / (p.ziel - 1.6);
    return vm * (1 + p.a * (1 - 2 * p.x / WERTE.laenge)) * Math.min(1, (st.t + dt) / 3.2);
  }

  // Gegner, die auflaufen, suchen eine freie Nachbarbahn.
  function ausweichen(st, p, dt) {
    p.warte -= dt;
    if (p.warte > 0 || p.w < 1) return;
    const v = vordermann(st, p);
    if (!v || v.x - p.x > 5.5) return;
    const wunsch = wunschTempo(st, p, 0);
    if (v.v >= wunsch - 0.1) return;
    const seiten = (p.nr % 2) ? [-1, 1] : [1, -1];
    for (let i = 0; i < 2; i++) {
      const z = p.bahn + seiten[i];
      if (frei(st, p, z, 6) && wechseln(st, p, seiten[i])) { p.warte = 1; return; }
    }
    p.warte = 0.25;
  }

  function schritt(st) {
    if (st.ende) return;
    const dt = WERTE.schritt, menschen = st.pferde.filter(function (p) { return p.mensch; });
    st.pferde.forEach(function (p) {
      if (p.w < 1) p.w = Math.min(1, p.w + dt / WERTE.wechselZeit);
      if (!p.mensch && p.zeit === null) ausweichen(st, p, dt);
    });

    menschen.forEach(function (p) {
      // Windschatten: ein Pferd dicht davor auf derselben Bahn
      const v = vordermann(st, p);
      const wind = !!v && p.zeit === null && v.x - p.x <= WERTE.windWeit;
      if (wind !== p.wind) { p.wind = wind; if (wind) melden(st, p, 'wind'); }

      // Kraft
      if (p.zeit === null) {
        if (p.kraft <= 0 && !p.leer) { p.leer = true; melden(st, p, 'muede'); }
        if (p.leer && p.kraft > WERTE.wachAb) p.leer = false;
        if (p.gas && !p.leer) p.kraft -= WERTE.verbrauch * (WERTE.laenge - p.x <= WERTE.spurtAb ? WERTE.verbrauchSpurt : 1) * (wind ? WERTE.windVerbrauch : 1) * dt;
        else p.kraft += WERTE.erholung * (wind ? WERTE.windErholung : 1) * dt;
        p.kraft = Math.max(0, Math.min(1, p.kraft));
      }
    });

    // Laufen: von vorn nach hinten, damit niemand durch ein anderes Pferd hindurchläuft
    st.pferde.slice().sort(function (a, b) { return b.x - a.x; }).forEach(function (p) {
      let z = wunschTempo(st, p, dt);
      const vor = vordermann(st, p);
      if (vor) z = Math.min(z, Math.max(0, vor.v + (vor.x - p.x - WERTE.mindest - 0.3) * 1.5));
      // Gegner laufen exakt ihr Profil; das eigene Pferd zieht an und wird weich langsamer
      if (p.mensch || p.zeit !== null || z < p.v) p.v += Math.max(-WERTE.bremsen * 3 * dt, Math.min(WERTE.anziehen * dt, z - p.v));
      else p.v = Math.min(z, p.v + WERTE.anziehen * dt);
      let x = p.x + p.v * dt;
      if (vor && x > vor.x - WERTE.mindest) { x = Math.max(p.x, vor.x - WERTE.mindest); p.v = Math.min(p.v, vor.v); }
      if (p.zeit === null && x >= WERTE.laenge) {
        p.zeit = st.t + dt * (WERTE.laenge - p.x) / Math.max(1e-9, x - p.x);
        if (p.nr === st.ich) melden(st, p, 'ziel', { platz: platz(st, p.zeit), foto: knapp(st) });
      }
      p.x = x;
    });
    st.t += dt;

    menschen.forEach(function (p) {
      if (!p.spurt && p.x >= WERTE.laenge - WERTE.spurtAb) { p.spurt = true; melden(st, p, 'spurt'); }
    });
    if (st.pferde.every(function (p) { return p.zeit !== null; }) || st.t > 150) st.ende = true;
  }

  function weiter(st, rest, dt) {
    rest += dt;
    while (rest >= WERTE.schritt - 1e-9 && !st.ende) { schritt(st); rest -= WERTE.schritt; }
    return Math.max(0, rest);
  }

  // Bahn eines Pferds auch während des Wechsels (weich)
  function lage(p) { const w = p.w * p.w * (3 - 2 * p.w); return p.von + (p.bahn - p.von) * w; }

  // Platz des eigenen Pferds: nach Zielzeit, sonst nach der Stelle auf der Bahn
  function platz(st, meine) {
    const ich = st.pferde[st.ich];
    if (meine === undefined) meine = ich.zeit;
    return 1 + st.pferde.filter(function (p) {
      if (p === ich) return false;
      if (p.zeit !== null) return meine === null || p.zeit < meine;
      return meine === null && p.x > ich.x;
    }).length;
  }
  // Ist der Zieleinlauf um das eigene Pferd sehr knapp? (auch mit Pferden, die gleich danach ankommen)
  function knapp(st) {
    const ich = st.pferde[st.ich];
    return st.pferde.some(function (p) {
      if (p === ich) return false;
      if (p.zeit !== null) return Math.abs(p.zeit - ich.zeit) < WERTE.foto;
      return (WERTE.laenge - p.x) / Math.max(1, p.v) < WERTE.foto;
    });
  }
  // Alle, in der Reihenfolge des Einlaufs
  function rangliste(st) {
    return st.pferde.slice().sort(function (a, b) {
      return (a.zeit === null ? 1e9 - a.x : a.zeit) - (b.zeit === null ? 1e9 - b.x : b.zeit);
    });
  }
  function sterne(p) { return p <= 3 ? 4 - p : 0; }
  function krone(st) { return st.stufe === (st.pferde[1].mensch ? 'schwer' : 'meister') && platz(st) === 1; }
  function besser(neuE, alt) { return !alt || neuE.platz < alt.platz || (neuE.platz === alt.platz && neuE.zeit < alt.zeit); }

  const Renn = { WERTE: WERTE, STUFEN: STUFEN, ALLEIN: ALLEIN, ZU_ZWEIT: ZU_ZWEIT, neu: neu, schritt: schritt, weiter: weiter, gas: gas, bahnwechsel: bahnwechsel,
    platz: platz, rangliste: rangliste, sterne: sterne, krone: krone, besser: besser, frei: frei, belegt: belegt, zufall: zufall, kopie: kopie, lage: lage };
  if (typeof module !== 'undefined' && module.exports) module.exports = Renn;
  else wurzel.Renn = Renn;
})(this);
