// Oberfläche von "Orca-Sprung": Finger oder Maus, Bildschleife, Start- und Ergebnisbild.
(function () {
  'use strict';
  const O = window.Orca, Bild = window.Bild, Ton = window.Ton;
  const $ = function (id) { return document.getElementById(id); };
  const MENUE = '../../index.html?v=5.8';
  const STUFE_KEY = 'kinderspiele.orca.stufe';
  const REKORD_KEY = 'kinderspiele.orca.rekord.';

  const canvas = $('buehne'), c = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  let st = null, bild = null, phase = 'start';         // start | spiel | ende
  let stufeId = lesen(STUFE_KEY) || 'leicht';
  if (!O.STUFEN[stufeId]) stufeId = 'leicht';
  let finger = null, gesten = O.gesten();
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
    gesten = O.gesten(); finger = null; speicher = 0; endeIn = 0;
    phase = 'spiel';
    $('start-schirm').hidden = true;
    $('ergebnis-schirm').hidden = true;
    $('leiste').hidden = false;
    groesse();
    anzeigen();
  }

  function zumStart() {
    st = null; finger = null; phase = 'start';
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
    finger = null; gesten.loslassen();
    Ton.ende();
  }

  function ereignisse() {
    while (st.ereignisse.length) {
      const e = st.ereignisse.shift();
      Bild.ereignis(bild, st, e);
      if (e.art === 'absprung') Ton.absprung();
      else if (e.art === 'eintauchen') { if (e.sauber) Ton.eintauchen(); }
      else if (e.art === 'klatscher') Ton.klatscher();
      else if (e.art === 'ring') Ton.ring();
      else if (e.art === 'lauf') Ton.lauf();
      else if (e.art === 'punkte' && e.name !== 'Sauber!' && e.name !== 'Ring' && e.name !== 'Schwanzlauf') Ton.kunststueck();
    }
  }

  function eingabe() {
    const g = gesten.lesen(st.ort);
    const e = { aktiv: false, x: 0, y: 0, dreh: g.dreh, schraube: g.schraube };
    if (finger !== null) {
      const v = Bild.sicht(bild, W, H);
      e.aktiv = true; e.x = v.wx(gesten.x); e.y = v.wy(gesten.y);
    }
    return e;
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

  // ---------- Finger oder Maus ----------
  function ort(e) { const k = canvas.getBoundingClientRect(); return { x: e.clientX - k.left, y: e.clientY - k.top }; }
  canvas.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    Ton.wecken();
    if (finger !== null || phase !== 'spiel' || (e.pointerType === 'mouse' && e.button !== 0)) return;
    finger = e.pointerId;
    try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* ältere Browser */ }
    const p = ort(e);
    gesten.druecken(p.x, p.y, e.timeStamp / 1000);
  });
  canvas.addEventListener('pointermove', function (e) {
    if (e.pointerId !== finger) return;
    const p = ort(e);
    gesten.bewegen(p.x, p.y, e.timeStamp / 1000);
  });
  function ab(e) { if (e.pointerId === finger) { finger = null; gesten.loslassen(); } }
  canvas.addEventListener('pointerup', ab);
  canvas.addEventListener('pointercancel', ab);
  canvas.addEventListener('lostpointercapture', ab);
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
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
    finger = null; gesten.loslassen();
    groesse();
  }
  window.addEventListener('resize', formPruefen);
  document.addEventListener('visibilitychange', function () { finger = null; gesten.loslassen(); letzte = 0; });

  stufenZeigen();
  formPruefen();
  requestAnimationFrame(takt);
})();
