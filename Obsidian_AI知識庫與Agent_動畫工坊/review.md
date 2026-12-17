# 音畫驗收與檢查紀錄（Review）

- **審查時間**：2026-12-17
- **審查對象**：`Obsidian_AI知識庫與Agent_動畫工坊/final.mp4`
- **已選定風格**：A. 手繪墨線與紙紋（`ink-paper` 主）＋ 輕量 MG 資訊標籤（輔）

---

## 一、四層驗收狀態分級（誠實揭露）

1. **結構與時間軸檢查**：**通過**
   - `timeline.json` 經 `python tools/pipeline.py timeline . --lock` 鎖定，總計 `5,491 幀 / 183.033 秒`（30fps），全部 9 段 `gpt-realtime-2.1 marin` 外部旁白均通過 SHA-256 旁車校驗（`audio/<id>.wav.json`）。
2. **真實逐幀算繪與媒體技術驗證**：**通過**
   - `render-report.json`：Chromium `159.0.8154.59` 全片算繪耗時 `1,017.79 秒`，瀏覽器錯誤 `0` 筆，5 個亂序重繪檢驗樣本（幀 `0 / 1043 / 2580 / 4337 / 5490`）SHA-256 **100% 逐位元組一致**。
   - `delivery-check.json` 與 `media-info.json`：`1920×1080` H.264 + AAC 192k，實際幀數 `5,491`，音畫時長完全閉合（`183.033s`），FFmpeg 全片完整解碼錯誤 `0` 筆，音訊樣本峰值 `-4.1 dBFS`（無削波），檔案大小 `41.78 MB`。
3. **視覺抽幀目視審查（已實際看圖並修正）**：**已完成兩輪檢驗**
   - 第一輪抽驗 10 張代表幀：`frame-000272`（S01）、`frame-000808`（S02）、`frame-001367`（S03）、`frame-001923`（S04）、`frame-002525`（S05）、`frame-003162`（S06）、`frame-003787`（S07）、`frame-004447`（S08）、`frame-005133`（S09 中段）、`frame-005490`（S09 片尾）。
   - 現場發現並於全片算繪前修正完畢之 6 項細節：
     1. S01 移除重複繪製的第二隻咖啡杯（手中與桌上維持同一杯咖啡）。
     2. S03 `✓ 已讀完家規！` 膠囊改置小艾右側、S05 `綜合重組・非照抄` 膠囊上移，避免遮住小艾頭頂暖金天線燈泡。
     3. S08 濾網半圓抬升並於 `clip()` 內獨立裁切排線，同時重新宣告半圓路徑描邊，消除原本懸浮在右側的殘餘斜線。
     4. S09 對話卡上移、微調人物縮放比例並下移片尾收束金句牌，徹底消除頭頂與腳底重疊。
     5. 修正 `tools/pipeline.py` 字幕斷句正則與英文單詞不切半邏輯，避免 `index.md`／`log.md`／`Agent.md` 在點號或字中斷行。
     6. 修正 `tools/pipeline.py` 在 FFmpeg 8.0 下的 `-filter_complex` 參數，並於 `loudnorm` 後加入 `asetpts=PTS-STARTPTS,apad=whole_len=...,atrim=end_sample=...` 確保音軌精確對齊 `8,785,600` 取樣點（`183.033333s`）。
   - 第二輪複查 5 張修正幀（`frame-000272`、`frame-001367`、`frame-002525`、`frame-004447`、`frame-005490`）：確認全部 6 項細節均已乾淨修復。
4. **未執行項目與使用者最終採用**：**待使用者實際播放確認（`userAcceptance: pending`）**
   - 音訊雖已通過 `loudnorm`（`-16 LUFS` 目標）、側鏈閃避、`volumedetect`（峰值 `-4.1 dBFS`）與 Response ID 核對，但**未經人工耳朵全程聽審**，且字幕採字數權重近似時間切分（非詞級強制對齊）。建議您實際播放 `final.mp4` 檢視語氣與音樂比例。

---

## 二、本地複跑與互動預覽指令

```powershell
Set-Location "E:\課件資料\【加餐】Obsidian AI知識庫搭建與Agent上下文複用\Obsidian_AI知識庫與Agent_動畫工坊"
$env:PYTHON = "python"
$env:CHROME_PATH = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$env:PLAYWRIGHT_MODULE = "E:\課件資料\【加餐】Obsidian AI知識庫搭建與Agent上下文複用\正課備選-FF-LLM-Wiki\02-項目源碼\FF-LLM-Wiki知識庫（優化版）\frontend\node_modules\@playwright\test"

# 1. 若修改台詞，重新合成 marin 配音並鎖時、混音：
node tools/gen_marin_voice.mjs
python tools/pipeline.py timeline . --lock
python tools/pipeline.py mix .

# 2. 若修改 scenes.js 畫面，先抽預覽幀檢查，再全片渲染並封裝驗證：
node tools/render.cjs . --preview
node tools/render.cjs . --render
python tools/pipeline.py finish .

# 3. 瀏覽器互動播放（含時間軸拖拉與混音同步）：
python -m http.server 8770 --bind 127.0.0.1
```
