---
name: chatbot-frontend-templates-pack
description: >
  對話產品前端、Chatbot 界面、RAG 溯源界面、Agent 執行鏈路界面、生成式 UI / 畫布 / 深度研究 /
  分支 / 多智能體八形態基線模板。注意：知識圖譜可視化歸 knowledge-graph-viz-pack、前端產品形態
  定位與存量整改歸 product-form-design-pack，均不在本包。當用戶點名做對話產品前端、按"信任來自哪"
  選模板、從零搭一套對話前端、搬共享層骨架起步、接真後端換 CT.demoReply 鉤子、守"基線模板≠演示館"
  紅線、跑明暗雙主題驗收、或排查對話前端渲染故障（彎引號截斷/流式撕裂標籤/泳道錯位）時使用。
  須由用戶顯式點名激活，不主動搶入其他前端工作流。不適用於：知識圖譜可視化（knowledge-graph-viz-pack）、
  前端產品形態體檢（product-form-design-pack）、純組件配色美化（前端設計類技能）、
  Chat 後端 API/SSE 服務開發（agent-fastapi-service-pack）。
---

# 對話產品模板 · 八形態基線畫廊

把一個對話產品需求，按"這個產品的信任來自哪"選定八模板之一作基線，搬共享層契約起步，改差異區與 mock 即得產品級骨架。本文件是入口路由：判斷當前任務屬於哪類，讀取對應能力文件執行，不要一次全讀。

## 首要教訓（置頂，先讀）

**基線模板 ≠ 演示館。** 這套模板的第一版做成了星圖館式炫酷展覽館，被推翻重做——"產品模板"和"效果演示"是兩種東西。模板要**剋制中性、像真產品**（對標 ChatGPT / Perplexity 的質感），漸變霓虹 / 粒子背景 / 裝飾堆砌只適合展示場景，不屬於這裡。本包與 knowledge-graph-viz-pack（星圖館，炫酷展示可視化）視覺定位**相對**：那個越炫越好，這個越像真產品越好。任何"做炫酷點"的訴求，先讀 chat-product-redlines 再動手。

## 觸發紀律（先讀）

本包只在用戶**顯式點名**做對話產品前端 / Chatbot 界面 / RAG 溯源界面 / Agent 鏈路界面 / 對話產品模板時激活。看到"前端""可視化"三個字不等於本包場景——**知識圖譜可視化**歸 knowledge-graph-viz-pack，**前端產品形態定位 / 存量前端體檢**歸 product-form-design-pack，**後端 API/SSE 服務**歸 agent-fastapi-service-pack。任何時候都不要在別的工作流裡主動推銷本包。

## 核心工作流（順序固定）

1. **選形態**：按"這個產品的信任來自哪"給選型判句；用戶顯式點名"用對話產品模板選型"則彈 assets/index.html 畫廊讓用戶親挑 → 見 chat-template-selection
2. **搬共享層起步**：引 shared.css（token）+ 骨架類名 + shared.js（window.CT），每頁只寫差異區 → 見 chat-shared-layer-contract
3. **逐頁建**（從零一整套時）：三決策先鎖 → index 先行 → 共享層先立 → 逐頁建 + 專業密度 mock → 見 chat-build-workflow
4. **接真後端**：只改 CT.demoReply / CT.stream 兩個鉤子，消費端邏輯不變 → 見 chat-backend-wiring
5. **守紅線 + 驗收**：改動全程守 chat-product-redlines；交付前跑 chat-dual-theme-acceptance 明暗雙主題閉環
（渲染/交互出坑 → chat-gallery-troubleshooting 按症狀定位）

## 能力地圖（按需讀取，不要一次全讀）

**選得對（決策）**
- 八形態選型（"信任來自哪"判句 + 顯式點名彈畫廊讓用戶挑）：見 [capabilities/chat-template-selection.md](capabilities/chat-template-selection.md)

**把事做對（方法）** ——三個方法能力話術級分流，別選錯門：
- **搬骨架起步**（已選好模板，要把這一頁骨架搭起來）：shared.css token + 骨架類名 + shared.js CT 契約 → 見 [capabilities/chat-shared-layer-contract.md](capabilities/chat-shared-layer-contract.md)
- **從零一整套的全流程**（三決策 → index 先行 → 逐頁建，怕方向性返工）：見 [capabilities/chat-build-workflow.md](capabilities/chat-build-workflow.md)
- **接真後端換鉤子**（模板搭好了要接自己的後端 SSE）：只改 CT.demoReply / CT.stream → 見 [capabilities/chat-backend-wiring.md](capabilities/chat-backend-wiring.md)

**不做錯事（約束）** ——改視覺 / 加交互**動手前先讀**，全程遵守：
- 產品紅線（基線模板≠演示館 · 禁含糊詞/裸 hex · 按鈕地板 · craft 底線）：見 [capabilities/chat-product-redlines.md](capabilities/chat-product-redlines.md)

**出問題能查（診斷）** ——彎引號截斷 / 流式撕裂標籤 / 泳道錯位 / 主題按鈕誤判時按症狀定位：
- 8 坑排查表 + 表外症狀通用降級：見 [capabilities/chat-gallery-troubleshooting.md](capabilities/chat-gallery-troubleshooting.md)

**知道做沒做好（驗收）** ——任務**完成後必過**：
- 明暗雙主題 Playwright 驗收閉環（長模擬等跑完再截圖）：見 [capabilities/chat-dual-theme-acceptance.md](capabilities/chat-dual-theme-acceptance.md)

## 使用原則

1. 首要教訓常在：任何"炫酷化"訴求先讀約束——基線模板要像真產品，不做演示館。
2. 共享層先立：每頁只寫差異區與 mock，視覺全走 CSS 變量 token，單頁 200 行級；裸 hex 散落不得交付。
3. 完成必過驗收：交付前跑明暗雙主題 Playwright 閉環，零 console 報錯、交互真響應、長模擬等跑完再截圖才算完。
4. 腳本執行不閱讀：Run `python3 scripts/check_template_integrity.py <頁面或目錄>` 只看結論；自身可靠性可 `--selftest` 自證。
5. 模板在 assets/：八模板 HTML + shared.css/shared.js + index 選型畫廊是可改模板，接入即複製改差異區與 mock，不從零手寫。
