import numpy as np, glob, os, onnxruntime as ort
from PIL import Image
from scipy import ndimage as ndi
SRC='/tmp/helio/'; OUT='/tmp/hb/pre/'
dep=ort.InferenceSession('/tmp/dl/da2s.onnx',providers=['CPUExecutionProvider'])
for f in sorted(glob.glob(SRC+'helio_*.png')):
    n=os.path.basename(f)[:-4]; im=Image.open(f).convert('RGB'); W,H=im.size
    x=np.asarray(im).astype(np.float32)
    mn=x.min(-1); mx=x.max(-1)
    bgc=(mn>226)&((mx-mn)<22)
    lab,k=ndi.label(bgc)
    border=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
    bg=np.isin(lab,list(border))
    fg=~bg
    fg=ndi.binary_opening(fg,iterations=1)
    holes=ndi.binary_fill_holes(fg)&~fg
    if 'mirror' in n: fg=fg|holes
    else:
        hl,hk=ndi.label(holes); hs=ndi.sum(holes,hl,range(1,hk+1))
        small=np.isin(hl,[i+1 for i,v in enumerate(hs) if v<2500]); fg=fg|small
        light=(mn>195)&((mx-mn)<28)&fg
        ll,lk=ndi.label(light); ls=ndi.sum(light,ll,range(1,lk+1))
        big=np.isin(ll,[i+1 for i,v in enumerate(ls) if v>4000])
        fg=fg&~ndi.binary_dilation(big,iterations=1)
        fg=ndi.binary_opening(fg,iterations=1)
    # soft edge from distance to bg
    a=np.clip(ndi.distance_transform_edt(fg)/1.5,0,1)
    Image.fromarray((a*255).astype(np.uint8)).save(OUT+n+'_a.png')
    s=518; y=np.asarray(im.resize((s,s),Image.BICUBIC)).astype(np.float32)/255.
    y=(y-np.array([.485,.456,.406]))/np.array([.229,.224,.225]); y=y.transpose(2,0,1)[None].astype(np.float32)
    d=np.squeeze(dep.run(None,{dep.get_inputs()[0].name:y})[0])
    d=np.asarray(Image.fromarray(d.astype(np.float32),'F').resize((W,H),Image.BICUBIC))
    d=(d-d.min())/(d.max()-d.min()+1e-6)
    Image.fromarray((d*65535).astype(np.uint16)).save(OUT+n+'_d.png')
    print(n, round(fg.mean(),3), flush=True)
