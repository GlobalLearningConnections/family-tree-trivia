# Cuts the ten waving shop owners off their green sheet and makes each one a strip of frames
# with the raised arm swinging. Run: python tools/opening/waves.py sheet.png public/art/ride
import sys, cv2, numpy as np
from PIL import Image
sheet, out = sys.argv[1:3]
N, TALL = 7, 420
WIDE = { 'carols': 1, 'snowball': .75 } # how far to each side of the arm still counts as the arm
K = 2048 / 2000
# cell in the sheet, then [hand, elbow] and how far it swings each way, in degrees
WHO = {
  'letters':   ((0, 0, 395, 550), [((330, 180), (314, 246), -5, 15)]),
  'lightup':   ((395, 0, 800, 550), [((760, 115), (752, 185), -8, 14)]),
  'trim':      ((800, 0, 1165, 550), [((1120, 225), (1112, 272), -6, 15)]),
  'tales':     ((1165, 0, 1610, 550), [((1250, 62), (1256, 172), -10, 10)]),
  'jar':       ((1610, 0, 2000, 550), [((1920, 115), (1908, 185), -5, 15)]),
  'portraits': ((0, 550, 400, 1125), [((58, 660), (90, 712), -14, 8)]),
  'globe':     ((400, 550, 800, 1125), [((732, 785), (700, 818), -14, 14)]),
  'carols':    ((800, 550, 1190, 1125), [((850, 680), (882, 742), -12, 6)]),
  'snowball':  ((1190, 550, 1640, 1125), [((1215, 790), (1236, 836), -14, 12), ((1597, 850), (1577, 892), -12, 14)]),
  'mailbox':   ((1640, 550, 2000, 1125), [((1928, 635), (1893, 725), -6, 15)]),
}
img = np.array(Image.open(sheet).convert('RGB')).astype(np.float32)
bg = np.median(img[:20].reshape(-1, 3), 0)
far = np.sqrt(((img - bg) ** 2).sum(2))
back = (far < 42).astype(np.uint8)
near = cv2.dilate(back, np.ones((5, 5), np.uint8))
alpha = np.where(back > 0, 0, np.where(near > 0, np.clip((far - 30) / 110, 0, 1), 1)).astype(np.float32)
# take the green light off the edges
rgb = img.copy()
spill = np.maximum(0, rgb[..., 1] - np.maximum(rgb[..., 0], rgb[..., 2]))
rgb[..., 1] -= np.where(near > 0, spill, 0)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
for who, (cell, arms) in WHO.items():
  x0, y0, x1, y1 = [int(v * K) for v in cell]
  a = alpha[y0:y1, x0:x1].copy()
  n, lab, st, _ = cv2.connectedComponentsWithStats((a > .3).astype(np.uint8))
  for i in range(1, n):
    if st[i, 4] < 60: a[lab == i] = 0
  cut = np.dstack([rgb[y0:y1, x0:x1] * a[..., None], a * 255])
  pad = 50
  cut = cv2.copyMakeBorder(cut, pad, pad, pad, pad, cv2.BORDER_CONSTANT)
  h, w = cut.shape[:2]
  gx, gy = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
  # Lift each arm off, from the elbow up: the piece past the elbow that holds the hand.
  body, lifted = cut.copy(), []
  e = 1 if who == 'tales' else 7 # his bell hangs on by a thin handle
  for hand, elbow, lo, hi in arms:
    hx, hy = hand[0] * K - x0 + pad, hand[1] * K - y0 + pad
    ex, ey = elbow[0] * K - x0 + pad, elbow[1] * K - y0 + pad
    L = np.hypot(hx - ex, hy - ey); ux, uy = (hx - ex) / L, (hy - ey) / L
    past = (((gx - ex) * ux + (gy - ey) * uy) > 0) & (np.abs((gx - ex) * -uy + (gy - ey) * ux) < WIDE.get(who, .55) * L)
    _, lab = cv2.connectedComponents(cv2.erode((past & (cut[..., 3] > 60)).astype(np.uint8), np.ones((e, e), np.uint8)))
    mine = cv2.dilate((lab == lab[int(hy), int(hx)]).astype(np.uint8), np.ones((11, 11), np.uint8)) * past
    assert lab[int(hy), int(hx)] > 0, who
    lifted.append((cut * mine[..., None], ex, ey, ux, uy, L, lo, hi))
    body = body * (1 - mine[..., None])
  frames = []
  for f in range(N):
    fr = body.copy()
    for arm, ex, ey, ux, uy, L, lo, hi in lifted:
      deg = lo + (hi - lo) * (1 - np.cos(np.pi * f / (N - 1))) / 2
      sx, sy = gx, gy
      for _ in range(4):
        r = -np.radians(deg) * smooth(0, .6, ((sx - ex) * ux + (sy - ey) * uy) / L)
        c, q = np.cos(r), np.sin(r)
        sx, sy = ex + (gx - ex) * c - (gy - ey) * q, ey + (gx - ex) * q + (gy - ey) * c
      top = cv2.remap(arm.astype(np.float32), sx.astype(np.float32), sy.astype(np.float32), cv2.INTER_LINEAR)
      fr = top + fr * (1 - top[..., 3:] / 255)
    frames.append(fr)
  seen = np.max([fr[..., 3] for fr in frames], 0) > 20
  ys, xs = np.where(seen.any(1))[0], np.where(seen.any(0))[0]
  big = 520 * K
  k = TALL / big
  strip = []
  for fr in frames:
    c = fr[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1]
    c = cv2.resize(c, (round(c.shape[1] * k), round(c.shape[0] * k)), interpolation=cv2.INTER_AREA)
    al = np.clip(c[..., 3:], 0, 255)
    strip.append(np.dstack([np.where(al > 0, c[..., :3] / np.maximum(al / 255, 1e-3), 0), al]))
  s = np.clip(np.hstack(strip), 0, 255).astype(np.uint8)
  Image.fromarray(s).save(f'{out}/wave-{who}.webp', quality=86, method=4)
  print(who, strip[0].shape[1], strip[0].shape[0])
