# Joins the outsides of the shops into one long street for the train ride (each painting's
# own train is cropped away). Run: python tools/opening/tour.py public/art/stops public/art/ride
import sys, numpy as np
from PIL import Image
src, out = sys.argv[1:3]
MIX, TILE = 90, 1400
# stop, and the part of its 1280-wide painting to use
STREET = [('letters', 735, 1280), ('jar', 700, 1280), ('lightup', 520, 1280), ('portraits', 690, 1280), ('globe', 700, 1280),
          ('tales', 640, 1280), ('carols', 600, 1280), ('trim', 700, 1280), ('snowball', 260, 960)]
strip, at = None, {}
for stop, a, b in STREET:
  im = np.array(Image.open(f'{src}/{stop}-1.jpg').convert('RGB')).astype(np.float32)[:, a:b]
  if strip is None: strip = im; at[stop] = 0; continue
  t = np.linspace(0, 1, MIX)[None, :, None]; t = t * t * (3 - 2 * t)
  at[stop] = strip.shape[1] - MIX
  strip = np.hstack([strip[:, :-MIX], strip[:, -MIX:] * (1 - t) + im[:, :MIX] * t, im[:, MIX:]])
im = Image.fromarray(strip.clip(0, 255).astype(np.uint8))
print('width', im.width, {k: (v, b - a) for (k, a, b), v in zip(STREET, at.values())})
for i, x in enumerate(range(0, im.width, TILE)):
  im.crop((x, 0, min(x + TILE, im.width), 720)).save(f'{out}/street-{i + 1}.jpg', quality=86, progressive=True)
