// Alle Werte, die das Rennen leichter oder schwerer machen, an EINER Stelle.
// Jetzt gibt es nur "mittel". Fuer "leicht" und "schwer" kommt spaeter je ein Block
// mit denselben Namen hinzu (Gegner langsamer oder schneller, weniger oder mehr Hindernisse ...).

var Rennen = window.Rennen || {};
window.Rennen = Rennen;

Rennen.Schwierigkeit = {

  stufen: {
    mittel: {
      name: 'mittel',

      runden: 2,

      // --- Gegner (7 Stueck) ---
      // Reisetempo als Anteil des Hoechsttempos des Spielers (ohne Turbo), schnellster zuerst.
      gegnerTempo: [0.93, 0.91, 0.895, 0.88, 0.865, 0.85, 0.835],
      gegnerSchwankung: 0.035,       // Tempo schwankt langsam um diesen Anteil auf und ab
      gegnerUebersehen: [0.03, 0.05, 0.07, 0.08, 0.09, 0.10, 0.12],  // Wahrscheinlichkeit, ein Hindernis zu uebersehen
      gegnerSicht: 26,               // so viele Teilstuecke schauen die Gegner voraus
      gegnerKurve: 0.93,             // wie dicht am Grenztempo sie durch Kurven fahren
      // Das Feld zusammenhalten: nur ausserhalb der Sichtweite (220 Teilstuecke) wird das Tempo
      // der Gegner leicht angepasst. Was man sieht, faehrt rein nach den eigenen Werten.
      gummiband: { innen: 230, aussen: 600, bremsen: 0.06, aufholen: 0.05 },

      // --- Strecke ---
      fliehkraft: 0.33,              // Schub nach aussen in Kurven (Grenztempo = 1 / (Kurve * Fliehkraft))
      hindernisseProRunde: 30,       // Ereignisse (einzeln, doppelt, Slalom, Pfuetze) je Runde
      hindernisAbstand: 30,          // mindestens so viele Teilstuecke zwischen zwei Ereignissen
                                     // (Mit dem echten Lenktempo braucht ein Wechsel um eine Spur, 0,667, rund 18 Teilstuecke, ueber die ganze
                                     //  Strasse rund 60: Das Ausweichen zwischen zwei Ereignissen geht also. Was weiter reicht, prueft die Durchfahrt.)

      // Durchfahrt: Zwischen den harten Hindernissen (Fels, Baumstamm) bleibt immer ein Weg. Ein neues Ereignis, das den Weg
      // sperren wuerde, wird nicht gesetzt. Gerechnet wird mit dem echten Lenktempo, aber nur mit einem Teil davon.
      durchfahrt: {
        luecke: 2,                   // freie Luecke zwischen zwei Hindernissen (oder Hindernis und Strassenrand): mindestens so viele Autobreiten
        lenkZuschlag: 0.45,          // nur so viel vom Lenktempo (lenkTempo in fahren.js) zaehlt: die Lenkung braucht Zeit, und der Daumen ist nicht perfekt (Wert durch die Pruefung pruefen-durchfahrt.js bestaetigt)
        kurveTempo: 1.0,             // in Kurven faehrt man mit diesem Anteil vom Hoechsttempo (1 = Vollgas: die Fliehkraft schiebt am staerksten)
        reaktion: 4,                 // Sicherheitsabstand in Teilstuecken vor und nach jedem Hindernis (die Lenkung hinkt dem Daumen etwas nach)
        umblick: 150                 // so viele Teilstuecke vor und nach dem neuen Ereignis werden geprueft
      },
      sterneProRunde: 50,            // etwa so viele Sterne je Runde

      // --- Verkehr: langsamere Autos, die in unsere Richtung fahren (verkehr.js) ---
      // Jedes Verkehrsauto fährt mit gleichbleibendem Tempo im Kreis (immer in einer Spur, Spurwechsel selten). Wo es zu welcher
      // Zeit ist, folgt nur aus der Streckennummer und der Rennzeit. Wer es von hinten oder der Seite trifft, wird wie von einem
      // Fels getroffen (hartTempoRest, schleuderZeit). proRunde = 0 schaltet den Verkehr aus.
      verkehr: {
        proRunde: 6,                 // so viele Verkehrsautos fahren auf der Strecke (etwa je Runde)
        tempo: [0.45, 0.65],         // Reisetempo als Anteil des Hoechsttempos des Spielers (ohne Turbo)
        treffer: 0.14,               // halbe Breite der Trefferflaeche (wie der Fels); getroffen wird nur, wenn man schneller ist
        wechselWahrscheinlichkeit: 0.75, // so viele Autos wechseln ueberhaupt je einmal die Spur (die anderen bleiben in ihrer)
        wechselMax: 2,               // hoechstens so viele Spurwechsel je Runde (zwei Wechsel liegen mindestens eine halbe Runde auseinander)
        wechselAbstand: [0.5, 0.9],  // Abstand zum naechsten Wechsel in Runden (Teil einer Runde)
        blinkerZeit: 1.8,            // Sekunden Blinker vor dem Wechsel (mindestens 1,5)
        wechselZeit: 3.0,            // Sekunden, die der Spurwechsel selbst dauert (langsam)
        abstand: 1300,               // so nah (Welteinheiten) duerfen zwei Verkehrsautos in benachbarten Spuren nie kommen
        spurAbstand: 0.5,            // ... wenn ihre Spuren weniger als so weit auseinander liegen
        horizont: 2.6,               // so viele Runden weit wird der Verkehr geplant und geprueft
        versuche: 60,                // Versuche je Auto, eine passende Fahrt zu finden (sonst faehrt das Auto nicht mit)
        lueckeExtra: 0.12,           // neben einem Verkehrsauto und Hindernissen muss der freie Weg so viel breiter sein als bei Hindernissen allein (das Auto bewegt sich)
        nachlauf: 3,                 // so viele Teilstuecke vor und hinter einer Hindernis-Enge gilt die Stelle fuer Verkehr auch als eng (Ueberholen dauert)
        sperrMax: 150                // so viele Teilstuecke darf ein Auto auf seiner ganzen Fahrt hoechstens zusammen mit Hindernissen die Strasse sperren (sonst wird es nicht gesetzt)
      },

      // --- Zusammenstoss ---
      schleuderZeit: 1.0,            // Sekunden Schleudern nach hartem Treffer (Fels, Baumstamm)
      unverwundbarDanach: 1.5,       // Sekunden unverwundbar nach dem Schleudern
      hartTempoRest: 0.35,           // Tempo nach hartem Treffer (Anteil)
      rutschZeit: 0.8,               // Sekunden Rutschen in der Pfuetze
      rutschTempoRest: 0.88,
      autoBremsen: 0.97,             // Auffahren: hinteres Auto faehrt hoechstens so schnell wie das vordere

      // --- Sterne und Turbo ---
      turbo: { sterne: 10, zeit: 3, faktor: 1.28 }
    }
  },

  // --- Anpassung der Gegner (Niveau) ---
  // Jeder Stellplatz der Garage hat ein eigenes Niveau von 0 (sehr leicht) bis 10 (sehr schwer).
  // "mittel" oben entspricht etwa Niveau 8,3. Das Niveau wird nur ZWISCHEN den Rennen angepasst
  // (niveau.js) und dem Spieler nie gezeigt.
  niveau: {
    start: 7.2,             // erstes Rennen: etwas leichter als "mittel"
    min: 0, max: 10,
    tempo: [0.5, 1.08],     // Faktor auf das mittlere Gegnertempo bei Niveau 0 und 10
    streuung: 0.30,         // Abstand zwischen dem schnellsten und dem langsamsten Gegner (Anteil vom mittleren Tempo)
    tempoMax: 1.03,         // schneller als dieser Anteil vom Hoechsttempo faehrt kein Gegner
    uebersehen: [2.6, 0.5], // Faktor auf gegnerUebersehen bei Niveau 0 und 10
    sicht: [14, 26],        // so viele Teilstuecke schauen die Gegner voraus (Niveau 0 und ab "sichtBis")
    sichtBis: 7,
    // Auf niedrigem Niveau (unter "hindernisBis") weniger und weichere Hindernisse
    hindernisBis: 6,
    hindernisse: [12, 30],      // Ereignisse je Runde bei Niveau 0 und ab "hindernisBis"
    hartTempoRest: [0.6, 0.35], // Tempo nach hartem Treffer
    schleuderZeit: [0.6, 1.0],
    // Bewertung nach dem Rennen: Platz und Zeitabstand ergeben eine Zahl rho (0 = klar gewonnen,
    // 2,5 = Mitte von Platz 3, 7,5 = weit hinten). Ziel ist rho um "ziel".
    ziel: 2.5,
    toterBereich: 0.35,     // so nah am Ziel wird nichts geaendert
    hoch: 0.5,              // Niveau je rho-Einheit nach oben (zu gut gefahren)
    runter: 0.85,           // Niveau je rho-Einheit nach unten (zu schlecht gefahren): schneller als hoch
    maxHoch: 0.9,           // groesste Aenderung je Rennen
    maxRunter: 2.2,
    siegSpanne: 0.03,       // Vorsprung als Anteil der Rennzeit, ab dem rho ganz bei 0 liegt
    letzterSpanne: 0.06     // Rueckstand als Anteil der Rennzeit, ab dem rho bei 8 liegt
  },

  waehle: function (name) {
    return Rennen.Schwierigkeit.stufen[name || 'mittel'];
  }
};
