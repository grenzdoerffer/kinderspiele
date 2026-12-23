// Eingabe: Pfeiltasten am PC, Beruehrung am iPad (Lenken, Gas und Bremse gleichzeitig).
//
// Beruehrung: Bei jedem Ereignis wird neu aus allen Fingern, die gerade auf dem Bildschirm
// liegen, berechnet, welche Flaechen gedrueckt sind. Dadurch
//  - wechselt die Lenkrichtung, wenn der Daumen ueber die Mitte der beiden Lenkflaechen gleitet,
//  - wird nichts gedrueckt, wenn der Finger die Flaeche verlaesst,
//  - bleibt keine Taste haengen, wenn ein Finger weg ist (auch bei Abbruch, App-Wechsel
//    oder Drehen des iPads: dann wird alles zurueckgesetzt).

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Eingabe = (function () {

  var taste = { links: false, rechts: false, gas: false, bremse: false };
  var beruehrung = { links: false, rechts: false, gas: false, bremse: false };
  var maus = null;   // { x, y } solange die Maustaste gedrueckt ist
  var knoepfe = {};
  var felder = null;
  var neigung = { lenk: null, gas: false, bremse: false };   // Werte der Neigungssteuerung (null = nicht benutzt)

  // Kunststuecke: welcher Finger liegt wo, und welche Druecke haben eine Drehung ausgeloest (die wirken nach der
  // Landung nicht als Lenken oder Bremsen nach, erst nach Loslassen und neuem Druecken wieder)
  var finger = [];                  // [{ id, name }] liegende Finger auf Flaechen
  var trickFinger = {}, totFinger = {}, trickTaste = {}, totTaste = {};
  var tastenDruck = {};             // gedrueckte Tasten: keyCode -> Name
  var SCHRAUBE = { links: 'schraube-links', rechts: 'schraube-rechts', gas: 'salto-vor', bremse: 'salto-rueck' };

  var E = {
    luft: false,             // das Auto fliegt: die Felder loesen Kunststuecke aus
    kunst: [],               // frische Druecke in der Luft, die das Fahren noch abholen muss
    links: false, rechts: false, gas: false, bremse: false,
    lenkAnalog: null,        // Zahl von -1 bis 1 bei Lenkrad-Steuerung, sonst null (dann zaehlen links und rechts)
    modus: 'tasten',         // 'tasten', 'lenkrad' oder 'kippen'

    // Wird nach jeder Aenderung neu zusammengesetzt.
    zusammensetzen: function () {
      var i, f, kc;
      taste.links = taste.rechts = taste.gas = taste.bremse = false;
      for (kc in tastenDruck) if (!totTaste[kc] || tastenDruck[kc] === 'gas') taste[tastenDruck[kc]] = true;
      beruehrung.links = beruehrung.rechts = beruehrung.gas = beruehrung.bremse = false;
      for (i = 0; i < finger.length; i++) {
        f = finger[i];
        if (!totFinger[f.id] || f.name === 'gas') beruehrung[f.name] = true;
      }
      E.links = taste.links || beruehrung.links;
      E.rechts = taste.rechts || beruehrung.rechts;
      E.gas = taste.gas || beruehrung.gas || neigung.gas;
      E.bremse = taste.bremse || beruehrung.bremse || neigung.bremse;
      // Pfeiltasten gehen immer; sonst lenkt die Neigung stufenlos
      E.lenkAnalog = (neigung.lenk !== null && !taste.links && !taste.rechts) ? neigung.lenk : null;
      var name;
      for (name in knoepfe) {
        if (knoepfe.hasOwnProperty(name)) {
          var an = beruehrung[name] || taste[name];
          if (knoepfe[name]._an !== an) {
            knoepfe[name]._an = an;
            knoepfe[name].className = an ? 'knopf an' : 'knopf';
          }
        }
      }
    },

    // Steuerung waehlen: 'tasten', 'lenkrad' (Drehen lenkt, Gas und Bremse als Flaechen)
    // oder 'kippen' (Drehen lenkt, Kippen gibt Gas und bremst, keine Knoepfe).
    setzeModus: function (modus) {
      E.modus = modus;
      document.getElementById('spiel').className = 'modus-' + modus;
      E.luft = false;
      E.loslassen();
    },

    // Einmal je Bild: Neigungswerte holen. imCountdown: Die Haltung gilt als Mitte.
    bild: function (dt, imCountdown) {
      var N = Rennen.Neigung;
      if (E.modus === 'tasten' || !N.aktiv) {
        if (neigung.lenk !== null || neigung.gas || neigung.bremse) {
          neigung.lenk = null; neigung.gas = neigung.bremse = false;
          E.zusammensetzen();
        }
        return;
      }
      if (imCountdown) N.imCountdown();
      N.aktualisiere(dt);
      neigung.lenk = N.lenk;
      neigung.gas = E.modus === 'kippen' && N.gas;
      neigung.bremse = E.modus === 'kippen' && N.bremse;
      E.zusammensetzen();
    },

    // Das Auto hebt ab oder landet (Rennablauf). Die Felder zeigen dann, was sie jetzt tun.
    setzeLuft: function (luft) {
      if (luft === E.luft) return;
      E.luft = luft;
      var k;
      if (!luft) {
        for (k in trickFinger) totFinger[k] = true;
        for (k in trickTaste) totTaste[k] = true;
        trickFinger = {}; trickTaste = {};
        E.kunst.length = 0;
      }
      var spiel = document.getElementById('spiel');
      if (spiel) spiel.classList.toggle('flug', luft);
      E.zusammensetzen();
    },

    // Alles loslassen (App verlassen, Drehen, Pause, Abbruch).
    loslassen: function () {
      finger = []; tastenDruck = {};
      trickFinger = {}; totFinger = {}; trickTaste = {}; totTaste = {};
      E.kunst.length = 0;
      E.luft = false;
      var spiel = document.getElementById('spiel');
      if (spiel) spiel.classList.remove('flug');
      maus = null;
      E.zusammensetzen();
    }
  };

  // --- Flaechen am Bildschirm --------------------------------------------

  function rand(el, aussen) {
    var r = el.getBoundingClientRect();
    return { l: r.left - aussen, r: r.right + aussen, o: r.top - aussen * 2, u: r.bottom + aussen, links: r.left, rechts: r.right };
  }

  function felderLesen() {
    felder = {
      lenk: rand(document.getElementById('lenkpad'), 28),
      pedal: rand(document.getElementById('pedalpad'), 28),
      gasLinks: document.getElementById('knopf-gas').getBoundingClientRect().left,
      bremseRechts: document.getElementById('knopf-bremse').getBoundingClientRect().right
    };
  }

  function drin(f, x, y) {
    return x >= f.l && x <= f.r && y >= f.o && y <= f.u;
  }

  // Welche Flaeche liegt unter dem Punkt? ('links', 'rechts', 'gas', 'bremse' oder null)
  function flaeche(p) {
    if (E.modus === 'kippen') return null;             // keine Flaechen
    if (E.modus === 'lenkrad') {
      // Untere Haelfte des Bildes: links Bremse, rechts Gas (grosse Flaechen fuer die Daumen)
      if (p.y < window.innerHeight * 0.4) return null;
      return p.x < window.innerWidth / 2 ? 'bremse' : 'gas';
    }
    if (drin(felder.lenk, p.x, p.y)) {
      var mitte = (document.getElementById('knopf-links').getBoundingClientRect().right +
                   document.getElementById('knopf-rechts').getBoundingClientRect().left) / 2;
      return p.x < mitte ? 'links' : 'rechts';
    }
    if (drin(felder.pedal, p.x, p.y)) return p.x < (felder.bremseRechts + felder.gasLinks) / 2 ? 'bremse' : 'gas';
    return null;
  }

  function ausPunkten(punkte) {
    var i, name, liste = [], unten = {}, k;
    felderLesen();
    for (i = 0; i < punkte.length; i++) {
      unten[punkte[i].id] = true;
      name = flaeche(punkte[i]);
      if (name) liste.push({ id: punkte[i].id, name: name });
    }
    // abgehobene Finger vergessen (auch ihre Sperre)
    for (k in trickFinger) if (!unten[k]) delete trickFinger[k];
    for (k in totFinger) if (!unten[k]) delete totFinger[k];
    return liste;
  }

  // Ein neuer Druck in der Luft. Tasten am Bildschirm: nach Flaeche. Neigung: links Schraube (Richtung wie gelenkt, sonst
  // rechts), rechts Salto vorwaerts. Gibt true zurueck, wenn er eine Drehung ausloest.
  function frischerFinger(p) {
    var art;
    if (!E.luft) return false;
    if (E.modus === 'tasten') { felderLesen(); art = SCHRAUBE[flaeche(p)]; }
    else if (p.x < window.innerWidth / 2) art = (E.lenkAnalog !== null ? E.lenkAnalog < 0 : E.links && !E.rechts) ? 'schraube-links' : 'schraube-rechts';
    else art = 'salto-vor';
    if (!art) return false;
    E.kunst.push(art);
    return true;
  }

  function uebernehmen(neu) {
    finger = neu;
    E.zusammensetzen();
  }

  function alleFinger(ev) {
    var punkte = [], i;
    for (i = 0; i < ev.touches.length; i++)
      punkte.push({ id: ev.touches[i].identifier, x: ev.touches[i].clientX, y: ev.touches[i].clientY });
    return punkte;
  }

  // Bedienelemente (Zurueck, Mitte, Messzeile) sind nie ein Kunststueck
  function aufKnopf(el) {
    for (; el && el.nodeType === 1; el = el.parentNode)
      if (el.tagName === 'A' || el.tagName === 'BUTTON' || el.hasAttribute('data-klick')) return true;
    return false;
  }

  // --- Anschluss ----------------------------------------------------------

  E.start = function () {
    knoepfe = {
      links: document.getElementById('knopf-links'),
      rechts: document.getElementById('knopf-rechts'),
      gas: document.getElementById('knopf-gas'),
      bremse: document.getElementById('knopf-bremse')
    };

    // Tastatur
    var belegung = {
      37: 'links', 65: 'links',
      39: 'rechts', 68: 'rechts',
      38: 'gas', 87: 'gas',
      40: 'bremse', 83: 'bremse'
    };
    window.addEventListener('keydown', function (ev) {
      var n = belegung[ev.keyCode];
      if (!n) return;
      if (!ev.repeat && !tastenDruck[ev.keyCode] && E.luft) { E.kunst.push(SCHRAUBE[n]); trickTaste[ev.keyCode] = true; }
      tastenDruck[ev.keyCode] = n; E.zusammensetzen(); ev.preventDefault();
    });
    window.addEventListener('keyup', function (ev) {
      var n = belegung[ev.keyCode];
      if (n) {
        delete tastenDruck[ev.keyCode]; delete trickTaste[ev.keyCode]; delete totTaste[ev.keyCode];
        E.zusammensetzen(); ev.preventDefault();
      }
    });

    // Liegt der Finger in einem Menue, das nicht ganz auf den Bildschirm passt? Nur dort darf gewischt werden.
    // Im Rennen (auch Laden, Countdown, Zielbild) gibt es kein solches Element, die Seite bleibt fest.
    function wischbar(el) {
      for (; el && el.nodeType === 1 && el.id !== 'spiel'; el = el.parentNode) {
        if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return true;
      }
      return false;
    }

    // Finger. Bedienelemente (Links, Knoepfe) duerfen weiter normal antippbar bleiben.
    function beruehrt(ev) {
      // Ein Finger auf einem wischbaren Menue: der Browser wischt selbst. Zwei Finger (Vergroessern) bleiben gesperrt.
      if (ev.touches.length <= 1 && wischbar(ev.target)) return;
      if (!aufKnopf(ev.target) || ev.type === 'touchmove') ev.preventDefault();
      // Kunststuecke: nur neu aufgesetzte Finger zaehlen (was beim Absprung schon liegt, nicht)
      if (ev.type === 'touchstart') {
        for (var k = 0, t; k < ev.changedTouches.length; k++) {
          t = ev.changedTouches[k];
          if (!aufKnopf(t.target) && frischerFinger({ x: t.clientX, y: t.clientY })) trickFinger[t.identifier] = true;
        }
      }
      uebernehmen(ausPunkten(alleFinger(ev)));
    }
    var arten = ['touchstart', 'touchmove', 'touchend', 'touchcancel'];
    for (var i = 0; i < arten.length; i++)
      document.addEventListener(arten[i], beruehrt, { passive: false });

    // Maus (zum Ausprobieren am PC): gedrueckt halten und ueber die Flaechen gleiten
    document.addEventListener('mousedown', function (ev) {
      maus = { id: 'maus', x: ev.clientX, y: ev.clientY };
      if (!aufKnopf(ev.target) && frischerFinger(maus)) trickFinger.maus = true;
      uebernehmen(ausPunkten([maus]));
    });
    document.addEventListener('mousemove', function (ev) {
      if (!maus) return;
      maus = { id: 'maus', x: ev.clientX, y: ev.clientY };
      uebernehmen(ausPunkten([maus]));
    });
    window.addEventListener('mouseup', function () {
      if (!maus) return;
      maus = null;
      uebernehmen(ausPunkten([]));
    });

    // Nichts darf haengen bleiben
    window.addEventListener('blur', E.loslassen);
    window.addEventListener('pagehide', E.loslassen);
    document.addEventListener('visibilitychange', function () { if (document.hidden) E.loslassen(); });
    window.addEventListener('orientationchange', E.loslassen);
    window.addEventListener('resize', E.loslassen);

    // Kein Zoomen, Markieren oder Kontextmenue
    document.addEventListener('gesturestart', function (ev) { ev.preventDefault(); });
    document.addEventListener('gesturechange', function (ev) { ev.preventDefault(); });
    document.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    document.addEventListener('selectstart', function (ev) { ev.preventDefault(); });
    document.addEventListener('dblclick', function (ev) { ev.preventDefault(); });
  };

  return E;
})();
