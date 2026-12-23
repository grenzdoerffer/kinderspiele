// Alle Kleidungsstücke und Frisuren. Neues Teil: Bild groß nach bilder/ (1296 x 1728, durchsichtig,
// deckungsgleich mit koerper.webp) und unter demselben Namen klein nach bilder/klein/ (432 x 576),
// dann hier EINE Zeile anfügen: [Gruppe, Name, Datei] als Viertes die Eigenschaften:
//   hoherSchaft: true  Stiefel, die über engen Hosen (Leggings, eng) getragen werden
//   eng: true          enge Hose oder Anzug: hohe Stiefel kommen darüber
//   haareAbY: 178      Kopfschmuck: Haare oberhalb dieser Bildzeile (großes Bild) weglassen
//   merkmale: '…'     PFLICHT: ein bis drei aus elegant glitzernd rockig sommerlich winterlich maerchenhaft
//                     futuristisch western zirkus sportlich (für Mottos, Wünsche und Jury)
//   art: 'hut'        für Wünsche: hut, muetze, rock, hose oder stiefel
//   hinten: true       Hut mit hinterer Krempe: zweites Bild <name>-hinten.webp (je Farbe <name>-hinten--farbe.webp)
// Gruppen: frisur, kopfschmuck, oberteil, unterteil, kleid, schuhe, brille, kette, tasche.
// Dateinamen nie ändern (gespeicherte Looks).
// Weitere Farben eines Teils stehen in farben.js.
var TEILE = [
  ['frisur',    'Bob',            'frisur-bob-braun.webp', { merkmale: 'futuristisch' }],
  ['frisur',    'Wellen',         'frisur-wellen-braun.webp', { merkmale: 'elegant sommerlich' }],
  ['frisur',    'Locken',         'frisur-locken-rot.webp', { merkmale: 'rockig zirkus' }],
  ['frisur',    'Lang und glatt', 'frisur-glatt-blond.webp', { merkmale: 'sommerlich rockig' }],
  ['frisur',    'Hochgesteckt',   'frisur-hochgesteckt-schwarz.webp', { merkmale: 'elegant maerchenhaft' }],
  ['frisur',    'Streng',         'frisur-streng-braun.webp', { merkmale: 'elegant futuristisch' }],
  ['oberteil',  'Seidenbluse',    'oberteil-bluse-smaragd.webp', { merkmale: 'elegant' }],
  ['oberteil',  'Lederjacke',     'oberteil-lederjacke.webp', { merkmale: 'rockig' }],
  ['oberteil',  'Samtjacke',      'oberteil-samtjacke-weinrot.webp', { merkmale: 'elegant maerchenhaft winterlich' }],
  ['oberteil',  'Strickpullover', 'oberteil-strickpullover-creme.webp', { merkmale: 'winterlich' }],
  ['oberteil',  'Glitzertop',     'oberteil-paillettentop-gold.webp', { merkmale: 'glitzernd rockig zirkus' }],
  ['oberteil',  'Blumenbluse',    'oberteil-blumenbluse-gelb.webp', { merkmale: 'sommerlich western' }],
  ['unterteil', 'Jeans',          'unterteil-jeans-blau.webp', { eng: true, merkmale: 'western sportlich rockig', art: 'hose' }],
  ['unterteil', 'Faltenrock',     'unterteil-rock-altrosa.webp', { merkmale: 'elegant sommerlich', art: 'rock' }],
  ['unterteil', 'Tüllrock',       'unterteil-tuellrock-violett.webp', { merkmale: 'maerchenhaft glitzernd rockig', art: 'rock' }],
  ['unterteil', 'Weite Hose',     'unterteil-hose-weiss.webp', { merkmale: 'elegant sommerlich', art: 'hose' }],
  ['unterteil', 'Karorock',       'unterteil-karorock-rot.webp', { merkmale: 'rockig western winterlich', art: 'rock' }],
  ['kleid',     'Winterball',     'kleid-winterball.webp', { merkmale: 'elegant winterlich glitzernd' }],
  ['kleid',     'Sommerkleid',    'kleid-sommer-koralle.webp', { merkmale: 'sommerlich' }],
  ['kleid',     'Galakleid',      'kleid-gala-rot.webp', { merkmale: 'elegant glitzernd' }],
  ['schuhe',    'Sandalen',       'schuhe-sandalen-gold.webp', { merkmale: 'sommerlich elegant maerchenhaft' }],
  ['schuhe',    'Sneaker',        'schuhe-sneaker-weiss.webp', { merkmale: 'sportlich sommerlich' }],
  ['schuhe',    'Stiefeletten',   'schuhe-stiefeletten-schwarz.webp', { hoherSchaft: true, merkmale: 'rockig winterlich', art: 'stiefel' }],
  ['schuhe',    'Pumps',          'schuhe-pumps-rot.webp', { merkmale: 'elegant' }],
  ['schuhe',    'Ballerinas',     'schuhe-ballerinas-rosa.webp', { merkmale: 'maerchenhaft sommerlich zirkus' }],
  ['oberteil',   'Sternenpulli',    'oberteil-kapuzenpulli-violett.webp', { merkmale: 'sportlich futuristisch rockig' }],
  ['oberteil',   'Fransenjacke',    'oberteil-fransenjacke-jeans.webp', { merkmale: 'western rockig' }],
  ['oberteil',   'Zirkusjacke',     'oberteil-zirkusjacke-rot.webp', { merkmale: 'zirkus maerchenhaft' }],
  ['oberteil',   'Winterjacke',     'oberteil-winterjacke-hellblau.webp', { merkmale: 'winterlich' }],
  ['schuhe',     'Plateau-Sneaker', 'schuhe-plateau-bunt.webp', { merkmale: 'sportlich futuristisch zirkus' }],
  ['schuhe',     'Cowboystiefel',   'schuhe-cowboystiefel-braun.webp', { hoherSchaft: true, merkmale: 'western', art: 'stiefel' }],
  ['schuhe',     'Lackstiefel',     'schuhe-lackstiefel-schwarz.webp', { hoherSchaft: true, merkmale: 'rockig zirkus futuristisch', art: 'stiefel' }],
  ['schuhe',     'Winterstiefel',   'schuhe-winterstiefel-weiss.webp', { hoherSchaft: true, merkmale: 'winterlich', art: 'stiefel' }],
  ['unterteil',  'Stufenrock',      'unterteil-stufenrock-bunt.webp', { merkmale: 'western sommerlich zirkus', art: 'rock' }],
  ['unterteil',  'Sternenhose',     'unterteil-sternenhose-blau.webp', { merkmale: 'futuristisch zirkus glitzernd', art: 'hose' }],
  ['unterteil',  'Tutu',            'unterteil-tutu-rosa.webp', { merkmale: 'zirkus maerchenhaft', art: 'rock' }],
  ['kleid',      'Weltraum-Anzug',  'kleid-weltraum-blau.webp', { eng: true, merkmale: 'futuristisch' }],
  ['kleid',      'Prinzessin',      'kleid-prinzessin-rosa.webp', { merkmale: 'maerchenhaft elegant glitzernd' }],
  ['frisur',     'Flechtzöpfe',     'frisur-flechtzoepfe-braun.webp', { merkmale: 'western winterlich sportlich' }],
  ['frisur',     'Pferdeschwanz',   'frisur-pferdeschwanz-braun.webp', { merkmale: 'sportlich rockig zirkus' }],
  ['frisur',     'Flechtkranz',     'frisur-flechtkranz-blond.webp', { merkmale: 'maerchenhaft sommerlich' }],
  ['kopfschmuck', 'Strickmütze',     'kopf-strickmuetze-gelb.webp', { haareAbY: 178, merkmale: 'winterlich', art: 'muetze' }],
  ['kopfschmuck', 'Bommelmütze',     'kopf-bommelmuetze-rot.webp', { haareAbY: 188, merkmale: 'winterlich', art: 'muetze' }],
  ['kopfschmuck', 'Baskenmütze',     'kopf-baskenmuetze-rot.webp', { haareAbY: 172, merkmale: 'elegant winterlich', art: 'muetze' }],
  ['kopfschmuck', 'Zylinder',        'kopf-zylinder-schwarz.webp', { haareAbY: 190, merkmale: 'zirkus', art: 'hut' }],
  ['kopfschmuck', 'Sternenreif',     'kopf-sternenreif-gold.webp', { merkmale: 'futuristisch glitzernd zirkus' }],
  ['kopfschmuck', 'Diadem',          'kopf-diadem-gold.webp', { merkmale: 'maerchenhaft elegant glitzernd' }],
  ['kopfschmuck', 'Strohhut',        'kopf-strohhut-natur.webp', { haareAbY: 196, hinten: true, merkmale: 'sommerlich western', art: 'hut' }],
  ['kopfschmuck', 'Cowboyhut',       'kopf-cowboyhut-braun.webp', { haareAbY: 192, hinten: true, merkmale: 'western', art: 'hut' }],
  ['brille',     'Sonnenbrille',    'acc-sonnenbrille-pink.webp', { merkmale: 'sommerlich rockig' }],
  ['brille',     'Runde Brille',    'acc-brille-gold.webp', { merkmale: 'elegant futuristisch' }],
  ['kette',      'Sternenkette',    'acc-kette-stern.webp', { merkmale: 'glitzernd futuristisch rockig' }],
  ['kette',      'Perlenkette',     'acc-perlenkette.webp', { merkmale: 'elegant maerchenhaft' }],
  ['tasche',     'Handtasche',      'acc-handtasche-rot.webp', { merkmale: 'elegant' }],
  ['tasche',     'Strandtasche',    'acc-strandtasche-bunt.webp', { merkmale: 'sommerlich western' }],
  ['tasche',     'Abendtasche',     'acc-abendtasche-gold.webp', { merkmale: 'elegant glitzernd maerchenhaft' }],
  ['kleid',      'Feenkleid',       'kleid-fee-violett.webp', { merkmale: 'maerchenhaft glitzernd sommerlich' }],
  ['kopfschmuck', 'Blumenkranz',     'kopf-blumenkranz-bunt.webp', { merkmale: 'maerchenhaft sommerlich' }]
];
// Das trägt die Figur, wenn in einer Gruppe nichts gewählt ist.
var GRUND = {
  oberteil: 'oberteil-shirt-grau.webp',
  unterteil: 'unterteil-leggings-grau.webp',
  schuhe: 'schuhe-barfuss.webp',
  schuheZumKleid: 'schuhe-sandalen-gold.webp'
};
