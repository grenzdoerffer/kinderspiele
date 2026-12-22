// Aussehen der Pferde und Reiterinnen. Jede Farbe einzeln, damit man sie später anpassen kann.
// Die Wahl ändert nur das Bild, nicht das Springen (die Regeln stehen in logik.js).
(function (wurzel) {
  'use strict';
  const PFERDE = [
    { id: 'fuchs', name: 'Fuchs',
      farben: { fell: '#a4521f', maehne: '#7a3310', abzeichen: '#f6efe3', satteldecke: '#1f5c4a' },
      zeichen: { blesse: true, fesseln: true } },
    { id: 'schimmel', name: 'Schimmel',
      farben: { fell: '#d9d8d5', maehne: '#8f8e92', abzeichen: '#f7f6f2', satteldecke: '#7a2638' },
      zeichen: { blesse: false, fesseln: false } },
    { id: 'rappe', name: 'Rappe',
      farben: { fell: '#2b2522', maehne: '#100d0c', abzeichen: '#eee7da', satteldecke: '#c9a45c' },
      zeichen: { blesse: true, fesseln: false } }
  ];
  const REITERINNEN = [
    { id: 'rot', name: 'Rote Jacke', frisur: 'zopf',
      farben: { jacke: '#b3293a', hose: '#f1ebdc', helm: '#1c1c22', haare: '#e3b457' } },
    { id: 'blau', name: 'Blaue Jacke', frisur: 'pferdeschwanz',
      farben: { jacke: '#22457e', hose: '#f1ebdc', helm: '#2a2f45', haare: '#5a321c' } },
    { id: 'gruen', name: 'Grüne Jacke', frisur: 'locken',
      farben: { jacke: '#2e7d55', hose: '#d8c7a5', helm: '#4a2c22', haare: '#1d1512' } }
  ];
  const Daten = { PFERDE: PFERDE, REITERINNEN: REITERINNEN };
  if (typeof module !== 'undefined' && module.exports) module.exports = Daten;
  else wurzel.Daten = Daten;
})(this);
