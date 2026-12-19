# 驗收報告：《阿哲與小艾的書房擴建記：從單間小倉庫到會自檢的知識中樞》

## 1. 成片與交付總覽

- **最終成片**：`final.mp4`
  - 規格：`1920×1080`（橫屏 16:9）、`30 fps`、`H.264`（`yuv420p`）＋ `AAC`（`48 kHz` 立體聲）
  - 片長與幀數：`211.133` 秒（`3 分 31 秒`），共 `6,334` 幀（視訊與音訊雙軌時長精準一致：`211.133333s`）
  - 檔案大小：`37,195,649` bytes（約 `35.47 MB`）
  - SHA-256：`3b99343dfa734860911ce90e62e1347b33c249f884197cbfdfab0aa6547bcd43`
- **風格與宇宙延續**：手繪墨線與紙紋（`ink-paper` 為主）＋ 輕量 MG 資訊標籤（為輔）；沿用前作阿哲與小艾骨架，新增客串角色「訪客小藍」（外部 MCP AI Agent）。
- **配音與配樂**：
  - 旁白：OpenAI `gpt-realtime-2.1`（`marin`），溫和清晰繁體中文女聲（9 鏡全部實測錄製，總語音約 `201.42s`）。
  - 配樂：Mixkit 免費無版權溫暖吉他 `Serene View`（`audio/mixkit-serene-view-443.mp3`），並經人聲側鏈閃避（sidechain ducking）與淡入淡出處理。
  - 音效：4 種純標準庫合成的溫潤手繪動作音效（`sfx-pop`、`sfx-lock`、`sfx-stamp`、`sfx-chime`）。

## 2. 驗證層級與結果（誠實區分）

### A. 程式結構與決定性檢查（已通過）
- `timeline.json` 已鎖定（`locked: true`），與 `film.json` 及 9 段旁白音檔 SHA-256 一致。
- `render-report.json`：`browserErrors: []`，5 個抽樣幀（`0, 1203, 2977, 5003, 6333`）重複跳幀雜湊全數 `match: true`。
- 全片算繪耗時：`1190.039` 秒（約 19 分 50 秒），零中斷零瀏覽器錯誤。
- 本次製作修正之工具相容性問題：
  - 本機 FFmpeg 不支援 `-filter_complex_script`，已於 `tools/pipeline.py` 改以 `-filter_complex` 直接傳入。
  - 本機 FFmpeg `loudnorm` 濾鏡尾端短少 `0.0667s`（`3,200` 採樣點），已改以獨立 `apad=whole_len` ＋ `atrim=end_sample` 精準對齊 `10,134,400` 採樣點。

### B. 媒體封裝與解碼技術檢查（已通過）
- `delivery-check.json`：`passed: true`、`decodeErrors: []`（經完整 `ffmpeg -v error -f null -` 解碼無錯誤）。
- 音訊量測（`ebur128`）：
  - 整合響度（Integrated Loudness）：`-16.0 LUFS`
  - 動態範圍（LRA）：`2.2 LU`
  - 真峰值（True Peak）：`-4.1 dBFS`（無削頂破音風險）

### C. 靜態／抽幀視覺檢查（已通過）
- 第一輪預覽抽檢共檢視 9 鏡中段與終段代表幀，並於算繪前完成以下修正與複驗：
  1. 修正 `S03` 過門後檔案標籤重複副檔名（改為乾淨的 `✓ spec.md`、`✓ metrics.md`、`✓ web.md`）。
  2. 修正 `inkBox` 內建 `globalAlpha` 覆寫問題，改乘既有 `baseAlpha`，解決 `S07` 淡出紅框留空外框與所有淡入標籤外框突跳問題。
  3. 修正 `drawHeader` 依章節膠囊寬度動態推算主標題起點，消除較寬膠囊與主標題貼邊。
  4. 調整 `S01` 三箱、阿哲與黃色便條位置，避免咖啡杯遮擋藍色題庫箱。
  5. 調整 `S03`「SHA-256 唯讀封存」白盒圖層順序，讓三張綠色 Markdown 卡片清楚飛入並停留於封存盒內（含後半段 SSRF 紅繩攔截時段）。
  6. 修正 `S04` 深藍夜燈模式下小艾 `point-right` 手臂線色為亮灰 `#CBD5E1`。
  7. 調整 `S06` 五份標準檔案滑入起點與阿哲站位，避免滑入過程擦撞咖啡杯。
  8. 調整 `S07` 小艾站位至裝訂機右上方，避免與壓桿橙色圓球重疊。
- 最終封裝後已直接從 `final.mp4` 抽取 9 鏡中段輸出 `preview/final-contact-sheet.png` 並目視複驗：色彩、中文字型清晰度、角色比例、字幕安全區與 `S04` 夜燈對比均正確穩定。

### D. 聽覺與最終驗收限制（待人工確認）
- 代理人無法直接以人耳試聽音軌，因此無法對旁白自然語氣、配樂音量主觀平衡、音效與畫面切點的體感貼合度及個別詞句斷句做主觀聽覺保證；建議使用者播放 `final.mp4` 親自試聽並確認。
- 字幕時間軸採用字元加權近似（`captionTiming: character-weighted-approximation`），並非逐字強制對齊（forced alignment）。
- `delivery-check.json` 中 `userAcceptance` 維持 `pending`，待使用者最終核可。

## 3. 原片保護與檔案邊界聲明

- 既有原片目錄皆完整保留未修改：
  - `Obsidian_AI知識庫與Agent_動畫工坊/`
  - `FF-LLM-Wiki_介紹影片/`
  - `FF-LLM-Wiki_四階段升級介紹影片/`
- 本專案為完全獨立目錄 `FF-LLM-Wiki_四階段升級_動畫工坊/`，未對 Git 執行自動 Commit 或 Push。
