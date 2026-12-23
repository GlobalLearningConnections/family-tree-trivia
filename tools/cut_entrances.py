"""Cuts the painted entrances into a wall with a hole in it and two leaves that open.

  python3 tools/cut_entrances.py <folder of paintings>

Reads <stop>.png (2048 x 1152) for each stop and writes public/art/entrances/<stop>-wall.webp,
-left.webp and -right.webp. It prints where each opening is, in % of the painting: those
numbers go in src/lib/entrances.js.
"""
import sys
from math import sqrt
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = Path('public/art/entrances')
# The opening of each pair of doors: left, top, right, bottom.
DOORS = {
    'letters': (584, 147, 1466, 1012),
    'lightup': (526, 251, 1513, 1010),
    'portraits': (666, 150, 1384, 976),
    'globe': (684, 213, 1364, 980),
    'snowball': (680, 151, 1365, 988),
}


def arc(x0, x1, top, low, n=14):
    """The lower edge of one scallop."""
    mid, half = (x0 + x1) / 2, (x1 - x0) / 2
    return [(x0 + (x1 - x0) * i / n, top + (low - top) * sqrt(max(0, 1 - ((x0 + (x1 - x0) * i / n - mid) / half) ** 2))) for i in range(n + 1)]


def tales():
    top = [(490, 262)]
    for x0, x1, low in [(540, 648, 284), (648, 746, 277), (746, 858, 284), (858, 955, 270), (955, 1093, 285), (1093, 1192, 270), (1192, 1303, 284), (1303, 1402, 277), (1402, 1510, 284)]:
        top += arc(x0, x1, 250, low)
    return top + [(1556, 262), (1556, 1044), (490, 1044)]


def carols():
    left = [(841, 872), (180, 872), (180, 785), (163, 760), (160, 712), (118, 690), (76, 712), (72, 690), (62, 680), (66, 285), (95, 264), (102, 244), (132, 265), (150, 212), (170, 244), (199, 217), (192, 188), (245, 181), (275, 152), (300, 136), (345, 119), (390, 108)]
    left += arc(390, 555, 108, 163) + arc(555, 700, 108, 159) + [p for p in arc(700, 982, 118, 183) if p[0] <= 841]
    return [(x + 180, y + 80) for x, y in left + [(1682 - x, y) for x, y in reversed(left)]]


def mask_of(name, im):
    m = Image.new('L', im.size, 0)
    if name in DOORS:
        ImageDraw.Draw(m).rectangle(DOORS[name], fill=255)
    else:
        ImageDraw.Draw(m).polygon({'tales': tales, 'carols': carols}[name](), fill=255)
    m = np.array(m) > 0
    a = np.asarray(im).astype(int)
    light = a @ [299, 587, 114] // 1000
    snow = (light > 105) & (a[..., 2] > a[..., 0] * .5)
    ys = np.where(m.any(1))[0]
    if name != 'carols':  # snow drifted up against the doors stays in front of them
        cols, tops = np.where(m.any(0))[0], []
        for x in cols:
            y, miss = ys[-1], 0
            top = y + 1
            while y > ys[-1] - 90 and miss < 9:
                miss = 0 if snow[y, x] else miss + 1
                if snow[y, x]:
                    top = y
                y -= 1
            tops.append(top)
        for i, x in enumerate(cols):  # the median leaves out light shining between the doors
            m[int(np.median(tops[max(0, i - 8):i + 9])):ys[-1] + 1, x] = False
    if name == 'portraits':  # and so does the edge of the awning
        for x in np.where(m.any(0))[0]:
            lit = np.where(light[150:186, x] > 62)[0]
            m[150:150 + (lit[-1] + 3 if len(lit) else 0), x] = False
    return m


for name in [*DOORS, 'tales', 'carols']:
    im = Image.open(Path(sys.argv[1]) / f'{name}.png').convert('RGB')
    m = mask_of(name, im)
    OUT.mkdir(parents=True, exist_ok=True)
    alpha = Image.fromarray(np.where(m, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1))
    wall = im.copy()
    wall.putalpha(alpha)
    wall.save(OUT / f'{name}-wall.webp', quality=82, method=6)
    # Whatever stood in front of a leaf is painted over from the nearest part of that leaf.
    a = np.asarray(im).copy()
    ys, xs = np.where(m.any(1))[0], np.where(m.any(0))[0]
    x0, x1, y0, y1 = xs[0], xs[-1] + 1, ys[0], ys[-1] + 1
    for x in range(x0, x1):
        ok = np.where(m[y0:y1, x])[0] + y0
        lo, hi = ok[0] + 4, ok[-1] - 4
        r = np.arange(y0, y1)
        r = np.where(r < lo, np.minimum(2 * lo - r, hi), np.where(r > hi, np.maximum(2 * hi - r, lo), r))
        a[y0:y1, x] = a[r, x]
    mid = 1024 - 24 + int(np.asarray(im)[y0 + 200:y1 - 200, 1000:1048].sum(axis=(0, 2)).argmin())
    for side, box in (('left', (x0, y0, mid, y1)), ('right', (mid, y0, x1, y1))):
        Image.fromarray(a).crop(box).save(OUT / f'{name}-{side}.webp', quality=84, method=6)
    print(name, [round(float(v), 2) for v in (x0 / 20.48, y0 / 11.52, (x1 - x0) / 20.48, (y1 - y0) / 11.52, (mid - x0) / (x1 - x0) * 100)])

# The tree farm has no door: one great bough, mirrored for the other side.
im = Image.open(Path(sys.argv[1]) / 'trim.png')
im.resize((1152, 1440), Image.LANCZOS).save(OUT / 'trim-bough.webp', quality=82, method=6)
# The room inside the clock tower.
Image.open(Path(sys.argv[1]) / 'snowball-in.png').convert('RGB').resize((1920, 1080), Image.LANCZOS).save('public/art/stops/snowball-in.jpg', quality=84, progressive=True)
