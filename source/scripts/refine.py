import numpy as np, glob, os, sys
from PIL import Image
from scipy import ndimage as ndi
SRC="/mnt/user-data/uploads/數學史小說/5_漫畫/3D動畫/models/"; PRE="/tmp/b3/pre/"
names=sorted(os.path.basename(f)[:-4] for f in glob.glob(SRC+'*.png'))
if len(sys.argv)>1: names=sys.argv[1:]
for n in names:
    im=np.asarray(Image.open(SRC+n+'.png').convert('RGB')).astype(np.float32)
    a=np.asarray(Image.open(PRE+n+'_a.png')).astype(np.float32)/255.
    H,W=a.shape; s=4
    sm=im[::s,::s]; am=a[::s,::s]
    bgm=ndi.binary_erosion(am<0.03,iterations=6)
    # background estimate by normalised convolution
    B=np.zeros_like(sm)
    for c in range(3):
        num=ndi.gaussian_filter(sm[...,c]*bgm,25); den=ndi.gaussian_filter(bgm.astype(np.float32),25)+1e-4
        B[...,c]=num/den
    B=np.stack([np.asarray(Image.fromarray(B[...,c],'F').resize((W,H),Image.BILINEAR)) for c in range(3)],-1)
    Ls=im.sum(-1)+1; Lb=B.sum(-1)+1
    chi=im/Ls[...,None]; chb=B/Lb[...,None]
    cd=np.sqrt(((chi-chb)**2).sum(-1))*100     # chromaticity distance
    lr=Ls/Lb                                    # luminance ratio
    fg=(cd>2.2)|(lr>1.07)
    fg=ndi.binary_opening(fg,iterations=2)
    fg=fg|(a>0.5)
    # keep components touching the isnet object
    lab,k=ndi.label(fg); core=set(np.unique(lab[a>0.6]))-{0}
    fg=np.isin(lab,list(core))
    # fill small holes
    holes=ndi.binary_fill_holes(fg)&~fg
    hl,hk=ndi.label(holes); hs=ndi.sum(holes,hl,range(1,hk+1))
    small=np.isin(hl,[i+1 for i,v in enumerate(hs) if v<0.004*H*W])
    fg=fg|small
    fg=ndi.binary_closing(fg,iterations=2)
    soft=ndi.gaussian_filter(fg.astype(np.float32),1.0)
    out=np.maximum(np.where(fg,np.maximum(soft,a),np.minimum(soft,a)),0)
    Image.fromarray((np.clip(out,0,1)*255).astype(np.uint8)).save(PRE+n+'_a.png')
    print(n,'fg%',round(fg.mean()*100,1),'isnet%',round((a>0.5).mean()*100,1),flush=True)
