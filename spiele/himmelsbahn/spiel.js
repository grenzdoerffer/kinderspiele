// Ablauf der Himmelsbahn: Startbild, Fahrt, Pause, Ergebnis, Tasten und Bestwerte.
(function () {
  'use strict';
  const $ = id => document.getElementById(id), K = window.Klang;
  const SPEICHER = 'himmelsbahn-2', ALT = 'himmelsbahn-1', STUFEN = ['leicht', 'mittel', 'schwer'];
  let merk = { wagen: 'phantom', strecke: 'grusel', best: {} };
  try { const m = JSON.parse(localStorage.getItem(SPEICHER)); if (m && m.best) merk = m;
    else { const a = JSON.parse(localStorage.getItem(ALT)); if (a && a.best) Object.keys(a.best).forEach(k => { merk.best['wolken-' + k.replace('wanne', 'phantom').replace('don' + 'ut', 'brecher')] = a.best[k]; }); } } catch (e) { /* ohne Speicher geht es auch */ }
  if (!window.Fahrt.WAGEN[merk.wagen]) merk.wagen = 'phantom';
  if (!window.Strecke.NAMEN.includes(merk.strecke)) merk.strecke = 'grusel';
  const sichern = () => { try { localStorage.setItem(SPEICHER, JSON.stringify(merk)); } catch (e) { /* dann eben nicht */ } };
  const zahl = t => t.toFixed(1).replace('.', ',');
  // Ab einer Minute 2:05,3 statt 125,3
  const uhrzeit = t => t < 60 ? zahl(t) : Math.floor(t / 60) + ':' + (t % 60 < 10 ? '0' : '') + zahl(Math.floor(t * 10 + 0.01) / 10 % 60);
  const satz = t => uhrzeit(t) + (t < 60 ? ' s' : ' min');

  let welt = null, lage = 'start', stufe = null, gebaut = '', z = null, bahn = null, uhr = 0, zuletzt = 0, dichte = Math.min(2, window.devicePixelRatio || 1);
  const messen = location.hash === '#messen';

  // ---------- Bildschirme ----------
  function zeige(neu) {
    lage = neu;
    $('start').hidden = neu !== 'start'; $('spiel').hidden = neu !== 'spiel'; $('ergebnis').hidden = neu !== 'ergebnis';
  }
  function startbild() {
    loslassen(); K.fahrtEndet(); pause.spielt(false);
    zeige('start'); z = null; welt.ohneWagen();
    document.querySelectorAll('[data-strecke]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.strecke === merk.strecke)));
    document.querySelectorAll('[data-wagen]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.wagen === merk.wagen)));
    STUFEN.forEach(s => { const t = merk.best[merk.strecke + '-' + s + '-' + merk.wagen]; $('stufe-' + s).querySelector('span').textContent = t ? 'Bestzeit ' + satz(t) : 'noch keine Bestzeit'; });
  }
  function bahnFuer(s) {
    stufe = s;
    const n = merk.strecke + '-' + s;
    if (gebaut === n) return;
    $('sterne').querySelector('svg').style.fill = window.Deko.WELTEN[merk.strecke].kristall;
    gebaut = n; bahn = window.Strecke.bauen(s, merk.strecke); welt.bauen(bahn);
  }
  // Bauen dauert einen Moment: erst die Meldung zeigen, dann rechnen
  let baut = false;
  function mitMeldung(s, danach) {
    if (gebaut === merk.strecke + '-' + s) { stufe = s; return danach(); }
    baut = true; $('laden').hidden = false;
    setTimeout(() => { bahnFuer(s); baut = false; $('laden').hidden = true; zuletzt = 0; danach(); }, 60);
  }
  function losfahren(s) { if (baut) return; K.wecken(); mitMeldung(s, () => losJetzt(s)); }
  function losJetzt(s) {
    bahnFuer(s); welt.toreNeu();
    z = window.Fahrt.neu(bahn, merk.wagen);
    welt.waehle(merk.wagen); welt.kameraNeu(); loslassen();
    $('sternzahl').textContent = '0'; $('zeit').textContent = '0,0'; anzeigeAlt = ''; tempoAlt = -1;
    zeige('spiel'); pause.spielt(true); K.fahrtBeginnt(merk.wagen); K.spiel('weiter');
    ruf('Los'); zuletzt = 0;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }
  function ergebnis() {
    pause.spielt(false); loslassen(); K.fahrtEndet();
    const n = merk.strecke + '-' + stufe + '-' + merk.wagen, t = Math.round(z.zeit * 10) / 10, alt = merk.best[n], neu = !alt || t < alt;
    if (neu) { merk.best[n] = t; sichern(); }
    $('urteil').textContent = neu && alt ? 'Neue Bestzeit' : 'Im Ziel';
    $('werte').textContent = satz(t) + ' · ' + z.gesammelt + ' von ' + bahn.sterne.length + ' Kristallen';
    $('best').textContent = neu && alt ? 'Vorher ' + satz(alt) : 'Bestzeit ' + satz(merk.best[n]);
    zeige('ergebnis');
  }
  let rufUhr = 0;
  function ruf(text) { $('ruf').textContent = text; $('ruf').className = 'da'; clearTimeout(rufUhr); rufUhr = setTimeout(() => { $('ruf').className = ''; }, 900); }

  // ---------- Tasten: mehrere Finger, jeder darf auf eine andere Taste rutschen ----------
  const finger = new Map(), tasten = new Set();
  const TASTEN = { ArrowLeft: 'links', KeyA: 'links', ArrowRight: 'rechts', KeyD: 'rechts', ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'bremse', KeyS: 'bremse' };
  const felder = Array.from(document.querySelectorAll('.taste'));
  const an = t => tasten.has(t) || Array.from(finger.values()).includes(t);
  const malen = () => felder.forEach(f => f.classList.toggle('an', an(f.dataset.t)));
  function loslassen() { finger.clear(); tasten.clear(); malen(); }
  // Auch knapp neben einer Taste zählt noch
  function feldBei(x, y) {
    let best = null, weit = 34;
    felder.forEach(f => {
      const r = f.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
      if (d < weit) { weit = d; best = f.dataset.t; }
    });
    return best;
  }
  const imSpiel = e => lage === 'spiel' && !pause.steht() && !(e.target.closest && e.target.closest('button'));
  window.addEventListener('pointerdown', e => {
    K.wecken();
    if (!imSpiel(e)) return;
    finger.set(e.pointerId, feldBei(e.clientX, e.clientY)); malen();
  });
  window.addEventListener('pointermove', e => { if (finger.has(e.pointerId)) { finger.set(e.pointerId, feldBei(e.clientX, e.clientY)); malen(); } });
  ['pointerup', 'pointercancel'].forEach(n => window.addEventListener(n, e => { if (finger.delete(e.pointerId)) malen(); }));
  document.addEventListener('touchmove', e => { if (lage === 'spiel') e.preventDefault(); }, { passive: false });
  document.addEventListener('touchstart', e => { if (lage === 'spiel' && !(e.target.closest && e.target.closest('button'))) e.preventDefault(); }, { passive: false });
  ['gesturestart', 'contextmenu', 'dblclick', 'selectstart'].forEach(n => document.addEventListener(n, e => e.preventDefault()));
  window.addEventListener('touchend', K.wecken);
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    K.wecken();
    if (lage === 'spiel') {
      if (TASTEN[e.code]) { e.preventDefault(); tasten.add(TASTEN[e.code]); malen(); }
      else if (e.key === 'Escape' && !e.repeat) startbild();
    } else if (e.repeat) return;
    else if (lage === 'ergebnis') {
      if (e.key === 'Escape') startbild();
      else if (e.key === ' ' || (e.key === 'Enter' && e.target.tagName !== 'BUTTON')) { e.preventDefault(); losfahren(stufe); }
    }
  });
  window.addEventListener('keyup', e => { if (TASTEN[e.code]) { tasten.delete(TASTEN[e.code]); malen(); } });
  window.addEventListener('blur', () => { loslassen(); if (lage === 'spiel') pause.anhalten(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (lage === 'spiel') pause.anhalten(); else K.halt(); } });

  const pause = window.Pause.neu({
    nach: $('ende'),
    anhalten: () => { loslassen(); K.halt(); },
    weiter: () => { zuletzt = 0; K.wecken(); },
    zurueck: () => { K.wecken(); startbild(); }
  });
  $('ende').addEventListener('click', startbild);
  $('ergebnis-zurueck').addEventListener('click', startbild);
  $('nochmal').addEventListener('click', () => losfahren(stufe));
  document.querySelectorAll('[data-stufe]').forEach(b => b.addEventListener('click', () => { if (welt) losfahren(b.dataset.stufe); }));
  document.querySelectorAll('[data-strecke]').forEach(b => b.addEventListener('click', () => { if (!welt || baut) return; merk.strecke = b.dataset.strecke; sichern(); K.wecken(); K.spiel('tipp'); startbild(); mitMeldung('leicht', startbild); }));
  document.querySelectorAll('[data-wagen]').forEach(b => b.addEventListener('click', () => { if (!welt) return; merk.wagen = b.dataset.wagen; sichern(); K.wecken(); K.spiel('tipp'); startbild(); }));

  // ---------- Ereignisse der Fahrt ----------
  const STURZ = { loop: 'Mehr Tempo!', luecke: 'Mehr Tempo!', rand: 'Abgestürzt' };
  function ereignis(e) {
    if (e.n === 'stern') { $('sternzahl').textContent = z.gesammelt; K.spiel('stern', z.gesammelt); welt.splitter(bahn.sterne[e.wert].P, 6, 9); return; }
    if (e.n === 'platz') { const h = bahn.hammer[e.wert]; welt.splitter(window.Strecke.ort(bahn, h.s, h.x, 1), 14, 16, bahn.name === 'grusel' ? ['#e0671a', '#ffc02e', '#8a3408'] : ['#19e3ff', '#ff2fa8', '#ffffff']); }
    K.spiel(e.n, e.wert);
    if (e.n === 'sturz') ruf(STURZ[e.wert]);
    else if (e.n === 'punkt') { welt.tor(e.wert); ruf('Kontrollpunkt'); }
    else if (e.n === 'hammer') { welt.stoss(6, 0.3); welt.splitter(z.P, 12, 13, ['#ffb347', '#fff2cf', '#ff6a1a']); }
    else if (e.n === 'absprung') ruf('Flieg!');
    else if (e.n === 'abkuerzung') { bahn.punkte.forEach((q, i) => { if (q.s < z.s) welt.tor(i); }); ruf('Abkürzung! ' + Math.round(e.wert / 10) * 10 + ' m'); welt.splitter(z.P, 24, 15); }
    else if (e.n === 'zapp') { ruf('Laser!'); welt.stoss(2, 0.35); welt.splitter(z.P, 14, 12, ['#ff2a5e', '#ffffff']); }
    else if (e.n === 'geist') { ruf('Erwischt!'); welt.stoss(1, 0.2); welt.splitter(z.P, 10, 7, ['#9fe8dc', '#eafffb']); }
    else if (e.n === 'landung') welt.stoss(e.wert, e.wert > 12 ? 0.12 : 0);
    else if (e.n === 'weiter') welt.kameraNeu();
    else if (e.n === 'ziel') { welt.splitter([z.P[0], z.P[1] + 4, z.P[2]], 80, 24); setTimeout(() => { if (lage === 'spiel' && z && z.fertig) ergebnis(); }, 1300); }
  }

  // ---------- Takt ----------
  let anzeigeAlt = '', tempoAlt = -1, langsam = 0, bilder = 0, summe = 0, rechen = 0;
  const eingabe = { gas: false, bremse: false, lenk: 0 };
  function bewege(dt) {
    eingabe.gas = an('gas') && !z.fertig; eingabe.bremse = an('bremse') || z.fertig;
    eingabe.lenk = z.fertig ? 0 : (an('rechts') ? 1 : 0) - (an('links') ? 1 : 0);
    if (pruefer) pruefer(z, eingabe);
    z.gas = eingabe.gas;
    const n = Math.max(1, Math.ceil(dt * 120 - 0.01));
    for (let i = 0; i < n; i++) {
      if (z.fertig && z.tempo <= 0.5) eingabe.bremse = false;
      z.schritt(dt / n, eingabe);
      if (z.ereignisse.length) z.ereignisse.splice(0).forEach(ereignis);
    }
  }
  let pruefer = null;
  function takt(jetzt) {
    requestAnimationFrame(takt);
    const roh = zuletzt ? (jetzt - zuletzt) / 1000 : 1 / 60, dt = Math.min(0.05, roh);
    zuletzt = jetzt;
    if (pause.steht() || baut) return;
    const a = performance.now();
    if (lage === 'spiel') {
      bewege(dt);
      welt.zeige(z, dt); welt.belebe(z.uhr, dt, z);
      const t = uhrzeit(z.zeit), kmh = Math.round(Math.abs(z.tempo) * 6.5 / 5) * 5; if (kmh !== tempoAlt) { tempoAlt = kmh; $('tempo').firstElementChild.textContent = kmh; } if (t !== anzeigeAlt) { anzeigeAlt = t; $('zeit').textContent = t; $('weg').firstElementChild.style.transform = 'scaleX(' + Math.min(1, z.s / bahn.ziel).toFixed(3) + ')'; }
      K.fahrt(z.tempo, z.modus !== 'bahn', Math.abs(z.quer), eingabe.gas);
    } else {
      uhr += dt;
      if (lage === 'start') welt.rundflug(uhr);
      welt.belebe(z ? z.uhr + uhr : uhr, dt, z);
    }
    welt.male();
    rechen += performance.now() - a;
    // Läuft es zu langsam, wird das Bild etwas gröber gerechnet
    if (roh < 0.2) { bilder++; summe += roh; }
    if (bilder === 45) {
      const mittel = summe / bilder;
      langsam = mittel > 0.0205 ? langsam + 1 : 0;
      if (langsam >= 2 && dichte > 1) { dichte = Math.max(1, dichte - 0.35); langsam = 0; anpassen(); }
      if (messen) { $('messen').hidden = false; $('messen').textContent = Math.round(1 / mittel) + ' Bilder/s, Rechnen ' + (rechen / bilder).toFixed(1) + ' ms, Feinheit ' + dichte.toFixed(2) + ', Teile ' + welt.zahlen().calls + ', Dreiecke ' + welt.zahlen().triangles; }
      bilder = 0; summe = rechen = 0;
    }
  }
  function anpassen() { welt.groesse(window.innerWidth, window.innerHeight, dichte); }
  window.addEventListener('resize', () => { if (welt) anpassen(); });

  // ---------- Aufbau ----------
  setTimeout(() => {
    try { welt = window.Welt.neu($('bild')); } catch (e) {
      $('laden').textContent = 'Dieses Gerät kann das 3D-Bild leider nicht zeigen.';
      document.querySelectorAll('#start button').forEach(b => { b.disabled = true; });
      return;
    }
    bahnFuer('leicht');
    const fotos = welt.bilder();
    document.querySelectorAll('[data-wagen]').forEach(b => { b.querySelector('img').src = fotos[b.dataset.wagen]; });
    anpassen(); startbild();
    $('laden').hidden = true;
    window.Himmelsbahn = { stand: () => z, lage: () => lage, pruefer: f => { pruefer = f; }, zahlen: () => welt.zahlen(), bahn: () => bahn, versetze: s => { z.s = s; z.x = z.h = z.vx = z.psi = 0; z.vs = 25; z.modus = 'bahn'; window.Strecke.rahmen(bahn, s, z.f); for (let i = 0; i < bahn.punkte.length; i++) if (bahn.punkte[i].s < s) z.punkt = i; welt.kameraNeu(); } };
    requestAnimationFrame(takt);
  }, 30);
})();
