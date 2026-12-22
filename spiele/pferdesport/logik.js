// Regeln für das Springreiten, ohne Zeichnung und ohne Oberfläche. Gerechnet wird in festen kleinen
// Zeitschritten, deshalb ist das Ergebnis bei 30, 60 oder 120 Bildern pro Sekunde gleich.
// Längen in Metern, Zeiten in Sekunden.
(function (wurzel) {
  'use strict';

  // ---------- Alle Stellschrauben an einer Stelle ----------
  const WERTE = {
    genau: 0.08,          // Abweichung bis hier: "Perfekt!"
    passend: 0.22,        // bis hier: fehlerfrei
    frueh: 0.50,          // bis hier zu früh: Stange fällt. Noch früher getippt: es passiert nichts
    spaet: 0.30,          // bis hier zu spät: Stange fällt. Danach verweigert das Pferd
    gnade: 0.04,          // Puffer, bevor verweigert wird (gleicht die Berührungs-Verzögerung aus)
    touchKorrektur: 0.03, // so viel später als sichtbar meldet ein Touchschirm die Berührung
    fehlerStange: 4,
    fehlerVerweigern: 4,
    maxVerweigern: 2,     // danach reitet das Pferd am Hindernis vorbei
    abstand: 3.0,         // Meter vor dem Hindernis: idealer Absprung (Pferdemitte)
    sprungLaenge: 6.0,    // Meter vom Absprung bis zur Landung
    sprungHoehe: 1.35,
    hufVorn: 0.85,        // Vorderhufe liegen so weit vor der Pferdemitte (dort steht die Markierung)
    haltZeit: 0.9,        // Stehen nach dem Verweigern
    bremsWeg: 0.7,        // so weit weicht das Pferd dabei vom Hindernis zurück
    bremsZeit: 0.25,
    anlauf: 14,           // so weit vor dem Hindernis beginnt der neue Anlauf
    tempoZurueck: 7,
    sterne: [0, 4, 8]     // höchstens so viele Fehlerpunkte für 3, 2, 1 Sterne
  };

  // Stufen: Mittel und Schwer kommen später als weitere Einträge dazu (Tempo, Hindernisse, eigene Werte).
  const STUFEN = {
    leicht: {
      name: 'Leicht', tempo: 5.6,
      hindernisse: [
        { x: 26, art: 'rotweiss' }, { x: 62, art: 'blauweiss' }, { x: 104, art: 'hecke' }, { x: 135, art: 'mauer' },
        { x: 181, art: 'holz' }, { x: 219, art: 'wasser' }, { x: 252, art: 'blumen' }, { x: 296, art: 'gold' }
      ],
      ziel: 323
    }
  };

  const DT = 1 / 120;
  const EPS = 1e-9;

  function neu(stufeId) {
    const stufe = STUFEN[stufeId] || STUFEN.leicht;
    return {
      id: STUFEN[stufeId] ? stufeId : 'leicht', stufe: stufe,
      x: 0, zeit: 0, modus: 'galopp', t: 0, nr: 0, verweigert: 0, sprung: null,
      fehler: 0, perfekt: 0, gefallen: stufe.hindernisse.map(function () { return false; }),
      ausgang: stufe.hindernisse.map(function () { return []; }),
      ereignisse: [], ende: false
    };
  }

  function melden(st, art, mehr) { st.ereignisse.push(Object.assign({ art: art, nr: st.nr }, mehr || {})); }

  // Berührung. versatz = Sekunden zwischen dem gerechneten Stand und dem Augenblick des Tippens.
  // Gibt 'perfekt', 'gut', 'frueh', 'spaet' zurück oder null, wenn das Tippen nichts bewirkt.
  function tippen(st, versatz) {
    const h = st.stufe.hindernisse[st.nr];
    if (st.ende || st.modus !== 'galopp' || !h) return null;
    const v = st.stufe.tempo;
    const x = st.x + v * (versatz || 0);
    const d = (x - (h.x - WERTE.abstand)) / v;          // < 0 zu früh, > 0 zu spät
    if (d < -WERTE.frueh - EPS || d > WERTE.spaet + EPS) return null;
    const art = Math.abs(d) <= WERTE.genau + EPS ? 'perfekt' : Math.abs(d) <= WERTE.passend + EPS ? 'gut' : d < 0 ? 'frueh' : 'spaet';
    st.modus = 'sprung';
    st.sprung = { x0: x, art: art, vorbei: false };
    if (art === 'perfekt') st.perfekt++;
    melden(st, 'absprung', { note: art });
    return art;
  }

  function schritt(st) {
    if (st.ende) return;
    st.zeit += DT;
    st.t += DT;
    const v = st.stufe.tempo, h = st.stufe.hindernisse[st.nr];
    if (st.modus === 'galopp') {
      st.x += v * DT;
      if (h && st.x >= h.x - WERTE.abstand + (WERTE.spaet + WERTE.gnade) * v) {
        st.verweigert++;
        st.fehler += WERTE.fehlerVerweigern;
        st.ausgang[st.nr].push('verweigert');
        st.modus = 'stopp'; st.t = 0;
        melden(st, 'verweigert', { male: st.verweigert });
      }
    } else if (st.modus === 'sprung') {
      st.x += v * DT;
      const s = st.sprung;
      if (!s.vorbei && st.x >= h.x) {
        s.vorbei = true;
        const stange = s.art === 'frueh' || s.art === 'spaet';
        st.ausgang[st.nr].push(s.art);
        if (stange) { st.fehler += WERTE.fehlerStange; st.gefallen[st.nr] = true; melden(st, 'stange'); }
        st.nr++; st.verweigert = 0;
      }
      if (st.x >= s.x0 + WERTE.sprungLaenge) { st.modus = 'galopp'; st.sprung = null; melden(st, 'landung'); }
    } else if (st.modus === 'stopp') {
      if (st.t <= WERTE.bremsZeit) st.x -= WERTE.bremsWeg / WERTE.bremsZeit * DT;
      if (st.t >= WERTE.haltZeit) {
        st.modus = st.verweigert >= WERTE.maxVerweigern ? 'vorbei' : 'zurueck';
        st.t = 0;
      }
    } else if (st.modus === 'zurueck') {
      st.x -= WERTE.tempoZurueck * DT;
      if (st.x <= h.x - WERTE.anlauf) { st.x = h.x - WERTE.anlauf; st.modus = 'galopp'; st.t = 0; melden(st, 'anlauf'); }
    } else if (st.modus === 'vorbei') {
      st.x += v * DT;
      const alt = st.stufe.hindernisse[st.nr] || st.stufe.hindernisse[st.nr - 1];
      if (st.verweigert && st.x >= alt.x) { st.ausgang[st.nr].push('vorbei'); st.nr++; st.verweigert = 0; }
      const hinter = st.stufe.hindernisse[st.nr - 1];
      if (!st.verweigert && hinter && st.x >= hinter.x + 4) { st.modus = 'galopp'; st.t = 0; }
    }
    if (st.x >= st.stufe.ziel) { st.ende = true; melden(st, 'ziel'); }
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

  const Regeln = { WERTE: WERTE, STUFEN: STUFEN, DT: DT, neu: neu, tippen: tippen, schritt: schritt, weiter: weiter, sterne: sterne, krone: krone, besser: besser };
  if (typeof module !== 'undefined' && module.exports) module.exports = Regeln;
  else wurzel.Regeln = Regeln;
})(this);
