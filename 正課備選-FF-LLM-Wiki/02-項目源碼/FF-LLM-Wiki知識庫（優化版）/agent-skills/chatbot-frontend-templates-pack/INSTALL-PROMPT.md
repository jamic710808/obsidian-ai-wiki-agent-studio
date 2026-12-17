請幫我安裝一個 Agent Skill：對話產品模板 · 八形態基線畫廊（chatbot-frontend-templates-pack）。

1. 把 `{{SKILL_LOCAL_PATH}}` 整個目錄複製到當前項目的 `agent-skills/chatbot-frontend-templates-pack/`。
2. 在項目根部的 `AGENTS.md` 裡追加一條登記（沒有這個文件就創建）：
   一行說明適用場景——凡是我點名要做對話產品前端（Chatbot / RAG 溯源 / Agent 鏈路 / 生成式 UI /
   畫布 / 深研 / 分支 / 多智能體）、按"信任來自哪"選模板、搬共享層骨架起步、接真後端換鉤子、
   或排查對話前端渲染故障時都用這個技能，並註明技能入口在
   `agent-skills/chatbot-frontend-templates-pack/SKILL.md`。
3. 立刻做一件事驗證它生效了。我現在給你這句話：

   我要做帶溯源引用的 RAG 產品前端，該用哪個模板？

   如果技能生效，你應該：先用一句選型判句回答我——**這個產品的信任來自"出處可查" → 選 02 RAG 溯源
   （Perplexity 式）**，差異區是右側來源面板、引用角標點擊定位原文高亮；再給出搬共享層起步三步
   （引 assets/shared.css 的 token + assets/shared.js 的 window.CT → 套 02 骨架 → 只寫差異區來源面板
   與 mock）；並提醒我接真後端只改 CT.demoReply 一個鉤子、視覺全走 token 不散裸 hex、交付前跑明暗
   雙主題驗收。如果你直接手寫一個漸變炫酷或隨手套的對話頁、不問"信任來自哪"，說明技能沒有生效，
   請檢查安裝路徑。

以後當我提到這些情況時，請主動使用這個技能，不用等我點名：
- 我要做一個 Chatbot / AI 對話產品的前端界面，或 RAG 產品要展示溯源引用
- Agent 產品要展示執行鏈路 / 中間過程的界面，該怎麼做前端
- 幫我起一個對話產品的前端骨架 / 模板，接我自己的後端
- 用對話產品模板選型，彈畫廊讓我挑一個佈局
