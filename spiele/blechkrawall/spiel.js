// Oberfläche: Startbild, Übung, Kampf in Runden, Ergebnis, Zurück, Bildschleife.
(function () {
  'use strict';
  const BK = window.BK, $ = id => document.getElementById(id);
  const SPEICHER = 'kinderspiele.blechkrawall.';
  const hole = k => { try { return localStorage.getItem(SPEICHER + k); } catch (e) { return null; } };
  const lies = (k, gueltig, sonst) => { const v = hole(k); return v !== null && Object.prototype.hasOwnProperty.call(gueltig, v) ? v : sonst; };
  const merke = (k, v) => { try { localStorage.setItem(SPEICHER + k, v); } catch (e) { /* nur Komfort */ } };
  const siege = (art, stufe) => Math.max(0, parseInt(hole('siege.' + art + '.' + stufe), 10) || 0);

  let roboter = lies('roboter', BK.ROBOTER, 'bo');
  let stufe = lies('stufe', BK.STUFEN, 'leicht');
  let arena = lies('arena', BK.ARENEN, 'dock');
  const GEGNER = Object.assign({}, BK.ROBOTER, { zufall: { name: 'Zufall' } });
  let gegner = lies('gegnerwahl', GEGNER, 'zufall');
  let spiel = null, rahmen = 0, zuletzt = 0, gequert = false;
  let dannKampf = false, ansageBis = 0, ansageUhr = 0, freiAb = 0;

  function wahlKnoepfe(box, liste, gewaehlt, text, waehle) {
    box.textContent = '';
    for (const id in liste) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'wahl' + (id === gewaehlt ? ' gewaehlt' : ''); b.dataset.id = id;
      b.setAttribute('aria-pressed', id === gewaehlt);
      b.innerHTML = text(liste[id], id);
      b.addEventListener('click', () => waehle(id));
      box.appendChild(b);
    }
  }

  // Wen die Bilder vorab laden: die eigenen und die des gewählten Gegners
  const vorab = () => BK.Bild.laden(arena, gegner === 'zufall' ? [roboter] : [roboter, gegner]).catch(() => {});

  // Bild 1: der eigene Roboter. Ein Tipp geht gleich weiter zu Bild 2.
  function zeigeWahl() {
    wahlKnoepfe($('roboter-wahl'), BK.ROBOTER, roboter, (r, id) => '<i class="zeichen ' + id + '"></i><b>' + r.name + '</b><small>' + r.beschreibung + '</small>',
      id => { roboter = id; merke('roboter', id); zeigeWahl(); zeige('gegner-schirm'); });
    wahlKnoepfe($('gegner-wahl'), GEGNER, gegner, (r, id) => '<i class="zeichen ' + id + '">' + (id === 'zufall' ? '?' : '') + '</i><b>' + r.name + '</b>',
      id => { gegner = id; merke('gegnerwahl', id); zeigeWahl(); vorab(); });
    wahlKnoepfe($('stufen-wahl'), BK.STUFEN, stufe, (s, id) => {
      const n = siege(roboter, id);
      return '<b>' + s.name + '</b><small>' + (n === 1 ? '1 Sieg' : n + ' Siege') + ' mit ' + BK.ROBOTER[roboter].name + '</small>';
    }, id => { stufe = id; merke('stufe', id); zeigeWahl(); });
    wahlKnoepfe($('arena-wahl'), BK.ARENEN, arena, a => '<b>' + a.name + '</b><small>' + a.beschreibung + '</small>',
      id => { arena = id; merke('arena', id); zeigeWahl(); vorab(); });
  }

  // Welches Auswahlbild liegt offen?
  function zeige(welches) {
    for (const id of ['start-schirm', 'gegner-schirm']) $(id).hidden = id !== welches;
    if (welches) $(welches).scrollTop = 0;
    if (welches === 'gegner-schirm') vorab();
  }

  function hochkant() { return window.innerHeight > window.innerWidth; }

  // Bildgröße: oben frei für die Leisten; reicht der Zurück-Knopf tiefer, bleibt auch seitlich Platz
  const ort = () => spiel && spiel.gefahr ? spiel.gefahr.arena : 'dock';
  function passeAn() {
    if (!spiel) return;
    const oben = $('feld').getBoundingClientRect().top;
    const leisten = Math.max(...[...document.querySelectorAll('.akku')].map(a => a.getBoundingClientRect().bottom), $('uhr').getBoundingClientRect().bottom) - oben;
    const knopf = $('ende-knopf').getBoundingClientRect();
    const frei = Math.ceil(leisten) + 6;
    BK.Bild.groesse($('buehne'), frei, knopf.bottom - oben > frei ? Math.ceil(knopf.right) + 4 : 8, spiel.kaempfer.map(f => f.art), ort());
  }

  function pruefeLage() {
    const h = hochkant() && spiel !== null;
    $('quer-hinweis').hidden = !hochkant();
    if (h !== gequert) { gequert = h; BK.Steuerung.loslassen(); }
    passeAn();
  }

  function ansage(text, sekunden) {
    $('ansage').textContent = text;
    ansageBis = text && sekunden ? ansageUhr + sekunden : 0;
  }

  function puls(knopf) {
    for (const el of document.querySelectorAll('.knopf')) el.classList.toggle('puls', el.dataset.knopf === knopf);
  }

  // Die Bilder laden schon auf dem Startbild. Ist man schneller, steht kurz "Lädt ..." im Startknopf.
  let laedt = false;
  function oeffne(neuesSpiel) {
    BK.Ton.wecken();
    if (laedt) return;
    const wo = neuesSpiel.gefahr ? neuesSpiel.gefahr.arena : 'dock', arten = neuesSpiel.kaempfer.map(f => f.art);
    if (BK.Bild.bereit(wo, arten)) { zeigeKampf(neuesSpiel); return; }
    laedt = true;
    const k = $('start-knopf'), w = setTimeout(() => { k.textContent = 'Lädt ...'; }, 150);
    const fertig = () => { clearTimeout(w); k.textContent = 'Start'; laedt = false; };
    BK.Bild.laden(wo, arten).then(() => { fertig(); zeigeKampf(neuesSpiel); }, () => { fertig(); k.textContent = 'Nochmal versuchen'; });
  }

  function zeigeKampf(neuesSpiel) {
    spiel = neuesSpiel;
    zeige(null); $('ergebnis').hidden = true; $('kampf').hidden = false; $('ende-knopf').hidden = false;
    const uebung = spiel.modus === 'uebung';
    $('hinweis').hidden = !uebung;
    $('uhr').style.visibility = uebung ? 'hidden' : '';
    $('spezial-knopf').classList.remove('bereit');
    for (let i = 0; i < 2; i++) {
      $('name' + i).textContent = nameVon(i);
      $('akku' + i).dataset.wert = ''; $('funken' + i).dataset.wert = '';
      $('punkte' + i).hidden = uebung;
    }
    ansage(''); puls(null);
    BK.Bild.leeren();
    passeAn();
    BK.Steuerung.start();
    if (uebung) uebungsText();
    anzeigen();
    zuletzt = 0;
    cancelAnimationFrame(rahmen);
    rahmen = requestAnimationFrame(bild);
  }

  // gleich gegen gleich: der Gegner heißt "Bo 2" und ist violett
  const nameVon = i => BK.ROBOTER[spiel.kaempfer[i].art].name + (i && spiel.kaempfer[0].art === spiel.kaempfer[1].art ? ' 2' : '');
  const saat = () => (Date.now() % 100000) + 1;
  function gegnerArt() {
    if (gegner !== 'zufall') return gegner;
    const alle = Object.keys(BK.ROBOTER);
    return alle[Math.floor(Math.random() * alle.length)];
  }
  function starteKampf() { oeffne(BK.Logik.neuKampf(roboter, stufe, saat(), null, arena, gegnerArt())); }
  function starteUebung(danach) { dannKampf = danach; oeffne(BK.Logik.neuUebung(roboter, saat())); }
  // Vor dem allerersten Kampf kommt die Übung
  function starte() { if (hole('uebung') === 'fertig') starteKampf(); else starteUebung(true); }

  function uebungVorbei() {
    merke('uebung', 'fertig');
    if (dannKampf) starteKampf(); else beende();
  }

  function beende() {
    cancelAnimationFrame(rahmen);
    spiel = null;
    BK.Steuerung.stopp();
    puls(null); ansage('');
    $('kampf').hidden = true; $('ergebnis').hidden = true;
    zeigeWahl();
    zeige('gegner-schirm');
  }

  const TEXTE = ['1 von 4: Tipp auf „Schlag“!', '2 von 4: Jetzt „Tritt“!', '3 von 4: Lauf weg, wenn er zuschlägt. Dann deckst du dich.', '4 von 4: Deine Leiste ist voll. Tipp auf „Spezial“!'];
  function uebungsText(text) { $('hinweis-text').textContent = text || TEXTE[spiel.uebung.schritt]; }

  // Welcher Knopf soll in der Übung pulsieren?
  function uebungsPuls() {
    const u = spiel.uebung, a = spiel.kaempfer[0], b = spiel.kaempfer[1];
    if (u.erledigt >= 0 || u.fertig) return puls(null);
    if (u.schritt === 2) return puls((b.aktion === 'schlag' || b.aktion === 'tritt') && !b.getroffen ? 'links' : null);
    const art = u.schritt === 0 ? 'schlag' : u.schritt === 1 ? 'tritt' : 'spezial';
    const weit = art === 'spezial' ? BK.ROBOTER[a.art].spezial.weite * 0.9 : BK.ROBOTER[a.art][art].reichweite + BK.ROBOTER[b.art].breite * 0.55 - 8;
    puls(b.x - a.x > weit ? 'rechts' : art);
  }

  function punkte(i) {
    const n = BK.WERTE.siegRunden, el = $('punkte' + i), wert = String(spiel.punkte ? spiel.punkte[i] : 0);
    if (el.dataset.wert === wert && el.childElementCount === n) return;
    el.dataset.wert = wert; el.textContent = '';
    for (let k = 0; k < n; k++) {
      const p = document.createElement('i');
      // die Punkte füllen sich von außen zur Mitte
      if (i === 0 ? k < +wert : n - 1 - k < +wert) p.className = 'gewonnen';
      el.appendChild(p);
    }
  }

  function anzeigen() {
    for (let i = 0; i < 2; i++) {
      const p = Math.max(0, spiel.kaempfer[i].akku / BK.WERTE.akku * 100), el = $('akku' + i), w = p.toFixed(1);
      if (el.dataset.wert !== w) {
        el.dataset.wert = w; el.style.width = w + '%';
        el.className = p > 50 ? 'voll' : p > 25 ? 'halb' : 'knapp';
      }
      punkte(i);
      const fu = $('funken' + i), teil = Math.min(1, spiel.kaempfer[i].funken / BK.WERTE.funkenVoll), ft = (teil * 100).toFixed(1);
      if (fu.dataset.wert !== ft) { fu.dataset.wert = ft; fu.style.width = ft + '%'; fu.className = teil >= 1 ? 'voll' : ''; }
    }
    $('spezial-knopf').classList.toggle('bereit', BK.Spezial.bereit(spiel.kaempfer[0]));
    const zeit = spiel.modus === 'kampf' ? String(Math.ceil(spiel.zeitRest - 1e-6)) : '';
    if ($('uhr').textContent !== zeit) $('uhr').textContent = zeit;
  }

  function zeigeErgebnis() {
    const gewonnen = spiel.sieger === 0;
    if (gewonnen) merke('siege.' + spiel.kaempfer[0].art + '.' + spiel.stufe, siege(spiel.kaempfer[0].art, spiel.stufe) + 1);
    $('ergebnis-titel').textContent = gewonnen ? 'Gewonnen!' : 'Knapp verloren';
    $('ergebnis-stand').textContent = 'Runden ' + spiel.punkte[0] + ' : ' + spiel.punkte[1];
    ansage(''); $('ergebnis').hidden = false; $('ende-knopf').hidden = true;
    BK.Steuerung.stopp();
    // kurz warten, damit ein noch hämmernder Daumen nicht sofort weiterdrückt
    freiAb = Date.now() + 500;
  }

  function reagiere(e) {
    BK.Bild.ereignis(e, spiel.kaempfer);
    // Treffer und Gedeckt klingen nach dem, der trifft; alles andere nach dem eigenen Roboter
    BK.Ton.spiele(e.art2 && e.typ !== 'spezialTreffer' && e.typ !== 'spezialDaneben' ? e.typ + '-' + e.art2 : e.typ === 'spezialTreffer' ? 'treffer' : e.typ, BK.ROBOTER[e.art].ton);
    // Beim allerersten Mal mit voller Leiste: einmal erklären
    if (e.typ === 'spezialBereit' && e.wer === 0 && hole('spezialhinweis') !== 'gezeigt') { merke('spezialhinweis', 'gezeigt'); ansage('Spezial ist bereit!', 2); }
    if (e.anlauf) BK.Ton.spiele('anlauf', 1);
    if (e.typ === 'warnung') ansage(BK.GEFAHREN[e.art2].ruf, 1.3);
    else if (e.typ === 'zaehl') ansage(String(e.zahl));
    else if (e.typ === 'los') ansage('Los!', 0.7);
    else if (e.typ === 'runde') ansage('');
    else if (e.typ === 'rundenende') {
      const vorweg = spiel.zeitAbgelaufen ? 'Zeit! ' : '';
      ansage(vorweg + (e.sieger < 0 ? 'Gleichstand – nochmal!' : 'Runde für ' + nameVon(e.sieger) + '!'));
    } else if (e.typ === 'ende') zeigeErgebnis();
    else if (e.typ === 'richtig') uebungsText('Richtig!');
    else if (e.typ === 'nochmal') uebungsText('Fast! Halte den Pfeil ◀, wenn er ausholt.');
    else if (e.typ === 'uebungSchritt') uebungsText();
  }

  function bild(jetzt) {
    if (!spiel) return;
    rahmen = requestAnimationFrame(bild);
    const dt = zuletzt ? Math.min(0.1, (jetzt - zuletzt) / 1000) : 1 / 60;
    zuletzt = jetzt;
    if (hochkant() || document.hidden) return;
    ansageUhr += dt;
    if (ansageBis && ansageUhr >= ansageBis) ansage('');
    BK.Logik.takt(spiel, dt, BK.Steuerung.eingabe);
    const liste = spiel.ereignisse.splice(0);
    for (const e of liste) {
      if (e.typ === 'uebungFertig') { uebungVorbei(); return; }
      reagiere(e);
    }
    BK.Bild.zeichne(spiel, dt);
    anzeigen();
    if (spiel.modus === 'uebung') uebungsPuls();
  }

  // Auch als zweiter Finger (während ein Pfeil gedrückt ist), dann kommt kein "click"
  function tipp(el, tue) {
    el.addEventListener('click', tue);
    el.addEventListener('touchend', e => {
      const t = e.changedTouches[0], r = el.getBoundingClientRect();
      if (e.cancelable) e.preventDefault();
      if (t.clientX >= r.left && t.clientX <= r.right && t.clientY >= r.top && t.clientY <= r.bottom) tue();
    });
  }

  BK.Steuerung.init($('kampf'));
  zeigeWahl();
  $('start-knopf').addEventListener('click', starte);
  $('uebung-knopf').addEventListener('click', () => starteUebung(false));
  $('nochmal-knopf').addEventListener('click', () => { if (Date.now() >= freiAb) starteKampf(); });
  $('fertig-knopf').addEventListener('click', () => { if (Date.now() >= freiAb) beende(); });
  $('gegner-zurueck').addEventListener('click', () => zeige('start-schirm'));
  $('menue-knopf').addEventListener('click', () => { location.href = '../../index.html?v=6.0'; });
  tipp($('ende-knopf'), () => { if (spiel) beende(); });
  tipp($('weiter-knopf'), () => { if (spiel && spiel.modus === 'uebung') uebungVorbei(); });
  window.addEventListener('keydown', e => {
    if (e.code !== 'Escape') return;
    e.preventDefault();
    if (spiel) beende(); else if (!$('gegner-schirm').hidden) zeige('start-schirm'); else $('menue-knopf').click();
  });
  window.addEventListener('pointerdown', () => BK.Ton.wecken(), { capture: true });
  window.addEventListener('touchend', () => BK.Ton.wecken(), { capture: true });
  window.addEventListener('keydown', () => BK.Ton.wecken(), { capture: true });
  window.addEventListener('resize', pruefeLage);
  window.addEventListener('orientationchange', () => setTimeout(pruefeLage, 250));
  document.addEventListener('visibilitychange', () => { zuletzt = 0; });
  pruefeLage();

  // Für die Prüfungen
  vorab();
  window.BlechkrawallTest = { spiel: () => spiel, starte: starteKampf, uebung: starteUebung, beende: beende };
})();
