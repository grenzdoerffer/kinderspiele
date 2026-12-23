// Farben je Teil: [Farbname, Ton für den Farbpunkt, Datei]. Der erste Eintrag ist das Original aus teile.js.
// Neue Farbe: Bild groß nach bilder/, klein nach bilder/klein/, dann hier EINEN Eintrag anfügen.
// Dateinamen und Farbnamen nie ändern.
var FARBEN = {
  'frisur-bob-braun.webp': [
    ['Braun', '#3b271d', 'frisur-bob-braun.webp'],
    ['Schwarz', '#29262a', 'frisur-bob-braun--schwarz.webp'],
    ['Blond', '#c8a373', 'frisur-bob-braun--blond.webp'],
    ['Kupfer', '#a4471e', 'frisur-bob-braun--kupfer.webp'],
    ['Rosa', '#eb8eb2', 'frisur-bob-braun--rosa.webp'],
    ['Türkis', '#34a7ae', 'frisur-bob-braun--tuerkis.webp'],
    ['Violett', '#7c4aad', 'frisur-bob-braun--violett.webp']
  ],
  'frisur-wellen-braun.webp': [
    ['Braun', '#3b271c', 'frisur-wellen-braun.webp'],
    ['Schwarz', '#29262a', 'frisur-wellen-braun--schwarz.webp'],
    ['Blond', '#c7a272', 'frisur-wellen-braun--blond.webp'],
    ['Kupfer', '#a3471e', 'frisur-wellen-braun--kupfer.webp'],
    ['Rosa', '#eb8db2', 'frisur-wellen-braun--rosa.webp'],
    ['Türkis', '#34a7ae', 'frisur-wellen-braun--tuerkis.webp'],
    ['Violett', '#7b4aad', 'frisur-wellen-braun--violett.webp']
  ],
  'frisur-streng-braun.webp': [
    ['Braun', '#3b281e', 'frisur-streng-braun.webp'],
    ['Schwarz', '#29262a', 'frisur-streng-braun--schwarz.webp'],
    ['Blond', '#c9a373', 'frisur-streng-braun--blond.webp'],
    ['Kupfer', '#a4471e', 'frisur-streng-braun--kupfer.webp'],
    ['Rosa', '#ec8eb3', 'frisur-streng-braun--rosa.webp'],
    ['Türkis', '#34a8af', 'frisur-streng-braun--tuerkis.webp'],
    ['Violett', '#7c4aaf', 'frisur-streng-braun--violett.webp']
  ],
  'frisur-locken-rot.webp': [
    ['Kupfer', '#703118', 'frisur-locken-rot.webp'],
    ['Braun', '#593927', 'frisur-locken-rot--braun.webp'],
    ['Schwarz', '#29262a', 'frisur-locken-rot--schwarz.webp'],
    ['Blond', '#c9a373', 'frisur-locken-rot--blond.webp'],
    ['Rosa', '#ed8eb3', 'frisur-locken-rot--rosa.webp'],
    ['Türkis', '#34a8af', 'frisur-locken-rot--tuerkis.webp'],
    ['Violett', '#7c4aaf', 'frisur-locken-rot--violett.webp']
  ],
  'frisur-glatt-blond.webp': [
    ['Blond', '#a17b54', 'frisur-glatt-blond.webp'],
    ['Braun', '#5a3a28', 'frisur-glatt-blond--braun.webp'],
    ['Schwarz', '#2a272b', 'frisur-glatt-blond--schwarz.webp'],
    ['Kupfer', '#a54820', 'frisur-glatt-blond--kupfer.webp'],
    ['Rosa', '#ee8fb4', 'frisur-glatt-blond--rosa.webp'],
    ['Türkis', '#36a9b0', 'frisur-glatt-blond--tuerkis.webp'],
    ['Violett', '#7d4bb0', 'frisur-glatt-blond--violett.webp']
  ],
  'frisur-hochgesteckt-schwarz.webp': [
    ['Schwarz', '#1b1a17', 'frisur-hochgesteckt-schwarz.webp'],
    ['Braun', '#5a3a28', 'frisur-hochgesteckt-schwarz--braun.webp'],
    ['Blond', '#c9a474', 'frisur-hochgesteckt-schwarz--blond.webp'],
    ['Kupfer', '#a5481f', 'frisur-hochgesteckt-schwarz--kupfer.webp'],
    ['Rosa', '#ed8fb4', 'frisur-hochgesteckt-schwarz--rosa.webp'],
    ['Türkis', '#35a9b0', 'frisur-hochgesteckt-schwarz--tuerkis.webp'],
    ['Violett', '#7d4bb0', 'frisur-hochgesteckt-schwarz--violett.webp']
  ],
  'oberteil-bluse-smaragd.webp': [
    ['Petrol', '#19707c', 'oberteil-bluse-smaragd.webp'],
    ['Bordeaux', '#8c1f3a', 'oberteil-bluse-smaragd--bordeaux.webp'],
    ['Flieder', '#a98bd0', 'oberteil-bluse-smaragd--flieder.webp'],
    ['Champagner', '#dcc19b', 'oberteil-bluse-smaragd--champagner.webp'],
    ['Schwarz', '#2b2a31', 'oberteil-bluse-smaragd--schwarz.webp']
  ],
  'oberteil-lederjacke.webp': [
    ['Schwarz', '#2d2e2c', 'oberteil-lederjacke.webp'],
    ['Braun', '#6a4026', 'oberteil-lederjacke--braun.webp'],
    ['Rot', '#b01c26', 'oberteil-lederjacke--rot.webp'],
    ['Blau', '#2d4a86', 'oberteil-lederjacke--blau.webp'],
    ['Rosa', '#e39ab0', 'oberteil-lederjacke--rosa.webp']
  ],
  'oberteil-samtjacke-weinrot.webp': [
    ['Weinrot', '#430d17', 'oberteil-samtjacke-weinrot.webp'],
    ['Smaragd', '#115d48', 'oberteil-samtjacke-weinrot--smaragd.webp'],
    ['Nachtblau', '#243470', 'oberteil-samtjacke-weinrot--nachtblau.webp'],
    ['Violett', '#5c2b7b', 'oberteil-samtjacke-weinrot--violett.webp'],
    ['Schwarz', '#2a282e', 'oberteil-samtjacke-weinrot--schwarz.webp']
  ],
  'oberteil-strickpullover-creme.webp': [
    ['Creme', '#ddd5c6', 'oberteil-strickpullover-creme.webp'],
    ['Rosa', '#f0b3c4', 'oberteil-strickpullover-creme--rosa.webp'],
    ['Himmelblau', '#a9cbe8', 'oberteil-strickpullover-creme--himmelblau.webp'],
    ['Tannengrün', '#2f6b4f', 'oberteil-strickpullover-creme--tannengruen.webp'],
    ['Rot', '#b8242f', 'oberteil-strickpullover-creme--rot.webp'],
    ['Senfgelb', '#dba632', 'oberteil-strickpullover-creme--senfgelb.webp']
  ],
  'oberteil-paillettentop-gold.webp': [
    ['Gold', '#bf9756', 'oberteil-paillettentop-gold.webp'],
    ['Silber', '#a9afb7', 'oberteil-paillettentop-gold--silber.webp'],
    ['Roségold', '#d99a8e', 'oberteil-paillettentop-gold--rosegold.webp'],
    ['Saphir', '#2c57b4', 'oberteil-paillettentop-gold--saphir.webp'],
    ['Smaragd', '#208a63', 'oberteil-paillettentop-gold--smaragd.webp']
  ],
  'oberteil-blumenbluse-gelb.webp': [
    ['Gelb', '#ebdcb1', 'oberteil-blumenbluse-gelb.webp'],
    ['Rosa', '#ebb9c4', 'oberteil-blumenbluse-gelb--rosa.webp'],
    ['Himmelblau', '#b3d2ea', 'oberteil-blumenbluse-gelb--himmelblau.webp'],
    ['Mint', '#bcead3', 'oberteil-blumenbluse-gelb--mint.webp'],
    ['Flieder', '#d5bfea', 'oberteil-blumenbluse-gelb--flieder.webp']
  ],
  'unterteil-jeans-blau.webp': [
    ['Dunkelblau', '#2e435a', 'unterteil-jeans-blau.webp'],
    ['Hellblau', '#93b4d6', 'unterteil-jeans-blau--hellblau.webp'],
    ['Schwarz', '#2e2f36', 'unterteil-jeans-blau--schwarz.webp'],
    ['Weiß', '#e6e4e0', 'unterteil-jeans-blau--weiss.webp'],
    ['Rosa', '#e0a0b2', 'unterteil-jeans-blau--rosa.webp']
  ],
  'unterteil-rock-altrosa.webp': [
    ['Altrosa', '#b67e7c', 'unterteil-rock-altrosa.webp'],
    ['Creme', '#ead9bd', 'unterteil-rock-altrosa--creme.webp'],
    ['Dunkelgrün', '#2f5e49', 'unterteil-rock-altrosa--dunkelgruen.webp'],
    ['Nachtblau', '#2b3a70', 'unterteil-rock-altrosa--nachtblau.webp'],
    ['Lavendel', '#b3a0d6', 'unterteil-rock-altrosa--lavendel.webp'],
    ['Schwarz', '#2f2d34', 'unterteil-rock-altrosa--schwarz.webp']
  ],
  'unterteil-tuellrock-violett.webp': [
    ['Violett', '#72447b', 'unterteil-tuellrock-violett.webp'],
    ['Rosa', '#ee9dbd', 'unterteil-tuellrock-violett--rosa.webp'],
    ['Türkis', '#3db3b5', 'unterteil-tuellrock-violett--tuerkis.webp'],
    ['Weiß', '#ebe8ec', 'unterteil-tuellrock-violett--weiss.webp'],
    ['Rot', '#b5202f', 'unterteil-tuellrock-violett--rot.webp'],
    ['Schwarz', '#312f38', 'unterteil-tuellrock-violett--schwarz.webp']
  ],
  'unterteil-hose-weiss.webp': [
    ['Weiß', '#e4e1d9', 'unterteil-hose-weiss.webp'],
    ['Beige', '#dac6aa', 'unterteil-hose-weiss--beige.webp'],
    ['Schwarz', '#2d2c33', 'unterteil-hose-weiss--schwarz.webp'],
    ['Marine', '#2a3b6b', 'unterteil-hose-weiss--marine.webp'],
    ['Pink', '#e0679a', 'unterteil-hose-weiss--pink.webp']
  ],
  'unterteil-karorock-rot.webp': [
    ['Rot', '#672523', 'unterteil-karorock-rot.webp'],
    ['Blau', '#224168', 'unterteil-karorock-rot--blau.webp'],
    ['Grün', '#265337', 'unterteil-karorock-rot--gruen.webp'],
    ['Lila', '#533068', 'unterteil-karorock-rot--lila.webp'],
    ['Gelb', '#77602b', 'unterteil-karorock-rot--gelb.webp']
  ],
  'kleid-winterball.webp': [
    ['Dunkelblau', '#1e293f', 'kleid-winterball.webp'],
    ['Rot', '#841f32', 'kleid-winterball--rot.webp'],
    ['Smaragd', '#1b5d4f', 'kleid-winterball--smaragd.webp'],
    ['Violett', '#502e77', 'kleid-winterball--violett.webp'],
    ['Rosa', '#c07c97', 'kleid-winterball--rosa.webp'],
    ['Schwarz', '#2f2e36', 'kleid-winterball--schwarz.webp']
  ],
  'kleid-sommer-koralle.webp': [
    ['Koralle', '#d95d51', 'kleid-sommer-koralle.webp'],
    ['Himmelblau', '#71b2df', 'kleid-sommer-koralle--himmelblau.webp'],
    ['Sonnengelb', '#eac869', 'kleid-sommer-koralle--sonnengelb.webp'],
    ['Mint', '#8bd3b9', 'kleid-sommer-koralle--mint.webp'],
    ['Lila', '#b585df', 'kleid-sommer-koralle--lila.webp']
  ],
  'kleid-gala-rot.webp': [
    ['Rot', '#951f1f', 'kleid-gala-rot.webp'],
    ['Smaragd', '#0f795b', 'kleid-gala-rot--smaragd.webp'],
    ['Nachtblau', '#23408e', 'kleid-gala-rot--nachtblau.webp'],
    ['Schwarz', '#2b2930', 'kleid-gala-rot--schwarz.webp'],
    ['Violett', '#6d2f95', 'kleid-gala-rot--violett.webp'],
    ['Rosa', '#e38ead', 'kleid-gala-rot--rosa.webp']
  ],
  'schuhe-sneaker-weiss.webp': [
    ['Weiß', '#d4d4d0', 'schuhe-sneaker-weiss.webp'],
    ['Rosa', '#f1aabf', 'schuhe-sneaker-weiss--rosa.webp'],
    ['Schwarz', '#39383e', 'schuhe-sneaker-weiss--schwarz.webp'],
    ['Rot', '#c92a33', 'schuhe-sneaker-weiss--rot.webp'],
    ['Himmelblau', '#9dc5e6', 'schuhe-sneaker-weiss--himmelblau.webp']
  ],
  'schuhe-stiefeletten-schwarz.webp': [
    ['Schwarz', '#292926', 'schuhe-stiefeletten-schwarz.webp'],
    ['Braun', '#6e4226', 'schuhe-stiefeletten-schwarz--braun.webp'],
    ['Weinrot', '#7c1d31', 'schuhe-stiefeletten-schwarz--weinrot.webp'],
    ['Weiß', '#dedbd7', 'schuhe-stiefeletten-schwarz--weiss.webp']
  ],
  'schuhe-pumps-rot.webp': [
    ['Rot', '#8a181b', 'schuhe-pumps-rot.webp'],
    ['Schwarz', '#2c282e', 'schuhe-pumps-rot--schwarz.webp'],
    ['Gold', '#d0a263', 'schuhe-pumps-rot--gold.webp'],
    ['Blau', '#2d50a7', 'schuhe-pumps-rot--blau.webp'],
    ['Silber', '#b3b6be', 'schuhe-pumps-rot--silber.webp']
  ],
  'schuhe-ballerinas-rosa.webp': [
    ['Rosa', '#b8817d', 'schuhe-ballerinas-rosa.webp'],
    ['Schwarz', '#353136', 'schuhe-ballerinas-rosa--schwarz.webp'],
    ['Rot', '#bf2b37', 'schuhe-ballerinas-rosa--rot.webp'],
    ['Himmelblau', '#93bbdc', 'schuhe-ballerinas-rosa--himmelblau.webp'],
    ['Gold', '#d2a674', 'schuhe-ballerinas-rosa--gold.webp']
  ],
  'schuhe-sandalen-gold.webp': [
    ['Gold', '#c49071', 'schuhe-sandalen-gold.webp']
  ]
};
