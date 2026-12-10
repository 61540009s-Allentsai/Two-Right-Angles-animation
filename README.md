# Two Right Angles — 故事簡介 3D 立體書（瓷偶版）

高斯數學史小說《Two Right Angles》的故事簡介動畫：燭光書桌上的立體書、瓷偶角色、每章一幅背景。

**線上觀看：** https://61540009s-allentsai.github.io/Two-Right-Angles-animation/

- `index.html`：完整動畫（單一離線檔，three.js 與所有圖片都已內嵌，可直接下載用瀏覽器開）。按 `L` 切換 English / 中文。
- `故事簡介_Two_Right_Angles_3D立體書_瓷偶版.html`：同一份檔案的原始檔名。
- `source/`：產生動畫的原始碼
  - `app.js`（場景與分鏡）、`data.js`（章節文字）、`models.js`、`paint.js`、`relief.js`（瓷偶 2.5D 浮雕）
  - `assets/`：瓷偶與道具圖（`*_h.png` 為深度圖），`img/`：各章背景與插圖
  - `template.html` + `assemble.py`：把以上內容組成單一 HTML；`scripts/`：去背、深度圖等前處理
