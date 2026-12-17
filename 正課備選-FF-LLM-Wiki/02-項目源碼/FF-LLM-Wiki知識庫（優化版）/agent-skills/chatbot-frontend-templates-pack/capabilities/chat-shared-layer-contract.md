# 共享層契約 · 搬骨架起步（token + 骨架類名 + CT API）

## 何時使用

已經選好用哪個模板、要把這一頁對話骨架搭起來時。還沒選形態 → 先走 chat-template-selection；
要從零把整套八頁做出來、怕方向性返工 → 走 chat-build-workflow（那個講全流程，本能力只講
"共享層契約本身長什麼樣、怎麼搬"）；要接真後端換鉤子 → 走 chat-backend-wiring。

## 契約三件（新項目直接搬 assets/shared.css + assets/shared.js，不重寫）

**① 視覺 token（shared.css）**：全部視覺走 CSS 變量，`:root` 淺色 + `[data-theme="dark"]` 深色
兩套（暗色是單獨調的灰階，不是反色）。新頁只引 `shared.css`，顏色一律 `var(--x)`，**不寫裸 hex**。
精確 hex 明暗兩套見 references/visual-tokens.md。

**② 骨架類名（每頁複用，別改名）**：
```
.app > .sidebar(.sb-head .new-chat .convs .item .sb-foot)
     | .main(.topbar .crumb .model-pill / .thread-wrap > .thread / .composer .c-box textarea .send)
     [+ .side-panel(.sp-head .sp-body)  ← 02/03/08 等右側功能面板]
消息：.msg.user|.ai(.ava .who .prose .msg-actions) · details.think(思維鏈摺疊)
狀態：.empty(空態) · .pill.ok|warn|err|dim · .toast · .skel(骨架屏)
```
（05 畫布式特殊：無會話側欄，左窄對話列 + 右半屏畫布。）

**③ 交互 API（shared.js 暴露 window.CT）**：
- `CT.init()`：主題切換 + composer 發送 + 演示按鈕 toast，一鍵綁定。
- `CT.stream(el, html, {cps})`：流式打字，**深拷貝 DOM 按字符預算裁剪**（支持任意 HTML 逐字浮現）。
- `CT.demoReply = (text) => html`：每頁註冊自己的假回覆；**接真後端就改這一個鉤子**（見 chat-backend-wiring）。
- `CT.userMsg() / CT.aiMsg() / CT.toast(text)`：消息 DOM 工廠與提示。
- 主題存 `localStorage['ct-theme']`。

## 核心流程

1. 新頁 `<head>` 引 `shared.css` + Google Fonts（Instrument Sans + IBM Plex Mono，中文回落 PingFang SC）。
2. 拷基線骨架（`.app/.sidebar/.main/.thread/.composer`），**只在選定模板的差異區**寫新結構與 CSS
   （差異區樣式也走 token）。
3. 頁尾引 `shared.js`，調 `CT.init()`，註冊本頁 `CT.demoReply`，用 `CT.stream` 做入場流式。
4. 場景 mock 集中放，**換場景只改 mock 文案**，骨架與交互零改動。

## 反模式

- ❌ 每頁各寫一套樣式與消息 DOM——八頁不一致、單頁遠超 200 行；共享層先立才 200 行級。
- ❌ 視覺寫裸 hex 不走 token——深色主題必失配，且過不了 check_template_integrity.py。
- ❌ 不用 CT.stream / CT.aiMsg 而各頁自造流式與消息拼裝——重複造輪子且易撕裂標籤。

---

來源：賦範空間 · 對話產品模板（共享層契約 §二：token / 骨架類名 / window.CT API）。代碼在 assets/shared.css、assets/shared.js，原樣引用不重寫。
