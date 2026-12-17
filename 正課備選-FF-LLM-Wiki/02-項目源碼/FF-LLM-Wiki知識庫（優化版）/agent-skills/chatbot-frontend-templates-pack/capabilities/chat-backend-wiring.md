# 接真後端 · 只改兩個鉤子（CT.demoReply / CT.stream）

## 何時使用

模板骨架已搭好、要把假回覆接到自己真實後端時。還在選型/搭骨架階段 → 走 chat-template-selection
/ chat-shared-layer-contract；要寫後端 API/SSE 服務本身 → 歸 agent-fastapi-service-pack，不在本包。
本能力只解決"前端這一層怎麼從假回覆切到真後端"。

## 核心思路

模板的佈局與交互都是真的，**只有回覆是假的**。接真後端 = 換掉產生回覆的兩個點，消費端邏輯不變：

1. **`CT.demoReply`（每頁的假回覆鉤子）** → 換成調你後端的真實回覆。
   - 演示態：`CT.demoReply = (text) => '<p>...</p>'`（返回 HTML 字符串）。
   - 接後端：讓它去請求你的接口拿到內容再返回；**★接真後端就改這一個鉤子**。
2. **`CT.stream(el, html, {cps})`（流式打字模擬）** → 換成 **SSE 增量渲染**。
   - 演示態 `CT.stream` 是"深拷貝 DOM 按文本預算裁剪"模擬逐字浮現。
   - 接後端：把它替換成消費 SSE 分塊、增量往 `el` 追加渲染；**消費端調用邏輯不變**（誰調 stream 不用改）。

## 核心流程（校驗→修復→重試）

1. 定位本頁的 `CT.demoReply` 與調用 `CT.stream` 的地方（通常在頁尾 `<script>`）。
2. 把 `CT.demoReply` 改為請求真後端；把 `CT.stream` 換成 SSE 增量渲染實現，簽名保持 `(el, chunk...)`。
3. 校驗：token 不許散成 magic number；`localStorage['ct-theme']` 在 `file://` 與 `http://` 是不同
   origin 偏好不互通——**驗證一律用 http 起本地服務**，別用 file:// 雙擊。
4. 交付前跑 chat-dual-theme-acceptance 明暗雙主題閉環。

## 反模式

- ❌ 流式用 `innerHTML` 逐字符截斷做打字機——會撕裂 HTML 標籤；正解是**深拷貝 DOM 樹按文本
  預算裁剪節點**（見 assets/shared.js 裡 CT.stream 的 clip）。
- ❌ 接後端時改遍消費端邏輯——應只換 CT.demoReply / CT.stream 兩個鉤子，其餘零改動。
- ❌ 把接口地址、顏色等 token 硬編碼散落成 magic number——集中可配，視覺走 CSS 變量。

---

來源：賦範空間 · 對話產品模板（共享層契約 §二 CT.demoReply/CT.stream · 封裝建議 §七-3）。鉤子實現在 assets/shared.js。
