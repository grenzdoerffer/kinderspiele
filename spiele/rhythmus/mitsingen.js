// Mitsing-Ansicht: zeigt nur den Liedtext, läuft über die Geräteuhr mit dem Spiel mit.
// Gibt nie Ton aus und startet kein Audio (diese Datei nutzt keine Audio-Funktionen).
(function () {
  'use strict';
  const MENUE = 'index.html?v=6.2';
  const LIED_KEY = 'kinderspiele.rhythmus.mitsingen.lied';
  const STROPHEN_KEY = 'kinderspiele.rhythmus.mitsingen.strophen';
  const VERSATZ_KEY = 'kinderspiele.rhythmus.mitsingen.versatz';   // in Zehntelsekunden, + = Text früher

  const $ = function (id) { return document.getElementById(id); };
  const LIEDER_MIT_TEXT = LIEDER.filter(function (l) { return l.text && l.text.length; });

  let lied = LIEDER_MIT_TEXT[0];
  let strophen = 1;
  let versatz = 0;
  let phase = 'start';        // 'start' | 'warte' | 'lauf'
  let startMs = 0;            // gemeinsame Startzeit (Geräteuhr)
  let plan = null;            // aus planBauen()
  let anzeige = { k: -2, zeile: -2, nr: -2 };
  let bild = 0;

  function lesen(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function speichern(key, w) { try { localStorage.setItem(key, String(w)); } catch (e) { /* ignorieren */ } }

  // ---------- Liedtext in Zeilen und Silben zerlegen ----------
  // Block je Note: "Sil-" (Wort geht weiter), "_" (vorige Silbe wird gehalten), "a~b" (zwei Silben), "|" (neue Zeile).
  function strophenText(text) {
    const zeilen = [[]];
    let nr = 0, letzte = null;
    text.split(/\s+/).filter(Boolean).forEach(function (t) {
      if (t === '|') { zeilen.push([]); return; }
      if (t === '_') { if (letzte) letzte.ende = nr + 1; nr++; return; }
      const u = { text: t.replace(/~/g, ' ').replace(/-$/, ''), wortEnde: !/-$/.test(t), start: nr, ende: nr + 1 };
      zeilen[zeilen.length - 1].push(u);
      letzte = u;
      nr++;
    });
    return zeilen.filter(function (z) { return z.length; });
  }
  function planBauen(l, n) {
    const noten = l.melodie.split(/\s+/).filter(Boolean).map(function (t) { return parseFloat(t.split(':')[1]); });
    const schlag = [];
    let s = 0;
    noten.forEach(function (d) { schlag.push(s); s += d; });
    const text = [];
    for (let k = 0; k < n; k++) text.push(strophenText(l.text[k % l.text.length]));
    return { sek: 60 / l.tempo, einz: l.einzaehlen, laenge: s, schlag: schlag, text: text, n: n };
  }
  // Wo steht das Lied zur Zeit t (ms, Geräteuhr plus Verschiebung)? k = Strophe (0-basiert), nr = Note in der Strophe.
  function stelle(t) {
    const b = (t - startMs) / 1000 / plan.sek - plan.einz;     // Schläge seit der ersten Note
    if (b < 0) return { k: 0, nr: -1, fertig: false };
    if (b >= plan.n * plan.laenge) return { k: plan.n - 1, nr: plan.schlag.length - 1, fertig: true };
    const k = Math.floor(b / plan.laenge);
    const r = b - k * plan.laenge;
    let nr = 0;
    while (nr + 1 < plan.schlag.length && plan.schlag[nr + 1] <= r) nr++;
    return { k: k, nr: nr, fertig: false };
  }
  function jetzt() { return Date.now() + versatz * 100; }

  // ---------- Anzeige ----------
  function zeileBauen(el, zeile, nr) {
    el.textContent = '';
    if (!zeile) return;
    let wort = null;
    zeile.forEach(function (u) {
      if (!wort) { wort = document.createElement('span'); wort.className = 'wort'; el.appendChild(wort); }
      const s = document.createElement('span');
      s.className = 'sil';
      s.textContent = u.text;
      s.dataset.von = u.start; s.dataset.bis = u.ende;
      wort.appendChild(s);
      if (u.wortEnde) wort = null;
    });
    markieren(el, nr);
  }
  function markieren(el, nr) {
    Array.prototype.forEach.call(el.querySelectorAll('.sil'), function (s) {
      const von = +s.dataset.von, bis = +s.dataset.bis;
      s.classList.toggle('an', nr >= von && nr < bis);
      s.classList.toggle('vorbei', nr >= bis);
    });
  }
  function zeileVon(k, nr) {
    const z = plan.text[k];
    for (let i = 0; i < z.length; i++) {
      const u = z[i];
      if (nr < 0) return 0;
      if (nr >= u[0].start && nr < u[u.length - 1].ende) return i;
    }
    return z.length - 1;
  }
  function zeichnen() {
    bild = requestAnimationFrame(zeichnen);
    const jetztMs = Date.now();
    if (phase === 'warte') {
      const rest = startMs - jetztMs;
      if (rest <= 0) { phase = 'lauf'; $('warte-schirm').hidden = true; $('lauf-schirm').hidden = false; anzeige = { k: -2, zeile: -2, nr: -2 }; }
      else { $('warte-rest').textContent = 'noch ' + Math.ceil(rest / 1000) + ' s'; return; }
    }
    if (phase !== 'lauf') return;
    const p = stelle(jetzt());
    if (p.fertig) {
      if (anzeige.k !== -3) {
        anzeige = { k: -3, zeile: -3, nr: -3 };
        $('zeile-jetzt').textContent = 'Fertig!'; $('zeile-danach').textContent = '';
        $('strophe-anzeige').textContent = 'Strophe ' + plan.n + ' von ' + plan.n;
      }
      return;
    }
    const z = zeileVon(p.k, p.nr);
    if (anzeige.k !== p.k || anzeige.zeile !== z) {
      anzeige.k = p.k; anzeige.zeile = z; anzeige.nr = -2;
      zeileBauen($('zeile-jetzt'), plan.text[p.k][z], p.nr);
      let danach = plan.text[p.k][z + 1];
      if (!danach && p.k + 1 < plan.n) danach = plan.text[p.k + 1][0];
      zeileBauen($('zeile-danach'), danach, -1);
      $('strophe-anzeige').textContent = 'Strophe ' + (p.k + 1) + ' von ' + plan.n;
    }
    if (anzeige.nr !== p.nr) { anzeige.nr = p.nr; markieren($('zeile-jetzt'), p.nr); }
  }

  // ---------- Bildschirme ----------
  function zeigen(name) {
    $('start-schirm').hidden = name !== 'start';
    $('warte-schirm').hidden = name !== 'warte';
    $('lauf-schirm').hidden = name !== 'lauf';
  }
  function zumStart() {
    phase = 'start';
    cancelAnimationFrame(bild);
    Gemeinsam.freigeben();
    zeigen('start');
  }
  function gemeinsamStarten() {
    startMs = Gemeinsam.naechsterStart(Date.now());
    plan = planBauen(lied, strophen);
    $('warte-zeit').textContent = Gemeinsam.uhrzeit(startMs);
    $('warte-rest').textContent = '';
    phase = 'warte';
    zeigen('warte');
    Gemeinsam.wachhalten();
    cancelAnimationFrame(bild);
    bild = requestAnimationFrame(zeichnen);
  }

  function versatzZeigen() {
    const t = (Math.abs(versatz) / 10).toFixed(1).replace('.', ',');
    $('versatz-wert').textContent = versatz === 0 ? 'Text genau' : t + ' s ' + (versatz > 0 ? 'früher' : 'später');
  }
  function versatzAendern(d) {
    versatz = Math.max(-100, Math.min(100, versatz + d));
    speichern(VERSATZ_KEY, versatz);
    versatzZeigen();
    anzeige.nr = -2;   // sofort neu markieren
  }

  // ---------- Wahl ----------
  function liedWaehlen(id) {
    lied = LIEDER_MIT_TEXT.filter(function (l) { return l.id === id; })[0] || LIEDER_MIT_TEXT[0];
    speichern(LIED_KEY, lied.id);
    Array.prototype.forEach.call($('lied-wahl').children, function (b) { b.classList.toggle('gewaehlt', b.dataset.id === lied.id); });
  }
  function strophenWaehlen(n) {
    strophen = n;
    speichern(STROPHEN_KEY, n);
    Array.prototype.forEach.call($('strophen-wahl').children, function (b) { b.classList.toggle('gewaehlt', +b.dataset.n === n); });
  }
  function aufbauen() {
    LIEDER_MIT_TEXT.forEach(function (l) {
      const b = document.createElement('button');
      b.className = 'lied-knopf'; b.dataset.id = l.id; b.textContent = l.name;
      b.addEventListener('click', function () { liedWaehlen(l.id); });
      $('lied-wahl').appendChild(b);
    });
    [1, 2, 3, 4].forEach(function (n) {
      const b = document.createElement('button');
      b.className = 'strophen-knopf'; b.dataset.n = n; b.textContent = n;
      b.addEventListener('click', function () { strophenWaehlen(n); });
      $('strophen-wahl').appendChild(b);
    });
    liedWaehlen(lesen(LIED_KEY));
    const sg = lesen(STROPHEN_KEY);
    strophenWaehlen(/^[1-4]$/.test(sg) ? +sg : 1);
    const v = parseInt(lesen(VERSATZ_KEY), 10);
    versatz = isNaN(v) ? 0 : Math.max(-100, Math.min(100, v));
    versatzZeigen();
  }

  $('gemeinsam-knopf').addEventListener('click', gemeinsamStarten);
  $('zurueck-knopf').addEventListener('click', function () { window.location.href = MENUE; });
  $('warte-zurueck').addEventListener('click', zumStart);
  $('lauf-zurueck').addEventListener('click', zumStart);
  $('frueher').addEventListener('click', function () { versatzAendern(1); });
  $('spaeter').addEventListener('click', function () { versatzAendern(-1); });
  aufbauen();

  // Nur für Prüfungen am PC (Adresse mit ?test=1): liest den Stand, ändert nichts am Ablauf.
  if (/[?&]test=1/.test(window.location.search)) {
    window.__mitsingTest = {
      start: function () { return startMs; },
      phase: function () { return phase; },
      plan: function () { return plan; },
      stelle: function (t) { return stelle(t); },
      // Zeitpunkt (ms, Geräteuhr), zu dem die Note nr der Strophe k (0-basiert) beginnt, ohne Verschiebung
      notenZeit: function (k, nr) { return startMs + (plan.einz + k * plan.laenge + plan.schlag[nr]) * plan.sek * 1000; }
    };
  }
})();
