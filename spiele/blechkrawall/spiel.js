// Oberfläche: Startbild, Kampf, Zurück, Akkuleisten, Bildschleife.
(function () {
  'use strict';
  const BK = window.BK, $ = id => document.getElementById(id);
  const SPEICHER = 'kinderspiele.blechkrawall.';
  const lies = (k, gueltig, sonst) => { try { const v = localStorage.getItem(SPEICHER + k); return v in gueltig ? v : sonst; } catch (e) { return sonst; } };
  const merke = (k, v) => { try { localStorage.setItem(SPEICHER + k, v); } catch (e) { /* nur Komfort */ } };

  let roboter = lies('roboter', BK.ROBOTER, 'bo');
  let gegner = lies('gegner', BK.GEGNER, 'still');
  let spiel = null, rahmen = 0, zuletzt = 0, gequert = false;

  function wahlKnoepfe(box, liste, gewaehlt, text, waehle) {
    box.textContent = '';
    for (const id in liste) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'wahl' + (id === gewaehlt ? ' gewaehlt' : ''); b.dataset.id = id;
      b.setAttribute('aria-pressed', id === gewaehlt);
      b.innerHTML = text(liste[id], id);
      b.addEventListener('click', () => { waehle(id); zeigeWahl(); });
      box.appendChild(b);
    }
  }

  function zeigeWahl() {
    wahlKnoepfe($('roboter-wahl'), BK.ROBOTER, roboter, (r, id) => '<span class="zeichen ' + id + '"></span><b>' + r.name + '</b><small>' + r.beschreibung + '</small>',
      id => { roboter = id; merke('roboter', id); });
    wahlKnoepfe($('gegner-wahl'), BK.GEGNER, gegner, g => '<b>' + g.name + '</b>', id => { gegner = id; merke('gegner', id); });
  }

  function hochkant() { return window.innerHeight > window.innerWidth; }

  function pruefeLage() {
    const h = hochkant() && spiel !== null;
    $('quer-hinweis').hidden = !hochkant();
    if (h !== gequert) { gequert = h; BK.Steuerung.loslassen(); }
    if (spiel) BK.Bild.groesse($('buehne'));
  }

  function starte() {
    BK.Ton.wecken();
    $('start-schirm').hidden = true; $('kampf').hidden = false;
    spiel = BK.Logik.neu(roboter, gegner, (Date.now() % 100000) + 1);
    BK.Bild.leeren();
    BK.Bild.groesse($('buehne'));
    BK.Steuerung.start();
    for (let i = 0; i < 2; i++) {
      $('name' + i).textContent = BK.ROBOTER[spiel.kaempfer[i].art].name;
      $('akku' + i).dataset.wert = '';
    }
    akkus();
    zuletzt = 0;
    cancelAnimationFrame(rahmen);
    rahmen = requestAnimationFrame(bild);
  }

  function beende() {
    cancelAnimationFrame(rahmen);
    spiel = null;
    BK.Steuerung.stopp();
    $('kampf').hidden = true; $('start-schirm').hidden = false;
    $('start-schirm').scrollTop = 0;
  }

  function akkus() {
    for (let i = 0; i < 2; i++) {
      const p = Math.max(0, spiel.kaempfer[i].akku / BK.WERTE.akku * 100), el = $('akku' + i), w = p.toFixed(1);
      if (el.dataset.wert !== w) {
        el.dataset.wert = w; el.style.width = w + '%';
        el.className = p > 50 ? 'voll' : p > 25 ? 'halb' : 'knapp';
      }
    }
  }

  function bild(jetzt) {
    if (!spiel) return;
    rahmen = requestAnimationFrame(bild);
    const dt = zuletzt ? Math.min(0.1, (jetzt - zuletzt) / 1000) : 1 / 60;
    zuletzt = jetzt;
    if (hochkant() || document.hidden) return;
    BK.Logik.takt(spiel, dt, BK.Steuerung.eingabe);
    for (const e of spiel.ereignisse) {
      BK.Bild.ereignis(e, spiel.kaempfer);
      // Treffer und Gedeckt klingen nach dem, der trifft; alles andere nach dem eigenen Roboter
      BK.Ton.spiele(e.typ, BK.ROBOTER[e.art].ton);
    }
    spiel.ereignisse.length = 0;
    BK.Bild.zeichne(spiel, dt);
    akkus();
  }

  BK.Steuerung.init($('kampf'));
  zeigeWahl();
  $('start-knopf').addEventListener('click', starte);
  $('menue-knopf').addEventListener('click', () => { location.href = '../../index.html?v=1.1'; });
  $('ende-knopf').addEventListener('click', beende);
  // Auch als zweiter Finger (während ein Pfeil gedrückt ist), dann kommt kein "click"
  $('ende-knopf').addEventListener('touchend', e => {
    const t = e.changedTouches[0], r = $('ende-knopf').getBoundingClientRect();
    if (e.cancelable) e.preventDefault();
    if (t.clientX >= r.left && t.clientX <= r.right && t.clientY >= r.top && t.clientY <= r.bottom) beende();
  });
  window.addEventListener('keydown', e => {
    if (e.code !== 'Escape') return;
    e.preventDefault();
    if (spiel) beende(); else $('menue-knopf').click();
  });
  window.addEventListener('pointerdown', () => BK.Ton.wecken(), { capture: true });
  window.addEventListener('touchend', () => BK.Ton.wecken(), { capture: true });
  window.addEventListener('keydown', () => BK.Ton.wecken(), { capture: true });
  window.addEventListener('resize', pruefeLage);
  window.addEventListener('orientationchange', () => setTimeout(pruefeLage, 250));
  document.addEventListener('visibilitychange', () => { zuletzt = 0; });
  pruefeLage();

  // Für die Prüfungen
  window.BlechkrawallTest = { spiel: () => spiel, starte: starte, beende: beende };
})();
