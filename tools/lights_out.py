# Makes public/art/map/dark: each building on the village map with its lights out.
import numpy as np, sys
from PIL import Image, ImageDraw, ImageFilter
R='public/art/' # run from the repo root
im=Image.open(R+'village-map.jpg').convert('RGB'); W,H=im.size; k=W/2000
a=np.asarray(im).astype(np.float32)/255
r,g,b=a[...,0],a[...,1],a[...,2]
w=np.clip((r-b+.18)/.3,0,1); w=w*w*(3-2*w)
glass=np.clip((r-b-.32)/.25,0,1)*np.clip((r-.6)/.2,0,1) # windows and bulbs
v=np.maximum(b,.55*g)*(1-.45*glass)
night=np.stack([v*.60+.02,v*.54+.02,v*.98+.06],-1)
night=.8*night+.2*a*np.array([.42,.38,.6])
d=a*(1-w[...,None])+night*w[...,None]
d*=.9
Image.fromarray((np.clip(d,0,1)*255).astype('uint8')).save('/tmp/dark_full.png')
# One see-through patch per building: its own bit of the village with the lights out.
import re, os
src=open('src/lib/villageMap.js').read()
B=dict((m[0],[int(x) for x in m[1].split(',')]) for m in re.findall(r"(\w+): \{ box: \[([\d, ]+)\]",src))
os.makedirs(R+'map/dark',exist_ok=True)
D=Image.open('/tmp/dark_full.png'); PAD=60
for s in ['letters','lightup','trim','tales','jar','portraits','globe','carols','snowball']:
    x,y,bw,bh=B[s]; bx=[(x-PAD)*k,(y-PAD)*k,(x+bw+PAD)*k,(y+bh+PAD)*k]; bx=[round(t) for t in bx]
    p=D.crop(bx).convert('RGBA'); m=Image.new('L',p.size,0)
    f=round(42*k); ImageDraw.Draw(m).rounded_rectangle([f,f,p.width-f,p.height-f],radius=round(70*k),fill=255)
    p.putalpha(m.filter(ImageFilter.GaussianBlur(f*.42))); p.save(f'{R}map/dark/{s}.webp',quality=82)
