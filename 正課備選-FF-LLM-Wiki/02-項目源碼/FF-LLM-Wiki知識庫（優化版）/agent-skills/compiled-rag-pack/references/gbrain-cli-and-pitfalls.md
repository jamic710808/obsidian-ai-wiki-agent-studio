# GBrain CLI 與踩坑速查表

> 編譯式 RAG / GBrain 進階部署（自動化管線 · 混合架構 · 團隊隔離）的命令與靜默失敗查表。
> 用途：查命令 flag、查症狀根因、查配置默認值。不講原理——原理見各能力文件與課程知識庫。

## 目錄

- [1. 常用命令速查](#1-常用命令速查)
- [2. sync flag 速查](#2-sync-flag-速查)
- [3. 靜默失敗症狀 → 根因 → 修復](#3-靜默失敗症狀--根因--修復)
- [4. 配置與默認值（易踩）](#4-配置與默認值易踩)
- [5. 維度與 embedding 對照](#5-維度與-embedding-對照)
- [6. OAuth 隔離權限映射模板](#6-oauth-隔離權限映射模板)
- [7. 實測量化數字（價值錨點彈藥）](#7-實測量化數字價值錨點彈藥)
- [8. 環境前提硬約束](#8-環境前提硬約束)

---

## 1. 常用命令速查

| 命令 | 作用 | 備註 |
|------|------|------|
| `gbrain init --pglite --embedding-model <m> --embedding-dimensions <d>` | 建庫 | 必顯式給維度，否則默認檢測 OPENAI_API_KEY 用 1536 |
| `gbrain reinit-pglite --embedding-model <m> --embedding-dimensions <d> --yes` | 重建專用庫 | 管線專用 brain 用它顯式覆蓋維度 |
| `gbrain import <repo> [--no-embed]` | 全量編譯 O(n) | `--source` 參數在 import 上**靜默失效**，勿用 |
| `gbrain sync --repo <path>` | 增量編譯 O(diff) | 基於 git；第一次必全量建 checkpoint |
| `gbrain sync --source <ns> --no-pull` | 按 source 路由同步 | 目錄須先 git init+commit |
| `gbrain embed --stale` | 回填缺失 embedding | 冪等安全網，cron 必鏈 |
| `gbrain extract all` / `extract --stale` | self-wiring 建圖 | 零 LLM，純正則解析 wikilink |
| `gbrain doctor [--json]` | 健康巡檢 | `--json` 配 `2>/dev/null` 保證純 JSON |
| `gbrain stats` / `list [--limit N]` | 頁數/列表 | list 默認只顯 50，看全加 `--limit 100` |
| `gbrain query <q> --no-expand` | 檢索 | 必加 `--no-expand` 防多查詢跑掛 CPU |
| `gbrain sources add <ns> --path <dir>` | 註冊 named source | 默認 `federated: false`（默認隔離） |
| `gbrain sources status` | source 頁數分佈看板 | 唯一能發現 source 路由失效的核驗 |
| `gbrain serve --http --port 3131` | 起 OAuth HTTP MCP | 持寫鎖，寫操作前須停它 |
| `gbrain auth register-client <c> --source <w> --federated-read <r1,r2>` | 註冊 scoped 客戶端 | `--source`=寫權限，`--federated-read`=讀權限 |
| `gbrain migrate --to supabase` | 遷 Postgres | 連本地自託管 Postgres，不需雲賬號 |
| `gbrain connect <mcp-url> --token <t>` | 生成 AI 助手接入命令 | teammate 真實使用路徑走 MCP HTTP |

## 2. sync flag 速查

| flag | 作用 |
|------|------|
| `--repo <路徑>` | 指定 git 倉庫路徑（增量的核心） |
| `--full` | 強制全量重 sync（對照基準用） |
| `--no-embed` | 跳過 embedding 步驟 |
| `--no-pull` | 不 git pull（本地源倉庫常用） |
| `--retry-failed` | 重試上輪失敗頁 |
| `--watch --interval N` | 輪詢模式（自帶簡易定時） |
| `--json` | 結構化輸出（jq 解析） |
| `--yes` | 非交互（cron 腳本必用，否則卡確認提示） |

> `sync --help` 末尾提示：**PGLite 單寫入，大批量 sync 前先停 `gbrain serve`。**

## 3. 靜默失敗症狀 → 根因 → 修復

| 症狀 | 根因 | 修復 |
|------|------|------|
| 庫有頁卻查不到 | 新 chunk 沒回填 embedding | `gbrain embed --stale`（冪等） |
| extract 返回 0 邊不報錯 | 裸 `[[名字]]` 無目錄前綴，不在白名單被靜默忽略 | 改 `[[目錄/slug]]` + 建實體存根頁 |
| 第一次 sync 沒增量/更慢 | import 不建 git 書籤，首次 sync 必全量建 checkpoint | 無需修，第二次起真 O(diff) |
| macOS 腳本啟動即被殺 EXIT:143 | crontab setuid root 非 TTY 被 SIGTERM | 改用 launchd LaunchAgent |
| 調度觸發但每輪寫入 Operation not permitted | launchd 沙箱對 exFAT 可移動盤無寫權限 | 源倉庫+brain 放本機 APFS |
| PGLite failed to initialize WASM runtime | exFAT 不支持 mmap/POSIX 文件鎖 | brain 放 APFS，別放外接 exFAT |
| cron 裡找不到 gbrain/連不上 Key | cron 無 shell PATH/環境 | 絕對路徑 + 顯式 export GBRAIN_HOME/Key |
| 寫操作 Timed out waiting for PGLite lock | serve 持寫鎖，PGLite 單寫者 | 停 serve→寫→重啟 serve |
| doctor 25~45/100 | opt-in 未啟用/schema coverage/PGLite 跳過 Supabase 檢查 | 只看 embeddings 100%，低分是優化空間 |
| ChromaDB dimension 1024 got 384 | `query_texts` 觸發內置 384 維 MiniLM | 用 `query_embeddings=[1024 維]` |
| DashScope 400 BadRequestError | compatible-mode/v1 batch_size 上限 10 | batch_size 設 10（不是 25） |
| LLM 路由靜默走兜底 | 推理模型 token 全耗在 reasoning，content='' | `max_tokens`≥1500、timeout 60s |
| 跨域 both 查詢 wiki 路 0 命中 | BM25 要求全 token 命中，wiki 無 RAG 域詞 | 降級 rag_only + 文檔化（預期分支） |
| import --source 頁面全落 default | `import --source` 靜默忽略參數 | 走 `gbrain sync`（基於 git） |
| 多 brain import 全 auth fail | `config set` 寫進默認 ~/.gbrain 非 GBRAIN_HOME 庫 | python3 直接寫 provider_base_urls 進目標 config.json |
| 越權寫不報錯 | 寫隔離是"路由到 write_source"非"拒絕" | 核驗實際落點，別等異常 |
| auth list 看不到 OAuth client | 只列 legacy bearer token | 看 `doctor` 的 client 數或 serve banner `Clients: N` |
| MCP HTTP 無法 json.loads | 返回 SSE `data: {...}` 含控制字符 | 取 `data: ` 偏移後再解析 |

## 4. 配置與默認值（易踩）

| 配置項 | 默認/陷阱 | 正確做法 |
|--------|-----------|----------|
| embedding 維度 | init 檢測 OPENAI_API_KEY → 默認 1536 | 顯式 `--embedding-dimensions 1024` |
| `provider_base_urls.dashscope` | init 重建後 config 缺此字段 | `gbrain config set provider_base_urls.dashscope https://dashscope.aliyuncs.com/compatible-mode/v1` |
| DashScope batch_size | compatible-mode/v1 上限 10 | embedding function 內設 10 |
| source `federated` | 新 source 默認 false（默認隔離） | 顯式 `--federated-read` 才放行 |
| think MCP 工具 | 需 write scope，僅 read 會被拒 | 註冊給 `--scopes "read write"` |
| `StartInterval`(launchd) | 演示用 120 秒 | 生產改 900（15 分鐘）以上 |
| RRF `k_const` | 架構級融合 | 60（Cormack & Clarke 2009） |
| ChromaDB 持久化目錄 | 放 /tmp 重啟被清 | 生產放穩定 APFS 路徑 |

## 5. 維度與 embedding 對照

| 模型 | 維度 | 場景 |
|------|------|------|
| dashscope:text-embedding-v3 | 1024 | 本課主用；多語言，跨語言可比（distance 偏高一點） |
| OpenAI（init 默認檢測） | 1536 | 未顯式指定時被自動選中的坑 |
| ChromaDB 內置 all-MiniLM-L6-v2 | 384 | `query_texts` 誤觸發的維度不匹配來源 |

> 混合架構鐵律：雙源必須用**同一個 embedding 模型 + 同一產品域**，否則向量不在同一幾何空間、分數不可比。

## 6. OAuth 隔離權限映射模板

| 客戶端 | 寫(--source) | 讀(--federated-read) | 角色語義 |
|--------|--------------|----------------------|----------|
| alice | customers | customers, shared | 銷售：碰不到內部敏感 |
| bob | internal | internal, shared | 運維：讀內部，碰不到客戶私有 |
| carol | shared | shared, customers, internal | 法務/HR：全 source 可讀 |
| lawyer-on-acme | matters-acme | matters-acme, shared-precedent | 律所利益衝突牆：搜 Zenith 案零命中 |
| compliance-officer | shared-precedent | 全 source | 合規官全卷可讀 |

核驗規則：每條命中 `source_id` ∈ 該憑證 `federated_read` 集，任一越界即 leak = FAIL。

## 7. 實測量化數字（價值錨點彈藥）

| 數字 | 含義 | 出處 |
|------|------|------|
| 約 21 倍 token | 編譯式查詢 ≈165 萬 vs 向量 RAG ≈7.9 萬 | arxiv 2605.18490 |
| 入庫 token ≈ 0 | self-wiring 零 LLM，增量只算 embedding | 自動化管線三筆賬 |
| 增量 sync ≈ 一秒級 | 只掃變化頁；全量隨規模到分鐘量級 | 快約一個數量級 |
| 60 頁 / 67 chunk | 混合架構 wiki 側穩定核心 | 混合架構實測 |
| 105 文檔 / 1172 chunk | 混合架構 RAG 側易變長尾 | 工單414/changelog391/事故292/會議75 |
| 路由 11/11=100% vs 6/9=66% | zero-shot 路由準確率依賴措辭分佈 | both 型措辭偏 wiki 時全誤判 |
| 三形態命中 0.11/1.00/0.44 | 純 wiki/純 RAG/混合——混合非"總召回最高" | 混合價值在跨界質量非召回數 |
| 100 頁 / 3 source | 團隊 brain 隔離靶子規模 | ≥5 敏感 internal 頁 |
| 合成耗時約 7.0s | 端到端混合問答帶來源標註 | 混合架構環節 4 |

## 8. 環境前提硬約束

- **brain 與源倉庫放本機 APFS**（macOS `/tmp` 也是 APFS），絕不放外接 exFAT SSD/U 盤（WASM + launchd 雙重失敗）。
- **macOS 調度用 launchd LaunchAgent**，不用 crontab（EXIT:143 SIGTERM）。
- **PGLite 單寫者**：任何寫操作前停 `gbrain serve`。
- **多人併發才遷 Postgres**：`pgvector/pgvector:pg16` + `migrate --to supabase`（本地自託管，不需雲賬號）；隔離邏輯與後端無關。
- **訪問控制在 SQL 層**：`federated_read` 強制過濾 source_id，不靠大模型自覺。

---

來源：賦範空間 大模型應用與開發實戰課 - 編譯式RAG第三節課：用 GBrain 搭建你的第二大腦（§7.1/7.2/7.3 及配套《自動化增量管線部署指南》《混合架構實現指南》《團隊大腦部署指南》）。
