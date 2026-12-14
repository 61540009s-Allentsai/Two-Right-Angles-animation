# 把科普文章的 markdown 轉成網站「數學背景」面板的 HTML（KaTeX 預先排版、圖片外連 math/fig_X-Y.webp）
import re, json, subprocess, base64, os, html
import markdown
SRC = '/tmp/kepu.md'
md = open(SRC, encoding='utf-8').read()
md = md.replace('&#91;', '[')

# 1) 標題、日期行拿掉（面板自己有標題）
lines = md.split('\n')
assert lines[0].startswith('# ')
md = '\n'.join(lines[1:])
md = re.sub(r'^\s*Dec \d+, 2026 · @\S+\s*$', '', md, count=1, flags=re.M)

# 2) LaTeX 區塊 → 佔位
tex = []
def keep(m):
    tex.append(m.group(1).strip()); return f'\n\nMATHBLOCK{len(tex)-1}X\n\n'
md = re.sub(r'```latex\n(.*?)\n```', keep, md, flags=re.S)
assert '```' not in md, 'other code block left'
# 內文裡的純文字上下標（k\_g、E\_v、e^(−s/a)）→ HTML 上下標
md = re.sub(r'([A-Za-z])\\_([A-Za-z0-9]+)', r'\1<sub>\2</sub>', md)
md = re.sub(r'e\^\(([^()]*)\)', r'e<sup>\1</sup>', md)


# 3) 圖片佔位 + 下一行的斜體圖說 → figure
figs = []
def fig(m):
    k, cap = m.group(1), m.group(2).strip()
    figs.append(k)
    return f'\n\nFIGBLOCK{len(figs)-1}X\n\n'
md = re.sub(r'\[image: 圖 (\d-\d+)\s*(.*?)\\\]\s*\n\s*\n\*圖 \1[^\n]*\*', fig, md)
assert '[image:' not in md, 'unmatched image'
capt = re.findall(r'\[image: 圖 (\d-\d+)\s*(.*?)\\\]', open(SRC, encoding='utf-8').read().replace('&#91;', '['))
capmap = {k: c.strip() for k, c in capt}

# 4) KaTeX
json.dump(tex, open('/tmp/mathtex.json', 'w'), ensure_ascii=False)
js = r"""
const k=require('/tmp/kx/node_modules/katex');const t=require('/tmp/mathtex.json');
process.stdout.write(JSON.stringify(t.map(s=>k.renderToString(s,{displayMode:true,throwOnError:true,strict:'ignore',output:'html'}))));
"""
out = json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)

# 5) markdown → HTML
body = markdown.markdown(md, extensions=['tables', 'sane_lists'])
body = re.sub(r'<p>MATHBLOCK(\d+)X</p>', lambda m: f'<div class="eq">{out[int(m.group(1))]}</div>', body)
def figh(m):
    k = figs[int(m.group(1))]
    assert os.path.exists(f'/tmp/mathimg/fig_{k}.webp'), k
    cap = html.escape(capmap[k])
    from PIL import Image
    w, h = Image.open(f'/tmp/mathimg/fig_{k}.webp').size
    return (f'<figure><img loading="lazy" decoding="async" src="math/fig_{k}.webp" width="{w}" height="{h}" alt="圖 {k}　{cap}">'
            f'<figcaption>圖 {k}　{cap}</figcaption></figure>')
body = re.sub(r'<p>FIGBLOCK(\d+)X</p>', figh, body)
assert 'MATHBLOCK' not in body and 'FIGBLOCK' not in body

# 6) 每篇包成 section，h2 加 id；「進階」小節加 class；目錄
parts = re.split(r'(?=<h2>)', body)
intro, arts = parts[0], parts[1:]
toc, secs = [], []
for i, a in enumerate(arts, 1):
    t = re.match(r'<h2>(.*?)</h2>', a).group(1)
    num, _, name = t.partition('　')
    toc.append((i, num, name))
    a = a.replace('<h2>', f'<h2 id="m{i}"><small>{num}</small>', 1).replace(t + '</h2>', name + '</h2>', 1) if name else a
    a = re.sub(r'<h3>(進階[^<]*)</h3>', r'<h3 class="adv">\1</h3>', a)
    a = re.sub(r'<h3>(課堂筆記補充[^<]*)</h3>', r'<h3 class="note">\1</h3>', a)
    secs.append(f'<section class="art">{a}</section>')
nav = ''.join(f'<li><button data-m="{i}"><span>{n}</span>{html.escape(name)}</button></li>' for i, n, name in toc)
full = (f'<div class="mintro">{intro}<ol class="mtoc">{nav}</ol></div>' + ''.join(secs) +
        '<p class="mend">— 全文完 —</p>')
open('/tmp/work/math_body.html', 'w', encoding='utf-8').write(full)
open('/tmp/work/math_toc.json', 'w', encoding='utf-8').write(json.dumps([[i, n, name] for i, n, name in toc], ensure_ascii=False))

# 7) KaTeX CSS，只內嵌 woff2 字型
D = '/tmp/kx/node_modules/katex/dist/'
css = open(D + 'katex.min.css').read()
def font(m):
    f = m.group(1)
    return 'url(data:font/woff2;base64,' + base64.b64encode(open(D + 'fonts/' + f, 'rb').read()).decode() + ') format("woff2")'
css = re.sub(r'url\(fonts/([^)]+\.woff2)\) format\("woff2"\)', font, css)
css = re.sub(r',\s*url\(fonts/[^)]+\.(woff|ttf)\) format\("(woff|truetype)"\)', '', css)
assert 'fonts/' not in css, 'font refs left'
open('/tmp/work/katex_inline.css', 'w').write(css)
print('tex', len(tex), 'figs', len(figs), 'arts', len(arts), 'body', len(full), 'css', len(css))
