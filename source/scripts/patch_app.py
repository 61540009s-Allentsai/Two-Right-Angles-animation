import re
P='/tmp/b3/app.js'; s=open(P).read()
L=s.split('\n')
def find(prefix, start=0):
    for i in range(start,len(L)):
        if L[i].startswith(prefix): return i
    raise Exception('nf '+prefix)
# ---- A: candle holder + desk props + title figs
a=find('{ const b = MODELS.brass(); const holder'); b=a+2
assert L[b].startswith('  const handle')
L[a:b+1]=['let CB = .05; // 燭台插座頂端的高度（蠟燭從這裡開始）']
i=find('function setCandle(h, time) {')
L[i+1]='  wax.scale.y = h; wax.position.set(0, CB + h / 2, 0);'
L[i+3]='  flame.position.set(Math.sin(time * 3) * .004, CB + h + .05, 0); flame.scale.set(.045 * f, .1 * f, 1);'
L[i+5]='  const fy = CB + h + .07; spot.position.set(CX, fy, CZ); near.position.copy(spot.position);'
a=find('const inkwell = shadowy('); b=find('for (const s of [-1, 1]) { const leg', a)
L[a:b+1]=['let quill, letter;']
a=find('const tg = MODELS.figure('); b=find('const tw = MODELS.figure(', a)
L[a:b+1]=['''// 桌上的瓷偶道具與片頭人物（等瓷偶資料載入後建立）
function buildDesk() {
  const cs = RELIEF.make('chamberstick', { w: .36 }); const sock = cs.userData.at(.47, .935); cs.position.set(-sock.x, 0, -sock.z * .2); candle.add(cs); CB = sock.y - .004; candle.rotation.y = .35;
  const put = (o, x, z, ry) => { o.position.set(x, 0, z); o.rotation.y = ry; props.add(o); return o; };
  put(RELIEF.make('inkwell', { h: .17 }), 1.42, -.58, -.35);
  put(RELIEF.make('quill', { w: .44 }), 1.9, -.62, -.55);
  put(RELIEF.make('sealed_letter', { w: .36 }), -1.05, -.72, .35);
  put(RELIEF.make('dividers', { h: .34 }), -1.08, .92, .45);
  const tg = RELIEF.make('gauss_1821', { h: .42 }); tg.position.set(1.12, 0, .48); titleFigs.add(tg);
  const tw = RELIEF.make('winkel_1821', { h: .42 }); tw.position.set(1.55, 0, .38); titleFigs.add(tw);
}''']
s='\n'.join(L)
# ---- title figs rotation
s=s.replace("f.rotation.y = (i ? -.75 : .75) + Math.sin(time * .5 + i) * .05;","f.rotation.y = (i ? -.22 : .32) + Math.sin(time * .5 + i) * .04;")
# ---- B: diorama helpers + switch
L=s.split('\n')
a=find('  const fig = (kind, pose, x, z, ry, d = .25)')
L[a]='''  const faceCam = (x, z) => Math.atan2(.15 - (.5 + x), 2.0 - z);
  const fig = (name, x, z, turn = 0, d = .25, h = .44) => add(RELIEF.make(name, { h }), 'rise', d, x, 0, z, faceCam(x, z) + turn, 1);
  const rel = (name, o, x, z, turn = 0, d = .35, y = 0) => add(RELIEF.make(name, o), 'rise', d, x, y, z, faceCam(x, z) + turn, 1);
  // 放在另一件瓷偶的檯面上（u 由左、v 由下）
  const top = (base, u, v, dz = .015) => base.userData.at(u, v, dz).applyAxisAngle(V(0, 1, 0), base.rotation.y).add(base.position);
  const relOn = (name, o, base, u, v, d = .5, turn = 0) => { const p = top(base, u, v); return add(RELIEF.make(name, o), 'rise', d, p.x, p.y, p.z, base.rotation.y + turn, 1); };
  const cardOn = (text, base, u, v, w = .17, d = .55, big = 64) => { const p = top(base, u, v, .03); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * .7), std({ map: textSheet(text, 512, 360, big), roughness: .9 }));
    const o = new THREE.Group(); m.rotation.x = -1.2; m.position.y = .006; o.add(m); return add(o, 'rise', d, p.x, p.y, p.z, base.rotation.y, 1); };
  const desk = (x = .12, z = -.18) => rel('writing_desk', { w: .42 }, x, z, -.12, .3);
  const table = (x = .02, z = -.06) => rel('table', { w: .36 }, x, z, -.1, .3);
  const lamp = (base, u) => { const l = relOn('oil_lamp', { h: .19 }, base, u, .91, .5); const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .55, color: 0xffc070 }));
    gl.position.copy(l.userData.at(.47, .6, .005)); gl.scale.setScalar(.09); l.add(gl); return l; };'''
a=find('  switch (id) {'); b=find('  g.position.set(.5, H0 + .002, 0); g.userData.items', a)
L[a:b]=['''  switch (id) {
    case 'prologue': { room({ window: 'night' }); const d = desk(); relOn('book_closed', { w: .13 }, d, .3, .91, .45); lamp(d, .74); fig('winkel_1860', -.25, .13, .28); break; }
    case 'ch1': room({ window: 'day', instrument: true, shelves: false, windowX: 380 }); fig('gauss_1821', -.2, .06, .3); fig('winkel_1821', .2, .12, -.3, .4); rel('heliotrope_case', { w: .2 }, -.01, .27, 0, .55); break;
    case 'ch2': {
      cardAt(MODELS.backdropTex('sky', { star: [700, 150], top: '#b9c6d2' }), -.48, .52, 0);
      cardAt(MODELS.backdropTex('ridge', { base: 330, seed: 1, color: '#9fb0bf', peak: 70, px: 700 }), -.38, .5, .08, true);
      cardAt(MODELS.backdropTex('ridge', { base: 400, seed: 2.2, color: '#7f957f' }), -.28, .5, .16, true);
      cardAt(MODELS.backdropTex('ridge', { base: 470, seed: 3.4, color: '#5d7458', gap: 7 }), -.18, .5, .24, true);
      rel('summit_rock', { w: .34 }, .22, -.12, -.15, .3);
      const h = rel('heliotrope', { w: .25 }, .08, .07, .1, .35);
      fig('winkel_1821', -.24, .15, .35, .45);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(.003, .009, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false }));
      const a = top(h, .86, .85, .005), b = V((700 / 1024 - .5) * .9, (1 - 150 / 600) * .52, -.48); beam.position.copy(a).add(b).multiplyScalar(.5); beam.scale.y = a.distanceTo(b); beam.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
      g.add(beam); items.push({ o: beam, kind: 'beam', delay: .8 }); break; }
    case 'ch3': { room({ window: 'autumn', instrument: true, shelves: false, windowX: 360 }); const t = table(); relOn('globe', { h: .17, tex: globeRelTex() }, t, .5, .9, .5); fig('gauss_1821', -.28, .15, .3); fig('winkel_1821', .29, .15, -.3, .4); break; }
    case 'i1': { room({ window: 'night' }); const d = desk(); relOn('book_open', { w: .17, tex: bookTex('näherungsweise', 44) }, d, .38, .91, .45); lamp(d, .8); fig('winkel_1860', -.25, .13, .28); break; }
    case 'ch4': {
      cardAt(MODELS.backdropTex('sky', { top: '#c9c4bd', bottom: '#e8dcc0' }), -.48, .5, 0);
      cardAt(MODELS.backdropTex('ridge', { base: 470, seed: 5, color: '#8a7a6a', gap: 9 }), -.36, .5, .1, true);
      rel('church_tower', { h: .42 }, .27, -.27, -.2, .3); rel('theodolite', { h: .34 }, -.01, -.03, -.1, .4);
      fig('gauss_1821', -.28, .13, .3, .45); fig('winkel_1821', .18, .2, -.25, .5);
      const mist = new THREE.Mesh(new THREE.PlaneGeometry(.95, .5), new THREE.MeshBasicMaterial({ map: glowTex, color: 0xffffff, transparent: true, opacity: .4, depthWrite: false }));
      mist.rotation.x = -Math.PI / 2; mist.position.set(.1, .05, -.2); g.add(mist); items.push({ o: mist, kind: 'mist', delay: 1 }); break; }
    case 'ch5': { room({ window: 'night', fire: true, shelves: false, windowX: 640 }); const t = table(0); [.27, .5, .73].forEach((u, i) => relOn('tankard', { h: .1 }, t, u, .9, .45 + i * .05, (i - 1) * .2));
      fig('gauss_1821', -.3, .15, .3); fig('winkel_1821', .3, .15, -.3, .4); break; }
    case 'ch6': room({ window: 'snow', shelves: false, windowX: 620 }); rel('cupboard', { h: .42 }, -.22, -.2, .1, .3);
      [[-.05, .12, .3], [.02, .2, -.4], [-.12, .25, .9]].forEach(([x, z, r], i) => { const p = MODELS.paperSheet(i === 0 ? textSheet('r / k', 360, 480, 80) : null, .1, .13); p.rotation.z = r; prop(p, x, z, 0, 1, .5 + i * .05, .005); });
      fig('winkel_1821', .21, .08, -.25, .4); break;
    case 'i2': cardAt(MODELS.backdropTex('library'), -.46, .5, 0); rel('lectern', { h: .36, tex: lecternTex() }, .1, -.08, -.15, .3); fig('winkel_1821', -.2, .15, .3, .45); break;
    case 'ch7': { room({ window: 'autumn', shelves: true }); const t = table(.03); cardOn('14.85348″', t, .5, .9); fig('winkel_1821', -.28, .15, .3); fig('gauss_1821', .3, .11, -.3, .4); break; }
    case 'ch8': { room({ window: 'day', instrument: true, shelves: false, windowX: 380 }); const t = table(); cardOn('180° 0′ 14.211″', t, .5, .9, .2, .55, 56); fig('gauss_1821', -.28, .13, .3); fig('winkel_1821', .29, .15, -.3, .4); break; }
    case 'ch9': { room({ window: 'night', shelves: true, windowX: 640 }); const st = rel('tile_stove', { h: .46 }, -.3, -.2, .15, .3);
      const fire = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: 0xff8a30 })); fire.position.copy(st.userData.at(.48, .3, .01)); fire.scale.setScalar(.12); st.add(fire); g.userData.fire = fire;
      rel('wine_glass', { h: .11 }, .03, .13, 0, .5); fig('gauss_1821', -.12, .08, .25); fig('winkel_1821', .28, .15, -.3, .4); break; }
    case 'ch10': { room({ window: 'night', shelves: false, windowX: 620 }); const t = table(.02);
      relOn('book_open', { w: .15, tex: bookTex('I. 32', 70) }, t, .36, .9, .45);
      const cs = relOn('candlestick_small', { h: .12 }, t, .74, .9, .5); const p = cs.userData.at(.5, .955).applyAxisAngle(V(0, 1, 0), cs.rotation.y).add(cs.position); p.z -= cs.userData.at(.5, .955).z;
      const c = new THREE.Group(); const w = new THREE.Mesh(new THREE.CylinderGeometry(.011, .012, 1, 12), new THREE.MeshPhysicalMaterial({ color: 0xf2e8cc, roughness: .5, emissive: 0x6a3a10, emissiveIntensity: .25 })); const f = new THREE.Sprite(flameMat); c.add(w, f);
      c.userData.set = (h, time) => { w.scale.y = h; w.position.y = h / 2; const q = 1 + Math.sin(time * 11) * .08; f.position.y = h + .022; f.scale.set(.02 * q, .045 * q, 1); }; c.userData.set(.12, 0);
      add(c, 'rise', .55, p.x, p.y, p.z, 0, 1); g.userData.candle = c;
      fig('winkel_1821', -.29, .15, .3, .4); break; }
    case 'epilogue': { room({ window: 'night' }); const d = desk(); lamp(d, .8); relOn('book_closed', { w: .13 }, d, .3, .91, .5, .1);
      // 抽屜：照片上的抽屜面板做成一個可以拉出的盒子
      const S = d.userData.size, dw = .62 * S.w, dh = .075 * S.h, dd = .045; const c0 = d.userData.at(.5, .815);
      const ft = new THREE.Texture(d.children[0].material.map.image); ft.colorSpace = THREE.SRGBColorSpace; ft.repeat.set(.62, .075); ft.offset.set(.19, .7775); ft.needsUpdate = true;
      const wood = std({ color: 0x8a4a22, roughness: .6 }), paper = std({ map: textSheet(null, 256, 128), roughness: .9 });
      const box = new THREE.Mesh(new THREE.BoxGeometry(dw, dh, dd), [wood, wood, paper, wood, std({ map: ft, roughness: .45 }), wood]); box.castShadow = true;
      const dr = new THREE.Group(); box.position.set(c0.x, c0.y, c0.z - dd / 2 + .003 - .02); dr.add(box); dr.position.z = .02; d.add(dr); g.userData.drawer = dr;
      fig('winkel_1860', -.25, .15, .28); break; }
''']
s='\n'.join(L)
# drawer slide distance
s=s.replace("ep.userData.drawer.position.z = B.kind === 'chapter' && CH[B.ch].id === 'epilogue' ? lerp(.14, .02, k(t, B.dur - 5, B.dur - 1)) : .02;","ep.userData.drawer.position.z = B.kind === 'chapter' && CH[B.ch].id === 'epilogue' ? lerp(.062, .02, k(t, B.dur - 5, B.dur - 1)) : .02;")
# ---- C: map markers
s=s.replace("markerOrder.forEach(n => { const h = MODELS.heliotrope(); h.scale.setScalar(.16); h.position.copy(mapWorld(mp(n))); h.rotation.y = Math.random() * 6; h.traverse(m => { if (m.isMesh) m.castShadow = true; }); h.userData.n = n; mapMarkers.add(h); });",
 "function buildMarkers() { markerOrder.forEach(n => { const h = RELIEF.make('heliotrope', { h: .1 }); h.position.copy(mapWorld(mp(n))); h.rotation.set(-.5, n === 'B' ? .2 : -.15, 0); h.userData.n = n; mapMarkers.add(h); }); }")
s=s.replace("const A = mapWorld(mp(a), .11), Bp = mapWorld(mp(b), .11);","const A = mapWorld(mp(a), .07), Bp = mapWorld(mp(b), .07);")
s=s.replace("h.scale.setScalar(.16 * E.outBack(q) + .0001);","h.scale.setScalar(E.outBack(q) + .0001);")
# ---- D: boot: remove seal + quill, add RELIEF init and builders
L=s.split('\n')
i=find('  const seal = shadowy(')
L[i]=''
a=find('  const quillTex = (() =>'); b=find('  quill = new THREE.Mesh(', a)
L[a:b+1]=['  await RELIEF.init(); buildDesk(); buildMarkers();']
s='\n'.join(L)
# ---- E: texture helpers for reliefs (book pages, lectern, globe)
helpers='''
// 在瓷偶照片上寫字：書頁、講台上的紙、地球儀上的三角形
function inkLines(g, x0, x1, y0, y1, step, wob = 1.5) { g.strokeStyle = 'rgba(70,45,25,.45)'; g.lineWidth = 2; for (let y = y0; y < y1; y += step) { g.beginPath(); g.moveTo(x0, y); for (let x = x0; x < x1; x += 8) g.lineTo(x, y + Math.sin(x * .3 + y) * wob); g.stroke(); } }
function bookTex(text, big = 60) { return RELIEF.paint('book_open', (g, w, h) => {
  inkLines(g, w * .12, w * .44, h * .16, h * .52, h * .03); inkLines(g, w * .56, w * .88, h * .16, h * .26, h * .03); inkLines(g, w * .56, w * .88, h * .44, h * .52, h * .03);
  g.fillStyle = 'rgba(45,25,12,.92)'; g.font = `italic 600 ${big * w / 640}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w * .72, h * .35, w * .34); }); }
function lecternTex() { return RELIEF.paint('lectern', (g, w, h) => {
  g.save(); g.translate(w * .45, h * .1); g.transform(1, 0, -.12, 1, 0, 0); g.fillStyle = '#eadfc4'; g.fillRect(-w * .26, -h * .06, w * .52, h * .1);
  inkLines(g, -w * .22, w * .22, -h * .045, h * .035, h * .014, .8); g.fillStyle = '#efe5cc'; g.fillRect(-w * .16, -h * .03, w * .32, h * .045);
  g.fillStyle = INK; g.font = `italic 600 ${w * .09}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Art. 28', 0, -h * .007); g.restore(); }); }
function globeRelTex() { return RELIEF.paint('globe', (g, w, h) => {
  const cx = w * .47, cy = h * .14, r = w * .045; g.fillStyle = 'rgba(150,35,20,.3)'; g.strokeStyle = 'rgba(150,35,20,.95)'; g.lineWidth = w * .007;
  g.beginPath(); g.moveTo(cx - r, cy - r * .5); g.lineTo(cx + r * .9, cy - r * .2); g.lineTo(cx - r * .1, cy + r); g.closePath(); g.fill(); g.stroke(); }); }
'''
s=s.replace("function buildDiorama(id) {", helpers+"function buildDiorama(id) {",1)
open(P,'w').write(s); print('ok')
