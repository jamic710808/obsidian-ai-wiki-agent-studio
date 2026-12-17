# 截圖驗證閉環 · 零 error 才算交付

## 何時使用

圖譜可視化頁做完/改完後——這是本包任何接入/優化動作的**固定收尾步**。WebGL、force 仿真、bloom 這類問題只有渲染時才暴露，不跑瀏覽器不算做完。**與圖譜無關的一般網頁驗收**歸 qa 類技能。

## 核心流程

1. **先核對庫的真實 API，不憑記憶寫**：寫代碼前 WebFetch 官方 README/示例——cosmos.gl v3 的 API 和 v1/v2 完全不同，憑記憶必錯。
2. **起本地服務**：`python3 -m http.server`（file:// 也能跑，但驗證一律用 http）。
3. **Playwright 逐頁閉環**：navigate → **sleep 等動畫/仿真收斂**（force 前 2 秒是一團亂麻，別誤判佈局壞了）→ screenshot → 看圖 + `console_messages` 查錯 → 改 → 重來。
4. **交互也要點一遍**：按鈕切換、hover、雙擊各有獨立坑（矩陣排序動畫、雙曲雙擊聚焦、chord 懸停），不能只看首屏。
5. **配色順手過機檢**：改過 DOMAINS 配色的，跑 `node scripts/validate_palette.js "<hex,...>" --mode dark` 確認四項全過（詳見 kg-visual-redlines）。
6. **存真實截圖**：驗證通過的截圖存 previews/，作為畫廊首頁卡片預覽圖——比 CSS 裝飾圖強十倍，用戶一眼看到真效果。

## 三條硬驗收標準（缺一不算交付）

- [ ] **零 console error**（不是"看起來沒報錯"，是 `console_messages` 實查）。
- [ ] **截圖視覺達標**：非白屏、非過曝、佈局收斂、圖例在場、配色過 validate_palette。
- [ ] **交互點驗通過**：每個控制按鈕 + hover + 特有交互都點過一遍無異常。

## 校驗→修復→重試

任一標準不過 → 按 kg-render-troubleshooting 定位根因 → 改 → 回第 3 步重跑閉環，直到三條全綠。數值調優（bloom / 粒子數 / 點數）先保守再往上加。

## 反模式

- ❌ 只看代碼不跑瀏覽器就宣佈"完成"——WebGL/仿真類 bug 只有渲染時才暴露。
- ❌ 截圖不等收斂——force 仿真前 2 秒一團亂麻，誤判佈局壞了。
- ❌ 只驗首屏不點交互——排序切換/懸停/雙擊各有獨立坑。
- ❌ 憑記憶寫庫 API——cosmos.gl v3 與 v1/v2 完全不同，先查官方文檔。

---

來源：賦範空間 · 知識圖譜可視化星圖館（工程工作流 · Playwright 驗證閉環）。
