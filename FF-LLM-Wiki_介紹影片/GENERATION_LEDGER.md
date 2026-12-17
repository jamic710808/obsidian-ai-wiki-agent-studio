# 影音與素材生成帳本（GENERATION_LEDGER）

- **專案名稱**：Obsidian AI 知識庫 × FF-LLM-Wiki 知識庫（優化版）商業介紹影片
- **最終交付檔案**：
  - 主成片（含旁白＋配樂＋音效）：`renders/FF-LLM-Wiki_介紹影片_FINAL.mp4`（1920×1080, 60 fps, H.264 CRF 17 + AAC 256k, 43.403s, 25.76 MB）
  - 純配樂備援版（無旁白）：`renders/FF-LLM-Wiki_純配樂備援_FINAL.mp4`（43.403s, -17.9 LUFS, -3.9 dBFS）
  - 海報封面圖：`renders/poster.png`
  - 互動原始合成碼：`src/composition.html`（100% 確定性 `window.__seek(t)`）
- **安全備註**：所有 API 憑證僅透過本機環境變數讀取，本帳本與專案目錄內均**不含任何金鑰明文**。

---

## 一、AI 旁白生成紀錄（OpenAI `gpt-realtime-2.1` · `marin` 溫和清晰繁體中文女聲）

- **合成引擎**：OpenAI Realtime API (`wss://api.openai.com/v1/realtime?model=gpt-realtime-2.1`)
- **語音角色**：`marin`（PCM16 24kHz 輸出 → `scripts/gen_voice_marin.mjs` 落盤 → `scripts/mix_audio.py` 去頭尾靜音、1.15× 微幅緊湊節奏與高通/限幅處理）

| 鏡頭 | 實際時間軸（s） | 繁體中文台詞 | OpenAI Response ID | 處理後音檔 |
|---|---|---|---|---|
| S01 | `0.000 – 3.184` | 文件越存越多，卻找不到出處嗎？ | `resp_Ew4lg2KGGfASoXPa6zMc6` | `assets/voice/paced/S01.wav` |
| S02 | `3.184 – 6.110` | 上傳檔案，先鎖定不可變原件。 | `resp_Ew4lln2p07gsnMmPTh71U` | `assets/voice/paced/S02.wav` |
| S03 | `6.110 – 9.832` | 系統自動切分證據，嚴格校驗結構。 | `resp_Ew4loHQTdwAOnyl6uDoZ6` | `assets/voice/paced/S03.wav` |
| S04 | `9.832 – 13.288` | 經你輕量審核，發佈新版本快照。 | `resp_Ew4lrwhFj6VS96Dkn7MhO` | `assets/voice/paced/S04.wav` |
| S05 | `13.288 – 16.671` | 每條規則獨立成頁，版本關聯清晰。 | `resp_Ew4lu411Nl8VeEeuDp5bh` | `assets/voice/paced/S05.wav` |
| S06 | `16.671 – 20.074` | 提問時，每個結論都附上引用編號。 | `resp_Ew4lxDZg4GUuu1APWgYbB` | `assets/voice/paced/S06.wav` |
| S07 | `20.074 – 23.673` | 點開編號，直接核對原文精確位置。 | `resp_Ew4m1PCTHsZwXzY3WANNZ` | `assets/voice/paced/S07.wav` |
| S08 | `23.673 – 27.728` | 切進三維圖譜，全局關聯一目了然。 | `resp_Ew4m43QyHNPuswFIO7LAS` | `assets/voice/paced/S08.wav` |
| S09 | `27.728 – 31.613` | 雙進程安全隔離，金鑰全程加密守護。 | `resp_Ew4m74qKsLNJ1tH5ebbiK` | `assets/voice/paced/S09.wav` |
| S10 | `31.613 – 35.147` | 接入十五家供應商與百萬上下文。 | `resp_Ew4mArLpGwTIH4Glphx9f` | `assets/voice/paced/S10.wav` |
| S11 | `35.147 – 39.310` | 雙擊腳本一鍵啟停，資料留在自己手中。 | `resp_Ew4mEwcwu8Ie6mhAXvpXq` | `assets/voice/paced/S11.wav` |
| S12 | `39.310 – 43.403` | 立即開啟，讓每份資料都能說出證據。 | `resp_Ew4mHkiPxnkIydBB9h2Zu` | `assets/voice/paced/S12.wav` |

---

## 二、背景配樂與授權來源（免費無版權可商用）

- **採用曲目**：Mixkit — *Digital Clouds*
- **來源連結**：`https://assets.mixkit.co/music/175/175.mp3`
- **本地快取**：`assets/bgm/digital_clouds_175.mp3`
- **授權條款**：Mixkit Free Stock Music License（免費無版權，允許免費使用於商業與教學專案影片、不需額外標註版稅）
- **選曲量測依據**：經 5 秒分段響度剖析，0–25s 穩定維持約 `-14 LUFS` 俐落科技鋪底，30–45s 自然抬升至 `-11.6 LUFS` 呼應全片技術高潮與片尾 CTA。
- **混音策略**：旁白主軌＋配樂自動側鏈閃避（sidechain ducking，`threshold=0.025, ratio=4.5, attack=45ms, release=280ms`）＋片尾優雅淡出，最終兩段式 EBU R128 正規化至 **`-15.5 LUFS`、真峰值 `-2.2 dBFS`、動態範圍 `1.8 LU`**。

---

## 三、轉場音效（SFX）與濾波處理

所有轉場音效取自本機 `media-use` 內建免版稅音效庫，並一律經 `highpass=180Hz, lowpass=10kHz` 頻段清洗以消除刺耳高頻與低頻濁音：
- `assets/sfx/whoosh_clean.wav`（取自 `whoosh.wav`）：用於關鍵場景切換與抽屜展開
- `assets/sfx/rise_clean.wav`（取自 `riser.wav`）：用於進入 S08 深色 3D 圖譜高潮前導
- `assets/sfx/click_clean.wav`（取自 `click.wav`）：用於 `[1]` 引用核對與 `平台快速啟閉.bat` 啟動確認

---

## 四、真實系統實拍畫面來源（零偽造 UI）

全部 7 張產品畫面均直接擷取自本機運行中的繁體中文版 `FF-LLM-Wiki 知識庫（優化版）`（`http://127.0.0.1:8765`）：
1. `assets/screens/sources.png` — 資料管理頁面（67 份已入庫不可變原件＋185 頁大模型面試題庫）
2. `assets/screens/review.png` — 實測編譯任務 `RUN-4D23D19B8D274BBFAFE2FA3553DC48EF` 輕量審核抽屜（185 證據片段 / 18 新增知識 / 12 有效關係）
3. `assets/screens/knowledge.png` — 三欄 Wiki 知識頁面（`可用庫存` · `K-CATALOG-AVAILABLE-INVENTORY` · `KS-RETAIL-SERVICE-1.1`）
4. `assets/screens/chat.png` — 帶引用知識問答（`工單有哪些主要狀態？` · `證據充分` · `採用 1 / 檢索 7` · `[1]`）
5. `assets/screens/evidence.png` — 原文證據反白抽屜（字元級上下文高亮定位）
6. `assets/screens/graph.png` — WebGL 3D 力導向知識圖譜（168 知識節點 / 462 關聯邊 / 右側屬性詳情卡）
7. `assets/screens/settings.png` — `pi-ai` 多模型選型設定頁（OpenAI API `gpt-6-luna` 連線可用＋AES-256-GCM 隱私說明）
