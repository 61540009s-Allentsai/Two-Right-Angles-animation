// ===== 3D 模型：瓷偶人物、日光鏡、道具、立體書的紙景 =====
// 全部用 three.js 的基本幾何體組成，有真正的光影，可以轉動。
const MODELS = (() => {
  const matCache = {};
  const porcelain = (color, rough = .42) => matCache['p' + color + rough] || (matCache['p' + color + rough] = new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: .6, clearcoatRoughness: .3 }));
  const matte = (color, rough = .85) => matCache['m' + color + rough] || (matCache['m' + color + rough] = new THREE.MeshStandardMaterial({ color, roughness: rough }));
  const brass = () => matCache.brass || (matCache.brass = new THREE.MeshStandardMaterial({ color: 0xc19a4b, metalness: .85, roughness: .32 }));
  const iron = () => matCache.iron || (matCache.iron = new THREE.MeshStandardMaterial({ color: 0x2a2a2c, metalness: .6, roughness: .5 }));
  const mirrorM = () => matCache.mirror || (matCache.mirror = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: .04 }));
  const glow = c => new THREE.MeshBasicMaterial({ color: c });
  const mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
  const lathe = (pts, m, seg = 28) => mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), m);
  const cyl = (rt, rb, h, m, seg = 20) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  const box = (w, h, d, m) => mesh(new THREE.BoxGeometry(w, h, d), m);
  const sph = (r, m, ws = 20, hs = 14) => mesh(new THREE.SphereGeometry(r, ws, hs), m);
  const put = (parent, child, x = 0, y = 0, z = 0) => { child.position.set(x, y, z); parent.add(child); return child; };

  // ---------- 人物（高度約 1，之後再縮放） ----------
  const SPEC = {
    winkel21: { coat: 0x1d2742, collar: 0xa3221a, cuff: 0xa3221a, trousers: 0x666a70, boots: 0x111111, hands: 0xf2efe6, hair: 0x5a3b22, shako: true, belts: true, sash: true, tails: true },
    winkel60: { coat: 0x2a2826, shirt: 0xd9cfb8, collar: 0xe8e2d4, cuff: 0xd9cfb8, trousers: 0x4a453e, boots: 0x1a1612, hands: 0xeccab0, hair: 0xdcd8cf, spectacles: true, vestOnly: true, old: true },
    gauss: { coat: 0x26281f, collar: 0xf2efe8, cuff: 0x26281f, trousers: 0x857c6c, boots: 0x161412, hands: 0xeccab0, hair: 0x9c8b76, skirt: true, vest: 0x6a5134, cravat: true },
  };
  function figure(kind, pose = {}) {
    const s = SPEC[kind]; const g = new THREE.Group(); const skin = porcelain(0xefcfb4, .5);
    // 腿與靴
    for (const side of [-1, 1]) {
      put(g, cyl(.062, .05, .46, porcelain(s.trousers, .6), 16), side * .062, .27, 0);
      put(g, cyl(.064, .058, s.skirt ? .12 : .22, porcelain(s.boots, .35), 16), side * .062, s.skirt ? .07 : .12, 0);
      const shoe = sph(.05, porcelain(s.boots, .3), 16, 10); shoe.scale.set(1, .5, 1.75); shoe.position.set(side * .062, .022, .035); g.add(shoe);
    }
    // 身體
    const bodyColor = s.vestOnly ? s.shirt : s.coat;
    const torso = lathe([[0, .4], [.118, .4], [.123, .5], [.132, .62], [.152, .72], [.15, .77], [.11, .81], [.05, .83], [0, .83]], porcelain(bodyColor, .5)); torso.scale.z = .74; g.add(torso);
    if (s.vestOnly) { const vest = lathe([[0, .42], [.124, .42], [.128, .5], [.136, .62], [.148, .7], [.0, .71]], porcelain(s.coat, .55)); vest.scale.set(1.04, 1, .78); g.add(vest);
      for (let i = 0; i < 4; i++) put(g, sph(.008, brass(), 8, 6), 0, .47 + i * .055, .1); }
    if (s.skirt) { const sk = mesh(new THREE.LatheGeometry([[.19, .17], [.165, .28], [.13, .42]].map(([r, y]) => new THREE.Vector2(r, y)), 28, Math.PI * .62, Math.PI * 1.76), porcelain(s.coat, .5)); sk.material.side = THREE.DoubleSide; sk.scale.z = .8; g.add(sk); }
    if (s.tails) { const tl = box(.17, .22, .02, porcelain(s.coat, .5)); tl.position.set(0, .32, -.075); tl.rotation.x = .1; g.add(tl);
      for (const side of [-1, 1]) put(g, box(.05, .2, .022, porcelain(s.collar, .5)), side * .05, .32, -.078); }
    if (s.vest) { const v = box(.1, .2, .02, porcelain(s.vest, .5)); v.position.set(0, .62, .09); g.add(v);
      for (const side of [-1, 1]) { const lap = box(.05, .26, .02, porcelain(s.coat, .45)); lap.position.set(side * .062, .63, .092); lap.rotation.z = side * .22; g.add(lap); } }
    if (s.cravat) { const c = sph(.045, porcelain(0xf6f3ec, .4), 14, 10); c.scale.set(1.1, .8, .8); c.position.set(0, .785, .06); g.add(c); }
    if (s.belts) for (const side of [-1, 1]) { const b = box(.026, .4, .012, porcelain(0xe9e3d3, .5)); b.position.set(0, .61, .095); b.rotation.z = side * .62; g.add(b); }
    if (s.sash) { const sa = mesh(new THREE.TorusGeometry(.12, .022, 8, 28), porcelain(0xa3221a, .5)); sa.rotation.x = Math.PI / 2; sa.scale.y = .76; sa.position.y = .45; g.add(sa); }
    if (s.shako || s.belts) for (const row of [-1, 1]) for (let i = 0; i < 4; i++) put(g, sph(.009, brass(), 8, 6), row * .045, .5 + i * .07, .1 - Math.abs(i - 1.5) * .004);
    // 領子
    put(g, cyl(.056, .062, .05, porcelain(s.collar, .45), 18), 0, .83, 0);
    // 手臂
    const arms = [];
    for (const side of [-1, 1]) {
      const a = new THREE.Group(); a.position.set(side * .158, .755, 0);
      const up = mesh(new THREE.CapsuleGeometry(.039, .27, 6, 12), porcelain(s.vestOnly ? s.shirt : s.coat, .5)); up.position.y = -.17; a.add(up);
      put(a, cyl(.044, .044, .05, porcelain(s.cuff, .5), 14), 0, -.31, 0);
      put(a, sph(.034, porcelain(s.hands, .45), 12, 10), 0, -.355, 0);
      const p = side < 0 ? (pose.l || [.12, .05]) : (pose.r || [.12, .05]);
      a.rotation.z = side * p[0]; a.rotation.x = -p[1]; g.add(a); arms.push(a);
    }
    if (pose.paper) { const pp = box(.13, .17, .004, porcelain(0xf3eedf, .7)); pp.position.set(0, .56, .2); pp.rotation.x = -.6; g.add(pp); }
    // 頭
    put(g, cyl(.036, .04, .05, skin, 12), 0, .855, 0);
    const head = sph(.086, skin, 24, 18); head.scale.set(1, 1.13, 1.02); head.position.y = .94; g.add(head);
    const nose = mesh(new THREE.ConeGeometry(.014, .036, 8), skin); nose.rotation.x = Math.PI / 2; nose.position.set(0, .935, .093); g.add(nose);
    for (const side of [-1, 1]) {
      put(g, sph(.0085, porcelain(0x1c140e, .3), 8, 6), side * .03, .955, .079);
      const br = box(.032, .006, .008, porcelain(s.hair, .6)); br.position.set(side * .031, .975, .08); br.rotation.z = -side * .12; g.add(br);
      const ear = sph(.018, skin, 8, 6); ear.scale.set(.5, 1, .8); ear.position.set(side * .086, .94, 0); g.add(ear);
      if (!s.old) { const sb = box(.016, .06, .03, porcelain(s.hair, .6)); sb.position.set(side * .083, .915, .025); g.add(sb); }
    }
    const mouth = box(.03, .005, .005, porcelain(0x8a4a3a, .5)); mouth.position.set(0, .9, .085); g.add(mouth);
    const hair = mesh(new THREE.SphereGeometry(.091, 22, 14, 0, Math.PI * 2, 0, Math.PI * (s.old ? .42 : .5)), porcelain(s.hair, .7)); hair.scale.set(1.02, 1.1, 1.05); hair.position.set(0, .95, -.006); hair.rotation.x = -.25; g.add(hair);
    if (!s.shako) { const back = sph(.085, porcelain(s.hair, .7), 16, 10); back.scale.set(1.02, .9, .8); back.position.set(0, .93, -.03); g.add(back); }
    if (s.spectacles) { for (const side of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(.021, .0035, 6, 18), brass()); r.position.set(side * .031, .952, .088); g.add(r); }
      put(g, box(.02, .003, .003, brass()), 0, .955, .09); }
    if (s.shako) {
      put(g, cyl(.088, .078, .14, porcelain(0x121212, .3), 22), 0, 1.07, -.005);
      const peak = mesh(new THREE.CylinderGeometry(.082, .082, .008, 20, 1, false, -Math.PI / 2, Math.PI), porcelain(0x0d0d0d, .25)); peak.position.set(0, 1.005, .012); peak.rotation.x = .28; g.add(peak);
      const ck = cyl(.024, .024, .008, brass(), 16); ck.rotation.x = Math.PI / 2; ck.position.set(0, 1.07, .085); g.add(ck);
      put(g, sph(.026, porcelain(0xb8261c, .5), 12, 10), 0, 1.16, .05);
      put(g, cyl(.09, .09, .012, brass(), 22), 0, 1.14, -.005);
    }
    // 底座（瓷偶的小圓台）
    const base = cyl(.2, .21, .03, porcelain(0xf1ece0, .35), 32); base.position.y = -.015; g.add(base);
    const rim = mesh(new THREE.TorusGeometry(.205, .006, 6, 40), brass()); rim.rotation.x = Math.PI / 2; rim.position.y = 0; g.add(rim);
    g.userData.arms = arms;
    return g;
  }

  // ---------- 日光鏡 ----------
  function heliotrope() {
    const g = new THREE.Group();
    // 岩石
    const rg = new THREE.IcosahedronGeometry(.32, 2); const p = rg.attributes.position;
    for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); const n = 1 + .18 * Math.sin(v.x * 11) * Math.cos(v.z * 9) + .1 * Math.sin(v.y * 17 + v.x * 5); v.multiplyScalar(n); v.y *= .55; p.setXYZ(i, v.x, v.y, v.z); }
    rg.computeVertexNormals(); const rock = mesh(rg, matte(0x8f877a, .95)); rock.position.y = .07; rock.scale.set(.75, .75, .7); g.add(rock);
    const top = .2;
    // 三腳架
    for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; const leg = cyl(.012, .016, .26, iron(), 8); leg.position.set(Math.cos(a) * .07, top + .1, Math.sin(a) * .07); leg.rotation.set(Math.sin(a) * .35, 0, -Math.cos(a) * .35); g.add(leg); }
    put(g, cyl(.05, .06, .03, brass(), 20), 0, top + .23, 0);
    put(g, cyl(.018, .022, .12, brass(), 12), 0, top + .3, 0);
    const yoke = box(.1, .02, .04, brass()); yoke.position.set(0, top + .36, 0); g.add(yoke);
    // 望遠鏡
    const tele = new THREE.Group(); tele.position.set(0, top + .4, 0); tele.rotation.y = -.25; g.add(tele);
    const tube = cyl(.035, .03, .62, brass(), 24); tube.rotation.z = Math.PI / 2; tele.add(tube);
    [-.3, -.12, .1, .29].forEach((x, i) => { const r = cyl(i === 3 ? .046 : .039, i === 3 ? .046 : .039, .03, brass(), 24); r.rotation.z = Math.PI / 2; r.position.x = x; tele.add(r); });
    const lens = cyl(.04, .04, .005, new THREE.MeshStandardMaterial({ color: 0x223040, metalness: .9, roughness: .05 }), 24); lens.rotation.z = Math.PI / 2; lens.position.x = .305; tele.add(lens);
    const eye = cyl(.02, .02, .06, brass(), 14); eye.rotation.z = Math.PI / 2; eye.position.x = -.34; tele.add(eye);
    // 名片大小的鏡子（裝在望遠鏡前端）
    const arm = box(.1, .012, .012, brass()); arm.position.set(.36, -.05, 0); tele.add(arm);
    const mf = new THREE.Group(); mf.position.set(.42, .03, 0); mf.rotation.y = .55; tele.add(mf);
    mf.add(box(.012, .16, .12, brass()));
    const mir = mesh(new THREE.PlaneGeometry(.1, .14), mirrorM()); mir.position.x = .007; mir.rotation.y = Math.PI / 2; mf.add(mir);
    for (const side of [-1, 1]) put(mf, box(.01, .2, .01, brass()), 0, -.02, side * .068);
    g.userData.mirror = mf; g.userData.mirrorTip = new THREE.Vector3(.42, top + .43, 0);
    return g;
  }
  function theodolite() {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + .3; const leg = cyl(.01, .014, .62, matte(0x6b4a2a, .7), 8); leg.position.set(Math.cos(a) * .1, .3, Math.sin(a) * .1); leg.rotation.set(Math.sin(a) * .3, 0, -Math.cos(a) * .3); g.add(leg); }
    const circ = mesh(new THREE.TorusGeometry(.085, .012, 8, 40), brass()); circ.rotation.x = Math.PI / 2; circ.position.y = .62; g.add(circ);
    put(g, cyl(.08, .08, .01, brass(), 32), 0, .62, 0);
    put(g, cyl(.02, .02, .1, brass(), 12), 0, .68, 0);
    const t = cyl(.025, .02, .32, brass(), 18); t.rotation.z = Math.PI / 2; t.rotation.y = .4; t.position.y = .74; g.add(t);
    return g;
  }
  function globe(tex) {
    const g = new THREE.Group();
    const s = mesh(new THREE.SphereGeometry(.15, 48, 32), new THREE.MeshStandardMaterial({ map: tex, roughness: .55 })); s.position.y = .3; s.rotation.z = .41; g.add(s);
    put(g, cyl(.015, .07, .15, matte(0x6b4a2a, .6), 16), 0, .075, 0);
    const r = mesh(new THREE.TorusGeometry(.165, .006, 8, 64), brass()); r.position.y = .3; r.rotation.set(0, Math.PI / 2, .41); g.add(r);
    g.userData.sphere = s; return g;
  }
  function table(w = .5, d = .3, h = .2) {
    const g = new THREE.Group(); const wood = matte(0x5a3a22, .55);
    put(g, box(w, .02, d, wood), 0, h, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(g, box(.02, h, .02, wood), sx * (w / 2 - .03), h / 2, sz * (d / 2 - .03));
    g.userData.top = h + .01; return g;
  }
  function tankard() { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0x9a9690, metalness: .7, roughness: .4 });
    put(g, cyl(.028, .032, .07, m, 16), 0, .035, 0); const h = mesh(new THREE.TorusGeometry(.02, .005, 6, 12, Math.PI), m); h.position.set(.032, .035, 0); h.rotation.z = -Math.PI / 2; g.add(h); return g; }
  function paperSheet(tex, w = .14, d = .1) { const m = new THREE.MeshStandardMaterial({ map: tex || null, color: tex ? 0xffffff : 0xf0e8d4, roughness: .9 }); const o = mesh(new THREE.PlaneGeometry(w, d), m); o.rotation.x = -Math.PI / 2; return o; }
  function cupboard() { const g = new THREE.Group(); const wood = matte(0x4a3020, .6);
    put(g, box(.32, .46, .02, wood), 0, .23, -.1); for (const s of [-1, 1]) put(g, box(.02, .46, .2, wood), s * .15, .23, 0);
    put(g, box(.32, .02, .2, wood), 0, .46, 0); [0.02, .16, .31].forEach(y => put(g, box(.3, .015, .19, wood), 0, y, 0));
    for (let i = 0; i < 5; i++) put(g, box(.2, .02 + (i % 2) * .01, .14, matte(0xe8dfc8, .9)), 0, .04 + i * .022, 0);
    const door = new THREE.Group(); door.position.set(.16, 0, .1); door.rotation.y = -1.9; put(door, box(.3, .44, .015, wood), -.15, .23, 0); g.add(door); return g; }
  function stove() { const g = new THREE.Group(); put(g, cyl(.09, .1, .3, iron(), 24), 0, .15, 0);
    const fire = mesh(new THREE.CircleGeometry(.032, 20), glow(0xff8a2a)); fire.position.set(0, .1, .101); fire.castShadow = false; g.add(fire);
    const door = mesh(new THREE.TorusGeometry(.036, .006, 6, 24), brass()); door.position.set(0, .1, .102); g.add(door);
    put(g, cyl(.025, .025, .2, iron(), 12), 0, .4, 0); g.userData.fire = fire; return g; }
  function wineGlass() { const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .05, transmission: .9, transparent: true, opacity: .45 });
    const g = new THREE.Group(); g.add(lathe([[0, 0], [.025, 0], [.004, .01], [.004, .06], [.022, .075], [.026, .11], [.0, .11]], m, 20));
    const wine = lathe([[0, .068], [.02, .078], [.022, .095], [0, .095]], new THREE.MeshStandardMaterial({ color: 0x5a0a12, roughness: .2 }), 16); g.add(wine); return g; }
  function smallCandle(flameMat) { const g = new THREE.Group(); put(g, cyl(.045, .05, .012, brass(), 20), 0, .006, 0);
    const w = cyl(.014, .015, 1, porcelain(0xf0e6cc, .6), 12); g.add(w); const f = new THREE.Sprite(flameMat); g.add(f);
    g.userData.set = (h, time) => { w.scale.y = h; w.position.y = .012 + h / 2; const k = 1 + Math.sin(time * 11) * .08; f.position.y = .012 + h + .022; f.scale.set(.02 * k, .045 * k, 1); }; g.userData.set(.12, 0); return g; }
  function lectern(tex) { const g = new THREE.Group(); const wood = matte(0x4a3020, .6); put(g, cyl(.02, .05, .3, wood, 12), 0, .15, 0);
    const top = new THREE.Group(); top.position.y = .32; top.rotation.x = .55; g.add(top); top.add(box(.3, .015, .2, wood));
    const pages = mesh(new THREE.PlaneGeometry(.28, .18), new THREE.MeshStandardMaterial({ map: tex, roughness: .9 })); pages.rotation.x = -Math.PI / 2; pages.position.y = .01; top.add(pages); return g; }
  function deskWithDrawer() { const g = new THREE.Group(); const wood = matte(0x4e3220, .55);
    put(g, box(.5, .03, .28, wood), 0, .24, 0); put(g, box(.5, .08, .26, wood), 0, .19, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(g, box(.025, .16, .025, wood), sx * .22, .08, sz * .11);
    const dr = new THREE.Group(); dr.position.set(0, .19, .14); g.add(dr); put(dr, box(.3, .06, .2, matte(0x5c3b25, .55)), 0, 0, -.02);
    put(dr, sph(.012, brass(), 8, 6), 0, 0, .085); for (let i = 0; i < 3; i++) put(dr, box(.22, .006, .14, matte(0xe8dfc8, .9)), 0, .01 + i * .007, -.03);
    g.userData.drawer = dr; g.userData.top = .255; return g; }
  function oilLamp() { const g = new THREE.Group(); g.add(lathe([[0, 0], [.04, 0], [.035, .02], [.012, .05], [.03, .08], [.032, .1], [.012, .11], [0, .11]], brass(), 20));
    const ch = lathe([[.012, .11], [.022, .14], [.014, .2], [.016, .22]], new THREE.MeshPhysicalMaterial({ color: 0xfff4dc, roughness: .05, transmission: .8, transparent: true, opacity: .5 }), 16); g.add(ch);
    const fl = sph(.012, glow(0xffd27a), 8, 6); fl.scale.y = 1.8; fl.position.y = .135; g.add(fl); return g; }
  function bookClosed(c = 0x5a2216) { const g = new THREE.Group(); put(g, box(.16, .035, .22, matte(c, .6)), 0, .0175, 0); put(g, box(.15, .028, .21, matte(0xe8dcbc, .9)), .006, .0175, 0); return g; }
  function openBook(tex) { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ map: tex, roughness: .9 });
    for (const s of [-1, 1]) { const p = mesh(new THREE.PlaneGeometry(.13, .18), m); p.rotation.set(-Math.PI / 2, s * .12, 0); p.position.set(s * .066, .012, 0); g.add(p); }
    put(g, box(.28, .01, .2, matte(0x5a2216, .6)), 0, .004, 0); return g; }
  function steeple() { const g = new THREE.Group(); const stone = matte(0xb7ab96, .9), roof = matte(0x3a3f45, .7);
    put(g, box(.12, .42, .12, stone), 0, .21, 0); const sp = mesh(new THREE.ConeGeometry(.095, .32, 4), roof); sp.rotation.y = Math.PI / 4; sp.position.y = .58; g.add(sp);
    put(g, box(.03, .05, .005, glow(0x2a2018)), 0, .34, .062); put(g, box(.003, .08, .003, iron()), 0, .78, 0); put(g, box(.04, .003, .003, iron()), 0, .77, 0);
    const nave = box(.2, .16, .3, stone); nave.position.set(0, .08, -.2); g.add(nave); const r = mesh(new THREE.ConeGeometry(.17, .12, 4, 1), roof); r.rotation.y = Math.PI / 4; r.scale.z = 1.4; r.position.set(0, .22, -.2); g.add(r);
    return g; }

  // ---------- 立體書的紙景（背景卡片，用版畫線條畫） ----------
  function hatchRect(g, x, y, w, h, ang, gap, col, lw = 1.2) {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = col; g.lineWidth = lw;
    const L = w + h; const c = Math.cos(ang), s = Math.sin(ang);
    for (let d = -L; d < L; d += gap) { g.beginPath(); g.moveTo(x + w / 2 + c * -L - s * d, y + h / 2 + s * -L + c * d); g.lineTo(x + w / 2 + c * L - s * d, y + h / 2 + s * L + c * d); g.stroke(); }
    g.restore();
  }
  const INKc = 'rgba(52,31,15,.85)', INKl = 'rgba(52,31,15,.35)';
  function backdropTex(kind, opt = {}) {
    const [c, g] = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 600; return [c, c.getContext('2d')]; })();
    const W = 1024, H = 600;
    g.fillStyle = '#e9dcbc'; g.fillRect(0, 0, W, H);
    if (kind === 'room') {
      // 牆板＋窗＋書架
      hatchRect(g, 0, 0, W, H, 1.57, 9, INKl, 1);
      g.strokeStyle = INKc; g.lineWidth = 3; g.strokeRect(10, 10, W - 20, H - 20);
      g.fillStyle = 'rgba(52,31,15,.12)'; g.fillRect(0, H * .68, W, H * .32); for (let x = 40; x < W; x += 160) { g.strokeStyle = INKc; g.lineWidth = 2; g.strokeRect(x, H * .72, 130, H * .22); }
      const wx = opt.windowX ?? 600, ww = 230, wy = 70, wh = 300;
      const sky = opt.window === 'night' ? '#4a5266' : opt.window === 'snow' ? '#dfe3e6' : opt.window === 'autumn' ? '#e8c890' : '#f4ecd2';
      g.fillStyle = sky; g.fillRect(wx, wy, ww, wh);
      if (opt.window === 'night') { g.fillStyle = '#f0e6c0'; g.beginPath(); g.arc(wx + 160, wy + 70, 22, 0, 7); g.fill(); }
      if (opt.window === 'snow') { g.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(wx + Math.random() * ww, wy + Math.random() * wh, 2.5, 0, 7); g.fill(); } }
      g.strokeStyle = INKc; g.lineWidth = 8; g.strokeRect(wx, wy, ww, wh); g.lineWidth = 4; g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.moveTo(wx, wy + wh / 2); g.lineTo(wx + ww, wy + wh / 2); g.stroke();
      if (opt.shelves !== false) { const sx = opt.shelfX ?? 80; for (let r = 0; r < 4; r++) { const y = 80 + r * 85; g.fillStyle = 'rgba(52,31,15,.75)'; g.fillRect(sx, y + 70, 300, 8);
        for (let b = 0; b < 16; b++) { const bw = 12 + (b * 7 % 9), bh = 50 + (b * 13 % 20); g.fillStyle = ['#6b3a22', '#3e4a32', '#5a2a1a', '#7a5a32', '#2e2a3a'][b % 5]; g.fillRect(sx + 6 + b * 18, y + 70 - bh, bw, bh); } } }
      if (opt.fire) { g.fillStyle = 'rgba(52,31,15,.8)'; g.fillRect(80, 240, 280, 220); g.fillStyle = '#2a1608'; g.fillRect(110, 300, 220, 160); const gr = g.createRadialGradient(220, 430, 10, 220, 430, 120); gr.addColorStop(0, '#ffd27a'); gr.addColorStop(.4, '#e0742a'); gr.addColorStop(1, 'rgba(120,40,10,0)'); g.fillStyle = gr; g.fillRect(110, 300, 220, 160); }
      if (opt.instrument) { g.strokeStyle = INKc; g.lineWidth = 5; g.beginPath(); g.arc(870, 230, 110, 0, 7); g.stroke(); g.lineWidth = 2; for (let a = 0; a < 6.28; a += .26) { g.beginPath(); g.moveTo(870 + Math.cos(a) * 95, 230 + Math.sin(a) * 95); g.lineTo(870 + Math.cos(a) * 110, 230 + Math.sin(a) * 110); g.stroke(); } }
    } else if (kind === 'sky') {
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, opt.top || '#c8d2d8'); gr.addColorStop(1, opt.bottom || '#efe6cc'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      hatchRect(g, 0, 0, W, H * .6, 0, 11, 'rgba(52,31,15,.18)', 1);
      if (opt.star) { const gr2 = g.createRadialGradient(opt.star[0], opt.star[1], 0, opt.star[0], opt.star[1], 50); gr2.addColorStop(0, 'rgba(255,255,240,1)'); gr2.addColorStop(.2, 'rgba(255,230,160,.8)'); gr2.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = gr2; g.fillRect(0, 0, W, H); }
      g.strokeStyle = INKc; g.lineWidth = 3; g.strokeRect(10, 10, W - 20, H - 20);
    } else if (kind === 'ridge') {
      g.clearRect(0, 0, W, H); g.save(); g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= W; x += 8) g.lineTo(x, opt.base + Math.sin(x * .011 + opt.seed) * 40 + Math.sin(x * .027 + opt.seed * 2) * 22 + (opt.peak ? -opt.peak * Math.exp(-((x - opt.px) ** 2) / 9000) : 0));
      g.lineTo(W, H); g.closePath(); g.fillStyle = opt.color; g.fill(); g.clip(); hatchRect(g, 0, 0, W, H, .5 + opt.seed * .2, opt.gap || 8, 'rgba(30,24,20,.35)', 1.2); g.restore();
      g.strokeStyle = INKc; g.lineWidth = 2.5; g.beginPath(); for (let x = 0; x <= W; x += 8) { const y = opt.base + Math.sin(x * .011 + opt.seed) * 40 + Math.sin(x * .027 + opt.seed * 2) * 22 + (opt.peak ? -opt.peak * Math.exp(-((x - opt.px) ** 2) / 9000) : 0); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    } else if (kind === 'library') {
      for (let col = 0; col < 4; col++) { const sx = 20 + col * 250; g.fillStyle = 'rgba(52,31,15,.8)'; g.fillRect(sx, 20, 230, 560);
        for (let r = 0; r < 6; r++) for (let b = 0; b < 13; b++) { const bh = 60 + (b * 11 % 25); g.fillStyle = ['#7a4a2a', '#4a5a3a', '#6a2a1a', '#8a6a3a', '#3a3040'][(b + r + col) % 5]; g.fillRect(sx + 8 + b * 17, 30 + r * 92 + (85 - bh), 14, bh); } }
      const gr = g.createLinearGradient(700, 0, 900, 600); gr.addColorStop(0, 'rgba(255,248,220,.55)'); gr.addColorStop(1, 'rgba(255,248,220,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  function card(tex, w, h, transparent) {
    const m = new THREE.MeshStandardMaterial({ map: tex, roughness: .95, side: THREE.DoubleSide, transparent: !!transparent, alphaTest: transparent ? .05 : 0 });
    const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2, 0); const o = new THREE.Mesh(geo, m); o.castShadow = true; o.receiveShadow = true; return o;
  }
  return { figure, heliotrope, theodolite, globe, table, tankard, paperSheet, cupboard, stove, wineGlass, smallCandle, lectern, deskWithDrawer, oilLamp, bookClosed, openBook, steeple, backdropTex, card, brass, matte };
})();
