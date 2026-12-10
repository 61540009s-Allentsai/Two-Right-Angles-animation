// ===== Two Right Angles — The Story at a Glance：18 世紀版畫風 3D 立體書 =====
// 每一格畫面只由「第幾拍、這一拍第幾秒」決定（仿 cinematic-deck）。
const IMG = window.__IMG;
const EN = '"Palatino Linotype","Book Antiqua",Palatino,"EB Garamond",Garamond,Georgia';
const ZH = '"Noto Serif TC","Source Han Serif TC","PMingLiU","MingLiU","Songti TC",serif';
const FONT = `${EN},${ZH}`;
const INK = 'rgba(48,29,14,0.94)', INK2 = 'rgba(48,29,14,0.55)', GILT = '#d9b45a';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, x) => a + (b - a) * x;
const E = {
  lin: x => x, out3: x => 1 - Math.pow(1 - x, 3),
  io3: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2,
  outBack: x => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
};
const k = (t, a, z, e = E.io3) => e(clamp((t - a) / (z - a)));
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ROMAN = n => ['', 'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii', 'xiii', 'xiv', 'xv'][n] || String(n);
// ---------- canvas 繪圖 ----------
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function toTex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function spaced(g, text, x, y, sp) { // 字距
  const chars = [...text]; const w = chars.reduce((s, ch) => s + g.measureText(ch).width, 0) + sp * (chars.length - 1);
  let cx = x - w / 2; chars.forEach(ch => { g.fillText(ch, cx + g.measureText(ch).width / 2, y); cx += g.measureText(ch).width + sp; });
}
function wrap(g, text, maxW) {
  const words = text.split(' '); const lines = []; let line = '';
  words.forEach(w => { const tst = line ? line + ' ' + w : w; if (g.measureText(tst).width > maxW && line) { lines.push(line); line = w; } else line = tst; });
  if (line) lines.push(line); return lines;
}
function flourish(g, cx, y, w, col = INK) { // 版畫式花飾線
  g.save(); g.strokeStyle = col; g.fillStyle = col;
  for (const s of [-1, 1]) {
    g.beginPath(); g.moveTo(cx + s * 22, y);
    g.bezierCurveTo(cx + s * w * .25, y - 9, cx + s * w * .38, y + 9, cx + s * w * .5, y); g.lineWidth = 2.2; g.stroke();
    g.beginPath(); g.arc(cx + s * w * .5, y, 3.5, 0, 7); g.fill();
    g.beginPath(); g.moveTo(cx + s * 40, y + 6); g.quadraticCurveTo(cx + s * 70, y + 18, cx + s * 100, y + 6); g.lineWidth = 1.2; g.stroke();
  }
  g.beginPath(); g.moveTo(cx, y - 11); g.lineTo(cx + 11, y); g.lineTo(cx, y + 11); g.lineTo(cx - 11, y); g.closePath(); g.fill();
  g.restore();
}
function frame(g, W, H, m = 44) {
  g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(m, m, W - 2 * m, H - 2 * m);
  g.lineWidth = 1.2; g.strokeRect(m + 12, m + 12, W - 2 * m - 24, H - 2 * m - 24);
  for (const [x, y] of [[m, m], [W - m, m], [m, H - m], [W - m, H - m]]) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fillStyle = INK; g.fill(); }
}
// 大三角形（迷你版，標出這一部所在的角）
const TRI = (() => { const I = [0, 0], deg = Math.PI / 180;
  const B = [Math.sin(6 * deg) * 106, -Math.cos(6 * deg) * 106], H = [Math.sin(-34.66 * deg) * 85, -Math.cos(34.66 * deg) * 85];
  return { I, B, H }; })();
const VERTEX = { P1: 'B', P2: 'H', P3: 'I' };
function miniTri(g, cx, cy, s, hl) {
  const P = n => [cx + TRI[n][0] * s, cy + TRI[n][1] * s + 50 * s * 1.0];
  g.save(); g.strokeStyle = INK2; g.lineWidth = 1.6; g.setLineDash([6, 5]);
  g.beginPath(); ['I', 'B', 'H', 'I'].forEach((n, i) => { const p = P(n); i ? g.lineTo(...p) : g.moveTo(...p); }); g.stroke(); g.setLineDash([]);
  ['I', 'B', 'H'].forEach(n => { const p = P(n); g.beginPath(); g.arc(p[0], p[1], n === hl ? 9 : 5, 0, 7); g.fillStyle = n === hl ? 'rgba(140,40,25,.95)' : INK2; g.fill(); });
  g.font = `italic 22px ${FONT}`; g.fillStyle = INK2; g.textAlign = 'center';
  const nm = { B: 'Brocken', H: 'Hohehagen', I: 'Inselsberg' }, off = { B: [0, -18], H: [-62, 6], I: [0, 30] };
  ['I', 'B', 'H'].forEach(n => { const p = P(n); g.fillStyle = n === hl ? 'rgba(120,35,20,.95)' : INK2; g.fillText(nm[n], p[0] + off[n][0], p[1] + off[n][1]); });
  g.restore();
}

// ---- 羊皮紙底（CPU 先算好一次） ----
function rngJS(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function noiseJS(seed) {
  const N = 128, P = new Float32Array(N * N), r = rngJS(seed); for (let i = 0; i < P.length; i++) P[i] = r();
  const at = (x, y) => P[((y % N + N) % N) * N + ((x % N + N) % N)];
  const n = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return lerp(lerp(at(xi, yi), at(xi + 1, yi), u), lerp(at(xi, yi + 1), at(xi + 1, yi + 1), u), v); };
  return (x, y) => n(x, y) * .5 + n(x * 2.1 + 5, y * 2.1) * .27 + n(x * 4.3, y * 4.3 + 9) * .15 + n(x * 9, y * 9) * .08;
}
function parchment(w, h, seed = 1, base = [236, 222, 188], edge = true) {
  const sw = Math.round(w / 2), sh = Math.round(h / 2); const [c, g] = cv(sw, sh); const d = g.createImageData(sw, sh); const n = noiseJS(seed), n2 = noiseJS(seed + 7), r = rngJS(seed + 3);
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
    const u = x / sw, v = y / sh; let f = .86 + .2 * n(u * 6, v * 8);
    const spot = clamp((n2(u * 18, v * 18) - .66) * 6); f *= 1 - spot * .12;
    if (edge) { const e = Math.min(u, v, 1 - u, 1 - v); f *= lerp(.72, 1, clamp(e / .07)); }
    f *= .97 + r() * .06; const i = (y * sw + x) * 4;
    d.data[i] = base[0] * f; d.data[i + 1] = base[1] * f * (1 - spot * .05); d.data[i + 2] = base[2] * f * (1 - spot * .12); d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0); const [c2, g2] = cv(w, h); g2.imageSmoothingQuality = 'high'; g2.drawImage(c, 0, 0, w, h); return c2;
}
// ---- 把插圖轉成銅版畫（棕墨排線） ----
function engrave(im, w, h) {
  const [c, g] = cv(w, h); g.drawImage(im, 0, 0, w, h); const d = g.getImageData(0, 0, w, h), a = d.data;
  const paper = [236, 221, 186], ink = [50, 30, 14]; const sm = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
  const P1 = 4.2, P2 = 4.2, P3 = 3.4;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; let L = (a[i] * .299 + a[i + 1] * .587 + a[i + 2] * .114) / 255; L = Math.pow(L, .9);
    const hl = (s, wid, P) => { const dd = Math.abs(s - Math.floor(s) - .5) * 2; const fw = 1.2 / P; return clamp((wid - dd) / fw + .5); };
    const h1 = hl((x + 1.4 * y) / 1.72 / P1, clamp((1 - L) * 1.05, 0, .92), P1);
    const h2 = hl((x - .8 * y) / 1.28 / P2, clamp((.55 - L) * 1.7, 0, .85), P2);
    const h3 = hl(y / P3, clamp((.28 - L) * 2.2, 0, .8), P3);
    const hh = Math.max(h1, h2, h3) * .85; const t = sm(.04, .96, L);
    for (let ch = 0; ch < 3; ch++) { const eng = paper[ch] + (ink[ch] - paper[ch]) * hh; const sep = ink[ch] + (paper[ch] - ink[ch]) * t; a[i + ch] = eng * .58 + sep * .42; }
  }
  g.putImageData(d, 0, 0); return c;
}
const PW = 1024, PH = 1434;
let PARCH_PAGE = null;
function drawLeft(ch, i, im) {
  const [c, g] = cv(PW, PH); const W = PW, H = PH;
  g.drawImage(PARCH_PAGE, 0, 0); frame(g, W, H);
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const P = PARTS[ch.part];
  g.font = `600 30px ${FONT}`; spaced(g, P.en, W / 2, 160, 7);
  g.font = `28px ${FONT}`; g.fillStyle = INK2; g.fillText(P.zh + (P.angle ? '　·　' + P.angle : ''), W / 2, 205);
  flourish(g, W / 2, 245, 360);
  g.fillStyle = INK; g.font = `600 44px ${FONT}`; spaced(g, ch.no, W / 2, 320, 12);
  g.font = `italic 78px ${FONT}`; const lines = wrap(g, ch.title, 820);
  let y = 410; lines.forEach(l => { g.fillText(l, W / 2, y); y += 86; });
  g.font = `600 48px ${ZH}`; g.fillText(ch.zhNo + '　' + ch.zhTitle, W / 2, y + 2); y += 62;
  g.font = `italic 32px ${FONT}`; g.fillStyle = INK2; const wl = wrap(g, ch.when, 840); wl.forEach(l => { g.fillText(l, W / 2, y); y += 40; });
  g.font = `28px ${ZH}`; g.fillText(ch.zhWhen, W / 2, y + 4); y += 40;
  // 銅版插圖
  const top = y + 24, bottom = 1320; const asp = im.width / im.height;
  let ih = bottom - top, iw = ih * asp; if (iw > 840) { iw = 840; ih = iw / asp; }
  const ix = (W - iw) / 2, iy = top + (bottom - top - ih) / 2;
  g.drawImage(engrave(im, Math.round(iw), Math.round(ih)), ix, iy);
  g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(ix - 6, iy - 6, iw + 12, ih + 12); g.lineWidth = 1; g.strokeRect(ix - 14, iy - 14, iw + 28, ih + 28);
  g.fillStyle = INK2; g.font = `italic 28px ${FONT}`; g.fillText(ROMAN(i + 1), W / 2, 1378);
  return toTex(c);
}
function drawRightBase() {
  const [c, g] = cv(PW, PH); g.drawImage(PARCH_PAGE, 0, 0); frame(g, 1024, 1434);
  g.fillStyle = INK2; g.textAlign = 'center'; g.font = `italic 30px ${FONT}`; g.fillText('Two Right Angles', 512, 1360);
  return toTex(c);
}
function drawCover() {
  const [c, g] = cv(768, 1075); g.drawImage(parchment(768, 1075, 21, [92, 36, 24], false), 0, 0); const s = 768 / 1024; g.scale(s, s); const W = 1024, H = 1434;
  g.strokeStyle = GILT; g.fillStyle = GILT; g.lineWidth = 5; g.strokeRect(60, 60, W - 120, H - 120); g.lineWidth = 2; g.strokeRect(84, 84, W - 168, H - 168);
  for (const [x, y] of [[60, 60], [W - 60, 60], [60, H - 60], [W - 60, H - 60]]) { g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); }
  g.textAlign = 'center'; g.font = `600 60px ${FONT}`; spaced(g, 'TWO', W / 2, 480, 26); spaced(g, 'RIGHT ANGLES', W / 2, 570, 18);
  flourish(g, W / 2, 640, 420, GILT);
  g.font = `italic 46px ${FONT}`; g.fillText('Fourteen Seconds of Doubt', W / 2, 730);
  // 封面中央的三角形
  g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2, 860); g.lineTo(W / 2 + 120, 1060); g.lineTo(W / 2 - 120, 1060); g.closePath(); g.stroke();
  g.font = `italic 30px ${FONT}`; g.fillText('MDCCCXXI – MDCCCXXIII', W / 2, 1160);
  return toTex(c);
}
function drawRibbon(text) {
  const [c, g] = cv(1024, 170); const w = 1024, h = 170;
  g.font = `italic 600 54px ${FONT}`; const tw = Math.min(800, g.measureText(text).width + 90);
  const x0 = (w - tw) / 2, x1 = x0 + tw, y0 = 34, y1 = 120;
  // 兩端燕尾
  g.fillStyle = '#c9b48a';
  for (const s of [-1, 1]) { const xa = s < 0 ? x0 : x1; g.beginPath(); g.moveTo(xa, y0 + 18); g.lineTo(xa + s * 95, y0 + 18); g.lineTo(xa + s * 60, (y0 + y1) / 2 + 18); g.lineTo(xa + s * 95, y1 + 18); g.lineTo(xa, y1 + 18); g.closePath(); g.fill(); g.strokeStyle = INK2; g.lineWidth = 2; g.stroke(); }
  const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#efe2c2'); gr.addColorStop(.5, '#f6ecd2'); gr.addColorStop(1, '#dccaa0');
  g.fillStyle = gr; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(w / 2, y0 - 16, x1, y0); g.lineTo(x1, y1); g.quadraticCurveTo(w / 2, y1 - 16, x0, y1); g.closePath(); g.fill();
  g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, (y0 + y1) / 2 - 4, tw - 60);
  return toTex(c);
}
