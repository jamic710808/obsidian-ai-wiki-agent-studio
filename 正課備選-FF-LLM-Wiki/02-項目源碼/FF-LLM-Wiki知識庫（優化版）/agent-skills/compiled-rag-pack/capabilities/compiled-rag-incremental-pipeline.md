# 搭多源自動化增量編譯管線（cron / launchd）

## 何時使用

知識源**持續在變、來自多個地方、想無人值守地被吸收進庫**（筆記每天寫、工單每天來、會議每天開）時，
把「多源進場 → 增量編譯 → 定時調度 → 健康巡檢」固化成一條自己運轉的流水線。庫若基本一次性建好、偶爾手動 `gbrain import` 就夠——**不要上這條管線**（過度工程）。

## 核心流程

一條完整管線是把已會的零件串成一臺能持續運轉的機器，四個環節強依賴、順序不能亂：

```
多個數據源 → 一個 git 源倉庫 → 增量 sync → embed --stale → self-wiring extract → doctor 自檢
(筆記/郵件/會議)   (源真相·APFS)   (只編譯變化頁)  (回填向量·安全網)  (零 LLM 建圖)      (健康巡檢)
                        ↑ 調度器 launchd(mac)/cron(linux) 定時觸發
```

**環節 1 · 多源進場**
- [ ] 專用 brain 與日常庫隔離：`GBRAIN_HOME=~/.gbrain-pipeline`（**必須本機 APFS 路徑**，不放外接 exFAT 盤，見診斷能力）。
- [ ] init 時**顯式指定 embedding 維度**：`reinit-pglite --embedding-model dashscope:text-embedding-v3 --embedding-dimensions 1024 --yes`——否則會默認檢測 `OPENAI_API_KEY` 用 1536 維，維度對不上後續 embed 報錯。
- [ ] 每個連接器把一類源轉成帶 frontmatter 的 markdown 寫進 git 源倉庫子目錄；留 `--start-idx` 增量接口避免重名。
- [ ] wikilink 全寫帶目錄前綴 `[[people/garry-tan]]` 並建對應實體存根頁——裸 `[[名字]]` 會靜默 0 邊（前綴紅線見約束能力）。
- [ ] 建 baseline：`gbrain import <repo> --no-embed` → `gbrain embed --stale` → `gbrain extract all` → `gbrain doctor --json > doctor-baseline.json`。

**環節 2 · 增量編譯（每輪的核心鏈，一步不能省）**
```bash
git -C "$REPO" add --all && git -C "$REPO" commit -m "cycle $(date +%s)" || true  # 沒 commit 的文件不會被 sync
gbrain sync --repo "$REPO" --no-pull --retry-failed --yes   # 增量：git diff 只編譯變化頁
gbrain embed --stale       # 鏈式必須：新 chunk 不回填 embedding 對檢索就不可見
gbrain extract --stale     # self-wiring 自動建圖
```
- `sync --repo` 靠 git commit 為錨點判斷"哪些文件變了"；**第一次 sync 必然全量掃描建 checkpoint，第二次起才真 O(diff) 增量**（不是 bug，見診斷能力）。
- 冪等：源無變化時 sync 返回 "Already up to date"（O(1) git HEAD 比較），可放心讓調度器反覆觸發。

**環節 3 · 定時調度**
- [ ] 寫一個 cron 包裝腳本（骨架見 `assets/cron-pipeline.sh.template`）：開頭 `pkill -f "gbrain serve"`（PGLite 單寫入防寫鎖）、**顯式 export** `GBRAIN_HOME`/Key/PATH（cron 無 shell 上下文）、路徑含空格加引號。
- [ ] **macOS 用 launchd LaunchAgent，不用 crontab**（crontab 在非 TTY 被 SIGTERM 殺掉，見診斷能力）；plist 模板見 `assets/launchd-pipeline.plist.template`。
- [ ] `StartInterval` 生產改 900（15 分鐘）以上，演示用的 120 秒不要上生產。
- [ ] `launchctl load` 返回 `EXIT:0` 且 `launchctl list <Label>` 可見 = 調度器裝好。

**環節 4 · 健康巡檢**
- [ ] 每輪 `gbrain doctor --json 2>/dev/null > doctor-$(date +%s).json`（`2>/dev/null` 保證純 JSON，否則 jq 解析被 phase 日誌汙染）。
- [ ] 判讀核心指標：**只看 embeddings 是否 100% 覆蓋**——100% 即檢索正常，低 health_score 是"優化空間"不是"損壞"（見診斷能力）。

**校驗環（部署後必過，證明閉環沒斷）**：寫一篇含獨特關鍵詞的探針文檔 → 跑一輪管線 → `gbrain query "獨特關鍵詞" --no-expand` 命中即閉環成立。讓它連跑 ≥3 輪，看頁數/邊數單調淨增 = 持續生長的字面證據。一鍵跑 Run `scripts/check_pipeline_health.py doctor-latest.json`（斷言 embeddings 100% 且 0 stale，紅項先修）。

## 反模式

- ❌ 把源倉庫放外接 exFAT SSD/U 盤——launchd 沙箱對可移動盤無寫權限，每輪靜默 `Operation not permitted`。源倉庫與 brain 都放本機 APFS（`~/` 下）。
- ❌ cron 腳本里省掉 `embed --stale`——sync 進來的新 chunk 不回填 embedding 就"庫裡有頁查不到"，它還是網絡故障時的冪等安全網。
- ❌ 連接器寫了文件卻沒 `git commit` 就指望被 sync——增量 sync 以 git commit 為錨點，沒 commit 的文件對 sync 根本不存在。
- ❌ 把這條管線當"配一次永久不管"——它能無人值守地**運轉**，但不能無人值守地**保持健康**；低入庫成本是用持續的 schema 紀律與格式維護換來的，set-and-forget 是神話。

---

來源：賦範空間 大模型應用與開發實戰課 - 編譯式RAG第三節課：用 GBrain 搭建你的第二大腦（§7.3 cron 自動化編譯管線 · 配套《自動化增量管線部署指南》四環節）。深度原理見課程知識庫《編譯式 RAG 自動化管線》頁。
