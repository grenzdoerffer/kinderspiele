// Oberfläche der Dächerkatze: Bildschirme, Knöpfe und Tasten, Kamera, Bildschleife.
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const K = window.Katze, strecke = K.bauen(window.STRECKEN.test);
  const buehne = $('buehne'), c = buehne.getContext('2d');

  let phase = 'start';                       // start | spiel | ziel
  let z = K.neuerZustand(strecke);
  let sicht = { b: 900, h: 560, m: 1, px: 1, maxFuss: 420 };
  const kamera = { x: 0, y: 0 };
  let vorher = { x: z.x, y: z.y }, letzte = null, uhr = 0, stoss = 0, blass = 1;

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
      if ((e.code === 'Space' || e.code === 'Enter') && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'A') { e.preventDefault(); if (!e.repeat) los(); }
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
  function zeige(neu) {
    phase = neu;
    allesLos(); document.activeElement && document.activeElement.blur();
    $('start-schirm').hidden = neu !== 'start';
    $('ziel-schirm').hidden = neu !== 'ziel';
    $('steuer').hidden = neu !== 'spiel';
    $('ende-knopf').hidden = neu !== 'spiel';
    if (neu === 'start') neu_anfangen();
    messen();
  }
  function neu_anfangen() {
    z = K.neuerZustand(strecke); vorher = { x: z.x, y: z.y }; stoss = 0; blass = 1; letzte = null;
    kameraSetzen();
  }
  function los() { zeige('spiel'); neu_anfangen(); }
  $('los-knopf').addEventListener('click', los);
  $('nochmal-knopf').addEventListener('click', los);
  $('zurueck-knopf').addEventListener('click', () => zeige('start'));
  $('ende-knopf').addEventListener('click', () => zeige('start'));

  function zeitText(t) {
    const zehntel = Math.floor(t * 10), min = Math.floor(zehntel / 600);
    const sek = ((zehntel % 600) / 10).toFixed(1).replace('.', ',');
    return min ? min + ' min ' + sek + ' s' : sek + ' s';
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
    kamera.x = z.x - sicht.b * 0.35; kamera.y = z.y - fussSoll();
  }
  function kameraFolgen(dt, x, y) {
    const zx = x - sicht.b * (z.richtung > 0 ? 0.35 : 0.65);
    kamera.x += (zx - kamera.x) * (1 - Math.exp(-dt * 3));
    kamera.x = Math.min(x - sicht.b * 0.3, Math.max(x - sicht.b * 0.7, kamera.x));
    const grund = z.boden ? y : z.sicher.y;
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
      while (rest >= S - 1e-9 && !z.fertig) {
        vorher.x = z.x; vorher.y = z.y;
        K.schritt(z, eingabe, strecke); eingabe.druck = false; rest -= S;
        for (const was of z.ereignisse) {
          if (was === 'feder') stoss = 1;
          if (was === 'absturz') { vorher.x = z.x; vorher.y = z.y; blass = 0; }
        }
        z.ereignisse.length = 0;
      }
      z.rest = rest;
      if (z.fertig) { $('e-zeit').textContent = zeitText(z.zeit); zeige('ziel'); }
    }
    stoss = Math.max(0, stoss - dt * 4);
    blass = Math.min(1, blass + dt * 3);
    // zwischen den Rechenschritten weich zeichnen
    const a = laeuft ? Math.min(1, z.rest / K.WERTE.SCHRITT) : 1;
    const x = vorher.x + (z.x - vorher.x) * a, y = vorher.y + (z.y - vorher.y) * a;
    if (phase !== 'start') kameraFolgen(dt, x, y); else kameraSetzen();
    c.setTransform(sicht.px, 0, 0, sicht.px, 0, 0);
    window.KatzeBild.welt(c, { strecke: strecke, zustand: z, kx: kamera.x, ky: kamera.y, b: sicht.b, h: sicht.h, x: x, y: y, zeit: uhr, stoss: stoss, blass: blass });
  }

  zeige('start');
  requestAnimationFrame(bild);

  // für die Prüfung der Oberfläche
  window.KatzeTest = {
    phase: () => phase, zustand: () => z, strecke: () => strecke, eingabe: () => eingabe,
    // Lage der Katze auf dem Bildschirm (Rechteck in Bildpunkten)
    katze: () => ({
      links: (z.x - 30 - kamera.x) * sicht.m, rechts: (z.x + 30 - kamera.x) * sicht.m,
      oben: (z.y - 58 - kamera.y) * sicht.m, unten: (z.y - kamera.y) * sicht.m
    })
  };
})();
