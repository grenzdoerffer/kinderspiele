# Erzeugt spiele/pferdesport/bildmasse.js aus bilder/pferde.json und den Sprungbögen.
# Nur nötig, wenn sich die Bilder ändern:  python werkzeuge/pferdesport-bildmasse.py
# Braucht Pillow und numpy. --pruefen ändert nichts und meldet, ob die Datei noch passt.
import json, pathlib, sys
import numpy as np
from PIL import Image

ordner = pathlib.Path(__file__).resolve().parent.parent / 'spiele/pferdesport'
M = json.loads((ordner / 'bilder/pferde.json').read_text(encoding='utf-8'))
cw, ch = M['zelle']

# Unterkante des Pferdes je Sprungbild (alle 5 Pixel der tiefste Punkt): damit prüft das Spiel, was man sieht.
B = M['bewegungen']['sprung']
boegen = [np.array(Image.open(ordner / ('bilder/pferd-%s-sprung.webp' % p)).convert('RGBA'))[..., 3]
          for p in ('brauner', 'rappe', 'schimmel')]
huelle = []
for i in range(B['bilder']):
    x0, y0 = (i % B['spalten']) * cw, (i // B['spalten']) * ch
    a = np.maximum.reduce([b[y0:y0 + ch, x0:x0 + cw] for b in boegen]) > 100
    punkte = []
    for x in range(0, cw, 5):
        ys = np.where(a[:, x:x + 5].any(axis=1))[0]
        if len(ys) and ys.max() >= 330:
            punkte += [x + 2, int(ys.max()) + 1]
    huelle.append(punkte)

daten = {
    'zelle': M['zelle'], 'pixelJeMeter': M['pixelJeMeter'], 'mitteX': M['pferdemitteX'],
    'sprungStart': M['sprungStart'], 'weiterBild': M['sprungEndeWeiterMitGaloppBild'],
    'boden': max(M['bewegungen']['galopp']['unterkante']) - 1,     # Zeile der Hufe auf dem Sand
    # Aufsetzen der vier Hufe im Galopp (Bildnummern 3, 5, 12, 16 von 32)
    'aufsetzen': [3 / 32, 5 / 32, 12 / 32, 16 / 32],
    'bewegungen': {n: {'bilder': v['bilder'], 'spalten': v['spalten'], 'unterkante': v['unterkante']}
                   for n, v in M['bewegungen'].items()},
    'sprungHuelle': huelle,
}
text = ('// Von werkzeuge/pferdesport-bildmasse.py aus bilder/pferde.json erzeugt. Nicht von Hand ändern.\n'
        "(function (wurzel) {\n  'use strict';\n  const M = " + json.dumps(daten, separators=(',', ':')) + ';\n'
        "  if (typeof module !== 'undefined' && module.exports) module.exports = M;\n  else wurzel.Masse = M;\n})(this);\n")
ziel = ordner / 'bildmasse.js'
if '--pruefen' in sys.argv:
    ok = ziel.exists() and ziel.read_text(encoding='utf-8') == text
    print('bildmasse.js passt' if ok else 'bildmasse.js passt NICHT zu den Bildern')
    sys.exit(0 if ok else 1)
ziel.write_text(text, encoding='utf-8', newline='\n')
print('bildmasse.js geschrieben, %d Bytes' % len(text))
