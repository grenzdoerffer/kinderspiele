// Bilder der Dächerkatze: Maße (in Spiel-Einheiten) und Laden. Fehlt ein Bild, zeichnet bild.js wie bisher per Code.
(function (ziel) {
  'use strict';
  const V = '?v=5.0';
  // b/h = Größe in Spiel-Einheiten. tuer: Höhe des Türbodens über der Unterkante, lampe: Höhe des Leuchtfeuers.
  const MASSE = {
    'katze': { zelle: [130, 100], anker: [76, 92] },
    'dachkante': { b: 213.33, h: 40, ueber: 2 }, 'stegkante': { b: 292.17, h: 48, ueber: 1 },
    'wand-fachwerk': { b: 270, h: 300 }, 'wand-ziegel': { b: 270, h: 300 }, 'wand-blau': { b: 270, h: 300 },
    'wand-holz': { b: 270, h: 300 }, 'wand-stein': { b: 270, h: 300 },
    'laterne-aus': { b: 33.7, h: 140 }, 'laterne-an': { b: 33.9, h: 140 },
    'schiffslaterne-aus': { b: 21.2, h: 140 }, 'schiffslaterne-an': { b: 21.2, h: 140 },
    'markise': { b: 220, h: 101.1 }, 'segel': { b: 220, h: 207.4 }, 'korb': { b: 160, h: 176.5 },
    'uhrturm': { b: 128.6, h: 520, tuer: 0, lampe: 330 }, 'leuchtturm': { b: 165.6, h: 470, tuer: 17, lampe: 405 }
  };
  const bilder = {};
  const liste = [];
  function laden(name, endung) {
    if (bilder[name] !== undefined) return;
    bilder[name] = null;
    liste.push(new Promise(fertig => {
      const i = new Image();
      i.onload = () => { bilder[name] = i; fertig(); };
      i.onerror = () => fertig();
      i.src = 'bilder/' + name + '.' + (endung || 'webp') + V;
    }));
  }
  // alle Bilder, die in den Welten der Strecken vorkommen
  function alleLaden(strecken) {
    laden('katze');
    for (const s of Object.values(strecken)) {
      const w = s.welt;
      if (!w) continue;
      [w.hintergrund, w.kante, w.korb, w.feder, w.turm].concat(w.laterne).forEach(n => laden(n));
      w.waende.forEach(n => { laden(n); laden(n + '-licht'); });
      Object.values(w.karten || {}).forEach(k => k.forEach(karte => laden(karte.bild)));
    }
    let ganz = false;
    const alles = Promise.all(liste).then(() => { ganz = true; });
    // hängt ein Bild, geht es nach 8 Sekunden auch ohne weiter
    const notfalls = new Promise(f => setTimeout(f, 8000)).then(() => { ganz = true; });
    api.fertig = Promise.race([alles, notfalls]);
    api.istFertig = () => ganz;
  }
  const api = { MASSE: MASSE, bild: n => bilder[n] || null, alleLaden: alleLaden, fertig: Promise.resolve(), istFertig: () => true };
  ziel.KatzeBilder = api;
})(window);
