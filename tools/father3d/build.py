# Makes a clip of Father Christmas saying any recording, for no credits. It picks real frames of
# him talking so his mouth fits how loud each moment is, and smooths the joins. It also follows
# the blank book, so the game can lay the family's name on it (src/components/bookTitle.js).
#   python3 build.py FOLDER [clip or path/to/recording.mp3 ...]    FOLDER has talk.mp4, read.mp4 and santa.mp4: him on green
# Needs numpy, opencv-python-headless and ffmpeg. Writes public/art/father3d and
# src/lib/father3dBook.json.
import cv2, json, os, subprocess, sys
import numpy as np
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')
V, OUT, BOOK = ROOT+'/public/voice/', ROOT+'/public/art/father3d/', ROOT+'/src/lib/father3dBook.json'
FPS = 24
X0, X1, Y0, Y1 = 260, 1150, 60, 1370  # him, in the 1440 square
H = 960; W = round(H*(X1-X0)/(Y1-Y0)/2)*2
TITLE = np.float32([(628, 520), (781, 484), (774, 618), (625, 656)])*1.1782+(72, 90)  # where the title goes on the first frame
TAIL = 1.4  # seconds he stays once he's finished, while the snow takes him
WIZARD, SANTA = ('talk', 'read'), ('santa',)

def video(p):
    c = cv2.VideoCapture(p); o = []
    while True:
        ok, f = c.read()
        if not ok: return o
        o.append(f)

def study(F):
    """For each frame: nose x and y, how open the mouth is, and the title's corners."""
    g = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY) for f in F]
    face = lambda f: f[200:520, 540:940]
    # his nose: the reddest round thing in the middle of the face, near where it just was
    at, nose = np.array([732., 354.]), []
    for f in F:
        c = face(f).astype(np.int32); red = cv2.GaussianBlur((c[..., 2]-c[..., 0]).clip(0, 255).astype(np.float32), (0, 0), 9)
        yy, xx = np.mgrid[200:520, 540:940]
        s = red-.9*np.hypot(xx-at[0], yy-at[1]); y, x = np.unravel_index(s.argmax(), s.shape); at = np.array([x+540., y+200.]); nose.append(at)
    nose = np.array(nose); opened = []
    for f, (x, y) in zip(F, nose.astype(int)):
        r = f[y+22:y+96, x-42:x+48].max(2); opened.append(float((r < 118).sum()))
    # the book: points on its right cover, followed from the first frame
    m = np.zeros_like(g[0]); cv2.fillConvexPoly(m, (np.float32([(590, 480), (835, 415), (822, 640), (595, 705)])*1.1782+(72, 90)).astype(np.int32), 255)
    p = cv2.goodFeaturesToTrack(g[0], 300, .01, 7, mask=m); corners = []; q = p
    for f in g:
        q, ok, _ = cv2.calcOpticalFlowPyrLK(g[0], f, p, q.copy(), winSize=(31, 31), maxLevel=3, flags=cv2.OPTFLOW_USE_INITIAL_FLOW); ok = ok.ravel() == 1
        A, _ = cv2.findHomography(p[ok], q[ok], cv2.RANSAC, 2.0); corners.append(cv2.perspectiveTransform(TITLE[None], A)[0])
    c = np.array(corners); k = np.array([1, 2, 3, 2, 1])/9
    c = np.stack([np.convolve(np.pad(c[:, i, j], 2, 'edge'), k, 'valid') for i in range(4) for j in range(2)], 1).reshape(-1, 4, 2)
    return nose, np.array(opened), c.astype(np.float32)

SRC, INFO = {}, {}
def load(folder, names):
    for n in names:
        if n in SRC: continue
        SRC[n] = video(f'{folder}/{n}.mp4'); INFO[n] = study(SRC[n])
        print(n, len(SRC[n]), 'mouth', np.quantile(INFO[n][1], [0, .25, .5, .75, .9, 1]).astype(int), 'book moves', np.abs(INFO[n][2]-INFO[n][2][0]).max().round(1))

def loudness(path):
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', '24000', '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)
    # each frame a touch early, because a mouth opens before the sound
    e = np.array([np.sqrt((x[i*1000:int((i+2.2)*1000)]**2).mean()) for i in range(len(x)//1000)])
    return np.clip(e/np.quantile(e[e > e.max()*.06], .9), 0, 1.15)

def looks(n, per=6.5):
    # 1 is reading, 0 is looking at everybody: he starts and ends with them
    t = np.arange(n)/FPS; end = n/FPS
    if end < 5: return np.zeros(n)
    return np.clip(.5-.75*np.cos((t-1.0)/per*2*np.pi), 0, 1)*(t > 1)*(t < end-2.6)

def eyes(s):
    x, y = INFO[s[0]][0][s[1]].astype(int); return float((frame(s)[y-85:y-12, x-80:x+80].max(2) < 60).sum())

def pick(e, names, used, start=None, end=None, awake=False):
    st = [(n, i) for n in names for i in range(len(SRC[n]))]; N = len(st); ix = {s: k for k, s in enumerate(st)}
    raw = np.array([INFO[n][1][i] for n, i in st]); lo, hi = np.quantile(raw, .12), np.quantile(raw, .93); op = np.clip((raw-lo)/(hi-lo), 0, 1.1)
    nose = np.array([INFO[n][0][i] for n, i in st])/1440
    th = np.array([cv2.resize(SRC[n][i][70:560, 400:1060], (44, 33), interpolation=cv2.INTER_AREA).astype(np.float32).ravel()/255 for n, i in st])
    D = np.sqrt(np.maximum((th**2).sum(1)[:, None]+(th**2).sum(1)[None]-2*th@th.T, 0)/th.shape[1])*14+np.hypot(nose[:, None, 0]-nose[None, :, 0], nose[:, None, 1]-nose[None, :, 1])*30
    J = 2.0+D*5  # a join shows more than a mouth that's a touch off, and running him backwards shows most
    for k, (n, i) in enumerate(st):
        for d in range(-10, 13):
            j = ix.get((n, i+d))
            if j is not None: J[k, j] = {1: 0, 0: 1, 2: .35, -1: 2.5}.get(d, max(J[k, j], 4))
    want = np.where(e < .12, 0, np.clip(e, 0, 1)**.8); down = nose[:, 1]; a, b = np.quantile(down, .15), np.quantile(down, .9); reads = np.clip((down-a)/(b-a), 0, 1); look = looks(len(e))
    cost = lambda t: 1.9*np.abs(op-want[t])**1.4*(1.5 if want[t] == 0 else 1)+.3*np.abs(reads-look[t])
    tired = np.array([used.get(s, 0) for s in st])*.02
    if awake:  # between lines he mostly watches everybody
        w = np.array([eyes(s) for s in st]); tired = tired+.45*(w < np.quantile(w, .6))
    C = cost(0)+tired+(0 if start is None else 8*D[ix[start]]); B = []
    for t in range(1, len(e)):
        M = C[:, None]+J; b = M.argmin(0); B.append(b); C = M[b, np.arange(N)]+cost(t)+tired
    if end is not None: C = C+8*D[ix[end]]
    k = C.argmin(); P = [k]
    for b in B[::-1]: k = b[k]; P.append(k)
    P = P[::-1]; r = [st[k] for k in P]
    for n, i in r:
        for d in range(-2, 3): used[(n, i+d)] = used.get((n, i+d), 0)+.4
    print('  frames', len(r), 'mouth fits', round(np.corrcoef(op[P], want)[0, 1], 2), 'joins', len(joins(r)))
    return r

joins = lambda r: [t for t in range(1, len(r)) if not (r[t][0] == r[t-1][0] and -1 <= r[t][1]-r[t-1][1] <= 2)]
def frame(s): return SRC[s[0]][min(max(s[1], 0), len(SRC[s[0]])-1)]
def corner(s): return INFO[s[0]][2][min(max(s[1], 0), len(SRC[s[0]])-1)]
GRID = np.mgrid[0:1440, 0:1440].astype(np.float32)
def morph(a, b, w):
    s = lambda f: cv2.cvtColor(cv2.resize(f, (720, 720), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY)
    d = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); A, Bb = s(a), s(b); y, x = GRID
    f = cv2.resize(d.calc(A, Bb, None), (1440, 1440))*2; g = cv2.resize(d.calc(Bb, A, None), (1440, 1440))*2
    p = cv2.remap(a, x-f[..., 0]*w, y-f[..., 1]*w, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    q = cv2.remap(b, x-g[..., 0]*(1-w), y-g[..., 1]*(1-w), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return cv2.addWeighted(p, 1-w, q, w, 0)

GREEN = (73, 184, 2)
def key(f):
    """His colours over black on the top half, and his outline in white on the bottom half."""
    f = cv2.resize(f[Y0:Y1, X0:X1], (W, H), interpolation=cv2.INTER_AREA)
    c = cv2.cvtColor(f, cv2.COLOR_BGR2YCrCb).astype(np.float32)[..., 1:]; g = cv2.cvtColor(np.uint8([[GREEN]]), cv2.COLOR_BGR2YCrCb)[0, 0, 1:].astype(np.float32)
    a = np.clip((np.hypot(c[..., 0]-g[0], c[..., 1]-g[1])/360-.1)/.09, 0, 1)[..., None]
    o = np.clip(f-(1-a)*GREEN, 0, 255*a); o[..., 1] = np.minimum(o[..., 1], np.maximum(o[..., 0], o[..., 2]))
    return np.vstack([o, np.repeat(a*255, 3, 2)]).round().astype(np.uint8)

def render(r, name, turn=None, h=3):
    """`turn` is the frame he becomes Santa on: there the two are only faded, inside the swirl of snow."""
    J = joins(r)
    def one(t):
        near = [j for j in J if j-h <= t < j+h]
        if not near: return key(frame(r[t])), corner(r[t])
        j = min(near, key=lambda j: abs(j-.5-t)); a, b = r[j-1], r[j]; w = (t-j+h+.5)/(2*h)
        a, b = (a[0], a[1]+(t-j+1)), (b[0], b[1]+(t-j)); c = corner(a)*(1-w)+corner(b)*w
        return (cv2.addWeighted(key(frame(a)), 1-w, key(frame(b)), w, 0) if j == turn else key(morph(frame(a), frame(b), w))), c
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H*2}', '-r', str(FPS), '-i', '-', '-an', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-vf', 'scale=out_color_matrix=bt709', '-c:v', 'libx264', '-preset', 'medium', '-crf', '26', '-g', '24', '-movflags', '+faststart', f'{OUT}{name}.mp4'], stdin=subprocess.PIPE)
    c = []
    with ThreadPoolExecutor(4) as ex:
        for k in range(0, len(r), 24):
            for f, q in ex.map(one, range(k, min(k+24, len(r)))): p.stdin.write(f.tobytes()); c.append(q)
    p.stdin.close(); p.wait()
    return [int(v) for v in ((np.array(c)-(X0, Y0))*H/(Y1-Y0)*4).round().ravel()]

NARRATOR = ['train-lead', 'train-tie', 'train-go', 'northpole', 'awards', 'awards-end']
JOE = ['gather', 'quiet', 'manners', 'five-minutes', 'one-minute', 'seats', 'begin', 'phones', 'peeking', 'hurry', 'applause', 'break', 'welcome-back', 'goodnight']
if __name__ == '__main__':
    folder, only = sys.argv[1], sys.argv[2:]
    os.makedirs(OUT, exist_ok=True)
    book = json.load(open(BOOK)) if only and os.path.exists(BOOK) else {'clips': {}}
    book['size'] = [W, H]; used = {}
    for name in only or ['talk', 'wait', 'santa-talk', *NARRATOR, *JOE]:
        file = V+('narrator/' if name in NARRATOR else 'joe/')+name+'.mp3'
        if name.endswith('.mp3'): file, name = name, os.path.basename(name)[:-4]
        print(name); santa = name in ('awards', 'awards-end', 'santa-talk'); names = SANTA if santa else WIZARD
        load(folder, WIZARD+SANTA if name == 'northpole' else names); turn = None; first = (names[0], 0)
        if name in ('talk', 'santa-talk'):  # goes round and round, for a line without a clip of its own
            e = np.concatenate([loudness(V+f'narrator/{x}.mp3') for x in (('northpole', 'awards') if santa else ('train-lead', 'train-go'))]); r = pick(e, names, used, first, first)
        elif name == 'wait': e = np.zeros(7*FPS); r = pick(e[:len(e)//2], names, used, awake=True); r += r[::-1]  # between lines: there and back, so it goes round without a jump
        else:
            e = loudness(file); said = len(e)/FPS; e = np.r_[e, np.zeros(int(TAIL*FPS))]
            if name == 'northpole':
                turn = int(4.3*FPS); r = pick(e[:turn], WIZARD, used, first, first)+pick(e[turn:], SANTA, used, ('santa', 0))
            else: r = pick(e, names, used)
        book['clips'][name] = {'seconds': round(len(e)/FPS if name in ('talk', 'santa-talk', 'wait') else said, 2), 'corners': render(r, name, turn), 'v': 2}
        json.dump(book, open(BOOK, 'w'), separators=(',', ':'))
