(function () {
  'use strict';
  var ANHANG = '?v=1.1';
  var SPEICHER = 'kinderspiele.modenschau.looks';
  var HOECHSTENS = 30;
  var GRUPPEN = [['frisur', 'Frisur'], ['oberteil', 'Oberteil'], ['unterteil', 'Unterteil'], ['kleid', 'Kleid'], ['schuhe', 'Schuhe']];
  // Ausschnitt der Vorschaubilder je Gruppe: x, y, Breite, Höhe im Bild 864 x 1152
  var AUSSCHNITT = {
    frisur: [327, 74, 212, 296], oberteil: [176, 214, 512, 410], unterteil: [272, 455, 320, 575],
    kleid: [70, 236, 724, 856], schuhe: [334, 985, 196, 130]
  };
  var STAERKEN = ['zart', 'mittel', 'kräftig'];
  var ARTEN = ['lippen', 'lid', 'rouge'];

  function $(id) { return document.getElementById(id); }
  function alle(q) { return Array.prototype.slice.call(document.querySelectorAll(q)); }
  function neu(tag, klasse, text) {
    var e = document.createElement(tag);
    if (klasse) e.className = klasse;
    if (text) e.textContent = text;
    if (tag === 'button') e.type = 'button';
    return e;
  }

  // ---------- Zustand ----------
  function leer() {
    return { frisur: null, oberteil: null, unterteil: null, kleid: null, schuhe: null,
      lippen: { farbe: null, staerke: 1 }, lid: { farbe: null, staerke: 1 }, rouge: { farbe: null, staerke: 1 } };
  }
  function kopie(z) { return JSON.parse(JSON.stringify(z)); }
  function gibtTeil(gruppe, datei) { return TEILE.some(function (t) { return t[0] === gruppe && t[2] === datei; }); }
  // Gespeichertes prüfen: Unbekanntes wird zu "ohne".
  function pruefen(roh) {
    var z = leer();
    if (!roh) return z;
    GRUPPEN.forEach(function (g) { if (gibtTeil(g[0], roh[g[0]])) z[g[0]] = roh[g[0]]; });
    if (z.kleid) z.oberteil = z.unterteil = null;
    ARTEN.forEach(function (a) {
      var w = roh[a];
      if (!w) return;
      if (SCHMINKE.farbe(a, w.farbe)) z[a].farbe = w.farbe;
      if (w.staerke === 0 || w.staerke === 1 || w.staerke === 2) z[a].staerke = w.staerke;
    });
    return z;
  }

  var look = leer(), verlauf = [];
  var bereich = 'schminken', gruppe = 'frisur', art = 'lippen';

  function aendern(tun) {
    var vorher = JSON.stringify(look);
    tun(look);
    if (JSON.stringify(look) === vorher) return;
    verlauf.push(vorher);
    if (verlauf.length > 200) verlauf.shift();
    zeigen();
  }

  // ---------- Bilder ----------
  var bilder = {};
  function laden(fertig) {
    var namen = ['koerper.webp', 'gesicht.webp', GRUND.oberteil, GRUND.unterteil, GRUND.schuhe]
      .concat(TEILE.map(function (t) { return t[2]; }));
    var offen = namen.length, fehler = false;
    namen.forEach(function (n) {
      var b = new Image();
      b.onload = function () { if (--offen === 0 && !fehler) fertig(); };
      b.onerror = function () { fehler = true; $('zu-gestalten').textContent = 'Bitte neu laden'; };
      b.src = 'bilder/' + n + ANHANG;
      bilder[n] = b;
    });
  }

  var blatt = document.createElement('canvas');
  blatt.width = 864; blatt.height = 1152;

  // Ganze Figur in Originalgröße auf das Hilfsblatt
  function zusammensetzen(z) {
    var g = blatt.getContext('2d');
    g.clearRect(0, 0, 864, 1152);
    function lage(n) { g.drawImage(bilder[n], 0, 0); }
    lage('koerper.webp');
    SCHMINKE.malen(g, z, SCHMINKE.KLEIN);
    lage(z.schuhe || (z.kleid ? GRUND.schuheZumKleid : GRUND.schuhe));
    if (z.kleid) {
      lage(z.kleid);
    } else {
      if (z.unterteil) lage(z.unterteil);
      else if (!z.oberteil) lage(GRUND.unterteil);
      else {
        // Die graue Hose sitzt tief. Unter Jacken nur den oberen Teil bis zur Taille strecken,
        // damit keine Lücke bleibt; die Beine bleiben unverändert.
        g.save();
        g.beginPath(); // oben schmal wie die Taille, damit neben der Jacke nichts hervorschaut
        g.moveTo(368, 500); g.lineTo(496, 500); g.lineTo(506, 535); g.lineTo(545, 548); g.lineTo(545, 640);
        g.lineTo(320, 640); g.lineTo(320, 548); g.lineTo(358, 535); g.closePath(); g.clip();
        g.drawImage(bilder[GRUND.unterteil], 0, 558, 864, 82, 0, 500, 864, 140);
        g.restore();
        g.drawImage(bilder[GRUND.unterteil], 0, 640, 864, 380, 0, 640, 864, 380);
      }
      lage(z.oberteil || GRUND.oberteil);
    }
    if (z.frisur) lage(z.frisur);
    return blatt;
  }
  function figurMalen(c, z) {
    var g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(zusammensetzen(z), 60, 68, 744, 1060, 0, 0, c.width, c.height);
  }
  function gesichtMalen(c, z) {
    var g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    g.save();
    g.translate(-152, -80);
    g.drawImage(bilder['gesicht.webp'], 0, 0);
    SCHMINKE.malen(g, z, SCHMINKE.GROSS);
    g.restore();
  }

  // ---------- Gestalten ----------
  function vorschau(g, datei) {
    var a = AUSSCHNITT[g], c = neu('canvas');
    c.width = a[2]; c.height = a[3];
    var x = c.getContext('2d');
    if (g === 'frisur') x.drawImage(bilder['koerper.webp'], a[0], a[1], a[2], a[3], 0, 0, a[2], a[3]);
    x.drawImage(bilder[datei], a[0], a[1], a[2], a[3], 0, 0, a[2], a[3]);
    return c;
  }

  function reiterBauen(liste, aktiv, waehlen) {
    var r = $('reiter');
    r.textContent = '';
    liste.forEach(function (e) {
      var k = neu('button', '', e[1]);
      k.setAttribute('aria-pressed', e[0] === aktiv);
      k.onclick = function () { waehlen(e[0]); tafelBauen(); };
      r.appendChild(k);
    });
  }

  var tafelStand = '';
  function tafelBauen() {
    var box = $('auswahl'), st = $('staerken');
    var stand = bereich + (bereich === 'anziehen' ? gruppe : art);
    var rollen = stand === tafelStand ? box.scrollTop : 0;
    tafelStand = stand;
    box.textContent = ''; st.textContent = '';
    if (bereich === 'anziehen') {
      reiterBauen(GRUPPEN, gruppe, function (g) { gruppe = g; });
      box.className = 'auswahl teile g-' + gruppe;
      TEILE.forEach(function (t) {
        if (t[0] !== gruppe) return;
        var k = neu('button', 'teil');
        k.setAttribute('aria-pressed', look[gruppe] === t[2]);
        k.appendChild(vorschau(gruppe, t[2]));
        k.appendChild(neu('span', '', t[1]));
        k.onclick = function () {
          var g = t[0];
          aendern(function (z) {
            z[g] = z[g] === t[2] ? null : t[2];
            if (!z[g]) return;
            if (g === 'kleid') z.oberteil = z.unterteil = null;
            if (g === 'oberteil' || g === 'unterteil') z.kleid = null;
          });
        };
        box.appendChild(k);
      });
    } else {
      reiterBauen(ARTEN.map(function (a) { return [a, SCHMINKE.ARTEN[a].name]; }), art, function (a) { art = a; });
      box.className = 'auswahl farben';
      var ohne = neu('button', 'farbe ohne');
      ohne.setAttribute('aria-pressed', !look[art].farbe);
      ohne.appendChild(neu('i'));
      ohne.appendChild(neu('span', '', 'Ohne'));
      ohne.onclick = function () { aendern(function (z) { z[art].farbe = null; }); };
      box.appendChild(ohne);
      SCHMINKE.ARTEN[art].farben.forEach(function (f) {
        var k = neu('button', 'farbe'), punkt = neu('i');
        punkt.style.backgroundColor = f[2];
        k.setAttribute('aria-pressed', look[art].farbe === f[0]);
        k.appendChild(punkt);
        k.appendChild(neu('span', '', f[1]));
        k.onclick = function () { aendern(function (z) { z[art].farbe = f[0]; }); };
        box.appendChild(k);
      });
      STAERKEN.forEach(function (name, i) {
        var k = neu('button', '', name);
        k.setAttribute('aria-pressed', look[art].staerke === i);
        k.onclick = function () { aendern(function (z) { z[art].staerke = i; }); };
        st.appendChild(k);
      });
    }
    box.scrollTop = rollen;
  }

  function zeigen() {
    alle('[data-bereich]').forEach(function (k) { k.setAttribute('aria-pressed', k.getAttribute('data-bereich') === bereich); });
    $('spiegel').hidden = bereich !== 'schminken';
    $('figur').style.display = bereich === 'anziehen' ? '' : 'none';
    if (bereich === 'schminken') gesichtMalen($('gesicht'), look);
    else figurMalen($('figur'), look);
    $('rueckgaengig').disabled = !verlauf.length;
    tafelBauen();
  }

  function zufallsWahl(liste) { return liste[Math.floor(Math.random() * liste.length)]; }
  function zufallsTeil(g, ohneAnteil) {
    var l = TEILE.filter(function (t) { return t[0] === g; });
    if (!l.length || Math.random() < ohneAnteil) return null;
    return zufallsWahl(l)[2];
  }
  function zufall() {
    var vorher = JSON.stringify(look);
    aendern(function (z) {
      var versuche = 0;
      do {
        z.frisur = zufallsTeil('frisur', 0.1);
        z.schuhe = zufallsTeil('schuhe', 0.1);
        z.kleid = zufallsTeil('kleid', 0.75);
        z.oberteil = z.kleid ? null : zufallsTeil('oberteil', 0);
        z.unterteil = z.kleid ? null : zufallsTeil('unterteil', 0);
        ARTEN.forEach(function (a) {
          z[a].farbe = Math.random() < (a === 'lippen' ? 0.05 : 0.2) ? null : zufallsWahl(SCHMINKE.ARTEN[a].farben)[0];
          z[a].staerke = Math.floor(Math.random() * 3);
        });
      } while (JSON.stringify(z) === vorher && ++versuche < 20);
    });
  }

  // ---------- Speichern ----------
  function lesen() {
    try {
      var l = JSON.parse(localStorage.getItem(SPEICHER) || '[]');
      return Array.isArray(l) ? l : [];
    } catch (e) { return []; }
  }
  function schreiben(l) {
    try { localStorage.setItem(SPEICHER, JSON.stringify(l)); return true; }
    catch (e) { return false; }
  }

  // ---------- Bildschirme ----------
  var offen = null; // Nummer des Looks, der gerade aus dem Lookbook gezeigt wird
  function bild(name) {
    alle('.bild').forEach(function (s) { s.hidden = s.id !== name; });
    $('frage').hidden = true;
    $('meldung').textContent = '';
  }
  function zumStart() { bild('start'); figurMalen($('start-figur'), look); }
  function zumGestalten() { bild('gestalten'); zeigen(); }
  function zurSchau(z, nummer) {
    offen = nummer;
    bild('schau');
    figurMalen($('schau-figur'), z);
    gesichtMalen($('schau-gesicht'), z);
    $('speichern').hidden = nummer !== null;
    $('speichern').disabled = false;
    $('speichern').textContent = 'Ins Lookbook';
    $('loeschen').hidden = nummer === null;
  }
  function zumLookbook() {
    var l = lesen(), box = $('kacheln');
    bild('lookbook');
    box.textContent = '';
    $('anzahl').textContent = l.length + ' von ' + HOECHSTENS;
    if (!l.length) box.appendChild(neu('p', 'leer', 'Noch keine Looks. Gestalte deinen ersten!'));
    // Neueste zuerst
    l.slice().reverse().forEach(function (e, i) {
      var k = neu('button', 'kachel'), c = neu('canvas');
      c.width = 372; c.height = 530;
      figurMalen(c, pruefen(e.look));
      k.setAttribute('aria-label', 'Look ' + (l.length - i));
      k.appendChild(c);
      k.onclick = function () { zurSchau(pruefen(e.look), e.nr); };
      box.appendChild(k);
    });
    box.scrollTop = 0;
  }

  function speichern() {
    var l = lesen(), jetzt = JSON.stringify(pruefen(look));
    var knopf = $('speichern'), text = $('meldung');
    if (l.some(function (e) { return JSON.stringify(pruefen(e.look)) === jetzt; })) {
      text.textContent = 'Dieser Look ist schon im Lookbook.';
      return;
    }
    if (l.length >= HOECHSTENS) {
      text.textContent = 'Dein Lookbook ist voll. Lösche einen alten Look, dann passt der neue hinein.';
      return;
    }
    var nr = l.reduce(function (m, e) { return Math.max(m, e.nr); }, 0) + 1;
    l.push({ nr: nr, look: kopie(look) });
    if (!schreiben(l)) { text.textContent = 'Speichern geht gerade nicht.'; return; }
    text.textContent = 'Gespeichert!';
    knopf.textContent = 'Im Lookbook ✓';
    knopf.disabled = true;
  }

  function start() {
    $('zu-gestalten').textContent = 'Gestalten';
    $('zu-gestalten').disabled = $('zu-lookbook').disabled = false;
    $('zu-gestalten').onclick = zumGestalten;
    $('zu-lookbook').onclick = zumLookbook;
    alle('#gestalten .zurueck, #lookbook .zurueck').forEach(function (k) { k.onclick = zumStart; });
    // Aus dem Ergebnis zum Startbild; ein Look aus dem Lookbook führt zurück ins Lookbook.
    alle('#schau .zurueck').forEach(function (k) { k.onclick = function () { if (offen === null) zumStart(); else zumLookbook(); }; });
    alle('[data-bereich]').forEach(function (k) {
      k.onclick = function () { bereich = k.getAttribute('data-bereich'); zeigen(); };
    });
    $('rueckgaengig').onclick = function () {
      if (!verlauf.length) return;
      look = JSON.parse(verlauf.pop());
      zeigen();
    };
    $('zufall').onclick = zufall;
    $('fertig').onclick = function () { zurSchau(look, null); };
    $('speichern').onclick = speichern;
    $('weiter').onclick = function () {
      if (offen !== null) {
        var e = lesen().filter(function (x) { return x.nr === offen; })[0];
        if (e) {
          var geladen = pruefen(e.look);
          if (JSON.stringify(geladen) !== JSON.stringify(look)) { verlauf.push(JSON.stringify(look)); look = geladen; }
        }
      }
      zumGestalten();
    };
    $('loeschen').onclick = function () { $('frage').hidden = false; };
    $('nein').onclick = function () { $('frage').hidden = true; };
    $('ja').onclick = function () {
      schreiben(lesen().filter(function (e) { return e.nr !== offen; }));
      zumLookbook();
    };
    figurMalen($('start-figur'), pruefen({ kleid: 'kleid-winterball.webp', frisur: 'frisur-wellen-braun.webp', schuhe: 'schuhe-sandalen-gold.webp',
      lippen: { farbe: 'klassikrot', staerke: 1 }, rouge: { farbe: 'rose', staerke: 0 } }));
  }

  laden(start);
})();
