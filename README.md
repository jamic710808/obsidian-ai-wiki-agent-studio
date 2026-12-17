# Obsidian AI 知識庫搭建與 Agent 上下文複用（整合實戰專案）

本倉庫整合了 **Obsidian 本地 LLM Wiki 工作流**、**FF-LLM-Wiki 繁體中文優化版全端平台**、**零基礎雙影片章節互動圖解網頁**，以及兩部以 AI 配音（OpenAI `gpt-realtime-2.1` `marin` 繁體中文）與前端程式碼動畫製作的教學成片。

---

## 快速體驗

### 1. 互動式雙影片章節圖解網頁（免安裝、直接開啟）
- 開啟根目錄的 `Obsidian_AI知識庫與FF-LLM-Wiki_零基礎互動圖解_20261217.html`
- 內建 **第 0 節「雙影片分段落互動教學劇院」**：
  - **正常實拍介紹片**（43 秒，12 章節）：`FF-LLM-Wiki_介紹影片/renders/FF-LLM-Wiki_介紹影片_FINAL.mp4`
  - **手繪墨線故事動畫**（3 分 03 秒，9 章節）：`Obsidian_AI知識庫與Agent_動畫工坊/final.mp4`
- 支援點擊章節精準跳轉、單章播完自動暫停（課堂教學模式）、倍速播放，以及與下方系統架構圖、實機截圖與理解測驗聯動。

### 2. 一鍵啟動本機 FF-LLM-Wiki 全端知識庫平台
- 進入 `正課備選-FF-LLM-Wiki/02-項目源碼/FF-LLM-Wiki知識庫（優化版）/`
- 雙擊 `平台快速啟閉.bat` 選擇 `[1]` 啟動 FastAPI（`:8765`）與 `pi-ai` Node.js Sidecar（`:8766`），並自動開啟 `http://127.0.0.1:8765`。
- 系統支援 15 家模型供應商 API Key、OAuth 訂閱授權與百萬上下文（如 GPT-6 Luna 1M）PDF 知識編譯。

---

## 目錄結構

```text
.
├── Obsidian_AI知識庫與FF-LLM-Wiki_零基礎互動圖解_20261217.html  # 雙影片互動章節＋零基礎圖解網頁
├── 01-公開課課堂提示詞.md                                     # Obsidian LLM Wiki 課堂工作流與 Agent.md 規範
├── 02-Obsidian功能與插件速查.md                               # Obsidian 原生與進階檢視速查
├── FF-LLM-Wiki_介紹影片/                                      # 43 秒 1080p60 商業實拍介紹片與原始合成碼
│   ├── renders/FF-LLM-Wiki_介紹影片_FINAL.mp4
│   ├── src/composition.html
│   └── BRIEF.md / STORYBOARD.md / GENERATION_LEDGER.md / GAUNTLET_LEDGER.md
├── Obsidian_AI知識庫與Agent_動畫工坊/                          # 3 分 03 秒手繪墨線紙紋動畫與 Canvas 2D 原始碼
│   ├── final.mp4
│   ├── index.html / runtime.js / scenes.js / film.json / timeline.json
│   └── brief.md / script.md / storyboard.md / style-choice.md / review.md
└── 正課備選-FF-LLM-Wiki/                                      # FF-LLM-Wiki 繁體中文優化版全端系統
    ├── 01-項目介紹/
    └── 02-項目源碼/FF-LLM-Wiki知識庫（優化版）/
```

## 安全聲明
- `.gitignore` 已強制排除所有本機憑證保險庫（`data/ai-vault/`、`*.key`）、環境變數檔（`.env`）與大型可重算影音中間檔。
- 啟動本機平台後，請透過前端「設定 → AI 模型服務」介面自行輸入 API 金鑰或進行 OAuth 授權。
