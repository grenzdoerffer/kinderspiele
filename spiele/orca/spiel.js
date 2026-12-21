// Oberfläche von "Orca-Sprung": zwei Daumen oder Maus und Tasten, Bildschleife, Start- und Ergebnisbild.
(function () {
  'use strict';
  const O = window.Orca, Bild = window.Bild, Ton = window.Ton;
  const $ = function (id) { return document.getElementById(id); };
  const MENUE = '../../index.html?v=5.19';
  const STUFE_KEY = 'kinderspiele.orca.stufe';
  const REKORD_KEY = 'kinderspiele.orca.rekord3.';   // neue Schlüssel, seit die Landung zählt

  const canvas = $('buehne'), c = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  let st = null, bild = null, phase = 'start';         // start | spiel | ende
  let stufeId = lesen(STUFE_KEY) || 'leicht';
  if (!O.STUFEN[stufeId]) stufeId = 'leicht';
  const knoepfe = O.knoepfe(), kreis = O.steuerkreis();
  let maus = null;                                     // Mauszeiger über dem Spielfeld (PC)
  let letzte = 0, speicher = 0, endeIn = 0, hochkant = false;
  const schau = O.neu('leicht'), schauBild = Bild.neu(schau);   // Meer hinter dem Startbild

  function lesen(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function merken(k, w) { try { localStorage.setItem(k, w); } catch (e) { /* ignorieren */ } }
  const rekord = function (id) { return parseInt(lesen(REKORD_KEY + id), 10) || 0; };

  function groesse() {
    const k = canvas.getBoundingClientRect();
    W = k.width; H = k.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  }

  function anzeigen() {
    $('punkte').textContent = st.punkte;
    const s = Math.ceil(st.rest);
    $('zeit').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    $('serie').textContent = st.serie ? 'Serie ' + st.serie + ' · ×' + String(O.faktor(st)).replace('.', ',') : '';
  }

  function los() {
    Ton.wecken();
    st = O.neu(stufeId, Math.floor(Math.random() * 1000));
    bild = Bild.neu(st);
    allesLos(); maus = null; speicher = 0; endeIn = 0;
    phase = 'spiel';
    $('start-schirm').hidden = true;
    $('ergebnis-schirm').hidden = true;
    $('leiste').hidden = false;
    $('steuer').hidden = false;
    groesse();
    anzeigen();
  }

  function zumStart() {
    st = null; allesLos(); phase = 'start';
    $('steuer').hidden = true;
    $('ergebnis-schirm').hidden = true;
    $('leiste').hidden = true;
    $('start-schirm').hidden = false;
    stufenZeigen();
  }

  function fertig() {
    phase = 'ende';
    const neuerRekord = st.punkte > rekord(st.id);
    if (neuerRekord) merken(REKORD_KEY + st.id, st.punkte);
    $('e-punkte').textContent = st.punkte;
    $('e-hoehe').textContent = st.hoechster.toFixed(1).replace('.', ',') + ' m';
    $('e-bestes').textContent = st.bestes ? st.bestes.name + ' +' + st.bestes.punkte : '–';
    $('e-rekord').textContent = neuerRekord ? 'Neuer Rekord!' : 'Rekord (' + st.stufe.name + '): ' + rekord(st.id);
    $('ergebnis-schirm').hidden = false;
    $('leiste').hidden = true;
    allesLos(); $('steuer').hidden = true;
    Ton.ende();
  }

  function ereignisse() {
    while (st.ereignisse.length) {
      const e = st.ereignisse.shift();
      Bild.ereignis(bild, st, e);
      if (e.art === 'absprung') Ton.absprung();
      else if (e.art === 'eintauchen') { if (e.note === 'perfekt') Ton.perfekt(); else if (e.sauber) Ton.eintauchen(); }
      else if (e.art === 'klatscher') Ton.klatscher();
      else if (e.art === 'ring') Ton.ring();
      else if (e.art === 'lauf') Ton.lauf();
      else if (e.art === 'punkte' && e.name !== 'Sauber!' && e.name !== 'Perfekt!' && e.name !== 'Ring' && e.name !== 'Schwanzlauf') Ton.kunststueck();
    }
  }

  function eingabe() {
    const k = knoepfe.lesen();
    let l = kreis.wert();
    if (kreis.finger === null && maus) {               // PC: zum Mauszeiger hin schwimmen
      const v = Bild.sicht(bild, W, H), dx = v.wx(maus.x) - st.x, dy = v.wy(maus.y) - st.y, d = Math.hypot(dx, dy);
      const s = Math.min(1, Math.max(0, (d - 1.5) / 4));
      if (s > 0) l = { lx: dx / d * s, ly: dy / d * s };
    }
    // Bei der Maus zählt, ob sie selbst bewegt wurde (nicht, ob sich der Orca bewegt).
    const zeiger = kreis.finger === null && maus ? [maus.x / 100, maus.y / 100] : null;
    return { lx: l.lx, ly: l.ly, zeiger: zeiger, tipp: k.tipp, halten: k.halten };
  }

  // Steuerkreis und Knöpfe zeigen, was die Finger gerade tun.
  function steuerZeigen() {
    const ring = $('kreis'), griff = $('griff');
    ring.classList.toggle('an', kreis.finger !== null);
    if (kreis.finger !== null) {
      ring.style.left = kreis.ax + 'px'; ring.style.top = kreis.ay + 'px';
      griff.style.transform = 'translate(' + (kreis.x - kreis.ax) + 'px,' + (kreis.y - kreis.ay) + 'px)';
    } else { ring.style.left = ''; ring.style.top = ''; griff.style.transform = ''; }
    $('knoepfe').classList.toggle('blass', !st || st.ort !== 'luft');
    tricks.forEach(function (t) { t.classList.toggle('gedrueckt', knoepfe.haelt(t.dataset.art)); });
  }

  function takt(jetzt) {
    const dt = Math.min(0.1, Math.max(0, (jetzt - letzte) / 1000 || 0));
    letzte = jetzt;
    if (!hochkant && !document.hidden) {
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (st) {
        speicher += dt;
        while (speicher >= O.DT) {
          speicher -= O.DT;
          if (phase === 'spiel') {
            Bild.merken(bild, st);
            O.schritt(st, eingabe());
            ereignisse();
            if (st.ende) endeIn = 1.0;
            if (st.ende) phase = 'aus';
          }
          Bild.weiter(bild, st, O.DT);
        }
        Bild.zeichnen(c, W, H, st, bild, phase === 'spiel' ? speicher / O.DT : 1);
        steuerZeigen();
        if (phase === 'spiel') anzeigen();
        if (phase === 'aus') { endeIn -= dt; if (endeIn <= 0) fertig(); }
      } else {
        speicher = 0;
        schau.schwanz += dt * 6; schau.x += dt * 3; schau.y = -4 + Math.sin(jetzt / 900) * 0.6;
        Bild.merken(schauBild, schau);
        Bild.weiter(schauBild, schau, dt);
        Bild.zeichnen(c, W, H, schau, schauBild, 1);
      }
    }
    requestAnimationFrame(takt);
  }

  // ---------- Zwei Daumen, Maus und Tasten ----------
  const tricks = Array.prototype.slice.call(document.querySelectorAll('.trick'));
  function ort(e) { const k = canvas.getBoundingClientRect(); return { x: e.clientX - k.left, y: e.clientY - k.top }; }
  function finger(id) { knoepfe.loslassen(id); kreis.loslassen(id); }
  function allesLos() { knoepfe.verwerfen(); kreis.alleLos(); }

  // Rechte Hälfte: Steuerkreis. Ein dritter Finger wird nicht beachtet.
  canvas.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    Ton.wecken();
    if (phase !== 'spiel' || e.pointerType === 'mouse') return;
    const p = ort(e);
    if (p.x < W / 2) return;
    kreis.druecken(e.pointerId, p.x, p.y);
    if (kreis.finger === e.pointerId) { try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* ältere Browser */ } }
  });
  canvas.addEventListener('pointermove', function (e) {
    const p = ort(e);
    if (e.pointerType === 'mouse') maus = p; else kreis.bewegen(e.pointerId, p.x, p.y);
  });
  canvas.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') maus = null; });

  tricks.forEach(function (t) {
    t.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      Ton.wecken();
      maus = null;
      if (phase !== 'spiel' || (e.pointerType === 'mouse' && e.button !== 0)) return;
      knoepfe.druecken(t.dataset.art, e.pointerId);
      try { t.setPointerCapture(e.pointerId); } catch (x) { /* ältere Browser */ }
    });
    // Weit vom Knopf gerutscht: loslassen.
    t.addEventListener('pointermove', function (e) {
      const k = t.getBoundingClientRect();
      if (Math.hypot(e.clientX - k.left - k.width / 2, e.clientY - k.top - k.height / 2) > k.width) knoepfe.loslassen(e.pointerId);
    });
    t.addEventListener('lostpointercapture', function (e) { knoepfe.loslassen(e.pointerId); });
  });

  // Loslassen zählt überall, egal wo der Finger gerade ist.
  window.addEventListener('pointerup', function (e) { finger(e.pointerId); }, true);
  window.addEventListener('pointercancel', function (e) { finger(e.pointerId); }, true);
  canvas.addEventListener('lostpointercapture', function (e) { kreis.loslassen(e.pointerId); });
  // Sicherheitsnetz: liegt kein Finger mehr auf dem Glas, ist nichts gedrückt.
  function keinFinger(e) { if (e.touches.length === 0) { knoepfe.alleLos(); kreis.alleLos(); } }
  document.addEventListener('touchend', keinFinger);
  document.addEventListener('touchcancel', keinFinger);

  const TASTEN = { a: 'salto', s: 'schraube', d: 'beides' };
  window.addEventListener('keydown', function (e) {
    const art = TASTEN[e.key.toLowerCase()];
    if (art && !e.repeat && phase === 'spiel') knoepfe.druecken(art, 'taste-' + art);
  });
  window.addEventListener('keyup', function (e) {
    const art = TASTEN[e.key.toLowerCase()];
    if (art) knoepfe.loslassen('taste-' + art);
  });
  window.addEventListener('blur', allesLos);
  window.addEventListener('pagehide', allesLos);
  window.addEventListener('orientationchange', allesLos);
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  document.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });

  // ---------- Startbild ----------
  function stufenZeigen() {
    const wahl = $('stufe-wahl');
    wahl.textContent = '';
    Object.keys(O.STUFEN).forEach(function (id) {
      const k = document.createElement('button');
      k.className = 'stufe-knopf' + (id === stufeId ? ' gewaehlt' : '');
      k.textContent = O.STUFEN[id].name;
      const klein = document.createElement('small');
      klein.textContent = 'Rekord ' + rekord(id);
      k.appendChild(klein);
      k.addEventListener('click', function () { stufeId = id; merken(STUFE_KEY, id); stufenZeigen(); });
      wahl.appendChild(k);
    });
  }

  $('start-knopf').addEventListener('click', los);
  $('nochmal-knopf').addEventListener('click', los);
  $('ende-knopf').addEventListener('click', zumStart);
  $('zurueck-knopf').addEventListener('click', zumStart);
  $('menue-knopf').addEventListener('click', function () { window.location.href = MENUE; });

  function formPruefen() {
    hochkant = window.innerHeight > window.innerWidth && window.innerWidth < 600;
    $('quer-hinweis').hidden = !hochkant;
    allesLos();
    groesse();
  }
  window.addEventListener('resize', formPruefen);
  document.addEventListener('visibilitychange', function () { allesLos(); letzte = 0; });

  stufenZeigen();
  formPruefen();
  requestAnimationFrame(takt);
})();
