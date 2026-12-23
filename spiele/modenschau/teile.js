// Alle Kleidungsstücke und Frisuren. Neues Teil: Bild groß nach bilder/ (1296 x 1728, durchsichtig,
// deckungsgleich mit koerper.webp) und unter demselben Namen klein nach bilder/klein/ (432 x 576),
// dann hier EINE Zeile anfügen: [Gruppe, Name, Datei] und bei Bedarf als Viertes Besonderheiten:
//   hoherSchaft: true  Stiefel, die über engen Hosen (Leggings, eng) getragen werden
//   eng: true          enge Hose oder Anzug: hohe Stiefel kommen darüber
//   haareAbY: 178      Kopfschmuck: Haare oberhalb dieser Bildzeile (großes Bild) weglassen
//   hinten: true       Hut mit hinterer Krempe: zweites Bild <name>-hinten.webp (je Farbe <name>-hinten--farbe.webp)
// Gruppen: frisur, kopfschmuck, oberteil, unterteil, kleid, schuhe, brille, kette, tasche.
// Dateinamen nie ändern (gespeicherte Looks).
// Weitere Farben eines Teils stehen in farben.js.
var TEILE = [
  ['frisur',    'Bob',            'frisur-bob-braun.webp'],
  ['frisur',    'Wellen',         'frisur-wellen-braun.webp'],
  ['frisur',    'Locken',         'frisur-locken-rot.webp'],
  ['frisur',    'Lang und glatt', 'frisur-glatt-blond.webp'],
  ['frisur',    'Hochgesteckt',   'frisur-hochgesteckt-schwarz.webp'],
  ['frisur',    'Streng',         'frisur-streng-braun.webp'],
  ['oberteil',  'Seidenbluse',    'oberteil-bluse-smaragd.webp'],
  ['oberteil',  'Lederjacke',     'oberteil-lederjacke.webp'],
  ['oberteil',  'Samtjacke',      'oberteil-samtjacke-weinrot.webp'],
  ['oberteil',  'Strickpullover', 'oberteil-strickpullover-creme.webp'],
  ['oberteil',  'Glitzertop',     'oberteil-paillettentop-gold.webp'],
  ['oberteil',  'Blumenbluse',    'oberteil-blumenbluse-gelb.webp'],
  ['unterteil', 'Jeans',          'unterteil-jeans-blau.webp', { eng: true }],
  ['unterteil', 'Faltenrock',     'unterteil-rock-altrosa.webp'],
  ['unterteil', 'Tüllrock',       'unterteil-tuellrock-violett.webp'],
  ['unterteil', 'Weite Hose',     'unterteil-hose-weiss.webp'],
  ['unterteil', 'Karorock',       'unterteil-karorock-rot.webp'],
  ['kleid',     'Winterball',     'kleid-winterball.webp'],
  ['kleid',     'Sommerkleid',    'kleid-sommer-koralle.webp'],
  ['kleid',     'Galakleid',      'kleid-gala-rot.webp'],
  ['schuhe',    'Sandalen',       'schuhe-sandalen-gold.webp'],
  ['schuhe',    'Sneaker',        'schuhe-sneaker-weiss.webp'],
  ['schuhe',    'Stiefeletten',   'schuhe-stiefeletten-schwarz.webp', { hoherSchaft: true }],
  ['schuhe',    'Pumps',          'schuhe-pumps-rot.webp'],
  ['schuhe',    'Ballerinas',     'schuhe-ballerinas-rosa.webp'],
  ['oberteil',   'Sternenpulli',    'oberteil-kapuzenpulli-violett.webp'],
  ['oberteil',   'Fransenjacke',    'oberteil-fransenjacke-jeans.webp'],
  ['oberteil',   'Zirkusjacke',     'oberteil-zirkusjacke-rot.webp'],
  ['oberteil',   'Winterjacke',     'oberteil-winterjacke-hellblau.webp'],
  ['schuhe',     'Plateau-Sneaker', 'schuhe-plateau-bunt.webp'],
  ['schuhe',     'Cowboystiefel',   'schuhe-cowboystiefel-braun.webp', { hoherSchaft: true }],
  ['schuhe',     'Lackstiefel',     'schuhe-lackstiefel-schwarz.webp', { hoherSchaft: true }],
  ['schuhe',     'Winterstiefel',   'schuhe-winterstiefel-weiss.webp', { hoherSchaft: true }],
  ['unterteil',  'Stufenrock',      'unterteil-stufenrock-bunt.webp'],
  ['unterteil',  'Sternenhose',     'unterteil-sternenhose-blau.webp'],
  ['unterteil',  'Tutu',            'unterteil-tutu-rosa.webp'],
  ['kleid',      'Weltraum-Anzug',  'kleid-weltraum-blau.webp', { eng: true }],
  ['kleid',      'Prinzessin',      'kleid-prinzessin-rosa.webp'],
  ['frisur',     'Flechtzöpfe',     'frisur-flechtzoepfe-braun.webp'],
  ['frisur',     'Pferdeschwanz',   'frisur-pferdeschwanz-braun.webp'],
  ['frisur',     'Flechtkranz',     'frisur-flechtkranz-blond.webp'],
  ['kopfschmuck', 'Strickmütze',     'kopf-strickmuetze-gelb.webp', { haareAbY: 178 }],
  ['kopfschmuck', 'Bommelmütze',     'kopf-bommelmuetze-rot.webp', { haareAbY: 188 }],
  ['kopfschmuck', 'Baskenmütze',     'kopf-baskenmuetze-rot.webp', { haareAbY: 172 }],
  ['kopfschmuck', 'Zylinder',        'kopf-zylinder-schwarz.webp', { haareAbY: 190 }],
  ['kopfschmuck', 'Sternenreif',     'kopf-sternenreif-gold.webp'],
  ['kopfschmuck', 'Diadem',          'kopf-diadem-gold.webp'],
  ['kopfschmuck', 'Strohhut',        'kopf-strohhut-natur.webp', { haareAbY: 196, hinten: true }],
  ['kopfschmuck', 'Cowboyhut',       'kopf-cowboyhut-braun.webp', { haareAbY: 192, hinten: true }],
  ['brille',     'Sonnenbrille',    'acc-sonnenbrille-pink.webp'],
  ['brille',     'Runde Brille',    'acc-brille-gold.webp'],
  ['kette',      'Sternenkette',    'acc-kette-stern.webp'],
  ['kette',      'Perlenkette',     'acc-perlenkette.webp'],
  ['tasche',     'Handtasche',      'acc-handtasche-rot.webp'],
  ['tasche',     'Strandtasche',    'acc-strandtasche-bunt.webp'],
  ['tasche',     'Abendtasche',     'acc-abendtasche-gold.webp']
];
// Das trägt die Figur, wenn in einer Gruppe nichts gewählt ist.
var GRUND = {
  oberteil: 'oberteil-shirt-grau.webp',
  unterteil: 'unterteil-leggings-grau.webp',
  schuhe: 'schuhe-barfuss.webp',
  schuheZumKleid: 'schuhe-sandalen-gold.webp'
};
