# Baut die Kachel der Auswahlseite "Rennen" (rennen/kachel.webp) aus den Kacheln der beiden Spiele, schräg geteilt.
# Aufruf:  python werkzeuge/rennen-gruppe-kachel.py
import pathlib
from PIL import Image, ImageDraw
w = pathlib.Path(__file__).resolve().parent.parent
B, H, F = 720, 960, 3                       # F: Kanten feiner rechnen
LINKS, RECHTS = 372, 462                    # Höhe der Trennlinie am linken und rechten Rand
def bild(spiel, runter):
    b = Image.open(w / 'spiele' / spiel / 'kachel.webp').convert('RGB').resize((B, H))
    aus = Image.new('RGB', (B, H)); aus.paste(b, (0, runter)); return aus
himmel, auto = bild('himmelsbahn', -330), bild('rennen', 205)
maske = Image.new('L', (B * F, H * F), 0)
ImageDraw.Draw(maske).polygon([(0, LINKS * F), (B * F, RECHTS * F), (B * F, H * F), (0, H * F)], fill=255)
himmel.paste(auto, (0, 0), maske.resize((B, H), Image.LANCZOS))
strich = Image.new('L', (B * F, H * F), 0)
ImageDraw.Draw(strich).line([(-30, LINKS * F - 4), (B * F + 30, RECHTS * F + 4)], fill=255, width=12 * F)
himmel.paste((255, 255, 255), (0, 0), strich.resize((B, H), Image.LANCZOS))
himmel.save(w / 'rennen' / 'kachel.webp', quality=86, method=6)
