# Projekt Kinderspiele

Einfache Browser-Spiele (nur HTML, CSS, JavaScript, keine externen Bibliotheken) für ein Kind im Grundschulalter, nur privat. Auslieferung über GitHub Pages. Der Auftraggeber kann nicht programmieren, testet auf dem iPad und meldet Ergebnisse zurück. Die Planung läuft in einem separaten Chat.

## Gerät
- iPad 11. Generation, iPadOS 26.6.1, nur Touch. Start als Web-App vom Home-Bildschirm.
- Keine Safari-Funktionen, die nur in den neuesten Versionen laufen. Bei neuen Funktionen die nötige Mindestversion nennen.

## Datenschutz und Inhalte
- Kein Konto, keine Werbung, keine Käufe, keine Datenerfassung, keine Netzwerkzugriffe beim Spielen. Spielstände und Bestwerte nur lokal auf dem Gerät.
- Öffentliches Repository: keine Namen, Fotos oder persönlichen Daten in Code, Inhalten oder Commits. Commits mit der noreply-Adresse.
- Musik und Grafik nur selbst erzeugt oder lizenzfrei. Gekaufte MP3s nie ins Repository.
- Keine Nachbauten bekannter Spiele, Figuren oder Marken (auch nicht Minecraft). Keine Pixel-Optik.

## Spiele
- Texte auf Deutsch, kurz und einfach. Nur Text und Sound, keine Sprachausgabe.
- "Zurück" geht immer nur eine Stufe zurück: aus dem laufenden Spiel und aus dem Ergebnis zum Startbild des Spiels, vom Startbild zur Startseite. Ohne Rückfrage, ein Abbruch zählt nicht. Gilt auch für neue Bildschirme und Spiele.
- Audio erst nach der ersten Berührung starten (iOS).
- Menüs sind mit dem Finger wischbar, wenn sie nicht auf den Bildschirm passen; laufende Spiele nie. Beim nächsten Auftrag an Orca, Pferdesport, Dächerkatze oder Frechdachse dort mitprüfen (sie sperren das Wischen ebenfalls; Vorbild `wischbar` in `spiele/rennen/steuerung.js`).
- Mindestens zwei Schwierigkeitsstufen je Spiel, große Touch-Flächen, klares Feedback.
- Bei Rhythmus- und Reaktionsspielen Touch-Verzögerung und Timing auf dem iPad beachten.

## Obere Leiste als App (iPadOS 26)
- Nie `apple-mobile-web-app-status-bar-style` setzen (`black-translucent` macht oben unscharf). `viewport-fit=cover` bleibt.
- Jede Seite: `css/leiste.css` einbinden und als erstes Element in `<body>` `<div class="ios-leiste" aria-hidden="true" style="background-color: #…"></div>`. Deckende Farbe passend zum oberen Bildrand, Uhrzeit lesbar. Aussehen nur in `css/leiste.css`.
- Als App beginnt die Seite unter der Statuszeile, der obere sichere Rand ist 0: keine festen Mindestabstände für die App-Ansicht.
- Höhen mit `100dvh` oder `100%` (mit Ersatz für ältere Geräte), nicht mit `100vh`/`100lvh`.
- `node werkzeuge/zurueck-pruefen.js` (ohne Angabe) prüft auch den Streifen auf allen Seiten. Die Unschärfe selbst zeigt nur ein echtes iPad, mit neu angelegtem Symbol.

## Zurück-Knopf und Bezeichnungen
- "Zurück" steht auf jedem Bildschirm oben links (Startbild, Spiel, Ergebnis, Pause, Einstellungen und alle Unterseiten): 10 px vom sicheren Geräterand, 112 x 52 px, Pfeil plus "Zurück". Je Bildschirm genau ein Zurück-Knopf, auch statt eines "Fertig", das nur zurückführt.
- Lage, Größe und Pfeil kommen nur aus `css/zurueck.css` (Klasse `zurueck-knopf`, im Spiel vor der eigenen Stildatei einbinden). Ein Spiel setzt nur Farben (`--zk-grund`, `--zk-farbe`, `--zk-rand`, `--zk-schatten`). Den Knopf direkt in den Bildschirm legen, nicht in einen Kasten mit `transform`; verdeckt ihn ein Inhaltskasten, hilft `z-index` im Spiel.
- Würde etwas verdeckt, rückt der Inhalt, nie der Knopf (frei halten: `--zk-breite` 132 px, `--zk-hoehe` 72 px). Auf gewischten Seiten bleibt der Knopf stehen. Im Druck erscheint er nicht.
- Der Knopf zum Losspielen heißt "Start" (Ausnahmen: Startsignal im Rennen, Knöpfe der Modenschau). Ohne Rekord steht "noch kein Rekord", nie "Rekord 0".
- Technische Messzeilen sind aus und nur über einen Zusatz in der Adresse einschaltbar (Rennen: `?messen`, an eine vorhandene Nummer mit `&messen`).
- Nach Änderungen an Bildschirmen `node werkzeuge/zurueck-pruefen.js [spiel]` (Edge); es muss "GESAMT: OK" melden. Ein neues Spiel dort bei `SEITEN` eintragen.
- Blechkrawall hat noch eigene Regeln für seinen Knopf (im Kampf 8 px / 6 px vom Rand) und wird bei dessen nächstem Umbau auf `css/zurueck.css` umgestellt.

## Arbeitsweise
- Stand holen: Zu Beginn `git fetch` mit GIT_TERMINAL_PROMPT=0 und GCM_INTERACTIVE=never und höchstens 30 Sekunden Zeitlimit. Hängt es oder will es eine Anmeldung: sofort abbrechen und melden, nicht warten. Neuere Commits auf GitHub sind normal (mehrere Sitzungen veröffentlichen gleichzeitig auf main, siehe "Arbeitsordner je Spiel"). Versions- und Commit-Angaben im Auftrag sind nur Orientierung. Gibt es keine ungespeicherten Änderungen und keine eigenen, nicht gepushten Commits, ohne Rückfrage origin/main zusammenführen (`git merge --ff-only origin/main`, sonst `git merge --no-edit origin/main`) und weiterarbeiten.
- Anhalten und nachfragen nur, wenn: ungespeicherte Änderungen oder eigene, nicht gepushte Commits da sind, das Zusammenführen Konflikte hat, oder die neuen Commits den Auftrag unmöglich oder widersprüchlich machen. Kleine Abweichungen (Knopf heißt anders, Teil schon erledigt) selbst sinnvoll anpassen und im Bericht nennen.
- Nie zurücksetzen, nie force-push, nichts zurücknehmen, was in neueren Commits steht.
- Stand lesen sparsam: git status, git log -3 --oneline, den jüngsten Bericht in der Laufmappe. Code nur öffnen, wenn die Aufgabe ihn braucht. Jeder Befehl mit Zeitlimit.
- Kleine Schritte, nach jedem Schritt ein lauffähiger Stand. Bei jeder Änderung die Versionsnummer des betroffenen Spiels erhöhen, und zwar nur mit `python version-setzen.py <spiel> X.Y` (nie von Hand; `<spiel>` ist der Ordnername unter `spiele/`, für die Startseite `start`). Das Skript setzt `spiele/<spiel>/version.txt`, den Text "Version X.Y" und `?v=X.Y` an allen Datei- und Seitenlinks dieses Spiels (auch "Zurück" zur Startseite) und auf der Startseite die Kachel dieses Spiels, sonst nichts. So ändert eine Veröffentlichung nur den Ordner des Spiels und dessen Kachel-Zeile, und das iPad lädt nach jedem Update alle Dateien neu (Safari-Zwischenspeicher). Neue Dateien und Links in HTML-Seiten einfach schreiben, das Skript ergänzt das Anhängsel; Links in JavaScript auf `.html`-Seiten brauchen es von Anfang an (`'…index.html?v=X.Y'`). Vor jedem Commit `python version-setzen.py` ohne Angaben ausführen, es muss "OK" melden und Links ohne `?v=` bemängeln. Startseite (`start`) und gemeinsame Dateien (Symbole, Manifest, `css/`, `js/`): eigene Nummer, Änderung nur in der Sitzung von C:\SPIELE; ändern sich Symbole oder Manifest, danach zusätzlich die Nummer jedes Spiels erhöhen, damit das iPad sie neu lädt. Die Startseite prüft beim Öffnen ungepuffert, ob sie veraltet ist, und lädt sich dann neu.
- Am Ende eine kurze Erklärung ohne Fachjargon und eine Testanleitung für das iPad in einfachen Schritten.
- Node ist auf diesem PC installiert (`node --version`: v26.15.1), nur für Prüfungen; die Spiele brauchen es nicht.
- Offline-Fähigkeit gibt es vorerst nicht, sie kommt später bei Bedarf. Die Datei `sw.js` meldet alte Service Worker ab, bleibt vorerst liegen und kann später gelöscht werden.
- Einfache Aufgaben erledigt teilweise ein lokales Modell (qwen3-coder über Ollama) auf einem eigenen Zweig. Das normale Claude Code prüft diese Änderungen vor der Übernahme.
- Laufmappe: Am Ende jeder Aufgabe den Abschlussbericht zusätzlich als Datei in `C:\SPIELE-LAUFMAPPE\berichte\` ablegen (eigenes, privates Repository). Dateiname `JJJJ-MM-TT_HHMM_kurzer-titel.md`. Ablegen nur mit `python C:\SPIELE-LAUFMAPPE\bericht-ablegen.py berichte\DATEI.md`: Es committet ausschließlich diesen einen Bericht und die Statusdateien (nie `git add -A` oder `commit -a` dort), holt den Stand und pusht, bei Ablehnung durch eine gleichzeitige Sitzung wiederholt es das. Der Bericht enthält: Aufgabe, was gemacht wurde, was geprüft wurde, offene Fragen, Testanleitung. Am Anfang steht, wer berichtet: "Claude Code" oder "lokale KI". Keine persönlichen Daten im Bericht.

## Status jedes Auftrags
Jede Sitzung (auch die lokale KI) hält für jeden Auftrag mit Änderungen eine Statusdatei in `C:\SPIELE-LAUFMAPPE\status\` aktuell, damit der Planungs-Chat sieht, was läuft. Reine Fragen ohne Änderung brauchen keinen Eintrag.
- Gleich zu Beginn, vor allem anderen: `python C:\SPIELE-LAUFMAPPE\status.py neu <spiel> "Kurzer deutscher Titel"` (setzt "laeuft"; `<spiel>` wie bei den Versionen, für Gemeinsames `start`). Die ausgegebene Kennung für den Auftrag merken.
- Danach: `python C:\SPIELE-LAUFMAPPE\status.py setzen <kennung> <status> --hinweis "Ein Satz."`, optional `--version X.Y` und `--bericht berichte\DATEI.md`, sobald bekannt.
- Genau vier Status: `laeuft`, `wartet-auf-andre`, `fertig`, `abgebrochen`. `wartet-auf-andre` vor jeder Rückfrage und jeder Freigabe setzen, nach der Antwort wieder `laeuft`, am Ende `fertig` oder `abgebrochen`. `fertig` bzw. `abgebrochen` und `--bericht` vor dem Ablegen des Berichts setzen, dann kommt der Endstand mit ins Repository.
- Dauert ein Auftrag lange, zwischendurch erneut `laeuft` setzen: nach 3 Stunden ohne Änderung erscheint er als "unklar".
- Übersicht aller nicht fertigen Aufträge: `python C:\SPIELE-LAUFMAPPE\status.py`.
- Meldet das Werkzeug einen Fehler oder fehlt es: kurz melden und weiterarbeiten, nie deswegen anhalten.
- In Titel und Hinweis keine Namen oder persönlichen Daten. Für den Status selbst ist kein Commit nötig; die Dateien kommen mit dem nächsten Bericht ins Repository.

## Arbeitsordner je Spiel
Mehrere Sitzungen arbeiten gleichzeitig, jede in ihrem Ordner, alle auf `main`, ein Repository, eine Webseite:
| Ordner | Spiel / Zuständigkeit | Befehl für Versionen |
|---|---|---|
| C:\SPIELE | Startseite und Gemeinsames | `start` |
| C:\SPIELE-RHYTHMUS | Rhythmus | `rhythmus` |
| C:\SPIELE-RENNEN | Rennen | `rennen` |
| C:\SPIELE-ORCA | Orca-Sprung | `orca` |
| C:\SPIELE-SEIFENBLASEN | Seifenblasen | `seifenblasen` |
| C:\SPIELE-SUDOKU | Sudoku | `sudoku` |
| C:\SPIELE-WUERFEL | Würfel | `wuerfel` |
| C:\SPIELE-PFERDESPORT | Pferdesport | `pferdesport` |
| C:\SPIELE-MODENSCHAU | Modenschau | `modenschau` |
| C:\SPIELE-KATZE | Dächerkatze | `daecherkatze` |
| C:\SPIELE-FRECHDACHSE | Frechdachse | `frechdachse` |
| C:\SPIELE-BLECHKRAWALL | Blechkrawall | `blechkrawall` |
- Eine Sitzung ändert nur den Ordner ihres Spiels (`spiele/<spiel>/`) und höchstens dessen Kachel auf der Startseite. Anderes (Startseite, Gemeinsames, andere Spiele) nur in C:\SPIELE und nur, wenn der Auftrag es verlangt. Zum Rhythmusspiel gehören fachlich auch `werkzeuge/lied-pruefen.py` und `bilder/begleiter/`; beides darf aus C:\SPIELE-RHYTHMUS geändert werden.
- Veröffentlichen nach dem Commit mit `python werkzeuge/veroeffentlichen.py`: holt den Stand, führt neuere Veröffentlichungen anderer Sitzungen zusammen, prüft, pusht (`HEAD:main`), wiederholt bei Ablehnung. Ohne Rückfrage; angehalten wird nur bei einem echten Konflikt (es nimmt das Zusammenführen zurück und nennt die Dateien). Ein Ordner auf einem anderen Zweig (Rennen: `rennen`) führt `origin/main` zuerst hinein; das Skript tut das ebenfalls.
- Neues Spiel: `python werkzeuge/neuer-arbeitsordner.py <name>` legt `C:\SPIELE-<NAME>` als frische Kopie auf main an. Das Spiel braucht `spiele/<name>/` mit `version.txt` und eine Kachel auf der Startseite (diese Tabelle ergänzen).
- Bei ungespeicherten oder nicht gepushten Änderungen in einem Ordner anhalten und melden. Nie force-push.

## Kacheln der Startseite
Jedes Spiel hat auf der Startseite eine Kachel mit eigenem Bild `spiele/<spiel>/kachel.webp` (Liederheft: `liederheft/kachel.webp`): Hochformat 3:4, 720 × 960, ohne Schrift im Bild. Unten legt die Startseite einen dunklen Verlauf und den Namen darüber, also dort nichts Wichtiges zeichnen. Neues Spiel: Bild in den Spielordner, Block `<a class="kachel">` mit `<img>` und Name in `index.html` anfügen, Links mit `?v=` der Version des Spiels, Herkunft in `LIZENZEN.md`. Ein Spiel tauscht sein Bild selbst: Datei ersetzen und seine Version erhöhen. Rahmen, Größe und Schrift sind Sache der Startseite (`css/stil.css`); dort sind Spalten und Reihen (`--spalten`, `--reihen`) für bis zu 12 Kacheln eingestellt, darüber lässt sich wischen.

## Bildschirme im Rhythmusspiel
Das Startbild zeigt nur die Liedkacheln (alle ohne Scrollen, ausgelegt für bis zu 10) sowie "Einstellungen" und "Zurück". Ein Tipp auf ein Lied startet es; werden die Klaviertöne noch geladen, erscheint "Lädt ..." und das Lied startet von selbst. Alles Wählbare (Stufe, Strophen, Text, Begleiter) und die Versionszeile mit der Klavier-Nennung stehen auf der Seite "Einstellungen"; dort gehört auch Neues hin, nicht auf das Startbild. "Zurück" aus den Einstellungen führt zu den Liedern.

## Begleiter im Rhythmusspiel
Der Begleiter neben den Spuren ist in den Einstellungen wählbar oder mit "Keiner" abwählbar; dann nutzt das Spielfeld die Breite (Wahl lokal gespeichert, Schlüssel `kinderspiele.rhythmus.begleiter`, `keiner` = abgewählt). Neuen Begleiter ergänzen:
1. Ordner `bilder/begleiter/<ordner>/` (Kleinbuchstaben, ohne Umlaute) mit genau diesen sechs Bildern, je PNG (bevorzugt) oder SVG, quadratisch: `normal`, `froh`, `sehr-gluecklich`, `traurig`, `sehr-traurig`, `streicheln` (die Hand, die über den Kopf streicht).
2. In `spiele/rhythmus/begleiter.js` eine Zeile `{ name: 'Anzeigename', ordner: '<ordner>' }` anfügen.
3. `python version-setzen.py X.Y`, danach ohne Nummer prüfen. Verhalten und Code bleiben für alle Begleiter gleich. Keine Begleiter nach bekannten Figuren.
Anleitung für die Zeichnungen: `C:\SPIELE-LAUFMAPPE\grafik\begleiter-anleitung.md`.

## Stufen und Spuren im Rhythmusspiel
- Stufen stehen in `spiele/rhythmus/lieder.js` (`STUFEN`): Das Rhythmusspiel hat zwei Stufen, Leicht (interner Name `leicht`, 5 Tasten) und Klavier (`klavier`). Vorausgewählt ist Leicht; eine unbekannte gespeicherte Stufe gilt als Leicht. Die Wahl ist lokal gespeichert (Schlüssel `kinderspiele.rhythmus.stufe`). Interne Namen nie ändern: Rekorde hängen daran (`kinderspiele.rhythmus.rekord.<lied>.<stufe>`).
- Stufe Klavier (`klavier`, `klaviatur: true`): echte Klaviertastatur, Bereich je Lied aus der Melodie (je eine weiße Taste Rand, mindestens 8), weiße Tasten mindestens 44 px, sonst läuft dieses Lied in Leicht (Hinweis beim Einzählen, die gespeicherte Wahl bleibt). Die Melodie spielt nicht von allein. Keine `zuordnung`, `@`-Angaben und die 45-%-Spurregel gelten hier nicht; der Automat muss alle Noten mit "super" treffen.
- Jedes Lied braucht `zuordnung` für jede vorhandene Tastenzahl (derzeit `5: {...}`), 0 = ganz links.
- Eigene Spur einer einzelnen Note: `Ton:Länge@5=2` (Spur 2 bei 5 Tasten); ohne Angabe gilt die Zuordnung nach Tonhöhe. Ein einfaches `@1` ohne Tastenzahl ist nicht erlaubt; das Prüfwerkzeug meldet es als Fehler.
- Das Prüfwerkzeug prüft jedes Lied in allen Stufen (Zuordnung, `@`-Angaben, Spielbarkeit, Automat); `GESAMT: OK` gilt nur, wenn alle Stufen bestehen.

## Strophen im Rhythmusspiel
1 bis 4 Strophen wählbar (Schlüssel `kinderspiele.rhythmus.strophen`, Standard 1): Melodie und Begleitung laufen lückenlos hintereinander, der Schluss nur am Ende. Rekorde: bei 1 Strophe `…rekord.<lied>.<stufe>`, sonst zusätzlich `.<zahl>`. Prüfen mit `python werkzeuge/lied-pruefen.py spiele/rhythmus/lieder.js --lied ID --strophen 3`.

## Liedeinträge der lokalen KI prüfen
Die lokale KI zählt unzuverlässig und meldet Vorgaben als erfüllt, die sie nicht erfüllt hat. Deshalb beurteilt sie ihre Liedeinträge nicht selbst, sondern prüft sie mit `python werkzeuge/lied-pruefen.py DATEI` (Optionen: `--soll "Ton:Länge ..."` oder `--soll-datei` für eine vorgegebene Melodie, `--bericht DATEI.md` für den Berichtsnamen). Das Werkzeug prüft Format samt Begleitung, zählt Noten und Dauer, bewertet die Spielbarkeit und lässt den Test-Automaten im Spiel laufen.
- Die lokale KI überarbeitet den Liedeintrag, bis das Werkzeug `GESAMT: OK` meldet, und übernimmt die Ausgabe des Werkzeugs wörtlich in ihren Bericht.
- Eigene Zählungen oder Aussagen wie "die Melodie stimmt" sind nicht erlaubt; es gilt nur, was das Werkzeug ausgibt.
- Fertige Lieder im Spiel prüft man mit `--lied ID` auf `spiele/rhythmus/lieder.js`; Spielbarkeitswarnungen erscheinen dort nur als Hinweis, weil diese Lieder auf dem iPad abgenommen sind.
- Begleitstile (Feld `begleitung.stil`): `feierlich` (ruhig), `flott` (Jingle Bells) und `wiegend` (Wiegenlied im 3/4-Takt: weicher Bass auf Schlag 1, leiser Akkord auf 2 und 3, kein Schlagzeug, ruhiger Schluss). `wiegend` verlangt `takt: 3`; das Prüfwerkzeug meldet sonst einen Fehler. Akkorde dürfen lang sein, das Muster beginnt in jedem Takt neu.
- Notennamen sind deutsch: C D E F G A H (H = Ton unter dem C, in Stille Nacht Absicht), dazu die Oktave. `B` ist ein Halbton tiefer als H und fast immer ein Tippfehler; das Prüfwerkzeug gibt bei B einen HINWEIS aus ("ist das gewollt?").
- Jeder Liedeintrag kann ein Feld `hintergrund` haben (`'sterne'` oder `'winter'`, gezeichnet in `spiele/rhythmus/hintergruende.js`; ohne Angabe `'sterne'`). Das Prüfwerkzeug kennt das Feld. Neuer Hintergrund: dort eintragen und im Werkzeug bei `HINTERGRUENDE` ergänzen.

## Seifenblasen
Regeln in `spiele/seifenblasen/logik.js` (Stufenwerte in `STUFEN`), Oberfläche in `spiel.js`. Nach Änderungen `python werkzeuge/seifenblasen-pruefen.py` (läuft in Edge, ohne Node); es muss "GESAMT: OK" melden. Rekorde: `kinderspiele.seifenblasen.rekord.<stufe>`, Stufennamen nie ändern.

## Würfel
Würfel für Brettspiele in `spiele/wuerfel/` (1 bis 6 Würfel, einzelne festhaltbar; kein eigenes Startbild, "Zurück" führt direkt zur Startseite). Ausnahme von den Regeln: keine Schwierigkeitsstufen, keine Rekorde. Nach Änderungen `node werkzeuge/wuerfel-pruefen.js`; es muss "GESAMT: OK" melden.

## Sudoku
Rechenteil in `spiele/sudoku/logik.js` (Stufen `leicht` 4×4, `mittel` 6×6, `schwer` 9×9), Oberfläche in `spiel.js`. Nach Änderungen `node werkzeuge/sudoku-pruefen.js`; es muss "GESAMT: OK" melden. Speicher: `kinderspiele.sudoku.stufe`, `kinderspiele.sudoku.bestzeit.<stufe>`, Stufennamen nie ändern.

## Pferdesport
Zurzeit Springreiten, Stufe Leicht (Mittel und Schwer folgen als weitere Einträge in `STUFEN`; bis dahin gilt die Vorgabe "mindestens zwei Stufen" nicht). Weitere Disziplinen (Rennen, Hürden, Trab, Dressur) sollen Pferd, Galopp und Hindernisse mitbenutzen. Trennung in `spiele/pferdesport/`: Regeln `logik.js` (alle Stellwerte in `WERTE`, feste Rechenschritte), Auswahl `daten.js`, Bilder laden `bilder.js` (nur das gewählte Paar, verkleinert auf die Bildschirmgröße, Wechsel gibt frei, im Ritt wird nichts nachgeladen), Lage im Bild `geometrie.js` (ohne Zeichnung, vom Prüfwerkzeug mitbenutzt), Zeichnung `hindernisse.js` und `bild.js`, Ton `ton.js`, Oberfläche `spiel.js`.
- Bilder in `bilder/` (Bildbögen mit Maßen in `pferde.json`; selbst mit KI erzeugt, siehe LIZENZEN.md). `bildmasse.js` wird daraus mit `python werkzeuge/pferdesport-bildmasse.py` erzeugt, nie von Hand ändern.
- Eine Galoppschleife (32 Bilder) ist genau ein Galoppsprung der Regeln; die Hufschläge folgen `aufsetzen` in `bildmasse.js`. Die Sprungbilder verteilen sich über die Flugzeit, danach geht es mit Galoppbild 18 weiter. Verweigern: Bremsbilder, stehen, ausblenden, am Anlauf neu (nie rückwärts).
- Gewertet wird die Flugbahn in Metern: nur die Haltedauer von "Sprung" legt sie fest (kurz 1,1 m hoch und 5,2 m weit, voll 1,9 und 7,6), das Tempo nur, wie schnell sie durchflogen wird. Vorder- und Hinterhufe (je 0,55 m von der Mitte) werden mit Höhe `h` und Tiefe `w` des Hindernisses verglichen. Bild und Wertung müssen übereinstimmen: Das Pferd läuft auf der hinteren Linie, das hintere Stangenende liegt genau auf `h`, alles andere darunter; bei einem sauberen Sprung geht so kein Huf durch die Stange. Bei einem Abwurf rechnet `abwurfPlan` die sichtbare Berührung aus (Pferd kurz etwas tiefer, Stange hüpft entgegen und fällt).
- Ruhige Kamera: ein Maßstab (15,5 m Sichtweite) und eine Bodenlinie je Fenstergröße, Pferd immer an derselben Stelle. Sand, Zaun, Hindernisse, Felder und Fahnen bewegen sich gleich schnell, nur die ferne Landschaft mit 0,15.
- Das Absprungfeld liegt fest (`feld()` in `logik.js`): dort dürfen die Vorderhufe beim Tippen sein, damit ein voll gehaltener Sprung fehlerfrei ist. Die goldene Marke unter den Vorderhufen zeigt genau diesen Punkt. "Perfekt" = fehlerfrei und höchstens 0,45 m neben der Feldmitte, unabhängig von der Höhe.
- Ab `w` 0,6 m stehen zwei Ständerpaare.
- "Schneller" (links, halten) erhöht das Tempo; das Risiko: man ist kürzer über dem Feld (jedes Feld mindestens 0,3 s bei höchstem Tempo). Ein hoher Sprung kostet Tempo, ein kurzer kaum. Kein Zufall, keine Verzögerung beim Absprung.
- Nach Änderungen `node werkzeuge/pferdesport-pruefen.js` und `python werkzeuge/pferdesport-oberflaeche-pruefen.py` (Chrome); beide müssen "GESAMT: OK" melden.
- Bilder in `bilder/` (Bildbögen für galopp, sprung, landung, stopp; Maße in `pferde.json`). Nach einem Bildertausch `python werkzeuge/pferdesport-bildmasse.py` (erzeugt `bildmasse.js`). Galopp und Landung stehen auf fester Bodenzeile, Sprung und Stopp auf der über 5 Bilder geglätteten Unterkante; nichts wird gedreht. Seitlich liegt in jedem Bild die Körpermitte an derselben Stelle (`geometrie.js`); beim Wechsel der Bewegung gleicht `angleichen` (bild.js) nur die Höhe aus. Bei Abwurf sinkt das Pferd im Bild kurz (höchstens 0,5 m), damit die Berührung am hinteren Stangenende sichtbar ist.
- Speicher: `kinderspiele.pferdesport.pferd`, `.reiterin`, `.rekord3.<disziplin>.<stufe>` (`rekord.` und `rekord2.` stammen von früheren Regeln und zählen nicht mehr); Stufen-, Pferde- und Reiterinnen-Kennungen nie ändern (`fuchs` heißt im Spiel "Brauner"). Die Wahl ändert nur das Aussehen.

## Orca-Sprung
Regeln und Bewegung in `spiele/orca/logik.js` (feste Rechenschritte, Stufen `leicht`, `mittel`, `schwer`), Figur in `figur.js` (weitere Figur = Eintrag in `FIGUREN`), Welt und Effekte in `bild.js`, Oberfläche in `spiel.js`. Nach Änderungen `node werkzeuge/orca-pruefen.js`; es muss "GESAMT: OK" melden. Steuerung nur mit vier Pfeilen: unter Wasser lenken Links/Rechts, Hoch gibt Schwung, Runter bremst; in der Luft Links/Rechts = Salto, Hoch/Runter = Schraube, beides = Schraubensalto (PC: Pfeiltasten, Leertaste/Eingabe = Start und Nochmal, Esc = Zurück; Touch: vier Pfeilknöpfe, nur auf Touch-Geräten). Der Schwung (Höchsttempo) wächst mit der Serie sauberer oder perfekter Landungen (ohne Serie etwa 7 bis 8 m Sprunghöhe, nach sechs etwa 22 bis 24 m; `schwungMax` in `logik.js`); dasselbe Kunststück bringt bei Wiederholung weniger, verschiedene im selben Sprung geben einen Bonus; etwa jeder dritte Ring hängt hoch (13 bis 22 m), ganz oben gibt es Mond, Sterne und Nordlicht; auf Leicht richtet die Hilfe bei kleinem Fehler genau aus (Perfekt). Das Eintauchen zählt (Nase voran); beim Absprung gedrückte Pfeile zählen erst nach Loslassen und neuem Drücken; die Landeanteile im Prüfwerkzeug müssen stimmen. Zusätzlich `python werkzeuge/orca-oberflaeche-pruefen.py` (Edge, Tasten und Mehrfach-Berührungen). Speicher: `kinderspiele.orca.stufe`, `kinderspiele.orca.rekord5.<stufe>`, Stufennamen nie ändern.

## Modenschau
Schminken und Anziehen in `spiele/modenschau/`. Neues Teil: Bild groß (1296×1728, deckungsgleich mit `koerper.webp`) nach `bilder/`, klein (432×576) unter demselben Namen nach `bilder/klein/`, und eine Zeile in `teile.js`. Neue Farbe eines Teils (`teil--farbe.webp`): Bild groß und klein plus ein Eintrag in `farben.js`; neue Farbnamen für den Zufall in `spiel.js` (`FAMILIEN`) einordnen. Große Bilder werden erst beim Tragen geladen, Vorschau und Lookbook zeichnen nur aus `klein/`. Besonderheiten (hohe Stiefel, enge Hose, Haare unter Hüten, hintere Krempe) stehen als vierter Wert in `teile.js`; die Ebenenreihenfolge in `ebenen()` in `spiel.js`. Beim Start werden nur die kleinen Bilder der Grundfarben geladen. Schminkumrisse und Farben in `schminke.js`. Jedes Teil braucht in `teile.js` das Feld `merkmale` (ein bis drei), neue Farbnamen gehören in `logik.js` (`FAMILIEN`, für Wünsche `WUNSCHFARBEN`), nicht mehr in `spiel.js`.
Spiel "Modenschau" (ab 1.5): Motto → Gestalten → Laufsteg → Jury (Leicht: Applaus). Rechenteil `logik.js` (Stufen `STUFEN`, Mottos `MOTTOS`, Wünsche, Punkte, Takt), Ablauf und Laufsteg `schau.js`, Musik `musik.js`, Hintergründe `bilder/laufsteg/<motto>.jpg`. Nach Änderungen `node werkzeuge/modenschau-pruefen.js` und `node werkzeuge/modenschau-oberflaeche-pruefen.js` (Edge, etwa 3 Minuten); beide müssen "GESAMT: OK" melden. Auf dem Laufsteg wird die Figur als Ganzes nie gedreht, gespiegelt oder seitlich gestaucht (Bilder sind flach): nur gleichmäßig größer und verschieben. Ab 1.8 geht sie wirklich: `gang.js` biegt jede Bildebene (WebGL 1) über Gelenke; drei Schläge hinten stehen, sieben Schritte (einer je Schlag), vorn stehen; vier Posen (Hüfte, Seitschritt, Hand, Bein). Die Größe wächst je Schlag passend zur Schrittweite (`GANG.lambda`), damit der aufgesetzte Fuß stehen bleibt: Schrittzahl, Horizont, `SCHRITT` oder `SOHLE` nie einzeln ändern, kein Anfahren oder Abbremsen. Neues Teil: die Art je Gruppe setzt `lagen()` in `spiel.js`; lange Kleiderärmel trennt `gang.js` selbst ab. Ohne WebGL läuft die Figur wie in 1.7. Die Oberflächenprüfung überwacht Form (auch jeden Knochen), Lage und das Fußrutschen in jedem Bild. Freies Gestalten ohne Stufen und Ton. Speicher: `kinderspiele.modenschau.looks` (nur die Auswahl, höchstens 30), `kinderspiele.modenschau.rekord.<stufe>`; Dateinamen der Teile, Farbnamen, Stufen- und Motto-Kennungen nie ändern.

## Blechkrawall
Roboterkampf in `spiele/blechkrawall/`, Aufbau in sechs Schritten (bis Schritt 2: Kampf in Runden gegen einen selbst spielenden Gegner, Übung, Kachel). Alle Stellwerte, Roboter und Stufen in `daten.js` (weiterer Roboter = Eintrag plus Zeichnung), Bewegungen, Gelenke und Umriss `posen.js`, Regeln in festen Rechenschritten `logik.js` (Kampf, Übung und der Prüfstand für die Prüfungen), Gegner `ki.js`, Ansicht `kamera.js`, Zeichnung `bild.js` (nur lesen, keine Regeln), Ton `ton.js`, Berührung `steuerung.js`, Oberfläche `spiel.js`. Trefferprüfung und Bild benutzen dieselben Gelenkpunkte: neue Grafik darf Maße und Bewegungen nicht ändern und muss in `umriss` passen (sonst ragt etwas aus dem Bild). Der Gegner drückt nur dieselben Knöpfe wie die Spielerin und liest vom Gegenüber nur Sichtbares, um seine Reaktionszeit verspätet; er bekommt nie Eingaben zu sehen. Die Stufenwerte sind über simulierte Kämpfe abgestimmt (`node werkzeuge/blechkrawall-kaempfe.js 300` zeigt die Siegquoten); Richtwerte mit 10 Punkten Spielraum, Bo und Kralle je Stufe höchstens 25 Punkte auseinander. Nach Änderungen `node werkzeuge/blechkrawall-pruefen.js` und `node werkzeuge/blechkrawall-oberflaeche-pruefen.js` (Edge, mehrere Minuten); beide müssen "GESAMT: OK" melden. Speicher: `kinderspiele.blechkrawall.roboter`, `.stufe`, `.uebung`, `.siege.<roboter>.<stufe>` (`.gegner` stammt aus Version 1); Roboter- und Stufen-Kennungen nie ändern.
Seit 3.0 bestehen die Roboter aus Bildteilen in `spiele/blechkrawall/bilder/`; ihre Gelenkpunkte und Maße stehen in `teile.js` (`BK.TEILE`: p und q sind die Punkte, an denen das Teil hängt, alle Teile schauen nach rechts). `bild.js` zeichnet sie mit `strecke` (zwischen zwei Gelenken) und `setze` (an einem Punkt) und spiegelt den ganzen Roboter. Teile der abgewandten Seite werden beim Laden abgedunkelt. Die Bilder laden auf dem Startbild (`BK.Bild.laden`), im Kampf wird nichts nachgeladen. Wird ein Teil größer gezeichnet, `umriss` in `posen.js` mitziehen (die Oberflächenprüfung misst das). Hintergründe `bilder/<bild>.webp` (1800 x 480 Welteinheiten, Boden bei 12,5 % der Höhe).
Seit 4.0 drei Arenen (`BK.ARENEN`, `BK.GEFAHREN` in `daten.js`): Trockendock (Welle, darüberspringen), Schrottplatz (Kranmagnet, aus dem Lichtkreis laufen), Leuchtturm (Sturmwelle, weg vom Rand). Regeln in `gefahr.js`, Zeichnung `gefahrHinten`/`gefahrVorn` in `bild.js`. Jede Gefahr hat Ruf, Ton und Licht als Vorwarnung, trifft beide gleich und lässt immer 1 Akku übrig (eine Gefahr entscheidet nie eine Runde). Der gezeichnete Bereich ist genau der Trefferbereich. Der Gegner bemerkt sie erst nach seiner Reaktionszeit und beachtet sie je Stufe verschieden oft (`gefahr` in `BK.STUFEN`). Ohne Arena (Übung, frühere Prüfungen) gibt es keine Gefahr. Neue Arena: Eintrag, Hintergrundbild, bei neuer Gefahr die drei Stellen oben und Töne `warnung-<art>`, `gefahr-<art>`. Speicher zusätzlich `kinderspiele.blechkrawall.arena`, Kennungen nie ändern.
