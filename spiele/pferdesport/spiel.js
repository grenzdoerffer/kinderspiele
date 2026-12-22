// Oberfläche vom Pferdesport: Startbild mit Auswahl, Sprungknopf, Bildschleife, Ergebnis.
(function () {
  'use strict';
  const R = window.Regeln, D = window.Daten, Bild = window.Bild, Ton = window.Ton;
  const $ = function (id) { return document.getElementById(id); };
  const MENUE = '../../index.html?v=1.0';
  const VOR = 'kinderspiele.pferdesport.';
  const DISZIPLIN = 'springen', STUFE = 'leicht';
  const REKORD_KEY = VOR + 'rekord.' + DISZIPLIN + '.' + STUFE;

  function lesen(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function merken(k, w) { try { localStorage.setItem(k, w); } catch (e) { /* ignorieren */ } }
  function rekord() {
    try { const r = JSON.parse(lesen(REKORD_KEY)); return r && typeof r.fehler === 'number' && typeof r.zeit === 'number' ? r : null; } catch (e) { return null; }
  }
  const finde = function (liste, id) { return liste.filter(function (e) { return e.id === id; })[0] || liste[0]; };
  const paar = { pferd: finde(D.PFERDE, lesen(VOR + 'pferd')), reiterin: finde(D.REITERINNEN, lesen(VOR + 'reiterin')) };

  const canvas = $('buehne'), c = canvas.getContext('2d'), vs = $('vorschau'), vc = vs.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  let st = null, bild = null, phase = 'start';     // start | spiel | aus | ende
  let restZeit = 0, letzte = 0, bildUhr = 0, endeIn = 0, hochkant = false, hufPhase = 0, schau = 0;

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

  function los() {
    Ton.wecken();
    st = R.neu(STUFE); bild = Bild.neu();
    restZeit = 0; endeIn = 0; hufPhase = 0;
    bildUhr = performance.now();
    phase = 'spiel';
    $('start-schirm').hidden = true; $('ergebnis-schirm').hidden = true;
    $('leiste').hidden = false; $('sprung-knopf').hidden = false;
    $('meldung').className = ''; $('meldung').textContent = '';
    groesse(); anzeigen();
  }

  function zumStart() {
    st = null; phase = 'start';
    $('ergebnis-schirm').hidden = true; $('leiste').hidden = true; $('sprung-knopf').hidden = true;
    $('meldung').className = ''; $('meldung').textContent = '';
    $('start-schirm').hidden = false;
    rekordZeigen(); auswahlZeichnen();
  }

  function fertig() {
    phase = 'ende';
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
    $('leiste').hidden = true; $('sprung-knopf').hidden = true;
    $('meldung').className = ''; $('meldung').textContent = '';
    $('ergebnis-schirm').hidden = false;
  }

  function ereignisse() {
    while (st.ereignisse.length) {
      const e = st.ereignisse.shift();
      if (e.art === 'absprung') {
        Ton.absprung();
        if (e.note === 'perfekt') { Ton.perfekt(); meldung('Perfekt!', 'perfekt'); } else if (e.note === 'gut') meldung('Gut!');
      } else if (e.art === 'stange') { Ton.stange(); meldung('Stange! +4', 'schlecht'); }
      else if (e.art === 'verweigert') { Ton.verweigert(); meldung(e.male < R.WERTE.maxVerweigern ? 'Verweigert! +4' : 'Weiter geht’s! +4', 'schlecht'); }
      else if (e.art === 'landung') Ton.landung();
      else if (e.art === 'ziel') { Ton.ziel(); meldung('Ziel!'); }
    }
  }

  // Hufschläge passend zu den Beinen: ein Schlag, sobald ein Huf im Bild aufsetzt.
  function hufschlaege(P) {
    if (st.modus === 'sprung' || st.modus === 'stopp') { hufPhase = P.phase; return; }
    const weg = st.modus === 'zurueck' ? (hufPhase - P.phase + 1) % 1 : (P.phase - hufPhase + 1) % 1;
    if (weg > 0 && weg < 0.5) window.Pferd.AUFSETZEN.forEach(function (a, i) {
      const bis = st.modus === 'zurueck' ? (hufPhase - a + 1) % 1 : (a - hufPhase + 1) % 1;
      if (bis > 0 && bis <= weg) Ton.huf(i, st.modus === 'zurueck');
    });
    hufPhase = P.phase;
  }

  function takt(jetzt) {
    const dt = Math.min(0.1, Math.max(0, (jetzt - letzte) / 1000 || 0));
    letzte = jetzt;
    if (!hochkant && !document.hidden) {
      if (st) {
        bildUhr = jetzt;
        if (phase !== 'ende') restZeit = R.weiter(st, restZeit, dt);
        ereignisse();
        if (st.ende && phase === 'spiel') { phase = 'aus'; endeIn = 1.2; $('sprung-knopf').hidden = true; }
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        const P = Bild.zeichnen(c, W, H, st, bild, paar, R, dt, st.ende ? 0 : restZeit);
        if (phase === 'spiel') { hufschlaege(P); anzeigen(); }
        if (phase === 'aus') { endeIn -= dt; anzeigen(); if (endeIn <= 0) fertig(); }
      } else {
        schau += dt;
        const k = passen(vs);
        Bild.vorschau(vc, k.width, k.height, paar, schau, false);
      }
    }
    requestAnimationFrame(takt);
  }

  // Der Sprung zählt ab der Berührung. Die Zeit seit dem letzten Bild wird mitgerechnet.
  function springen() {
    if (phase !== 'spiel' || hochkant) return;
    const seit = Math.min(0.1, Math.max(0, (performance.now() - bildUhr) / 1000));
    R.tippen(st, restZeit + seit - (document.body.classList.contains('touch') ? R.WERTE.touchKorrektur : 0));
    ereignisse();
  }

  // ---------- Startbild ----------
  function auswahlBauen(feld, liste, art) {
    liste.forEach(function (eintrag) {
      const b = document.createElement('button');
      b.className = 'figur'; b.dataset.id = eintrag.id; b.dataset.art = art;
      b.appendChild(document.createElement('canvas'));
      const s = document.createElement('span'); s.textContent = eintrag.name; b.appendChild(s);
      b.addEventListener('click', function () { Ton.wecken(); paar[art] = eintrag; merken(VOR + art, eintrag.id); auswahlZeichnen(); });
      feld.appendChild(b);
    });
  }
  // Kleine Bilder: jedes Pferd mit der gewählten Reiterin, jede Reiterin als Brustbild.
  function auswahlZeichnen() {
    Array.prototype.forEach.call(document.querySelectorAll('.figur'), function (b) {
      const art = b.dataset.art, gew = paar[art].id === b.dataset.id;
      b.classList.toggle('gewaehlt', gew);
      b.setAttribute('aria-pressed', gew ? 'true' : 'false');
      const cv = b.querySelector('canvas'), k = passen(cv), g = cv.getContext('2d');
      if (k.width < 2) return;
      if (art === 'pferd') Bild.vorschau(g, k.width, k.height, { pferd: finde(D.PFERDE, b.dataset.id), reiterin: paar.reiterin }, 0, true);
      else {
        const s = Math.min(k.width / 1.5, k.height / 1.35);
        g.clearRect(0, 0, k.width, k.height);
        g.save(); g.beginPath(); g.rect(0, 0, k.width, k.height); g.clip();
        g.translate(k.width / 2, k.height / 2); g.scale(s, s); g.translate(-0.02, 2.03);
        window.Pferd.zeichnen(g, paar.pferd, finde(D.REITERINNEN, b.dataset.id), { art: 'steht', phase: 0, t: 0 });
        g.restore();
      }
    });
  }
  function rekordZeigen() {
    const r = rekord();
    $('rekord').textContent = r ? 'Rekord: ' + r.fehler + ' Fehler in ' + zeitText(r.zeit) : '';
  }

  // ---------- Bedienung ----------
  const knopf = $('sprung-knopf');
  function touchZeigen() { document.body.classList.add('touch'); }
  if ((window.matchMedia && window.matchMedia('(any-pointer: coarse)').matches) || navigator.maxTouchPoints > 0) touchZeigen();
  knopf.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.pointerType !== 'mouse') touchZeigen();
    Ton.wecken();
    knopf.classList.add('gedrueckt');
    springen();
  });
  const los_lassen = function () { knopf.classList.remove('gedrueckt'); };
  window.addEventListener('pointerup', los_lassen, true);
  window.addEventListener('pointercancel', los_lassen, true);
  canvas.addEventListener('pointerdown', function (e) { e.preventDefault(); Ton.wecken(); });

  window.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const sprung = e.code === 'Space' || e.key === ' ' || e.code === 'ArrowUp' || e.key === 'ArrowUp';
    if (sprung || e.key === 'Enter') {
      e.preventDefault();
      if (e.repeat) return;
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      Ton.wecken();
      if (phase === 'spiel') { if (sprung) springen(); } else if (phase === 'start' || phase === 'ende') los();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (e.repeat) return;
      if (phase === 'start') window.location.href = MENUE; else zumStart();
    }
  });
  window.addEventListener('keyup', function (e) { if (e.code === 'Space' || e.key === ' ') e.preventDefault(); });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });
  document.addEventListener('dblclick', function (e) { e.preventDefault(); });

  $('start-knopf').addEventListener('click', los);
  $('nochmal-knopf').addEventListener('click', los);
  $('ende-knopf').addEventListener('click', zumStart);
  $('zurueck-knopf').addEventListener('click', zumStart);
  $('menue-knopf').addEventListener('click', function () { window.location.href = MENUE; });

  function formPruefen() {
    hochkant = window.innerHeight > window.innerWidth && window.innerWidth < 600;
    $('quer-hinweis').hidden = !hochkant;
    groesse();
    if (phase === 'start') auswahlZeichnen();
    else if (st && hochkant === false) { c.setTransform(dpr, 0, 0, dpr, 0, 0); Bild.zeichnen(c, W, H, st, bild, paar, R, 0, 0); }
  }
  window.addEventListener('resize', formPruefen);
  document.addEventListener('visibilitychange', function () { letzte = 0; });

  auswahlBauen($('wahl-pferd'), D.PFERDE, 'pferd');
  auswahlBauen($('wahl-reiterin'), D.REITERINNEN, 'reiterin');
  rekordZeigen();
  formPruefen();
  requestAnimationFrame(takt);
  // Nur für das Prüfwerkzeug: Zustand ansehen.
  window.PferdTest = { zustand: function () { return st; }, phase: function () { return phase; }, paar: function () { return { pferd: paar.pferd.id, reiterin: paar.reiterin.id }; } };
})();
