// Testseite der Verbindungsprobe: Bildschirme, Zifferntasten, Punkt ziehen, Messen. Alles bleibt auf dem Gerät.
'use strict';
(() => {
  const TEXTE = {
    vermittlung: 'Die Vermittlung ist nicht erreichbar.',
    code: 'Diesen Code gibt es nicht oder er ist abgelaufen.',
    gesperrt: 'Zu viele falsche Codes. Bitte 10 Minuten warten.',
    direkt: 'Code gefunden, aber die Geräte erreichen sich nicht direkt.',
    verloren: 'Verbindung verloren.',
  };
  const MESSDAUER = 30000, NACHLAUF = 1000, TAKT = 1000 / 30;
  const $ = id => document.getElementById(id);
  const SCHIRME = ['start-schirm', 'code-schirm', 'eingabe-schirm', 'spiel-schirm'];

  let v = null, schirm = 'start-schirm', eingabe = '', suche = false, codeUhr = 0;

  function zeige(id) {
    schirm = id;
    for (const s of SCHIRME) $(s).hidden = s !== id;
  }
  function melde(text, id) { $(id || schirm).querySelector('.meldung').textContent = text; }

  function schluss() {
    if (v) v.schliessen();
    v = null;
    suche = false;
    clearInterval(codeUhr);
    spielEnde();
  }
  function zumStart() {
    schluss();
    zeige('start-schirm');
  }

  function neueVerbindung() {
    schluss();
    const meine = Verbindung.neu({
      beiCode: (code, sekunden) => {
        if (v !== meine) return;
        $('code-zahl').textContent = code;
        const ende = Date.now() + sekunden * 1000;
        const zeit = () => {
          const rest = Math.max(0, Math.ceil((ende - Date.now()) / 1000));
          $('code-text').textContent = 'Gib ihn auf dem anderen Gerät ein. Noch ' + Math.floor(rest / 60) + ':' + String(rest % 60).padStart(2, '0');
        };
        zeit();
        codeUhr = setInterval(zeit, 500);
      },
      beiVerbunden: rolle => { if (v === meine) spielStart(rolle); },
      beiNachricht: m => { if (v === meine) nachricht(m); },
      beiFehler: art => {
        if (v !== meine) return;
        suche = false;
        clearInterval(codeUhr);
        if (schirm === 'spiel-schirm') {
          spielStopp();
          $('stand').textContent = '';
          $('messen-knopf').disabled = true;
        } else if (schirm === 'code-schirm') {
          $('code-zahl').textContent = '';
          $('code-text').textContent = '';
          $('neu-knopf').hidden = false;
        } else {
          eingabe = '';
          zeigeEingabe();
        }
        melde(TEXTE[art]);
        einzelZeigen();
      },
    });
    v = meine;
    return meine;
  }

  // ---------- Code erstellen ----------
  function erstellen() {
    const meine = neueVerbindung();
    zeige('code-schirm');
    melde('');
    $('neu-knopf').hidden = true;
    $('code-zahl').textContent = '····';
    $('code-text').textContent = 'Einen Moment …';
    meine.einladen();
  }

  // ---------- Code eingeben ----------
  function zeigeEingabe() {
    $('eingabe-zahl').textContent = (eingabe + '····').slice(0, 4);
    $('verbinden-knopf').disabled = eingabe.length !== 4 || suche;
  }
  function eingeben() {
    schluss();
    eingabe = '';
    zeige('eingabe-schirm');
    melde('');
    zeigeEingabe();
  }
  function taste(t) {
    if (suche) return;
    if (t === 'weg') eingabe = eingabe.slice(0, -1);
    else if (eingabe.length < 4) eingabe += t;
    melde('');
    zeigeEingabe();
  }
  function verbinden() {
    if (eingabe.length !== 4 || suche) return;
    const meine = neueVerbindung();
    suche = true;
    zeigeEingabe();
    melde('');
    $('verbinden-knopf').textContent = 'Verbinde …';
    meine.beitreten(eingabe);
  }

  for (const t of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'weg']) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.t = t;
    b.textContent = t === 'weg' ? '⌫' : t;
    if (t === 'weg') b.setAttribute('aria-label', 'Löschen');
    b.addEventListener('click', () => taste(t));
    $('tasten').appendChild(b);
  }

  // ---------- Punkt ----------
  // Lage als Anteil am quadratischen Feld, damit sie auf jedem Gerät passt. Wer zuletzt anfasst, führt:
  // "griff" zählt die Berührungen, die höhere Zahl gewinnt (bei Gleichstand das erste Gerät).
  let rolle = '', x = 0.5, y = 0.5, griff = 0, fuehre = false, finger = null;
  let nr = 0, letzteNr = -1, sendeUhr = 0, messung = null;

  function zeichne() {
    $('punkt').style.left = x * 100 + '%';
    $('punkt').style.top = y * 100 + '%';
  }
  function ziehe(e) {
    const r = $('feld').getBoundingClientRect();
    x = Math.min(1, Math.max(0, (e.clientX - r.left - 3) / (r.width - 6)));
    y = Math.min(1, Math.max(0, (e.clientY - r.top - 3) / (r.height - 6)));
    zeichne();
  }
  $('feld').addEventListener('pointerdown', e => {
    if (!sendeUhr) return;
    e.preventDefault();
    finger = e.pointerId;
    try { $('feld').setPointerCapture(finger); } catch (f) { /* ohne Fang geht es auch */ }
    griff++;
    fuehre = true;
    ziehe(e);
  });
  $('feld').addEventListener('pointermove', e => { if (e.pointerId === finger && fuehre) ziehe(e); });
  for (const art of ['pointerup', 'pointercancel']) $('feld').addEventListener(art, e => { if (e.pointerId === finger) finger = null; });

  function spielStart(r) {
    clearInterval(codeUhr);
    suche = false;
    rolle = r;
    x = y = 0.5; griff = 0; fuehre = false; finger = null; nr = 0; letzteNr = -1;
    zeige('spiel-schirm');
    melde('');
    $('stand').textContent = 'Verbunden. Zieh den Punkt.';
    $('ergebnis').hidden = true;
    $('messen-knopf').disabled = false;
    $('messen-knopf').textContent = 'Messen';
    zeichne();
    sendeUhr = setInterval(sende, TAKT);
    einzelZeigen();
  }
  function spielStopp() {
    clearInterval(sendeUhr);
    sendeUhr = 0;
    if (messung) { clearTimeout(messung.uhr); clearInterval(messung.anzeige); messung = null; }
    $('messen-knopf').textContent = 'Messen';
  }
  function spielEnde() {
    spielStopp();
    $('verbinden-knopf').textContent = 'Verbinden';
  }

  function sende() {
    if (!v) return;
    const jetzt = performance.now();
    if (messung && jetzt < messung.ende) messung.gesendet.set(nr, jetzt);
    v.senden({ s: nr++, x, y, g: griff, f: fuehre });
  }

  function nachricht(m) {
    if (m.messen) return messStart();
    if ('r' in m) {                                   // Echo auf eine eigene Nachricht
      if (messung && messung.gesendet.has(m.r)) {
        messung.zeiten.push(performance.now() - messung.gesendet.get(m.r));
        messung.gesendet.delete(m.r);
      }
      return;
    }
    v.senden({ r: m.s });
    if (messung) {
      const jetzt = performance.now();
      if (jetzt < messung.ende) messung.ankunft.push([jetzt, m.s]);
    }
    if (m.s <= letzteNr) return;                      // veraltet, der Punkt geht nicht zurück
    letzteNr = m.s;
    // Nur wer selbst führt ("f"), kann die Führung übernehmen. Gleiche Zahl: beide haben gleichzeitig angefasst.
    if (m.f && (m.g > griff || (m.g === griff && rolle === 'zweites'))) fuehre = false;
    griff = Math.max(griff, m.g);
    if (m.f && !fuehre && m.g === griff) { x = m.x; y = m.y; zeichne(); }
  }

  // ---------- Messen ----------
  function messStart() {
    if (messung || !sendeUhr) return;
    const start = performance.now();
    messung = { start, ende: start + MESSDAUER, gesendet: new Map(), zeiten: [], ankunft: [], uhr: 0, anzeige: 0 };
    $('ergebnis').hidden = true;
    $('messen-knopf').disabled = true;
    const zeige1 = () => { $('messen-knopf').textContent = 'Messe … ' + Math.max(0, Math.ceil((messung.ende - performance.now()) / 1000)) + ' s'; };
    zeige1();
    messung.anzeige = setInterval(zeige1, 250);
    messung.uhr = setTimeout(messEnde, MESSDAUER + NACHLAUF);
  }

  function messEnde() {
    const m = messung;
    messung = null;
    clearInterval(m.anzeige);
    $('messen-knopf').disabled = false;
    $('messen-knopf').textContent = 'Messen';
    zeigeErgebnis(werte(m));
  }

  function werte(m) {
    const z = m.zeiten.sort((a, b) => a - b), n = z.length;
    const mitte = n ? (z[Math.floor((n - 1) / 2)] + z[Math.floor(n / 2)]) / 2 : null;
    const p95 = n ? z[Math.ceil(n * 0.95) - 1] : null;
    let luecke = 0, vorher = m.start, erste = Infinity, letzte = -Infinity;
    const da = new Set();
    for (const [t, s] of m.ankunft) {
      luecke = Math.max(luecke, t - vorher);
      vorher = t;
      da.add(s);
      erste = Math.min(erste, s);
      letzte = Math.max(letzte, s);
    }
    luecke = Math.max(luecke, m.ende - vorher);
    const verloren = da.size ? (1 - da.size / (letzte - erste + 1)) * 100 : 100;
    const urteil = mitte !== null && mitte <= 60 && luecke <= 250 ? 'Gut'
      : mitte !== null && mitte <= 150 && luecke <= 500 ? 'Geht noch' : 'Zu langsam';
    return { mitte, p95, luecke, verloren, urteil };
  }

  function zeigeErgebnis(e) {
    const ms = w => w === null ? '–' : Math.round(w) + ' ms';
    $('ergebnis').innerHTML = '<strong></strong><table><tbody></tbody></table>';
    $('ergebnis').querySelector('strong').textContent = e.urteil;
    for (const [name, wert] of [
      ['Hin und zurück, mittel', ms(e.mitte)],
      ['95 % liegen unter', ms(e.p95)],
      ['Längste Lücke', ms(e.luecke)],
      ['Verlorene Nachrichten', e.verloren.toFixed(1).replace('.', ',') + ' %'],
    ]) {
      const zeile = $('ergebnis').querySelector('tbody').insertRow();
      zeile.insertCell().textContent = name;
      zeile.insertCell().textContent = wert;
    }
    $('ergebnis').hidden = false;
    $('ergebnis').scrollIntoView({ block: 'nearest' });
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden || !messung) return;
    clearTimeout(messung.uhr);
    clearInterval(messung.anzeige);
    messung = null;
    $('messen-knopf').disabled = false;
    $('messen-knopf').textContent = 'Messen';
    melde('Messung abgebrochen: Die Seite war im Hintergrund.', 'spiel-schirm');
  });

  // ---------- Einzelheiten ----------
  function browser() {
    const u = navigator.userAgent;
    const geraet = /iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) ? 'iPad'
      : /iPhone/.test(u) ? 'iPhone' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Macintosh/.test(u) ? 'Mac' : 'anderes';
    const t = u.match(/(Edg|EdgA|EdgiOS|SamsungBrowser|CriOS|FxiOS|Firefox|Chrome)\/(\d+)/) || u.match(/(Version)\/([\d.]+)/);
    const namen = { Edg: 'Edge', EdgA: 'Edge', EdgiOS: 'Edge', SamsungBrowser: 'Samsung Internet', CriOS: 'Chrome', FxiOS: 'Firefox', Version: 'Safari' };
    return (t ? (namen[t[1]] || t[1]) + ' ' + t[2] : 'Safari (als App)') + ', ' + geraet;
  }
  const alsApp = () => navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  let einzelText = '';
  function einzelZeigen() {
    if (!$('einzelheiten').open) return;
    const d = v ? v.einzelheiten() : null;
    const adr = a => a.anzahl ? a.anzahl + ': ' + a.arten.join('; ') : '0';
    const zeilen = [['Browser', browser()], ['Geöffnet als', alsApp() ? 'App' : 'Browserfenster']];
    if (d) zeilen.push(['Eigene Adressen', adr(d.eigene)], ['Adressen des anderen Geräts', adr(d.andere)],
      ['Verbindung', d.verbindung + ' (ICE: ' + d.ice + ', Kanäle: ' + d.kanaele + ')']);
    else zeilen.push(['Verbindung', 'noch keine']);
    const neu = JSON.stringify(zeilen);
    if (neu === einzelText) return;
    einzelText = neu;
    $('einzel-liste').textContent = '';
    for (const [name, wert] of zeilen) {
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = name;
      dd.textContent = wert;
      $('einzel-liste').append(dt, dd);
    }
  }
  $('einzelheiten').addEventListener('toggle', einzelZeigen);
  setInterval(einzelZeigen, 500);

  // ---------- Knöpfe und Tastatur ----------
  $('erstellen-knopf').addEventListener('click', erstellen);
  $('neu-knopf').addEventListener('click', erstellen);
  $('eingeben-knopf').addEventListener('click', eingeben);
  $('verbinden-knopf').addEventListener('click', verbinden);
  $('messen-knopf').addEventListener('click', () => {
    if (!v || messung) return;
    melde('');
    v.sendenSicher({ messen: 1 });
    messStart();
  });
  document.querySelectorAll('button.zurueck-knopf').forEach(k => k.addEventListener('click', zumStart));
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape' && schirm !== 'start-schirm') return zumStart();
    if (schirm !== 'eingabe-schirm') return;
    if (/^[0-9]$/.test(e.key)) taste(e.key);
    else if (e.key === 'Backspace') taste('weg');
    else if (e.key === 'Enter') { e.preventDefault(); verbinden(); }
  });
  // Seite wird verlassen: Code auf der Vermittlung gleich löschen.
  window.addEventListener('pagehide', () => { if (v) zumStart(); });
})();
