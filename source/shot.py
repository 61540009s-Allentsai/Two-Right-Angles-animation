import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width':1280,'height':720})
        errs=[]
        pg.on('pageerror', lambda e: errs.append('PAGEERR '+str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        names=[]
        for spec in sys.argv[1:]:
            bt, at = spec.split('@'); lq = '&lang=zh' if bt.endswith('z') else ''; bt = bt.rstrip('z')
            await pg.goto(f'file:///tmp/out/story.html?at={at}&r={bt}{lq}#{bt}')
            await pg.wait_for_timeout(7000)
            n=f'/tmp/v/s_{bt}_{at}.png'; await pg.screenshot(path=n); names.append(n)
        print('\n'.join(errs))
        await b.close()
    from PIL import Image
    ims=[Image.open(n).resize((640,360)) for n in names]
    rows=(len(ims)+1)//2; c=Image.new('RGB',(1280,360*rows))
    for j,im in enumerate(ims): c.paste(im,((j%2)*640,(j//2)*360))
    c.save('/tmp/v/grid.jpg')
asyncio.run(main())
