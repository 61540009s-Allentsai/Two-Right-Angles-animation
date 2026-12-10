import onnxruntime as ort, numpy as np, glob, os, sys
from PIL import Image
SRC="/mnt/user-data/uploads/數學史小說/5_漫畫/3D動畫/models/"
OUT="/tmp/b3/pre/"
so=ort.SessionOptions(); so.intra_op_num_threads=4
isn=ort.InferenceSession("/tmp/dl/isnet.onnx",so,providers=['CPUExecutionProvider'])
dep=ort.InferenceSession("/tmp/dl/da2s.onnx",so,providers=['CPUExecutionProvider'])
print([ (i.name,i.shape) for i in isn.get_inputs()],[ (i.name,i.shape) for i in dep.get_inputs()],[o.shape for o in dep.get_outputs()])
for f in sorted(glob.glob(SRC+"*.png")):
    n=os.path.basename(f)[:-4]
    if len(sys.argv)>1 and n not in sys.argv[1:]: continue
    im=Image.open(f).convert('RGB'); W,H=im.size
    x=np.asarray(im.resize((1024,1024),Image.BILINEAR)).astype(np.float32)/255.
    x=(x-0.5)/1.0; x=x.transpose(2,0,1)[None]
    p=isn.run(None,{isn.get_inputs()[0].name:x})[0][0,0]
    p=(p-p.min())/(p.max()-p.min()+1e-6)
    a=Image.fromarray((p*255).astype(np.uint8)).resize((W,H),Image.BILINEAR)
    a.save(OUT+n+"_a.png")
    # depth
    s=518; L=max(W,H); sq=Image.new('RGB',(L,L),im.getpixel((5,5))); ox,oy=(L-W)//2,(L-H)//2; sq.paste(im,(ox,oy))
    y=np.asarray(sq.resize((s,s),Image.BICUBIC)).astype(np.float32)/255.
    y=(y-np.array([.485,.456,.406]))/np.array([.229,.224,.225]); y=y.transpose(2,0,1)[None].astype(np.float32)
    d=np.squeeze(dep.run(None,{dep.get_inputs()[0].name:y})[0])
    dd=Image.fromarray(d.astype(np.float32),'F').resize((L,L),Image.BICUBIC).crop((ox,oy,ox+W,oy+H)); d=np.asarray(dd)
    d=(d-d.min())/(d.max()-d.min()+1e-6); dw,dh=s,s
    Image.fromarray((d*65535).astype(np.uint16)).save(OUT+n+"_d.png")
    print(n,W,H,dw,dh,flush=True)
