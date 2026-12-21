#!/usr/bin/env python3
# Macht aus den Rohbildern (rohbilder/<welt>/panorama.png und objekte.png, nicht im Repository) die Bilder des Rennspiels:
#   spiele/rennen/bilder/<welt>/panorama.webp   nahtlos umlaufender Hintergrund (Raender ueberblendet)
#   spiele/rennen/bilder/<welt>/vorschau.webp   kleines Bild fuer die Welten-Kachel
#   spiele/rennen/bilder/<welt>/<objekt>.webp   sechs freigestellte Objekte
# und traegt die aus dem Panorama gemessenen Boden-, Strassen- und Dunstfarben in die Landschaftsdatei ein.
# Aufruf (im Projektordner):  python tools/bilder-verarbeiten.py
# Braucht Pillow, numpy und opencv-python-headless.

import io
import os
import re
import sys
import threading

import cv2
import numpy as np
from PIL import Image

ZEITLIMIT = 100  # Sekunden
WELT = 'versunkene-stadt'
WURZEL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROH = os.path.join(WURZEL, 'rohbilder', WELT)
ZIEL = os.path.join(WURZEL, 'spiele', 'rennen', 'bilder', WELT)
LANDSCHAFT = os.path.join(WURZEL, 'spiele', 'rennen', 'landschaft-' + WELT + '.js')

# Ausschnitt des Panoramas als Anteil der Hoehe: oben etwas Wasser weg, unten endet er, wo der Sandstreifen beginnt
OBEN, UNTEN = 0.12, 0.845
SAND_AB = 0.88           # ab hier wird der Sand gemessen
PANORAMA_HOEHE = 512
# Reihenfolge im Bogen: oben links nach unten rechts
OBJEKTE = ['faecherkoralle', 'leuchtpflanze', 'felsbrocken', 'wrack', 'seeigel', 'fischschwarm']


def melde(text):
    print(text, flush=True)


def abbruch():
    melde('ABBRUCH: Zeitlimit von %d Sekunden erreicht' % ZEITLIMIT)
    os._exit(2)


def speichern(bild, pfad, hoechstens_kb):
    for q in (86, 80, 74, 68, 62, 55, 48, 40):
        puffer = io.BytesIO()
        bild.save(puffer, 'WEBP', quality=q, method=6)
        if puffer.tell() <= hoechstens_kb * 1024:
            break
    else:
        sys.exit('FEHLER: %s bleibt groesser als %d KB' % (pfad, hoechstens_kb))
    with open(pfad, 'wb') as f:
        f.write(puffer.getvalue())
    melde('  %s  %dx%d  %.0f KB (Qualitaet %d)' % (os.path.basename(pfad), bild.width, bild.height, puffer.tell() / 1024, q))
    return puffer.tell()


def farbe(rgb):
    return '#%02x%02x%02x' % tuple(int(round(max(0, min(255, v)))) for v in rgb)


def panorama():
    melde('[1/3] Panorama')
    a = np.asarray(Image.open(os.path.join(ROH, 'panorama.png')).convert('RGB')).astype(np.float32)
    h = a.shape[0]
    teil = a[int(h * OBEN):int(h * UNTEN)].copy()

    # Farben messen: Dunst = unterster Rand des Ausschnitts, Sand = der Streifen darunter
    nebel = np.median(teil[-int(len(teil) * 0.04):].reshape(-1, 3), axis=0)
    sand = a[int(h * SAND_AB):].reshape(-1, 3)
    hell_werte = sand.mean(axis=1)
    mitte = np.median(sand, axis=0)
    sand_hell = sand[hell_werte >= np.percentile(hell_werte, 60)].mean(axis=0)
    sand_dunkel = sand[hell_werte <= np.percentile(hell_werte, 60)].mean(axis=0)

    # unten weich in den Dunst uebergehen, damit am Horizont keine Kante steht
    n = int(len(teil) * 0.10)
    t = (np.linspace(0, 1, n) ** 1.5)[:, None, None]
    teil[-n:] = teil[-n:] * (1 - t) + nebel * t

    bild = Image.fromarray(np.clip(teil, 0, 255).astype(np.uint8))
    breite = round(bild.width * PANORAMA_HOEHE / bild.height)
    bild = bild.resize((breite, PANORAMA_HOEHE), Image.LANCZOS)
    # Umlauf durch Ueberblenden: der rechte Rand wird weich ueber den linken gelegt (kein Spiegeln, alles kommt nur einmal vor)
    p = np.asarray(bild).astype(np.float32)
    ueber = int(breite * 0.11)
    t = np.linspace(0, 1, ueber)
    t = (t * t * (3 - 2 * t))[None, :, None]
    neu = p[:, :breite - ueber].copy()
    neu[:, :ueber] = p[:, breite - ueber:] * (1 - t) + p[:, :ueber] * t
    rund = Image.fromarray(np.clip(neu, 0, 255).astype(np.uint8))
    groesse = speichern(rund, os.path.join(ZIEL, 'panorama.webp'), 400)
    klein = bild.resize((480, round(480 * bild.height / bild.width)), Image.LANCZOS)
    groesse += speichern(klein, os.path.join(ZIEL, 'vorschau.webp'), 40)

    weiss = np.array([255.0, 255.0, 255.0])
    farben = {
        'nebel': farbe(nebel),
        'grasHell': farbe(mitte * 0.7 + sand_hell * 0.3),
        'grasDunkel': farbe(mitte * 0.7 + sand_dunkel * 0.3),
        # Strasse deutlich dunkler als der Sand, Rand und Linien hell, damit man sie gut sieht
        'strasseHell': farbe(mitte * 0.62), 'strasseDunkel': farbe(mitte * 0.55),
        'randHell': farbe(mitte * 0.35 + weiss * 0.6), 'randDunkel': farbe(mitte * 0.7 + weiss * 0.25),
        'linie': farbe(mitte * 0.25 + weiss * 0.7),
        'oben': farbe(np.median(teil[:8].reshape(-1, 3), axis=0)),
    }
    return groesse, farben


def objekte():
    melde('[2/3] Objekte freistellen')
    a = np.asarray(Image.open(os.path.join(ROH, 'objekte.png')).convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    gruen = g - np.maximum(r, b)                       # wie stark ist ein Punkt "Hintergrundgruen"
    alpha = np.clip((110 - gruen) / (110 - 30), 0, 1)  # weicher Rand
    # gruene Saeume entfernen: Gruen nie deutlich ueber Rot und Blau
    rand = cv2.dilate((alpha < 0.99).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
    g = np.where(rand, np.minimum(g, np.maximum(r, b)), g)
    rgba = np.dstack([r, g, b, alpha * 255]).clip(0, 255).astype(np.uint8)

    # zusammenhaengende Flecken dem Feld (3 x 2) zuordnen, in dem ihr Schwerpunkt liegt
    maske = (alpha > 0.15).astype(np.uint8)
    anzahl, marken, werte, mitten = cv2.connectedComponentsWithStats(maske, 8)
    h, w = maske.shape
    felder = [[] for _ in OBJEKTE]
    for i in range(1, anzahl):
        if werte[i, cv2.CC_STAT_AREA] < 60:
            continue
        x, y = mitten[i]
        felder[min(1, int(y * 2 // h)) * 3 + min(2, int(x * 3 // w))].append(i)
    summe = 0
    for nr, (name, teile) in enumerate(zip(OBJEKTE, felder)):
        if not teile:
            sys.exit('FEHLER: kein Objekt im Feld %d (%s)' % (nr + 1, name))
        eigen = cv2.dilate(np.isin(marken, teile).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
        stueck = rgba.copy()
        stueck[..., 3] = np.where(eigen, stueck[..., 3], 0)
        ys, xs = np.nonzero(stueck[..., 3] > 20)
        bild = Image.fromarray(stueck[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 'RGBA')
        if bild.height > 512:
            bild = bild.resize((round(bild.width * 512 / bild.height), 512), Image.LANCZOS)
        if bild.width > 512:
            bild = bild.resize((512, round(bild.height * 512 / bild.width)), Image.LANCZOS)
        summe += speichern(bild, os.path.join(ZIEL, name + '.webp'), 80)
    return summe


def eintragen(farben):
    melde('[3/3] Gemessene Farben in die Landschaftsdatei schreiben')
    block = ('  // GEMESSEN (tools/bilder-verarbeiten.py schreibt diesen Block, nicht von Hand aendern)\n'
             '  farben: {\n'
             "    himmelOben: '{oben}', himmelMitte: '{nebel}', himmelUnten: '{nebel}',\n"
             "    nebel: '{nebel}',\n"
             "    wolke: '#d6fbff', wolkenAlpha: 0.04,\n"
             "    gras: {{ hell: '{grasHell}', dunkel: '{grasDunkel}' }},\n"
             "    strasse: {{ hell: '{strasseHell}', dunkel: '{strasseDunkel}' }},\n"
             "    randstein: {{ hell: '{randHell}', dunkel: '{randDunkel}' }},\n"
             "    linie: '{linie}',\n"
             "    ziel: {{ hell: '#ffffff', dunkel: '#1d1d1d' }}\n"
             '  },\n'
             '  // ENDE GEMESSEN')
    block = block.replace('  farben: {\n', '  farben: {{\n').replace('  },\n  // ENDE', '  }},\n  // ENDE').format(**farben)
    with open(LANDSCHAFT, encoding='utf-8', newline='') as f:
        text = f.read()
    if '\r\n' in text:
        block = block.replace('\n', '\r\n')
    neu, n = re.subn(r'  // GEMESSEN.*?// ENDE GEMESSEN', lambda m: block, text, flags=re.S)
    if n != 1:
        sys.exit('FEHLER: Block GEMESSEN nicht gefunden')
    with open(LANDSCHAFT, 'w', encoding='utf-8', newline='') as f:
        f.write(neu)
    melde('  ' + ', '.join('%s=%s' % kv for kv in farben.items()))


def main():
    uhr = threading.Timer(ZEITLIMIT, abbruch)
    uhr.daemon = True
    uhr.start()
    os.makedirs(ZIEL, exist_ok=True)
    summe, farben = panorama()
    summe += objekte()
    eintragen(farben)
    melde('Zusammen: %.0f KB (Grenze 1024 KB)' % (summe / 1024))
    if summe >= 1024 * 1024:
        sys.exit('FEHLER: zusammen zu gross')
    melde('GESAMT: OK')


if __name__ == '__main__':
    main()
