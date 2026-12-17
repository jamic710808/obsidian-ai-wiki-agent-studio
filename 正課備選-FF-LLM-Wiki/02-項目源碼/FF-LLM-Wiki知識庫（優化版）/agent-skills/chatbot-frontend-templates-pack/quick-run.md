# Quick Run · 30 秒見效

## 演示任務

複製給你的 Agent：

```
我要做帶溯源引用的 RAG 產品前端，該用哪個模板？
```

## 你應該看到

- Agent 用一句選型判句回答：**這個產品的信任來自"出處可查" → 選 02 RAG 溯源（Perplexity 式）**，
  差異區是右側來源面板、引用角標點擊定位原文高亮。
- 它給出**搬共享層起步三步**：引 `assets/shared.css`（token）+ `assets/shared.js`（window.CT）→
  套 02 骨架（`.app/.sidebar/.main/.thread/.composer` + 右側 `.side-panel`）→ 只寫差異區（來源面板）
  與場景 mock。
- 它提醒你：接真後端時**只改 CT.demoReply 一個鉤子**（流式換 CT.stream 為 SSE），視覺全走 token
  不散裸 hex；交付前跑明暗雙主題驗收。

## 對照（沒裝包時的典型表現）

不裝包時，Agent 直接手寫一個對話頁：要麼套個漸變炫酷的"演示館"皮，要麼隨手給個基線佈局，
**不問"這個產品的信任來自哪"**，裸 hex 散落、按鈕點了沒反應、流式用 innerHTML 逐字截斷撕裂標籤。
你拿到的是一張一眼 demo 的頁面，而不是從八種實測形態裡按信任訴求選出的那一種產品級骨架。

## 沒生效？

1. 確認包目錄在 `.claude/skills/` 或 `agent-skills/` 下且含 SKILL.md。
2. Codex 用戶可顯式調用：`$chatbot-frontend-templates-pack`。
3. 仍有問題 → 課程平臺「FuFan Agent 控制台」提交反饋。
