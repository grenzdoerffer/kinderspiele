// Alle Kleidungsstücke und Frisuren. Neues Teil: Bild nach bilder/ legen (864 x 1152, durchsichtig,
// deckungsgleich mit koerper.webp) und hier EINE Zeile anfügen: [Gruppe, Name, Datei].
// Gruppen: frisur, oberteil, unterteil, kleid, schuhe. Dateinamen nie ändern (gespeicherte Looks).
var TEILE = [
  ['frisur',    'Bob',          'frisur-bob-braun.webp'],
  ['frisur',    'Wellen',       'frisur-wellen-braun.webp'],
  ['oberteil',  'Seidenbluse',  'oberteil-bluse-smaragd.webp'],
  ['oberteil',  'Lederjacke',   'oberteil-lederjacke.webp'],
  ['oberteil',  'Samtjacke',    'oberteil-samtjacke-weinrot.webp'],
  ['unterteil', 'Jeans',        'unterteil-jeans-blau.webp'],
  ['unterteil', 'Faltenrock',   'unterteil-rock-altrosa.webp'],
  ['kleid',     'Winterball',   'kleid-winterball.webp'],
  ['schuhe',    'Sandalen',     'schuhe-sandalen-gold.webp'],
  ['schuhe',    'Sneaker',      'schuhe-sneaker-weiss.webp']
];
// Das trägt die Figur, wenn in einer Gruppe nichts gewählt ist.
var GRUND = {
  oberteil: 'oberteil-shirt-grau.webp',
  unterteil: 'unterteil-leggings-grau.webp',
  schuhe: 'schuhe-barfuss.webp',
  schuheZumKleid: 'schuhe-sandalen-gold.webp'
};
