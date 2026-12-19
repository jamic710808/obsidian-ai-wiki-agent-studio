# GENERATION_LEDGER — FF-LLM-Wiki 四階段升級改造介紹影片素材與生成帳本

## 1. 旁白語音生成紀錄（OpenAI `gpt-realtime-2.1` · `marin` · 台灣繁體中文）
- **生成腳本**：`scripts/gen_voice_marin.mjs`
- **聲線指令**：溫和、清晰、自然、帶點從容自信的台灣繁體中文口音；嚴格逐字朗讀引號內繁中句子；後製去首尾靜音、`highpass=85Hz`、`atempo=1.12`、48 kHz 16-bit PCM 正規化至 `-15.5 LUFS`。
- **憑證安全**：透過環境變數讀取，絕未硬編碼或寫入任何檔案。

| 鏡號 | 繁體中文旁白台詞 | Realtime Response ID | 調速後語音長度 | 畫面時間區間 |
|---|---|---|---|---|
| S01 | 文件越存越多，知識庫也該全面進化。 | `resp_EwgdfzP01Ey0awFq8xjM8` | 3.690s | `0.000s – 3.970s` |
| S02 | 先切分多工作區，各領域隔離零干擾。 | `resp_EwgdighA6eciMG9avtQxh` | 4.318s | `3.970s – 8.608s` |
| S03 | 支援文件表格與網址，安全擷取唯讀封存。 | `resp_EwgdlxfJ27OqWkmdPQ6ZB` | 3.978s | `8.608s – 12.906s` |
| S04 | 自動切分證據校驗，輕量審核發佈快照。 | `resp_EwgdoHKPZ36JVLcEOr9fV` | 4.400s | `12.906s – 17.626s` |
| S05 | 百份原件編譯成網，每頁直連原始依據。 | `resp_EwgdrDoA6cHMmK7s0dxd4` | 3.989s | `17.626s – 21.935s` |
| S06 | 問答附編號核對原文，好答案一鍵沉澱寫回。 | `resp_EwgduVeuNfgND14pgD4JQ` | 4.932s | `21.935s – 27.187s` |
| S07 | 三維圖譜多跳檢索，連帶挖出跨頁關聯。 | `resp_EwgdxzcK77id4bJzJQNy2` | 3.594s | `27.187s – 31.101s` |
| S08 | 內建唯讀 MCP，讓外部代理直查知識庫。 | `resp_Ewge0EfKktpWk2hk8TJSG` | 4.141s | `31.101s – 35.562s` |
| S09 | 一鍵打包 Obsidian，上千雙向連結零斷鏈。 | `resp_Ewge3LIrmk1XBWzuB8jKr` | 4.235s | `35.562s – 40.117s` |
| S10 | 六類規則秒級體檢，主動揪出孤島與漂移。 | `resp_Ewge6pDa3CBtiwT9H821Q` | 4.806s | `40.117s – 45.243s` |
| S11 | 版本差異一目了然，隨時無損回滾快照。 | `resp_Ewge9dAWTMUBnvgc5uUpK` | 4.186s | `45.243s – 49.749s` |
| S12 | 本機一鍵啟動，打造你的長青知識大腦。 | `resp_EwgeCpuzvPJv16aQWg29B` | 3.963s | `49.749s – 54.682s` |

## 2. 免版稅配樂與音效來源
- **主配樂**：Mixkit — *Digital Clouds*（`assets/bgm/digital_clouds_175.mp3`，Mixkit Stock Music Free License，本專案常用清爽現代科技感配樂）。人聲下自動壓低至 `-30.5 LUFS` 並於 `2.4 kHz` 輕挖 `-2.5 dB` 以確保人聲清透；同源輸出純配樂備援版（`music_only_master.wav`，`-18.0 LUFS`）。
- **備用免版稅庫**：同目錄保留 `hazy_after_hours_132.mp3` 與 `serene_view_443.mp3` 供日後替換氛圍。
- **轉場與 UI 音效**：Mixkit Sound Effects Free License（`whoosh-short.wav`、`click-soft.wav`、`pop.wav`、`chime.wav`），全部施作 `highpass=180Hz` 與 `lowpass=9500Hz` 去低頻悶響與高頻刺耳，並精準對位真實轉場與動作點。

## 3. 真實實機截圖資產（0 AI 偽造畫面）
| 檔案 | 來源與用途 |
|---|---|
| `workspaces_card.png` | 本機 `http://127.0.0.1:8765/settings` DOM 精準擷取「知識工作區」3 工作區總覽卡（S02） |
| `url_import_panel.png` | 本機 `/sources` 匯入抽屜 DOM 精準擷取「網頁 URL 擷取」分頁（S03） |
| `review.png` | 既有實機輕量審核抽屜原圖（185 證據片段 / 18 新增知識 / 12 有效關係）（S04） |
| `mianstack_knowledge.png` | 本機 `/knowledge` 面棧知識頁實拍（127 條知識 + 右側 24 條來源依據）（S05） |
| `chat_distill_clean.png` | 本機面棧對話實拍（帶 `[1]–[11]` 引用、「沉澱為知識」按鈕與右側「來源證據」面板）（S06） |
| `mianstack_graph_clean.png` | 本機 `/graph` 收合側欄無白邊純 3D 星圖實拍（127 節點 / 340 關係）（S07） |
| `mcp_card.png` | 本機 `/settings` DOM 擷取「Agent 接取（MCP Server）」Streamable HTTP 分頁與 7 項唯讀工具卡（S08） |
| `governance_lint_panel.png` | 本機 `/knowledge` 體檢抽屜 DOM 擷取面棧 `100 / 100` 健康體檢畫面（S10） |
| `snapshot_diff_panel.png` | 本機 `/knowledge` 內置零售工作區體檢抽屜 DOM 擷取 `v1.0 → v1.1` 快照 Diff（S11） |

## 4. 誠實邊界揭露（Measured vs. Sampled）
- **已客觀量測**：總片長（`54.682s`）、解析度與幀率（`1920×1080 @ 60fps`）、`ebur128` 整合響度（`-14.3 LUFS`）、響度範圍（`2.4 LU`）、真峰值（`-1.0 dBFS`）、`freezedetect` 凍結幀（`0` 次 / `0.0s`）、Seek 決定性雙次比對（`EXACT_PIXEL_MATCH`）。
- **視覺審核方式**：由 4 位獨立評審代理分別審閱分鏡、兩張每 `0.5s` 取樣之全片 Contact Sheets（涵蓋完整 54.682 秒）與 12 張原尺寸關鍵幀。
- **聽覺限制聲明**：自動化流程無法由人耳直接聆聽配音口吻與配樂微觀聽感，已提供主成片與純配樂備援版（`FF-LLM-Wiki_四階段升級純配樂備援_FINAL.mp4`）供您親自試聽比對。
