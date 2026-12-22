(function () {
  'use strict';
  var ANHANG = '?v=1.2';
  var SPEICHER = 'kinderspiele.modenschau.looks';
  var HOECHSTENS = 30;
  var GRUPPEN = [['frisur', 'Frisur'], ['oberteil', 'Oberteil'], ['unterteil', 'Unterteil'], ['kleid', 'Kleid'], ['schuhe', 'Schuhe']];
  // Alle Maße in Bildpunkten der großen Bilder (1296 x 1728). Die Bilder in klein/ sind genau ein Drittel
  // davon, deshalb müssen alle Zahlen hier durch 3 teilbar bleiben.
  var BREITE = 1296, HOEHE = 1728, KLEIN_TEILER = 3;
  // Ausschnitt der ganzen Figur (oben mit Platz für die Hochsteckfrisur) und des Gesichts
  var FIGUR = [90, 84, 1116, 1608];
  var GESICHT = [228, 120];
  // Ausschnitt der Vorschaubilder je Gruppe: x, y, Breite, Höhe
  var AUSSCHNITT = {
    frisur: [471, 84, 354, 555], oberteil: [264, 321, 768, 615], unterteil: [360, 690, 576, 855],
    kleid: [105, 354, 1086, 1284], schuhe: [501, 1476, 294, 195]
  };
  // So viele große Bilder bleiben höchstens im Speicher (ein Bild belegt etwa 9 MB).
  var HOECHSTENS_GROSS = 12;
  var FEST = ['koerper.webp', 'gesicht.webp'];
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
  // Kleine Bilder (klein/) werden alle zu Beginn geladen: für Vorschau und Lookbook.
  // Große Bilder kommen erst, wenn ein Teil getragen wird; nur die zuletzt benutzten bleiben.
  var klein = {}, gross = {}, uhr = 0;

  function ladenKlein(namen, fertig) {
    var offen = namen.length, fehler = false;
    namen.forEach(function (n) {
      var b = new Image();
      b.onload = function () { if (--offen === 0 && !fehler) fertig(); };
      b.onerror = function () { fehler = true; ladefehler(); };
      b.src = 'bilder/klein/' + n + ANHANG;
      klein[n] = b;
    });
  }
  function ladefehler() { $('zu-gestalten').textContent = 'Bitte neu laden'; }

  function holen(n, fertig) {
    var e = gross[n];
    if (!e) {
      var b = new Image();
      e = gross[n] = { bild: b, da: false, warten: [] };
      var melden = function (ok) {
        var w = e.warten;
        e.warten = [];
        e.da = ok;
        if (!ok) delete gross[n];
        w.forEach(function (f) { f(ok); });
        aufraeumen();
      };
      b.onload = function () { melden(true); };
      b.onerror = function () { melden(false); };
      b.src = 'bilder/' + n + ANHANG;
    }
    e.zuletzt = ++uhr;
    if (e.da) fertig(true);
    else e.warten.push(fertig);
  }

  // Die am längsten nicht benutzten großen Bilder freigeben. Was gerade gebraucht wird, bleibt.
  var zeichenflaechen = [];
  function aufraeumen() {
    var fest = FEST.slice();
    zeichenflaechen.forEach(function (c) { fest = fest.concat(c.braucht || []); });
    var namen = Object.keys(gross);
    var frei = namen.filter(function (n) { return gross[n].da && fest.indexOf(n) < 0; })
      .sort(function (a, b) { return gross[a].zuletzt - gross[b].zuletzt; });
    for (var zuviel = namen.length - HOECHSTENS_GROSS; zuviel > 0 && frei.length; zuviel--) {
      var n = frei.shift(), b = gross[n].bild;
      b.onload = b.onerror = null;
      b.src = '';
      delete gross[n];
    }
  }

  // Zeichnet erst, wenn alle nötigen Bilder da sind (kein Flackern). Kommt vorher ein neuer
  // Auftrag für dieselbe Zeichenfläche, gilt nur der neue.
  function wennDa(c, namen, malen, zweiterVersuch) {
    if (zeichenflaechen.indexOf(c) < 0) zeichenflaechen.push(c);
    var nr = c.auftrag = (c.auftrag || 0) + 1, offen = namen.length, kaputt = false;
    c.braucht = namen;
    namen.forEach(function (n) {
      holen(n, function (ok) {
        if (c.auftrag !== nr || kaputt) return;
        if (!ok) {
          kaputt = true;
          if (!zweiterVersuch) setTimeout(function () { if (c.auftrag === nr) wennDa(c, namen, malen, true); }, 1500);
          return;
        }
        if (--offen) return;
        malen();
        c.braucht = null;
      });
    });
  }
  function leeren(c) { c.getContext('2d').clearRect(0, 0, c.width, c.height); }

  // Die Ebenen eines Looks von unten nach oben (ohne Schminke)
  function ebenen(z) {
    var l = ['koerper.webp', z.schuhe || (z.kleid ? GRUND.schuheZumKleid : GRUND.schuhe)];
    if (z.kleid) l.push(z.kleid);
    else l.push(z.unterteil || GRUND.unterteil, z.oberteil || GRUND.oberteil);
    if (z.frisur) l.push(z.frisur);
    return l;
  }

  function hilfsblatt(teiler) {
    var c = document.createElement('canvas');
    c.width = BREITE / teiler; c.height = HOEHE / teiler;
    return c;
  }
  var blattGross = hilfsblatt(1), blattKlein = hilfsblatt(KLEIN_TEILER);

  // Ganze Figur in Originalgröße auf das Hilfsblatt, Schminke direkt auf den Körper
  function zusammensetzen(blatt, z, bild, lage) {
    var g = blatt.getContext('2d');
    g.clearRect(0, 0, blatt.width, blatt.height);
    ebenen(z).forEach(function (n, i) {
      g.drawImage(bild(n), 0, 0);
      if (i === 0) SCHMINKE.malen(g, z, lage);
    });
    return blatt;
  }
  function ausschneiden(c, blatt, teiler) {
    var g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(blatt, FIGUR[0] / teiler, FIGUR[1] / teiler, FIGUR[2] / teiler, FIGUR[3] / teiler, 0, 0, c.width, c.height);
  }
  function figurMalen(c, z) {
    z = kopie(z); // der Look darf sich während des Ladens weiter ändern
    wennDa(c, ebenen(z), function () {
      ausschneiden(c, zusammensetzen(blattGross, z, function (n) { return gross[n].bild; }, SCHMINKE.KLEIN), 1);
    });
  }
  // Lookbook-Kachel: nur aus den kleinen Bildern
  function kachelMalen(c, z) {
    ausschneiden(c, zusammensetzen(blattKlein, z, function (n) { return klein[n]; }, SCHMINKE.KACHEL), KLEIN_TEILER);
  }
  function gesichtMalen(c, z) {
    z = kopie(z);
    wennDa(c, ['gesicht.webp'], function () {
      var g = c.getContext('2d');
      g.clearRect(0, 0, c.width, c.height);
      g.save();
      g.translate(-GESICHT[0], -GESICHT[1]);
      g.drawImage(gross['gesicht.webp'].bild, 0, 0);
      SCHMINKE.malen(g, z, SCHMINKE.GROSS);
      g.restore();
    });
  }

  // ---------- Gestalten ----------
  function vorschau(g, datei) {
    var a = AUSSCHNITT[g].map(function (v) { return v / KLEIN_TEILER; }), c = neu('canvas');
    c.width = a[2]; c.height = a[3];
    var x = c.getContext('2d');
    // Vom Körper nur Kopf und Hals (bis Höhe 540), sonst ragen unten die Arme ins Bild.
    if (g === 'frisur') {
      var h = 540 / KLEIN_TEILER - a[1];
      x.drawImage(klein['koerper.webp'], a[0], a[1], a[2], h, 0, 0, a[2], h);
    }
    x.drawImage(klein[datei], a[0], a[1], a[2], a[3], 0, 0, a[2], a[3]);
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
  function zumStart() { bild('start'); leeren($('start-figur')); figurMalen($('start-figur'), look); }
  function zumGestalten() { bild('gestalten'); leeren($('figur')); zeigen(); }
  function zurSchau(z, nummer) {
    offen = nummer;
    bild('schau');
    leeren($('schau-figur'));
    leeren($('schau-gesicht'));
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
      c.width = FIGUR[2] / KLEIN_TEILER; c.height = FIGUR[3] / KLEIN_TEILER;
      kachelMalen(c, pruefen(e.look));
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
      k.onclick = function () {
        var neuerBereich = k.getAttribute('data-bereich');
        if (neuerBereich !== bereich) leeren($('figur'));
        bereich = neuerBereich;
        zeigen();
      };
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

  ladenKlein(['koerper.webp', GRUND.oberteil, GRUND.unterteil, GRUND.schuhe].concat(TEILE.map(function (t) { return t[2]; })), function () {
    // Körper und Gesicht gleich groß laden, damit das Gestalten sofort da ist
    var offen = FEST.length;
    FEST.forEach(function (n) { holen(n, function (ok) { if (!ok) ladefehler(); else if (--offen === 0) start(); }); });
  });
})();
