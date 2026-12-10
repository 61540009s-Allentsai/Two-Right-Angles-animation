import numpy as np, json, os, sys, glob
from PIL import Image, ImageFilter
from scipy import ndimage as ndi
SRC="/mnt/user-data/uploads/數學史小說/5_漫畫/3D動畫/models/"
PRE="/tmp/b3/pre/"; OUT="/tmp/b3/assets/"
CHAR={'winkel_1821','winkel_1860','gauss_1821','winkel_1813'}
SLAB={'table','writing_desk','cupboard','tile_stove','heliotrope_case','lectern','book_open','book_closed','sealed_letter','church_tower','summit_rock'}
meta={}
names=sorted(os.path.basename(f)[:-4] for f in glob.glob(SRC+'*.png'))
if len(sys.argv)>1: names=sys.argv[1:]
for n in names:
    im=np.asarray(Image.open(SRC+n+'.png').convert('RGB')).astype(np.float32)
    a=np.asarray(Image.open(PRE+n+'_a.png')).astype(np.float32)/255.
    d=np.asarray(Image.open(PRE+n+'_d.png')).astype(np.float32)/65535.
    H,W=a.shape
    # clean alpha: keep largest component (plus big ones), fill holes smaller than tiny
    m=a>0.5
    lab,k=ndi.label(m); sizes=ndi.sum(m,lab,range(1,k+1))
    keep=np.zeros_like(m)
    for i,s in enumerate(sizes):
        if s>0.002*m.sum(): keep|=lab==(i+1)
    a=a*ndi.binary_dilation(keep,iterations=3)
    m=a>0.5
    ys,xs=np.where(m); pad=6
    y0,y1=max(ys.min()-pad,0),min(ys.max()+pad+1,H); x0,x1=max(xs.min()-pad,0),min(xs.max()+pad+1,W)
    im=im[y0:y1,x0:x1]; a=a[y0:y1,x0:x1]; d=d[y0:y1,x0:x1]; m=m[y0:y1,x0:x1]
    h,w=a.shape
    # colour decontamination: push interior colours outward over the edge band
    inner=ndi.binary_erosion(m,iterations=3)
    idx=ndi.distance_transform_edt(~inner,return_distances=False,return_indices=True)
    fixed=im[idx[0],idx[1]]
    band=(a>0.02)&~inner
    im2=im.copy(); im2[band]=fixed[band]*0.85+im[band]*0.15
    alpha=np.clip((a-0.35)/0.3,0,1)  # sharpen edge
    # texture size
    L=900 if n in CHAR else 640
    s=min(1.0,L/max(h,w)); tw,th=max(2,int(w*s)),max(2,int(h*s))
    rgba=np.dstack([np.clip(im2,0,255),alpha*255]).astype(np.uint8)
    Image.fromarray(rgba,'RGBA').resize((tw,th),Image.LANCZOS).save(OUT+n+'.webp',quality=84,method=6)
    # height field grid
    G=120 if n in CHAR else 96
    gs=G/max(h,w); gw,gh=max(8,round(w*gs)),max(8,round(h*gs))
    am=np.asarray(Image.fromarray((a*255).astype(np.uint8)).resize((gw,gh),Image.BILINEAR)).astype(np.float32)/255.
    dm=np.asarray(Image.fromarray(d.astype(np.float32),'F').resize((gw,gh),Image.BILINEAR))
    mk=am>0.5
    dt=ndi.distance_transform_edt(mk)            # grid px
    R=ndi.maximum_filter(dt,size=max(3,int(0.12*gw)))
    R=ndi.gaussian_filter(R,1.5)+1e-3
    inf=np.sqrt(np.clip(dt*(2*R-dt),0,None))     # circular-ish cross section
    inf=ndi.gaussian_filter(inf,0.8)*mk
    # depth detail
    if mk.sum()>10:
        dn=(dm-np.percentile(dm[mk],5))/(np.percentile(dm[mk],95)-np.percentile(dm[mk],5)+1e-6)
    else: dn=dm
    low=ndi.gaussian_filter(dn,gw*0.08); hp=dn-low
    edge=np.clip(dt/3.0,0,1)
    if n in SLAB:
        ew=max(2.0,0.035*gw); es=np.clip(dt/ew,0,1); es=es*es*(3-2*es)
        th=np.minimum(0.10*gw*es, inf)          # flat slab with rounded rim (thin parts stay thin)
        zf=th + edge*(0.16*gw*(dn-0.5) + 0.05*gw*hp)
        zf=np.maximum(zf,0.4*th)*mk
        zb=0.9*th
    else:
        zf=0.85*inf + edge*(0.10*gw*(dn-0.5)*0.35 + 0.06*gw*hp)
        zf=np.maximum(zf,0.35*inf)*mk
        zb=0.75*inf
    zf/=gw; zb/=gw                              # in units of object width
    scale=max(zf.max(),zb.max(),1e-6)
    enc=np.dstack([zf/scale*255,zb/scale*255,np.clip(ndi.binary_dilation(mk,iterations=1)*255,0,255)]).astype(np.uint8)
    Image.fromarray(enc,'RGB').save(OUT+n+'_h.png')
    meta[n]={'w':w,'h':h,'aspect':w/h,'gw':gw,'gh':gh,'zs':float(scale),'crop':[int(x0),int(y0),int(x1),int(y1)]}
    print(n,w,h,'grid',gw,gh,'zmax',round(float(scale),3),os.path.getsize(OUT+n+'.webp')//1024,'KB',flush=True)
old={}
if os.path.exists(OUT+'meta.json'): old=json.load(open(OUT+'meta.json'))
old.update(meta); json.dump(old,open(OUT+'meta.json','w'),indent=0)
