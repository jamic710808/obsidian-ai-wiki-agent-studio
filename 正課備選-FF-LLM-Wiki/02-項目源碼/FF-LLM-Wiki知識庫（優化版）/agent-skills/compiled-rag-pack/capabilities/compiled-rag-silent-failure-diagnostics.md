# GBrain 靜默失敗排錯（跑通了但結果是錯的）

## 何時使用

GBrain / 編譯式管線**命令都 EXIT:0、看起來跑通了，但結果不對**時：查不到該有的頁、圖裡缺邊、
隔離沒生效、調度器不觸發、維度報錯。這類失敗**多數不拋異常、靜默地錯**——最獨家、全網檢索不到，按症狀定位根因。

## 症狀 → 根因 → 修復（按你看到的現象查）

**A. "庫裡明明有這頁，卻查不到 / 檢索不可見"**
- 根因：sync 進來的新 chunk 沒回填 embedding，對檢索不可見。
- 修復：鏈上 `gbrain embed --stale`（冪等，只補沒 embedding 的 chunk）。它也是網絡故障的安全網——若某輪 embed 遇 SSL 抖動 7/10 失敗，下一輪 `embed --stale` 會把掉隊 chunk 補回到 100%。

**B. "圖裡該有的邊沒有 / extract 返回 0 條邊且不報錯"**
- 根因：wikilink 寫成裸 `[[名字]]`，GBrain 鏈接正則只匹配 `[[目錄/slug]]` 且目錄須在白名單（people/companies/meetings/concepts…），裸名被靜默忽略。
- 修復：全改帶前綴 `[[people/garry-tan]]` 並建對應實體存根頁（wikilink 必須指向真實存在的頁）。原則：**顯式聲明 > 語義推斷**，它不會猜"Garry Tan 就是 people/garry-tan"。
  改完後兩步收尾：`gbrain put <slug>` 觸發該頁寫入即重連（看 `auto_links` 的 removed/新增確認邊真的長出來）；
  跑 `scripts/verify_source_immutability.py <項目目錄>` 批量檢出殘餘裸 slug，防漏網。

**C. "第一次 sync 根本沒增量、比全量還慢，是不是壞了"**
- 根因：`gbrain import` 不建 git 書籤，第一次 `sync --repo` **必然全量掃描**建 checkpoint。這是正確過渡不是 bug。
- 修復：無需修。真 O(diff) 增量發生在**第二次** sync 起。小規模下第一次因含 embedding 甚至更慢——增量價值在"建書籤後每次只掃變化量"，大規模才見數量級優勢。

**D. "macOS 上腳本一啟動就被殺，日誌見 EXIT:143"**
- 根因：EXIT:143 = 收到 SIGTERM。macOS crontab 是 setuid root，在非交互非 TTY 環境被系統直接 SIGTERM。
- 修復：改用 launchd LaunchAgent（用戶級、無需 root、無需 TTY）；`launchctl load` 返回 `EXIT:0`、`launchctl list <Label>` 可見即裝好。

**E. "調度器明明觸發了（日誌有時間戳），但每輪寫入都 Operation not permitted"**
- 根因：launchd 跑在沙箱會話，對可移動盤（exFAT 外接 SSD/U 盤）無寫權限；PGLite 的 WASM 運行時也在 exFAT 上報 `PGLite failed to initialize its WASM runtime`（exFAT 不支持 mmap/POSIX 文件鎖，各種 workaround 無效）。
- 修復：源倉庫與 brain 都放本機 APFS（macOS `/tmp` 也是 APFS）；別放外接 exFAT 盤。

**F. "cron 裡一跑就找不到 gbrain / 連不上 Key，手動跑卻正常"**
- 根因：cron/launchd 沒有你登錄 shell 的 PATH 與環境變量。
- 修復：腳本里 gbrain 用絕對路徑（或手設 PATH），`GBRAIN_HOME` 與 API Key 必須顯式 `export`。

**G. "寫操作（註冊客戶端/寫頁）超時 Timed out waiting for PGLite lock"**
- 根因：PGLite 單寫入引擎，`gbrain serve` 進程持有寫鎖，寫操作撞鎖。
- 修復：套路是**寫操作前先停 serve → 寫完重啟 serve**；cron 腳本開頭 `pkill -f "gbrain serve"`。

**H. "doctor 報 health 25~45/100，是不是建庫失敗了"**
- 根因：低分常來自 opt-in 功能未啟用、schema coverage 不滿、或 PGLite 模式跳過 Supabase 專屬檢查項（oversized_pages/scraper_junk_pages）——都是正常扣分。
- 修復：**只看 embeddings 是否 100% 覆蓋 + 0 stale**。100% 即檢索正常，低分是"優化空間"。真正要警惕的是 embeddings coverage 某天跌破 100%（schema drift 信號）。

**I. "ChromaDB 報 Collection expecting embedding with dimension of 1024, got 384"**
- 根因：用了 `collection.query(query_texts=...)`，ChromaDB 觸發內置 all-MiniLM-L6-v2（384 維），與建庫的 1024 維不匹配。
- 修復：改 `collection.query(query_embeddings=[<自己算的 1024 維向量>])`，把 embedding 顯式握在手裡。

**J. "DashScope embedding 報 400 BadRequestError"**
- 根因：`text-embedding-v3` 走 compatible-mode/v1 時 batch_size 上限是 **10**，一批傳 20+ 文檔就 400。
- 修復：自定義 embedding function 的 `__call__` 裡把 batch_size 設為 10（不是 25）。

**K. "路由器/LLM 分類靜默不生效，總走規則兜底"**
- 根因：DeepSeek 推理模型先在 `reasoning_content` 做鏈式推理（約 187 token），`max_tokens` 設太小（如 10/200）→ token 全耗在推理上、`content` 為空字符串 → 靜默回落兜底。
- 修復：`max_tokens` 改 1500（推理約 187 + 輸出餘量）、timeout 60s。

**L. "跨域 both 查詢 wiki 路 0 命中 / 多詞查詢 No results"**
- 根因：GBrain 的 BM25 對多詞查詢要求所有 token 全命中；跨域查詢含 wiki 語料沒有的 RAG 域詞（"工單/incidents"）→ 0 命中；tokenmax autocut 遇低信號詞還會把結果截空。
- 修復：這是預期行為——融合降級為 `rag_only` 單路並文檔化"wiki 路無命中"；核心演示用純 wiki 域詞觸發 full fusion。

**M. "用 import --source 分 source，頁面卻全落到 default"**
- 根因：`gbrain import --source <id>` 會靜默忽略 `--source`，命令不報錯但路由失效。
- 修復：source 路由必須走 `gbrain sync`（基於 git）；各 corpus 子目錄先 `git init` + commit，再 `gbrain sync --source <id> --no-pull`；用 `gbrain sources status` 核驗頁數分佈。

## 反模式

- ❌ 看到命令 EXIT:0 就當成功——這類失敗恰恰在退出碼為 0 時靜默出錯，必須核驗實際產物（邊數、source_id、embeddings 覆蓋率）。
- ❌ 看到低 health_score 或"第一次 sync 沒增量"就推倒重建——先判 embeddings 是否 100%、是否第二次 sync，多半是預期現象。
- ❌ 把靜默失敗歸咎於 macOS 版本 bug 或玄學——EXIT:143 是 SIGTERM、exFAT 是文件系統限制、0 邊是前綴問題，每一條都有確定根因。
- ❌ 靠反覆 `curl` 測 Key 排 import auth fail——多 brain 下 `gbrain config set` 寫進默認 `~/.gbrain` 而非 `GBRAIN_HOME` 的庫，要把 `provider_base_urls` 直接寫進目標 brain 的 config.json。

---

來源：賦範空間 大模型應用與開發實戰課 - 編譯式RAG第三節課：用 GBrain 搭建你的第二大腦（配套《自動化增量管線部署指南》§8 踩坑小結 · 《混合架構實現指南》§7.3 · 《團隊大腦部署指南》踩坑速查表）。速查見 references/gbrain-cli-and-pitfalls.md。
