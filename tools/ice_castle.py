# The ice over the North Pole castle. Cuts the ice off its painting, so it sits exactly over
# the castle in art/stops/northpole-1.jpg, and paints that same castle into the village map.
#   python3 tools/ice_castle.py <castle.png> <ice.png> <lock.png> <village map without it>
# The four paintings are in the project's files, in design/north-pole-castle/ice/.
import os, sys
from PIL import Image, ImageDraw, ImageFilter

castle, ice, lock, village = (Image.open(f) for f in sys.argv[1:5])
BOX = (200, 0, 1330, 770)        # the castle in its 2048 x 1152 painting
MAP = (1143.4, 0, 281.7, 192)    # where that lands on the 2000-wide map (ICE_ON_MAP in villageMap.js)
SHAPE = [(120, -90), (1000, -90), (1040, 300), (1035, 640), (880, 690), (640, 682), (520, 682), (260, 700), (180, 640), (160, 560), (70, 560), (65, 200)]

soft = Image.new('L', (BOX[2] - BOX[0], BOX[3] - BOX[1]), 0)
ImageDraw.Draw(soft).polygon(SHAPE, fill=255)
soft = soft.filter(ImageFilter.GaussianBlur(26))
def cut(im):
    piece = im.convert('RGB').crop(BOX).convert('RGBA')
    piece.putalpha(soft)
    return piece

os.makedirs('public/art/ice', exist_ok=True)
cut(ice).save('public/art/ice/castle.webp', quality=84)
lock = lock.convert('RGBA')
lock = lock.crop(lock.getbbox())
lock.resize((480, round(480 * lock.height / lock.width)), Image.LANCZOS).save('public/art/ice/lock.webp', quality=88)
print('lock', lock.size)

k = village.width / 2000
x, y, w, h = (v * k for v in MAP)
piece = cut(castle).resize((round(w), round(h)), Image.LANCZOS)
village = village.convert('RGB')
village.paste(piece, (round(x), round(y)), piece)
village.save('public/art/village-map.jpg', quality=90, progressive=True, optimize=True)

# The frozen pictures for the stop pages: the castle's own, and the mailbox's view up the hill.
def freeze(im, box, lockbox):
    x, y, w, h = box
    a = cut(ice).resize((round(w), round(h)), Image.LANCZOS)
    im.paste(a, (round(x), round(y)), a)
    left, top, wide = lockbox
    b = lock.resize((round(w * wide), round(w * wide * lock.height / lock.width)), Image.LANCZOS)
    im.paste(b, (round(x + w * left), round(y + h * top)), b)
    return im

freeze(castle.convert('RGB'), (BOX[0], BOX[1], BOX[2] - BOX[0], BOX[3] - BOX[1]), (.41, .585, .19)).save('public/art/stops/northpole-frozen.jpg', quality=88, progressive=True, optimize=True)
view = freeze(village.copy(), (x, y, w, h), (.36, .46, .29))
view.crop(tuple(round(v * k) for v in (984, 0, 2000, 571.5))).resize((1280, 720), Image.LANCZOS).save('public/art/stops/mailbox-2.jpg', quality=88, progressive=True, optimize=True)
