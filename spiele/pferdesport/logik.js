// Regeln für das Springreiten, ohne Zeichnung und ohne Oberfläche. Gerechnet wird in festen kleinen
// Zeitschritten, deshalb ist das Ergebnis bei 30, 60 oder 120 Bildern pro Sekunde gleich.
// Längen in Metern, Zeiten in Sekunden.
//
// Ein Sprung ist eine Flugbahn in Metern: Nur die Haltedauer legt fest, wie hoch und weit er ist. Das Tempo
// bestimmt nur, wie schnell das Pferd diese Bahn durchfliegt. Ein Hindernis ist ein Kasten (Höhe h, Tiefe w).
// Vorderhufe (+0,55 m) und Hinterhufe (-0,55 m) werden einzeln geprüft. Kein Zufall: gleiche Eingabe, gleiches Ergebnis.
(function (wurzel) {
  'use strict';

  // ---------- Alle Stellschrauben an einer Stelle ----------
  const WERTE = {
    tempoMin: 5.5, tempoMax: 8.5,
    beschleunigen: 2.0,     // m/s je Sekunde, solange "Schneller" gehalten wird
    beruhigen: 1.0,         // m/s je Sekunde nach dem Loslassen
    hoeheKurz: 1.10, weiteKurz: 5.2,   // kurz getippt: Hufe so hoch und so weit (Meter)
    hoeheVoll: 1.90, weiteVoll: 7.6,   // voll gehalten
    tippZeit: 0.10,         // bis hier zählt es als "kurz getippt"
    vollZeit: 0.35,         // ab hier volle Höhe und Weite
    uebergang: 2.1,         // nach frühem Loslassen geht die Bahn auf diesen Metern weich in die niedrigere über
    uebergangVor: 0.05,     // und beginnt so viele Sekunden (bei tempoMax) vor der Stelle des Loslassens
    hufe: 0.55,             // Vorder- und Hinterhufe so weit von der Pferdemitte
    hochKostet: 2.0,        // Tempoverlust nach einem ganz hohen Sprung (niedriger: anteilig)
    stangeKostet: 1.2,      // Tempoverlust nach einem Abwurf
    perfektStreifen: 0.45,  // "Perfekt": Absprung höchstens so weit neben der Feldmitte
    verweigernVor: 0.35,    // Vorderhufe so nah am Hindernis ohne Sprung: das Pferd verweigert
    gnade: 0.04,            // Puffer dafür in Sekunden (gleicht die Berührungs-Verzögerung aus)
    touchKorrektur: 0.03,   // so viel später als sichtbar meldet ein Touchschirm die Berührung
    fehlerStange: 4,
    fehlerVerweigern: 4,
    maxVerweigern: 2,       // danach reitet das Pferd am Hindernis vorbei
    haltZeit: 0.9,          // Stehen nach dem Verweigern
    bremsWeg: 0.7,
    bremsZeit: 0.25,
    anlauf: 14,             // so weit vor dem Hindernis beginnt der neue Anlauf (nie ins vorige hinein)
    tempoZurueck: 8,
    schritt: 2.8,           // Länge eines Galoppsprungs bei tempoMin ...
    schrittMehr: 0.3,       // ... und so viel länger je m/s schneller
    sterne: [0, 4, 8]       // höchstens so viele Fehlerpunkte für 3, 2, 1 Sterne
  };

  // Stufen: Mittel und Schwer kommen später als weitere Einträge dazu. x = Mitte, h = Höhe, w = Tiefe.
  const STUFEN = {
    leicht: {
      name: 'Leicht',
      hindernisse: [
        { x: 18, h: 0.70, w: 0.4, art: 'rotweiss' },
        { x: 35, h: 0.90, w: 0.4, art: 'blauweiss' },
        { x: 56, h: 0.70, w: 1.4, art: 'wasser' },
        { x: 72, h: 1.10, w: 0.4, art: 'mauer' },
        { x: 91, h: 0.85, w: 0.8, art: 'hecke' },
        { x: 113, h: 0.70, w: 0.3, art: 'holz' },
        { x: 131, h: 0.80, w: 1.4, art: 'blumen' },
        { x: 147, h: 1.15, w: 0.3, art: 'planken' },
        { x: 167, h: 0.75, w: 0.7, art: 'stroh' },
        { x: 184, h: 0.70, w: 1.5, art: 'graben' },
        { x: 205, h: 1.00, w: 0.6, art: 'kisten' },
        { x: 224, h: 1.05, w: 0.8, art: 'gold' }
      ],
      ziel: 232
    }
  };

  const DT = 1 / 120;
  const EPS = 1e-9;
  const klemm = function (w, a, b) { return w < a ? a : w > b ? b : w; };

  // Die beiden festen Bahnen: Höhe der Hufe nach s Metern. Die volle Bahn beginnt genauso steil wie die kurze,
  // damit nach dem Loslassen nichts knickt.
  function kurzeBahn(s) { const u = s / WERTE.weiteKurz; return 4 * WERTE.hoeheKurz * u * (1 - u); }
  function volleBahn(s) {
    const u = s / WERTE.weiteVoll, k = (WERTE.hoeheKurz / WERTE.weiteKurz) / (WERTE.hoeheVoll / WERTE.weiteVoll) - 1;
    return 4 * WERTE.hoeheVoll * u * (1 - u) * (1 + k * (1 - 2 * u) * (1 - 2 * u));
  }
  // Solange der Knopf gehalten wird, fliegt das Pferd die volle Bahn. Wird früher losgelassen, geht sie weich
  // in die Bahn zur Haltedauer über. q = 0 (kurz) .. 1 (voll), ab = Metern beim Loslassen.
  function meterHoehe(q, ab, s) {
    const voll = volleBahn(s);
    if (q >= 1) return voll;
    const m = klemm((s - ab) / WERTE.uebergang, 0, 1);
    return voll - (1 - q) * (voll - kurzeBahn(s)) * m * m * (3 - 2 * m);
  }
  const DS = 0.01;
  const speicher = new Map();
  function bahn(v, dauer) {
    const d = dauer >= WERTE.vollZeit ? Infinity : Math.max(0, dauer);
    const q = d === Infinity ? 1 : klemm((d - WERTE.tippZeit) / (WERTE.vollZeit - WERTE.tippZeit), 0, 1);
    const ab = q >= 1 ? 0 : WERTE.tempoMax * Math.max(0, d - WERTE.uebergangVor);   // tempoMax: so liegt die Stelle bei keinem Tempo hinter dem Pferd
    const k = v + '/' + d;
    let b = speicher.get(k);
    if (b) return b;
    const y = [0];
    let gipfel = 0, gipfelS = 0;
    for (let i = 1; i < 2000; i++) {
      const h = meterHoehe(q, ab, i * DS);
      if (h > gipfel) { gipfel = h; gipfelS = i * DS; }
      if (h <= 0) {
        const weite = (i - 1 + y[i - 1] / (y[i - 1] - h)) * DS;
        y.push(0);
        b = { y: y, v: v, q: q, ab: ab, weite: weite, T: weite / v, gipfel: gipfel, gipfelT: gipfelS / v };
        if (speicher.size > 4000) speicher.clear();
        speicher.set(k, b);
        return b;
      }
      y.push(h);
    }
    throw new Error('Flugbahn endet nicht');
  }
  function hoehe(b, t) {
    if (t <= 0 || t >= b.T) return 0;
    return Math.max(0, meterHoehe(b.q, b.ab, b.v * t));
  }

  // Von wann bis wann sind die Hufe mindestens so hoch wie h? null = nie.
  function ueber(b, h) {
    const y = b.y;
    let a = -1, e = -1;
    for (let i = 1; i < y.length; i++) {
      if (a < 0 && y[i] >= h) a = (i - 1 + (h - y[i - 1]) / (y[i] - y[i - 1])) * DS;
      if (a >= 0 && y[i] < h) { e = (i - 1 + (y[i - 1] - h) / (y[i - 1] - y[i])) * DS; break; }
    }
    return a < 0 ? null : [a / b.v, e / b.v];
  }

  // In welchem Bereich darf die Pferdemitte abspringen, damit nichts berührt wird? [von, bis] oder null.
  function fenster(hind, b) {
    const u = ueber(b, hind.h);
    if (!u) return null;
    const bis = hind.x - hind.w / 2 - WERTE.hufe - b.v * u[0];
    const von = hind.x + hind.w / 2 + WERTE.hufe - b.v * u[1];
    return von <= bis ? [von, bis] : null;
  }

  // Das Absprungfeld liegt fest: Wo dürfen die Vorderhufe beim Tippen sein, damit ein voll gehaltener Sprung
  // fehlerfrei ist? Unabhängig vom Tempo. mitte = Mitte des "Perfekt"-Streifens.
  const felder = new Map();
  function feld(hind) {
    const k = hind.x + '/' + hind.h + '/' + hind.w;
    let r = felder.get(k);
    if (r === undefined) {
      const f = fenster(hind, bahn(WERTE.tempoMin, Infinity));
      r = f ? { von: f[0] + WERTE.hufe, bis: f[1] + WERTE.hufe, mitte: (f[0] + f[1]) / 2 + WERTE.hufe } : null;
      felder.set(k, r);
    }
    return r;
  }

  function neu(stufeId) {
    const stufe = STUFEN[stufeId] || STUFEN.leicht;
    return {
      id: STUFEN[stufeId] ? stufeId : 'leicht', stufe: stufe,
      x: 0, v: WERTE.tempoMin, zeit: 0, phase: 0, modus: 'galopp', t: 0, nr: 0, verweigert: 0, sprung: null,
      gas: false, gasWechsel: [], wunsch: null,
      fehler: 0, perfekt: 0, gefallen: stufe.hindernisse.map(function () { return false; }),
      ausgang: stufe.hindernisse.map(function () { return []; }),
      ereignisse: [], ende: false
    };
  }

  function melden(st, art, mehr) { st.ereignisse.push(Object.assign({ art: art, nr: st.nr }, mehr || {})); }

  // Alle Eingaben gelten genau zu ihrem Augenblick, auch wenn er zwischen zwei Bildern liegt.
  // versatz = Sekunden zwischen dem gerechneten Stand und dem Augenblick der Eingabe.
  // "Schneller" drücken (an) oder loslassen.
  function gas(st, an, versatz) { st.gasWechsel.push({ ab: st.zeit + Math.max(0, versatz || 0), an: !!an }); }

  function abheben(st, versatz, dauer) {
    const v = st.v;
    st.wunsch = null;
    st.modus = 'sprung';
    st.sprung = { x0: st.x + v * versatz, v: v, t: -versatz, dauer: dauer, stange: false };
    melden(st, 'absprung');
  }
  // Sprungknopf berührt: das Pferd springt sofort ab. Gibt true zurück, wenn ein Sprung beginnt.
  function springen(st, versatz) {
    if (st.ende || st.modus !== 'galopp' || st.wunsch) return false;
    if ((versatz || 0) > DT) st.wunsch = { ab: st.zeit + versatz, dauer: Infinity };
    else abheben(st, versatz || 0, Infinity);
    return true;
  }
  // Sprungknopf losgelassen nach "dauer" Sekunden.
  function loslassen(st, dauer) {
    const s = st.wunsch || st.sprung;
    if (s && s.dauer === Infinity && dauer < WERTE.vollZeit) s.dauer = Math.max(0, dauer);
  }

  function abwurf(st, hind, b) {
    const s = st.sprung, f = fenster(hind, b);
    const grund = b.gipfel < hind.h || !f ? 'Zu niedrig' : s.x0 > f[1] ? 'Zu spät' : 'Zu früh';
    s.stange = true;
    st.fehler += WERTE.fehlerStange; st.gefallen[st.nr] = true; st.ausgang[st.nr].push(grund);
    melden(st, 'stange', { grund: grund });
    st.nr++; st.verweigert = 0;
  }

  // Prüft im laufenden Sprung das nächste Hindernis: Hufe im Kasten und tiefer als h -> Stange.
  function pruefeSprung(st, von, bis) {
    const s = st.sprung, hind = st.stufe.hindernisse[st.nr];
    if (!hind || s.stange) return;
    const b = bahn(s.v, s.dauer), a = hind.x - hind.w / 2, e = hind.x + hind.w / 2;
    const punkte = [(a - s.x0 - WERTE.hufe) / s.v, (e - s.x0 - WERTE.hufe) / s.v, (a - s.x0 + WERTE.hufe) / s.v, (e - s.x0 + WERTE.hufe) / s.v];
    for (let i = 0; i < 4; i++) {
      const t = punkte[i];
      if (t > von - EPS && t <= bis && hoehe(b, t) < hind.h - 1e-6) { abwurf(st, hind, b); return; }
    }
    if (punkte[3] <= bis) {                                 // Hinterhufe sind drüber: geschafft
      const fe = feld(hind);
      const perfekt = !!fe && Math.abs(s.x0 + WERTE.hufe - fe.mitte) <= WERTE.perfektStreifen + 1e-9;
      st.ausgang[st.nr].push(perfekt ? 'perfekt' : 'gut');
      if (perfekt) st.perfekt++;
      melden(st, 'drueber', { perfekt: perfekt });
      st.nr++; st.verweigert = 0;
    }
  }

  function schritt(st) {
    if (st.ende) return;
    st.zeit += DT;
    st.t += DT;
    while (st.gasWechsel.length && st.gasWechsel[0].ab <= st.zeit) st.gas = st.gasWechsel.shift().an;
    if (st.wunsch && st.wunsch.ab <= st.zeit && st.modus === 'galopp') { const w = st.wunsch; st.zeit -= DT; const vs = w.ab - st.zeit; st.zeit += DT; abheben(st, vs, w.dauer); }
    const h = st.stufe.hindernisse[st.nr];
    if (st.modus === 'galopp') {
      st.v = klemm(st.v + (st.gas ? WERTE.beschleunigen : -WERTE.beruhigen) * DT, WERTE.tempoMin, WERTE.tempoMax);
      st.x += st.v * DT;
      st.phase = (st.phase + st.v * DT / (WERTE.schritt + WERTE.schrittMehr * (st.v - WERTE.tempoMin))) % 1;
      if (h && st.x + WERTE.hufe >= h.x - h.w / 2 - WERTE.verweigernVor + WERTE.gnade * st.v) {
        st.verweigert++;
        st.fehler += WERTE.fehlerVerweigern;
        st.ausgang[st.nr].push('verweigert');
        st.modus = 'stopp'; st.t = 0; st.v = WERTE.tempoMin; st.wunsch = null;
        melden(st, 'verweigert', { male: st.verweigert });
      }
    } else if (st.modus === 'sprung') {
      const s = st.sprung, von = s.t;
      s.t += DT;
      const b = bahn(s.v, s.dauer);
      st.x = s.x0 + s.v * s.t;
      pruefeSprung(st, von, Math.min(s.t, b.T));
      if (s.t >= b.T) {
        // Gelandet, aber die Vorderhufe stehen schon im Hindernis: auch das wirft die Stange ab.
        const nah = st.stufe.hindernisse[st.nr];
        if (nah && !s.stange && s.x0 + s.v * b.T + WERTE.hufe > nah.x - nah.w / 2) abwurf(st, nah, b);
        const hoch = klemm((b.gipfel - WERTE.hoeheKurz) / (WERTE.hoeheVoll - WERTE.hoeheKurz), 0, 1);
        st.v = Math.max(WERTE.tempoMin, s.v - WERTE.hochKostet * hoch - (s.stange ? WERTE.stangeKostet : 0));
        st.modus = 'galopp'; st.sprung = null;
        melden(st, 'landung');
      }
    } else if (st.modus === 'stopp') {
      if (st.t <= WERTE.bremsZeit) st.x -= WERTE.bremsWeg / WERTE.bremsZeit * DT;
      if (st.t >= WERTE.haltZeit) {
        st.modus = st.verweigert >= WERTE.maxVerweigern ? 'vorbei' : 'zurueck';
        st.t = 0;
      }
    } else if (st.modus === 'zurueck') {
      const vor = st.stufe.hindernisse[st.nr - 1];
      const ab = Math.max(h.x - WERTE.anlauf, vor ? vor.x + vor.w / 2 + 1.5 : 0);
      st.x -= WERTE.tempoZurueck * DT;
      st.phase = (st.phase + 1 - WERTE.tempoZurueck * DT / WERTE.schritt) % 1;
      if (st.x <= ab) { st.x = ab; st.modus = 'galopp'; st.t = 0; melden(st, 'anlauf'); }
    } else if (st.modus === 'vorbei') {
      st.x += WERTE.tempoMin * DT;
      st.phase = (st.phase + WERTE.tempoMin * DT / WERTE.schritt) % 1;
      if (st.verweigert && st.x >= h.x) { st.ausgang[st.nr].push('vorbei'); st.nr++; st.verweigert = 0; }
      const hinter = st.stufe.hindernisse[st.nr - 1];
      if (!st.verweigert && hinter && st.x >= hinter.x + hinter.w / 2 + 1.5) { st.modus = 'galopp'; st.t = 0; }
    }
    if (st.x >= st.stufe.ziel && st.modus !== 'sprung') { st.ende = true; melden(st, 'ziel'); }
  }

  // Bildschleife: verbraucht die vergangene Zeit in festen Schritten und gibt den Rest zurück.
  function weiter(st, rest, dt) {
    rest += dt;
    while (rest >= DT - EPS) { schritt(st); rest -= DT; }
    return rest;
  }

  function sterne(fehler) { return fehler <= WERTE.sterne[0] ? 3 : fehler <= WERTE.sterne[1] ? 2 : fehler <= WERTE.sterne[2] ? 1 : 0; }
  function krone(st) { return st.fehler === 0 && st.perfekt === st.stufe.hindernisse.length; }
  // Rekord: weniger Fehlerpunkte gewinnt, bei Gleichstand die kürzere Zeit (auf Hundertstel).
  function besser(neu, alt) {
    if (!alt) return true;
    if (neu.fehler !== alt.fehler) return neu.fehler < alt.fehler;
    return Math.round(neu.zeit * 100) < Math.round(alt.zeit * 100);
  }

  const Regeln = { WERTE: WERTE, STUFEN: STUFEN, DT: DT, neu: neu, springen: springen, loslassen: loslassen, gas: gas, schritt: schritt, weiter: weiter,
    bahn: bahn, hoehe: hoehe, ueber: ueber, fenster: fenster, feld: feld, sterne: sterne, krone: krone, besser: besser };
  if (typeof module !== 'undefined' && module.exports) module.exports = Regeln;
  else wurzel.Regeln = Regeln;
})(this);
