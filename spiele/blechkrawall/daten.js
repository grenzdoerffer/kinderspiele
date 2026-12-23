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
    deckStarre: 0.14,          // gedeckt: kurze Starre
    deckAnteil: 0.18,          // gedeckt verliert man höchstens ein Fünftel
    deckWeite: 40,             // decken geht nur, wenn der Angriff bis auf so viel heranreicht
    reibung: 9,                // wie schnell der Rückstoß ausläuft (je Sekunde)
    folgeAbstand: 55,          // Lücke jenseits der Reichweite des Angreifers
    folgeSchutz: 0.9,          // so lange danach nicht treffbar
    sitzPause: 2.8,            // Verlierer sitzt, dann volle Akkus
    aufstehen: 0.7,
    schlagGehen: 0.7,          // Lauftempo während eines Schlags
    luftLenkung: 1.0,          // Anteil der Lauf-Geschwindigkeit in der Luft
    startAbstand: 300,
    rundenZeit: 60,            // Sekunden je Runde
    siegRunden: 2,             // so viele Runden gewinnen den Kampf
    zaehlen: 1.8,              // "3, 2, 1" vor jeder Runde
    rundenPause: 2.8,          // Jubeln und Sitzen nach einer Runde
    rueckstossAnteil: 0.6,     // gedeckt: so viel vom Rückstoß
    stillAnteil: 0.5,          // gedeckt: so viel vom Stillstand
    uebungAusholen: 1.6        // Übung: so langsam holt der Gegner beim Decken aus
  };

  // Arenen: Hintergrundbild (bilder/<bild>.webp) und Gefahr. Reihenfolge = Reihenfolge auf dem Startbild.
  BK.ARENEN = {
    dock:    { name: 'Trockendock', beschreibung: 'Spring über die Welle', bild: 'dock', gefahr: 'welle' },
    schrott: { name: 'Schrottplatz', beschreibung: 'Weg vom Magneten', bild: 'schrott', gefahr: 'magnet' },
    mole:    { name: 'Leuchtturm', beschreibung: 'Bleib weg vom Rand', bild: 'mole', gefahr: 'sturm' }
  };
  // pause: Ruhe bis zur nächsten Warnung (von, bis). warnung: so lange vorher zu sehen. dauer: danach vorbei.
  // schaden: Akku. weg: so weit wird man geschoben. Alles gilt für beide Roboter gleich.
  BK.GEFAHREN = {
    welle:  { pause: [8, 12], warnung: 1.5, dauer: 2.5, tempo: 420, breite: 20, hoehe: 24, schaden: 6, weg: 120, benommen: 0.5, ruf: 'Spring!' },
    magnet: { pause: [8, 12], warnung: 1.9, dauer: 2.6, greifen: 0.3, halten: 1.8, breite: 58, unten: 250, schaden: 6, benommen: 0.45, ruf: 'Weg vom Magneten!' },
    sturm:  { pause: [8, 12], warnung: 2.5, dauer: 1.2, schlag: 0.25, zone: 150, schaden: 6, weg: 170, benommen: 0.5, ruf: 'Weg vom Rand!' }
  };

  // Stufen des selbst spielenden Gegners (ki.js). reaktion: so alt ist, was er vom Gegenüber sieht (s).
  // gefahr: Anteil der Arena-Gefahren, denen er ausweicht. folge: Schläge nacheinander. autoDeckung: wer stehen bleibt, deckt sich von selbst.
  // Je Roboter, den der Gegner spielt (bo/kralle): deck/weich: Anteil der gesehenen Angriffe, die er deckt /
  // denen er ausweicht. pause: Ruhe nach dem Angriff (s). rueckzug: Anteil, nach dem er zurückweicht.
  // strafe: nutzt Fehlschläge aus. naehe: bevorzugter Abstand als Anteil der eigenen Reichweite.
  // lust: Sprünge. Abgestimmt mit werkzeuge/blechkrawall-kaempfe.js; nach Änderungen Prüfprogramm laufen lassen.
  BK.STUFEN = {
    leicht: {
      name: 'Leicht', gefahr: 0.35, reaktion: 0.70, folge: [1, 1], autoDeckung: true,
      bo: { pause: [2.3, 2.5], deck: 0.03, weich: 0.04, rueckzug: 0.6, strafe: 0.07, naehe: 0.75, lust: 0.33 },
      kralle: { pause: [1.9, 2.26], deck: 0, weich: 0, rueckzug: 0.14, strafe: 0.61, naehe: 0.89, lust: 0.07 }
    },
    mittel: {
      name: 'Mittel', gefahr: 0.6, reaktion: 0.45, folge: [2, 3], autoDeckung: false,
      bo: { pause: [0.59, 0.79], deck: 0.17, weich: 0.16, rueckzug: 0.46, strafe: 0, naehe: 0.64, lust: 0.76 },
      kralle: { pause: [1.65, 4.3], deck: 0.44, weich: 0, rueckzug: 1, strafe: 0.35, naehe: 0.79, lust: 0.51 }
    },
    schwer: {
      name: 'Schwer', gefahr: 0.9, reaktion: 0.28, folge: [2, 3], autoDeckung: false,
      bo: { pause: [0.83, 2.53], deck: 0.6, weich: 0.23, rueckzug: 0.2, strafe: 0.45, naehe: 0.81, lust: 0.06 },
      kralle: { pause: [2.78, 3.8], deck: 0.47, weich: 0.29, rueckzug: 0.22, strafe: 0.56, naehe: 1.09, lust: 0.3 }
    }
  };

  // Art zu kämpfen je Roboter, soweit die Stufe nichts anderes sagt (auch für die Prüf-Automaten).
  BK.STIL = {
    bo:     { naehe: 0.84, lust: 0.7, tritt: 0.35 },
    kralle: { naehe: 0.91, lust: 0.05, tritt: 0.45 }
  };

  // Gegner-Arten des früheren Prüfstands (nur noch für die Prüfprogramme). "wartet": Pause zwischen zwei Angriffen (von, bis); "ausholen": Treffermoment
  // mindestens so lang (gut zu sehen).
  BK.GEGNER = {
    still:   { name: 'Steht still' },
    langsam: { name: 'Schlägt langsam', wartet: [2.0, 3.0], ausholen: 0.6 },
    schnell: { name: 'Schlägt schnell', wartet: [1.0, 1.5], ausholen: 0 }
  };

  BK.ROBOTER = {
    bo: {
      name: 'Bo', beschreibung: 'Klein und blitzschnell', bild: 'boje', ton: 1.6,
      hueft: 42, rumpf: 44, kopfAbstand: 26, kopfR: 17, brust: 75, breite: 36,
      oberschenkel: 22, unterschenkel: 22, fuss: 12, beinAbstand: 14, beinDehnung: 1.35,
      oberarm: 22, unterarm: 22, hand: 14, armDehnung: 1.35, hinterArm: 1, schulterX: 8,
      tempo: 237, sprung: 680, schrittweite: 34,
      ducken: { hueft: 14, neigung: 0.15, stauchen: 0.72, kopfAbstand: 14 },
      rumpfR: 33, beinR: 8,
      schlag: { tHit: 0.09, tEnde: 0.24, schaden: 6, reichweite: 100 },
      tritt:  { tHit: 0.115, tEnde: 0.29, schaden: 8, reichweite: 108, hoehe: 36 },
      // Wirkung eines Treffers, den dieser Roboter landet
      folgeMax: 3, folgeZeit: 0.9, rueckstoss: 128, still: 0.05, benommen: 0.31,
      wucht: 0, funken: 8, funkenTempo: 190, schrauben: 2, wackeln: 2
    },
    kralle: {
      name: 'Kralle', beschreibung: 'Groß, schwer und stark', bild: 'kran', ton: 0.62,
      hueft: 104, rumpf: 76, kopfAbstand: 24, kopfR: 18, brust: 118, breite: 34,
      oberschenkel: 55, unterschenkel: 55, fuss: 19, beinAbstand: 18, beinDehnung: 1.2,
      oberarm: 60, unterarm: 62, hand: 17, armDehnung: 1.08, hinterArm: 0.62, schulterX: 4,
      tempo: 82, sprung: 470, schrittweite: 62,
      ducken: { hueft: 32, neigung: -0.22, stauchen: 0.46, kopfAbstand: 14 },
      rumpfR: 24, beinR: 9,
      schlag: { tHit: 0.35, tEnde: 0.87, schaden: 12, reichweite: 143 },
      tritt:  { tHit: 0.43, tEnde: 0.95, schaden: 15, reichweite: 196, hoehe: 40 },
      folgeMax: 2, folgeZeit: 1.7, rueckstoss: 380, still: 0.13, benommen: 0.37,
      wucht: 1, funken: 22, funkenTempo: 340, schrauben: 8, wackeln: 9
    }
  };

  if (typeof module !== 'undefined') module.exports = BK;
})(typeof window !== 'undefined' ? window : globalThis);
