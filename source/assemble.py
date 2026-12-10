import re, json, base64, sys, os
src = open('/tmp/t3/package/build/three.module.min.js').read()
m = re.search(r'export\{([^}]*)\};?\s*$', src)
pairs = []
for item in m.group(1).split(','):
    a, _, b = item.strip().partition(' as ')
    pairs.append(f'{b or a}:{a}')
three = 'const THREE=(()=>{' + src[:m.start()] + '\nreturn{' + ','.join(pairs) + '};})();'
D = os.path.dirname(os.path.abspath(__file__))
imgs = {f[:-5]: 'data:image/webp;base64,' + base64.b64encode(open(f'{D}/img/{f}','rb').read()).decode() for f in sorted(os.listdir(f'{D}/img'))}
rd = lambda n: open(f'{D}/{n}').read()
meta = json.load(open(f'{D}/assets/meta.json'))
b64 = lambda p, mime: f'data:{mime};base64,' + base64.b64encode(open(p,'rb').read()).decode()
relief = {n: {'img': b64(f'{D}/assets/{n}.webp','image/webp'), 'h': b64(f'{D}/assets/{n}_h.png','image/png'), 'aspect': m['aspect'], 'gw': m['gw'], 'gh': m['gh'], 'zs': m['zs']} for n, m in meta.items()}
html = rd('template.html')
for k, v in [('__IMG_JSON__', json.dumps(imgs)), ('__THREE__', three), ('__DATA__', rd('data.js')), ('__PAINT__', rd('paint.js')), ('__MODELS__', rd('models.js')), ('__RELIEFJS__', rd('relief.js')), ('__RELIEF_JSON__', json.dumps(relief)), ('__APP__', rd('app.js'))]:
    html = html.replace(k, v)
open(sys.argv[1], 'w').write(html); print(len(html))
