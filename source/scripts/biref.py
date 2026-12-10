import onnxruntime as ort, numpy as np, glob, os, sys
from PIL import Image
SRC="/mnt/user-data/uploads/數學史小說/5_漫畫/3D動畫/models/"; PRE="/tmp/b3/pre/"
so=ort.SessionOptions(); so.intra_op_num_threads=4
s=ort.InferenceSession("/tmp/dl/birefnet_lite.onnx",so,providers=['CPUExecutionProvider'])
inp=s.get_inputs()[0]; print(inp.name,inp.shape,[o.shape for o in s.get_outputs()][:3])
names=sorted(os.path.basename(f)[:-4] for f in glob.glob(SRC+'*.png'))
if len(sys.argv)>1: names=sys.argv[1:]
for n in names:
    im=Image.open(SRC+n+'.png').convert('RGB'); W,H=im.size
    x=np.asarray(im.resize((1024,1024),Image.BILINEAR)).astype(np.float32)/255.
    x=(x-np.array([.485,.456,.406]))/np.array([.229,.224,.225]); x=x.transpose(2,0,1)[None].astype(np.float32)
    o=s.run(None,{inp.name:x}); p=o[-1] if o[-1].shape[-1]==1024 else o[0]
    p=np.squeeze(p); p=1/(1+np.exp(-p))
    Image.fromarray((p*255).astype(np.uint8)).resize((W,H),Image.BILINEAR).save(PRE+n+'_a.png')
    print(n,flush=True)
