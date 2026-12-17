---
name: knowledge-graph-viz-pack
description: >
  知識圖譜可視化、圖譜美化升級、星圖館、把圖譜換成酷炫可視化範式。當用戶點名要優化/美化/升級
  已有知識圖譜的前端展示、在十種可視化範式（GPU 星雲 / 輝光 3D / 鄰接矩陣 / 雙曲圓盤 / 時間演化 等）
  間選型、把項目真實圖譜數據適配進展廳模板、守住配色與發光紅線、排查白屏/過曝/發虛等渲染故障、
  或跑截圖驗證閉環時使用。觸發須由用戶顯式點名（關鍵詞：可視化 / 美化 / 優化 / 酷炫 / 星圖館），
  不主動搶入其他工作流。不適用於：構建知識圖譜、GraphRAG 索引、實體關係抽取（歸 rag-graphrag-pack）；
  編譯知識庫、raw→wiki、GBrain 建庫（歸 compiled-rag-pack）；非圖譜的普通圖表 / 儀表盤（歸前端設計類技能）。
---

# 知識圖譜可視化 · 星圖館

把項目裡"醜的"知識圖譜前端，按十種實測範式升級成深空天文臺級可視化。本文件是入口路由：判斷當前任務屬於哪類，讀取對應能力文件執行，不要一次全讀。

## 觸發紀律（先讀）

本包只在用戶**顯式點名**可視化/美化/優化/酷炫/星圖館時激活。看到"知識圖譜"三個字不等於本包場景——**構建圖譜**歸 rag-graphrag-pack，**編譯知識庫/建庫**歸 compiled-rag-pack。任何時候都不要在別的工作流裡主動推銷本包，也不要替用戶擅自決定審美。

## 核心工作流（順序固定）

1. **選範式**：默認起本地服務打開畫廊讓用戶親選（用戶已點名範式則跳過）→ 見 kg-paradigm-selection
2. **認數據源**：識別上游圖譜產物形態，映射進 data.js 契約 → 見 kg-upstream-adapters + kg-data-contract-adaptation
3. **套模板 + 守紅線**：套選定展廳模板，改配色/引庫/調發光前先過約束 → 見 kg-visual-redlines
4. **驗證閉環**：Playwright 截圖 + console 查錯，零 error 且視覺達標才算完 → 見 kg-verification-loop
（任一步出白屏/過曝/發虛 → kg-render-troubleshooting 按症狀定位）

## 能力地圖（按需讀取，不要一次全讀）

**選得對（決策）**
- 十範式選型（問題→五大家族→範式）+ 默認彈畫廊：見 [capabilities/kg-paradigm-selection.md](capabilities/kg-paradigm-selection.md)

**把事做對（方法）**
- 上游圖譜產物→data.js 適配配方（GraphRAG / GBrain / 通用邊表）：見 [capabilities/kg-upstream-adapters.md](capabilities/kg-upstream-adapters.md)
- data.js 數據契約 + 套展廳模板產出可視化：見 [capabilities/kg-data-contract-adaptation.md](capabilities/kg-data-contract-adaptation.md)

**不做錯事（約束）** ——改配色 / 引庫 / 調發光**動手前先讀**，全程遵守：
- 視覺紅線（配色必機檢 · CDN 源 · bloom 安全起點）：見 [capabilities/kg-visual-redlines.md](capabilities/kg-visual-redlines.md)

**出問題能查（診斷）** ——頁面白屏 / 過曝 / 發虛 / 隱形 / 動畫失效時按症狀定位：
- 渲染故障排查（8 條實測坑 + 症狀表外降級）：見 [capabilities/kg-render-troubleshooting.md](capabilities/kg-render-troubleshooting.md)

**知道做沒做好（驗收）** ——任務**完成後必過**：
- 截圖驗證閉環（零 console error + 視覺達標 + 交互點驗）：見 [capabilities/kg-verification-loop.md](capabilities/kg-verification-loop.md)

## 使用原則

1. 約束紅線常在：改配色/引庫/調 bloom 動手前先讀約束文件；新配色未過 `scripts/validate_palette.js` 機檢不得交付。
2. 完成必過驗收：交付前跑 Playwright 截圖閉環，零 error 且非白屏/過曝才算完；不看渲染就宣佈完成 = 沒做完。
3. 腳本執行不閱讀：Run `scripts/validate_palette.js "<hex,...>" --mode dark` 只看結論；自身可靠性可 `--selftest` 自證。
4. 數據來自真實產物：data.js 必須消費用戶項目真實圖譜，節點/邊數與源對賬；禁佔位假數據、禁散寫進 HTML。
5. 展廳模板在 assets/：十範式 HTML + data.js + shared.css 是可改模板，接入即複製改數據，不從零手寫。
