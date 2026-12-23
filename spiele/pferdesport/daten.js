// Pferde und Reiterinnen. bild = Name in den Dateien unter bilder/. Die Kennung (id) wird gespeichert und
// nie geändert ('fuchs' heißt im Spiel "Brauner"). Die Wahl ändert nur das Bild, nicht das Springen.
(function (wurzel) {
  'use strict';
  const PFERDE = [
    { id: 'fuchs', name: 'Brauner', bild: 'brauner' },
    { id: 'rappe', name: 'Rappe', bild: 'rappe' },
    { id: 'schimmel', name: 'Schimmel', bild: 'schimmel' }
  ];
  const REITERINNEN = [
    { id: 'rot', name: 'Rote Jacke', bild: 'rot' },
    { id: 'blau', name: 'Blaue Jacke', bild: 'blau' },
    { id: 'gruen', name: 'Grüne Jacke', bild: 'gruen' }
  ];
  const Daten = { PFERDE: PFERDE, REITERINNEN: REITERINNEN };
  if (typeof module !== 'undefined' && module.exports) module.exports = Daten;
  else wurzel.Daten = Daten;
})(this);
