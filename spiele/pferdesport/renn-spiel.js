// Oberfläche vom Galopprennen: Startbild, Zählen, Rennen mit drei Knöpfen, Anzeige, Ergebnis.
// Allein rechnet dieses Gerät selbst (st), zu zweit kommt st aus renn-duell.js; den Ablauf dafür macht renn-zuzweit.js (duo).
(function () {
  'use strict';
  const R = window.Renn, D = window.RennDaten, Seite = window.RennBild, Sattel = window.RennSattel, B = window.RennBilder, Ton = window.Ton, Sport = window.Sport, Duell = window.RennDuell;
  const $ = function (id) { return document.getElementById(id); };
  const MENUE = '../../index.html?v=8.0';
  const VOR = 'kinderspiele.pferdesport.galopp.';

  function lesen(k) { try { return localStorage.getItem(VOR + k); } catch (e) { return null; } }
  function merken(k, w) { try { localStorage.setItem(VOR + k, w); } catch (e) { /* ignorieren */ } }
  const finde = function (liste, id) { return liste.filter(function (e) { return e.id === id; })[0] || liste[0]; };
  const wahl = { pferd: finde(D.PFERDE, lesen('pferd')), trikot: finde(D.TRIKOTS, lesen('trikot')), ort: finde(D.ORTE, lesen('ort')), stufe: 'mittel', duoStufe: 'leicht' };
  const kennt = function (stufen, id) { return stufen.some(function (s) { return s[0] === id; }); };
  if (kennt(R.ALLEIN, lesen('stufe'))) wahl.stufe = lesen('stufe');
  if (kennt(R.ZU_ZWEIT, lesen('zuzweit.stufe'))) wahl.duoStufe = lesen('zuzweit.stufe');
  function rekord(stufe) {
    try { const r = JSON.parse(lesen('rekord.' + stufe)); return r && typeof r.platz === 'number' && typeof r.zeit === 'number' ? r : null; } catch (e) { return null; }
  }
  function zeitText(s) {
    const z = Math.round(s * 100);
    return Math.floor(z / 6000) + ':' + String(Math.floor(z / 100) % 60).padStart(2, '0') + ',' + String(z % 100).padStart(2, '0');
  }
  const rgb = function (f) { return 'rgb(' + f.join(',') + ')'; };

  const canvas = $('rennbahn'), c = canvas.getContext('2d', { alpha: false });
  let Bild = Seite;                                // Zeichnung: Sattel (renn-sattel.js) oder Seite (renn-bild.js), gleiche Aufrufe
  const imSattel = function () { return Bild === Sattel; };
  let M = null, L = null, dpr = 1, hochkant = false;
  let st = null, paare = null, phase = 'start';   // start | laden | zaehlen | lauf | ziel | ergebnis
  let rest = 0, letzte = 0, uhr = 0, zaehler = 0, zielIn = 0, ladeNr = 0;
  let duo = null, duell = null, angehalten = false, zaehlStand = -1, vorlauf = 0, gemeldet = {};
  let hufStelle = 0, feldUhr = 0, punkte = [], gezeigt = {}, lageInfo = null;

  function groesse() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const k = canvas.getBoundingClientRect();
    if (!k.width || !k.height) return;
    const b = Math.round(k.width * dpr), h = Math.round(k.height * dpr);
    if (canvas.width !== b || canvas.height !== h) { canvas.width = b; canvas.height = h; }
    M = Bild.masse(k.width, k.height);
    L = Bild.landschaft(M, R.WERTE.laenge);
  }
  function zeichnen() {
    if (!st || !M) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    lageInfo = Bild.zeichnen(c, M, L, st, phase === 'zaehlen' || st.ende ? 0 : rest, uhr, duell && duell.versatz);
  }

  function meldung(text, art) {
    const m = $('meldung');
    m.className = ''; m.textContent = text;
    void m.offsetWidth;                              // Animation neu starten
    m.className = 'an ' + (art || '');
  }

  // ---------- Anzeige ----------
  function setze(id, wert, wie) { if (gezeigt[id] !== wert) { gezeigt[id] = wert; wie($(id), wert); } }
  const text = function (el, w) { el.textContent = w; };
  function anzeigen() {
    const ich = st.pferde[st.ich];
    setze('r-platz', R.platz(st), text);
    setze('r-rest', Math.max(0, Math.ceil(R.WERTE.laenge - ich.x)), text);
    setze('kraft-fuell', Math.round(st.kraft * 200) / 2, function (el, w) { el.style.width = w + '%'; });
    setze('kraft', st.leer ? 'muede' : st.kraft < 0.3 ? 'knapp' : st.kraft < 0.55 ? 'halb' : 'voll', function (el, w) { el.className = w; });
    setze('kraft-wort', st.leer ? 'Müde!' : 'Kraft', text);
    setze('wind', !!st.wind && phase === 'lauf', function (el, w) { el.hidden = !w; });
    st.pferde.forEach(function (p, i) { punkte[i].style.left = (Math.max(0, Math.min(1, p.x / R.WERTE.laenge)) * 100).toFixed(2) + '%'; });
  }

  // ---------- Ablauf ----------
  function aussehen() {
    const r = R.zufall(Math.floor(Math.random() * 1e9));
    const misch = function (l) { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = l[i]; l[i] = l[j]; l[j] = t; } return l; };
    const pferde = misch(D.PFERDE.filter(function (p) { return p !== wahl.pferd; }));
    const trikots = misch(D.TRIKOTS.filter(function (t) { return t !== wahl.trikot; }));
    return [{ pferd: wahl.pferd, trikot: wahl.trikot }].concat(pferde.map(function (p, i) { return { pferd: p, trikot: trikots[i] }; }));
  }

  function los() {
    if (phase === 'laden') return;
    if (duo.an()) { Ton.wecken(); if (phase === 'ergebnis') duo.nochmal(); else duo.starten(); return; }
    laden(aussehen(), starten);
  }
  function laden(neuePaare, dann) {
    Ton.wecken(); Ton.jubelAus(); knoepfeZeigen(false);
    phase = 'laden'; st = null; duell = null; angehalten = false; Sport.pause.spielt(false);
    const nr = ++ladeNr;
    paare = neuePaare;
    ansichtSetzen();
    $('renn-lade-text').textContent = 'Lädt ...';
    Sport.zeigen(''); $('renn-ergebnis').hidden = true; $('renn-leiste').hidden = true;
    $('renn-lade').hidden = false; canvas.hidden = false;
    groesse();
    (imSattel() ? Sattel.bereit(paare, wahl.ort.id, duo.an() && !duo.erster() ? 1 : 0) : B.bereit(paare, M.s * dpr * 1.08 / D.pixelJeMeter)).then(function () {
      if (nr !== ladeNr) return;
      if (duo.an()) $('renn-lade-text').textContent = 'Gleich geht es los ...';
      dann();
    }, function () {
      if (nr !== ladeNr) return;
      $('renn-lade-text').textContent = 'Die Bilder konnten nicht geladen werden. Tippe auf „Zurück“.';
    });
  }

  // Ansicht nach der Ortswahl; die Bilder der anderen Ansicht werden freigegeben. Im Sattel wechselt man die Bahn mit links und rechts.
  function ansichtSetzen() {
    Bild = wahl.ort.id === 'seite' ? Seite : Sattel;
    if (imSattel()) B.freigeben(); else Sattel.freigeben();
    $('spiel').classList.toggle('sattel', imSattel());
    hoch.textContent = imSattel() ? '◀' : '▲'; runter.textContent = imSattel() ? '▶' : '▼';
  }

  // neuesDuell: nur zu zweit
  function starten(neuesDuell) {
    duell = neuesDuell || null;
    st = duell ? duell.schau() : R.neu(wahl.stufe, Math.floor(Math.random() * 1e9));
    $('renn-lade').hidden = true;
    gemeldet = {}; zaehlStand = -1; vorlauf = 0; angehalten = false;
    Sport.pauseText(''); Sport.pause.spielt(true);
    phase = 'zaehlen'; rest = 0; zaehler = 0; zielIn = 0; hufStelle = 0; feldUhr = 0; gezeigt = {};
    const leiste = $('strecke');
    leiste.textContent = '';
    punkte = paare.map(function (p, i) {
      const s = document.createElement('i');
      s.style.background = rgb(p.trikot.farbe);
      if (i === st.ich) s.className = 'ich';
      else if (st.pferde[i].mensch) s.className = 'anderes';
      leiste.appendChild(s);
      return s;
    });
    $('renn-leiste').hidden = false; knoepfeZeigen(true);
    $('meldung').className = ''; $('meldung').textContent = '';
    groesse(); anzeigen(); zeichnen(); schleife();
  }

  // "Zurück" aus Rennen, Laden und Ergebnis
  function zurueck() { if (duo.an()) duo.zurueck(); else zumStart(); }
  function vomStart() { if (duo.an()) duo.zurueck(); else if (Sport.seite() === 'wahl') Sport.zeigen('haupt'); else window.location.href = MENUE; }
  function zumStart() {
    st = null; duell = null; angehalten = false; phase = 'start'; ladeNr++; Sport.pause.spielt(false);
    Ton.jubelAus(); knoepfeZeigen(false);
    canvas.hidden = true;
    $('renn-lade').hidden = true; $('renn-ergebnis').hidden = true; $('renn-leiste').hidden = true;
    $('meldung').className = ''; $('meldung').textContent = '';
    Sport.zeigen('haupt');
    startZeigen();
  }

  function fertig() {
    if (duell) { st = duell.endstand(); duo.fertig(); }
    while (!st.ende) R.schritt(st);                // die Nachzügler zu Ende rechnen
    st.ereignisse.length = 0;
    phase = 'ergebnis'; knoepfeZeigen(false); Sport.pause.spielt(false);
    const ich = st.pferde[st.ich], platz = R.platz(st), sterne = R.sterne(platz), krone = R.krone(st);
    const erg = { platz: platz, zeit: ich.zeit }, alt = rekord(st.stufe), neuer = !duell && R.besser(erg, alt);
    if (neuer) merken('rekord.' + st.stufe, JSON.stringify(erg));
    $('re-sterne').innerHTML = [0, 1, 2].map(function (i) { return i < sterne ? '<span>★</span>' : '<span class="leer">★</span>'; }).join('');
    $('re-sterne').setAttribute('aria-label', sterne + ' von 3 Sternen');
    $('re-krone').hidden = !krone;
    $('re-titel').textContent = platz === 1 ? 'Gewonnen!' : platz <= 3 ? 'Toll geritten!' : 'Im Ziel!';
    $('re-platz').textContent = 'Platz ' + platz + ' von 6';
    $('re-zeit').textContent = zeitText(ich.zeit);
    if (duell) duoErgebnis();
    else {
      $('re-rekord').textContent = neuer ? 'Neuer Rekord!' : 'Rekord: Platz ' + alt.platz + ' in ' + zeitText(alt.zeit);
      $('re-warten').textContent = ''; $('renn-nochmal').hidden = false;
    }
    const liste = $('re-liste');
    liste.textContent = '';
    R.rangliste(st).forEach(function (p, i) {
      const li = document.createElement('li'), farbe = document.createElement('i'), name = document.createElement('span'), zeit = document.createElement('b'), nr = document.createElement('em');
      nr.textContent = (i + 1) + '.';
      farbe.style.background = rgb(paare[p.nr].trikot.farbe);
      name.textContent = paare[p.nr].pferd.name + (p.nr === st.ich ? ' (du)' : p.mensch ? ' (anderes Gerät)' : '');
      zeit.textContent = p.zeit === null ? '–' : zeitText(p.zeit);
      if (p.nr === st.ich) li.className = 'ich'; else if (p.mensch) li.className = 'anderes';
      li.appendChild(nr); li.appendChild(farbe); li.appendChild(name); li.appendChild(zeit);
      liste.appendChild(li);
    });
    Ton.jubelAus(); Ton.ziel();
    $('renn-leiste').hidden = true;
    $('meldung').className = ''; $('meldung').textContent = '';
    $('renn-ergebnis').hidden = false;
  }

  // Zu zweit: wer von euch war schneller? Wird aufgefrischt, wenn das andere Gerät fertig oder weg ist.
  function duoErgebnis() {
    if (phase !== 'ergebnis' || !duell) return;
    const meine = st.pferde[st.ich].zeit, seine = st.pferde[1 - st.ich].zeit;
    $('re-rekord').textContent = seine === null || meine < seine ? 'Du warst schneller als das andere Gerät!' : meine > seine ? 'Das andere Gerät war schneller.' : 'Ihr wart gleich schnell!';
    $('re-warten').textContent = !duo.verbunden() ? 'Die Verbindung ist weg.' : duo.fehlt() ? duo.WEG : duo.reitetNoch() ? 'Das andere Gerät reitet noch.' : '';
    $('renn-nochmal').hidden = !duo.verbunden() || duo.reitetNoch() || duo.fehlt();
  }

  // Zu zweit wird manches nachgerechnet; darum meldet hier der Vergleich mit dem letzten Bild, jedes nur einmal.
  function duellMelden() {
    const ich = st.pferde[st.ich], er = st.pferde[1 - st.ich];
    if (st.ereignisse.some(function (e) { return e.art === 'belegt'; })) { Ton.belegt(); hinweis('Die Bahn ist belegt!'); }
    st.ereignisse.length = 0;
    if (ich.leer && !gemeldet.leer) hinweis('Dein Pferd ist müde – loslassen!');
    gemeldet.leer = ich.leer;
    if (ich.spurt && !gemeldet.spurt) { gemeldet.spurt = true; meldung('Endspurt!', 'perfekt'); Ton.jubelAn(0.05); }
    if (ich.zeit !== null && !gemeldet.ziel) {
      gemeldet.ziel = true;
      const platz = R.platz(st), knapp = st.pferde.some(function (p) { return p !== ich && Math.abs(p.x - ich.x) < 1.7; }) || Math.abs(er.x - ich.x) < 5;
      phase = 'ziel'; zielIn = 2.4; knoepfeZeigen(false);
      meldung(knapp ? 'Fotofinish!' : platz === 1 ? 'Sieg!' : 'Ziel!', 'perfekt');
      Ton.ziel(); Ton.jubelAn(platz <= 3 ? 0.16 : 0.1);
    }
  }

  function ereignisse() {
    while (st.ereignisse.length) {
      const e = st.ereignisse.shift();
      if (e.art === 'belegt') { Ton.belegt(); hinweis('Die Bahn ist belegt!'); }
      else if (e.art === 'muede') hinweis('Dein Pferd ist müde – loslassen!');
      else if (e.art === 'spurt') { meldung('Endspurt!', 'perfekt'); Ton.jubelAn(0.05); }
      else if (e.art === 'ziel') {
        phase = 'ziel'; zielIn = 2.4; knoepfeZeigen(false);
        meldung(e.foto ? 'Fotofinish!' : e.platz === 1 ? 'Sieg!' : 'Ziel!', 'perfekt');
        Ton.ziel(); Ton.jubelAn(e.platz <= 3 ? 0.16 : 0.1);
      }
    }
  }
  let hinweisUhr = null;
  function hinweis(t) {
    const h = $('hinweis');
    h.textContent = t; h.hidden = false;
    clearTimeout(hinweisUhr);
    hinweisUhr = setTimeout(function () { h.hidden = true; }, 1300);
  }

  // Hufschläge: drei Schläge je Galoppsprung beim eigenen Pferd, dazu leise das Feld; Jubel wird lauter.
  function klang(dt) {
    const ich = st.pferde[st.ich];
    const jetzt = ich.x / Bild.SPRUNGWEITE;
    [0.40, 0.52, 0.66].forEach(function (a, i) { if (Math.floor(jetzt - a) > Math.floor(hufStelle - a)) Ton.huf(i); });
    hufStelle = jetzt;
    feldUhr -= dt;
    if (feldUhr <= 0 && ich.x > 1) {
      feldUhr = 0.09 + Math.random() * 0.08;
      const nah = st.pferde.filter(function (p) { return p !== ich && Math.abs(p.x - ich.x) < 14; }).length;
      if (nah) Ton.feld(0.4 + nah * 0.15);
    }
    if (phase === 'lauf' && st.spurt) Ton.jubelAn(0.05 + 0.09 * Math.min(1, Math.max(0, (ich.x - 600) / 200)));
  }

  // Die Bildschleife läuft nur während eines Rennens.
  let laeuft = false;
  function schleife() { if (!laeuft) { laeuft = true; letzte = 0; requestAnimationFrame(takt); } }
  function takt(jetzt) {
    if (!st || phase === 'ergebnis') { laeuft = false; return; }
    const dt = letzte ? Math.min(0.1, Math.max(0, (jetzt - letzte) / 1000)) : 0;
    letzte = jetzt;
    if (duell) duellTakt(dt);
    else if (!hochkant && !document.hidden && !angehalten) {
      uhr += dt;
      if (phase === 'zaehlen') { zaehler += zaehlStand < 0 ? 0 : dt; zaehlen(); }
      else {
        rest = R.weiter(st, rest, dt);
        ereignisse();
        klang(dt);
        if (phase === 'ziel') { zielIn -= dt; if (zielIn <= 0) fertig(); }
      }
      if (phase !== 'ergebnis') { anzeigen(); zeichnen(); }
    }
    requestAnimationFrame(takt);
  }

  // 3, 2, 1, Los nach dem Stand von "zaehler" (Sekunden)
  function zaehlen() {
    const nun = Math.floor(zaehler / 0.8 + 1e-6);
    if (nun === zaehlStand || nun < 0) return;
    zaehlStand = nun;
    if (nun < 3) { meldung(String(3 - nun)); Ton.zaehl(false); return; }
    meldung('Los!', 'perfekt'); Ton.zaehl(true); phase = 'lauf';
    if (gasHalter.size > 0) gasGeben(true);
  }
  function gasGeben(an) { if (duell) { duell.eingabe(an ? Duell.GAS_AN : Duell.GAS_AUS); duo.schicken(true); } else R.gas(st, an); }

  // Zu zweit bestimmt die gemeinsame Uhr, wie weit gerechnet wird. Das Rennen wartet nicht auf ein einzelnes Gerät.
  function duellTakt(dt) {
    duo.schicken(false);
    if (angehalten) return;
    uhr += dt;
    const zeit = duo.zeit();
    if (phase === 'zaehlen') { zaehler = Math.min(zeit, duo.ZAEHLEN); zaehlen(); }
    nachPause();
    if (phase !== 'zaehlen') {
      const lauf = Math.max(0, zeit - duo.ZAEHLEN), dtR = R.WERTE.schritt;
      st = duell.vor(Math.floor(lauf / dtR + 1e-6), dt);
      rest = Math.max(0, Math.min(dtR, lauf - duell.tick() * dtR));
      duellMelden();
      klang(dt);
      if (phase === 'ziel') {
        zielIn -= dt;
        if (zielIn <= 0 && duell.entschieden()) { fertig(); return; }
        if (zielIn <= 0 && !duell.weg() && $('hinweis').hidden) hinweis('Das andere Pferd läuft noch ...');
      }
    }
    anzeigen(); zeichnen();
  }

  // Nach einer Pause zu zweit stehen beide Pferde noch, bis 3, 2, 1 gezählt ist.
  function nachPause() {
    const nun = phase === 'zaehlen' ? 0 : Math.min(3, Math.ceil(duo.nochWarten() / 0.7));
    if (nun === vorlauf) return;
    vorlauf = nun;
    if (nun > 0) { meldung(String(nun)); Ton.zaehl(false); } else { meldung('Los!', 'perfekt'); Ton.zaehl(true); }
  }

  // ---------- Knöpfe im Rennen ----------
  const gasKnopf = $('renn-gas'), hoch = $('bahn-hoch'), runter = $('bahn-runter');
  const gasHalter = new Set();
  function gasSetzen(wer, an) {
    const war = gasHalter.size > 0;
    if (an) { if ((phase !== 'lauf' && phase !== 'zaehlen') || hochkant || angehalten) return; gasHalter.add(wer); } else gasHalter.delete(wer);
    const gibt = gasHalter.size > 0;
    gasKnopf.classList.toggle('gedrueckt', gibt);
    if (st && phase === 'lauf' && gibt !== war) gasGeben(gibt);
  }
  function bahn(richtung) {
    if (phase !== 'lauf' || hochkant || angehalten) return;
    if (duell) { duell.eingabe(richtung < 0 ? Duell.HOCH : Duell.RUNTER); duo.schicken(true); return; }
    R.bahnwechsel(st, richtung); ereignisse();
  }
  function allesLos() {
    Array.from(gasHalter).forEach(function (w) { gasSetzen(w, false); });
    [hoch, runter].forEach(function (k) { k.classList.remove('gedrueckt'); });
  }
  function knoepfeZeigen(an) {
    if (!an) allesLos();
    gasKnopf.hidden = hoch.hidden = runter.hidden = !an;
    if (!an) { $('wind').hidden = true; $('hinweis').hidden = true; gezeigt.wind = false; }
  }
  function knopfAn(knopf, start) {
    knopf.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      Ton.wecken();
      try { knopf.setPointerCapture(e.pointerId); } catch (x) { /* ältere Browser */ }
      knopf.classList.add('gedrueckt');
      start('p' + e.pointerId);
    });
  }
  knopfAn(gasKnopf, function (wer) { gasSetzen(wer, true); });
  knopfAn(hoch, function () { bahn(-1); });
  knopfAn(runter, function () { bahn(1); });
  const zeigerAus = function (e) {
    gasSetzen('p' + e.pointerId, false);
    if (e.target === hoch || e.target === runter) e.target.classList.remove('gedrueckt');
  };
  window.addEventListener('pointerup', zeigerAus, true);
  window.addEventListener('pointercancel', zeigerAus, true);
  const keinFinger = function (e) { if (!e.touches || e.touches.length === 0) allesLos(); };
  document.addEventListener('touchend', keinFinger);
  document.addEventListener('touchcancel', keinFinger);
  canvas.addEventListener('pointerdown', function (e) { e.preventDefault(); Ton.wecken(); });

  window.addEventListener('keydown', function (e) {
    if (!Sport.galopp() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (duo.schirm()) { duo.tasteAn(e); return; }
    const taste = e.code || e.key;
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter'].indexOf(taste) >= 0) {       // im Rennen gehört die Leertaste der Pause
      e.preventDefault();
      if (e.repeat) return;
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      Ton.wecken();
      if (phase === 'ergebnis' || (phase === 'start' && (duo.an() || Sport.seite() === 'haupt'))) { if (taste === 'Enter' || taste === 'Space') los(); }
      else if (taste === (imSattel() ? 'ArrowLeft' : 'ArrowUp')) bahn(-1);
      else if (taste === (imSattel() ? 'ArrowRight' : 'ArrowDown')) bahn(1);
      else if (taste === (imSattel() ? 'ArrowUp' : 'ArrowRight')) gasSetzen('k' + taste, true);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (e.repeat) return;
      if (phase === 'start') vomStart(); else zurueck();
    }
  });
  window.addEventListener('keyup', function (e) {
    const taste = e.code || e.key;
    if (Sport.galopp() && (taste === 'ArrowRight' || taste === 'ArrowUp')) { e.preventDefault(); gasSetzen('k' + taste, false); }
  });
  window.addEventListener('blur', allesLos);
  window.addEventListener('pagehide', allesLos);

  // ---------- Startbild ----------
  function auswahlBauen(feld, liste, art) {
    liste.forEach(function (eintrag) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'kachelwahl ' + art; b.dataset.id = eintrag.id; b.dataset.art = art;
      if (art === 'pferd') b.appendChild(document.createElement('canvas'));
      else if (art === 'trikot') { const i = document.createElement('i'); i.style.background = rgb(eintrag.farbe); b.appendChild(i); }
      else if (art === 'ort') b.style.backgroundImage = 'url(' + B.url(eintrag.bild) + ')';
      const s = document.createElement('span'); s.textContent = eintrag.name; b.appendChild(s);
      b.addEventListener('click', function () {
        Ton.wecken();
        if (art === 'stufe') { wahl.duoStufe = eintrag.id; merken('zuzweit.stufe', eintrag.id); }
        else { wahl[art] = eintrag; merken(art, eintrag.id); }
        if (duo.an() && art !== 'ort') duo.wahlSenden();       // den Ort wählt jedes Gerät für sich
        startZeigen();
      });
      feld.appendChild(b);
    });
  }
  let duoText = '';
  function startZeigen() {
    const eigen = rekord(wahl.stufe);
    $('galopp-rekord').textContent = eigen ? 'Rekord: Platz ' + eigen.platz + ' in ' + zeitText(eigen.zeit) : 'noch kein Rekord';
    Array.prototype.forEach.call($('galopp-stufen').children, function (b) {
      const gew = b.dataset.id === wahl.stufe;
      b.classList.toggle('gewaehlt', gew);
      b.setAttribute('aria-pressed', gew ? 'true' : 'false');
    });
    if (!Sport.galopp()) return;
    if (duo.an()) Sport.zeigen('wahl');              // zu zweit gibt es nur die gemeinsame Wahl
    Array.prototype.forEach.call(document.querySelectorAll('.kachelwahl'), function (b) {
      const art = b.dataset.art;
      const gew = (art === 'stufe' ? wahl.duoStufe : wahl[art].id) === b.dataset.id;
      b.classList.toggle('gewaehlt', gew);
      b.setAttribute('aria-pressed', gew ? 'true' : 'false');
      const nr = art === 'pferd' ? D.PFERDE.indexOf(finde(D.PFERDE, b.dataset.id)) : art === 'trikot' ? D.TRIKOTS.indexOf(finde(D.TRIKOTS, b.dataset.id)) : -1;
      b.disabled = !gew && duo.belegt(art, nr);                      // hat schon das andere Gerät
      if (art === 'pferd') B.vorschau(b.querySelector('canvas'), b.dataset.id, wahl.trikot).catch(function () {});
    });
    ['renn-vorschau', 'haupt-galopp'].forEach(function (id) { B.vorschau($(id), wahl.pferd.id, wahl.trikot).catch(function () {}); });
    const an = duo.an(), wartet = an && !duo.erster();
    document.querySelector('#renn-kasten .sportwahl').hidden = an;
    $('renn-stufen').hidden = $('renn-start-knopf').hidden = !an || wartet;
    $('renn-start-knopf').disabled = an && (duo.reitetNoch() || duo.fehlt());
    $('renn-duo-stufe').textContent = wartet && R.STUFEN[duo.stufe()] ? 'Stufe: ' + R.STUFEN[duo.stufe()].name : '';
    $('renn-rekord').textContent = an ? duoText : '';
  }

  // Sportart wählen: nur deren Bilder bleiben geladen.
  function sportZeigen() {
    const galopp = Sport.galopp();
    Array.prototype.forEach.call(document.querySelectorAll('.sportwahl button'), function (b) {
      const gew = b.dataset.sport === Sport.art();
      b.classList.toggle('gewaehlt', gew);
      b.setAttribute('aria-pressed', gew ? 'true' : 'false');
    });
    startZeigen();
    if (!galopp) { B.freigeben(); Sattel.freigeben(); }
  }
  Array.prototype.forEach.call(document.querySelectorAll('.sportwahl button'), function (b) {
    b.addEventListener('click', function () { Ton.wecken(); Sport.waehlen(b.dataset.sport); });
  });
  Sport.beiWechsel(sportZeigen);

  $('start-galopp').addEventListener('click', function () { if (window.PferdTest.phase() === 'laden') return; Sport.waehlen('galopp'); los(); });
  $('renn-start-knopf').addEventListener('click', los);
  $('renn-nochmal').addEventListener('click', los);
  $('renn-ende').addEventListener('click', zurueck);
  $('renn-zurueck').addEventListener('click', zurueck);
  $('renn-lade-zurueck').addEventListener('click', zurueck);
  $('renn-menue').addEventListener('click', vomStart);

  // Anhalten, allein oder zu zweit. Zu zweit bestimmt duo, wann beide Geräte stehen und weiterlaufen.
  function anhalten(an) {
    if (an && phase !== 'zaehlen' && phase !== 'lauf' && phase !== 'ziel') return;
    if (an) { allesLos(); Ton.jubelAus(); vorlauf = 0; }
    angehalten = an;
    if (an) Sport.pause.anhalten(); else Sport.pause.weiter();        // Pausenbild, auch wenn das andere Gerät angehalten hat
  }
  Sport.pauseFuer('galopp', {
    anhalten: function () { if (duell) duo.anhalten(); else anhalten(true); },
    weiter: function () { angehalten = false; },
    zurueck: zurueck,
    // Zu zweit geht es erst weiter, wenn beide Geräte sich einig sind; dann ruft duo hier noch einmal "weiter".
    darfWeiter: function () {
      if (duell && duo.pausiert()) { if (!hochkant) duo.weitermachen(); return false; }
      return !!duell || !hochkant;
    }
  });

  duo = window.RennZuZweit.neu({
    wahl: function () { return { p: D.PFERDE.indexOf(wahl.pferd), t: D.TRIKOTS.indexOf(wahl.trikot), s: wahl.duoStufe }; },
    setzen: function (p, t) { wahl.pferd = D.PFERDE[p]; wahl.trikot = D.TRIKOTS[t]; startZeigen(); },
    startbild: function (text) { duoText = text; if (phase === 'start') startZeigen(); else zumStart(); },
    einzeln: function () { if (phase === 'start') startZeigen(); else zumStart(); },
    laden: laden, losreiten: starten, hinweis: hinweis, ergebnis: duoErgebnis, anhalten: anhalten, pauseText: Sport.pauseText,
    ladeText: function (t) { $('renn-lade-text').textContent = t; }
  });

  function formPruefen() {
    hochkant = window.innerHeight > window.innerWidth && window.innerWidth < 600;
    allesLos();
    if (!canvas.hidden) { groesse(); zeichnen(); }
  }
  window.addEventListener('resize', formPruefen);
  document.addEventListener('visibilitychange', function () { allesLos(); letzte = 0; if (document.hidden) Sport.pause.anhalten(); });

  auswahlBauen($('renn-pferde'), D.PFERDE, 'pferd');
  auswahlBauen($('renn-trikots'), D.TRIKOTS, 'trikot');
  auswahlBauen($('renn-orte'), D.ORTE, 'ort');
  auswahlBauen($('renn-stufen'), R.ZU_ZWEIT.map(function (s) { return { id: s[0], name: s[1] }; }), 'stufe');
  R.ALLEIN.forEach(function (s) {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.id = s[0]; b.textContent = s[1];
    b.addEventListener('click', function () { Ton.wecken(); wahl.stufe = s[0]; merken('stufe', s[0]); startZeigen(); });
    $('galopp-stufen').appendChild(b);
  });
  Sport.zeigen('haupt');
  sportZeigen();
  formPruefen();
  if (duo.vonAuswahl) duo.oeffnen();
  // Nur für das Prüfwerkzeug: Zustand ansehen.
  window.RennTest = { duo: duo, sattel: imSattel, duell: function () { return duell; }, zustand: function () { return st; }, phase: function () { return phase; }, paare: function () { return paare; },
    masse: function () { return M; }, landschaft: function () { return L; }, lage: function () { return lageInfo; } };
})();
