// ===== Two Right Angles — The Story at a Glance：燭光書桌上的 3D 立體書 =====
// 每一格畫面只由「第幾拍、這一拍第幾秒」決定（仿 cinematic-deck）。

// ---------- 渲染器、光 ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x090605);
const camera = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, .01, 60);
// 依畫面比例調整：直向手機時畫布只佔上下黑邊之間，並放寬視角，避免人物被裁掉
function fitView() {
  const st = document.getElementById('stage'), w = st.clientWidth || innerWidth, h = st.clientHeight || innerHeight, a = w / h;
  let fov = 34;
  if (a < 1.5) { const ht = Math.tan(17 * Math.PI / 180) * 1.5 * (a < 1 ? .8 : 1); fov = Math.min(80, 2 * Math.atan(ht / a) * 180 / Math.PI); }
  camera.fov = fov; camera.aspect = a; camera.updateProjectionMatrix(); renderer.setSize(w, h);
}
fitView();
addEventListener('resize', fitView);
// 環境反射（讓黃銅與瓷釉有光澤）
{
  const env = new THREE.Scene(); const sg = new THREE.SphereGeometry(10, 32, 16); const col = [];
  for (let i = 0; i < sg.attributes.position.count; i++) { const y = sg.attributes.position.getY(i) / 10; const c = new THREE.Color().lerpColors(new THREE.Color(0x140c08), new THREE.Color(0x6a5040), clamp(y * .5 + .5)); col.push(c.r, c.g, c.b); }
  sg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  env.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const blob = new THREE.Mesh(new THREE.SphereGeometry(1.4, 16, 8), new THREE.MeshBasicMaterial({ color: 0xffd9a0 })); blob.position.set(-6, 3, -4); env.add(blob);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), new THREE.MeshBasicMaterial({ color: 0x8090b0, side: THREE.DoubleSide })); win.position.set(7, 3, 2); win.lookAt(0, 0, 0); env.add(win);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, .04).texture; scene.environmentIntensity = .55;
}
const CX = -1.3, CZ = .55; const FLAME0 = V(CX, .48, CZ);
const spot = new THREE.SpotLight(0xffc98a, 9, 0, 1.05, .85, 1.25); spot.position.copy(FLAME0); spot.target.position.set(.4, .1, -.3);
spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -.0004; spot.shadow.normalBias = .015; spot.shadow.camera.near = .1; spot.shadow.camera.far = 7; spot.shadow.radius = 4;
scene.add(spot, spot.target);
const near = new THREE.PointLight(0xffb070, 1.6, 2.2, 1.6); near.position.copy(FLAME0); scene.add(near);
const hemi = new THREE.HemisphereLight(0x55648a, 0x1a0f08, .55); scene.add(hemi);
const moon = new THREE.DirectionalLight(0x8899cc, .35); moon.position.set(3, 3, 2.5); scene.add(moon);
const mapLight = new THREE.PointLight(0xffd29a, 0, 4, 1.4); mapLight.position.set(-3.1, 1.3, .7); scene.add(mapLight);

// ---------- 材質 ----------
const std = (o) => new THREE.MeshStandardMaterial({ roughness: .9, ...o });
function texOf(c, rep) { const t = toTex(c); if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
const woodTex = (() => { const w = 1024, h = 512; const [c, g] = cv(w, h); const d = g.createImageData(w, h); const n = noiseJS(5), n2 = noiseJS(9);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / w, v = y / h; const gg = n(u * 3, v * 14); const r = Math.sin((v * 60 + gg * 9) * 1.0) * .5 + .5; const f = .55 + .3 * r + .25 * gg + .1 * n2(u * 60, v * 4);
    const i = (y * w + x) * 4; d.data[i] = 92 * f; d.data[i + 1] = 52 * f; d.data[i + 2] = 26 * f; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); return texOf(c, [3, 3]); })();
const desk = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), std({ map: woodTex, roughness: .55 })); desk.rotation.x = -Math.PI / 2; desk.receiveShadow = true; scene.add(desk);
const leatherTex = texOf(parchment(256, 256, 31, [92, 36, 24], false));
const leather = std({ map: leatherTex, roughness: .6 });

// ---------- 立體書 ----------
const H0 = .062;
const book = new THREE.Group(); scene.add(book);
const shadowy = o => { o.castShadow = true; o.receiveShadow = true; return o; };
let coverTex, rightBaseTex;
const blockMat = std({ color: 0xe6d6b2, roughness: .95 });
const endpaper = std({ color: 0x7a5a3c, roughness: .9 });
const pageGeo = (() => { const g = new THREE.PlaneGeometry(1, 1.4); g.rotateX(-Math.PI / 2); return g; })();
const rightBoard = shadowy(new THREE.Mesh(new THREE.BoxGeometry(1.05, .02, 1.48), [leather, leather, endpaper, leather, leather, leather])); rightBoard.position.set(.525, .01, 0); book.add(rightBoard);
const rightBlock = shadowy(new THREE.Mesh(new THREE.BoxGeometry(1, .042, 1.4), blockMat)); rightBlock.position.set(.5, .041, 0); book.add(rightBlock);
const rightPageMat = std({ roughness: .95 });
const rightPage = new THREE.Mesh(pageGeo, rightPageMat); rightPage.receiveShadow = true; rightPage.position.set(.5, H0 + .001, 0); book.add(rightPage);
const leftHalf = new THREE.Group(); leftHalf.position.set(0, H0, 0); book.add(leftHalf);
const coverMat = std({ roughness: .55 });
const leftBoard = shadowy(new THREE.Mesh(new THREE.BoxGeometry(1.05, .02, 1.48), [leather, leather, endpaper, coverMat, leather, leather])); leftBoard.position.set(-.525, .01 - H0, 0); leftHalf.add(leftBoard);
const leftBlock = shadowy(new THREE.Mesh(new THREE.BoxGeometry(1, .042, 1.4), blockMat)); leftBlock.position.set(-.5, .041 - H0, 0); leftHalf.add(leftBlock);
const leftPageMat = std({ roughness: .95 });
const leftPage = new THREE.Mesh(pageGeo, leftPageMat); leftPage.receiveShadow = true; leftPage.position.set(-.5, .001, 0); leftHalf.add(leftPage);
const spine = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1.48, 16, 1, true, Math.PI, Math.PI), leather)); spine.rotation.x = Math.PI / 2; spine.position.set(0, .03, 0); book.add(spine);
// 翻頁
const NU = 32;
function leafGeo(flipU) {
  const g = new THREE.BufferGeometry(); const pos = new Float32Array((NU + 1) * 2 * 3), uv = new Float32Array((NU + 1) * 2 * 2), idx = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j < 2; j++) { const n = i * 2 + j; uv[n * 2] = flipU ? 1 - i / NU : i / NU; uv[n * 2 + 1] = j; }
  for (let i = 0; i < NU; i++) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, b, c, b, d, c); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
const leafFrontMat = std({ roughness: .95, side: THREE.FrontSide }), leafBackMat = std({ roughness: .95, side: THREE.BackSide });
const leafF = shadowy(new THREE.Mesh(leafGeo(false), leafFrontMat)), leafB = shadowy(new THREE.Mesh(leafGeo(true), leafBackMat));
book.add(leafF, leafB);
function setLeaf(theta) {
  for (const m of [leafF, leafB]) {
    const p = m.geometry.attributes.position.array; let x = 0, y = H0 + .003; const du = 1 / NU;
    for (let i = 0; i <= NU; i++) {
      const u = i / NU; const phi = theta - .5 * Math.sin(theta) * u;
      if (i > 0) { x += Math.cos(phi) * du; y += Math.sin(phi) * du; }
      for (let j = 0; j < 2; j++) { const n = (i * 2 + j) * 3; p[n] = x; p[n + 1] = y + (m === leafB ? -.0015 : 0); p[n + 2] = j === 0 ? .7 : -.7; }
    }
    m.geometry.attributes.position.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere();
  }
}

// ---------- 緞帶 ----------
const ribbonTex = {};
const ribbonGeo = new THREE.PlaneGeometry(1.0, 1.0 * 170 / 1024, 40, 1);
const ribbonBase = ribbonGeo.attributes.position.array.slice();
const ribbonMatl = std({ transparent: true, alphaTest: .05, side: THREE.DoubleSide, roughness: .8 });
const ribbon = new THREE.Mesh(ribbonGeo, ribbonMatl); ribbon.castShadow = true; scene.add(ribbon);
function setRibbon(ch, p, time) {
  ribbon.visible = !!ch && p > .01; if (!ribbon.visible) return;
  if (ribbonMatl.map !== ribbonTex[ch.id]) { ribbonMatl.map = ribbonTex[ch.id]; ribbonMatl.needsUpdate = true; }
  ribbonMatl.opacity = clamp(p * 1.5);
  const a = ribbonGeo.attributes.position.array;
  for (let i = 0; i < a.length; i += 3) { const x = ribbonBase[i]; a[i] = x * lerp(.04, 1, E.outBack(p)); a[i + 2] = Math.sin(x * 5 + time * 1.6) * .025 - x * x * .08; a[i + 1] = ribbonBase[i + 1] + Math.sin(x * 3.2 + time) * .006; }
  ribbonGeo.attributes.position.needsUpdate = true; ribbonGeo.computeVertexNormals();
  ribbon.position.set(.5, .57 + Math.sin(time * .9) * .006, -.2); ribbon.rotation.set(-.15, 0, Math.sin(time * .7) * .015);
}

// ---------- 火焰 ----------
const glowTex = (() => { const [c, g] = cv(128, 128); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(.25, 'rgba(255,190,90,.5)'); gr.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const flameTex = (() => { const [c, g] = cv(64, 128); const gr = g.createRadialGradient(32, 92, 2, 32, 80, 40);
  gr.addColorStop(0, 'rgba(255,255,235,1)'); gr.addColorStop(.35, 'rgba(255,200,90,.95)'); gr.addColorStop(.7, 'rgba(255,120,30,.5)'); gr.addColorStop(1, 'rgba(255,90,0,0)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(32, 4); g.bezierCurveTo(58, 60, 60, 120, 32, 124); g.bezierCurveTo(4, 120, 6, 60, 32, 4); g.fill(); return new THREE.CanvasTexture(c); })();
const flameMat = new THREE.SpriteMaterial({ map: flameTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
const haloMat = new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .5 });

// ---------- 桌上道具 ----------
const props = new THREE.Group(); scene.add(props);
const candle = new THREE.Group(); candle.position.set(CX, 0, CZ); props.add(candle);
let CB = .05; // 燭台插座頂端的高度（蠟燭從這裡開始）
const wax = new THREE.Mesh(new THREE.CylinderGeometry(.034, .036, 1, 24), new THREE.MeshPhysicalMaterial({ color: 0xf2e8cc, roughness: .5, emissive: 0x6a3a10, emissiveIntensity: .25 })); wax.castShadow = false; candle.add(wax);
const flame = new THREE.Sprite(flameMat); candle.add(flame);
const halo = new THREE.Sprite(haloMat); candle.add(halo);
function setCandle(h, time) {
  wax.scale.y = h; wax.position.set(0, CB + h / 2, 0);
  const f = 1 + Math.sin(time * 13) * .05 + Math.sin(time * 7.7) * .06 + Math.sin(time * 23) * .03;
  flame.position.set(Math.sin(time * 3) * .004, CB + h + .05, 0); flame.scale.set(.045 * f, .1 * f, 1);
  halo.position.copy(flame.position); halo.scale.setScalar(.8 * f);
  const fy = CB + h + .07; spot.position.set(CX, fy, CZ); near.position.copy(spot.position);
  spot.intensity = 9 * f * (h < .2 ? .85 : 1); near.intensity = 1.6 * f;
}
let quill, letter;
[[0x3b2a1a, .08], [0x5b3a22, .07], [0x2e3a2a, .09]].forEach(([c, h], i) => { const b = shadowy(new THREE.Mesh(new THREE.BoxGeometry(.75 - i * .06, h, .5), std({ color: c, roughness: .6 }))); b.position.set(-1.25, [.04, .115, .195][i], -1.2); b.rotation.y = .1 - i * .08; props.add(b); });
// 片頭的兩尊瓷偶
const titleFigs = new THREE.Group(); scene.add(titleFigs);
// 桌上的瓷偶道具與片頭人物（等瓷偶資料載入後建立）
function buildDesk() {
  const cs = RELIEF.make('chamberstick', { w: .36 }); const sock = cs.userData.at(.47, .935); cs.position.set(-sock.x, 0, -sock.z * .2); candle.add(cs); CB = sock.y - .004; candle.rotation.y = .35;
  const put = (o, x, z, ry) => { o.position.set(x, 0, z); o.rotation.y = ry; props.add(o); return o; };
  put(RELIEF.make('inkwell', { h: .17 }), 1.42, -.58, -.35);
  put(RELIEF.make('quill', { w: .44 }), 1.9, -.62, -.55);
  put(RELIEF.make('sealed_letter', { w: .36 }), -1.05, -.72, .35);
  put(RELIEF.make('dividers', { h: .34 }), -1.08, .92, .45);
  const tg = RELIEF.make('gauss_1821', { h: .42 }); tg.position.set(1.12, 0, .48); titleFigs.add(tg);
  const tw = RELIEF.make('winkel_1821', { h: .42 }); tw.position.set(1.55, 0, .38); titleFigs.add(tw);
}

// ---------- 每章的立體紙景（右頁） ----------
const DIORAMA = {}; // id -> group
const smallTex = {};
function textSheet(text, w = 512, h = 360, big = 64) { const [c, g] = cv(w, h); g.fillStyle = '#efe5cc'; g.fillRect(0, 0, w, h); g.strokeStyle = INK2; g.lineWidth = 2;
  for (let y = 40; y < h - 20; y += 26) { g.beginPath(); g.moveTo(30, y); for (let x = 30; x < w - 30; x += 10) g.lineTo(x, y + Math.sin(x * .3 + y) * 1.5); g.stroke(); }
  if (text) { g.fillStyle = '#efe5cc'; g.fillRect(40, h / 2 - big * .8, w - 80, big * 1.4); g.fillStyle = INK; g.font = `italic 600 ${big}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2, w - 70); }
  return toTex(c); }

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

// AI 生成的背景圖（img/bg_*.webp，已裁成 1.8:1）＋ 從背景延伸出來的地面
const BG = { prologue: ['bg_prologue', 'boards'], ch1: ['bg_ch01', 'flags'], ch2: ['bg_ch02', 'strip', .3], ch3: ['bg_ch03', 'flags'], i1: ['bg_i1', 'boards'],
  ch4: ['bg_ch04', 'strip', .32], ch5: ['bg_ch05', 'brick'], ch6: ['bg_ch06', 'boards'], i2: ['bg_i2', 'boards'], ch7: ['bg_ch07', 'boards'],
  ch8: ['bg_ch08', 'flags'], ch9: ['bg_ch09', 'flags'], ch10: ['bg_ch10', 'boards'], epilogue: ['bg_epilogue', 'boards'] };
function imgLum(im) { const [c, g] = cv(32, 18); g.drawImage(im, 0, 0, 32, 18); const d = g.getImageData(0, 0, 32, 18).data; let L = 0; for (let i = 0; i < d.length; i += 4) L += .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]; return L / (d.length / 4) / 255; }
function bgCardTex(name) { const t = new THREE.Texture(plateImg[name]); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; }
function floorTex(name, kind, frac = .3) {
  const im = plateImg[name], W = 1024, H = 1024; const [c, g] = cv(W, H);
  // 取背景最底下一條的平均色當地板底色
  const [sc, sg] = cv(64, 8); sg.drawImage(im, im.width * .1, im.height * .975, im.width * .8, im.height * .025, 0, 0, 64, 8);
  const px = sg.getImageData(0, 0, 64, 8).data; let r = 0, gg = 0, b = 0; for (let i = 0; i < px.length; i += 4) { r += px[i]; gg += px[i + 1]; b += px[i + 2]; } const n = px.length / 4; r /= n; gg /= n; b /= n; const L0 = .3 * r + .59 * gg + .11 * b; if (L0 < 62) { const f = 62 / Math.max(L0, 1); r *= f; gg *= f; b *= f; }
  const col = (k) => `rgb(${Math.min(255, r * k) | 0},${Math.min(255, gg * k) | 0},${Math.min(255, b * k) | 0})`;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  if (kind === 'strip') {
    // 背景底部的地面倒過來接在前面：接縫處兩邊是同一排像素
    const sh = im.height * frac; g.save(); g.translate(0, H); g.scale(1, -1); g.drawImage(im, 0, im.height - sh, im.width, sh, 0, 0, W, H); g.restore();
  } else if (kind === 'boards') {
    const nb = 13, bw = W / nb; for (let i = 0; i < nb; i++) { let y = 0; while (y < H) { const len = 300 + rnd() * 500; g.fillStyle = col(.86 + rnd() * .26); g.fillRect(i * bw, y, bw, len);
      g.strokeStyle = 'rgba(30,18,10,.08)'; g.lineWidth = 1.5; for (let k = 0; k < 5; k++) { const x = i * bw + 6 + rnd() * (bw - 12); g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 4, y + len * .3, x - 4, y + len * .6, x + 2, y + len); g.stroke(); }
      g.fillStyle = 'rgba(25,14,8,.55)'; g.fillRect(i * bw, y + len - 2, bw, 3); y += len; } g.fillStyle = 'rgba(25,14,8,.6)'; g.fillRect(i * bw, 0, 3, H); }
  } else if (kind === 'flags' || kind === 'brick') {
    const fw = kind === 'flags' ? 150 : 80, fh = kind === 'flags' ? 112 : 40, gap = kind === 'flags' ? 3 : 4;
    g.fillStyle = col(kind === 'flags' ? .78 : .7); g.fillRect(0, 0, W, H);
    for (let y = 0, row = 0; y < H; y += fh, row++) for (let x = -(row % 2) * fw / 2; x < W; x += fw) {
      g.fillStyle = col(.93 + rnd() * .14); g.fillRect(x + gap / 2, y + gap / 2, fw - gap, fh - gap);
      g.fillStyle = 'rgba(255,245,225,.06)'; g.fillRect(x + gap / 2, y + gap / 2, fw - gap, 4); }
  }
  // 紙的質感
  g.globalAlpha = .07; for (let i = 0; i < 2500; i++) { g.fillStyle = rnd() < .5 ? '#000' : '#fff'; g.fillRect(rnd() * W, rnd() * H, 2, 2); } g.globalAlpha = 1;
  // 越靠近背景板越暗一點，像光照不到牆腳
  const sh = g.createLinearGradient(0, 0, 0, H * .25); sh.addColorStop(0, 'rgba(20,10,4,.22)'); sh.addColorStop(1, 'rgba(20,10,4,0)'); g.fillStyle = sh; g.fillRect(0, 0, W, H * .25);
  // 前緣剪成手撕紙的邊
  g.globalCompositeOperation = 'destination-in'; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, H * .93);
  for (let x = W; x >= 0; x -= 16) g.lineTo(x, H * (.955 + Math.sin(x * .021) * .012 + (rnd() - .5) * .014)); g.closePath(); g.fillStyle = '#000'; g.fill(); g.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function buildDiorama(id) {
  const g = new THREE.Group(); const items = []; // {o, kind:'card'|'rise', delay, base}
  const add = (o, kind, delay, x = 0, y = 0, z = 0, ry = 0, sc = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(sc); o.userData.base = { sc, ry }; o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); g.add(o); items.push({ o, kind, delay }); return o; };
  const cardAt = (tex, z, h, delay, transparent) => add(MODELS.card(tex, .9, h, transparent), 'card', delay, 0, 0, z);
  const faceCam = (x, z) => Math.atan2(.15 - (.5 + x), 2.0 - z);
  const fig = (name, x, z, turn = 0, d = .25, h = .44) => add(RELIEF.make(name, { h }), 'rise', d, x, 0, z, faceCam(x, z) + turn, 1);
  const rel = (name, o, x, z, turn = 0, d = .35, y = 0) => add(RELIEF.make(name, o), 'rise', d, x, y, z, faceCam(x, z) + turn, 1);
  // 放在另一件瓷偶的檯面上（u 由左、v 由下）
  const top = (base, u, v, dz = .015) => base.userData.at(u, v, dz).applyAxisAngle(V(0, 1, 0), base.rotation.y).add(base.position);
  const relOn = (name, o, base, u, v, d = .5, turn = 0) => { const p = top(base, u, v); return add(RELIEF.make(name, o), 'rise', d, p.x, p.y, p.z, base.rotation.y + turn, 1); };
  const cardOn = (text, base, u, v, w = .2, d = .55, big = 64) => { const p = top(base, u, v, .03); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * .7), std({ map: textSheet(text, 512, 360, big), roughness: .9 }));
    const o = new THREE.Group(); m.rotation.x = -1.2; m.position.y = .006; o.add(m); return add(o, 'rise', d, p.x, p.y, p.z, base.rotation.y, 1); };
  const desk = (x = .12, z = -.18) => rel('writing_desk', { w: .42 }, x, z, -.12, .3);
  const table = (x = .02, z = -.06) => rel('table', { w: .36 }, x, z, -.1, .3);
  const lamp = (base, u) => { const l = relOn('oil_lamp', { h: .19 }, base, u, .91, .5); const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .55, color: 0xffc070 }));
    gl.position.copy(l.userData.at(.47, .6, .005)); gl.scale.setScalar(.09); l.add(gl); return l; };
  const bg = BG[id] && plateImg[BG[id][0]] ? BG[id] : null;
  if (bg) {
    const card = cardAt(bgCardTex(bg[0]), -.46, .5, 0); const m = card.material; m.emissiveMap = m.map; m.emissive = new THREE.Color(0xffffff); m.emissiveIntensity = .3 + Math.max(0, .42 - imgLum(plateImg[bg[0]])) * 1.6; m.roughness = 1;
    const D = .8, geo = new THREE.PlaneGeometry(.9, D); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, D / 2);
    const ft = floorTex(bg[0], bg[1], bg[2]); const fl = new THREE.Mesh(geo, std({ map: ft, emissiveMap: ft, emissive: 0xffffff, emissiveIntensity: .22, alphaTest: .5, roughness: .95 })); fl.position.set(0, .0006, -.46); fl.receiveShadow = true; g.add(fl); items.push({ o: fl, kind: 'floor', delay: 0 });
  }
  const room = (opt) => bg ? null : cardAt(MODELS.backdropTex('room', opt), -.46, .5, 0);
  const prop = (o, x, z, ry = 0, sc = 1, d = .35, y = 0) => add(o, 'rise', d, x, y, z, ry, sc);
  switch (id) {
    case 'prologue': { room({ window: 'night' }); const d = desk(); relOn('book_closed', { w: .13 }, d, .3, .91, .45); lamp(d, .74); fig('winkel_1860', -.25, .13, .28); break; }
    case 'ch1': room({ window: 'day', instrument: true, shelves: false, windowX: 380 }); fig('gauss_1821', -.2, .06, .3); fig('winkel_1821', .2, .12, -.3, .4); rel('heliotrope_case', { w: .2 }, -.01, .27, 0, .55); break;
    case 'ch2': {
      if (!bg) {
      cardAt(MODELS.backdropTex('sky', { star: [700, 150], top: '#b9c6d2' }), -.48, .52, 0);
      cardAt(MODELS.backdropTex('ridge', { base: 330, seed: 1, color: '#9fb0bf', peak: 70, px: 700 }), -.38, .5, .08, true);
      cardAt(MODELS.backdropTex('ridge', { base: 400, seed: 2.2, color: '#7f957f' }), -.28, .5, .16, true);
      cardAt(MODELS.backdropTex('ridge', { base: 470, seed: 3.4, color: '#5d7458', gap: 7 }), -.18, .5, .24, true); }
      rel('summit_rock', { w: .34 }, .27, -.24, -.15, .3);
      const h = rel('heliotrope', { w: .3 }, .05, .06, .1, .35);
      fig('winkel_1821', -.24, .15, .35, .45);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(.003, .009, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false }));
      const a = top(h, .86, .85, .005), b = bg ? V((.761 - .5) * .9, .66 * .5, -.455) : V((700 / 1024 - .5) * .9, (1 - 150 / 600) * .52, -.48); beam.position.copy(a).add(b).multiplyScalar(.5); beam.scale.y = a.distanceTo(b); beam.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
      g.add(beam); items.push({ o: beam, kind: 'beam', delay: .8 });
      if (bg) { const st = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: 0xfff0c0 })); st.position.copy(b); st.scale.setScalar(.05); g.add(st); items.push({ o: st, kind: 'beam', delay: .8 }); }
      break; }
    case 'ch3': { room({ window: 'autumn', instrument: true, shelves: false, windowX: 360 }); const t = table(); relOn('globe', { h: .17, tex: globeRelTex() }, t, .5, .9, .5); fig('gauss_1821', -.28, .15, .3); fig('winkel_1821', .29, .15, -.3, .4); break; }
    case 'i1': { room({ window: 'night' }); const d = desk(); relOn('book_open', { w: .17, tex: bookTex('näherungsweise', 44) }, d, .38, .91, .45); lamp(d, .8); fig('winkel_1860', -.25, .13, .28); break; }
    case 'ch4': {
      if (!bg) { cardAt(MODELS.backdropTex('sky', { top: '#c9c4bd', bottom: '#e8dcc0' }), -.48, .5, 0);
      cardAt(MODELS.backdropTex('ridge', { base: 470, seed: 5, color: '#8a7a6a', gap: 9 }), -.36, .5, .1, true); }
      rel('church_tower', { h: .5 }, .33, -.3, -.2, .3); rel('theodolite', { h: .34 }, -.05, -.04, -.1, .4);
      fig('gauss_1821', -.3, .13, .3, .45); fig('winkel_1821', .11, .24, -.25, .5);
      const mist = new THREE.Mesh(new THREE.PlaneGeometry(.95, .5), new THREE.MeshBasicMaterial({ map: glowTex, color: 0xffffff, transparent: true, opacity: .4, depthWrite: false }));
      mist.rotation.x = -Math.PI / 2; mist.position.set(.1, .05, -.2); g.add(mist); items.push({ o: mist, kind: 'mist', delay: 1 }); break; }
    case 'ch5': { room({ window: 'night', fire: true, shelves: false, windowX: 640 }); const t = table(0); [.27, .5, .73].forEach((u, i) => relOn('tankard', { h: .1 }, t, u, .9, .45 + i * .05, (i - 1) * .2));
      fig('gauss_1821', -.3, .15, .3); fig('winkel_1821', .3, .15, -.3, .4); break; }
    case 'ch6': room({ window: 'snow', shelves: false, windowX: 620 }); rel('cupboard', { h: .42 }, -.22, -.2, .1, .3);
      [[-.05, .12, .3], [.02, .2, -.4], [-.12, .25, .9]].forEach(([x, z, r], i) => { const p = MODELS.paperSheet(i === 0 ? textSheet('r / k', 360, 480, 80) : null, .1, .13); p.rotation.z = r; prop(p, x, z, 0, 1, .5 + i * .05, .005); });
      fig('winkel_1821', .21, .08, -.25, .4); break;
    case 'i2': if (!bg) cardAt(MODELS.backdropTex('library'), -.46, .5, 0); rel('lectern', { h: .42, tex: lecternTex() }, .12, -.1, -.15, .3); fig('winkel_1821', -.2, .15, .3, .45); break;
    case 'ch7': { room({ window: 'autumn', shelves: true }); const t = table(.03); cardOn('14.85348″', t, .5, .9); fig('winkel_1821', -.28, .15, .3); fig('gauss_1821', .3, .11, -.3, .4); break; }
    case 'ch8': { room({ window: 'day', instrument: true, shelves: false, windowX: 380 }); const t = table(); cardOn('180° 0′ 14.211″', t, .5, .9, .23, .55, 56); fig('gauss_1821', -.28, .13, .3); fig('winkel_1821', .29, .15, -.3, .4); break; }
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
  }
  g.position.set(.5, H0 + .002, 0); g.userData.items = items; g.visible = false; book.add(g);
  return g;
}
function setDiorama(g, p, time) {
  if (!g) return; g.visible = p > .002; if (!g.visible) return;
  for (const it of g.userData.items) {
    const q = clamp((p * 1.4 - it.delay) / .6);
    if (it.kind === 'card') { it.o.rotation.x = lerp(Math.PI / 2 - .02, 0, E.outBack(q)); it.o.visible = q > 0; }
    else if (it.kind === 'rise') { const b = it.o.userData.base; const e = E.outBack(q); it.o.scale.set(b.sc * lerp(.6, 1, q), b.sc * Math.max(.001, e), b.sc * lerp(.6, 1, q)); it.o.visible = q > 0; }
    else if (it.kind === 'floor') { it.o.scale.z = Math.max(.001, E.out3(q)); it.o.visible = q > 0; }
    else if (it.kind === 'beam') { it.o.material.opacity = q * (.4 + .25 * Math.sin(time * 9) * Math.sin(time * 3.3)); it.o.visible = q > 0; }
    else if (it.kind === 'mist') { it.o.material.opacity = q * (.35 + .1 * Math.sin(time * .7)); it.o.position.x = .1 + Math.sin(time * .2) * .05; it.o.visible = q > 0; }
  }
  if (g.userData.fire) g.userData.fire.material.color.setHSL(.07, 1, .5 + .1 * Math.sin(time * 9) * Math.sin(time * 4));
}
let globeTex;

// ---------- 終場地圖 ----------
const MAPW = 1024, MAPH = 768;
const [mapC, mapG] = cv(MAPW, MAPH); let mapBg; const mapTex = toTex(mapC);
const map = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.65), std({ map: mapTex, roughness: .9 })); map.rotation.x = -Math.PI / 2; map.position.set(-3.3, .003, .15); map.receiveShadow = true; scene.add(map);
const MAP = { I: [585, 650], s: 4.05 };
const mp = n => [MAP.I[0] + TRI[n][0] * MAP.s, MAP.I[1] + TRI[n][1] * MAP.s];
const mapWorld = ([px, py], y = 0) => V(-3.3 + (px / MAPW - .5) * 2.2, y, .15 + (py / MAPH - .5) * 1.65);
// 三個角上的小日光鏡，和連起來的光線
const mapMarkers = new THREE.Group(); scene.add(mapMarkers);
const markerOrder = ['I', 'B', 'H'];
function buildMarkers() { markerOrder.forEach(n => { const h = RELIEF.make('heliotrope', { h: .2 }); h.position.copy(mapWorld(mp(n))); h.rotation.set(-.5, n === 'B' ? .2 : -.15, 0); h.userData.n = n; mapMarkers.add(h); }); }
const beams = []; [['I', 'B'], ['B', 'H'], ['H', 'I']].forEach(([a, b]) => { const A = mapWorld(mp(a), .13), Bp = mapWorld(mp(b), .13);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.userData = { A, B: Bp }; scene.add(m); beams.push(m); });
function setBeams(p, time) {
  beams.forEach((m, i) => { const f = clamp((p / .55) * 3 - i); m.visible = f > 0; if (!m.visible) return; const { A, B } = m.userData; const E2 = A.clone().lerp(B, f);
    m.position.copy(A).add(E2).multiplyScalar(.5); m.scale.set(1, A.distanceTo(E2), 1); m.quaternion.setFromUnitVectors(V(0, 1, 0), E2.clone().sub(A).normalize()); m.material.opacity = .6 + .25 * Math.sin(time * 6 + i); });
  mapMarkers.children.forEach((h, i) => { const q = clamp((p - i * .12) / .15); h.visible = q > 0; h.scale.setScalar(E.outBack(q) + .0001); });
}
let mapDrawn = -1;
function drawMap(p) {
  const q = Math.round(p * 200); if (q === mapDrawn) return; mapDrawn = q;
  const g = mapG; g.drawImage(mapBg, 0, 0);
  g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(24, 24, MAPW - 48, MAPH - 48); g.lineWidth = 1.5; g.strokeRect(36, 36, MAPW - 72, MAPH - 72);
  for (let x = 36; x < MAPW - 36; x += 24) { if ((x / 24) % 2) { g.fillStyle = INK; g.fillRect(x, 26, 24, 8); g.fillRect(x, MAPH - 34, 24, 8); } }
  g.fillStyle = INK; g.textAlign = 'center'; g.font = `600 30px ${FONT}`; spaced(g, 'A MAP OF THE GREAT TRIANGLE', 250, 92, 4);
  g.font = `italic 24px ${FONT}`; g.fillText('of the Hanover Survey, 1821 – 1823', 250, 126); flourish(g, 250, 148, 300);
  const hills = [mp('B'), mp('H'), mp('I'), [760, 420], [300, 560], [820, 600], [200, 300]];
  g.strokeStyle = INK2; g.lineWidth = 1.3; hills.forEach(([x, y], hi) => { for (let a = 0; a < 6.28; a += .26) { const r = 30 + (hi % 3) * 6; g.beginPath(); g.moveTo(x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .35); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * .62); g.stroke(); } });
  const G = [mp('H')[0] + 46, mp('H')[1] - 14]; g.fillStyle = INK; g.beginPath(); g.arc(...G, 6, 0, 7); g.fill(); g.font = `italic 22px ${FONT}`; g.fillText('Göttingen', G[0] + 50, G[1] + 6);
  const cx = 880, cy = 640; g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, 46, 0, 7); g.stroke();
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60); g.lineTo(cx + Math.cos(a + .5) * 12, cy + Math.sin(a + .5) * 12); g.lineTo(cx, cy); g.closePath(); g.fillStyle = i % 2 ? INK : INK2; g.fill(); }
  g.fillStyle = INK; g.font = `600 22px ${FONT}`; g.fillText('N', cx, cy - 68);
  const seq = ['I', 'B', 'H', 'I']; const pd = clamp(p / .55) * 3;
  g.strokeStyle = 'rgba(120,35,20,.9)'; g.lineWidth = 3; g.setLineDash([10, 6]); g.beginPath(); g.moveTo(...mp('I'));
  for (let i = 0; i < 3; i++) { const a = mp(seq[i]), b = mp(seq[i + 1]); const f = clamp(pd - i); if (f <= 0) break; g.lineTo(lerp(a[0], b[0], f), lerp(a[1], b[1], f)); }
  g.stroke(); g.setLineDash([]);
  const L = [['B', 'BROCKEN', 'Part the First · 第一部', '53° 6′ 45.633″', [130, -10]], ['H', 'HOHEHAGEN', 'Part the Second · 第二部', '86° 13′ 58.433″', [-160, -40]], ['I', 'INSELSBERG', 'Part the Third · 第三部', '40° 39′ 30.145″', [150, 0]]];
  L.forEach(([n, nm, part, ang, off], i) => {
    const a = clamp((p - .5 - i * .1) / .1); if (a <= 0) return; const [x, y] = mp(n);
    g.globalAlpha = a; g.fillStyle = INK; g.font = `600 24px ${FONT}`; spaced(g, nm, x + off[0], y + off[1] - 30, 3);
    g.font = `italic 22px ${FONT}`; g.fillText(part, x + off[0], y + off[1] - 2);
    g.font = `600 28px ${FONT}`; g.fillStyle = 'rgba(120,35,20,.95)'; g.fillText(ang, x + off[0], y + off[1] + 30); g.globalAlpha = 1;
  });
  const sa = clamp((p - .85) / .12); if (sa > 0) { g.globalAlpha = sa; g.fillStyle = INK; g.font = `600 27px ${FONT}`; g.fillText('53° 6′ 45.633″ + 86° 13′ 58.433″ + 40° 39′ 30.145″  =  180° 0′ 14.211″', MAPW / 2 - 40, MAPH - 62); g.globalAlpha = 1; }
  mapTex.needsUpdate = true;
}

// ---------- 分拍表 ----------
const BEATS = [];
const words = s => s.split(/\s+/).length;
BEATS.push({ kind: 'title', dur: 9, label: 'Title', zl: '片頭' });
const chBeat = id => { const i = CH.findIndex(c => c.id === id), c = CH[i]; const tm = Math.max(5, words(c.mom) / 3 + 2.2); BEATS.push({ kind: 'chapter', ch: i, tm, dur: tm + words(c.en) / 2.9 + 3, label: c.no.replace('CHAPTER', 'Ch.') + ' · ' + c.title, zl: c.zhNo + '　' + c.zhTitle }); };
const card = (p, sub, zsub) => BEATS.push({ kind: 'card', part: p, dur: 4.5, sub, zsub, label: PARTS[p].en, zl: PARTS[p].zh });
const recap = p => BEATS.push({ kind: 'recap', part: p, dur: Math.max(3, 1.5 * RECAP[p].length) + 4, label: 'Recap · ' + PARTS[p].en, zl: PARTS[p].zh + '重點' });
card('P0', '1860 · A letter, and a promise kept for thirty-seven years', '1860 年 · 一封信，和守了三十七年的承諾');
chBeat('prologue');
card('P1', 'The angle at the Brocken', 'Brocken 的角'); ['ch1', 'ch2', 'ch3', 'i1'].forEach(chBeat); recap('P1');
card('P2', 'The angle at the Hohehagen', 'Hohehagen 的角'); ['ch4', 'ch5', 'ch6', 'i2'].forEach(chBeat); recap('P2');
BEATS.push({ kind: 'gate', dur: 9999, label: 'Spoiler stop', zl: '劇透停點' });
card('P3', 'The angle at the Inselsberg', 'Inselsberg 的角'); ['ch7', 'ch8', 'ch9', 'ch10'].forEach(chBeat); recap('P3');
card('P4', '1860 · What the letter said', '1860 年 · 那封信說了什麼'); chBeat('epilogue');
BEATS.push({ kind: 'finale', dur: 14, label: 'The Great Triangle', zl: '大三角形',
  en: 'Three parts, three angles of one great triangle: the Brocken, the Hohehagen, the Inselsberg. Together they make two right angles, and fourteen seconds more.',
  zh: '三部，就是同一個大三角形的三個角：Brocken、Hohehagen、Inselsberg。加起來是兩直角，再多十四秒。' });
BEATS.push({ kind: 'end', dur: 10, label: 'Approximately.', zl: '近似地。' });
const CH10_BEAT = BEATS.findIndex(b => b.kind === 'chapter' && CH[b.ch].id === 'ch10');

// ---------- 鏡頭 ----------
const CAM = {
  title: t => [V(lerp(1.55, 1.35, k(t, 0, 9)), lerp(.62, .55, k(t, 0, 9)), lerp(2.2, 1.85, k(t, 0, 9))), V(.75, .12, .1)],
  chapter: (t, i) => { const s = Math.sin(i * 1.7) * .08; return [V(.12 + s + Math.sin(t * .12) * .05, lerp(1.25, 1.15, k(t, 0, 12)), lerp(2.05, 1.9, k(t, 0, 14))), V(.06 + s * .3, .16, -.08)]; },
  finale: t => [V(-3.3 + Math.sin(t * .2) * .05, lerp(3.25, 2.95, k(t, 0, 14)), lerp(1.55, 1.35, k(t, 0, 14))), V(-3.3, 0, .22)],
  end: t => [V(lerp(-1.4, -.9, k(t, 0, 10)), lerp(2.4, 3.2, k(t, 0, 10)), lerp(2.6, 3.4, k(t, 0, 10))), V(-1.3, 0, -.1)],
};

// ---------- 狀態 ----------
let beat = 0, beatT = 0, playing = false, started = false, lang = 'en';
let shownCh = -1, fromCh = -1;
let camFrom = null, firstGo = true; const curLook = V(0, 0, 0);
const $ = id => document.getElementById(id);
function go(i) {
  i = clamp(i, 0, BEATS.length - 1);
  camFrom = firstGo ? null : [camera.position.clone(), curLook.clone()]; firstGo = false;
  const B = BEATS[i];
  fromCh = shownCh;
  if (B.kind === 'chapter') shownCh = B.ch;
  else if (B.kind === 'title') { shownCh = -1; fromCh = -1; }
  beat = i; beatT = 0; history.replaceState(null, '', '#' + i);
  if (B.kind === 'chapter') { ensureLeft(B.ch); if (fromCh >= 0) ensureLeft(fromCh); }
  ui();
}
function sub(text, cls) { const s = $('sub'); s.className = ''; void s.offsetWidth; s.innerHTML = text; s.className = 'on ' + (cls || ''); }
let subPhase = '';
function ui() {
  const B = BEATS[beat];
  document.body.dataset.kind = B.kind;
  $('title').classList.toggle('on', B.kind === 'title');
  $('card').classList.toggle('on', B.kind === 'card');
  $('recap').classList.toggle('on', B.kind === 'recap');
  $('end').classList.toggle('on', B.kind === 'end');
  $('gate').classList.toggle('on', B.kind === 'gate');
  if (B.kind === 'card') { const P = PARTS[B.part]; $('cardEn').textContent = P.en; $('cardZh').textContent = P.zh; $('cardAng').textContent = P.angle || ''; $('cardSub').textContent = lang === 'zh' ? B.zsub : B.sub; }
  if (B.kind === 'recap') {
    const P = PARTS[B.part];
    $('recapH').innerHTML = `${P.en.replace('PART THE ', 'Part the ').replace(/(FIRST|SECOND|THIRD)/, m => m[0] + m.slice(1).toLowerCase())} <span>${P.zh} · ${P.angle}</span>`;
    $('recapT').innerHTML = RECAP[B.part].map(r => `<tr><td class="a">${r[0]}</td><td class="b">${r[1]}</td><td><div class="${lang === 'zh' ? 'zh' : ''}">${lang === 'zh' ? r[3] : r[2]}</div><div class="s">${lang === 'zh' ? r[2] : r[3]}</div></td></tr>`).join('');
  }
  const c = B.kind === 'chapter' ? CH[B.ch] : null;
  $('meta').textContent = c ? (lang === 'zh' ? `${c.zhNo}　${c.zhTitle}　·　${c.zhWhen}` : `${c.no}  ·  ${c.when}`) : (B.kind === 'finale' ? (lang === 'zh' ? '大三角形' : 'The Great Triangle') : '');
  subPhase = ''; $('sub').className = '';
  [...$('outline').querySelectorAll('li')].forEach((li, j) => li.classList.toggle('on', j === beat));
  $('lang').textContent = lang === 'zh' ? 'EN' : '中文';
  document.body.classList.toggle('zh', lang === 'zh'); document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en';
}
function updateSub(B, t) {
  let ph = '', html = '';
  if (B.kind === 'chapter') {
    const c = CH[B.ch];
    if (t < B.tm) { ph = 'm'; html = `<i>${lang === 'zh' ? c.zhMom : c.mom}</i><small>${lang === 'zh' ? '—— 摘自小說' : '— from the novel'}</small>`; }
    else { ph = 's'; html = lang === 'zh' ? c.zh : c.en; }
    if (t < 1.2 && fromCh !== B.ch) ph = '';
  } else if (B.kind === 'finale') { ph = t > 2 ? 'f' : ''; html = lang === 'zh' ? B.zh : B.en; }
  if (ph !== subPhase) { subPhase = ph; if (ph) sub(html, ph === 'm' ? 'mom' : ''); else $('sub').className = ''; }
}

// ---------- 左頁貼圖（用到才畫，最多留 5 張） ----------
const leftTex = {}; const leftOrder = []; const plateImg = {};
function ensureLeft(i) {
  if (leftTex[i]) return leftTex[i];
  leftTex[i] = drawLeft(CH[i], i, plateImg[CH[i].img]); leftOrder.push(i);
  while (leftOrder.length > 5) { const j = leftOrder.shift(); if (j !== shownCh && j !== fromCh) { leftTex[j].dispose(); delete leftTex[j]; } else leftOrder.push(j); if (leftOrder.length <= 5) break; }
  return leftTex[i];
}
function setMap(m, tex) { if (m.map !== tex) { m.map = tex; m.needsUpdate = true; } }

// ---------- 每一格 ----------
function apply(B, t, time) {
  const opening = B.kind === 'chapter' && fromCh === -1;
  const flipping = B.kind === 'chapter' && fromCh !== -1 && fromCh !== B.ch;
  const back = flipping && B.ch < fromCh;
  let alpha = shownCh === -1 ? -Math.PI : 0;
  if (opening) alpha = lerp(-Math.PI, 0, k(t, .3, 2.0));
  leftHalf.rotation.z = alpha;
  const L = c => (c >= 0 ? ensureLeft(c) : rightBaseTex);
  let leftShow = B.kind === 'chapter' ? B.ch : shownCh; let leaf = -1;
  if (flipping) {
    const p = k(t, .6, 1.7, E.io3);
    if (!back) { leftShow = p < 1 ? fromCh : B.ch; setMap(leafBackMat, L(B.ch)); leaf = p > 0 && p < 1 ? p * Math.PI : -1; }
    else { leftShow = p > 0 ? B.ch : fromCh; setMap(leafBackMat, L(fromCh)); leaf = p < 1 ? (1 - p) * Math.PI : -1; if (p <= 0) leaf = Math.PI - .002; }
  }
  setMap(leftPageMat, L(leftShow));
  leafF.visible = leafB.visible = leaf >= 0;
  if (leaf >= 0) setLeaf(Math.max(.002, Math.min(Math.PI - .002, leaf)));
  // 立體紙景
  Object.values(DIORAMA).forEach(d => d.visible = false);
  const D = c => (c >= 0 ? (DIORAMA[CH[c].id] || (DIORAMA[CH[c].id] = buildDiorama(CH[c].id))) : null);
  if (B.kind === 'chapter') {
    const c = CH[B.ch];
    if (opening) setDiorama(D(B.ch), k(t, 1.9, 3.4, E.lin), time);
    else if (flipping) { setDiorama(D(fromCh), 1 - k(t, 0, .6, E.lin), time); setDiorama(D(B.ch), k(t, 1.7, 3.2, E.lin), time); }
    else setDiorama(D(B.ch), 1, time);
    setRibbon(c, k(t, opening || flipping ? 3.0 : .2, opening || flipping ? 3.9 : 1.1), time);
  } else {
    if (shownCh >= 0 && B.kind !== 'title') setDiorama(D(shownCh), 1, time);
    setRibbon(shownCh >= 0 && B.kind === 'recap' ? CH[shownCh] : null, 1, time);
  }
  // 抽屜（尾聲）慢慢關上
  const ep = DIORAMA.epilogue; if (ep && ep.visible && ep.userData.drawer) ep.userData.drawer.position.z = B.kind === 'chapter' && CH[B.ch].id === 'epilogue' ? lerp(.062, .02, k(t, B.dur - 5, B.dur - 1)) : .02;
  // 片頭瓷偶
  titleFigs.visible = B.kind === 'title' || (opening && t < 1.2);
  if (titleFigs.visible) titleFigs.children.forEach((f, i) => { f.rotation.y = (i ? -.22 : .32) + Math.sin(time * .5 + i) * .04; });
  // 蠟燭：第十章燒到銅圈
  let h = beat > CH10_BEAT && CH10_BEAT >= 0 && B.kind !== 'title' ? .1 : .36;
  if (beat === CH10_BEAT) h = lerp(.36, .1, k(t, 2, B.dur));
  setCandle(h, time);
  const c10 = DIORAMA.ch10; if (c10 && c10.visible) c10.userData.candle.userData.set(beat === CH10_BEAT ? lerp(.12, .02, k(t, 2, B.dur)) : .02, time);
  // 地圖
  let mpP = 0; if (B.kind === 'finale') mpP = k(t, 1.5, 12.5, E.lin); else if (B.kind === 'end') mpP = 1;
  drawMap(mpP); setBeams(mpP, time);
  mapLight.intensity = (B.kind === 'finale' ? k(t, 0, 2) : B.kind === 'end' ? 1 : 0) * 2.2;
  // 亮度
  const dim = B.kind === 'gate' ? .45 : B.kind === 'card' ? .35 : (B.kind === 'recap' ? .7 : (B.kind === 'end' ? lerp(1, .55, k(t, 0, 4)) : 1));
  renderer.toneMappingExposure = 1.15 * dim;
}

// ---------- 控制 ----------
function next() { started = true; $('hint').classList.add('off'); $('keys').classList.add('off'); go(beat + 1); }
function prev() { started = true; go(beat - 1); }
function togglePlay() { started = true; $('hint').classList.add('off'); playing = !playing; $('play').textContent = playing ? '❚❚' : '▶'; if (playing && beat === 0) go(1); }
addEventListener('keydown', e => {
  if (window.__helioOn) return;
  if ($('read').classList.contains('on')) { if (e.key === 'Escape') closeRead(); return; }
  if ($('math').classList.contains('on')) { if (e.key === 'Escape') closeMath(); return; }
  if ($('about').classList.contains('on')) { if (e.key === 'Escape') closeAbout(); return; }
  if ($('people').classList.contains('on')) { if (e.key === 'Escape') closePeople(); else if (e.key === 'ArrowRight') showPerson(pIdx + 1); else if (e.key === 'ArrowLeft') showPerson(pIdx - 1); return; }
  const key = e.key.toLowerCase();
  if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === 'Enter') next();
  else if (e.key === 'ArrowLeft' || e.key === 'PageUp') prev();
  else if (e.key === ' ' || key === 'k') { e.preventDefault(); togglePlay(); }
  else if (key === 't') $('outline').classList.toggle('on');
  else if (key === 's') { let j = beat; while (j < BEATS.length && BEATS[j].kind !== 'recap') j++; if (j < BEATS.length) { started = true; go(j); } }
  else if (key === 'l') { lang = lang === 'en' ? 'zh' : 'en'; ui(); }
  else if (e.key === 'Home') go(0);
});
$('stage').addEventListener('click', () => { if (swiped) { swiped = false; return; } if (BEATS[beat].kind === 'gate') return; next(); });
// 手機：左右滑動翻頁
let tx = null, ty = 0, swiped = false;
addEventListener('touchstart', e => { if (e.touches.length === 1 && !e.target.closest('#outline,#about,#math,#people,#read,#gate,#title .glass,button')) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; } else tx = null; }, { passive: true });
addEventListener('touchend', e => { if (tx === null) return; const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; tx = null;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) { swiped = true; setTimeout(() => swiped = false, 400); dx < 0 ? next() : prev(); } }, { passive: true });
// 書介卡、完整書介、結尾按鈕
const totalMin = Math.round(BEATS.reduce((a, b) => a + (b.kind === 'gate' ? 0 : b.dur), 0) / 60);
document.querySelectorAll('.mins').forEach(e => e.textContent = totalMin);
function openAbout() { if (playing) togglePlay(); $('about').classList.add('on'); $('about').setAttribute('aria-hidden', 'false'); setTimeout(() => $('aboutX').focus(), 50); }
function closeAbout() { $('about').classList.remove('on'); $('about').setAttribute('aria-hidden', 'true'); }
const btn = (id, f) => $(id).addEventListener('click', e => { e.stopPropagation(); f(); });
btn('watchB', () => { if (!playing) togglePlay(); else go(1); });
btn('aboutB', openAbout); btn('endAboutB', openAbout); btn('aboutX', closeAbout); btn('aboutCloseB', closeAbout);
btn('aboutWatchB', () => { closeAbout(); started = true; if (beat === BEATS.length - 1 || beat === 0) go(1); if (!playing) togglePlay(); });
btn('againB', () => { go(1); if (!playing) togglePlay(); });
btn('gateGo', () => next());
btn('gateStop', () => { if (playing) togglePlay(); openRead('prologue'); });
// 試讀：序章＋第一章，中英對照
let readCh = 'prologue';
function renderRead() {
  const S = SAMPLE[readCh], last = readCh === 'ch1';
  $('readBody').innerHTML = `<h3><span class="en-only">${S.hen}</span><span class="zh-only">${S.hzh}</span></h3><p class="place"><span class="en-only">${S.pen}</span><span class="zh-only">${S.pzh}</span></p>`
    + S.p.map(([e, z]) => `<div class="pp"><p class="e" lang="en">${e}</p><p class="z" lang="zh-Hant">${z}</p></div>`).join('')
    + (last ? `<p class="endnote"><span class="en-only">END OF SAMPLE</span><span class="zh-only">試 讀 結 束</span></p><div class="cta"><button class="pri" data-go="watch"><span class="en-only">▶ Watch the story</span><span class="zh-only">▶ 觀看故事簡介</span></button><button data-go="about"><span class="en-only">About the novel</span><span class="zh-only">關於這本小說</span></button></div>`
      : `<div class="ornament">· · ·</div><div class="cta"><button class="pri" data-go="ch1"><span class="en-only">Continue to Chapter 1 ›</span><span class="zh-only">繼續讀第一章 ›</span></button></div>`);
  document.querySelectorAll('#read [data-c]').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === readCh));
  $('readBody').scrollTop = 0;
}
function setReadMode(m) { $('readBody').className = 'm-' + m; document.querySelectorAll('#read [data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); }
function openRead(c) { if (playing) togglePlay(); closeAbout(); closePeople(); readCh = c || readCh; renderRead();
  if (!openRead.done) { setReadMode(innerWidth < 820 ? lang : 'both'); openRead.done = true; }
  $('read').classList.add('on'); $('read').setAttribute('aria-hidden', 'false'); setTimeout(() => $('readX').focus(), 50); }
function closeRead() { $('read').classList.remove('on'); $('read').setAttribute('aria-hidden', 'true'); }
btn('readB', () => openRead('prologue')); btn('endReadB', () => openRead('prologue')); btn('readX', closeRead);
document.querySelectorAll('#read [data-c]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); readCh = b.dataset.c; renderRead(); }));
document.querySelectorAll('#read [data-m]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); setReadMode(b.dataset.m); }));
$('read').addEventListener('click', e => { e.stopPropagation(); const g = e.target.closest('[data-go]');
  if (g) { const k = g.dataset.go; if (k === 'ch1') { readCh = 'ch1'; renderRead(); } else if (k === 'about') { closeRead(); openAbout(); } else if (k === 'watch') { closeRead(); started = true; go(1); if (!playing) togglePlay(); } }
  else if (e.target.id === 'read') closeRead(); });
$('about').addEventListener('click', e => { e.stopPropagation(); if (e.target.id === 'about') closeAbout(); });
// ---------- 數學背景 ----------
function openMath(n) { if (playing) togglePlay(); closeAbout(); closeRead(); closePeople();
  const b = $('mathBody'); if (!b.firstChild) b.appendChild($('mathTpl').content.cloneNode(true));
  $('math').classList.add('on'); $('math').setAttribute('aria-hidden', 'false');
  if (n) mathGo(n); setTimeout(() => $('mathX').focus({ preventScroll: true }), 50); }
function closeMath() { $('math').classList.remove('on'); $('math').setAttribute('aria-hidden', 'true'); }
function mathGo(n) { const b = $('mathBody'); n = +n;
  const t = n ? document.getElementById('m' + n) : null;
  b.scrollTo({ top: t ? t.offsetTop - b.offsetTop - 8 : 0, behavior: 'smooth' }); $('mathNav').value = '0'; }
function goHome() { if (playing) togglePlay(); closeAbout(); closeRead(); closeMath(); closePeople(); $('outline').classList.remove('on');
  if (window.HELIO && HELIO.isOpen()) HELIO.close(); go(0); }
btn('homeT', goHome);
// ---------- 全螢幕 ----------
const D = document, fsEl = () => D.fullscreenElement || D.webkitFullscreenElement;
const fsOk = D.fullscreenEnabled || D.webkitFullscreenEnabled;
if (!fsOk) $('fsT').classList.add('hide');
function toggleFS() { const r = D.documentElement;
  if (fsEl()) (D.exitFullscreen || D.webkitExitFullscreen).call(D);
  else { const p = (r.requestFullscreen || r.webkitRequestFullscreen).call(r); if (p && p.catch) p.catch(() => { }); } }
function fsUI() { const on = !!fsEl(); $('fsT').textContent = on ? '✕' : '⛶';
  const t = on ? (lang === 'zh' ? '離開全螢幕 (F)' : 'Exit full screen (F)') : (lang === 'zh' ? '全螢幕 (F)' : 'Full screen (F)');
  $('fsT').title = t; $('fsT').setAttribute('aria-label', t); }
D.addEventListener('fullscreenchange', fsUI); D.addEventListener('webkitfullscreenchange', fsUI);
btn('fsT', toggleFS);
addEventListener('keydown', e => { if (fsOk && (e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) toggleFS(); });

btn('mathB', () => openMath()); btn('aboutMathB', () => openMath()); btn('mathX', closeMath);
$('mathNav').addEventListener('change', e => mathGo(e.target.value));
$('mathNav').addEventListener('click', e => e.stopPropagation());
$('math').addEventListener('click', e => { e.stopPropagation(); const g = e.target.closest('[data-m]');
  if (g) mathGo(g.dataset.m); else if (e.target.id === 'math') closeMath(); });

$('title').addEventListener('click', e => e.stopPropagation());
setTimeout(() => $('rot').classList.add('off'), 6000);
// 人物介紹（手動切換，不自動輪播）
const AGE_CAP = { winkel_1813: ['Göttingen, 1813 · a student of twenty', '1813 年，哥廷根 · 二十歲的學生'], winkel_1821: ['1821 · lieutenant of artillery, on the survey', '1821 年 · 砲兵中尉，加入測量隊'], winkel_1860: ['1860 · a retired major of sixty-seven', '1860 年 · 六十七歲的退役少校'] };
let pIdx = 0, wAge = 'winkel_1821';
function showPerson(i) { pIdx = (i + 2) % 2; document.querySelectorAll('.person').forEach((el, j) => el.classList.toggle('on', j === pIdx));
  document.querySelectorAll('.tabs button').forEach((b, j) => b.setAttribute('aria-selected', j === pIdx)); $('pPos').textContent = (pIdx + 1) + ' / 2'; document.querySelector('#people .glass').scrollTop = 0; }
function setAge(a) { wAge = a; $('wImg').src = RELIEF_IMG(a); document.querySelectorAll('.ages button').forEach(b => b.setAttribute('aria-pressed', b.dataset.a === a));
  $('wCap').innerHTML = `<span class="en-only">${AGE_CAP[a][0]}</span><span class="zh-only">${AGE_CAP[a][1]}</span>`; }
const RELIEF_IMG = n => window.__RELIEF[n].img;
function openPeople(i) { if (playing) togglePlay(); if (!$('gImg').src) $('gImg').src = RELIEF_IMG('gauss_1821'); setAge(wAge); showPerson(i || 0); closeAbout();
  $('people').classList.add('on'); $('people').setAttribute('aria-hidden', 'false'); setTimeout(() => $('peopleX').focus(), 50); }
function closePeople() { $('people').classList.remove('on'); $('people').setAttribute('aria-hidden', 'true'); }
btn('peopleT', () => openPeople(pIdx)); btn('peopleX', closePeople);
btn('pPrev', () => showPerson(pIdx - 1)); btn('pNext', () => showPerson(pIdx + 1));
document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); showPerson(+b.dataset.p); }));
document.querySelectorAll('.ages button').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); setAge(b.dataset.a); }));
$('people').addEventListener('click', e => { e.stopPropagation(); if (e.target.id === 'people') closePeople(); });
$('play').onclick = e => { e.stopPropagation(); togglePlay(); };
$('nextB').onclick = e => { e.stopPropagation(); next(); };
$('prevB').onclick = e => { e.stopPropagation(); prev(); };
$('menu').onclick = e => { e.stopPropagation(); $('outline').classList.toggle('on'); };
$('lang').onclick = e => { e.stopPropagation(); lang = lang === 'en' ? 'zh' : 'en'; ui(); };
$('outline').innerHTML = '<ol>' + BEATS.map((b, j) => `<li data-j="${j}" class="k-${b.kind}">${b.label}<span>${b.zl}</span></li>`).join('') + '</ol>';
$('outline').onclick = e => { const li = e.target.closest('li'); if (li) { started = true; $('hint').classList.add('off'); go(+li.dataset.j); $('outline').classList.remove('on'); } e.stopPropagation(); };
['card', 'recap', 'end'].forEach(id => $(id).addEventListener('click', e => { if (!e.target.closest('button')) next(); }));

// ---------- 載入 ----------
const params = new URLSearchParams(location.search);
const AT = params.get('at'); if (params.get('lang') === 'zh') lang = 'zh';
async function boot() {
  try { await document.fonts.ready; } catch (e) { }
  const step = () => new Promise(r => setTimeout(r, 0));
  PARCH_PAGE = parchment(PW, PH, 3); await step();
  rightBaseTex = drawRightBase(); setMap(rightPageMat, rightBaseTex); setMap(leafFrontMat, rightBaseTex);
  coverTex = drawCover(); coverTex.center.set(.5, .5); coverTex.rotation = Math.PI; setMap(coverMat, coverTex);
  mapBg = parchment(MAPW, MAPH, 11, [231, 214, 174]);
  globeTex = (() => { const [c, g] = cv(1024, 512); g.drawImage(parchment(1024, 512, 17, [228, 211, 168], false), 0, 0);
    g.strokeStyle = INK2; g.lineWidth = 2; for (let i = 0; i <= 12; i++) { g.beginPath(); g.moveTo(i * 1024 / 12, 0); g.lineTo(i * 1024 / 12, 512); g.stroke(); }
    for (let j = 1; j < 6; j++) { g.beginPath(); g.moveTo(0, j * 512 / 6); g.lineTo(1024, j * 512 / 6); g.stroke(); }
    g.fillStyle = 'rgba(140,40,25,.25)'; g.fillRect(256, 0, 256, 256); g.strokeStyle = 'rgba(140,40,25,.95)'; g.lineWidth = 8; g.strokeRect(256, 3, 256, 253);
    g.fillStyle = INK; g.font = `italic 40px ${FONT}`; g.fillText('90°', 270, 240); g.fillText('90°', 440, 240); g.fillText('90°', 360, 50); return toTex(c); })();
  // 桌上的信與羽毛筆
  const letterTex = (() => { const [c, g] = cv(512, 360); g.drawImage(parchment(512, 360, 41, [232, 220, 188]), 0, 0); g.strokeStyle = INK2; g.lineWidth = 2; for (let y = 70; y < 330; y += 26) { g.beginPath(); g.moveTo(50, y); for (let x = 50; x < 460; x += 12) g.lineTo(x, y + Math.sin(x * .3 + y) * 2); g.stroke(); }
    g.font = `italic 30px ${FONT}`; g.fillStyle = INK; g.fillText('Göttingen, 1831', 280, 44); return toTex(c); })();
  letter = new THREE.Mesh(new THREE.PlaneGeometry(.62, .44), std({ map: letterTex })); letter.receiveShadow = true; letter.rotation.set(-Math.PI / 2, 0, .25); letter.position.set(1.7, .002, -.05); props.add(letter);

  await RELIEF.init(); buildDesk(); buildMarkers();
  CH.forEach(c => { ribbonTex[c.id] = drawRibbon(c.banner); });
  await Promise.all(Object.keys(IMG).map(key => new Promise(res => { const im = new Image(); im.onload = () => { plateImg[key] = im; res(); }; im.src = IMG[key]; })));
  const h = /#(\d+)/.exec(location.hash); const start = h ? clamp(+h[1], 0, BEATS.length - 1) : 0;
  if (start > 0) { for (let j = 0; j < start; j++) if (BEATS[j].kind === 'chapter') shownCh = BEATS[j].ch; started = true; $('hint').classList.add('off'); }
  go(start);
  if (AT !== null) { started = true; $('hint').classList.add('off'); }
  $('loader').classList.add('off');
  if (params.has('math')) openMath(params.get('math'));
  requestAnimationFrame(loop);
}
const clock = new THREE.Clock(); let time = 0;
function loop() {
  if (window.__helioOn) { clock.getDelta(); requestAnimationFrame(loop); return; }
  const dt = Math.min(clock.getDelta(), .05); time += dt;
  const B = BEATS[beat];
  beatT = AT !== null ? +AT : beatT + dt;
  if (playing && beatT > B.dur && beat < BEATS.length - 1) go(beat + 1);
  const t = beatT;
  let p, l;
  if (B.kind === 'chapter' || B.kind === 'recap' || B.kind === 'gate') [p, l] = CAM.chapter(Math.min(t, 20), B.kind === 'chapter' ? B.ch : shownCh);
  else if (B.kind === 'card') [p, l] = shownCh >= 0 ? CAM.chapter(20, shownCh) : CAM.title(9);
  else [p, l] = CAM[B.kind](t);
  const m = camFrom ? E.io3(clamp(beatT / 2.2)) : 1;
  if (m < 1) { camera.position.lerpVectors(camFrom[0], p, m); curLook.lerpVectors(camFrom[1], l, m); } else { camera.position.copy(p); curLook.copy(l); }
  camera.lookAt(curLook);
  apply(B, t, time);
  updateSub(B, t);
  if (B.kind === 'end') { $('end1').classList.toggle('on', t > .8); $('end2').classList.toggle('on', t > 3.2); $('endCta').classList.toggle('on', t > 5.5); } else $('endCta').classList.remove('on');
  $('bar').style.width = (100 * clamp(beatT / B.dur)) + '%';
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
boot();
