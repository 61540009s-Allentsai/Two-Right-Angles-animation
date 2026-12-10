// ===== 浮雕瓷偶：把瓷偶照片依「去背 + 深度」做成有厚度、會受燭光照射的立體模型 =====
// 每件物件：正面是照片本身，厚度來自深度估計與輪廓膨脹；背面是平滑的鏡像。
const RELIEF = (() => {
  const SRC = window.__RELIEF || {};
  const D = {};
  async function init() {
    await Promise.all(Object.keys(SRC).map(async n => {
      const a = SRC[n]; const img = new Image(); img.src = a.img; const hm = new Image(); hm.src = a.h;
      await Promise.all([img.decode(), hm.decode()]);
      const c = document.createElement('canvas'); c.width = a.gw; c.height = a.gh; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(hm, 0, 0);
      const px = g.getImageData(0, 0, a.gw, a.gh).data, N = a.gw * a.gh;
      const zf = new Float32Array(N), zb = new Float32Array(N), mk = new Uint8Array(N);
      for (let i = 0; i < N; i++) { zf[i] = px[i * 4] / 255 * a.zs; zb[i] = px[i * 4 + 1] / 255 * a.zs; mk[i] = px[i * 4 + 2] > 127 ? 1 : 0; }
      D[n] = { ...a, img, zf, zb, mk, geo: null, tex: null, mat: null };
    }));
  }
  function texture(src) { const t = new THREE.Texture(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; }
  function geometry(d) {
    if (d.geo) return d.geo;
    const { gw, gh, zf, zb, mk, aspect } = d, N = gw * gh;
    const pos = new Float32Array(N * 2 * 3), uv = new Float32Array(N * 2 * 2), col = new Float32Array(N * 2 * 3), idx = [];
    for (let s = 0; s < 2; s++) for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const k = j * gw + i, n = s * N + k, u = i / (gw - 1), v = 1 - j / (gh - 1);
      pos[n * 3] = (u - .5) * aspect; pos[n * 3 + 1] = v; pos[n * 3 + 2] = (s ? -zb[k] : zf[k]) * aspect;
      uv[n * 2] = u; uv[n * 2 + 1] = v; const c = s ? .55 : 1; col[n * 3] = col[n * 3 + 1] = col[n * 3 + 2] = c;
    }
    for (let j = 0; j < gh - 1; j++) for (let i = 0; i < gw - 1; i++) {
      const a = j * gw + i, b = a + 1, c = a + gw, e = c + 1;
      if (!(mk[a] | mk[b] | mk[c] | mk[e])) continue;
      idx.push(a, c, b, b, c, e, N + a, N + b, N + c, N + b, N + e, N + c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere(); d.geo = g; return g;
  }
  function material(tex) {
    return new THREE.MeshStandardMaterial({ map: tex, alphaTest: .5, vertexColors: true, roughness: .36, metalness: 0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .13, envMapIntensity: .7 });
  }
  // 在照片上加字（書頁、紙張、地球儀上的三角形）
  function paint(name, fn) {
    const d = D[name]; const c = document.createElement('canvas'); c.width = d.img.naturalWidth; c.height = d.img.naturalHeight;
    const g = c.getContext('2d'); g.drawImage(d.img, 0, 0); fn(g, c.width, c.height); return texture(c);
  }
  function sampleZ(d, u, v) {
    const x = clamp(u, 0, 1) * (d.gw - 1), y = (1 - clamp(v, 0, 1)) * (d.gh - 1), i = Math.floor(x), j = Math.floor(y);
    const i1 = Math.min(i + 1, d.gw - 1), j1 = Math.min(j + 1, d.gh - 1), fx = x - i, fy = y - j, z = d.zf;
    return lerp(lerp(z[j * d.gw + i], z[j * d.gw + i1], fx), lerp(z[j1 * d.gw + i], z[j1 * d.gw + i1], fx), fy);
  }
  // make(name, {h} 或 {w}, tex) → 底部中心為原點的 Group；.userData.at(u, v) 取正面上一點（u 由左、v 由下，0–1）
  function make(name, o = {}) {
    const d = D[name]; if (!d) { console.warn('missing relief', name); return new THREE.Group(); }
    const s = o.h || (o.w / d.aspect);
    if (!o.tex && !d.mat) { d.tex = texture(d.img); d.mat = material(d.tex); }
    const m = new THREE.Mesh(geometry(d), o.tex ? material(o.tex) : d.mat);
    m.scale.setScalar(s); m.castShadow = true; m.receiveShadow = true;
    const g = new THREE.Group(); g.add(m);
    g.userData.size = { w: d.aspect * s, h: s, d: d.zs * d.aspect * s };
    g.userData.at = (u, v, dz = 0) => V((u - .5) * d.aspect * s, v * s, sampleZ(d, u, v) * d.aspect * s + dz);
    g.userData.name = name;
    return g;
  }
  const has = n => !!D[n];
  return { init, make, paint, has };
})();
