# 分鏡表（Storyboard）— 9 鏡手繪續集版

| ID | 內容目的 | 景别與構圖 | 主體／身份 | 視覺風格 | 核心動作與效果 | 轉場／配音關鍵詞 | 音效 |
|---|---|---|---|---|---|---|---|
| `overcrowded-study` | 點出單間書房混放與舊失敗任務誤點風險 | 中全景，書桌置中，三大箱堆疊 | `a-zhe`、`ai-agent` | `ink-paper` + MG 標籤 | 三大箱咚咚落下、小艾抱衝突標籤頭暈、揮手攔住阿哲誤按重試 | 紙箱收攏上掀至三層剖面 | `sfx-pop.wav` |
| `multi-workspaces` | 說明階段 1 多工作區隔離與領域模板 | 建築剖面全景，三層樓整齊對齊 | 三層書房剖面、`ai-agent` | `ink-paper` + MG 樓層牌 | 單間書房展開為三層、各層掛牌、金色保護鎖與綠色「已被取代」印章 | 門口推鏡展開安檢門 | `sfx-stamp.wav` |
| `ingestion-gate` | 說明階段 3 多格式解析與 URL SSRF 防護 | 中景，拱型安檢門居右，阿哲居左 | `a-zhe`、`ai-agent`、安檢門 | `ink-paper` + MG 格式徽章 | DOCX/CSV/公開網址轉 Markdown＋SHA-256 章；`127.0.0.1` 觸發紅繩攔截 | 燈光轉暖藍夜燈星圖 | `sfx-lock.wav` |
| `graph-multihop` | 說明階段 3 Graph-FTS5 1–2 跳橋接檢索 | 暖藍夜燈全景星圖（局部深底高對比） | `a-zhe`、`ai-agent`、書本節點網 | `ink-paper` + MG 連線 | 先抱住 `fts` 種子書 → 點亮 1-hop 橋接與 2-hop 延伸 → 孤立小書繼續打盹 | 切回陽光側窗 | `sfx-chime.wav` |
| `mcp-window` | 說明階段 2 唯讀 MCP 7 項工具與安全邊界 | 中景側窗，小艾於內、訪客小藍於外 | `ai-agent`、`ext-agent` | `ink-paper` + MG 徽章 | 小藍敲窗、小艾推開 MCP 玻璃窗遞盤、微笑擋下小藍紅筆改寫 | 書架收摺成皮革行李箱 | `sfx-pop.wav` |
| `obsidian-export` | 說明階段 2 一鍵匯出零斷鏈 Vault | 中景，行李箱居左，檢核卡居右 | `a-zhe`、`ai-agent`、Vault 行李箱 | `ink-paper` + MG 目錄條 | `Agent.md`/`index.md`/`log.md`/`wiki/`/`raw/` 飛入箱中、拉鍊亮 `227檔·0斷鏈` | 鏡頭切回書桌裝訂機 | `sfx-chime.wav` |
| `query-to-wiki` | 說明階段 3 問答沉澱閉環（有證據才裝訂） | 中景，閘門與手動裝訂機居右 | `a-zhe`、`ai-agent`、裝訂機 | `ink-paper` + MG 氣泡 | 無引用氣泡被彈走、`[1]` 有引用回答進裝訂機變成新書頁並連起雙線 | 轉場亮起巡館員燈箱 | `sfx-stamp.wav` |
| `lint-and-rollback` | 說明階段 3 6 類 Lint、手動 AI 掃描與快照回滾 | 雙區全景：左 6 類檢核板，右快照時光機 | `a-zhe`、`ai-agent`（巡館員背心） | `ink-paper` + MG 儀表 | 掃過 6 項亮 `100/100`、指向手動 AI 鈕、撥動時光機展現 `v1.0 ↔ v1.1` | 鏡頭拉遠至陽光全景 | `sfx-lock.wav` |
| `evergreen-closing` | 呼應雙進程保險箱與溫暖收尾金句 | 陽光三層書房全景，雙角碰杯 | `a-zhe`、`ai-agent`、`ext-agent` | `ink-paper` + MG 片尾標 | 小藍窗邊比讚、角落 `AES-256-GCM` 保險箱閃綠燈、阿哲小艾碰杯出金句 | 音樂溫暖尾音淡出 | `sfx-chime.wav` |
