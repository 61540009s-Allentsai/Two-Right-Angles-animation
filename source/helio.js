// ===== 日光鏡頁：3D 原型（浮雕模型，可旋轉縮放）＋ 山頂操作（瞄準 Brocken、用鏡子送光） =====
const HELIO = (() => {
  const $h = id => document.getElementById(id);
  const ZH = () => document.body.classList.contains('zh');
  const T = (en, zh) => `<span class="en-only">${en}</span><span class="zh-only">${zh}</span>`;
  const D2R = Math.PI / 180;
  let R = null, ready = false, mode = 'proto', raf = 0, last = 0;

  // ---------- 共用渲染器 ----------
  function initRenderer() {
    const c = $h('hCanvas');
    R = new THREE.WebGLRenderer({ canvas: c, antialias: true });
    R.setPixelRatio(Math.min(devicePixelRatio, 2));
    R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.1;
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  }
  function size() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); [P.cam, S.cam].forEach(c => { c.aspect = w / h; c.updateProjectionMatrix(); }); }

  // ---------- 3D 原型 ----------
  const P = { scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(32, 1, .01, 50), yaw: -.25, pitch: .12, dist: 2.3, tYaw: -.25, tPitch: .12, tDist: 2.3, idle: 0, view: 'helio_side', obj: null, part: -1 };
  const VIEWS = [
    ['helio_side', 'Side', '側面'], ['helio_front', 'Front', '正面'], ['helio_back', 'Back', '背面'], ['helio_top', 'From above', '俯視'],
    ['helio_mirror_front', 'Mirror pair', '鏡十字'], ['helio_mirror_side', 'Mirror pair, side', '鏡十字側面'], ['helio_assembled', 'Assembled', '組裝全套']];
  // 部件：說明＋在哪個視角、圖上哪一點（u 由左、v 由下）
  const PARTS = [
    { en: 'Telescope', zh: '望遠鏡', view: 'helio_side', u: .2, v: .8,
      den: 'First you look through the telescope at the distant station and hold it there. In the novel: “You looked through the telescope at the distant station.”',
      dzh: '先從望遠鏡裡找到遠方的測站，並一直對準它。小說裡寫：「你從望遠鏡裡看著遠方的站點。」' },
    { en: 'Objective end and collar', zh: '物鏡與前端套環', view: 'helio_side', u: .9, v: .8,
      den: 'The mirror attachment fits on the collar at the front of the tube, so the mirrors sit right in front of the objective lens.',
      dzh: '鏡十字就裝在鏡筒前端的套環上，兩面鏡子正好在物鏡前方。' },
    { en: 'Large mirror', zh: '大鏡子（名片大小）', view: 'helio_mirror_front', u: .38, v: .66,
      den: 'About 9 × 5.5 cm, the size of a visiting card. It sends sunlight out towards the far station. The light spreads by the sun’s own width, about 0.53°, so at 100 km the bright patch is about 1 km wide.',
      dzh: '大約 9 × 5.5 公分，跟一張名片差不多。它把陽光送向遠方的測站。反射光會散開，散開的角度等於太陽看起來的寬度，約 0.53°，所以到了 100 公里外，光斑大約有 1 公里寬。' },
    { en: 'Small mirror at a right angle', zh: '垂直的小鏡子', view: 'helio_mirror_front', u: .86, v: .63,
      den: 'Set at exactly 90° to the large one. It throws a little sunlight back into the telescope, so the operator sees an image of the sun in the eyepiece. When that image sits on the target, the large mirror’s light is going exactly towards it.',
      dzh: '和大鏡子成正好 90°。它把一點陽光反射回望遠鏡，所以操作的人在目鏡裡會看到一個太陽的像。當太陽的像落在目標上，大鏡子送出去的光就正好朝向目標。' },
    { en: 'Two axes', zh: '上下與左右兩個轉軸', view: 'helio_side', u: .5, v: .5,
      den: 'The fork lets the telescope tilt up and down; the column below lets it turn left and right.',
      dzh: 'U 形叉架讓望遠鏡可以上下傾斜，下面的立柱讓它可以左右轉動。' },
    { en: 'Fine-adjustment screws', zh: '微調螺絲', view: 'helio_side', u: .4, v: .97,
      den: 'The sun crosses the sky by its own width in about two minutes, and the patch of light slides with it. So every minute or two the operator touches a screw, “a hair’s breadth”, to keep the light on the far station.',
      dzh: '太陽大約兩分鐘就移動自己的寬度，光斑也跟著滑走。所以每隔一兩分鐘就要轉一下螺絲，「只動一根頭髮那麼細的距離」，讓光一直留在遠方的測站上。' },
    { en: 'Levelling screws and base', zh: '水平螺絲與底座', view: 'helio_side', u: .14, v: .08,
      den: 'Three screws level the instrument before anything else; the small round levels show when it is true.',
      dzh: '一開始先用三顆螺絲把儀器調平，底座上的小水準器會顯示有沒有放平。' },
    { en: 'Tripod', zh: '三腳架', view: 'helio_assembled', u: .5, v: .3,
      den: 'On the summit the instrument stands on a wooden tripod over the station mark.',
      dzh: '在山頂上，儀器架在測站標記上方的木製三腳架上。' },
  ];
  const hsEls = [];
  function buildProto() {
    const s = P.scene; s.background = new THREE.Color(0x0e0a07);
    s.add(new THREE.HemisphereLight(0xfff1d6, 0x2a1d12, 1.2));
    const key = new THREE.DirectionalLight(0xffe6c0, 2.4); key.position.set(1.5, 2.5, 2.2); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); s.add(key);
    const rim = new THREE.DirectionalLight(0xbfd4ff, .8); rim.position.set(-2, 1.2, -1.5); s.add(rim);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(1.6, 64), new THREE.MeshStandardMaterial({ color: 0x2a1c12, roughness: .9 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
    $h('hViews').innerHTML = VIEWS.map(([n, en, zh]) => `<button data-v="${n}" aria-pressed="false">${T(en, zh)}</button>`).join('');
    $h('hViews').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) setView(b.dataset.v); });
    $h('hParts').innerHTML = PARTS.map((p, i) => `<li><button data-p="${i}" aria-pressed="false">${T(p.en, p.zh)}</button></li>`).join('');
    $h('hParts').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) setPart(+b.dataset.p); });
    PARTS.forEach((p, i) => { const el = document.createElement('button'); el.className = 'hs'; el.textContent = i + 1; el.setAttribute('aria-label', p.en); el.onclick = ev => { ev.stopPropagation(); setPart(i); }; $h('hProto').appendChild(el); hsEls.push(el); });
    setView('helio_side'); setPart(0, true);
  }
  function setView(n) {
    P.view = n;
    if (P.obj) P.scene.remove(P.obj);
    const tall = n === 'helio_assembled' || n === 'helio_stand' || n === 'helio_top' || n === 'helio_mirror_side';
    P.obj = RELIEF.make(n, { h: tall ? 1.15 : .8 }); P.scene.add(P.obj);
    P.tYaw = 0; P.tPitch = .1; P.tDist = tall ? 2.6 : 2.2; P.idle = 0;
    document.querySelectorAll('#hViews [data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === n));
  }
  function setPart(i, quiet) {
    P.part = i; const p = PARTS[i];
    if (!quiet && p.view !== P.view) setView(p.view);
    document.querySelectorAll('#hParts [data-p]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.p === i));
    $h('hDesc').innerHTML = T(p.den, p.dzh);
  }
  function protoFrame(dt) {
    P.idle += dt;
    if (P.idle > 4) P.tYaw = Math.sin((P.idle - 4) * .35) * .45;
    P.yaw = lerp(P.yaw, P.tYaw, 1 - Math.exp(-dt * 6)); P.pitch = lerp(P.pitch, P.tPitch, 1 - Math.exp(-dt * 6)); P.dist = lerp(P.dist, P.tDist, 1 - Math.exp(-dt * 6));
    const sz = P.obj.userData.size, cy = sz.h * .5;
    const narrow = innerWidth < 820, side = narrow ? 0 : -.18 * P.dist;
    const fk = Math.max(1, .78 / (innerWidth / innerHeight)), dd = P.dist * fk;
    P.cam.position.set(Math.sin(P.yaw) * Math.cos(P.pitch) * dd, cy + Math.sin(P.pitch) * dd, Math.cos(P.yaw) * Math.cos(P.pitch) * dd);
    P.cam.lookAt(0, cy - (narrow ? -.18 : 0), 0);
    P.cam.setViewOffset(innerWidth, innerHeight, narrow ? 0 : innerWidth * .14, narrow ? innerHeight * .2 : 0, innerWidth, innerHeight);
    R.render(P.scene, P.cam);
    // 部件標記：只在該視角顯示
    PARTS.forEach((p, i) => { const el = hsEls[i]; if (p.view !== P.view) { el.style.display = 'none'; return; }
      const v = P.obj.userData.at(p.u, p.v, .01).project(P.cam);
      el.style.display = v.z < 1 ? 'flex' : 'none'; el.style.left = ((v.x + 1) / 2 * innerWidth) + 'px'; el.style.top = ((1 - v.y) / 2 * innerHeight) + 'px'; el.classList.toggle('on', i === P.part); });
  }

  // ---------- 山頂操作 ----------
  // 方向：方位角 az（由北往東，度）、仰角 el（度）。Brocken 在 Inselsberg 的 N 6° E、約 105 公里。
  const B = { az: 5.7, el: .25 }, DIST = 105000, HALF = .265; // 光斑半寬（度）＝太陽視半徑
  const SUN0 = { az: 184, el: 31 }, DRIFT = { az: .22, el: -.12 }; // 太陽每分鐘的位移（度），反射光跟著同樣的量移動
  const S = { scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(55, 1, .1, 2000), yaw: 0, pitch: 4, tYaw: 2, tPitch: 4,
    t: 0, speed: 10, aim: { az: 10, el: .6 }, mir: { x: 1.8, y: -1.3 }, step: 1, onT: 0, offT: 0, held: 0, answered: false, everHit: false };
  let pano, inst, beam, beamMat, star, scopeG, patch;
  const dirV = (az, el, r = 1) => new THREE.Vector3(Math.sin(az * D2R) * Math.cos(el * D2R) * r, Math.sin(el * D2R) * r, -Math.cos(az * D2R) * Math.cos(el * D2R) * r);
  function buildSim() {
    const s = S.scene;
    // 全景：讓圖上的遠山落在 Brocken 的方向、地平線放在仰角 0
    const tex = new THREE.Texture(plateImg.bg_helio || (() => { const i = new Image(); i.src = IMG.bg_helio; return i; })());
    tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.ClampToEdgeWrapping; tex.offset.y = .0693; tex.needsUpdate = true;
    pano = new THREE.Mesh(new THREE.SphereGeometry(900, 64, 32), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, depthWrite: false }));
    pano.scale.x = -1; const uB = .5637; pano.rotation.y = (2 * Math.PI * uB + Math.PI / 2) - B.az * D2R; s.add(pano);
    s.add(new THREE.HemisphereLight(0xfff4e0, 0x55603a, 1.4));
    const sun = new THREE.DirectionalLight(0xfff0d0, 2.2); sun.position.copy(dirV(SUN0.az, SUN0.el, 10)); s.add(sun);
    inst = new THREE.Group(); s.add(inst);
    const stand = RELIEF.make('helio_stand', { h: 1.15 }); inst.add(stand);
    const body = RELIEF.make('helio_back', { h: .32 }); body.position.y = 1.13; body.rotation.y = Math.PI * .82; inst.add(body); inst.userData.body = body;
    // 反射光束：細長的發光錐
    beamMat = new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: .0, depthWrite: false, blending: THREE.AdditiveBlending });
    const g = new THREE.CylinderGeometry(.004, 4.5, 800, 16, 1, true); g.translate(0, 400, 0); g.rotateX(-Math.PI / 2);
    beam = new THREE.Mesh(g, beamMat); beam.position.set(0, 1.28, 0); s.add(beam);
    // Brocken 回應的光點
    const sc = document.createElement('canvas'); sc.width = sc.height = 128; const gg = sc.getContext('2d');
    const rg = gg.createRadialGradient(64, 64, 0, 64, 64, 64); rg.addColorStop(0, 'rgba(255,255,240,1)'); rg.addColorStop(.15, 'rgba(255,240,190,.9)'); rg.addColorStop(1, 'rgba(255,220,150,0)');
    gg.fillStyle = rg; gg.fillRect(0, 0, 128, 128);
    star = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    star.position.copy(dirV(B.az, B.el, 850)); star.scale.setScalar(26); s.add(star);
    // 反射光落在遠方的光斑（為了看得到，畫面上放大約 2.5 倍）
    const pc = document.createElement('canvas'); pc.width = pc.height = 128; const pg = pc.getContext('2d');
    const pr = pg.createRadialGradient(64, 64, 0, 64, 64, 64); pr.addColorStop(0, 'rgba(255,250,225,1)'); pr.addColorStop(.35, 'rgba(255,235,170,.85)'); pr.addColorStop(.55, 'rgba(255,215,120,.35)'); pr.addColorStop(1, 'rgba(255,200,100,0)');
    pg.fillStyle = pr; pg.fillRect(0, 0, 128, 128);
    patch = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(pc), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    patch.scale.setScalar(850 * Math.tan(HALF * D2R) * 2 * 2.5); s.add(patch);
    scopeG = $h('hScopeC').getContext('2d');
    // 控制
    const bind = (id, get, set) => { const r = $h(id); r.value = get(); r.addEventListener('input', () => set(+r.value)); };
    bind('rAz', () => S.aim.az, v => S.aim.az = v); bind('rEl', () => S.aim.el, v => S.aim.el = v);
    bind('rMx', () => S.mir.x, v => S.mir.x = v); bind('rMy', () => S.mir.y, v => S.mir.y = v);
    $h('hCtl').addEventListener('click', e => {
      const f = e.target.closest('[data-f]'); if (f) { const [id, d] = f.dataset.f.split(','); const r = $h(id); r.value = (+r.value + +d).toFixed(2); r.dispatchEvent(new Event('input')); }
      const sp = e.target.closest('[data-sp]'); if (sp) { S.speed = +sp.dataset.sp; document.querySelectorAll('#hCtl [data-sp]').forEach(b => b.setAttribute('aria-pressed', b === sp)); }
    });
    $h('hReset').onclick = resetSim;
    resetSim();
  }
  function resetSim() {
    Object.assign(S, { t: 0, step: 1, onT: 0, offT: 0, held: 0, answered: false, everHit: false });
    S.aim = { az: B.az + (Math.random() < .5 ? -1 : 1) * (3.5 + Math.random() * 2), el: .4 + Math.random() * .6 }; S.mir = { x: 1.6 + Math.random(), y: -1.0 - Math.random() * .6 };
    $h('rAz').value = S.aim.az; $h('rEl').value = S.aim.el; $h('rMx').value = S.mir.x; $h('rMy').value = S.mir.y;
    $h('hQuote').classList.remove('on');
  }
  // 光往哪裡去：鏡子設定＋太陽移動造成的漂移
  const beamDir = () => ({ az: B.az + S.mir.x + DRIFT.az * S.t / 60, el: B.el + S.mir.y + DRIFT.el * S.t / 60 });
  const angDist = (a, b) => Math.hypot((a.az - b.az) * Math.cos(b.el * D2R), a.el - b.el);
  function simFrame(dt) {
    const aimErr = angDist(S.aim, B), bd = beamDir(), off = angDist(bd, B), hit = off < HALF;
    if (S.step === 1 && aimErr < 1) { S.step = 2; S.aim.az = B.az; S.aim.el = B.el; $h('rAz').value = B.az; $h('rEl').value = B.el; }
    if (S.step >= 2) S.t += dt * S.speed;
    if (S.step >= 2 && hit) { S.onT += dt * S.speed; S.offT = 0; S.held += dt * S.speed; S.everHit = true; } else if (S.speed) { S.onT = 0; S.offT += dt * S.speed; }
    if (S.onT > 20 && !S.answered) { S.answered = true; S.step = 3; $h('hQuote').innerHTML = T('“And then, a little after three in the afternoon, at the very edge of the world, a star came out.” — Chapter II', '「然後，下午三點過後不久，在世界最邊緣的地方，一顆星亮了起來。」—— 第二章'); $h('hQuote').classList.add('on'); setTimeout(() => $h('hQuote').classList.remove('on'), 7000); }
    const answering = S.answered && S.offT < 20;
    // UI 文字
    $h('gMir').classList.toggle('dim', S.step < 2);
    const stepTxt = [, T('STEP 1 · AIM', '第一步 · 瞄準'), T('STEP 2 · CATCH THE SUN', '第二步 · 接住太陽'), T('STEP 3 · KEEP IT THERE', '第三步 · 守住光')][S.step];
    if ($h('hStep').dataset.s != S.step) { $h('hStep').innerHTML = stepTxt; $h('hStep').dataset.s = S.step; }
    let msg;
    if (S.step === 1) msg = T('The Brocken is 105 km away, a faint hump on the horizon. Turn the telescope to the bearing you were given, N 6° E, until its summit sits in the cross-hairs. The ▼ marks it on the horizon; in the telescope view, follow the red arrow.', 'Brocken 在 105 公里外，只是地平線上淡淡的一個山影。把望遠鏡轉到給你的方位 N 6° E，讓它的山頂落在十字線中央。畫面上的 ▼ 標出它在地平線上的位置；望遠鏡畫面裡就跟著紅色箭頭轉。');
    else if (!hit) msg = S.everHit ? T('The sun has moved and the light has slid off the Brocken. Touch the mirror again, a hair’s breadth.', '太陽移動了，光從 Brocken 滑開。再碰一下鏡子，只動一根頭髮那麼細的距離。') : T('Now turn the mirror to move the light patch (the image of the sun) onto the Brocken in the telescope view. When it is out of view, the gold arrow shows which way it is.', '現在轉動鏡子，在望遠鏡畫面裡把「光斑」（也就是太陽的像）移到 Brocken 上。光斑不在視野裡時，金色箭頭會告訴你它在哪個方向。');
    else msg = answering ? T('The Brocken has seen you and answers. Keep nudging the mirror so the light patch stays on it as the sun moves.', 'Brocken 看到你了，正在回應。太陽在移動，記得微調鏡子，讓光斑一直蓋住它。') : T('The light is on the Brocken. Hold it there; the man on the far summit must be standing inside the patch.', '光已經照到 Brocken。守住它，對面山頂上的人必須站在光斑裡。');
    if ($h('hMsg').dataset.m !== msg) { $h('hMsg').innerHTML = msg; $h('hMsg').dataset.m = msg; }
    const km = Math.tan(off * D2R) * DIST / 1000;
    $h('hMeter').innerHTML = S.step < 2 ? T(`Telescope bearing N ${S.aim.az.toFixed(2)}° E · ${aimErr.toFixed(2)}° from the Brocken`, `望遠鏡方位 N ${S.aim.az.toFixed(2)}° E · 離 Brocken 還差 ${aimErr.toFixed(2)}°`)
      : T(`Centre of the light patch: <b>${km.toFixed(2)} km</b> from the Brocken (patch ≈ 0.97 km wide) · light held ${fmt(S.held)}`, `光斑中心離 Brocken：<b>${km.toFixed(2)} 公里</b>（光斑寬約 0.97 公里）· 已守住 ${fmt(S.held)}`);
    const clk = 15 * 3600 + 4 * 60 + S.t; $h('hClock').textContent = `${Math.floor(clk / 3600)}:${String(Math.floor(clk / 60) % 60).padStart(2, '0')}:${String(Math.floor(clk) % 60).padStart(2, '0')}` + (S.speed ? '' : (document.body.classList.contains('zh') ? ' 已暫停' : ' paused'));
    $h('hScopeCap').innerHTML = T('Through the telescope (4° field)', '望遠鏡裡看到的畫面（視野 4°）');
    // 3D
    S.tYaw = lerp(S.aim.az, B.az, .2) + (innerWidth < 820 ? 3.5 : -2); S.yaw = lerp(S.yaw, S.tYaw, 1 - Math.exp(-dt * 3));
    const fw = dirV(S.yaw, 0), rt = new THREE.Vector3(-fw.z, 0, fw.x), narrow = innerWidth < 820;
    S.cam.position.copy(fw.clone().multiplyScalar(narrow ? -2.3 : -1.9)).add(rt.clone().multiplyScalar(narrow ? .25 : -.55)).setY(narrow ? 1.95 : 1.8);
    S.cam.lookAt(dirV(S.yaw, narrow ? -4 : -3.2, 100).add(new THREE.Vector3(0, 1.6, 0)));
    if (narrow && innerHeight > innerWidth) S.cam.setViewOffset(innerWidth, innerHeight, 0, innerHeight * .25, innerWidth, innerHeight); else S.cam.clearViewOffset();
    inst.userData.body.rotation.y = Math.PI * .82 - (S.aim.az - B.az) * D2R * 2;
    beam.lookAt(beam.position.clone().add(dirV(bd.az, bd.el)));
    beamMat.opacity = S.step >= 2 ? (hit ? .28 : .12) : 0;
    star.material.opacity = answering ? .75 + .25 * Math.sin(performance.now() / 70) * Math.sin(performance.now() / 113) : 0;
    { const mk = $h('hBk'), v = dirV(B.az, B.el, 850).project(S.cam), show = !answering && v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1;
      mk.style.display = show ? 'block' : 'none'; if (show) { mk.style.left = ((v.x + 1) / 2 * innerWidth) + 'px'; mk.style.top = ((1 - v.y) / 2 * innerHeight) + 'px'; } }
    patch.position.copy(dirV(bd.az, bd.el, 845)); patch.material.opacity = 0;
    { const pl = $h('hPatch'), v = patch.position.clone().project(S.cam), show = false && v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1;
      pl.style.display = show ? 'block' : 'none'; if (show) { pl.style.left = ((v.x + 1) / 2 * innerWidth) + 'px'; pl.style.top = ((1 - v.y) / 2 * innerHeight) + 'px'; } }
    R.render(S.scene, S.cam);
    drawScope(bd, hit, answering);
  }
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s) % 60).padStart(2, '0')}`;
  function drawScope(bd, hit, answering) {
    const g = scopeG, W = 360, C = W / 2, F = 4, k = W / F; // 每度幾像素
    const X = a => C + (a.az - S.aim.az) * Math.cos(S.aim.el * D2R) * k, Y = a => C - (a.el - S.aim.el) * k;
    g.save(); g.clearRect(0, 0, W, W); g.beginPath(); g.arc(C, C, C, 0, Math.PI * 2); g.clip();
    const hy = Y({ el: 0, az: S.aim.az });
    const sky = g.createLinearGradient(0, 0, 0, W); sky.addColorStop(0, '#9fb6c8'); sky.addColorStop(1, '#e6d9c2'); g.fillStyle = sky; g.fillRect(0, 0, W, W);
    // 遠方的山脊（越近越深）
    const ridge = (az, seed, amp) => Math.sin(az * 3.1 + seed) * amp + Math.sin(az * 7.3 + seed * 2) * amp * .4 + Math.sin(az * 17 + seed) * amp * .15;
    [[.02, '#a9b4bd', 1.3, .03], [-.12, '#7f8f8a', 2.1, .05], [-.35, '#5d6e5c', 3.7, .08], [-.75, '#3f4f3b', 5.2, .13]].forEach(([base, col, seed, amp]) => {
      g.beginPath(); g.moveTo(0, W);
      for (let x = 0; x <= W; x += 3) { const az = S.aim.az + (x - C) / k; let el = base + ridge(az, seed, amp);
        if (base > 0) { const dB = (az - B.az); el += .22 * Math.exp(-dB * dB / .5); }
        g.lineTo(x, Y({ el, az })); }
      g.lineTo(W, W); g.closePath(); g.fillStyle = col; g.fill(); });
    // Brocken 回應的星
    if (answering) { const bx = X(B), by = Y(B), r = 6 + 3 * Math.sin(performance.now() / 60); const sg = g.createRadialGradient(bx, by, 0, bx, by, r * 4); sg.addColorStop(0, 'rgba(255,255,245,1)'); sg.addColorStop(.25, 'rgba(255,236,170,.9)'); sg.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = sg; g.beginPath(); g.arc(bx, by, r * 4, 0, 7); g.fill(); }
    // Brocken 標記：在視野內標名字，不在視野內就在邊緣畫箭頭
    if (!answering) { const bx = X(B), by = Y({ el: B.el + .3, az: B.az }), dx = bx - C, dy = by - C, rr = Math.hypot(dx, dy);
      g.font = 'bold 22px Georgia, serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(120,20,10,.9)'; g.strokeStyle = 'rgba(255,248,230,.85)'; g.lineWidth = 3;
      if (rr < C - 34) { g.strokeText('Brocken', bx, by - 14); g.fillText('Brocken', bx, by - 14); g.beginPath(); g.moveTo(bx, by - 8); g.lineTo(bx - 6, by - 16); g.lineTo(bx + 6, by - 16); g.closePath(); g.fill(); }
      else { const ux = dx / rr, uy = dy / rr, ax = C + ux * (C - 22), ay = C + uy * (C - 22), a = Math.atan2(uy, ux);
        g.save(); g.translate(ax, ay); g.rotate(a); g.beginPath(); g.moveTo(18, 0); g.lineTo(-10, -14); g.lineTo(-10, 14); g.closePath(); g.fill(); g.restore();
        const tx = C + ux * (C - 92), ty = C + uy * (C - 92) + 7; g.strokeText('Brocken', tx, ty); g.fillText('Brocken', tx, ty); } }
    // 太陽的像（只有到第二步才看得到）
    if (S.step >= 2) { const sx = X(bd), sy = Y(bd), sr = HALF * k; const sg = g.createRadialGradient(sx, sy, sr * .2, sx, sy, sr * 1.15);
      sg.addColorStop(0, 'rgba(255,252,235,.95)'); sg.addColorStop(.85, 'rgba(255,236,170,.75)'); sg.addColorStop(1, 'rgba(255,220,140,0)'); g.fillStyle = sg; g.beginPath(); g.arc(sx, sy, sr * 1.15, 0, 7); g.fill();
      g.strokeStyle = hit ? 'rgba(120,70,0,.7)' : 'rgba(120,70,0,.35)'; g.lineWidth = 1.5; g.beginPath(); g.arc(sx, sy, sr, 0, 7); g.stroke(); }
    if (S.step >= 2) { const sx = X(bd), sy = Y(bd), dx = sx - C, dy = sy - C, rr = Math.hypot(dx, dy);
      if (rr > C - 20) { const ux = dx / rr, uy = dy / rr, ax = C + ux * (C - 22), ay = C + uy * (C - 22);
        g.fillStyle = '#d99a1e'; g.strokeStyle = 'rgba(40,20,0,.8)'; g.lineWidth = 3; g.save(); g.translate(ax, ay); g.rotate(Math.atan2(uy, ux)); g.beginPath(); g.moveTo(18, 0); g.lineTo(-10, -14); g.lineTo(-10, 14); g.closePath(); g.fill(); g.restore();
        g.font = 'bold 20px Georgia, serif'; g.textAlign = 'center'; const tx = C + ux * (C - 95), ty = C + uy * (C - 95) + 7, lb = document.body.classList.contains('zh') ? '光斑' : 'light patch'; g.strokeText(lb, tx, ty); g.fillStyle = '#ffd67a'; g.fillText(lb, tx, ty); } }
    // 十字線
    g.strokeStyle = 'rgba(20,12,6,.75)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(C, 0); g.lineTo(C, W); g.moveTo(0, C); g.lineTo(W, C); g.stroke();
    g.restore();
    g.strokeStyle = '#8a6a32'; g.lineWidth = 6; g.beginPath(); g.arc(C, C, C - 3, 0, 7); g.stroke();
  }

  // ---------- 拖曳／縮放（原型） ----------
  function bindOrbit() {
    const c = $h('hCanvas'); let down = null, pinch = 0;
    c.addEventListener('pointerdown', e => { if (mode !== 'proto') return; down = { x: e.clientX, y: e.clientY, yaw: P.tYaw, pitch: P.tPitch }; c.setPointerCapture(e.pointerId); P.idle = 0; });
    c.addEventListener('pointermove', e => { if (!down) return; P.tYaw = clamp(down.yaw - (e.clientX - down.x) * .006, -.6, .6); P.tPitch = clamp(down.pitch + (e.clientY - down.y) * .004, -.15, .5); P.idle = 0; });
    c.addEventListener('pointerup', () => down = null); c.addEventListener('pointercancel', () => down = null);
    c.addEventListener('wheel', e => { if (mode !== 'proto') return; e.preventDefault(); P.tDist = clamp(P.tDist * (1 + e.deltaY * .001), 1.1, 4); P.idle = 0; }, { passive: false });
    c.addEventListener('touchmove', e => { if (mode !== 'proto' || e.touches.length !== 2) return; const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); if (pinch) P.tDist = clamp(P.tDist * pinch / d, 1.1, 4); pinch = d; down = null; }, { passive: true });
    c.addEventListener('touchend', () => pinch = 0);
  }

  // ---------- 開關 ----------
  function setMode(m) { mode = m; $h('hProto').classList.toggle('on', m === 'proto'); $h('hSim').classList.toggle('on', m === 'sim');
    document.querySelectorAll('#helio [data-hm]').forEach(b => b.setAttribute('aria-pressed', b.dataset.hm === m)); $h('hCanvas').style.cursor = m === 'proto' ? 'grab' : 'default'; }
  function frame(now) { const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (mode === 'proto') protoFrame(dt); else simFrame(dt); raf = requestAnimationFrame(frame); }
  function open(m) {
    if (!ready) { initRenderer(); buildProto(); buildSim(); bindOrbit(); addEventListener('resize', () => R && size()); ready = true;
      document.querySelectorAll('#helio [data-hm]').forEach(b => b.onclick = e => { e.stopPropagation(); setMode(b.dataset.hm); }); }
    setMode(m || 'proto'); window.__helioOn = true; $h('helio').classList.add('on'); $h('helio').setAttribute('aria-hidden', 'false'); size(); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function close() { window.__helioOn = false; $h('helio').classList.remove('on'); $h('helio').setAttribute('aria-hidden', 'true'); cancelAnimationFrame(raf); }
  $h('helioX').onclick = e => { e.stopPropagation(); close(); };
  $h('helio').addEventListener('click', e => e.stopPropagation());
  $h('helio').addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
  $h('helio').addEventListener('touchend', e => e.stopPropagation(), { passive: true });
  return { open, close, isOpen: () => $h('helio').classList.contains('on') };
})();
document.getElementById('helioB').addEventListener('click', e => { e.stopPropagation(); if (playing) togglePlay(); HELIO.open('proto'); });
addEventListener('keydown', e => { if (HELIO.isOpen() && e.key === 'Escape') HELIO.close(); }, true);
if (/[?&]helio=(proto|sim)/.test(location.search)) { const m = /[?&]helio=(proto|sim)/.exec(location.search)[1]; const w = () => (document.getElementById('loader').classList.contains('off') ? HELIO.open(m) : setTimeout(w, 200)); w(); }
