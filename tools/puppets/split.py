# Splits a painting into its two drawings and lines the second up with the first.
#   python3 tools/puppets/split.py <folder with the paintings> <work folder> flashbulb ...
import cv2,numpy as np,sys
P,OUT=sys.argv[1]+'/',sys.argv[2]
for n in sys.argv[3:]:
    im=cv2.imread(P+n+'.png',-1); h,w=im.shape[:2]
    a=(im[...,3]>20).any(0); 
    c=np.where(~a[w//2-120:w//2+120])[0]+w//2-120; mid=int(np.median(c))
    L,R=im[:,:mid],im[:,mid:]
    def bb(x):
        ys,xs=np.where(x[...,3]>20); return xs.min(),ys.min(),xs.max()+1,ys.max()+1
    l,r=bb(L),bb(R); print(n,im.shape,mid,l,r)
    W,H=max(l[2]-l[0],r[2]-r[0])+8,max(l[3]-l[1],r[3]-r[1])+8
    def cut(x,b):
        o=np.zeros((H,W,4),np.uint8); y=x[b[1]:b[3],b[0]:b[2]]; o[4:4+y.shape[0],4:4+y.shape[1]]=y; return o
    A,B=cut(L,l),cut(R,r)
    g=lambda x:cv2.GaussianBlur((cv2.cvtColor(x[...,:3],cv2.COLOR_BGR2GRAY)*(x[...,3]/255.)).astype(np.float32),(0,0),1.5)
    M=np.eye(2,3,dtype=np.float32)
    cc,M=cv2.findTransformECC(g(A),g(B),M,cv2.MOTION_AFFINE,(3,200,1e-6),None,5); print(cc,M.round(3).tolist())
    pm=B.astype(np.float32); pm[...,:3]*=pm[...,3:]/255
    B=cv2.warpAffine(pm,M,(W,H),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP).clip(0,255); al=np.maximum(B[...,3:],1)/255; B[...,:3]=(B[...,:3]/al).clip(0,255)
    cv2.imwrite(f'{OUT}/{n}-L.png',A); cv2.imwrite(f'{OUT}/{n}-R.png',B.astype(np.uint8))
