// Blechkrawall: alle Stellwerte und die Roboter. Ein weiterer Roboter ist ein weiterer Eintrag in ROBOTER
// (und eine Zeichnung in bild.js unter demselben "bild"-Namen, später Bilder). Längen in Welteinheiten,
// die Arena ist WERTE.arenaBreite breit, y zeigt nach oben, Zeiten in Sekunden.
(function (wurzel) {
  'use strict';
  const BK = wurzel.BK = wurzel.BK || {};

  BK.WERTE = {
    schritt: 1 / 120,          // fester Rechenschritt
    arenaBreite: 900,
    schwerkraft: 1800,
    akku: 100,
    puffer: 0.15,              // so kurz vor dem Ende einer Bewegung gedrückte Knöpfe werden danach ausgeführt
    ueberblenden: 0.06,        // weicher Übergang zwischen zwei Bewegungen
    strecken: 0.06,            // so lang dauert das Ausfahren von Arm oder Bein vor dem Treffer
    aktiv: 0.06,               // so lang kann nach dem Treffermoment noch getroffen werden
    halten: 0.08,              // Arm/Bein bleibt nach dem Treffermoment ausgestreckt
    stillTreffer: 0.07,        // Stillstand bei beiden nach Treffer
    stillGedeckt: 0.035,
    benommen: 0.26,            // getroffen: so lange keine Aktion
    deckStarre: 0.14,          // gedeckt: kurze Starre
    deckAnteil: 0.18,          // gedeckt verliert man höchstens ein Fünftel
    deckWeite: 40,             // decken geht nur, wenn der Angriff bis auf so viel heranreicht
    rueckstoss: 150,           // Anfangstempo nach Treffer
    rueckstossGedeckt: 90,
    reibung: 9,                // wie schnell der Rückstoß ausläuft (je Sekunde)
    folgeZeit: 1.1,            // Treffer innerhalb dieser Zeit zählen "in Folge"
    folgeMax: 3,               // beim dritten wird weit weggeschoben
    folgeAbstand: 55,          // Lücke jenseits der Reichweite des Angreifers
    folgeSchutz: 0.6,          // so lange danach nicht treffbar
    sitzPause: 2.8,            // Verlierer sitzt, dann volle Akkus
    aufstehen: 0.7,
    schlagGehen: 0.7,          // Lauftempo während eines Schlags
    luftLenkung: 1.0,          // Anteil der Lauf-Geschwindigkeit in der Luft
    startAbstand: 300
  };

  // Gegner-Arten im Prüfstand. "wartet": Pause zwischen zwei Angriffen (von, bis); "ausholen": Treffermoment
  // mindestens so lang (gut zu sehen).
  BK.GEGNER = {
    still:   { name: 'Steht still' },
    langsam: { name: 'Schlägt langsam', wartet: [2.0, 3.0], ausholen: 0.6 },
    schnell: { name: 'Schlägt schnell', wartet: [1.0, 1.5], ausholen: 0 }
  };

  BK.ROBOTER = {
    bo: {
      name: 'Bo', beschreibung: 'Klein, flink, springt hoch', bild: 'boje', ton: 1.6,
      hueft: 42, rumpf: 44, kopfAbstand: 26, kopfR: 17, brust: 75, breite: 36,
      oberschenkel: 22, unterschenkel: 22, fuss: 12, beinAbstand: 14, beinDehnung: 1.35,
      oberarm: 22, unterarm: 22, hand: 14, armDehnung: 1.35, hinterArm: 1, schulterX: 8,
      tempo: 190, sprung: 720, schrittweite: 34,
      ducken: { hueft: 14, neigung: 0.15, stauchen: 0.72, kopfAbstand: 14 },
      rumpfR: 33, beinR: 8,
      schlag: { tHit: 0.09, tEnde: 0.30, schaden: 8.4, reichweite: 98 },
      tritt:  { tHit: 0.115, tEnde: 0.42, schaden: 9.4, reichweite: 110, hoehe: 36 }
    },
    kralle: {
      name: 'Kralle', beschreibung: 'Groß, langer Greifarm, starke Treffer', bild: 'kran', ton: 0.62,
      hueft: 104, rumpf: 76, kopfAbstand: 24, kopfR: 18, brust: 118, breite: 34,
      oberschenkel: 55, unterschenkel: 55, fuss: 19, beinAbstand: 18, beinDehnung: 1.2,
      oberarm: 60, unterarm: 62, hand: 17, armDehnung: 1.08, hinterArm: 0.62, schulterX: 4,
      tempo: 120, sprung: 540, schrittweite: 62,
      ducken: { hueft: 32, neigung: -0.22, stauchen: 0.46, kopfAbstand: 14 },
      rumpfR: 24, beinR: 9,
      schlag: { tHit: 0.22, tEnde: 0.54, schaden: 9.6, reichweite: 148 },
      tritt:  { tHit: 0.24, tEnde: 0.68, schaden: 10.2, reichweite: 196, hoehe: 40 }
    }
  };

  if (typeof module !== 'undefined') module.exports = BK;
})(typeof window !== 'undefined' ? window : globalThis);
