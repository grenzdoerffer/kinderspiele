// Hauptprogramm des Rennspiels: Start, Spielschleife, Anzeigen (Platz, Runde, Tempo, Sterne,
// Countdown, Ziel, Bilder pro Sekunde). Laedt ausser den eigenen Bildern (bilder.js, vor dem Start) nichts nach.
// Gespeichert (nur lokal) werden Steuerung, Lenkung, Landschaft und die Garage.

(function () {
  var T = Rennen.Technik, W = Rennen.Werkzeug;

  // Landschaft (wie die Welt aussieht) und Streckennummer (wo die Strasse langfuehrt). Mit "Los" gibt es eine neue
  // Nummer, "Nochmal" faehrt dieselbe Strecke. Aus der Nummer entsteht die ganze Strecke (strecke-zufall.js).
  var landschaft = null;                                  // folgt aus der Nummer (landschaften.js)
  var Z = Rennen.Zufallsstrecke;
  var platzNr = Rennen.Garage.gewaehlt();                 // gewaehlter Stellplatz der Garage
  var regeln = Rennen.Niveau.regeln(Rennen.Garage.platz(platzNr).niveau);
  // Landschaft waehlen (Startbild): Sommerwald, Winterberge, Wueste oder Zufall. Nur lokal gespeichert.
  var LAND_SCHLUESSEL = 'kinderspiele.rennen.landschaft';
  function landWahlLesen() {
    try { var w = localStorage.getItem(LAND_SCHLUESSEL); if (Rennen.LandschaftWahl.gueltig(w)) return w; } catch (e) {}
    return 'zufall';
  }
  var landWahl = landWahlLesen();
  var streckenNummer = Rennen.LandschaftWahl.nummerWuerfeln(undefined, landWahl);
  var daten = null, strecke = null;
  function streckeBauen(nummer) {
    streckenNummer = nummer;
    landschaft = Rennen.LandschaftWahl.fuer(nummer);
    daten = Rennen.Strecke.zusammen(Z.erzeuge(nummer, landschaft, Rennen.Daten.sommer), landschaft);
    strecke = Rennen.Strecke.bauen(daten, T);
    Rennen.Inhalte.setzen(strecke, daten, regeln);
    Rennen.StreckeGebaut = strecke;
  }
  streckeBauen(streckenNummer);
  var leinwand = document.getElementById('buehne');
  var zeichner = new Rennen.Zeichner(leinwand, strecke);

  var rennNummer = 0;
  var lauf = null;

  var elTempo = document.getElementById('tempo-zahl');
  var elPlatz = document.getElementById('platz');
  var elRunde = document.getElementById('runde');
  var elZeit = document.getElementById('zeit');
  var elMeldung = document.getElementById('meldung');
  var elLand = document.getElementById('landschaft-name');
  var elFps = document.getElementById('fps');
  var elSensor = document.getElementById('sensor');
  var elKontroll = document.getElementById('kontrollhinweis');
  var kontrollGezeigt = false;
  var elStart = document.getElementById('startschirm');
  var elDrehen = document.getElementById('drehen');
  var elZaehler = document.getElementById('zaehler');
  var elSterne = document.getElementById('sterne');
  var elPunkte = document.getElementById('sterne-punkte');
  var elSterneText = document.getElementById('sterne-text');
  var elZiel = document.getElementById('zielschirm');
  var punkte = [];

  var BILDBREITE = 1024;          // innere Zeichenbreite; die Hoehe folgt dem Bildschirm
  var laeuft = false;             // nach "Los"
  var quer = true;
  var letzteZeit = null;
  var groesseAlt = '';
  var meldungBis = 0;
  var elKunst = document.getElementById('kunst-meldung'), kunstBis = 0;
  var zielGezeigt = false;
  var zaehlerText = '';
  var haltenBis = 0;           // bis dahin steht "Halte das Gerät bequem" im Bild
  var haltenText = false;
  var radWinkel = null, gasAn = null, bremseAn = null;

  // Steuerung: 'tasten', 'lenkrad' oder 'kippen'. Die Wahl wird nur lokal auf dem Geraet gespeichert.
  var SCHLUESSEL = 'kinderspiele.rennen.steuerung';
  var NAMEN = { tasten: true, lenkrad: true, kippen: true };
  var HINWEISE = {
    tasten: 'Links unten lenken, rechts unten Gas und Bremse. Du kannst alles gleichzeitig drücken.',
    lenkrad: 'Dreh das Gerät wie ein Lenkrad. Gas und Bremse tippst du unten an: links Bremse, rechts Gas.',
    kippen: 'Dreh das Gerät wie ein Lenkrad. Oberkante vom Körper weg kippen gibt Gas, zu dir heran bremst.'
  };
  var gewaehlt = 'tasten';     // Wahl auf dem Startbild
  var modus = 'tasten';        // Steuerung im laufenden Rennen (kann auf Tasten zurueckfallen)
  var neigungMoeglich = false;
  var elStatus = document.getElementById('startstatus');
  var startet = false;         // zwischen Tipp auf eine Welt und Rennstart (Neigungs-Erlaubnis wird noch erfragt)
  var elHalte = document.getElementById('haltetext');
  var elRad = document.getElementById('lenkrad-bild');
  var elKippGas = document.getElementById('kipp-gas');
  var elKippBremse = document.getElementById('kipp-bremse');
  var raeder = document.querySelectorAll('.wahl');

  function wahlLesen() {
    try { var w = localStorage.getItem(SCHLUESSEL); if (NAMEN[w]) return w; } catch (e) {}
    return 'tasten';
  }
  function wahlSpeichern(w) { try { localStorage.setItem(SCHLUESSEL, w); } catch (e) {} }

  // Lenkung (Empfindlichkeit): ruhig, normal oder flott. Nur lokal gespeichert. Die Zahlen stehen in neigung-werte.js.
  var STUFEN_SCHLUESSEL = 'kinderspiele.rennen.lenkung';
  var stufenKnoepfe = document.querySelectorAll('.stufe');
  function stufeLesen() {
    try { var s = localStorage.getItem(STUFEN_SCHLUESSEL); if (Rennen.NeigungWerte.stufen[s]) return s; } catch (e) {}
    return 'normal';
  }
  function stufeWaehlen(name, speichern) {
    name = Rennen.NeigungWerte.setzeStufe(name);
    if (speichern) { try { localStorage.setItem(STUFEN_SCHLUESSEL, name); } catch (e) {} }
    for (var k = 0; k < stufenKnoepfe.length; k++)
      stufenKnoepfe[k].className = 'stufe' + (stufenKnoepfe[k].getAttribute('data-stufe') === name ? ' gewaehlt' : '');
  }
  stufeWaehlen(stufeLesen(), false);

  // Welten-Kacheln aus der Liste der Landschaften bauen (Reihenfolge wie in landschaften.js) plus "Zufall" als letzte Kachel.
  // Die Vorschau wird aus den Daten der Landschaft gezeichnet (vorschau.js). Ein Tipp auf eine Kachel startet das Rennen.
  var elWelten = document.getElementById('welten');
  var weltListe = Rennen.LandschaftWahl.reihenfolge.concat(['zufall']);
  var weltBilder = {};
  (function () {
    var k, b, c, n, pl;
    for (k = 0; k < weltListe.length; k++) {
      b = document.createElement('button');
      b.type = 'button';
      b.className = 'welt';
      b.setAttribute('data-land', weltListe[k]);
      c = document.createElement('canvas');
      c.width = Rennen.Vorschau.BREITE; c.height = Rennen.Vorschau.HOEHE;
      n = document.createElement('span');
      n.className = 'welt-name';
      n.textContent = weltListe[k] === 'zufall' ? 'Zufall' : Rennen.Landschaften[weltListe[k]].name;
      pl = document.createElement('i');
      pl.className = 'welt-play';
      b.appendChild(c); b.appendChild(n); b.appendChild(pl);
      elWelten.appendChild(b);
      weltBilder[weltListe[k]] = c;
    }
  })();
  // Vorschauen mit dem gewaehlten Auto neu zeichnen
  function weltenMalen() {
    var p = Rennen.Garage.platz(platzNr), k, c = document.getElementById('pille-auto-bild').getContext('2d');
    for (k = 0; k < weltListe.length; k++) {
      if (weltListe[k] === 'zufall') Rennen.Vorschau.zufall(weltBilder.zufall);
      else Rennen.Vorschau.welt(weltBilder[weltListe[k]], Rennen.Landschaften[weltListe[k]], p.form, p.farbe);
    }
    c.clearRect(0, 0, 128, 105);
    c.drawImage(Rennen.Objekte.autoBild(Rennen.Autos.FARBEN[p.farbe], false, p.form), 0, 0, 128, 105);
  }
  var STEUER_NAMEN = { tasten: 'Tasten', lenkrad: 'Lenkrad', kippen: 'Lenkrad + Kippen' };

  function wahlZeigen() {
    var k;
    for (k = 0; k < raeder.length; k++) {
      var m = raeder[k].getAttribute('data-modus');
      raeder[k].className = 'wahl' + (m === gewaehlt ? ' gewaehlt' : '');
      raeder[k].style.display = (m === 'tasten' || neigungMoeglich) ? '' : 'none';
    }
    document.getElementById('steuerhinweis').textContent = '';
    document.getElementById('pille-steuer-text').textContent = STEUER_NAMEN[gewaehlt];
    document.getElementById('steuerwahl').style.display = neigungMoeglich ? 'flex' : 'none';
    document.getElementById('lenkstufe').style.display = (neigungMoeglich && gewaehlt !== 'tasten') ? 'flex' : 'none';
    document.getElementById('drehsperre').style.display =
      (neigungMoeglich && gewaehlt !== 'tasten' && Rennen.Neigung.istIPad()) ? 'block' : 'none';
  }

  // Bilder pro Sekunde (nur Testanzeige)
  var fps = { anzahl: 0, seit: 0, laengster: 0, rechnen: 0, sichtbar: /[?&]messen\b/.test(location.search) };
  if (fps.sichtbar) elFps.classList.add('messen');   // Messzeile nur zum Prüfen: …/rennen/?messen

  var i;
  for (i = 0; i < regeln.turbo.sterne; i++) {
    var p = document.createElement('span');
    p.className = 'punkt';
    elPunkte.appendChild(p);
    punkte.push(p);
  }

  // Neues Rennen mit dem Auto und dem Niveau des gewaehlten Stellplatzes. Das Niveau aendert sich nur
  // zwischen den Rennen (nach dem Ziel), nie waehrend der Fahrt.
  function neuesRennen() {
    rennNummer++;
    var platz = Rennen.Garage.platz(platzNr);
    regeln = Rennen.Niveau.vorbereiten(strecke, daten, platz.niveau);
    Rennen.Regeln = regeln;
    lauf = Rennen.Rennlauf.neu(strecke, regeln, 1000 + rennNummer * 17, { form: platz.form, farbe: platz.farbe });
    zeichner.saltoVorbereiten(platz.farbe);     // Salto-Bilder in der Wagenfarbe, vor dem Countdown
    Rennen.Lauf = lauf;
    Rennen.Zustand = lauf.spieler;
    zielGezeigt = false;
    meldungBis = 0;
    elMeldung.className = '';
    kunstBis = 0;
    elKunst.className = '';
    Rennen.Eingabe.setzeSprung(false, false);
    elZiel.style.display = 'none';
  }

  function anzeigeAendern() {
    var breite = window.innerWidth, hoehe = window.innerHeight;
    quer = Rennen.Neigung.istQuer();   // dieselbe Regel wie in der Neigungssteuerung
    elDrehen.style.display = (quer || !laeuft) ? 'none' : 'flex';      // Auf dem Startbild darf das iPad auch hochkant stehen, das Rennen braucht Querformat
    if (!quer) Rennen.Eingabe.loslassen();
    var h = W.begrenze(Math.round(BILDBREITE * hoehe / breite), 420, 820);
    var schluessel = BILDBREITE + 'x' + h;
    if (schluessel !== groesseAlt) {
      groesseAlt = schluessel;
      zeichner.groesse(BILDBREITE, h);
    }
    zeichner.flach = hoehe < 500;     // Handy quer: Fahrzeuge kleiner (siehe fahrzeugMassPruefen)
  }

  function zeigeMeldung(text, sekunden, lang) {
    elMeldung.textContent = text;
    elMeldung.className = 'sichtbar' + (lang ? ' lang' : '');
    meldungBis = performance.now() + sekunden * 1000;
  }

  function ereignisseVerarbeiten() {
    var e = lauf.ereignisse, k, art;
    for (k = 0; k < e.length; k++) {
      art = e[k];
      if (art === 'turbo') zeigeMeldung('TURBO!', 1.2);
      else if (art === 'hart') zeigeMeldung('Autsch!', 0.9);
      else if (art === 'pfuetze') zeigeMeldung('Rutsch!', 0.8);
      else if (art === 'runde') zeigeMeldung('Letzte Runde!', 1.6);
      else if (art === 'kunst') {
        elKunst.textContent = Rennen.KunstBild.meldung(lauf.kunstMeldung);
        elKunst.className = 'sichtbar';
        kunstBis = performance.now() + 1400;
      }
    }
    e.length = 0;
  }

  function anzeigen(jetzt) {
    var sp = lauf.spieler, k, text, neuText;
    elTempo.textContent = Rennen.Fahren.tempoAnzeige(sp);
    elPlatz.textContent = 'Platz ' + Rennen.Rennlauf.platz(lauf) + ' von ' + (lauf.gegner.length + 1);
    elRunde.textContent = 'Runde ' + Math.max(1, sp.runde) + ' von ' + regeln.runden;
    elZeit.textContent = (lauf.phase === 'rennen' || lauf.phase === 'ziel') ? W.zeitText(lauf.zeit) : '';

    // Sterne bis zum Turbo
    var imTurbo = sp.turbo > 0;
    elSterne.className = imTurbo ? 'turbo' : '';
    for (k = 0; k < punkte.length; k++) punkte[k].className = (imTurbo || k < sp.sterne) ? 'punkt voll' : 'punkt';
    if (imTurbo) text = 'TURBO!';
    else {
      k = regeln.turbo.sterne - sp.sterne;
      text = k === 1 ? 'Noch 1 Stern bis Turbo' : 'Noch ' + k + ' Sterne bis Turbo';
    }
    if (elSterneText.textContent !== text) elSterneText.textContent = text;

    // Name der Landschaft waehrend des Countdowns
    var landName = lauf.phase === 'zaehlen' ? daten.landschaftName : '';
    if (elLand.textContent !== landName) elLand.textContent = landName;

    // Countdown und "Los!"
    var zahl = Rennen.Rennlauf.zahl(lauf);
    neuText = zahl > 0 ? String(zahl) : (lauf.losZeigen > 0 ? 'Los!' : '');
    if (neuText !== zaehlerText) {
      zaehlerText = neuText;
      elZaehler.textContent = neuText;
      elZaehler.className = neuText ? ('sichtbar' + (neuText === 'Los!' ? ' los' : '')) : '';
    }

    ereignisseVerarbeiten();
    if (meldungBis && jetzt > meldungBis) {
      meldungBis = 0;
      elMeldung.className = '';
    }

    if (kunstBis && jetzt > kunstBis) { kunstBis = 0; elKunst.className = ''; }

    neigungAnzeigen(jetzt);

    // Ziel
    if (lauf.phase === 'ziel' && !zielGezeigt) {
      zielGezeigt = true;
      var erg = lauf.ergebnis;
      document.getElementById('ziel-platz').textContent = 'Platz ' + erg.platz + ' von ' + (lauf.gegner.length + 1);
      document.getElementById('ziel-zeit').textContent = 'Zeit: ' + W.zeitText(erg.zeit);
      document.getElementById('ziel-sterne').textContent = 'Sterne: ' + erg.sterne;
      document.getElementById('ziel-strecke').textContent = 'Strecke ' + streckenNummer + ' \u00b7 ' + daten.landschaftName;
      elZiel.style.display = 'flex';
      Rennen.Eingabe.loslassen();
      // Das Rennen ist beendet: das Niveau fuer das naechste Rennen anpassen (abgebrochene Rennen kommen nie hierher)
      Rennen.Garage.rennenBeendet(platzNr, Rennen.Niveau.bewerten(lauf));
    }
  }

  // Haltetext, kleines Lenkrad und Gas/Bremse-Anzeige (nur bei Lenkrad und Kippen)
  function neigungAnzeigen(jetzt) {
    var E = Rennen.Eingabe;
    var sichtbar = modus !== 'tasten' && laeuft && (lauf.phase === 'zaehlen' || jetzt < haltenBis);
    if (sichtbar !== haltenText) {
      haltenText = sichtbar;
      elHalte.className = sichtbar ? 'sichtbar' : '';
    }
    if (modus === 'tasten') return;
    var wert = E.lenkAnalog !== null ? E.lenkAnalog : (E.rechts ? 1 : 0) - (E.links ? 1 : 0);
    var w = Math.round(wert * 80);
    if (w !== radWinkel) { radWinkel = w; elRad.setAttribute('transform', 'rotate(' + w + ')'); }
    if (E.gas !== gasAn) { gasAn = E.gas; elKippGas.className = E.gas ? 'an' : ''; }
    if (E.bremse !== bremseAn) { bremseAn = E.bremse; elKippBremse.className = E.bremse ? 'an' : ''; }
  }

  // Messzeile "Sensor" (nur Neigungs-Steuerungen, alle 250 ms). Antippen der Bilder/s-Zeile blendet beide aus.
  var sensorAlt = { zeit: 0, ereignisse: 0 };
  function z1(x) { return (typeof x === 'number' && isFinite(x)) ? x.toFixed(1) : '-'; }
  function sensorPruefen(jetzt) {
    if (modus === 'tasten' || !fps.sichtbar) { elSensor.style.display = 'none'; return; }
    if (jetzt - sensorAlt.zeit < 250) return;
    var N = Rennen.Neigung, m = N.messwerte();
    var pro = sensorAlt.zeit ? Math.round((N.ereignisse - sensorAlt.ereignisse) * 1000 / (jetzt - sensorAlt.zeit)) : 0;
    sensorAlt.zeit = jetzt; sensorAlt.ereignisse = N.ereignisse;
    elSensor.style.display = 'block';
    elSensor.textContent = 'Sensor: ' + (N.quelle === 'orientierung' ? 'orientierung' : (N.quelle === 'bewegung' ? 'bewegung' : 'keine')) +
      ' ' + pro + '/s, beta ' + z1(N.beta) + ', gamma ' + z1(N.gamma) +
      ', Bildwinkel ' + ((window.screen && window.screen.orientation) ? window.screen.orientation.angle : 'fehlt') +
      ', type ' + ((window.screen && window.screen.orientation) ? window.screen.orientation.type : 'fehlt') +
      ', window.orientation ' + (typeof window.orientation === 'number' ? window.orientation : 'fehlt') +
      ', quer ' + (N.istQuer() ? 'ja' : 'nein') + ', Querlage ' + (m.winkel === null ? '-' : m.winkel) +
      ', roh ' + (m.roh ? 'x ' + m.roh.x.toFixed(2) + ' y ' + m.roh.y.toFixed(2) + ' z ' + m.roh.z.toFixed(2) : '-') +
      ', inEbene ' + (N.inEbene === null ? '-' : N.inEbene.toFixed(2)) + ', halten ' + m.halten.toFixed(2) + ' s' +
      ', ref ' + (m.refGesetzt ? 'ja' : 'nein') + ', f.dreh ' + z1(m.dreh) + ', f.kipp ' + z1(m.kipp) +
      ', lenk ' + N.lenk.toFixed(2) + ', gas ' + (N.gas ? 'ja' : 'nein') + ', bremse ' + (N.bremse ? 'ja' : 'nein') +
      ', neutral: ' + N.grund;
  }

  function bildratePruefen(jetzt, dt) {
    fps.anzahl++;
    if (dt * 1000 > fps.laengster) fps.laengster = dt * 1000;
    if (jetzt - fps.seit >= 500) {
      if (fps.sichtbar) {
        elFps.textContent = Math.round(fps.anzahl * 1000 / (jetzt - fps.seit)) +
          ' Bilder/s, laengstes ' + Math.round(fps.laengster) + ' ms, Rechenzeit ' + fps.rechnen.toFixed(1) + ' ms' +
          (modus !== 'tasten' ? ', Drehen ' + Math.round(Rennen.Neigung.drehWinkel) + ' Grad, Kippen ' + Math.round(Rennen.Neigung.kippWinkel) + ' Grad' : '');
      }
      fps.anzahl = 0;
      fps.laengster = 0;
      fps.rechnen = 0;
      fps.seit = jetzt;
    }
  }

  function rahmen(jetzt) {
    requestAnimationFrame(rahmen);
    var beginn = performance.now();
    var dt = letzteZeit === null ? 0 : (jetzt - letzteZeit) / 1000;
    letzteZeit = jetzt;
    if (dt < 0) dt = 0;
    var echt = dt;
    if (dt > 0.1) dt = 0.1;   // nach einer Pause nicht aufholen
    // Neigung auslesen (im Countdown gilt die Haltung als Mitte), dann fahren. Im Hochformat pausiert alles.
    if (laeuft) Rennen.Eingabe.bild(dt, lauf.phase === 'zaehlen');
    if (laeuft && quer) Rennen.Rennlauf.aktualisiere(lauf, Rennen.Eingabe, dt);
    zeichner.zeichne(lauf.spieler, lauf);
    anzeigen(jetzt);
    var rechnen = performance.now() - beginn;
    if (rechnen > fps.rechnen) fps.rechnen = rechnen;
    bildratePruefen(jetzt, echt);
    sensorPruefen(jetzt);
  }

  // --- Garage und "Auto ändern" -----------------------------------------------------------
  var elGarage = document.getElementById('garage');
  var elAutoSchirm = document.getElementById('autoschirm');
  var elVorschau = document.getElementById('auto-vorschau');
  var elFormen = document.getElementById('formen');
  var elFarben = document.getElementById('farben');
  var elRueckfrage = document.getElementById('rueckfrage');
  var elRueckOk = document.getElementById('rueck-ok');
  var elRueckKnopf = document.getElementById('gegner-zurueck');
  var A = Rennen.Autos;

  function autoMalen(leinwand, form, farbe) {
    var c = leinwand.getContext('2d');
    c.clearRect(0, 0, leinwand.width, leinwand.height);
    c.drawImage(Rennen.Objekte.autoBild(A.FARBEN[farbe], false, form), 0, 0);
  }
  function kleineLeinwand() {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 210;
    return c;
  }

  function garageZeigen() {
    var k, knopf, c, p, t;
    elGarage.innerHTML = '';
    for (k = 0; k < Rennen.Garage.ANZAHL; k++) {
      p = Rennen.Garage.platz(k);
      knopf = document.createElement('button');
      knopf.type = 'button';
      knopf.className = 'platz' + (k === platzNr ? ' gewaehlt' : '');
      knopf.setAttribute('data-platz', String(k));
      c = kleineLeinwand();
      autoMalen(c, p.form, p.farbe);
      t = document.createElement('span');
      t.textContent = 'Platz ' + (k + 1);
      knopf.appendChild(c);
      knopf.appendChild(t);
      knopf.addEventListener('click', function () {
        platzNr = parseInt(this.getAttribute('data-platz'), 10);
        Rennen.Garage.waehle(platzNr);
        garageZeigen();
        neuesRennen();
      });
      elGarage.appendChild(knopf);
    }
  }

  function aendernZeigen() {
    var p = Rennen.Garage.platz(platzNr), k, knopf, c, t;
    autoMalen(elVorschau, p.form, p.farbe);
    elFormen.innerHTML = '';
    for (k = 0; k < A.FORMEN.length; k++) {
      knopf = document.createElement('button');
      knopf.type = 'button';
      knopf.className = 'form-knopf' + (A.FORMEN[k].id === p.form ? ' gewaehlt' : '');
      knopf.setAttribute('data-form', A.FORMEN[k].id);
      c = kleineLeinwand();
      autoMalen(c, A.FORMEN[k].id, p.farbe);
      t = document.createElement('span');
      t.textContent = A.FORMEN[k].name;
      knopf.appendChild(c);
      knopf.appendChild(t);
      knopf.addEventListener('click', function () {
        var q = Rennen.Garage.platz(platzNr);
        Rennen.Garage.aussehenAendern(platzNr, this.getAttribute('data-form'), q.farbe);
        aendernZeigen();
      });
      elFormen.appendChild(knopf);
    }
    elFarben.innerHTML = '';
    for (k = 0; k < A.WAHL_FARBEN; k++) {
      knopf = document.createElement('button');
      knopf.type = 'button';
      knopf.className = 'farb-knopf' + (k === p.farbe ? ' gewaehlt' : '');
      knopf.setAttribute('data-farbe', String(k));
      knopf.setAttribute('aria-label', A.FARBEN[k].name);
      knopf.style.background = 'linear-gradient(' + A.FARBEN[k].oben + ',' + A.FARBEN[k].unten + ')';
      knopf.addEventListener('click', function () {
        var q = Rennen.Garage.platz(platzNr);
        Rennen.Garage.aussehenAendern(platzNr, q.form, parseInt(this.getAttribute('data-farbe'), 10));
        aendernZeigen();
      });
      elFarben.appendChild(knopf);
    }
  }

  function rueckfrageZu() {
    elRueckfrage.className = '';
    elRueckKnopf.style.display = '';
  }

  document.getElementById('auto-aendern').addEventListener('click', function () {
    rueckfrageZu();
    elRueckOk.className = '';
    aendernZeigen();
    elAutoSchirm.style.display = 'flex';
  });
  document.getElementById('auto-fertig').addEventListener('click', function () {
    elAutoSchirm.style.display = 'none';
    garageZeigen();
    neuesRennen();
  });
  elRueckKnopf.addEventListener('click', function () {
    elRueckKnopf.style.display = 'none';
    elRueckfrage.className = 'sichtbar';
  });
  document.getElementById('rueck-nein').addEventListener('click', rueckfrageZu);
  document.getElementById('rueck-ja').addEventListener('click', function () {
    Rennen.Garage.niveauZuruecksetzen(platzNr);
    rueckfrageZu();
    elRueckOk.className = 'sichtbar';
  });

  // --- Ladebalken: alle Bilder der Welt fertig haben, bevor Countdown und Rennen beginnen ----------
  var elLade = document.getElementById('ladeschirm');
  var elLadeZahl = document.getElementById('lade-zahl');
  var elLadeBalken = document.getElementById('lade-balken');
  var ladeNummer = 0;   // wird beim Abbrechen weitergezaehlt, damit ein alter Ladevorgang nichts mehr startet
  function weltLaden(nummer, weiter) {
    var meine = ++ladeNummer, da = false;
    var pfade = Rennen.Bilder.pfade(Rennen.LandschaftWahl.fuer(nummer));
    Rennen.Bilder.laden(pfade, function (n, gesamt) {
      if (meine !== ladeNummer) return;
      elLadeZahl.textContent = 'Bild ' + n + ' von ' + gesamt;
      elLadeBalken.style.width = Math.round(100 * n / gesamt) + '%';
    }, function () {
      da = true;
      if (meine !== ladeNummer) return;
      elLade.style.display = 'none';
      weiter();
    });
    if (!da) elLade.style.display = 'flex';
  }
  document.getElementById('lade-zurueck').addEventListener('click', function (ev) {
    ladeNummer++;
    startet = false;
    elLade.style.display = 'none';
    zumStartbild(ev);
  });
  // Nach dem Bauen der Strecke: Bilder der Objekte bereitlegen (vor dem Countdown)
  function streckeZeigen(nummer) {
    streckeBauen(nummer);
    zeichner.streckeSetzen(strecke);
    zeichner.vorwaermen();
  }

  // Start: Bei Lenkrad und Kippen wird hier (direkt nach der Beruehrung) die Erlaubnis erfragt.
  function losgehen(wirklich, hinweis, nummer) {
    modus = wirklich;
    Rennen.Eingabe.setzeModus(modus);
    // Neue Strecke bei jedem "Los". Die Landschaft folgt aus der Nummer: bei fester Wahl passt sie immer, bei Zufall nach Moeglichkeit eine andere als zuvor.
    streckeZeigen(nummer);
    neuesRennen();
    elStart.style.display = 'none';
    startet = false;
    elStatus.textContent = '';
    laeuft = true;
    anzeigeAendern();
    letzteZeit = null;
    if (hinweis) zeigeMeldung(hinweis, 5, true);
    if (modus !== 'tasten') {
      querlageHalten();
      if (!kontrollGezeigt) { kontrollGezeigt = true; elKontroll.style.display = 'flex'; }   // Hinweis nur einmal
    }
    Rennen.Eingabe.loslassen();
    Rennen.Rennlauf.starten(lauf);
  }

  // "Zurück" aus dem laufenden Rennen oder aus dem Ergebnis: zum Startbild, ohne Neuladen.
  // Ein abgebrochenes Rennen wird nicht gewertet (rennenBeendet wird nur im Ziel aufgerufen).
  function zumStartbild(ev) {
    ev.preventDefault();          // nicht dem Link zur Startseite folgen
    laeuft = false;
    modus = 'tasten';
    Rennen.Eingabe.setzeModus(modus);
    Rennen.Eingabe.bild(0, false);   // Werte der Neigungssteuerung leeren
    Rennen.Neigung.anhalten();
    neuesRennen();
    letzteZeit = null;
    haltenBis = 0;
    elKontroll.style.display = 'none';
    elStatus.textContent = '';
    elStart.style.display = '';
    garageZeigen();
    wahlZeigen();
    weltenMalen();
    anzeigeAendern();
  }
  document.getElementById('zurueck').addEventListener('click', zumStartbild);
  document.getElementById('ziel-zurueck').addEventListener('click', zumStartbild);

  // Wo der Browser es erlaubt (Android), Querformat festhalten. Auf dem iPad geht das nicht.
  function querlageHalten() {
    try {
      if (Rennen.Neigung.istIOS()) return;
      var o = screen.orientation;
      if (!o || !o.lock) return;
      var de = document.documentElement;
      var vollbild = de.requestFullscreen ? de.requestFullscreen() : null;
      Promise.resolve(vollbild).then(function () { return o.lock('landscape'); }).catch(function () {});
    } catch (e) {}
  }

  // Tipp auf eine Welt: Das ist die Beruehrung, die iOS fuer Ton und Neigungssensor verlangt. Bei Kippen wird die Erlaubnis
  // deshalb sofort im Tipp erfragt (anfragen() unten), danach startet das Rennen.
  function weltTippen(land) {
    var wunsch = gewaehlt;
    if (startet) return;
    landWahl = land;
    try { localStorage.setItem(LAND_SCHLUESSEL, landWahl); } catch (e) {}
    startet = true;
    var nummer = Rennen.LandschaftWahl.nummerWuerfeln(streckenNummer, landWahl);
    // Die Erlaubnis muss direkt im Tipp erfragt werden, deshalb vor dem Laden
    var erlaubnis = (wunsch === 'tasten' || !neigungMoeglich) ? null : Rennen.Neigung.anfragen();
    if (erlaubnis) elStatus.textContent = 'Einen Moment ...';
    var meine = ladeNummer + 1;
    weltLaden(nummer, function () {
      if (!erlaubnis) { losgehen('tasten', undefined, nummer); return; }
      erlaubnis.then(function (erg) {
        if (meine !== ladeNummer) return;   // inzwischen abgebrochen
        if (erg.ok) { losgehen(wunsch, undefined, nummer); return; }
        wahlSpeichern('tasten'); gewaehlt = 'tasten'; wahlZeigen();
        var text = erg.grund === 'abgelehnt'
          ? 'Das Gerät darf nicht neigen. Du fährst mit den Tasten.'
          : 'Das Gerät meldet keine Neigung. Du fährst mit den Tasten.';
        losgehen('tasten', text, nummer);
      });
    });
  }
  (function () {
    var knoepfe = elWelten.querySelectorAll('.welt'), k;
    // Nur ein kurzes Antippen startet: Wer den Finger bewegt (Wischen) oder lange liegen laesst, loest nichts aus.
    var finger = null, gewischt = false;
    elWelten.addEventListener('touchstart', function (ev) {
      var t = ev.touches[0];
      finger = { x: t.clientX, y: t.clientY, seit: performance.now() };
      gewischt = ev.touches.length > 1;
    }, { passive: true });
    elWelten.addEventListener('touchend', function (ev) {
      var t = ev.changedTouches[0];
      if (finger && (Math.abs(t.clientX - finger.x) > 12 || Math.abs(t.clientY - finger.y) > 12 || performance.now() - finger.seit > 800)) gewischt = true;
    }, { passive: true });
    for (k = 0; k < knoepfe.length; k++) knoepfe[k].addEventListener('click', function () {
      var nein = gewischt;
      gewischt = false;
      if (!nein) weltTippen(this.getAttribute('data-land'));
    });
  })();

  // Weicher Verlauf am unteren Rand, solange in einem Menue unten noch etwas kommt (sichtbar nur auf dem Handy, siehe rennen.css)
  var wischMenues = [elStart, elWelten, document.getElementById('einstellfenster'), document.getElementById('autoschirm')];
  function mehrZeigen() {
    var k, m;
    for (k = 0; k < wischMenues.length; k++) {
      m = wischMenues[k];
      m.classList.toggle('mehr', m.scrollHeight - m.clientHeight - m.scrollTop > 6);
    }
  }
  function mehrSpaeter() { requestAnimationFrame(mehrZeigen); }
  document.addEventListener('scroll', mehrZeigen, true);
  document.addEventListener('click', mehrSpaeter);
  window.addEventListener('resize', mehrSpaeter);
  mehrSpaeter();

  // Fenster "Auto und Steuerung"
  var elEin = document.getElementById('einstellfenster');
  function einZeigen(an) {
    elEin.style.display = an ? 'flex' : 'none';
    if (an) { garageZeigen(); wahlZeigen(); }
    else weltenMalen();
  }
  document.getElementById('pille-auto').addEventListener('click', function () { einZeigen(true); });
  document.getElementById('pille-steuer').addEventListener('click', function () { einZeigen(true); });
  document.getElementById('ein-fertig').addEventListener('click', function () { einZeigen(false); });

  for (i = 0; i < stufenKnoepfe.length; i++) {
    stufenKnoepfe[i].addEventListener('click', function () {
      stufeWaehlen(this.getAttribute('data-stufe'), true);
    });
  }

  for (i = 0; i < raeder.length; i++) {
    raeder[i].addEventListener('click', function () {
      gewaehlt = this.getAttribute('data-modus');
      wahlSpeichern(gewaehlt);
      elStatus.textContent = '';
      wahlZeigen();
    });
  }

  document.getElementById('mitte').addEventListener('click', function () {
    Rennen.Neigung.ausrichten();
    elHalte.className = 'sichtbar';
    haltenBis = performance.now() + Rennen.NeigungWerte.mitteKnopfSekunden * 1000 + 300;
  });

  // Nochmal: sauber von vorne
  document.getElementById('nochmal').addEventListener('click', function () {
    neuesRennen();
    letzteZeit = null;
    Rennen.Eingabe.loslassen();
    Rennen.Rennlauf.starten(lauf);
  });

  // Neue Strecke: würfelt eine neue Nummer und startet sofort das Rennen (gleiche Garage, gleicher Platz, gleiches Niveau, kein Startbild)
  document.getElementById('neue-strecke').addEventListener('click', function () {
    if (startet) return;
    startet = true;
    var nummer = Rennen.LandschaftWahl.nummerWuerfeln(streckenNummer, landWahl);
    weltLaden(nummer, function () {
      startet = false;
      streckeZeigen(nummer);
      neuesRennen();
      letzteZeit = null;
      Rennen.Eingabe.loslassen();
      Rennen.Rennlauf.starten(lauf);
    });
  });

  document.getElementById('kontroll-ok').addEventListener('click', function () { elKontroll.style.display = 'none'; });

  elFps.addEventListener('click', function () {
    fps.sichtbar = !fps.sichtbar;
    elFps.className = fps.sichtbar ? 'messen' : 'messen aus';
    if (!fps.sichtbar) elSensor.style.display = 'none';
    if (!fps.sichtbar) elFps.textContent = 'Bilder/s';
  });

  window.addEventListener('resize', anzeigeAendern);
  window.addEventListener('orientationchange', function () { setTimeout(anzeigeAendern, 150); });
  document.addEventListener('visibilitychange', function () {
    letzteZeit = null;
    // Nach einem App-Wechsel: Sensor neu anschliessen, Haltung neu als Mitte nehmen
    if (!document.hidden && laeuft && modus !== 'tasten') {
      Rennen.Neigung.neuVerbinden();
      haltenBis = performance.now() + Rennen.NeigungWerte.ausrichtenSekunden * 1000 + 300;
    }
  });

  gewaehlt = wahlLesen();
  Rennen.Neigung.pruefen(function (ja) {
    neigungMoeglich = ja;
    if (!ja) gewaehlt = 'tasten';     // gespeicherte Wahl bleibt erhalten
    wahlZeigen();
  });
  wahlZeigen();

  garageZeigen();
  weltenMalen();
  neuesRennen();
  // Nur die Bilder fuer die Kacheln vorladen; danach neu malen. Die Welten laden ihre Bilder erst beim Start (weltLaden).
  Rennen.Bilder.laden(Rennen.Bilder.vorschauPfade(Rennen.Landschaften), null, function () {
    weltenMalen();
    if (!laeuft) zeichner.neuAufbauen();
  });
  Rennen.Eingabe.start();
  anzeigeAendern();
  requestAnimationFrame(rahmen);

  // Fuer Pruefungen im Browser (Entwicklerwerkzeuge)
  Rennen.ZeichnerObjekt = zeichner;
  Rennen.Regeln = regeln;
})();
