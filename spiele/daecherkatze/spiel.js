// Oberfläche der Dächerkatze: Bildschirme, Knöpfe und Tasten, Kamera, Bildschleife.
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const K = window.Katze, STRECKEN = window.STRECKEN, REIHE = Object.keys(STRECKEN);
  const NAMEN = { leicht: 'Leicht', mittel: 'Mittel', schwer: 'Schwer' };
  let welche = REIHE[0], stufe = 'leicht', strecke = K.bauen(STRECKEN[welche], stufe);
  const buehne = $('buehne'), c = buehne.getContext('2d');

  let phase = 'start';                       // start | spiel | fest (Stadt leuchtet) | ziel | verloren
  let fest = 0;
  let z = K.neuerZustand(strecke);
  let sicht = { b: 900, h: 560, m: 1, px: 1, maxFuss: 420 };
  const kamera = { x: 0, y: 0 };
  let standY = 0;
  let festZeit = 0;
  let vorher = { x: z.x, y: z.y }, letzte = null, uhr = 0, stoss = 0, blass = 1;
  let an = [];                               // wann welche Laterne anging (für die Fenster)
  const BILDER = window.KatzeBilder;
  BILDER.alleLaden(STRECKEN);

  // ---------- Speichern (das Spiel läuft auch, wenn das nicht geht) ----------
  const SCHLUESSEL = 'kinderspiele.daecherkatze.';
  const merk = {};
  function holen(k) {
    try { const v = localStorage.getItem(SCHLUESSEL + k); if (v !== null) return v; } catch (e) { /* nicht möglich */ }
    return merk[k] === undefined ? null : merk[k];
  }
  function sichern(k, v) {
    merk[k] = String(v);
    try { localStorage.setItem(SCHLUESSEL + k, String(v)); } catch (e) { /* nicht möglich */ }
  }
  // Sterne als drei Bits: 1 = Ziel, 2 = alle Glühwürmchen, 4 = ohne Absturz
  const sterne = (w, st) => (parseInt(holen('sterne.' + w + '.' + st), 10) || 0) & 7;
  const sternText = bits => [1, 2, 4].map(b => bits & b ? '★' : '☆').join('');

  // ---------- Eingaben ----------
  const tasten = {};                         // Tastatur
  const finger = new Map();                  // Zeiger-Nummer -> 'links' | 'rechts' | 'sprung'
  const eingabe = { links: false, rechts: false, sprung: false, druck: false };
  const feld = $('lauf-feld'), kLinks = $('k-links'), kRechts = $('k-rechts'), kSprung = $('k-sprung');

  function lesen() {
    const an = was => { for (const v of finger.values()) if (v === was) return true; return false; };
    eingabe.links = !!tasten.ArrowLeft || an('links');
    eingabe.rechts = !!tasten.ArrowRight || an('rechts');
    eingabe.sprung = !!tasten.Space || !!tasten.ArrowUp || an('sprung');
    kLinks.classList.toggle('gedrueckt', eingabe.links);
    kRechts.classList.toggle('gedrueckt', eingabe.rechts);
    kSprung.classList.toggle('gedrueckt', eingabe.sprung);
  }
  function allesLos() {
    Object.keys(tasten).forEach(k => delete tasten[k]);
    finger.clear(); eingabe.druck = false; lesen();
  }

  // Der linke Daumen darf von ◀ nach ▶ rutschen: es zählt, auf welcher Seite der Mitte er ist.
  function seite(x) {
    const l = kLinks.getBoundingClientRect(), r = kRechts.getBoundingClientRect();
    return x < (l.right + r.left) / 2 ? 'links' : 'rechts';
  }
  function fange(el, id) { try { el.setPointerCapture(id); } catch (e) { /* nachgestellte Zeiger */ } }
  feld.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    e.preventDefault(); fange(feld, e.pointerId);
    finger.set(e.pointerId, seite(e.clientX)); lesen();
  });
  feld.addEventListener('pointermove', e => {
    if (!finger.has(e.pointerId)) return;
    finger.set(e.pointerId, seite(e.clientX)); lesen();
  });
  kSprung.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    e.preventDefault(); fange(kSprung, e.pointerId);
    finger.set(e.pointerId, 'sprung'); eingabe.druck = true; lesen();
  });
  const loslassen = e => { if (finger.delete(e.pointerId)) lesen(); };
  window.addEventListener('pointerup', loslassen);
  window.addEventListener('pointercancel', loslassen);

  const SPIELTASTEN = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'];
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape') { e.preventDefault(); if (phase !== 'start') zeige('start'); else location.href = $('menue-knopf').href; return; }
    if (phase !== 'spiel') {
      if (phase !== 'fest' && (e.code === 'Space' || e.code === 'Enter') && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'A') { e.preventDefault(); if (!e.repeat) los(welche, stufe); }
      return;
    }
    if (!SPIELTASTEN.includes(e.code)) return;
    e.preventDefault();
    if (!e.repeat && (e.code === 'Space' || e.code === 'ArrowUp')) eingabe.druck = true;
    tasten[e.code] = true; lesen();
  });
  window.addEventListener('keyup', e => { if (tasten[e.code]) { delete tasten[e.code]; lesen(); } });
  window.addEventListener('blur', allesLos);
  document.addEventListener('visibilitychange', () => { allesLos(); letzte = null; });

  // Halten und schnelles Tippen: kein Zoomen, Scrollen, Markieren oder Menü
  const nein = e => e.preventDefault();
  ['contextmenu', 'selectstart', 'dblclick', 'gesturestart', 'gesturechange', 'dragstart'].forEach(n => document.addEventListener(n, nein));
  document.addEventListener('touchmove', nein, { passive: false });
  [buehne, $('steuer')].forEach(el => {
    el.addEventListener('touchstart', nein, { passive: false });
    el.addEventListener('touchend', nein, { passive: false });
  });

  // ---------- Bildschirme ----------
  const imSpiel = () => phase === 'spiel';
  function zeige(neu) {
    phase = neu;
    allesLos(); document.activeElement && document.activeElement.blur();
    $('start-schirm').hidden = neu !== 'start';
    $('ziel-schirm').hidden = neu !== 'ziel';
    $('aus-schirm').hidden = neu !== 'verloren';
    $('steuer').hidden = neu !== 'spiel';
    $('ende-knopf').hidden = neu !== 'spiel';
    $('anzeige').hidden = neu !== 'spiel' && neu !== 'fest';
    if (neu === 'start') { sterneZeigen(); neuAnfangen(); }
    messen();
  }
  // Eine Reihe je Strecke, aus den Streckendaten
  for (const w of REIHE) {
    const reihe = document.createElement('div');
    reihe.className = 'reihe';
    reihe.innerHTML = '<span class="reihe-name"></span>';
    reihe.firstChild.textContent = STRECKEN[w].name;
    for (const st of Object.keys(NAMEN)) {
      const knopf = document.createElement('button');
      knopf.id = 'k-' + w + '-' + st; knopf.className = 'stufe ' + st;
      knopf.innerHTML = NAMEN[st] + '<small id="sterne-' + w + '-' + st + '">☆☆☆</small>';
      knopf.addEventListener('click', () => los(w, st));
      reihe.appendChild(knopf);
    }
    $('strecken').appendChild(reihe);
  }
  function sterneZeigen() {
    for (const w of REIHE) for (const st of Object.keys(NAMEN)) $('sterne-' + w + '-' + st).textContent = sternText(sterne(w, st));
  }
  const naechste = () => REIHE[REIHE.indexOf(welche) + 1];
  function neuAnfangen() {
    z = K.neuerZustand(strecke); vorher = { x: z.x, y: z.y }; stoss = 0; blass = 1; fest = 0; letzte = null; an = [];
    kameraSetzen(); anzeigen();
  }
  let wartet = false;
  function los(w, st) {
    // erst die Bilder laden
    if (!BILDER.istFertig()) {
      if (wartet) return;
      wartet = true; $('laedt').hidden = false;
      BILDER.fertig.then(() => { wartet = false; $('laedt').hidden = true; if (phase !== 'weg') los(w, st); });
      return;
    }
    welche = w; stufe = st; strecke = K.bauen(STRECKEN[w], st); neuAnfangen(); zeige('spiel'); neuAnfangen();
  }
  $('nochmal-knopf').addEventListener('click', () => los(welche, stufe));
  $('wieder-knopf').addEventListener('click', () => los(welche, stufe));
  $('weiter-knopf').addEventListener('click', () => los(naechste(), stufe));
  $('zurueck-knopf').addEventListener('click', () => zeige('start'));
  $('zurueck2-knopf').addEventListener('click', () => zeige('start'));
  $('ende-knopf').addEventListener('click', () => zeige('start'));

  function anzeigen() {
    $('a-licht').textContent = z.anzahl + '/' + strecke.gluehwuerm.length;
    $('a-leben-feld').hidden = !strecke.leben;
    $('a-leben').textContent = strecke.leben ? '●'.repeat(z.leben) + '○'.repeat(strecke.leben - z.leben) : '';
  }
  function zeitText(t) {
    const zehntel = Math.floor(t * 10), min = Math.floor(zehntel / 600);
    const sek = ((zehntel % 600) / 10).toFixed(1).replace('.', ',');
    return min ? min + ' min ' + sek + ' s' : sek + ' s';
  }
  function geschafft() {
    const neu = 1 | (z.anzahl === strecke.gluehwuerm.length ? 2 : 0) | (z.stuerze === 0 ? 4 : 0);
    const name = welche + '.' + stufe;
    sichern('sterne.' + name, sterne(welche, stufe) | neu);
    const alt = parseFloat(holen('bestzeit.' + name));
    const best = !(alt > 0) || z.zeit < alt;
    if (best) sichern('bestzeit.' + name, z.zeit.toFixed(2));
    $('e-stufe').textContent = STRECKEN[welche].name + ', ' + NAMEN[stufe];
    $('weiter-knopf').hidden = !naechste();
    if (naechste()) $('weiter-knopf').textContent = STRECKEN[naechste()].name;
    $('e-sterne').textContent = sternText(neu);
    $('e-licht').textContent = z.anzahl + '/' + strecke.gluehwuerm.length;
    $('e-stuerze').textContent = z.stuerze;
    $('e-zeit').textContent = zeitText(z.zeit);
    $('e-best').textContent = best ? 'neu!' : zeitText(alt);
  }

  // ---------- Größe und Kamera ----------
  const quer = () => window.innerWidth >= window.innerHeight;
  function messen() {
    const w = window.innerWidth, h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (buehne.width !== Math.round(w * dpr) || buehne.height !== Math.round(h * dpr)) {
      buehne.width = Math.round(w * dpr); buehne.height = Math.round(h * dpr);
    }
    const m = Math.min(w / 900, h / 560);
    // Die Pfoten bleiben immer über den Knöpfen (auch wenn diese gerade ausgeblendet sind)
    const steuer = $('steuer'), war = steuer.hidden;
    steuer.hidden = false;
    const oben = Math.min(kLinks.getBoundingClientRect().top, kSprung.getBoundingClientRect().top);
    steuer.hidden = war;
    sicht = { b: w / m, h: h / m, m: m, px: m * dpr, maxFuss: (oben - 8) / m };
    $('quer-hinweis').hidden = !(!quer() && w < 600);
  }
  const fussSoll = () => Math.min(sicht.h * 0.66, sicht.maxFuss - 10);
  function kameraSetzen() {
    kamera.x = z.x - sicht.b * 0.35; kamera.y = z.y - fussSoll(); standY = z.y;
  }
  function kameraFolgen(dt, x, y) {
    const zx = x - sicht.b * (z.richtung > 0 ? 0.35 : 0.65);
    kamera.x += (zx - kamera.x) * (1 - Math.exp(-dt * 3));
    kamera.x = Math.min(x - sicht.b * 0.3, Math.max(x - sicht.b * 0.7, kamera.x));
    if (z.boden) standY = y;
    const grund = z.boden ? y : standY;
    kamera.y += (grund - fussSoll() - kamera.y) * (1 - Math.exp(-dt * 3.5));
    // nie hinter den Knöpfen und nie oben hinaus
    kamera.y = Math.min(y - 80, Math.max(y - sicht.maxFuss, kamera.y));
  }
  window.addEventListener('resize', () => { allesLos(); messen(); kameraSetzen(); });

  // ---------- Schleife ----------
  function bild(jetzt) {
    requestAnimationFrame(bild);
    const dt = letzte === null ? 0 : Math.min(0.25, Math.max(0, (jetzt - letzte) / 1000));
    letzte = jetzt; uhr += dt;
    const laeuft = phase === 'spiel' && $('quer-hinweis').hidden;
    if (laeuft) {
      let rest = Math.min(z.rest + dt, 0.25);
      const S = K.WERTE.SCHRITT;
      let neuZeigen = false;
      while (rest >= S - 1e-9 && !z.fertig && !z.verloren) {
        vorher.x = z.x; vorher.y = z.y;
        K.schritt(z, eingabe, strecke); eingabe.druck = false; rest -= S;
        for (const was of z.ereignisse) {
          if (was === 'feder') stoss = 1;
          if (was === 'absturz') { vorher.x = z.x; vorher.y = z.y; blass = 0; neuZeigen = true; }
          if (was === 'licht') neuZeigen = true;
          if (was === 'laterne') an[z.laterne] = uhr;
        }
        z.ereignisse.length = 0;
      }
      z.rest = rest;
      if (neuZeigen) anzeigen();
      if (z.verloren) zeige('verloren');
      else if (z.fertig) { geschafft(); zeige('fest'); }
    }
    if (phase === 'fest' || phase === 'ziel') {
      fest = Math.min(1, fest + dt / 1.8);
      if (phase === 'fest') { festZeit += dt; if (festZeit > 2.4) zeige('ziel'); }
    } else festZeit = 0;
    stoss = Math.max(0, stoss - dt * 4);
    blass = Math.min(1, blass + dt * 3);
    // zwischen den Rechenschritten weich zeichnen
    const a = laeuft ? Math.min(1, z.rest / K.WERTE.SCHRITT) : 1;
    const x = vorher.x + (z.x - vorher.x) * a, y = vorher.y + (z.y - vorher.y) * a;
    if (phase === 'spiel') kameraFolgen(dt, x, y); else if (phase === 'start') kameraSetzen();
    c.setTransform(sicht.px, 0, 0, sicht.px, 0, 0);
    window.KatzeBild.welt(c, { strecke: strecke, zustand: z, kx: kamera.x, ky: kamera.y, b: sicht.b, h: sicht.h, x: x, y: y, zeit: uhr, stoss: stoss, blass: blass, fest: fest, px: sicht.px, an: an });
  }

  zeige('start');
  BILDER.fertig.then(messen);
  requestAnimationFrame(bild);

  // für die Prüfung der Oberfläche
  window.KatzeTest = {
    phase: () => phase, zustand: () => z, strecke: () => strecke, eingabe: () => eingabe, stufe: () => stufe, welche: () => welche, anzeigen: anzeigen,
    // Lage der Katze auf dem Bildschirm (Rechteck in Bildpunkten)
    katze: () => ({
      links: (z.x - 30 - kamera.x) * sicht.m, rechts: (z.x + 30 - kamera.x) * sicht.m,
      oben: (z.y - 58 - kamera.y) * sicht.m, unten: (z.y - kamera.y) * sicht.m
    })
  };
})();
