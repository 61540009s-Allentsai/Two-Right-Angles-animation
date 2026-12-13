# Two Right Angles — 故事簡介 3D 立體書（瓷偶版）

高斯數學史小說《Two Right Angles》的故事簡介動畫：燭光書桌上的立體書、瓷偶角色、每章一幅背景。

**線上觀看：** https://61540009s-allentsai.github.io/Two-Right-Angles-animation/

- `index.html`：讀者版網站（單一檔案，three.js 與動畫圖片都已內嵌）。入口有五個選項：小說簡介、試讀預覽（序章＋第一章，中英對照）、數學背景（七篇科普短文，中文）、情節介紹（3D 立體書動畫）、日光鏡 Heliotrope（3D 原型＋山頂操作）。按 `L` 切換 English / 中文。
- `math/`：「數學背景」的 49 張配圖（捲到才載入，要和 `index.html` 放在一起）。
- `og.jpg`：分享連結時的預覽圖。
- `故事簡介_Two_Right_Angles_3D立體書_瓷偶版.html`：最早只有動畫的版本，保留做紀錄。
- `source/`：產生動畫的原始碼
  - `app.js`（場景與分鏡）、`data.js`（章節文字）、`models.js`、`paint.js`、`relief.js`（瓷偶 2.5D 浮雕）
  - `assets/`：瓷偶與道具圖（`*_h.png` 為深度圖），`img/`：各章背景與插圖
  - `template.html` + `assemble.py`：把以上內容組成單一 HTML；`scripts/`：去背、深度圖等前處理

## 讀者版的建置

`source/scripts/build.py` 把 `template.html`、`app.js`、`helio.js`、`sample.json`、`math_body.html`、`katex_inline.css` 組成 `index.html`，動畫圖片沿用舊版 `index.html` 裡已內嵌的那一份。`source/scripts/math_build.py` 把科普文章的 markdown（`source/math_kepu.md`）轉成 `math_body.html`，公式用 KaTeX 預先排版。
