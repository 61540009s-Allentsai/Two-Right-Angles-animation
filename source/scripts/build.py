# Rebuild using template/app from /tmp/work but images from the live index.html (byte-identical assets)
import re, sys
D='/tmp/work'
live=open('/tmp/site/index.html').read()
img=re.search(r'window.__IMG=(\{.*?\});</script>',live).group(1)
rel=re.search(r'window.__RELIEF=(\{.*?\});</script>',live).group(1)
src=open('/tmp/t3/package/build/three.module.min.js').read()
m=re.search(r'export\{([^}]*)\};?\s*$',src)
pairs=[]
for item in m.group(1).split(','):
    a,_,b=item.strip().partition(' as '); pairs.append(f'{b or a}:{a}')
three='const THREE=(()=>{'+src[:m.start()]+'\nreturn{'+','.join(pairs)+'};})();'
rd=lambda n: open(f'{D}/{n}').read()
import json as _j, base64 as _b, os as _o
HA=f'{D}/helio_assets'
if _o.path.isdir(HA):
    _r=_j.loads(rel); _m=_j.load(open(HA+'/meta.json'))
    b64=lambda p,mime: f'data:{mime};base64,'+_b.b64encode(open(p,'rb').read()).decode()
    for n,m in _m.items(): _r[n]={'img':b64(f'{HA}/{n}.webp','image/webp'),'h':b64(f'{HA}/{n}_h.png','image/png'),'aspect':m['aspect'],'gw':m['gw'],'gh':m['gh'],'zs':m['zs']}
    rel=_j.dumps(_r)
    _i=_j.loads(img); _i['bg_helio']=b64(HA+'/bg_helio.webp','image/webp'); img=_j.dumps(_i)
html=rd('template.html')
for k,v in [('__IMG_JSON__',img),('__THREE__',three),('__DATA__',rd('data.js')),('__PAINT__',rd('paint.js')),('__MODELS__',rd('models.js')),('__RELIEFJS__',rd('relief.js')),('__RELIEF_JSON__',rel),('__KATEX_CSS__',rd('katex_inline.css')),('__MATH_HTML__',rd('math_body.html')),('__APP__','const SAMPLE='+rd('sample.json')+';\n'+rd('app.js')+'\n'+rd('helio.js'))]:
    html=html.replace(k,v,1)
open(sys.argv[1],'w').write(html); print(len(html))
