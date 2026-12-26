// Oberfläche vom Pferdesport: Startbild mit Auswahl, Sprungknopf, Bildschleife, Ergebnis.
(function () {
  'use strict';
  const R = window.Regeln, D = window.Daten, Bild = window.Bild, Ton = window.Ton, Bilder = window.Bilder;
  const $ = function (id) { return document.getElementById(id); };
  const MENUE = '../../index.html?v=6.0';
  const VOR = 'kinderspiele.pferdesport.';
  const DISZIPLIN = 'springen', STUFE = 'leicht';
  const REKORD_KEY = VOR + 'rekord3.' + DISZIPLIN + '.' + STUFE;

  function lesen(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function merken(k, w) { try { localStorage.setItem(k, w); } catch (e) { /* ignorieren */ } }
  function rekord() {
    try { const r = JSON.parse(lesen(REKORD_KEY)); return r && typeof r.fehler === 'number' && typeof r.zeit === 'number' ? r : null; } catch (e) { return null; }
  }
  const finde = function (liste, id) { return liste.filter(function (e) { return e.id === id; })[0] || liste[0]; };
  const paar = { pferd: finde(D.PFERDE, lesen(VOR + 'pferd')), reiterin: finde(D.REITERINNEN, lesen(VOR + 'reiterin')) };

  const canvas = $('buehne'), c = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  let st = null, bild = null, phase = 'start';     // start | laden | spiel | aus | ende
  let angehalten = false, restZeit = 0, letzte = 0, bildUhr = 0, endeIn = 0, hochkant = false, hufPhase = 0, ladeNr = 0;

  function zeitText(s) {
    const z = Math.round(s * 10);
    return Math.floor(z / 600) + ':' + String(Math.floor(z / 10) % 60).padStart(2, '0') + ',' + (z % 10);
  }

  function passen(cv) {                              // Zeichenfläche an die Anzeigegröße anpassen
    const k = cv.getBoundingClientRect();
    const b = Math.max(1, Math.round(k.width * dpr)), h = Math.max(1, Math.round(k.height * dpr));
    if (cv.width !== b || cv.height !== h) { cv.width = b; cv.height = h; }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return k;
  }
  function groesse() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const k = passen(canvas); W = k.width; H = k.height;
  }

  // Platz, den die beiden Knöpfe unten brauchen
  function unten() { const k = $('sprung-knopf').getBoundingClientRect(); return k.height ? H - k.top : 0; }

  function meldung(text, art) {
    const m = $('meldung');
    m.className = ''; m.textContent = text;
    void m.offsetWidth;                              // Animation neu starten
    m.className = 'an ' + (art || '');
  }

  function anzeigen() {
    const n = st.stufe.hindernisse.length;
    $('nr').textContent = Math.min(n, st.nr + 1);
    $('anzahl').textContent = n;
    $('fehler').textContent = st.fehler;
    $('zeit').textContent = zeitText(st.zeit);
  }

  // "Losreiten": erst die Bilder des gewählten Paars laden, dann beginnt der Ritt.
  function los() {
    if (phase === 'laden') return;
    Ton.wecken();
    phase = 'laden'; st = null;
    const nr = ++ladeNr;
    $('lade-schirm').hidden = false; $('lade-text').textContent = 'Lädt ...';
    groesse();
    Bilder.bereit(finde(D.PFERDE, paar.pferd.id).bild, paar.reiterin.bild, Bild.bedarf(W, H, dpr)).then(function () {
      if (nr !== ladeNr) return;
      $('lade-schirm').hidden = true;
      starten();
    }, function () {
      if (nr !== ladeNr) return;
      $('lade-text').textContent = 'Die Bilder konnten nicht geladen werden. Tippe auf „Zurück“.';
    });
  }
  function starten() {
    st = R.neu(STUFE); bild = Bild.neu();
    restZeit = 0; endeIn = 0; hufPhase = 0;
    bildUhr = performance.now();
    allesLos(); platz = 0; angehalten = false;
    phase = 'spiel'; window.Sport.pause.spielt(true);
    window.Sport.zeigen(''); $('ergebnis-schirm').hidden = true;
    $('leiste').hidden = false; knoepfeZeigen(true);
    $('meldung').className = ''; $('meldung').textContent = '';
    groesse(); Bild.aufwaermen(c); anzeigen();
  }

  function zumStart() {
    st = null; phase = 'start'; ladeNr++; angehalten = false; window.Sport.pause.spielt(false);
    $('lade-schirm').hidden = true;
    $('ergebnis-schirm').hidden = true; $('leiste').hidden = true; knoepfeZeigen(false);
    $('meldung').className = ''; $('meldung').textContent = '';
    window.Sport.zeigen('haupt');
    rekordZeigen(); auswahlZeichnen();
  }

  function fertig() {
    phase = 'ende'; window.Sport.pause.spielt(false);
    const erg = { fehler: st.fehler, zeit: st.zeit }, alt = rekord(), neuer = R.besser(erg, alt);
    if (neuer) merken(REKORD_KEY, JSON.stringify(erg));
    const sterne = R.sterne(st.fehler);
    $('e-sterne').innerHTML = [0, 1, 2].map(function (i) { return i < sterne ? '<span>★</span>' : '<span class="leer">★</span>'; }).join('');
    $('e-sterne').setAttribute('aria-label', sterne + ' von 3 Sternen');
    $('e-krone').hidden = !R.krone(st);
    $('e-titel').textContent = R.krone(st) ? 'Traumritt!' : sterne === 3 ? 'Fehlerfrei!' : sterne ? 'Gut geritten!' : 'Im Ziel!';
    $('e-fehler').textContent = st.fehler;
    $('e-zeit').textContent = zeitText(st.zeit);
    $('e-perfekt').textContent = st.perfekt;
    $('e-rekord').textContent = neuer ? 'Neuer Rekord!' : 'Rekord: ' + alt.fehler + ' Fehler in ' + zeitText(alt.zeit);
    $('leiste').hidden = true; knoepfeZeigen(false);
    $('meldung').className = ''; $('meldung').textContent = '';
    $('ergebnis-schirm').hidden = false;
  }

  function ereignisse() {
    while (st.ereignisse.length) {
      const e = st.ereignisse.shift();
      if (e.art === 'absprung') Ton.absprung();
      else if (e.art === 'drueber') { if (e.perfekt) { Ton.perfekt(); meldung('Perfekt!', 'perfekt'); } else meldung('Gut!'); }
      else if (e.art === 'stange') { Ton.stange(); meldung(e.grund + '! +4', 'schlecht'); }
      else if (e.art === 'verweigert') { Ton.verweigert(); meldung(e.male < R.WERTE.maxVerweigern ? 'Verweigert! +4' : 'Weiter geht’s! +4', 'schlecht'); }
      else if (e.art === 'landung') Ton.landung();
      else if (e.art === 'ziel') { Ton.ziel(); meldung('Ziel!'); }
    }
  }

  // Hufschläge passend zu den Beinen: ein Schlag, sobald ein Huf im Bild aufsetzt.
  function hufschlaege(P) {
    if (st.modus === 'sprung' || st.modus === 'stopp' || st.modus === 'zurueck' || P.landung || P.landete) { hufPhase = P.phase; return; }
    const weg = (P.phase - hufPhase + 1) % 1;
    if (weg > 0 && weg < 0.5) window.Masse.aufsetzen.forEach(function (a, i) {
      const bis = (a - hufPhase + 1) % 1;
      if (bis > 0 && bis <= weg) Ton.huf(i);
    });
    hufPhase = P.phase;
  }

  let platz = 0;
  function takt(jetzt) {
    const dt = Math.min(0.1, Math.max(0, (jetzt - letzte) / 1000 || 0));
    letzte = jetzt;
    if (!hochkant && !document.hidden && !angehalten) {
      if (st) {
        bildUhr = jetzt;
        if (phase !== 'ende') restZeit = R.weiter(st, restZeit, dt);
        ereignisse();
        if (st.ende && phase === 'spiel') { phase = 'aus'; endeIn = 1.2; knoepfeZeigen(false); }
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (!platz) platz = unten();
        const P = Bild.zeichnen(c, W, H, st, bild, R, dt, st.ende ? 0 : restZeit, platz);
        if (phase === 'spiel') { hufschlaege(P); anzeigen(); }
        if (phase === 'aus') { endeIn -= dt; anzeigen(); if (endeIn <= 0) fertig(); }
      }
    }
    requestAnimationFrame(takt);
  }

  // ---------- Sprung und "Schneller" ----------
  // Zeit seit dem gerechneten Stand, damit die Eingabe ab dem Augenblick der Berührung zählt.
  function versatz() {
    const seit = Math.min(0.1, Math.max(0, (performance.now() - bildUhr) / 1000));
    return restZeit + seit - (document.body.classList.contains('touch') ? R.WERTE.touchKorrektur : 0);
  }
  const sprungKnopf = $('sprung-knopf'), gasKnopf = $('gas-knopf');
  let sprung = null;                       // { wer, seit }: womit und seit wann gesprungen wird
  const gasHalter = new Set();             // alles, was gerade "Schneller" hält

  function sprungAn(wer) {
    if (phase !== 'spiel' || hochkant || angehalten || sprung) return;
    sprungKnopf.classList.add('gedrueckt');
    sprung = { wer: wer, seit: performance.now() };
    R.springen(st, versatz());
    ereignisse();
  }
  function sprungAus(wer) {
    if (!sprung || sprung.wer !== wer) return;
    if (st) R.loslassen(st, (performance.now() - sprung.seit) / 1000);
    sprung = null; sprungKnopf.classList.remove('gedrueckt');
  }
  function gasSetzen(wer, an) {
    const vorher = gasHalter.size > 0;
    if (an) { if (phase !== 'spiel' || hochkant || angehalten) return; gasHalter.add(wer); } else gasHalter.delete(wer);
    const jetzt = gasHalter.size > 0;
    gasKnopf.classList.toggle('gedrueckt', jetzt);
    if (st && jetzt !== vorher) R.gas(st, jetzt, versatz());
  }
  function allesLos() {
    if (sprung) sprungAus(sprung.wer);
    Array.from(gasHalter).forEach(function (w) { gasSetzen(w, false); });
  }
  function knoepfeZeigen(an) {
    if (!an) allesLos();
    sprungKnopf.hidden = !an; gasKnopf.hidden = !an;
  }

  // ---------- Startbild ----------
  const vorschauUrl = function (pferd, reiterin) { return Bilder.url('vorschau-' + pferd.bild + '-' + reiterin.bild); };
  function auswahlBauen(feld, liste, art) {
    liste.forEach(function (eintrag) {
      const b = document.createElement('button');
      b.className = 'figur ' + art; b.dataset.id = eintrag.id; b.dataset.art = art;
      const r = document.createElement('div'); r.className = 'rahmen';
      const bild = document.createElement('img'); bild.alt = ''; bild.draggable = false;
      r.appendChild(bild); b.appendChild(r);
      const s = document.createElement('span'); s.textContent = eintrag.name; b.appendChild(s);
      b.addEventListener('click', function () { Ton.wecken(); paar[art] = eintrag; merken(VOR + art, eintrag.id); auswahlZeichnen(); });
      feld.appendChild(b);
    });
  }
  function setzen(bild, url) { if (bild.getAttribute('src') !== url) bild.setAttribute('src', url); }
  // Jedes Pferd mit der gewählten Reiterin, jede Reiterin als Brustbild auf dem gewählten Pferd.
  function auswahlZeichnen() {
    if (window.Sport.galopp()) return;               // nur die Bilder der gewählten Sportart laden
    Array.prototype.forEach.call(document.querySelectorAll('.figur'), function (b) {
      const art = b.dataset.art, gew = paar[art].id === b.dataset.id;
      b.classList.toggle('gewaehlt', gew);
      b.setAttribute('aria-pressed', gew ? 'true' : 'false');
      setzen(b.querySelector('img'), art === 'pferd' ? vorschauUrl(finde(D.PFERDE, b.dataset.id), paar.reiterin) : vorschauUrl(paar.pferd, finde(D.REITERINNEN, b.dataset.id)));
    });
    setzen($('vorschau'), vorschauUrl(paar.pferd, paar.reiterin));
    setzen($('haupt-springen'), vorschauUrl(paar.pferd, paar.reiterin));
  }
  function rekordZeigen() {
    const r = rekord();
    $('rekord').textContent = r ? 'Rekord: ' + r.fehler + ' Fehler in ' + zeitText(r.zeit) : 'noch kein Rekord';
    $('tipp').hidden = !!r;                          // die Erklärung steht nur bis zum ersten beendeten Ritt da
  }

  // ---------- Bedienung ----------
  function touchZeigen() { document.body.classList.add('touch'); }
  if ((window.matchMedia && window.matchMedia('(any-pointer: coarse)').matches) || navigator.maxTouchPoints > 0) touchZeigen();
  function knopfAn(knopf, start) {
    knopf.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (e.pointerType !== 'mouse') touchZeigen();
      Ton.wecken();
      try { knopf.setPointerCapture(e.pointerId); } catch (x) { /* ältere Browser */ }
      start('p' + e.pointerId);
    });
  }
  knopfAn(sprungKnopf, sprungAn);
  knopfAn(gasKnopf, function (wer) { gasSetzen(wer, true); });
  const zeigerAus = function (e) { sprungAus('p' + e.pointerId); gasSetzen('p' + e.pointerId, false); };
  window.addEventListener('pointerup', zeigerAus, true);
  window.addEventListener('pointercancel', zeigerAus, true);
  // Sicherheitsnetz: liegt kein Finger mehr auf dem Glas, ist nichts gedrückt.
  function keinFinger(e) { if (!e.touches || e.touches.length === 0) allesLos(); }
  document.addEventListener('touchend', keinFinger);
  document.addEventListener('touchcancel', keinFinger);
  canvas.addEventListener('pointerdown', function (e) { e.preventDefault(); Ton.wecken(); });

  window.addEventListener('keydown', function (e) {
    if (window.Sport.galopp() || e.ctrlKey || e.metaKey || e.altKey) return;
    const taste = e.code || e.key;
    if (['Space', 'ArrowUp', 'ArrowRight', 'Enter'].indexOf(taste) >= 0) {        // im Ritt gehört die Leertaste der Pause
      e.preventDefault();
      if (e.repeat) return;
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      Ton.wecken();
      if (phase === 'spiel') { if (taste === 'ArrowUp') sprungAn('k' + taste); else if (taste === 'ArrowRight') gasSetzen('k', true); }
      else if ((phase === 'ende' || (phase === 'start' && window.Sport.seite() === 'haupt')) && taste !== 'ArrowRight') los();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (e.repeat) return;
      if (phase !== 'start') zumStart(); else if (window.Sport.seite() === 'wahl') window.Sport.zeigen('haupt'); else window.location.href = MENUE;
    }
  });
  window.addEventListener('keyup', function (e) {
    const taste = e.code || e.key;
    if (taste === 'Space' || taste === 'ArrowUp') { e.preventDefault(); sprungAus('k' + taste); }
    else if (taste === 'ArrowRight') { e.preventDefault(); gasSetzen('k', false); }
  });
  window.Sport.pauseFuer('springen', {
    anhalten: function () { allesLos(); angehalten = true; },
    weiter: function () { angehalten = false; letzte = bildUhr = performance.now(); },
    zurueck: zumStart,
    darfWeiter: function () { return !hochkant; }
  });
  window.addEventListener('blur', allesLos);
  window.addEventListener('pagehide', allesLos);
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  // Wischen nur in einem Menü, das nicht ganz auf den Bildschirm passt; im Ritt bleibt die Seite fest.
  function wischbar(el) {
    for (; el && el.nodeType === 1; el = el.parentNode) {
      if (el.classList.contains('schirm')) return el.scrollHeight > el.clientHeight + 1;
    }
    return false;
  }
  document.addEventListener('touchmove', function (e) { if (e.touches.length > 1 || !wischbar(e.target)) e.preventDefault(); }, { passive: false });
  document.addEventListener('dblclick', function (e) { e.preventDefault(); });

  $('start-springen').addEventListener('click', function () { if (phase === 'laden') return; window.Sport.waehlen('springen'); los(); });
  $('aussehen-knopf').addEventListener('click', function () { Ton.wecken(); window.Sport.zeigen('wahl'); });
  $('wahl-zurueck').addEventListener('click', function () { window.Sport.zeigen('haupt'); });
  $('nochmal-knopf').addEventListener('click', los);
  $('ende-knopf').addEventListener('click', zumStart);
  $('zurueck-knopf').addEventListener('click', zumStart);
  $('lade-knopf').addEventListener('click', zumStart);
  $('menue-knopf').addEventListener('click', function () { window.location.href = MENUE; });

  function formPruefen() {
    hochkant = window.innerHeight > window.innerWidth && window.innerWidth < 600;
    allesLos(); platz = 0;
    $('quer-hinweis').hidden = !hochkant;
    groesse();
    if (phase === 'start') auswahlZeichnen();
    else if (st && hochkant === false) { c.setTransform(dpr, 0, 0, dpr, 0, 0); platz = unten(); Bild.zeichnen(c, W, H, st, bild, R, 0, 0, platz); }
  }
  window.addEventListener('resize', formPruefen);
  document.addEventListener('visibilitychange', function () { allesLos(); letzte = 0; if (document.hidden) window.Sport.pause.anhalten(); });

  window.Sport.beiWechsel(function (art) { if (art === 'springen') { rekordZeigen(); auswahlZeichnen(); } else Bilder.freigeben(); });
  auswahlBauen($('wahl-pferd'), D.PFERDE, 'pferd');
  auswahlBauen($('wahl-reiterin'), D.REITERINNEN, 'reiterin');
  rekordZeigen();
  formPruefen();
  requestAnimationFrame(takt);
  // Nur für das Prüfwerkzeug: Zustand ansehen.
  window.PferdTest = { drin: function () { return bild && bild.drin; }, sicht: function () { return bild && bild.sicht; }, pferd: function () { return bild && bild.pferd; }, zustand: function () { return st; }, phase: function () { return phase; }, paar: function () { return { pferd: paar.pferd.id, reiterin: paar.reiterin.id }; } };
})();
