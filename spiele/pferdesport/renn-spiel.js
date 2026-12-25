// Oberfläche vom Galopprennen: Startbild, Zählen, Rennen mit drei Knöpfen, Anzeige, Ergebnis.
(function () {
  'use strict';
  const R = window.Renn, D = window.RennDaten, Bild = window.RennBild, B = window.RennBilder, Ton = window.Ton, Sport = window.Sport;
  const $ = function (id) { return document.getElementById(id); };
  const MENUE = '../../index.html?v=5.0';
  const VOR = 'kinderspiele.pferdesport.galopp.';

  function lesen(k) { try { return localStorage.getItem(VOR + k); } catch (e) { return null; } }
  function merken(k, w) { try { localStorage.setItem(VOR + k, w); } catch (e) { /* ignorieren */ } }
  const finde = function (liste, id) { return liste.filter(function (e) { return e.id === id; })[0] || liste[0]; };
  const wahl = { pferd: finde(D.PFERDE, lesen('pferd')), trikot: finde(D.TRIKOTS, lesen('trikot')), stufe: R.STUFEN[lesen('stufe')] ? lesen('stufe') : 'leicht' };
  function rekord(stufe) {
    try { const r = JSON.parse(lesen('rekord.' + stufe)); return r && typeof r.platz === 'number' && typeof r.zeit === 'number' ? r : null; } catch (e) { return null; }
  }
  function zeitText(s) {
    const z = Math.round(s * 100);
    return Math.floor(z / 6000) + ':' + String(Math.floor(z / 100) % 60).padStart(2, '0') + ',' + String(z % 100).padStart(2, '0');
  }
  const rgb = function (f) { return 'rgb(' + f.join(',') + ')'; };

  const canvas = $('rennbahn'), c = canvas.getContext('2d', { alpha: false });
  let M = null, L = null, dpr = 1, hochkant = false;
  let st = null, paare = null, phase = 'start';   // start | laden | zaehlen | lauf | ziel | ergebnis
  let rest = 0, letzte = 0, uhr = 0, zaehler = 0, zielIn = 0, ladeNr = 0;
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
    lageInfo = Bild.zeichnen(c, M, L, st, phase === 'zaehlen' || st.ende ? 0 : rest, uhr);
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
    const ich = st.pferde[0];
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
    Ton.wecken(); Ton.jubelAus(); allesLos();
    phase = 'laden'; st = null;
    const nr = ++ladeNr;
    paare = aussehen();
    $('renn-lade-text').textContent = 'Lädt ...';
    $('renn-start').hidden = true; $('renn-ergebnis').hidden = true; $('renn-leiste').hidden = true;
    $('renn-lade').hidden = false; canvas.hidden = false;
    groesse();
    B.bereit(paare, M.s * dpr * 1.08 / D.pixelJeMeter).then(function () {
      if (nr !== ladeNr) return;
      $('renn-lade').hidden = true;
      starten();
    }, function () {
      if (nr !== ladeNr) return;
      $('renn-lade-text').textContent = 'Die Bilder konnten nicht geladen werden. Tippe auf „Zurück“.';
    });
  }

  function starten() {
    st = R.neu(wahl.stufe, Math.floor(Math.random() * 1e9));
    phase = 'zaehlen'; rest = 0; zaehler = 0; zielIn = 0; hufStelle = 0; feldUhr = 0; gezeigt = {};
    const leiste = $('strecke');
    leiste.textContent = '';
    punkte = paare.map(function (p, i) {
      const s = document.createElement('i');
      s.style.background = rgb(p.trikot.farbe);
      if (!i) s.className = 'ich';
      leiste.appendChild(s);
      return s;
    });
    $('renn-leiste').hidden = false; knoepfeZeigen(true);
    $('meldung').className = ''; $('meldung').textContent = '';
    groesse(); anzeigen(); zeichnen(); schleife();
  }

  function zumStart() {
    st = null; phase = 'start'; ladeNr++;
    Ton.jubelAus(); knoepfeZeigen(false);
    canvas.hidden = true;
    $('renn-lade').hidden = true; $('renn-ergebnis').hidden = true; $('renn-leiste').hidden = true;
    $('meldung').className = ''; $('meldung').textContent = '';
    $('renn-start').hidden = !Sport.galopp();
    startZeigen();
  }

  function fertig() {
    while (!st.ende) R.schritt(st);                // die Nachzügler zu Ende rechnen
    st.ereignisse.length = 0;
    phase = 'ergebnis'; knoepfeZeigen(false);
    const ich = st.pferde[0], platz = R.platz(st), sterne = R.sterne(platz), krone = R.krone(st);
    const erg = { platz: platz, zeit: ich.zeit }, alt = rekord(st.stufe), neuer = R.besser(erg, alt);
    if (neuer) merken('rekord.' + st.stufe, JSON.stringify(erg));
    $('re-sterne').innerHTML = [0, 1, 2].map(function (i) { return i < sterne ? '<span>★</span>' : '<span class="leer">★</span>'; }).join('');
    $('re-sterne').setAttribute('aria-label', sterne + ' von 3 Sternen');
    $('re-krone').hidden = !krone;
    $('re-titel').textContent = platz === 1 ? 'Gewonnen!' : platz <= 3 ? 'Toll geritten!' : 'Im Ziel!';
    $('re-platz').textContent = 'Platz ' + platz + ' von 6';
    $('re-zeit').textContent = zeitText(ich.zeit);
    $('re-rekord').textContent = neuer ? 'Neuer Rekord!' : 'Rekord: Platz ' + alt.platz + ' in ' + zeitText(alt.zeit);
    const liste = $('re-liste');
    liste.textContent = '';
    R.rangliste(st).forEach(function (p, i) {
      const li = document.createElement('li'), farbe = document.createElement('i'), name = document.createElement('span'), zeit = document.createElement('b'), nr = document.createElement('em');
      nr.textContent = (i + 1) + '.';
      farbe.style.background = rgb(paare[p.nr].trikot.farbe);
      name.textContent = paare[p.nr].pferd.name + (p.nr ? '' : ' (du)');
      zeit.textContent = p.zeit === null ? '–' : zeitText(p.zeit);
      if (!p.nr) li.className = 'ich';
      li.appendChild(nr); li.appendChild(farbe); li.appendChild(name); li.appendChild(zeit);
      liste.appendChild(li);
    });
    Ton.jubelAus(); Ton.ziel();
    $('renn-leiste').hidden = true;
    $('meldung').className = ''; $('meldung').textContent = '';
    $('renn-ergebnis').hidden = false;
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
    const ich = st.pferde[0];
    const jetzt = ich.x / Bild.SPRUNGWEITE;
    [0.40, 0.52, 0.66].forEach(function (a, i) { if (Math.floor(jetzt - a) > Math.floor(hufStelle - a)) Ton.huf(i); });
    hufStelle = jetzt;
    feldUhr -= dt;
    if (feldUhr <= 0 && ich.x > 1) {
      feldUhr = 0.09 + Math.random() * 0.08;
      const nah = st.pferde.filter(function (p) { return p.nr && Math.abs(p.x - ich.x) < 14; }).length;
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
    if (!hochkant && !document.hidden) {
      uhr += dt;
      if (phase === 'zaehlen') {
        const vorher = Math.floor(zaehler / 0.8 + 1e-6);
        const erstes = zaehler === 0;
        zaehler += dt;
        const nun = Math.floor(zaehler / 0.8 + 1e-6);
        if (erstes || nun !== vorher) {
          if (nun < 3) { meldung(String(3 - nun)); Ton.zaehl(false); }
          else { meldung('Los!', 'perfekt'); Ton.zaehl(true); phase = 'lauf'; R.gas(st, gasHalter.size > 0); }
        }
      } else {
        rest = R.weiter(st, rest, dt);
        ereignisse();
        klang(dt);
        if (phase === 'ziel') { zielIn -= dt; if (zielIn <= 0) fertig(); }
      }
      if (phase !== 'ergebnis') { anzeigen(); zeichnen(); }
    }
    requestAnimationFrame(takt);
  }

  // ---------- Knöpfe im Rennen ----------
  const gasKnopf = $('renn-gas'), hoch = $('bahn-hoch'), runter = $('bahn-runter');
  const gasHalter = new Set();
  function gasSetzen(wer, an) {
    if (an) { if ((phase !== 'lauf' && phase !== 'zaehlen') || hochkant) return; gasHalter.add(wer); } else gasHalter.delete(wer);
    gasKnopf.classList.toggle('gedrueckt', gasHalter.size > 0);
    if (st && phase === 'lauf') R.gas(st, gasHalter.size > 0);
  }
  function bahn(richtung) {
    if (phase !== 'lauf' || hochkant) return;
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
    const taste = e.code || e.key;
    if (['Space', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter'].indexOf(taste) >= 0) {
      e.preventDefault();
      if (e.repeat) return;
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      Ton.wecken();
      if (phase === 'start' || phase === 'ergebnis') { if (taste === 'Enter' || taste === 'Space') los(); }
      else if (taste === 'ArrowUp') bahn(-1);
      else if (taste === 'ArrowDown') bahn(1);
      else if (taste !== 'Enter') gasSetzen('k' + taste, true);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (e.repeat) return;
      if (phase === 'start') window.location.href = MENUE; else zumStart();
    }
  });
  window.addEventListener('keyup', function (e) {
    const taste = e.code || e.key;
    if (Sport.galopp() && (taste === 'Space' || taste === 'ArrowRight')) { e.preventDefault(); gasSetzen('k' + taste, false); }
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
      const s = document.createElement('span'); s.textContent = eintrag.name; b.appendChild(s);
      b.addEventListener('click', function () {
        Ton.wecken();
        wahl[art] = art === 'stufe' ? eintrag.id : eintrag;
        merken(art, eintrag.id);
        startZeigen();
      });
      feld.appendChild(b);
    });
  }
  function startZeigen() {
    if (!Sport.galopp()) return;
    Array.prototype.forEach.call(document.querySelectorAll('.kachelwahl'), function (b) {
      const art = b.dataset.art;
      const gew = (art === 'stufe' ? wahl.stufe : wahl[art].id) === b.dataset.id;
      b.classList.toggle('gewaehlt', gew);
      b.setAttribute('aria-pressed', gew ? 'true' : 'false');
      if (art === 'pferd') B.vorschau(b.querySelector('canvas'), b.dataset.id, wahl.trikot).catch(function () {});
    });
    B.vorschau($('renn-vorschau'), wahl.pferd.id, wahl.trikot).catch(function () {});
    const r = rekord(wahl.stufe);
    $('renn-rekord').textContent = r ? 'Rekord ' + R.STUFEN[wahl.stufe].name + ': Platz ' + r.platz + ' in ' + zeitText(r.zeit) : '';
  }

  // Sportart wählen: nur deren Bilder bleiben geladen.
  function sportZeigen() {
    const galopp = Sport.galopp();
    Array.prototype.forEach.call(document.querySelectorAll('.sportwahl button'), function (b) {
      const gew = b.dataset.sport === Sport.art();
      b.classList.toggle('gewaehlt', gew);
      b.setAttribute('aria-pressed', gew ? 'true' : 'false');
    });
    $('start-schirm').hidden = galopp;
    $('renn-start').hidden = !galopp;
    if (galopp) startZeigen(); else B.freigeben();
  }
  Array.prototype.forEach.call(document.querySelectorAll('.sportwahl button'), function (b) {
    b.addEventListener('click', function () { Ton.wecken(); Sport.waehlen(b.dataset.sport); });
  });
  Sport.beiWechsel(sportZeigen);

  $('renn-start-knopf').addEventListener('click', los);
  $('renn-nochmal').addEventListener('click', los);
  $('renn-ende').addEventListener('click', zumStart);
  $('renn-zurueck').addEventListener('click', zumStart);
  $('renn-lade-zurueck').addEventListener('click', zumStart);
  $('renn-menue').addEventListener('click', function () { window.location.href = MENUE; });

  function formPruefen() {
    hochkant = window.innerHeight > window.innerWidth && window.innerWidth < 600;
    allesLos();
    if (!canvas.hidden) { groesse(); zeichnen(); }
  }
  window.addEventListener('resize', formPruefen);
  document.addEventListener('visibilitychange', function () { allesLos(); letzte = 0; });

  auswahlBauen($('renn-pferde'), D.PFERDE, 'pferd');
  auswahlBauen($('renn-trikots'), D.TRIKOTS, 'trikot');
  auswahlBauen($('renn-stufen'), Object.keys(R.STUFEN).map(function (k) { return { id: k, name: R.STUFEN[k].name }; }), 'stufe');
  sportZeigen();
  formPruefen();
  // Nur für das Prüfwerkzeug: Zustand ansehen.
  window.RennTest = { zustand: function () { return st; }, phase: function () { return phase; }, paare: function () { return paare; },
    masse: function () { return M; }, landschaft: function () { return L; }, lage: function () { return lageInfo; } };
})();
