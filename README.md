<p align="center">
  <img src="docs/readme-assets/hero-banner.jpg" alt="Obsidian AI 知識庫 × FF-LLM-Wiki 視覺主橫幅" width="100%" />
</p>

<h1 align="center">Obsidian AI 知識庫搭建 × FF-LLM-Wiki 知識庫與 Agent 上下文複用</h1>

<p align="center">
  <strong>讓每份散落的文件，都變成可核對原文出處的 AI 長期記憶大腦</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/介面語系-繁體中文%20zh--TW-2563EB?style=flat-square" alt="繁體中文介面" />
  <img src="https://img.shields.io/badge/前端-React%2019%20%2B%20TypeScript%20%2B%20WebGL%203D-0EA5E9?style=flat-square" alt="React 19" />
  <img src="https://img.shields.io/badge/後端-FastAPI%20%2B%20SQLite%20FTS5%20%2B%20Graph--FTS5-059669?style=flat-square" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Agent%20橋接-唯讀%20MCP%20%2B%20Obsidian%20Vault%20匯出-7C3AED?style=flat-square" alt="MCP 與 Obsidian 匯出" />
  <img src="https://img.shields.io/badge/工程驗證-後端%2059%2F59%20%2B%20前端%204%2F4%20通過-16A34A?style=flat-square" alt="自動化測試通過" />
  <img src="https://img.shields.io/badge/教學影音-13鏡完全體%201080p60%20%2B%20marin%20繁中配音-D97706?style=flat-square" alt="旗艦介紹影片" />
</p>

<p align="center">
  <a href="#一核心理念從臨時翻書到編譯式知識庫">核心理念</a> ・
  <a href="#最新重磅升級四階段改造--13-鏡完全體旗艦片">四階段升級</a> ・
  <a href="#二雙影片分段落互動教學劇院">雙影片互動劇院</a> ・
  <a href="#三ff-llm-wiki-繁體中文全端平台實機巡禮">實機介面巡禮</a> ・
  <a href="#四手繪墨線故事動畫精選畫格">手繪故事動畫</a> ・
  <a href="#五雙進程安全隔離系統架構">系統架構</a> ・
  <a href="#六快速啟動與本地複跑指南">快速啟動</a> ・
  <a href="#七專案目錄結構與安全聲明">目錄與安全</a>
</p>

---

## 一、核心理念：從「臨時翻書」到「編譯式知識庫」

> 傳統 AI 對話像「考前臨時翻書」，開一個新視窗就失憶、很容易漏頁或現場腦補；本專案完整整合**兩條互補路線**——先將散落文件放入唯讀原件區，再經由受控規則「編譯」成結構化、可雙向連結、可字元級回溯的知識快照，讓 Agent 每次開工都能精準接續上下文。

<p align="center">
  <img src="docs/readme-assets/dual-track-concept.jpg" alt="散落文件經由唯讀原件庫與編譯核心，分流為 Obsidian 本地書房與 FF-LLM-Wiki 3D 可溯源知識大腦" width="96%" />
</p>

| 路線維度 | 公開課輕量版：Obsidian 本地書房工作流 | 正課進階版：FF-LLM-Wiki 繁體中文全端平台 |
|---|---|---|
| **定位與場域** | 個人知識管理、團隊本地 Markdown 協作、免架設伺服器 | 企業客服 SOP、製造業訂單履約、上百頁 PDF 深度編譯與溯源問答 |
| **唯讀原件區** | `raw/` 資料夾（由 `Agent.md` 約定禁止改寫原稿） | `data/sources/`（SHA-256 去重、支援最高 `50 MB` PDF／Markdown） |
| **知識編譯與索引** | Agent 按主題重組至 `wiki/`、同步更新 `index.md` 與 `log.md` | FastAPI 非同步編譯引擎 ＋ 三道結構／引用校驗閘門 ＋ SQLite FTS5 |
| **人工把關機制** | 列出「最小保存清單」，經人確認才沉澱 1 份成果＋1 條經驗 | 輕量審核抽屜（Human-in-the-Loop），確認後寫入不可變 Snapshot |
| **模型與金鑰安全** | 依宿主 Agent 工作區授權，顯式讀取 `Agent.md` 邊界 | 雙進程隔離（FastAPI `:8765` ↔ `pi-ai` `:8766`），憑證以 AES-256-GCM 加密 |

---

## 🚀 最新重磅升級：四階段改造 × 13 鏡完全體旗艦片

在維持**零新增外部資料庫、零新增重型依賴套件、嚴守 5 大主導覽不增頁**的前提下，本專案已完成四階段全面進化（後端 **59 / 59** 與前端 **4 / 4** 自動化測試全通過）：

- **階段 1（`3cce45a`）多知識庫工作區底座**：全表 `project_id` 隔離、領域模板（`general`／`retail`）、內置基準保護、二次確認級聯刪除與已取代失敗任務防誤重試。
- **階段 1.5（`9344457`）大規模實戰驗證**：拆分「大模型與 Agent 技術題庫」（18 條知識）並提煉繁體中文「面棧 MianStack 技術知識庫」（97 份繁中原件／1,248 段證據／127 條知識／340 條關係），連同內置零售基準（66 源／150 知識）共 3 座隔離工作區同步運行。
- **階段 2（`ba4e728`）Agent 唯讀 MCP × Obsidian 零斷鏈匯出**：零依賴 JSON-RPC 2.0 MCP Server（Stdio + Streamable HTTP 共 7 項唯讀工具與 `wiki://` 資源），直連 Claude Code／Cursor／Antigravity；一鍵匯出標準 Obsidian Vault `.zip`（面棧實測 227 檔、1,827 條 `[[雙向連結]]`、0 斷鏈）。
- **階段 3（`0c797b3`）知識治理 × 問答沉澱閉環 × Graph-FTS5 多跳檢索 × 多源攝入**：6 類確定性規則秒級體檢（Lint，面棧實測 `100/100`）＋ 手動 AI 跨頁矛盾掃描、任兩版快照 Diff 與無損回滾重建 FTS5、有引用才可寫回的問答沉澱閉環、1–2 跳圖譜橋接檢索，以及 `.docx`、`.csv` 與具 SSRF 防護之公開網頁 URL 擷取。

### 🎬 產品介紹影片版本矩陣（三版本完整並存・皆採 `gpt-realtime-2.1` `marin` 繁中配音）

| 推薦度 | 版本與檔案路徑 | 時長 | 內容定位與適用場域 |
|---|---|---|---|
| ⭐ **首推旗艦** | **`FF-LLM-Wiki_四階段升級介紹影片/renders/FF-LLM-Wiki_完全體13鏡介紹影片_FINAL.mp4`** | `00:59.5` | **13 鏡完全體**：完整融合核心底座、四階段全部升級亮點 ＋ 雙進程加密隔離 × 15 家模型供應商（經獨立 Gauntlet 審查簽核 `SHIP`） |
| 精煉升級版 | `FF-LLM-Wiki_四階段升級介紹影片/renders/FF-LLM-Wiki_四階段升級介紹影片_FINAL.mp4` | `00:54.7` | **12 鏡升級精煉版**：聚焦核心編譯底座與四階段最新功能演進（3 輪 Gauntlet 簽核 `SHIP`） |
| 初版核心片 | `FF-LLM-Wiki_介紹影片/renders/FF-LLM-Wiki_介紹影片_FINAL.mp4` | `00:43.0` | **初版原片（完整保留）**：單一工作區核心編譯溯源原理與雙進程模型架構入門 |

> 💡 **零基礎互動圖解網頁（2026/12/18 升級專版）**：雙擊根目錄的 **`FF-LLM-Wiki_四階段升級改造_零基礎互動圖解_20261218.html`**，即可完全離線瀏覽四階段演進 SVG、5 張實機巡禮、可點擊系統架構探查器、**Graph-FTS5 多跳檢索與 6 類 Lint／快照回滾雙互動模擬器**、五大實戰工作流步進器與 15 項核心名詞圖鑑。

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme-assets/upgrade-film-poster.png" alt="13 鏡完全體旗艦介紹片開場主視覺" width="100%" />
      <p align="center"><strong>🎬 13 鏡完全體旗艦片開場（1080p60・59.5s）</strong><br/>1 分鐘內一次看透核心編譯底座、四階段升級與雙進程加密架構。</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme-assets/upgrade-s11b-dual.jpg" alt="S11B 雙進程加密隔離與 15 家模型供應商實拍幀" width="100%" />
      <p align="center"><strong>🔐 S11B 完全體補鏡：雙進程加密 × 15 家模型</strong><br/>獨立評審簽核 <code>SHIP</code>：左側 <code>pi-ai</code> 設定實拍 ＋ 右側 <code>AES-256-GCM Vault</code> 安全架構。</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme-assets/upgrade-workspaces.png" alt="多知識庫工作區總覽與一鍵匯出 Vault" width="100%" />
      <p><strong>1. 多工作區底座 ＋ 領域模板隔離</strong><br/>內置零售（150 條）、大模型題庫（18 條）、面棧技術庫（127 條）三區完全隔離，每區皆可一鍵匯出零斷鏈 Obsidian Vault。</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme-assets/upgrade-mcp.png" alt="Agent 接取 MCP Server 7 項唯讀工具" width="100%" />
      <p><strong>2. 零依賴唯讀 MCP Server（7 項工具）</strong><br/>內建 Stdio 與 Streamable HTTP 雙模式，一鍵複製設定即刻接通 Claude Code、Cursor 與 Antigravity 跨工作區查知識。</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme-assets/upgrade-lint.png" alt="知識庫健康體檢 Lint 100 分抽屜" width="100%" />
      <p><strong>3. 六類規則秒級體檢（Lint）＋ AI 矛盾掃描</strong><br/>0 費用秒檢缺失證據、斷鏈、孤島、原件漂移、近似標題與未編譯檔（面棧實測 <code>100/100</code>），並提供手動觸發 AI 跨頁矛盾稽核。</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme-assets/upgrade-snapshot-diff.png" alt="歷史快照對比 Diff 與一鍵無損回滾" width="100%" />
      <p><strong>4. 歷史快照 Diff 對比與無損回滾</strong><br/>即時對比任兩版條目與關係增刪改（如零售 <code>v1.0 → v1.1</code>：<code>+6 新增 / ~6 修改 / 關係 +18</code>），一鍵無損切回並重建 FTS5。</p>
    </td>
  </tr>
</table>

---

## 二、雙影片分段落互動教學劇院

開啟根目錄的 **`Obsidian_AI知識庫與FF-LLM-Wiki_零基礎互動圖解_20261217.html`**，即可免安裝直接體驗全新整合的**「第 0 節・雙影片分段落互動教學劇院」**——兩部 1080p 繁體中文教學成片皆採用 OpenAI `gpt-realtime-2.1`（`marin` 溫和清晰女聲）配音與免費無版權配樂，並支援**點擊任意章節精準跳轉、分段進度刻度、單章播完自動暫停（課堂模式）、0.75x–1.5x 倍速切換**，以及一鍵連動下方系統圖解與測驗。

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme-assets/interactive-theater-preview.png" alt="正常介紹影片分段落互動章節劇院實機截圖" width="100%" />
      <p align="center"><strong>🎬 正常實拍介紹片｜FF-LLM-Wiki 實機導覽（00:43・12 章）</strong></p>
      <p>快節奏 1080p60 商業發表風格，串聯 7 張實機畫面與 3 個標誌性視覺轉換（185 頁證據閘門、<code>[1]</code> 展開原文反白抽屜、雙進程安全隔離流）。經 4 輪獨立 Gauntlet 審查簽核 <code>SHIP</code>，零凍結幀、響度 <code>-15.5 LUFS</code>。</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme-assets/interactive-theater-anim.png" alt="手繪故事動畫分段落互動章節劇院實機截圖" width="100%" />
      <p align="center"><strong>🎨 手繪墨線故事動畫｜阿哲與小艾的知識庫搬家記（03:03・9 章）</strong></p>
      <p>以純原生 Canvas 2D 逐幀繪製（手繪墨線與暖米白美術紙紋＋輕量 MG 資訊標籤），用溫暖幽默的職場故事講懂 <code>Agent.md</code> 家規、<code>raw/</code> 上鎖、破除圖譜迷思、週五縮成 8 分鐘取捨與下週一零貼舊聊天接續。</p>
    </td>
  </tr>
</table>

<details>
<summary><strong>展開查看兩部影片的完整章節跳轉對照表（12 章 ＋ 9 章）</strong></summary>

#### 🎬 正常實拍介紹片（`FF-LLM-Wiki_介紹影片/renders/FF-LLM-Wiki_介紹影片_FINAL.mp4`，`00:43`）
| 章節 | 時間碼 | 教學重點 |
|---|---|---|
| 01 | `00:00 – 00:03` | 痛點開場：散落文件 → 可溯源知識庫 |
| 02 | `00:03 – 00:06` | 不可變原件入庫（67 份原件・SHA-256 防覆蓋） |
| 03 | `00:06 – 00:09` | 證據自動切分（上限 1,000 段 × 2,400 字元）與三道校驗閘門 |
| 04 | `00:09 – 00:13` | 輕量人工審核實測（185 頁 PDF → 185 證據／18 知識／12 關係） |
| 05 | `00:13 – 00:16` | 三欄 Wiki 獨立成頁・穩定身分 ID 與跨版本保留依據 |
| 06 | `00:16 – 00:20` | 帶引用知識問答（FTS5 檢索＋證據充分度標記） |
| 07 | `00:20 – 00:23` | 一鍵點開 `[1]` 編號・直達原文精確字元高亮 |
| 08 | `00:23 – 00:27` | WebGL 3D 力導向知識圖譜（168 節點・462 關聯邊） |
| 09 | `00:27 – 00:31` | 雙進程安全隔離（FastAPI `:8765` ↔ `pi-ai` `:8766`＋AES-256-GCM） |
| 10 | `00:31 – 00:35` | 15 家供應商、OAuth 訂閱授權與 GPT-6 Luna 1M 上下文 |
| 11 | `00:35 – 00:39` | 雙擊 `平台快速啟閉.bat` 一鍵啟停・本機優先零雲端鎖定 |
| 12 | `00:39 – 00:43` | 立即啟動：讓每份資料都能說出證據 |

#### 🎨 手繪故事動畫（`Obsidian_AI知識庫與Agent_動畫工坊/final.mp4`，`03:03`）
| 章節 | 時間碼 | 故事段落與核心收穫 |
|---|---|---|
| 01 | `00:00 – 00:18` | 週一早上的「失憶搭檔」：開新視窗就失憶瞎猜的日常痛點 |
| 02 | `00:18 – 00:35` | 不是 AI 變笨，是資料住得像沒貼標籤的倉庫 |
| 03 | `00:35 – 00:55` | 蓋一座共用的本地書房（Obsidian Vault + `Agent.md` 家規） |
| 04 | `00:55 – 01:12` | 原始檔上鎖，絕不偷改原稿（`raw/` 唯讀玻璃櫃鐵律） |
| 05 | `01:12 – 01:35` | 編譯成 `wiki/` 主題頁、更新 `index.md`／`log.md`，分離事實／推斷／未知 |
| 06 | `01:35 – 01:55` | 打破迷思：圖譜有線 ≠ Agent 讀過正文（索引 → 正文 → 回源核對） |
| 07 | `01:55 – 02:17` | 週五臨時砍成 8 分鐘，AI 依出處精準取捨而非敷衍縮標題 |
| 08 | `02:17 – 02:39` | 挑重點沉澱（最小保存清單），不把整段聊天倒進知識庫 |
| 09 | `02:39 – 03:03` | 下週一新開空白視窗，免貼舊對話記憶依然在線 |

</details>

---

## 三、FF-LLM-Wiki 繁體中文全端平台實機巡禮

本專案已將原版全端介面、對話紀錄、知識庫與 FTS5 全文索引**全數在地化為台灣繁體中文（`zh-TW`）**，並新增 **`pi-ai` 多模型選型／OAuth 訂閱授權**與**百萬上下文長 PDF 編譯**能力。以下皆為運行於 `http://127.0.0.1:8765` 的真實系統截圖：

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme-assets/screen-sources.png" alt="資料與知識生成管理頁面" width="100%" />
      <p><strong>1. 不可變資料管理（<code>/sources</code>）</strong><br/>集中管理 67 份唯讀原始原件，支援 Markdown、UTF-8 與最高 50 MB 可萃取文字 PDF，以 SHA-256 防重複污染。</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme-assets/screen-review.png" alt="185 頁題庫輕量人工審核抽屜" width="100%" />
      <p><strong>2. 輕量人工審核（Human-in-the-Loop）</strong><br/>實測 185 頁《大模型面試題庫》PDF 零截斷編譯：精準萃取 185 段證據、18 條繁中知識與 12 條關係，經人工確認才發佈新快照。</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme-assets/screen-knowledge.png" alt="三欄聯動 Wiki 知識頁面" width="100%" />
      <p><strong>3. 三欄聯動 Wiki 閱讀（<code>/knowledge</code>）</strong><br/>左目錄、中正文、右來源依據與關聯知識即時聯動；以穩定 ID（如 <code>K-CATALOG-AVAILABLE-INVENTORY</code>）保持歷史引用不斷鏈。</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme-assets/screen-chat.png" alt="帶引用編號的知識問答" width="100%" />
      <p><strong>4. 帶引用知識問答（<code>/</code>）</strong><br/>優先以 SQLite FTS5 檢索已確認知識，每句結論標註 <code>[1]</code> 編號與「證據充分（採用 1 / 檢索 7）」，無依據絕不硬猜。</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme-assets/screen-evidence.png" alt="字元級原文反白證據抽屜" width="100%" />
      <p><strong>5. 字元級原文反白抽屜</strong><br/>點開任意引用編號，直接跳轉並以 <code>charStart / charEnd</code> 高亮標註原始檔上下段落，AI 有沒有看錯一眼就知道。</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme-assets/screen-graph.png" alt="WebGL 3D 力導向知識圖譜" width="100%" />
      <p><strong>6. WebGL 三維知識圖譜（<code>/graph</code>）</strong><br/>俯瞰 168 條知識節點與 462 條可追溯關聯邊，支援拖曳旋轉、篩選領域、聚焦節點並一鍵圍繞該知識發起提問。</p>
    </td>
  </tr>
  <tr>
    <td colspan="2" valign="top">
      <p align="center"><img src="docs/readme-assets/screen-settings.png" alt="pi-ai 多模型選型與 OAuth 訂閱設定頁" width="76%" /></p>
      <p align="center"><strong>7. 多模型自由切換與憑證隱私保險庫（<code>/settings</code>）</strong><br/>整合 <code>@mariozechner/pi-ai</code> 支援 15 家主流模型供應商、自訂相容端點、ChatGPT Codex／Copilot／Kimi 等 OAuth 訂閱授權與 GPT-6 Luna 1M 百萬上下文；所有金鑰僅於後端 <code>AES-256-GCM</code> 加密保存，前端永不接觸明文。</p>
    </td>
  </tr>
</table>

---

## 四、手繪墨線故事動畫精選畫格

在 `Obsidian_AI知識庫與Agent_動畫工坊/` 中，所有畫面皆由純前端 **Canvas 2D 確定性程式碼**逐幀繪製（固定暖米白紙紋＋5fps 低頻手繪墨線＋共享角色骨架），免去傳統剪輯軟體即可修改台詞、調色或重算導出：

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme-assets/anim-s01-amnesia.png" alt="S01 週一早上的失憶搭檔" width="100%" />
      <p align="center"><strong>S01｜週一早上的「失憶搭檔」</strong>：7 秒記憶金魚泡泡道出開新視窗瞎猜的日常共鳴</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme-assets/anim-s05-compile.png" alt="S05 編譯成主題頁而非換名照抄" width="100%" />
      <p align="center"><strong>S05｜主題編譯與雙向連結</strong>：五份原件摘錄飛越光橋重組進 <code>wiki/</code>，同步更新 <code>index.md</code> 與 <code>log.md</code></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/readme-assets/anim-s06-graph-joke.png" alt="S06 圖譜有線不等於讀過正文" width="100%" />
      <p align="center"><strong>S06｜破除圖譜迷思</strong>：小艾舉牌幽默提醒「線是我連的，正文要點開才算讀過喔！」</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/readme-assets/anim-s09-monday.png" alt="S09 下週一新開視窗記憶依然在線" width="100%" />
      <p align="center"><strong>S09｜跨會話擊掌收尾</strong>：下週一免貼舊聊天，讀回檔案即刻接手下一步</p>
    </td>
  </tr>
</table>

---

## 五、雙進程安全隔離系統架構

為兼顧 Python 資料編譯生態與 Node.js `pi-ai` 多模型 OAuth 生態，FF-LLM-Wiki 採 **FastAPI（`:8765`）＋ Node.js Sidecar（`:8766`）** 雙進程隔離設計，彼此僅透過本機回環 `127.0.0.1` 與隨機生成的 `X-Bridge-Token` 通訊：

```mermaid
flowchart LR
  subgraph Client["瀏覽器前端（React 19 SPA）"]
    UI["問答 / 資料 / Wiki / 3D 圖譜 / 模型設定"]
  end

  subgraph PyCore["Python 核心服務與本地資料區（:8765）"]
    API["FastAPI + asyncio\n編譯排程・引用校驗・SSE 串流"]
    DB[("SQLite WAL + FTS5\n知識快照・關聯・全文索引")]
    RAW[("data/sources/\n不可變原始檔（SHA-256）")]
  end

  subgraph NodeBridge["Node.js AI Bridge 憑證隔離區（:8766）"]
    SIDECAR["pi-ai Sidecar\n統一模型協定・推論串流"]
    VAULT[("data/ai-vault/\nAES-256-GCM 加密保險庫")]
  end

  subgraph Providers["雲端與本機模型供應商（15 家）"]
    LLM["OpenAI GPT-6 Luna (1M)\nAnthropic・Gemini・DeepSeek\nCodex OAuth・自訂相容端點"]
  end

  UI -->|"REST / SSE（無明文金鑰）"| API
  API --> DB
  API --> RAW
  API -->|"127.0.0.1 + X-Bridge-Token"| SIDECAR
  SIDECAR --> VAULT
  SIDECAR -->|"TLS 推論與 OAuth 換證"| LLM
```

| 層級 | 採用技術 | 關鍵職責 |
|---|---|---|
| **前端介面** | React 19、TypeScript、Vite、`react-force-graph-3d` | 三欄 Wiki 閱讀、SSE 串流問答、字元級高亮抽屜、WebGL 3D 知識圖譜 |
| **核心後端** | FastAPI、Pydantic、SQLite（WAL + FTS5）、`pypdf` | 不可變原件入庫、證據切分（1,000 段 × 2,400 字元）、三道引用校驗閘門 |
| **AI 憑證閘道** | Node.js ESM、`@mariozechner/pi-ai`、AES-256-GCM | 15 家供應商統一推論介面、OAuth 訂閱授權管理、金鑰隔離保險庫 |
| **互動教學與影音** | 單頁互動 HTML、Canvas 2D、Playwright、FFmpeg、OpenAI `gpt-realtime-2.1` | 雙影片分段落跳轉劇院、100% 確定性逐幀動畫導出與獨立品質驗證 |

---

## 六、快速啟動與本地複跑指南

### 方式 A｜直接開啟離線零基礎互動圖解網頁（最推薦、免環境安裝）
1. **想看本次四階段升級全景**：雙擊開啟根目錄的 **`FF-LLM-Wiki_四階段升級改造_零基礎互動圖解_20261218.html`**，內建 Graph-FTS5 多跳與 Lint／快照回滾雙互動模擬器、系統架構探查器與五大實戰工作流。
2. **想看雙影片分段落章節劇院**：雙擊開啟根目錄的 **`Obsidian_AI知識庫與FF-LLM-Wiki_零基礎互動圖解_20261217.html`**，即可在第 0 節切換觀看初版實拍與手繪故事動畫、點擊章節精準跳轉並完成理解測驗。

### 方式 B｜一鍵啟動本機 FF-LLM-Wiki 全端平台（Windows）
1. 確認已安裝 Python 3.11+（建議 `uv`）與 Node.js 20+。
2. 進入 `正課備選-FF-LLM-Wiki/02-項目源碼/FF-LLM-Wiki知識庫（優化版）/`，雙擊 **`平台快速啟閉.bat`**：
   - 輸入 `1`：自動清理殘留連接埠、啟動 FastAPI（`:8765`）與 `pi-ai` Sidecar（`:8766`）、執行 `/api/v1/health` 健康檢查並自動開啟瀏覽器 `http://127.0.0.1:8765`。
   - 輸入 `2`：優雅關閉所有相關本機進程。
3. 進入左側 **「設定 → AI 模型服務」** 填入您的 API 金鑰或完成 OAuth 訂閱授權即可開始編譯與問答。

### 方式 C｜本地修改並重跑手繪動畫（選配）
```powershell
cd "Obsidian_AI知識庫與Agent_動畫工坊"
# 預覽代表幀與亂序重繪決定性檢查
node tools/render.cjs . --preview
# 全片逐幀算繪並封裝驗證 final.mp4
node tools/render.cjs . --render
python tools/pipeline.py finish .
```

---

## 七、專案目錄結構與安全聲明

```text
obsidian-ai-wiki-agent-studio/
├── README.md                                                     # 本專案圖文導覽說明書
├── docs/readme-assets/                                           # README 專用主視覺圖、雙軌插畫與實機圖集
├── FF-LLM-Wiki_四階段升級改造_零基礎互動圖解_20261218.html         # 四階段升級 ELI5+ 互動圖解頁（含多跳與治理模擬器）
├── Obsidian_AI知識庫與FF-LLM-Wiki_零基礎互動圖解_20261217.html    # 雙影片分段落章節劇院＋基礎互動圖解網頁
├── 01-公開課課堂提示詞.md                                         # Obsidian LLM Wiki 完整工作流與 Agent.md 規範
├── 02-Obsidian功能與插件速查.md                                   # Obsidian 原生與進階檢視插件速查
├── FF-LLM-Wiki_四階段升級介紹影片/                                # 最新 13 鏡完全體（59.5s）與 12 鏡升級片（54.7s）專案
│   ├── renders/FF-LLM-Wiki_完全體13鏡介紹影片_FINAL.mp4            # ⭐ 首推旗艦 13 鏡完全體 1080p60 成片
│   ├── renders/FF-LLM-Wiki_四階段升級介紹影片_FINAL.mp4            # 12 鏡四階段升級精煉版 1080p60 成片
│   ├── src/composition.html & composition_13scenes.html
│   └── BRIEF.md / STORYBOARD.md / GENERATION_LEDGER.md / GAUNTLET_LEDGER.md
├── FF-LLM-Wiki_介紹影片/                                          # 初版 43 秒 1080p60 核心介紹片（原封保留）
│   ├── renders/FF-LLM-Wiki_介紹影片_FINAL.mp4
│   ├── src/composition.html
│   └── BRIEF.md / STORYBOARD.md / GENERATION_LEDGER.md / GAUNTLET_LEDGER.md
├── Obsidian_AI知識庫與Agent_動畫工坊/                              # 3 分 03 秒手繪墨線紙紋動畫（Canvas 2D 確定性原始碼）
│   ├── final.mp4
│   ├── index.html / runtime.js / scenes.js / film.json / timeline.json
│   └── brief.md / script.md / storyboard.md / style-choice.md / review.md
└── 正課備選-FF-LLM-Wiki/                                          # FF-LLM-Wiki 繁體中文優化版全端系統與一鍵啟閉腳本
    ├── 01-項目介紹/
    └── 02-項目源碼/FF-LLM-Wiki知識庫（優化版）/
```

> **安全與隱私聲明**
> - `.gitignore` 已嚴格排除所有本機加密憑證保險庫（`data/ai-vault/`、`*.key`）、環境變數檔（`.env`）、相依套件目錄（`node_modules/`、`.venv/`）與大型可重算中間產物。
> - 兩部影片採用之背景音樂均為 Mixkit 免費無版權可商用曲目（*Digital Clouds*、*Serene View*），詳細來源與生成紀錄請見各影片目錄內之 `GENERATION_LEDGER.md` 與 `review.md`。
