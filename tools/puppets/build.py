# Cuts a front-facing painting into the parts that move: head, eyes, eyelids, mouth, arms, tails.
#   python3 tools/puppets/split.py <folder with the paintings> <work folder> flashbulb ...
#   python3 tools/puppets/build.py <work folder> flashbulb ...
# Writes public/art/front/<name>/*.webp and src/lib/puppets.json. Needs opencv-python-headless.
# Every painting holds the same drawing twice: eyes open and mouth shut, then the other way round.
import cv2, json, os, sys
import numpy as np
from specs import S
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '../..')
BOOK = f'{ROOT}/src/lib/puppets.json'
UP, BAND = 4, 16  # masks are drawn this much bigger; how far a part carries on under the one in front

def curve(pts, n=10):
    p = np.array(pts, float); m = len(p); out = []
    for i in range(m):
        a, b, c, d = p[i - 1], p[i], p[(i + 1) % m], p[(i + 2) % m]
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out
def fill(size, pts):
    h, w = size; m = np.zeros((h * UP, w * UP), np.uint8)
    cv2.fillPoly(m, [np.round((np.array(pts) + .5) * UP).astype(np.int32)], 255)
    return cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
def oval(size, e, grow=0):
    if isinstance(e, list):
        m = fill(size, curve(e))
        return cv2.dilate(m, np.ones((2 * grow + 1,) * 2)) if grow else m
    t = np.linspace(0, 2 * np.pi, 90); return fill(size, np.c_[e[0] + (e[2] + grow) * np.cos(t), e[1] + (e[3] + grow) * np.sin(t)])
soft = lambda m, s: cv2.GaussianBlur(m, (0, 0), s)

def build(name, work):
    s = S[name]; L = cv2.imread(f'{work}/{name}-L.png', -1); R = cv2.imread(f'{work}/{name}-R.png', -1)
    h, w = L.shape[:2]; size = (h, w); A = L[..., 3].astype(np.float32) / 255
    # the canvas has the old picture's shape, with the feet on the same line
    a = s['old'][0] / s['old'][1]; W = max(w, h * a); H = W / a; ox, oy = (W - w) / 2, H - h
    out = f'{ROOT}/public/art/front/{name}'; os.makedirs(out, exist_ok=True)
    spot = lambda x, y: [round((x + ox) / W * 100, 2), round((y + oy) / H * 100, 2)]
    def save(key, rgb, al):
        al = al.clip(0, 1); ys, xs = np.where(al > .01); x0, y0, x1, y1 = max(xs.min() - 1, 0), max(ys.min() - 1, 0), min(xs.max() + 2, w), min(ys.max() + 2, h)
        im = np.dstack([rgb.clip(0, 255), al * 255]).round().astype(np.uint8)[y0:y1, x0:x1]; im[im[..., 3] == 0] = 0
        cv2.imwrite(f'{out}/{key}.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 93])
        return [*spot(x0, y0), round((x1 - x0) / W * 100, 2), round((y1 - y0) / H * 100, 2)]
    parts, order = s['parts'], s['order']
    masks = {k: fill(size, p['poly']) for k, p in parts.items()}
    # a spot inside two outlines belongs to the part in front
    for i, k in enumerate(order):
        for f in order[i + 1:]:
            if k in masks and f in masks: masks[k] = masks[k] * (1 - masks[f])
    masks['body'] = (1 - np.clip(sum(masks.values()), 0, 1))
    # a sliver cut off from the rest of the body goes to the part it touches
    n, lab, stat, _ = cv2.connectedComponentsWithStats(((masks['body'] > .5) & (A > .15)).astype(np.uint8), connectivity=8)
    big = stat[1:, cv2.CC_STAT_AREA].max(); far = {k: cv2.distanceTransform((masks[k] < .5).astype(np.uint8), cv2.DIST_L2, 5) for k in parts}
    for c in range(1, n):
        if stat[c, cv2.CC_STAT_AREA] > big * .03: continue
        at = cv2.dilate((lab == c).astype(np.uint8), np.ones((3, 3))) > 0; k = min(parts, key=lambda k: far[k][lab == c].min())
        masks[k][at] = np.maximum(masks[k], masks['body'])[at]; masks['body'][at] = 0
    # nothing carries on right at the edge of the drawing, or it would peek out when they move
    inland = np.clip((cv2.distanceTransform((A > .5).astype(np.uint8), cv2.DIST_L2, 5) - 3) / 4, 0, 1)
    base = L[..., :3].astype(np.float32); pic = {}
    for i, k in enumerate(order):
        own = masks[k]; front = np.zeros(size, np.float32)
        for f in order[i + 1:]: front = np.maximum(front, masks[f])
        sure = (own > .98) & (A > .9)
        near = cv2.distanceTransform((~sure).astype(np.uint8), cv2.DIST_L2, 5)
        under = (front > .02) & (near < BAND) & (own < .98)
        col = cv2.inpaint(np.where(sure[..., None], L[..., :3], 0).astype(np.uint8), (under | ((near < 4) & ~sure)).astype(np.uint8), 4, cv2.INPAINT_TELEA).astype(np.float32)
        # carry on only where the part really meets the one in front, fading out at the end
        rgb = np.where((own > .98)[..., None], base, col); al = np.where(own > .98, A, np.maximum(own * A, np.where(under, np.clip((BAND - near) / 3, 0, 1) * inland, 0)))
        pic[k] = [rgb, al]
    book = {'v': 1, 'size': [round(W), round(H)], 'parts': [], 'faces': []}
    for f in s['faces']:
        rgb, al = pic[f['part']]; eyes = np.zeros(size, np.float32); iris = eyes.copy(); near = eyes.copy()
        for e, i in zip(f['eyes'], f['iris']):
            eyes = np.maximum(eyes, oval(size, e)); near = np.maximum(near, oval(size, e, 3)); iris = np.maximum(iris, oval(size, i))
        hole = eyes.copy()
        if f.get('gold'):  # the glasses stay in front of the eyes
            hsv = cv2.cvtColor(L[..., :3], cv2.COLOR_BGR2HSV); g = ((hsv[..., 0] > 12) & (hsv[..., 0] < 36) & (hsv[..., 1] > 110) & (hsv[..., 2] > 120)).astype(np.uint8)
            g = cv2.morphologyEx(g, cv2.MORPH_OPEN, np.ones((2, 2))); g = soft(cv2.dilate(g, np.ones((3, 3))).astype(np.float32), .6); hole = hole * (1 - g)
        white = np.zeros_like(rgb)
        for e in f['eyes']:
            m = (oval(size, e) > .9) & (cv2.dilate(iris, np.ones((5, 5))) < .05) & (L[..., :3].min(2) > 150)
            white[oval(size, e, 3) > 0] = np.median(L[..., :3][m], axis=0)
        inside = (iris > .95) & (hole > .95)
        dark = cv2.inpaint(L[..., :3], ((~inside) & (cv2.dilate(iris, np.ones((7, 7))) > 0)).astype(np.uint8), 3, cv2.INPAINT_TELEA).astype(np.float32)
        face = {'who': f['who'], 'part': f['part'], 'look': round(min(e[2] if isinstance(e, tuple) else (max(p[0] for p in e) - min(p[0] for p in e)) / 2 for e in f['eyes']) * .36 / W * 100, 2)}
        tag = f['who'] + '-' if f['who'] else ''
        face['white'] = save(tag + 'white', white, np.minimum(near, A)); face['iris'] = save(tag + 'iris', dark, iris)
        pic[f['part']][1] = al * (1 - hole)
        # what differs between the two drawings, softly edged
        face_on = cv2.dilate(masks[f['part']], np.ones((5, 5)))
        def other(img, box, keep=None):
            x0, y0, x1, y1 = box; d = np.abs(soft(img[..., :3].astype(np.float32), .7) - soft(base, .7)).max(2); d = np.maximum(d, np.abs(img[..., 3].astype(np.float32) - L[..., 3]))
            m = np.zeros(size, np.uint8); m[y0:y1, x0:x1] = d[y0:y1, x0:x1] > 24
            m = cv2.morphologyEx(cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
            m = soft(m.astype(np.float32), 1.1) * face_on
            return m * (1 - keep) if keep is not None else m
        lids = np.zeros(size, np.float32)
        for b in f['blink']: lids = np.maximum(lids, other(R, b))
        for e in f['eyes']: lids = np.maximum(lids, soft(oval(size, e, 2), .8))
        Ra = R[..., 3].astype(np.float32) / 255; face['lids'] = save(tag + 'lids', R[..., :3].astype(np.float32), lids * Ra)
        face['open'] = save(tag + 'open', R[..., :3].astype(np.float32), other(R, f['mouth'], near) * Ra)
        # half open: the open mouth drawn shorter, the chin stretched to meet it
        k = f.get('half', .55); x0, _, x1, _ = f['mouth']; Y, X = np.mgrid[0:h, 0:w].astype(np.float32)
        lip = np.interp(X, [p[0] for p in f['lip']], [p[1] for p in f['lip']]); 
        rows = np.where(masks[f['part']] > .5, np.arange(h)[:, None], 0).max(0).astype(np.float32); chin = np.minimum(cv2.GaussianBlur(rows[None], (0, 0), 3)[0] - 8 + (f.get('drop', 0) + 2) * np.exp(-((X[0] - (x0 + x1) / 2) / ((x1 - x0) * .2)) ** 2), f['chin'])[None].astype(np.float32)
        low = np.minimum(f['bottom'], chin - 4); mid = lip + k * (low - lip)
        src = np.where(Y < lip, Y, np.where(Y < mid, lip + (Y - lip) / k, low + (Y - mid) * (chin - low) / np.maximum(chin - mid, 1)))
        src = np.where((Y > chin) | (low < lip + 3), Y, src).astype(np.float32)
        half = cv2.remap(R, X, src, cv2.INTER_CUBIC)
        face['half'] = save(tag + 'half', half[..., :3].astype(np.float32), other(half, f['mouth'], near) * half[..., 3] / 255.)
        book['faces'].append(face)
    for k in order:
        p = parts.get(k, {}); book['parts'].append({'id': k, 'box': save(k, *pic[k]), **({'at': spot(*p['pivot'])} if p else {}), **{x: p[x] for x in ('sway', 'who') if x in p}})
    # everybody standing still, for the crowd pictures
    c = np.zeros((round(H), round(W), 4), np.uint8); X0, Y0 = round(ox), round(H) - h; c[Y0:Y0 + h, X0:X0 + w] = L[:round(H) - Y0]
    cv2.imwrite(f'{out}/still.webp', c, [cv2.IMWRITE_WEBP_QUALITY, 93])
    return book
if __name__ == '__main__':
    books = json.load(open(BOOK)) if os.path.exists(BOOK) else {}
    for n in sys.argv[2:]: books[n] = build(n, sys.argv[1]); print(n, sum(os.path.getsize(f'{ROOT}/public/art/front/{n}/{f}') for f in os.listdir(f'{ROOT}/public/art/front/{n}')) // 1024, 'KB')
    json.dump(books, open(BOOK, 'w'), separators=(',', ':'))
