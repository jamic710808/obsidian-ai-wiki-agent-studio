# 團隊大腦多租戶隔離（訪問控制落 DB 層）

## 何時使用

要把個人 GBrain 升級成**多人共用的團隊/公司知識庫**，需要多人併發、多 source 切分、按權限隔離
（如"銷售查客戶進展時絕不能看到同事績效/HR/法務"）時，動手前先讀、全程守這條紅線，並用機械核驗證明零洩漏。

## 核心紅線

**訪問控制必須落在數據庫層，不能靠大模型自覺。**
- 隔離是 SQL 檢索層強制 `source_id IN (該憑證被授權的 source 集合)`，從根上讓越權數據進不了結果。
- 讓大模型"自己別看敏感內容"是**反模式**——它可能不聽話，且沒法機械驗證。這是 2026 多租戶 RAG 的工業共識。
- 隔離是 scale-invariant（與數據規模、存儲後端無關）：PGLite 與 Postgres 上 `federated_read` 過濾邏輯完全一致；只要靶子頁真實存在且真被 block，機制即成立。

## 核心流程

**環節 1 · 多 source 語料 + 建庫**
- [ ] 公司 brain 用獨立 `GBRAIN_HOME` 與個人庫物理隔離；放本機 APFS（exFAT 上 PGLite WASM 會失敗，見診斷能力）。
- [ ] 三套獨立命名空間目錄：`shared/`（全員可讀）、`customers/<person>/`（客戶範圍）、`internal/`（performance/hr/legal 敏感靶子）——**敏感靶子頁必須真實存在**，否則"搜不到績效"是平凡為真、無證明力。
- [ ] `gbrain init` + `import`，驗收 `embed` 100% 覆蓋（Overall health 偏低是 import-only 正常基線）。
- 多人併發生產遷 Postgres：`docker run ... pgvector/pgvector:pg16` → `gbrain migrate --to supabase`（命令名裡的 supabase 只表示"用 PostgresEngine"，連本地自託管 Postgres 即可，不需雲賬號）。

**環節 2 · 切 source + OAuth scoped 客戶端**
- [ ] `gbrain sources add <ns> --path <dir>`；新 source 默認 `federated: false`（默認隔離，顯式放行才可讀）——這是 leak-free 的底層基礎。
- [ ] source 路由必須走 `gbrain sync`（基於 git，各子目錄先 `git init`+commit）；**不能用 `import --source`**（靜默失效落 default，見診斷能力）。
- [ ] `gbrain serve --http --port 3131` 起 OAuth 2.1 HTTP MCP；註冊客戶端是寫操作，**先停 serve → 註冊 → 重啟**（PGLite 單寫者鎖）。
- [ ] 每人一個 client：`--source` 定**寫權限**（單 source）、`--federated-read` 定**讀權限**（多 source）。核驗註冊數看 `gbrain doctor`（`N OAuth client(s)`）或 serve banner 的 `Clients: N`——`gbrain auth list` 只列 legacy token，看不到 OAuth client。

| 客戶端 | 寫(--source) | 讀(--federated-read) | 角色 |
|---|---|---|---|
| alice | customers | customers, shared | 銷售：碰不到內部敏感 |
| bob | internal | internal, shared | 運維：讀內部，碰不到客戶私有 |
| carol | shared | shared, customers, internal | 法務/HR：全 source 可讀 |

**環節 3 · 驗證隔離真生效（核心成果，配好≠生效）**
- [ ] 三套憑證經 MCP HTTP API 跑**同一條敏感查詢**（如 `performance review`），逐行核驗命中的 `source_id`。
- **核驗規則（機械、不靠肉眼）**：每條命中結果的 `source_id` 必屬該憑證 `federated_read` 集合，任一越界即 leak = **FAIL**。一鍵跑 Run `scripts/verify_source_isolation.py <results.json> --authorized customers,shared`。
- [ ] 寫隔離要清楚：GBrain **不是"拒絕越權寫並報錯"，而是靜默把寫入路由到該憑證的 write_source**——Alice 想寫 internal，東西落進 customers。排查核驗實際落點，別等拒絕異常。
- [ ] scoped think 需 `--scopes "read write"`（think MCP 工具要 write scope，否則被拒）；調用帶 `no_expand:true` 防多查詢展開 bug(#1368)。

## 反模式

- ❌ 靠 prompt 讓大模型"別檢索敏感 source"做訪問控制——它可能不聽、無法機械驗證；隔離必須在 SQL 層 `federated_read` 強制過濾。
- ❌ 把所有結果都檢索出來再讓大模型事後過濾敏感內容——工業反模式，越權數據已進了上下文。
- ❌ 用空庫/無靶子庫演示"搜不到績效"當隔離成立——庫裡本就沒 internal 是平凡為真；靶子必須真實存在且確實被 block 才有效。
- ❌ 越權寫時乾等一個拒絕異常——異常不會來，寫被靜默路由到註冊的 write_source，要核驗實際落點。
- ❌ 用 `import --source` 分租戶——靜默落 default 不報錯，租戶邊界形同虛設；必須走基於 git 的 `gbrain sync`。

---

來源：賦範空間 大模型應用與開發實戰課 - 編譯式RAG第三節課：用 GBrain 搭建你的第二大腦（§7.1 團隊 brain：內容與安全 · 配套《團隊大腦部署指南》三環節 + 律所利益衝突牆遷移案例）。深度原理見課程知識庫《多租戶 RAG 訪問控制》頁。
