// Regeln für das Galopprennen, ohne Zeichnung und ohne Oberfläche. Gerechnet wird in festen kleinen
// Zeitschritten, deshalb ist das Ergebnis bei 30, 60 oder 120 Bildern pro Sekunde gleich.
// Längen in Metern, Zeiten in Sekunden. x = Stelle der Nase. Bahn 0 ist die hinterste, 5 die vorderste.
// Hindernisrennen: dieselben Regeln, dazu Hürden (st.huerden, Stufen in HUERDEN) mit Absprungpunkt; ohne Hürden ändert sich nichts.
// Bögen: Die Bahn ist gerade gerechnet (x), kruemmung() sagt, wo sie sich biegt; dort kommt man innen etwas schneller voran als außen.
// Die Zeichnung liest nur den Zustand.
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

  // Bögen: Anfang und Ende (m), weicher Übergang, Halbmesser. Beide in dieselbe Richtung (st.richtung: -1 links, 1 rechts, je Rennen
  // ausgelost). BREIT: Bahnbreite, VORTEIL: Anteil des wirklichen Wegunterschieds, der zählt (zusammen etwa 1,5 m je Bahn).
  const BOEGEN = { stellen: [[160, 265], [385, 490]], weich: 20, radius: 50, BREIT: 1.55, VORTEIL: 0.3 };

  // Zielzeiten der fünf Gegner je Stufe (Sekunden, ohne Behinderung). Mit dem Prüfprogramm abgestimmt.
  const STUFEN = {
    leicht: { name: 'Leicht', zeiten: [54.2, 55.0, 55.8, 56.6, 57.6] },
    mittel: { name: 'Mittel', zeiten: [52.8, 53.5, 54.2, 54.9, 55.8] },
    schwer: { name: 'Schwer', zeiten: [52.5, 52.9, 53.3, 53.8, 54.6] },
    meister: { name: 'Meister', zeiten: [52.2, 52.6, 53.0, 53.5, 54.3] }
  };
  // Hindernisrennen. VOR: bester Absprung so weit vor der Hürde (Nase), LANG: ganzer Sprung, HOCH: Scheitel, FINGER: Ausgleich für
  // die Verzögerung beim Tippen (Sekunden). Neben dem besten Punkt: bis "perfekt" bzw. "gut" Meter, bis WEIT gestreift, sonst kein Sprung.
  const SPRUNG = { VOR: 6.3, LANG: 14, HOCH: 1.25, WEIT: 6.4, FINGER: 0.04, ZITTER: 3, KRAFT: 0.05,
    gestreift: { v: 12, kraft: 0.05 },
    // Nicht gesprungen: Das Pferd bleibt stehen. Auf "Leicht" darf man je Rennen so oft neu anlaufen (stehen, dann zurück), sonst scheidet man aus.
    NEU: { leicht: 1 }, STOPP: 1.2, STEHEN: 0.6, ZURUECK: 1.6, METER: 14 };
  const HUERDEN = {
    leicht: { name: 'Leicht', stellen: [115, 290, 362, 525, 620, 720], perfekt: 1.6, gut: 3.6, zeiten: [52.6, 53.3, 54.1, 55.0, 56.0] },
    mittel: { name: 'Mittel', stellen: [90, 137, 295, 358, 515, 580, 645, 718], perfekt: 1.3, gut: 2.8, zeiten: [52.3, 52.8, 53.4, 54.2, 55.2] },
    schwer: { name: 'Schwer', stellen: [75, 130, 283, 326, 369, 510, 560, 612, 665, 718], perfekt: 1.0, gut: 2.2, zeiten: [51.6, 52.0, 52.6, 53.3, 54.3] }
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
    k.pferde = st.pferde.map(function (p) {
      const q = Object.assign({}, p);
      if (p.sprung) q.sprung = Object.assign({}, p.sprung);
      if (p.zahl) q.zahl = Object.assign({}, p.zahl);
      return q;
    });
    k.ereignisse = [];
    return k;
  }

  // pferde[0] reitet ein Mensch, bei menschen = 2 auch pferde[1] (es ersetzt einen Computergegner). ich: das eigene Pferd.
  // Gleiche Stufe, Saat und Eingaben ergeben auf jedem Gerät genau dasselbe Rennen: hier nur + - * / und Vergleiche
  // benutzen, nie Math.sin, Math.pow oder Ähnliches (das rechnen Browser verschieden).
  // Aussehen (Pferd, Trikot) vergibt die Oberfläche.
  function neu(stufe, saat, menschen, ich, mitHuerden) {
    const L = mitHuerden ? HUERDEN : STUFEN, S = L[stufe] || L.leicht, r = zufall(saat === undefined ? 1 : saat);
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
    const huerden = mitHuerden ? S.stellen.map(function (x) { return x + (r() * 2 - 1) * SPRUNG.ZITTER; }) : [];
    if (mitHuerden) liste.forEach(function (p) { if (p.mensch) p.zahl = { perfekt: 0, gut: 0, gestreift: 0, verpasst: 0 }; });
    return Object.assign(new Zustand(), { stufe: L[stufe] ? stufe : 'leicht', huerden: huerden, richtung: zufall((saat === undefined ? 1 : saat) + 777)() < 0.5 ? -1 : 1, t: 0, pferde: liste, ich: ich || 0, ende: false, ereignisse: [] });
  }

  // Gemeldet wird nur, was das eigene Pferd betrifft.
  function melden(st, p, art, mehr) { if (p.nr === st.ich) st.ereignisse.push(Object.assign({ art: art }, mehr || {})); }
  // Während eines Bahnwechsels belegt ein Pferd beide Bahnen.
  function belegt(p, bahn) {
    if (p.raus || p.halt > 0) return false;                          // steht vor der Hürde: die anderen reiten vorbei
    return p.bahn === bahn || (p.w < 1 && p.von === bahn);
  }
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
    if (p.w < 1 || p.zeit !== null || p.sprung || p.raus || p.halt > 0) return false;         // im Sprung geht es geradeaus
    const ok = wechseln(st, p, richtung);
    if (!ok) melden(st, p, 'belegt');
    return ok;
  }
  function gas(st, an, nr) { st.pferde[nr === undefined ? st.ich : nr].gas = !!an; }

  // ---------- Bögen ----------
  // Krümmung an der Stelle x in 1/m: negativ = links, positiv = rechts, 0 = gerade
  function kruemmung(st, x) {
    for (let i = 0; i < BOEGEN.stellen.length; i++) {
      const a = x - BOEGEN.stellen[i][0], e = BOEGEN.stellen[i][1] - x;
      if (a > 0 && e > 0) return st.richtung * Math.min(1, a / BOEGEN.weich, e / BOEGEN.weich) / BOEGEN.radius;
    }
    return 0;
  }
  // So viel schneller (innen) oder langsamer (außen) kommt ein Pferd im Bogen voran
  function bogenFaktor(st, p) {
    const k = kruemmung(st, p.x);
    return k === 0 ? 1 : 1 + BOEGEN.VORTEIL * BOEGEN.BREIT * (lage(p) - (WERTE.bahnen - 1) / 2) * k;
  }

  // ---------- Hürden ----------
  // Nächste Hürde und wie weit es bis zum besten Absprung ist (negativ: schon vorbei)
  function naechste(st, p) {
    const nr = p.huerde || 0;
    return nr < st.huerden.length ? { nr: nr, x: st.huerden[nr], rest: st.huerden[nr] - SPRUNG.VOR - p.x } : null;
  }
  // Der Knopf "Sprung". Viel zu früh gedrückt springt das Pferd nicht.
  function springen(st, nr) {
    const p = st.pferde[nr === undefined ? st.ich : nr], h = naechste(st, p);
    if (!h || p.sprung || p.raus || p.halt > 0 || p.zeit !== null || st.ende) return false;
    const d = h.rest + p.v * SPRUNG.FINGER, a = Math.abs(d), S = HUERDEN[st.stufe];
    if (d > SPRUNG.WEIT) { if (d < 16) melden(st, p, 'zufrueh'); return false; }
    abheben(st, p, h.nr, a <= S.perfekt ? 'perfekt' : a <= S.gut ? 'gut' : 'gestreift', SPRUNG.LANG, SPRUNG.HOCH, d);
    return true;
  }
  function abheben(st, p, nr, wie, lang, hoch, d) {
    p.sprung = { nr: nr, von: p.x, lang: lang, hoch: hoch, wie: wie, drueber: false };
    p.huerde = nr + 1; p.zahl[wie]++;
    if (wie === 'perfekt') p.kraft = Math.min(1, p.kraft + SPRUNG.KRAFT);
    melden(st, p, 'ab', { wie: wie, d: d });
  }
  function huerdenSchritt(st, p) {
    const s = p.sprung;
    if (s) {
      if (!s.drueber && p.x >= st.huerden[s.nr]) {
        s.drueber = true;
        const f = SPRUNG[s.wie];
        if (f) { p.v = Math.min(p.v, f.v); p.kraft = Math.max(0, p.kraft - f.kraft); }
        melden(st, p, 'drueber', { wie: s.wie });
      }
      if (p.x >= s.von + s.lang) { p.sprung = null; melden(st, p, 'land', { wie: s.wie }); }
      return;
    }
    const h = naechste(st, p);                       // nicht gesprungen: Das Pferd bleibt vor der Hürde stehen
    if (!h || p.x < h.x - SPRUNG.STOPP) return;
    p.x = h.x - SPRUNG.STOPP; p.v = 0; p.zahl.verpasst++;
    if (p.zahl.verpasst <= (SPRUNG.NEU[st.stufe] || 0)) { p.halt = SPRUNG.STEHEN + SPRUNG.ZURUECK; melden(st, p, 'weigert'); }
    else { p.raus = true; melden(st, p, 'raus'); }
  }
  // Höhe über dem Boden an der Stelle x (für das Bild). Gegner springen immer am besten Punkt.
  function hoehe(st, p, x) {
    let von = 0, lang = SPRUNG.LANG, hoch = SPRUNG.HOCH;
    if (p.mensch) { if (!p.sprung) return 0; von = p.sprung.von; lang = p.sprung.lang; hoch = p.sprung.hoch; }
    else {
      const h = st.huerden.filter(function (q) { return x > q - SPRUNG.VOR && x < q - SPRUNG.VOR + SPRUNG.LANG; })[0];
      if (h === undefined) return 0;
      von = h - SPRUNG.VOR;
    }
    const t = ((x - von) / lang - 0.08) / 0.84;
    return t > 0 && t < 1 ? hoch * 4 * t * (1 - t) : 0;
  }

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
    if (p.warte > 0 || p.w < 1 || (st.huerden.length && hoehe(st, p, p.x) > 0)) return;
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
      const wind = !!v && p.zeit === null && !p.raus && v.x - p.x <= WERTE.windWeit;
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
      if (p.raus) return;
      if (p.halt > 0) {
        p.halt -= dt;
        if (p.halt < SPRUNG.ZURUECK) p.x -= SPRUNG.METER / SPRUNG.ZURUECK * dt;
        return;
      }
      let z = wunschTempo(st, p, dt);
      const vor = vordermann(st, p);
      if (vor) z = Math.min(z, Math.max(0, vor.v + (vor.x - p.x - WERTE.mindest - 0.3) * 1.5));
      // Gegner laufen exakt ihr Profil; das eigene Pferd zieht an und wird weich langsamer
      if (p.mensch || p.zeit !== null || z < p.v) p.v += Math.max(-WERTE.bremsen * 3 * dt, Math.min(WERTE.anziehen * dt, z - p.v));
      else p.v = Math.min(z, p.v + WERTE.anziehen * dt);
      let x = p.x + p.v * (p.zeit === null ? bogenFaktor(st, p) : 1) * dt;
      if (vor && x > vor.x - WERTE.mindest) { x = Math.max(p.x, vor.x - WERTE.mindest); p.v = Math.min(p.v, vor.v); }
      if (p.zeit === null && x >= WERTE.laenge) {
        p.zeit = st.t + dt * (WERTE.laenge - p.x) / Math.max(1e-9, x - p.x);
        if (p.nr === st.ich) melden(st, p, 'ziel', { platz: platz(st, p.zeit), foto: knapp(st) });
      }
      p.x = x;
    });
    st.t += dt;

    menschen.forEach(function (p) {
      if (p.zahl && p.zeit === null && !p.raus && !(p.halt > 0)) huerdenSchritt(st, p);
      if (!p.spurt && p.x >= WERTE.laenge - WERTE.spurtAb) { p.spurt = true; melden(st, p, 'spurt'); }
    });
    if (st.pferde.every(function (p) { return p.zeit !== null || p.raus; }) || st.t > 150) st.ende = true;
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
  function krone(st) { return st.huerden.length ? st.stufe === 'schwer' && platz(st) === 1 : st.stufe === (st.pferde[1].mensch ? 'schwer' : 'meister') && platz(st) === 1; }
  function besser(neuE, alt) { return !alt || neuE.platz < alt.platz || (neuE.platz === alt.platz && neuE.zeit < alt.zeit); }

  const Renn = { WERTE: WERTE, STUFEN: STUFEN, HUERDEN: HUERDEN, SPRUNG: SPRUNG, BOEGEN: BOEGEN, kruemmung: kruemmung, bogenFaktor: bogenFaktor, springen: springen, naechste: naechste, hoehe: hoehe, ALLEIN: ALLEIN, ZU_ZWEIT: ZU_ZWEIT, neu: neu, schritt: schritt, weiter: weiter, gas: gas, bahnwechsel: bahnwechsel,
    platz: platz, rangliste: rangliste, sterne: sterne, krone: krone, besser: besser, frei: frei, belegt: belegt, zufall: zufall, kopie: kopie, lage: lage };
  if (typeof module !== 'undefined' && module.exports) module.exports = Renn;
  else wurzel.Renn = Renn;
})(this);
