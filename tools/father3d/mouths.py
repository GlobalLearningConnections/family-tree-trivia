# The three mouths (closed, half, open) for every painting of him. He has the same face in each,
# so the mouth traced on the Santa painting is fitted onto the others by four points.
#   python3 mouths.py santa|soul|reading painting.png   (or import frames)
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
SANTA = [(742,531),(821,497),(854,504),(815,601)]  # corner, under the nose, other corner, chin
FIT = {'santa': SANTA, 'soul': [(741,523),(819,489),(849,496),(812,592)], 'reading': [(981,420),(1070,377),(1112,385),(1069,495.5)]}
TACHE = [(742,531),(755,532),(770,530.5),(785,527),(800,521.5),(811,511),(818,502),(821,497),(828,500),(838,503),(847,504),(854,504)]
LIP = [(855,515),(858,530),(861.5,545),(862.5,560),(861,573),(854,587),(844,595),(831,600),(815,601.5),(799,598),(787,590),(777,583),(767,573),(757,560),(749,547),(742,534)]
SMILE = [(743,531),(760,537),(780,539.5),(800,538),(820,532.5),(838,522),(853,506)]
LOWER = [(853,506),(853,519),(841,534),(823,545.5),(801,551.5),(779,550),(760,542.5),(743,531)]
S = 5
SHIFT = {'santa': (0, 102), 'soul': (118, 62), 'reading': (128, 58)}  # a clean bit of beard to copy, from the mouth
def heal(base, patch, hole, n=1500):
    # patch laid into the hole, with its colours eased to meet what's round it
    a, b = np.asarray(base.convert('RGB')).astype('f4'), np.asarray(patch.convert('RGB')).astype('f4')
    inside = np.asarray(hole) > 8; d = a-b; d[inside] = np.median(d[~inside], axis=0)
    for _ in range(n):
        e = d.copy(); e[1:-1, 1:-1] = (d[:-2, 1:-1]+d[2:, 1:-1]+d[1:-1, :-2]+d[1:-1, 2:])/4; d[inside] = e[inside]
    return Image.fromarray((b+d).clip(0, 255).astype('uint8'))
def curve(pts, n=12):
    p = [np.array(q, float) for q in pts]; p = [2*p[0]-p[1], *p, 2*p[-1]-p[-2]]; o = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        o += [tuple(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)) for t in np.linspace(0, 1, n, endpoint=False)]
    return o + [tuple(p[-2])]
def frames(im, which):
    A = np.c_[np.array(SANTA, float), np.ones(4)]; M = np.linalg.lstsq(A, np.array(FIT[which], float), rcond=None)[0]
    f = lambda ps: [tuple(np.array([x, y, 1])@M) for x, y in ps]
    tache, lip, smile, lower = f(TACHE), f(LIP), curve(f(SMILE)), curve(f(LOWER)); whole = tache+lip
    k = (tache[-1][0]-tache[0][0])/112; xs, ys = zip(*whole)
    X0, Y0, X1, Y1 = int(min(xs)-22), int(min(ys)-16), int(max(xs)+22), int(max(ys)+22); W, H = X1-X0, Y1-Y0
    at = lambda ps: [((x-X0)*S, (y-Y0)*S) for x, y in ps]
    def mask(ps, grow=0, blur=0):
        m = Image.new('L', (W*S, H*S), 0); ImageDraw.Draw(m).polygon(at(ps), fill=255)
        if grow: m = m.filter(ImageFilter.MaxFilter(2*int(grow*S/2)+1))
        return m.filter(ImageFilter.GaussianBlur(blur*S)) if blur else m
    im = im.convert('RGBA'); dx, dy = SHIFT[which]
    big = im.crop((X0, Y0, X1, Y1)).convert('RGB').resize((W*S, H*S), Image.BICUBIC)
    src = im.crop((X0+dx, Y0+dy, X1+dx, Y1+dy))
    here = im.crop((X0, Y0, X1, Y1))
    wide = mask(tache+[(x+(x-tache[7][0])*.09, y+7*k) for x, y in lip]).resize((W, H), Image.BOX).filter(ImageFilter.MaxFilter(5))
    # the moustache above the mouth is another colour, so only the beard is matched
    lo = np.zeros((H, W), bool); lo[int(max(tache[0][1], tache[-1][1])-Y0)+2:] = True
    a = np.asarray(wide).copy(); a[~lo] = 255
    beard = heal(here, src, Image.fromarray(a)).resize((W*S, H*S), Image.BICUBIC)
    Y, X = np.mgrid[0:H*S, 0:W*S]
    line = (np.interp(X/S+X0, [tache[0][0], tache[-1][0]], [tache[0][1], tache[-1][1]+4])-Y0)*S
    T = (np.interp(X/S+X0, [p[0] for p in tache], [p[1] for p in tache])-Y0)*S
    under = np.where(Y >= T, 255, 0)
    cut = lambda m: Image.fromarray(np.minimum(np.asarray(m), under).astype('uint8'))
    bare = big.copy(); bare.paste(beard, (0, 0), cut(mask(whole, 5*k, .8)))
    half = bare.copy(); r = .52; sy = np.where(Y > line, line+(Y-line)/r, Y).clip(0, H*S-1).astype(int)
    half.paste(Image.fromarray(np.asarray(big)[sy, X]), (0, 0), cut(Image.fromarray(np.asarray(mask(whole, 0, .5))[sy, X])))
    shut = bare.copy(); m = np.maximum(np.asarray(mask(smile+lower, 0, .4)), np.asarray(cut(mask(tache+smile[::-1], 0, .3))))
    shut.paste((240,168,118), (0, 0, W*S, H*S), Image.fromarray(m)); d = ImageDraw.Draw(shut)
    d.line(at(smile), fill=(22,10,8), width=int(2.6*k*S), joint='curve')
    for part in (tache[:8], tache[7:]): d.line(at(curve(part)), fill=(30,20,16), width=int(1.5*k*S), joint='curve')
    out = []
    for part in (shut, half):
        q = part.resize((W, H), Image.LANCZOS).convert('RGBA'); q.putalpha(im.crop((X0, Y0, X1, Y1)).getchannel('A'))
        p = im.copy(); p.paste(q, (X0, Y0)); out.append(p)
    return out+[im]
