## v1.2.0 (2026-07-13) 編譯質量加固：產物形態標準 + 源層"一件不增"（學員實測反饋驅動）

學員實測發現三類問題：編譯產物 1:1 復刻源文件、缺互鏈導致檢索落空、新文件誤落 raw/。本次全部修復：

### 能力強化
- 搭三層編譯閉環（方法）：新增**編譯產物形態標準**——結構（按知識單元重組、禁與源 1:1 對應、新文件只落 wiki/）、
  內容（frontmatter + 提取綜合的結論正文，禁照抄源文）、關聯（互鏈 > 0 且可達、index.md 每頁一行摘要），
  附一票否決自檢項；反模式新增"1:1 平移 + 只加 frontmatter 不叫編譯"。
- 源不可變紅線（約束）：升級為"一字不改、**一件不增**"——明確編譯的一切新文件（含實體存根頁）只落 wiki/；
  校驗環補 `git status --porcelain -- raw/`（git diff 看不見未跟蹤新文件）。

### 工具腳本
- scripts/verify_source_immutability.py：新增校驗二"源層零新增"（git ls-files --others 抓未跟蹤文件），
  修復"新文件塞進 raw/ 卻全綠通過"的漏檢。

## v1.1.0 (2026-07-03) 深挖迭代：+4 項能力（共 7 項）

聚焦第三節課《用 GBrain 搭建你的第二大腦》三份進階部署指南（自動化增量管線 / 混合架構 / 團隊大腦），補齊首批漏挖的運維、混合、隔離與診斷維度。

### 新增能力
- 搭多源自動化增量編譯管線（方法）：多源→git 源倉庫→增量 sync→embed --stale→self-wiring→doctor→launchd 調度，無人值守持續生長；含部署後閉環校驗。
- GBrain 靜默失敗排錯（診斷）：13 條"命令 EXIT:0 卻結果不對"症狀→根因→修復（查不到/缺邊/sync 不增量/EXIT:143 被殺/exFAT/維度不匹配/隔離失效/推理模型 token）。
- 混合架構選型與落地（決策）：穩定核心走編譯 wiki + 易變長尾走向量 RAG + 查詢路由 + 架構級 RRF 融合 + 來源標註；三降級分支校驗環。
- 團隊大腦多租戶隔離（約束）：訪問控制必須落 SQL 層 federated_read 強制過濾、不靠大模型自覺；source scope + 機械核驗零洩漏（leak=FAIL）。

### 工具腳本
- scripts/check_pipeline_health.py：解析 gbrain doctor --json，斷言 embeddings 100% + 0 stale，區分"低分=優化空間"與"覆蓋率跌破=真故障"。
- scripts/verify_source_isolation.py：給定檢索結果 JSON + 授權 source 集，逐條核驗 source_id 不越界，越界即 leak=FAIL。

### references / assets
- references/gbrain-cli-and-pitfalls.md：CLI 命令 · sync flag · 靜默失敗症狀表 · 配置默認值 · 維度對照 · 實測數字速查（帶目錄）。
- assets/：cron-pipeline.sh 模板 · launchd plist 模板 · thin-client config.json。

## v1.0.0 (2026-07-03) 首發：3 項能力

### 新增能力
- 搭三層編譯閉環 + self-wiring 建圖（方法）：規則層/源層/產物層三層結構，Ingest/Query/Lint 三操作，GBrain 零 LLM 解析 wikilink 建圖。
- 源不可變 + 源變必重編譯 + wikilink 前綴（約束）：三條紅線 + 完成後必過的源不可變自檢校驗環。
- 三元選型：傳統 RAG / 編譯式 wiki / GBrain（決策）：按可治理性而非成本選型，約 20 倍 token 成本直覺，benchmark 不混引。

### 工具腳本
- scripts/verify_source_immutability.py：git 對照源層零改動 + wikilink 前綴齊全的確定性自檢。

### 隨課追加計劃
- GBrain 檢索層調參（RRF 四層加權 · 三檔成本質量模式）隨第二節課深化補入。
- schema 包自定義類型設計隨第三節課補入決策能力。
