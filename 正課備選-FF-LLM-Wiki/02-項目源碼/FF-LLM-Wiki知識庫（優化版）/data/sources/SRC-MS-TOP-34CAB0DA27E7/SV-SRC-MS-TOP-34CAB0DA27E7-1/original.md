---
title: "軟體工程基礎｜訊息佇列與實時通訊"
category: "software"
topic: "訊息佇列與實時通訊"
questionCount: 34
source: "https://github.com/didilili/mianstack"
---

# 軟體工程基礎｜訊息佇列與實時通訊

本原件完整彙整面棧 MianStack「**軟體工程基礎 → 訊息佇列與實時通訊**」專題下全部 **34 篇已作答精華題解**（繁體中文版）。

---

## [Q-6652] Asynq 如何組織非同步任務執行、重試與故障恢復，與通用訊息佇列有何區別？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6652
- **考點聚焦**：任務狀態與可靠重試。客戶端把任務寫入 Redis，Worker 取任務執行並按結果確認或重試；崩潰可能導致重複，任務需業務冪等，再比較通用訊息佇列的消費模型。

## 核心回答

`Asynq` 是基於 `Redis` 的 Go 非同步任務框架。客戶端提交任務型別、載荷與執行選項，Worker 按型別呼叫註冊的處理器；框架管理等待、執行、延遲排程、重試和歸檔。它適合文件解析、通知傳送等可以脫離當前 HTTP 請求執行的工作。

**入隊成功只說明任務被接收，業務是否完成還要看處理結果。** 處理器返回錯誤會觸發有限重試；程序失聯後，過期租約任務也可能被重新執行。因此應按至少一次執行來設計業務冪等，而不能把自動恢復理解為副作用只發生一次。

## 執行與重試怎樣組織

客戶端用 `NewTask` 建立型別和載荷，透過 `Enqueue` 提交；服務端配置併發數與佇列，由 `ServeMux` 分派到處理器。延遲任務先處於 `Scheduled`，到期進入 `Pending`，被領取後進入 `Active`。

處理器成功返回後，預設刪除任務資料；配置 `Retention` 才會保留為 `Completed`。返回錯誤或發生可處理的 panic 後，任務按重試策略等待下一次執行，超過 `MaxRetry` 後進入 `Archived`。`MaxRetry` 表示首次執行之後允許的重試次數；不可恢復錯誤可使用 `SkipRetry` 跳過後續重試。[任務生命週期](https://github.com/hibiken/asynq/wiki/Life-of-a-Task)、[重試選項](https://github.com/hibiken/asynq/wiki/Task-Retry)。

重試需要同時限制次數、等待間隔、執行超時與業務總預算。臨時連線失敗適合退避重試，許可權或配置錯誤通常需要先修正條件。處理器及下游呼叫也要響應取消，設定超時不意味著框架能撤銷已經發生的外部寫入。

## Worker 崩潰後能恢復什麼

以 `v0.26.0` 為例，恢復器檢查租約過期的任務，根據已經重試的次數重新安排執行或歸檔。它恢復的是任務排程，不是從崩潰的 Go 函式中間繼續執行。[恢復器實現](https://github.com/hibiken/asynq/blob/v0.26.0/recoverer.go#L81-L111)。

例如索引寫入已成功，但 Worker 在確認任務前退出，下一次可能再次寫索引。應讓同一邏輯操作使用穩定業務鍵，以唯一約束、冪等更新或下游冪等介面處理重複；遇到結果未知的外部操作，先查詢、對賬，再決定是否重做。任務去重選項不能代替業務副作用邊界上的冪等，Redis 的持久化、故障轉移配置也仍然影響可靠性。

## 與通用訊息佇列有什麼區別

`Asynq` 把“執行某個任務”的客戶端、Worker、定時、重試和管理能力組合起來。通用訊息中介軟體更多提供訊息傳輸與消費協議，具體產品還可能支援廣播訂閱、分割槽日誌或回放；也可以在其上實現任務系統。

因此要按消費關係、回放需求、排程能力和運維條件選型，不能簡單說通用 MQ 都保證順序，或 `Asynq` 天然吞吐更高。無論使用哪一種，都要處理生產失敗、重複消費和業務狀態與訊息確認之間的銜接。

## WeKnora（Go）

### 核心回答

在採用 `Redis/Asynq` 的部署中，`WeKnora` 將文件上傳與耗時的解析、切分、索引分開執行，再透過圖片處理和後處理任務推進文件狀態。任務佇列負責排程與重試，資料庫中的文件記錄負責展示業務進度；**上傳成功、Worker 返回成功、文件最終可用是不同層面的結論。**

### 檔案上傳後任務怎樣執行？

上傳服務先儲存檔案和 `pending` 文件記錄，再把租戶、知識庫、文件與檔案路徑放入 `DocumentProcessPayload`。Worker 的 `ServeMux` 將文件任務交給 `ProcessDocument`，圖片任務和後處理任務交給各自處理器，並由不同階段的佇列與併發池消費。[上傳與入隊](https://github.com/Tencent/WeKnora/blob/92dfa6a1eef2be18df81c2b5fe23bc43e6f3783e/internal/application/service/knowledge_create.go#L158-L280)、[處理器註冊](https://github.com/Tencent/WeKnora/blob/92dfa6a1eef2be18df81c2b5fe23bc43e6f3783e/internal/router/task.go#L240-L335)。

文件解析、切分和索引後，有圖片則分派圖片處理任務，之後銜接後處理；沒有圖片也有直接進入後處理的路徑。文件與後處理選項均設定 `MaxRetry(3)`，即首次失敗後最多再重試三次，並設定執行超時。[任務選項](https://github.com/Tencent/WeKnora/blob/92dfa6a1eef2be18df81c2b5fe23bc43e6f3783e/internal/application/service/knowledge_task_options.go#L11-L27)。

### 失敗後一定會重試嗎？

不會。`Asynq` 根據處理器返回值判斷失敗，不會自行理解資料庫中的 `failed`：

- 可重試的解析或索引錯誤返回 `error`，交給框架安排重試；已有完成記錄、失效嘗試等則按具體條件跳過。
- 獲取知識庫失敗的一條路徑會把文件標成 `failed` 後返回 `nil`；沒有配置可用解析器時，也有記錄失敗後返回空結果的路徑。這些業務失敗不會因為狀態名是 `failed` 就自動觸發框架重試。[知識庫讀取失敗](https://github.com/Tencent/WeKnora/blob/92dfa6a1eef2be18df81c2b5fe23bc43e6f3783e/internal/application/service/knowledge_process.go#L3739-L3748)、[解析器未配置](https://github.com/Tencent/WeKnora/blob/92dfa6a1eef2be18df81c2b5fe23bc43e6f3783e/internal/application/service/knowledge_process.go#L4221-L4231)。

處理器錯誤經現有中介軟體耗盡重試時，中介軟體記錄死信，並盡力將適用的文件狀態更新為失敗，避免頁面一直等待；回撥還檢查任務所屬嘗試，避免舊失敗覆蓋新處理。租約過期的恢復器可以直接歸檔任務，不經過這層處理器中介軟體；狀態回寫本身也可能失敗。因此排查時要同時檢查佇列記錄、文件狀態與具體階段錯誤，必要時由後續狀態巡檢糾偏。[最終失敗回寫](https://github.com/Tencent/WeKnora/blob/92dfa6a1eef2be18df81c2b5fe23bc43e6f3783e/internal/router/task.go#L368-L437)。

### 怎樣判斷整份文件處理結束？

有需要等待的增強子任務時，後處理階段登記子任務數，將文件置於 `finalizing`；沒有這類子任務時則直接完成。子任務到達可結算的終態後釋放計數。資料庫在同一事務內遞減 `pending_subtasks_count`，並在計數歸零且狀態仍滿足條件時推進文件狀態。[後處理登記](https://github.com/Tencent/WeKnora/blob/92dfa6a1eef2be18df81c2b5fe23bc43e6f3783e/internal/application/service/knowledge_post_process.go#L300-L367)、[事務內歸併](https://github.com/Tencent/WeKnora/blob/92dfa6a1eef2be18df81c2b5fe23bc43e6f3783e/internal/application/repository/knowledge.go#L671-L748)。

這裡的歸零表示規定的任務槽已經結算，部分最終失敗也會釋放槽；它不證明每一次可選的識別、摘要或增強呼叫都成功。檢索可用性和可選增強結果需要分別觀察。[終態釋放條件](https://github.com/Tencent/WeKnora/blob/92dfa6a1eef2be18df81c2b5fe23bc43e6f3783e/internal/application/service/knowledge.go#L255-L280)。

### 當前實現還有什麼可靠性邊界？

檔案與文件記錄儲存後才入隊，兩者並不是一個資料庫與 Redis 的原子事務。該版本入隊失敗時可以標記文件失敗但仍返回 `knowledge, nil`，因為檔案已經儲存。因此呼叫方不能僅以 HTTP 成功判斷任務已經開始。若要進一步完善，可以引入事務內待傳送記錄與補投掃描，並按業務鍵防重複；這是後續設計建議。

此外，未配置 `REDIS_ADDR` 時走 Lite 執行器。雖然名為 `SyncTaskExecutor`，其 `Enqueue` 會啟動程序內 goroutine，也有重試和最終失敗回撥，但沒有 Redis 持久任務佇列，不能承諾程序退出後任務仍會恢復。[部署分支](https://github.com/Tencent/WeKnora/blob/92dfa6a1eef2be18df81c2b5fe23bc43e6f3783e/internal/container/container.go#L495-L538)、[Lite 執行器](https://github.com/Tencent/WeKnora/blob/92dfa6a1eef2be18df81c2b5fe23bc43e6f3783e/internal/router/sync_task.go#L138-L231)。

## 對應教程

- [第 25 章：LangGraph 高階特性](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/25-LangGraph高级特性.md)：參考重複執行與副作用冪等的邊界；`Asynq` 的排程與恢復機制另按上述資料說明。

## 參考資料

- 國內：[JavaGuide：訊息佇列](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/high-performance/message-queue/message-queue.md)：採用非同步接收與業務完成分開的解釋，比較訊息傳輸與任務執行的職責。
- 國內：[JavaGuide：超時與重試](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/high-availability/timeout-and-retry.md)：採用有限重試、退避、錯誤分類與寫操作冪等的設計原則。
- 國內：[JavaGuide：狀態機與工作流](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/system-design/state-machine-and-workflow.md)：採用任務狀態與業務例項分開、並行分支匯聚及狀態與投遞銜接的解釋；不將建議的 Outbox 寫成專案已有實現。
- 國內：[zero2Agent：Agent Infra](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/16-agent-infra/index.md)：採用執行成功但確認失敗時按穩定業務鍵去重、查詢未知結果的處理思路。
- 國外：[Asynq：Life of a Task](https://github.com/hibiken/asynq/wiki/Life-of-a-Task)：採用等待、執行、重試、歸檔與可選成功保留的生命週期定義。
- 國外：[Asynq：Task Retry](https://github.com/hibiken/asynq/wiki/Task-Retry)：採用 `MaxRetry`、可配置退避和 `SkipRetry` 的語義。

---

## [Q-3235] 向頁面推送任務進度時，後端選擇 WebSocket 還是 SSE，為什麼？

- **難度**：基礎 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3235
- **考點聚焦**：單向進度推送與雙向互動。單向階段通知可選 SSE，頻繁雙向訊息可選 WebSocket；SSE 的重連和事件 ID 不等於歷史回放，補發仍需服務端儲存事件並按遊標讀取。

## 核心回答

**如果只是後端向頁面推送任務階段和結果，優先考慮 `SSE`；如果前後端需要在同一連線上頻繁互發訊息，再考慮 `WebSocket`。** 不能因為任務耗時長或需要實時反饋，就認定必須用 `WebSocket`。

例如研究任務的提交、取消透過普通 `HTTP` 介面完成，執行過程由服務端單向推送，採用 `SSE` 就能滿足需求。`WebSocket` 支援全雙工通訊，適合持續互動、協同操作等場景，但需要自行管理連線、心跳、重連等行為。

無論選哪種協議，都要區分**連線恢復和任務進度恢復**。瀏覽器原生 `EventSource` 提供重連及事件 ID 機制，歷史事件能否補發仍取決於服務端是否儲存事件、是否按客戶端遊標讀取；`WebSocket` 重連也不會自動補回斷線期間的訊息。

## 怎樣做選型

- **單向階段通知：** 頁面主要接收“開始檢索、正在彙總、生成報告、完成”等事件，提交和取消只是偶爾發生的命令，可以採用 `HTTP` 命令介面加 `SSE` 訂閱。服務端返回 `text/event-stream`，用 `event` 區分事件型別、`data` 攜帶內容、`id` 標識事件，前端據此更新進度和結果。
- **持續雙向互動：** 客戶端需要頻繁傳送操作，服務端也要持續響應，或需要雙向傳輸二進位制資料，可以採用 `WebSocket`。它提供雙向通道，具體訊息含義、確認和恢復仍由應用約定。

已有系統若已使用 `WebSocket` 承載多類任務事件，也可以繼續複用連線。關鍵是解釋它滿足了什麼需求、付出了什麼維護成本，不把“支援更多能力”直接等同於“當前場景更合適”。

## 進度介面要約定什麼

任務啟動介面返回“已受理”，不代表任務已經完成。推送訊息應包含任務標識、事件型別和必要的資料，讓頁面能區分階段更新、最終結果、失敗和取消；任務無法合理估算百分比時，展示實際階段即可，不編造進度。

進度也不等於模型逐字輸出。一個事件可以表示工具開始呼叫、某個子任務完成，也可以攜帶最終報告。是否推送文字增量，取決於業務事件和模型介面的設計，`SSE` 與 `WebSocket` 都不會自動把階段事件變成逐 token 輸出。

部署時檢查代理是否及時轉發流式資料、連線空閒超時是否與心跳匹配。若源站已不斷產生事件，頁面卻一次收到一大批，應先排查響應緩衝，而不是直接換協議。心跳能幫助維持連線、發現連線異常，不代表任務仍在正常推進。

## 斷線後怎樣繼續展示

要恢復最新頁面狀態，可以讓客戶端重連後查詢任務快照，取得當前階段、終態和結果；若還需要完整過程，就為事件設定遞增序號並保留歷史，按客戶端最後收到的序號補發，前端據序號去重。這是進一步的應用設計，兩種協議都需要配套實現。

`SSE` 的 `id` 和重連機制能承載恢復遊標，但服務端沒有歷史記錄時，遊標本身無法生成漏掉的事件。使用 `fetch` 自行消費流時，也不能直接假定具有原生 `EventSource` 的自動重連行為。頁面斷開連線是否同時取消後臺任務，則應單獨約定。

## 深度研搜（Python）

### 核心回答

深度研搜當前採用 **`HTTP` 提交和取消任務，`WebSocket` 推送執行事件**。研究過程可能呼叫網路搜尋、資料庫和知識庫，頁面需要看到正在使用哪個助手、哪個工具，以及最終結果。後端用 `FastAPI` 承接請求，藉助 `asyncio` 後臺任務執行研搜，再由統一的 `monitor` 把事件定向發給當前會話。

這裡選擇 `WebSocket`，實現上是把會話內的進度和結果集中到一條長連線。**當前業務訊息主要從服務端發往頁面，接收端迴圈只處理心跳，沒有透過這條連線提交或取消任務，因此 `SSE` 也足以承載這類單向通知。** 不能把已有選型解釋成雙向業務互動的剛性要求。

### 一次進度怎樣到達頁面

1. **先建立會話連線。** 頁面連線 `/ws/{thread_id}`，`ConnectionManager` 儲存 `thread_id` 到連線物件的對映。隨後提交 `POST /api/task`，帶上同一會話標識和研究問題。
2. **把長任務交給後臺。** 介面透過 `asyncio.create_task()` 排程 `run_deep_agent()`，返回 `started` 和 `thread_id`，不等待最終報告。任務執行時把會話標識和輸出目錄寫入 `ContextVar`，讓深層工具能讀取本次執行的上下文。
3. **統一上報業務事件。** 工具呼叫、子智慧體呼叫和結果分別經過 `report_tool()`、`report_assistant()`、`report_task_result()`。`monitor` 組裝包含 `event`、`message`、`data` 和時間戳的 `monitor_event`，讀取當前 `thread_id`，再找到對應連線傳送。
4. **回到連線所屬的事件迴圈傳送。** 如果上報發生在連線所在的迴圈，使用 `create_task()`；否則透過 `asyncio.run_coroutine_threadsafe()` 投遞迴該迴圈。頁面按事件型別更新執行記錄、最終回答或錯誤狀態。

這套分工讓工具只負責上報“發生了什麼”，不需要自己儲存或操作頁面連線。[任務介面](https://github.com/didilili/deepsearch-agents/blob/075a5337d855192f8a14543fcbd3b71d7060ce2c/app/api/server.py#L92-L113)和[事件傳送](https://github.com/didilili/deepsearch-agents/blob/075a5337d855192f8a14543fcbd3b71d7060ce2c/app/api/monitor.py#L38-L100)分別負責排程和通知。

### 推送了哪些內容

當前事件包括 `session_created`、`tool_start`、`assistant_call`、`task_result`、`task_cancelled` 和 `error`。例如呼叫網路搜尋助手時展示助手名稱，呼叫檔案工具時展示工具名稱，收到 `task_result` 後展示返回的完整結果。

雖然主智慧體使用 `astream()` 執行，現有程式碼解析的是節點狀態及其中的訊息，再生成這些階段事件，**沒有把模型 token 增量直接轉發給頁面**。具體分支見[主智慧體執行](https://github.com/didilili/deepsearch-agents/blob/075a5337d855192f8a14543fcbd3b71d7060ce2c/app/agent/main_agent.py#L111-L153)。

### 心跳、重連和取消分別解決什麼

前端定時傳送文字 `ping`，服務端返回 `pong`；斷開後，前端會用同一 `thread_id` 重新連線。連線管理器刪除舊連線前還會比較物件身份，避免舊連線稍後觸發斷開，把已經登記的新連線一起刪除。

但當前連線表和後臺任務表都在程序內，沒有持久事件日誌，也沒有按事件遊標補發的介面。斷線期間已產生的通知不會因為重連自動恢復，丟失最終結果事件時，頁面也不能僅憑連線恢復就判斷任務已完成。若要補齊，應增加任務狀態查詢或歷史事件補發，而不是隻縮短重連間隔。

取消透過 `POST /api/task/{thread_id}/cancel` 向後臺任務發出協作式取消請求，關閉頁面連線不會自動執行該介面。另一個同會話請求會先對舊任務呼叫 `cancel()`，隨後建立新任務，未等待舊任務結束，因此不能據此保證兩次任務嚴格互斥。這些行為獨立於 `WebSocket` 或 `SSE` 的選擇。

## 對應教程

- [《深度研搜：FastAPI 介面與專案閉環》](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/实战项目-深度研搜/14-FastAPI接口与项目闭环.md)：回看 `HTTP` 命令介面、後臺任務、`monitor` 和會話連線的協作；本文進一步區分通訊選型、連線重建與歷史事件恢復。
- [《電商問數：API 介面基礎與 FastAPI 入門》](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/实战项目-电商问数/15-API接口基础与FastAPI入门.md)：參考流式響應與 `SSE` 事件格式，說明長任務反饋也可透過單向事件流完成。

## 參考資料

- 國內：[騰訊雲：SSE 協議支援](https://cloud.tencent.com/document/product/583/90617)：參考單向流式推送及連線生命週期，說明任務進度可用 `SSE`，部署時還需考慮服務的執行時限。
- 國內：[阿里雲 OSS：普通模式和 SSE 模式說明](https://help.aliyun.com/zh/oss/user-guide/sse-mode-description)：採用事件之間的分隔、`id`、`event` 和 `data` 的含義，解釋事件流如何攜帶階段與結果。
- 國內：[Datawhale：自動化深度研究智慧體](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter14/第十四章%20自动化深度研究智能体.md#1462-实时进度展示)：借鑑規劃、執行、報告等階段事件的劃分，說明研究進度展示可以使用 `SSE`，無需等同於模型逐字輸出。
- 國內：[騰訊雲：WebSocket 配置](https://cloud.tencent.com/document/product/228/75043)：參考全雙工能力、代理空閒超時與心跳的配合，解釋雙向選型依據及長連線部署成本。
- 國外：[MDN：Using server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events)：核對 `EventSource` 的預設重連、事件 ID 和心跳註釋，區分協議機制與服務端歷史補發。
- 國外：[FastAPI：WebSockets](https://fastapi.tiangolo.com/advanced/websockets/)：參考連線管理和斷開處理，並根據其記憶體連線表示例說明程序內連線不具備持久恢復能力。
- 國外：[Python 3.12：Coroutines and Tasks](https://docs.python.org/3.12/library/asyncio-task.html)：核對任務排程、上下文複製和 `cancel()` 的協作式語義，解釋後臺執行以及取消請求不等於已經停止。

---

## [Q-1126] 流式對話前後端分別如何實現？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1126
- **考點聚焦**：增量事件與訊息生命週期。後端收模型事件並歸一化轉發，前端解析片段更新同一訊息；處理結束、錯誤、取消和斷線，禁代理緩衝。

## 核心回答

流式對話需要打通**模型生成 → 後端接收並轉發事件 → 前端解析並更新當前訊息**這條鏈路。只把模型引數設成 `stream=true`，並不能保證使用者逐步看到內容。

後端接收對話請求，呼叫模型的流式介面，將文字增量、工具狀態、結束或錯誤轉換為應用自己的事件，透過 `SSE` 等方式持續寫出。前端讀取響應流，正確處理 `UTF-8` 和 `SSE` 訊息邊界，把增量追加到對應訊息，直到收到明確的完成或失敗事件。

對“前端提交問題、後端持續推送答案”的文字問答，`HTTP` 加 `SSE` 通常足夠。需要持續雙向互動時可以評估 `WebSocket`；兩者都還要處理取消、異常和會話狀態，流式本身不會讓生成更準確，也不保證總耗時更短。

## 後端怎樣組織這次生成？

可以把一次回答作為獨立的生成請求：

1. 接收會話標識、當前輸入和必要引數，驗證訪問範圍，生成本次 `requestId`，並組裝歷史上下文。模型服務金鑰由後端使用。
2. 呼叫模型流式介面，邊接收邊處理，不能先把完整結果收集完再轉發。
3. 適配不同提供方的事件。正文增量、工具引數、狀態和用量不能都當成文字；還要區分“本次新增文字”和“截至當前的完整文字”，避免重複追加。
4. 持續寫出完整應用事件，維護訊息狀態與已生成內容；按上游結束狀態記錄成功、截斷、取消或失敗，並釋放連線等資源。

例如 `Chat Completions` 風格的介面會提供正文 `delta`，`Responses` 風格則可能透過不同事件表示文字增量、工具引數完成和整個響應完成。工具引數的 `JSON` 還沒收齊時，不能僅因收到一段內容就執行工具。應用統一適配之後，前端就不必繫結每個廠商的原始欄位。

後端返回 `Content-Type: text/event-stream`，並檢查框架、反向代理和閘道器是否緩衝響應。必要時配置禁用相應緩衝和合適的空閒超時；長時間沒有業務事件時可傳送 `SSE` 註釋心跳。心跳只表示連線仍在，不表示模型已經生成正文或任務完成。

## 應用事件可以長什麼樣？

下面是一種設計示例，事件名和欄位由應用約定，不是所有模型介面都原樣返回這些欄位。每條事件後都需要空行：

```text
event: delta
data: {"requestId":"r-17","seq":1,"text":"你好"}

event: delta
data: {"requestId":"r-17","seq":2,"text":"！"}

event: done
data: {"requestId":"r-17","seq":3,"finishReason":"stop"}

```

`requestId` 幫助把事件更新到正確的那次回答，`seq` 可用於順序檢查和重複過濾。若發生業務失敗，可以另發 `app_error` 事件，包含可識別的錯誤型別和是否允許重試等資訊；它與瀏覽器連線層的錯誤要區分。

完成訊息還可以攜帶最終訊息 ID、用量或其他必要資訊。若上游因為輸出上限結束，應保留截斷原因，不能把“連線結束”統一包裝成完整回答成功。

## 前端怎樣讀取和展示？

若介面需要 `POST` 問題和歷史訊息，可以使用 `fetch` 發起請求，檢查 `HTTP` 狀態、響應型別及 `response.body`，再讀取響應流。原生 `EventSource` 不提供 `POST` 請求體和任意自定義請求頭的配置；也可設計先建立任務、再訂閱結果的兩步介面，按實際互動選擇。

讀取過程可以分成三層：

- **位元組解碼**：使用 `TextDecoderStream`，或使用帶流式狀態的 `TextDecoder`。中文字元的 `UTF-8` 位元組可能跨多次讀取，不能每塊獨立解碼。
- **`SSE` 解析**：用符合格式的解析器緩衝半行、半事件，處理換行和多行 `data`，等完整事件後再解析其 `JSON`。一次讀取可能只有半條事件，也可能同時包含多條。
- **訊息更新**：按請求和訊息標識處理事件。`delta` 追加正文，`done` 更新終態，`app_error` 展示失敗或重試入口。累積全文事件應替換對應內容，不能再次追加全文。

介面通常先建立一條“生成中”的訊息，再逐步更新。可以合併高頻片段，在動畫幀或適當批次中渲染，減少每個小片段都更新複雜 `Markdown` 的成本；顯示的程式碼塊、表格也可能尚未閉合，應按當前生成狀態處理。

同一會話出現多次請求時，還要防止舊回答的遲到事件寫進新回答。只根據“列表最後一條訊息”追加內容，容易在重試、切換會話或併發生成時串訊息。

## 停止、斷流和重試怎樣處理？

使用者點選停止時，前端可以透過 `AbortController` 終止 `fetch`；後端應感知斷開或接收取消請求，並把取消向上遊傳遞。若任務本來需要在後臺繼續，則要把任務生命週期與訂閱連線分開設計，而不是讓它無意中繼續執行。

若還沒收到正常結束事件就斷開，保留已經顯示的內容並標記“中斷”，不要當作完整成功。後端已經開始傳送 `SSE` 後，也不能再依賴改成一個普通 `HTTP` 錯誤響應來表達業務失敗。

瀏覽器的自動重連不等於服務端自動續傳。需要恢復原生成時，應用必須儲存請求、事件序列或最終結果，並按最後確認位置補發；如果服務沒有這項能力，應明確重新生成。重新生成產生的是新一次回答，不能把新模型輸出無條件接到舊文字後面。

## 常見追問

**流式返回的 `JSON` 片段能立即 `JSON.parse` 嗎？**

先區分兩種情況。應用事件的資料如果約定為完整 `JSON`，可以在事件邊界後解析；模型生成的結構化答案或工具引數則可能仍是半個 `JSON`，需要聚合到對應物件完成後，再做結構和業務校驗。網路塊、`SSE` 事件和模型輸出物件沒有一一對應關係。

**用了 `SSE`，為什麼仍是最後一下全出現？**

檢查模型上游是否真在增量返回、後端是否先收集全文、框架是否及時寫出、代理是否緩衝，以及前端是否等到 `response.text()` 完成才渲染。分段記錄時間，才能找到內容在哪一層被積累。

**怎樣衡量流式體驗？**

分別記錄首位元組、首個可見正文、片段間隔、完整回答耗時和中斷率。收到響應頭或心跳不等於使用者已經看到答案；總耗時變長，也可能同時存在首個正文更快的體驗改善。

## 對應教程

- [LangChain 快速上手：流式呼叫](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/10-LangChain快速上手与HelloWorld.md)：流式示例逐塊讀取模型輸出，適合理解上游增量從哪裡來；瀏覽器事件解析、代理與取消則需要在應用鏈路繼續實現。

## 參考資料

- 國內：[JavaGuide：LLM Gateway](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/system-design/llm-gateway.md)：借鑑取消、首 Token 超時、斷連與重試的討論，說明正文中流式請求終態與部分輸出的區別，以及重試不能直接拼接舊生成。
- 國內：[阿里雲百鍊：流式輸出](https://help.aliyun.com/zh/model-studio/stream)：透過模型文字塊、增量與累積輸出的差別說明客戶端怎樣組裝內容，也展示正文與用量可能出現在不同資料塊。
- 國內：[騰訊雲 TokenHub：Responses API 相容介面](https://cloud.tencent.com/document/product/1823/133813)：參考文字增量、輸出條目、工具引數與整體完成事件的區分，解釋正文中後端事件適配為何不能把所有事件都當文字。
- 國外：[MDN：Using server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events)：依據命名事件、空行邊界、心跳和重連機制，解釋正文中服務端持續寫出與瀏覽器接收的連線方式及自動重連邊界。
- 國外：[WHATWG HTML：Server-sent events](https://html.spec.whatwg.org/multipage/server-sent-events.html)：明確 UTF-8、換行、多行 data 與事件分發規則，解釋為什麼網路讀取塊不能直接當成完整 SSE 訊息或 JSON。

---

## [Q-0855] SSE、WebSocket、普通 HTTP 與長短輪詢有什麼區別？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0855
- **考點聚焦**：通訊方向、連線與恢復語義。普通響應一次，輪詢重複等更新，SSE 單向流，WebSocket 雙向，按控制恢復需求選。
- **別名關鍵詞**：Q-1676、Q-3524、Q-8908

## 核心回答

長短輪詢與 `SSE` 都基於 `HTTP`；它們與普通請求的區別在於等待和返回更新的方式。`WebSocket` 則提供持續的雙向訊息通道。

- **普通 `HTTP` 請求/響應**：客戶端發起一次請求，伺服器返回本次結果，適合查詢、提交和上傳等互動。響應結束不代表底層連線一定關閉，後續請求可以複用連線。
- **短輪詢**：客戶端按間隔重複請求。有無更新都及時返回，實現簡單，但會有空請求，發現更新的延遲受輪詢間隔影響。
- **長輪詢**：沒有新資料時，伺服器暫時掛起請求；有資料或超時後返回，客戶端再發起下一次請求。能減少空響應，但仍有請求續接和超時管理成本。
- **`SSE`**：客戶端發起 `HTTP` 請求，伺服器在同一個響應中持續傳送 `UTF-8` 事件流，適合進度、通知和模型文字輸出。事件流裡的業務資料從伺服器發向客戶端；原生 `EventSource` 提供事件解析和自動重連等能力。
- **`WebSocket`**：握手後，雙方可以在同一訊息通道中主動傳送文字或二進位制訊息，適合聊天、協作和高頻互動。需要管理連線、心跳、重連以及應用訊息恢復。

選型先看**是否需要持續更新、是否需要雙向主動發訊息**：偶爾查狀態可用普通請求或短輪詢；希望及時收到更新且沿用請求/響應可用長輪詢；主要由服務端持續推送可用 `SSE`；持續雙向互動再考慮 `WebSocket`。

## 流式響應和雙向互動怎樣區分？

例如使用者提交一個問數問題，後端持續返回處理進度和查詢結果，主要資料流是服務端到客戶端，`SSE` 就能滿足需求。使用者取消任務或提交下一條問題，可以另發 `HTTP` 請求，不必因為頁面也有輸入操作就選擇 `WebSocket`。

如果雙方都要頻繁主動發訊息，例如協作文件持續同步操作和狀態，`WebSocket` 的同一訊息通道更合適。但選用了 `WebSocket`，也可以繼續用普通 `HTTP` 上傳檔案或提交任務，不必把所有介面都塞進這個通道。

普通 `HTTP` 也可以持續傳輸響應體；**`SSE` 在流式響應上約定了事件格式**，如 `data`、`event`、`id` 欄位和事件邊界，並不等同於所有流式 `HTTP`。`SSE` 保持 `HTTP` 響應語義；經典 `HTTP/1.1` `WebSocket` 握手透過協議升級建立訊息通道，後續按 `WebSocket` 訊息幀通訊。

長輪詢則通常在收到一批資料後結束本次響應，再發新請求；`SSE` 可以在一次持續的響應裡接收多條事件，因此更新頻繁時可減少重複請求和響應頭的開銷。

## 自動重連是否意味著不會丟訊息？

**重連和補齊訊息是兩件事。** 原生 `EventSource` 在可恢復的斷線後會重連；服務端傳送的 `id` 可以讓客戶端記錄事件位置，重連時透過 `Last-Event-ID` 告知服務端，`retry` 可以調整重連等待時間。

但協議不會替服務端儲存歷史訊息。要接著上次的位置恢復，服務端還需要保留可重放事件、按 ID 補發，客戶端處理可能重複的事件；超出保留範圍時，可重新拉取快照。任務正常結束後，也應按業務結束事件關閉客戶端事件源，避免再次重連。

有些介面透過 `POST` 返回 `SSE` 格式的流，例如問數專案的查詢介面。這時需要相應的流式客戶端，不能把原生 `EventSource` 的解析、重連和事件 ID 處理直接當成所有流式客戶端都有的功能。

`WebSocket` 在連線正常時提供有序的訊息傳輸，但斷線、程序重啟和業務處理失敗仍會留下恢復問題。瀏覽器原生 `WebSocket` API 不自動提供重連和歷史訊息補發；需要時應設計退避重連、訊息 ID、業務確認、補發和冪等。`Ping/Pong` 或心跳主要幫助判斷連線活性，不等於業務訊息已經處理成功。

## 連線和代理方面有什麼成本？

短輪詢容易部署，但間隔過短會放大空請求；長輪詢需要維持掛起請求並處理續接。`SSE` 和 `WebSocket` 都需要長期維護活躍通道，關注連線或流數量、記憶體、空閒超時和慢客戶端積壓，服務端不能為慢連線無限快取訊息。

`SSE` 使用 `HTTP`，也要檢查反向代理是否緩衝響應、事件能否及時重新整理、空閒連線是否被關閉。`WebSocket` 則要確認代理支援相應握手和轉發，並在多例項部署時安排訊息路由；重連後可能進入其他例項，恢復狀態不能只靠原連線記憶體。

這些成本不能簡單換算成“一個請求就新建一條 `TCP`”或“`SSE` 永遠只有固定連線數”。`HTTP/1.1` 可以複用連線，`HTTP/2` 可以在同一連線上承載多個流；實際限制還取決於瀏覽器、`HTTP` 版本和閘道器配置。

## 對應教程

- [電商問數：API 介面基礎與 FastAPI 入門](https://didilili.github.io/ai-agents-from-zero/#/实战项目-电商问数/15-API接口基础与FastAPI入门) §5，以及[查詢介面實現與依賴組裝](https://didilili.github.io/ai-agents-from-zero/#/实战项目-电商问数/16-查询接口实现与依赖组装)：回看一次提交問題、持續返回進度和結果的 SSE 場景，以及 POST 查詢介面怎樣返回事件流。
- [深度研搜：FastAPI 介面與專案閉環](https://didilili.github.io/ai-agents-from-zero/#/实战项目-深度研搜/14-FastAPI接口与项目闭环) §1：回看 HTTP 提交、取消、檔案介面與 WebSocket 進度通道如何配合，區分協議能力與專案實際用法。

## 參考資料

- 國內：[JavaGuide：計算機網路常見面試題總結（上）](https://javaguide.cn/cs-basics/network/other-network-questions.html)：長短輪詢、WebSocket 和 SSE 對比部分說明更新如何到達客戶端，以及單向推送與雙向訊息的區別。
- 國內：[JavaGuide：常見應用層協議總結](https://javaguide.cn/cs-basics/network/application-layer-protocol.html)：參考 HTTP 請求響應、連線複用和 HTTP/2 多路複用的說明，區分正文中業務請求結束與底層連線生命週期。
- 國內：[小白 debug／小林 coding：HTTP 和 WebSocket 有什麼區別？](https://xiaolincoding.com/network/2_http/http_websocket.html)：掃碼登入與等待更新的例子說明短輪詢、長輪詢和 WebSocket 的互動過程，以及長輪詢為何需要不斷續接請求。
- 國內：[阮一峰：WebSocket 教程](https://www.ruanyifeng.com/blog/2017/05/websocket.html)：依據協議特性和瀏覽器事件的說明，解釋正文中 WebSocket 的雙向主動傳送、文字與二進位制訊息及連線生命週期。
- 國外：[WHATWG：Server-sent events](https://html.spec.whatwg.org/multipage/server-sent-events.html)：`EventSource`、事件欄位和 `Last-Event-ID` 的標準約定，說明自動重連、事件位置與服務端補發之間的邊界。
- 國外：[IETF：RFC 6455 — The WebSocket Protocol](https://www.rfc-editor.org/rfc/rfc6455.html)：握手、資料幀、Ping/Pong 和異常斷開部分說明 WebSocket 的通訊能力、連線探活及退避重連的依據。
- 國外：[MDN：Using server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events)：事件接收、服務端重新整理和連線限制部分說明 SSE 如何落地，以及代理緩衝、HTTP 版本為何影響實際行為。

---

## [Q-1325] RocketMQ 事務訊息、Half Message 和事務回查如何工作？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1325
- **考點聚焦**：半訊息與本地事務回查。先存不可消費 Half Message，再執行本地事務並提交/回滾訊息，結果未知由Broker回查本地事務狀態。

## 核心回答

RocketMQ 先接收一條下游暫時不能消費的半訊息，再讓生產者執行本地事務。生產者確認本地事務提交後，Broker 才讓訊息進入業務 Topic。生產者確認本地事務回滾後，Broker 結束這條半訊息的流程，下游收不到它。

如果二次確認丟了，或者生產者返回 `UNKNOWN`，Broker 會在半訊息仍未決時回查生產者。回查根據訊息裡的業務事務 ID 讀取持久化的最終狀態，再反饋提交、回滾或未知。回查只查結果，扣款、改庫存等業務動作由原來的本地事務執行。

## 半訊息為什麼要先寫？

以訂單支付後通知倉庫為例，先發普通訊息可能讓倉庫收到尚未支付成功的訂單。先提交資料庫再發普通訊息，中間宕機會讓訂單已支付但倉庫沒收到通知。

事務訊息把傳送拆成兩步。第一次響應只確認 Broker 接收了半訊息。生產者拿到確認後再提交訂單本地事務。第二次由生產者報告事務結果，Broker 據此決定是否把事件交給消費者。在 RocketMQ 5.3.3 的實現中，Broker 用內部半訊息 Topic 儲存待確認訊息，用 OP 記錄標記終結的半訊息，掃描時據此跳過已經處理的記錄。

圖中用「二次確認丟失」這條路徑說明為什麼需要回查。生產者查的是那筆本地事務的持久結果。

```mermaid
sequenceDiagram
    accTitle: RocketMQ 半消息与事务状态回查
    participant P as 生产者
    participant B as Broker
    participant C as 消费者
    P->>B: 发送半消息
    B-->>P: 已接收半消息
    Note over P: 本地事务已提交并记录状态
    P--xB: 提交确认丢失
    B->>P: 回查业务事务 ID
    P-->>B: 持久状态为已提交
    B-->>C: 消息进入业务 Topic 后可被消费
```

## 回查遇到哪些情況？

| 回查能確認的本地狀態                                       | 回答       | 訊息接下來怎樣                              |
| ---------------------------------------------------------- | ---------- | ------------------------------------------- |
| 訂單更新已經提交，狀態有持久化證據                         | `COMMIT`   | Broker 將訊息寫入業務 Topic，消費者可以收到 |
| 可以確認本地事務已回滾，或按業務協議確認已取消且不會再執行 | `ROLLBACK` | 結束這條半訊息的流程                        |
| 事務仍在執行、查詢失敗，或只能讀到可能落後的副本           | `UNKNOWN`  | 保持未決，等 Broker 後續回查                |

可以用一次支付流水號做事務 ID，在同一個資料庫事務裡更新訂單並寫下 `COMMITTED` 記錄。這樣其他生產者例項接到回查時，也能查到同一條記錄。一次查詢沒查到記錄時，要看業務上能否確認事務不會再提交。還在執行的事務可能尚未寫出這條記錄，此時直接回滾訊息會讓已支付訂單缺少通知。

本機執行 Apache RocketMQ 5.3.3 與經典 Java 客戶端，給同一個事務 Topic 寫入兩條半訊息。兩個本地回撥都先返回未知，第一次回查也先返回未知。開啟測試中的狀態讀取開關後，Broker 再次回查，分別收到提交和回滾。日誌節選如下。經典客戶端列舉把未知拼寫成 `UNKNOW`。

```text
broker check rollback -> UNKNOW
broker check commit -> UNKNOW
before reconciliation: []
broker check commit -> COMMIT_MESSAGE
broker check rollback -> ROLLBACK_MESSAGE
delivered commit
after reconciliation: [commit]
```

## 業務還要負責什麼？

Broker 的回查有上限。對賬任務要能發現長期未決、或本地已提交卻沒有下游處理記錄的事務，並用同一個業務事件 ID 做補償。具體回查間隔、次數與超時處理以部署版本和配置為準。

訊息提交表示倉庫可以收到通知。倉庫自己的寫庫操作與消費確認之間還可能出故障，因此消費端需要重試和冪等。例如用業務事件 ID 做唯一鍵，在同一資料庫事務裡記錄處理結果並建立出庫任務。

## 參考資料

- 國內：[阿里雲《雲訊息佇列 RocketMQ 版：事務訊息》](https://www.alibabacloud.com/help/zh/apsaramq-for-rocketmq/cloud-message-queue-rocketmq-5-x-series/developer-reference/transactional-messages)：正文采用進行中的本地事務保持未知，以及超時回查的配置邊界。
- 國內：[華為雲《收發事務訊息》](https://support.huaweicloud.com/devg-hrm/hrm-devg-004.html)：正文采用經典 Java 客戶端兩個回撥的觸發時機與三個返回值。
- 國內：[騰訊雲 TDMQ《事務訊息》](https://intl.cloud.tencent.com/zh/document/product/1113/58504)：正文采用半訊息 Topic、OP 訊息和業務 Topic 對應的儲存角色。
- 國內：[《服務化帶來的資料一致問題：分散式事務，事務型訊息》](https://developer.cloud.tencent.com/article/1740740)：正文采用訂單支付後非同步通知倉庫的業務場景，以及二次確認可能丟失的故障視窗。
- 國外：[Apache RocketMQ Transaction Message](https://rocketmq.apache.org/docs/featureBehavior/04transactionmessage/)：正文采用兩階段可見性、Broker 回查、事務 Topic 以及消費寫入仍由下游負責的約束。
- 國外：[Apache RocketMQ 5.3.3 TransactionalMessageServiceImpl](https://raw.githubusercontent.com/apache/rocketmq/rocketmq-all-5.3.3/broker/src/main/java/org/apache/rocketmq/broker/transaction/queue/TransactionalMessageServiceImpl.java)：正文采用掃半訊息時根據 OP 位點排除已處理項，以及未決訊息觸發回查的分支。
- 國外：[Chris Richardson《Idempotent Consumer》](https://microservices.io/patterns/communication-style/idempotent-consumer.html)：正文采用消費端用業務 ID 唯一鍵記錄處理結果，並和業務寫入放在同一資料庫事務裡。

---

## [Q-2741] 死信佇列是什麼，如何用於異常訊息處理？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2741
- **考點聚焦**：異常訊息隔離與重放。訊息反覆失敗、過期等可按規則進入死信佇列，保留原訊息和失敗原因；修復後受控重放並檢查冪等，避免無休止立即重投。

## 核心回答

死信佇列（DLQ）用來隔離正常流程已經無法處理的訊息。比如一條開票事件因為缺少必填欄位，按消費策略重試多次仍然失敗，就把它轉入死信佇列，留給排查和修復後的重放。短暫超時適合有限次數的延遲重試。資料損壞、協議不相容等確定性錯誤，可以按業務和中介軟體支援的方式儘早隔離。

DLQ 需要保留足夠的診斷資訊，進隊後要能告警、定位原因、修復並驗證業務結果。重放可能讓同一事件再次到達，所以消費者要按原業務事件 ID 冪等處理。

## 什麼情況下會進入死信佇列？

觸發條件取決於訊息系統。Apache RocketMQ 的併發消費中，訊息重試達到上限且仍失敗時會走死信流程。以 RabbitMQ 為例，配置死信交換機和有效的目標路由後，拒絕且不重新入隊、訊息 TTL 到期、超過佇列長度限制等都可能觸發死信轉發。RabbitMQ 的死信交換機負責路由，真正儲存訊息的是繫結的佇列。託管產品也有自己的儲存策略，例如阿里雲 RocketMQ 5.x 需要開啟死信儲存開關，才會保留轉為死信的訊息。

本機用 Apache RocketMQ 5.3.3 和經典 Java 併發消費者驗證。把最大重試次數設為 1，讓 `bad` 每次返回消費失敗，`good` 返回成功。消費端日誌如下。

```text
delivery bad retries=0
delivery good retries=0
delivery bad retries=1
normal processing continued; inspect %DLQ%MianStackDLQProbeV2C
```

再用管理工具讀取該消費組的死信 Topic，查到一條 `KEYS=bad` 的記錄，保留原 Topic、原訊息 ID 和訊息體 `event-42:invoice.created:v1`。初次嘗試加一次重試一共是兩次投遞。

## 死信怎樣處理和重放？

1. **定位原因。** 按源 Topic、消費組和錯誤類別告警，檢查待處理量與最老的死信。記錄原始訊息或受控儲存地址、業務事件 ID、失敗時間和次數、錯誤碼或可關聯的日誌 ID。Broker 通常只能給出它觀察到的轉移原因，具體業務異常需要應用記錄。
2. **修復後小批次試跑。** 修復程式碼、訊息格式或資料，再選幾條死信，小流量發到合適的目標。確認異常率與業務處理結果後逐步放量。記錄重放批次和結果，觀察是否又形成死信。如果同一訂單要求順序，先檢查狀態版本或控制同一業務鍵，重放的舊事件可能和新事件交錯到達。
3. **按原事件 ID 去重。** 重發可能產生新的 Broker 訊息 ID，但仍是同一個開票事件。用原事件 ID 和消費端標識建唯一鍵。已處理標記與業務更新放在同一個資料庫事務裡，事務成功後才確認消費。

例如修復了舊版開票事件的解析器，可以保留 `event-42`，把修復後的事件再次交給開票消費者。下面用 Python 和 SQLite 模擬消費者連續收到同一個事件兩次。每次能否新建業務記錄取決於同事務的去重寫入。

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE processed (event_id TEXT PRIMARY KEY)")
db.execute("CREATE TABLE invoice_jobs (event_id TEXT NOT NULL)")

def process(event_id):
    with db:
        inserted = db.execute(
            "INSERT INTO processed VALUES (?) ON CONFLICT(event_id) DO NOTHING",
            (event_id,),
        )
        if inserted.rowcount == 0:
            return "duplicate"
        db.execute("INSERT INTO invoice_jobs VALUES (?)", (event_id,))
        return "applied"

print(process("event-42"))
print(process("event-42"))
print("jobs:", db.execute("SELECT COUNT(*) FROM invoice_jobs").fetchone()[0])
db.close()
```

```text
applied
duplicate
jobs: 1
```

示例只有一個消費者角色，因此去重表只用事件 ID 作主鍵。如果真正開票要呼叫外部介面，還需要讓對方使用同一個冪等鍵，或用可對賬的業務狀態確認是否已經執行。

## 參考資料

- 國內：[華為雲《管理 RocketMQ 死信訊息》](https://support.huaweicloud.com/usermanual-hrm/hrm-ug-023.html)：正文采用按消費組與訊息標識定位死信，以及先修復再投遞的操作順序。
- 國內：[阿里雲 RocketMQ 5.x《死信訊息》](https://help.aliyun.com/zh/apsaramq-for-rocketmq/cloud-message-queue-rocketmq-5-x-series/developer-reference/dead-letter-messages)：正文采用託管 5.x 儲存開關、訊息屬性變化和死信積壓監控條件。
- 國內：[小林 coding《訊息佇列面試題》](https://www.xiaolincoding.com/interview/mq.html)：正文采用臨時與確定性失敗的區分、有限重試和異常隔離的決策。
- 國內：[狼碼紀《訊息消費失敗後如何設計重試與死信機制？》](https://codewolffy.github.io/blog/message-retry-dead-letter/)：正文采用診斷上下文、同事務去重、外部介面冪等及按批次受控重放。
- 國外：[Apache RocketMQ Consumption Retry](https://rocketmq.apache.org/docs/featureBehavior/10consumerretrypolicy/)：正文采用消費重試耗盡時進入死信佇列，並區分首次投遞和重試次數。
- 國外：[RabbitMQ Dead Letter Exchanges](https://github.com/rabbitmq/rabbitmq-website/blob/main/versioned_docs/version-4.4/dlx.md)：正文采用拒絕、訊息 TTL 和佇列長度等轉發條件，區分死信交換機和接收佇列。
- 國外：[Amazon SQS Dead-letter Queue Redrive](https://docs.aws.amazon.com/en_en/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-configure-dead-letter-queue-redrive.html)：正文采用慢速起步的重放策略，以及重放可能和新訊息交錯、Broker ID 可能變化的邊界。

---

## [Q-3825] SSE 流中收到不完整行時應如何解析和快取？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3825
- **考點聚焦**：殘行保留與完整事件邊界。把未到換行的殘片留緩衝，下批拼接後逐行解析，空行才完成事件；多data行按協議合併，結束或異常時檢查未完整尾段。

## 核心回答

保留兩個層次的緩衝：一層儲存尚未遇到行結束符的殘行；另一層收集當前事件的各個 `data` 行。下次讀取時先拼回殘行，只有遇到空行才派發事件。網路讀取塊不是事件邊界，不能對每個讀取塊直接 `split("\n\n")` 後獨立解析。

位元組流先經過帶狀態的 `TextDecoder`，防止中文的 `UTF-8` 編碼被切斷。行解析同時支援 `LF`、`CRLF` 和 `CR`；如果讀取塊最後是 `CR`，應等待下一塊判斷是否緊跟 `LF`。

## 一個可執行的行與事件解析器

下面接收已經流式解碼的字串。示例處理 `data/event/id` 與註釋；自動重連、`retry` 排程、鑑權和資源上限應由外層客戶端負責。

```javascript
function createSSEParser(onEvent) {
  let rest = "",
    data = [],
    type = "",
    lastId = "";
  function line(text) {
    if (text === "") {
      if (data.length) onEvent({ type: type || "message", id: lastId, data: data.join("\n") });
      data = [];
      type = "";
      return;
    }
    if (text.startsWith(":")) return;
    const colon = text.indexOf(":");
    const field = colon < 0 ? text : text.slice(0, colon);
    let value = colon < 0 ? "" : text.slice(colon + 1);
    if (value.startsWith(" ")) value = value.slice(1);
    if (field === "data") data.push(value);
    else if (field === "event") type = value;
    else if (field === "id" && !value.includes("\0")) lastId = value;
    // 此示例不实现 retry 调度；未知字段按协议忽略。
  }
  function drain(final) {
    let start = 0;
    for (let i = 0; i < rest.length; i++) {
      if (rest[i] !== "\r" && rest[i] !== "\n") continue;
      if (rest[i] === "\r" && i + 1 === rest.length && !final) break;
      line(rest.slice(start, i));
      if (rest[i] === "\r" && rest[i + 1] === "\n") i++;
      start = i + 1;
    }
    rest = rest.slice(start);
  }
  return {
    push(text) {
      rest += text;
      drain(false);
    },
    finish() {
      drain(true);
      rest = "";
      data = [];
      type = "";
    }
  };
}
```

`push()` 可以任意分塊呼叫；空行派發後只清理當前事件的文字和型別，最後事件 `ID` 保留。只有 `id`、沒有 `data` 的事件不會產生普通訊息，但會更新恢復標識。`id` 中的空字元按協議忽略。

## 位元組解碼與結束行為

```javascript
const decoder = new TextDecoder("utf-8", { fatal: true });
// 每次读取 Uint8Array：
parser.push(decoder.decode(bytes, { stream: true }));
// 真正读到 EOF：
parser.push(decoder.decode());
parser.finish();
```

`EOF` 不會代替事件結束的空行，未完成的事件丟棄或由外層報告截斷，不能當成完整結果執行。`fatal: true` 是此實現選擇的嚴格錯誤策略；若要完全沿用瀏覽器標準的替換字元行為，可以使用預設解碼策略。

實際客戶端還要限制單行長度、單事件大小和未結束緩衝區大小；處理慢時做背壓，避免服務端無限傳送或惡意輸入撐滿記憶體。

## 對應教程

- [電商問數第15章：API介面基礎與FastAPI入門](https://didilili.github.io/ai-agents-from-zero/#/实战项目-电商问数/15-API接口基础与FastAPI入门)：回看流式響應與`SSE`訊息格式。
- [電商問數第17章：前後端聯調與日誌追蹤](https://didilili.github.io/ai-agents-from-zero/#/实战项目-电商问数/17-前后端联调与日志追踪)：回看`progress`、`result`、`error`的前後端約定。

## 參考資料

- 國內：[阿里雲：傳統 HTTP 模式與 SSE](https://help.aliyun.com/en/oss/user-guide/sse-mode-description)：採用文字事件包裹業務內容的格式，說明先恢復事件邊界再處理`JSON`。
- 國內：[阿里雲百鍊：流式輸出](https://help.aliyun.com/zh/model-studio/stream)：採用客戶端`ReadableStream`與流式解碼的處理要求，區分讀取塊與文字內容。
- 國內：[CloudWeGo：Hertz SSE](https://www.cloudwego.io/zh/docs/hertz/tutorials/basic-feature/sse/)：對照事件`ID/Type/Data`及讀寫職責，確定示例解析器輸出的事件結構。
- 國內：[阿里雲點金：Agent 事件資料模型](https://dianjin.fis.aliyuncs.com/docs/quickstart/data-model)：借鑑心跳與普通業務事件分開的方式，說明非業務行不能直接追加到結果文字。
- 國外：[WHATWG：Server-sent events](https://html.spec.whatwg.org/multipage/server-sent-events.html)：逐項核對換行、空行、多行data、空data、id空字元與`EOF`丟棄未終止事件的規則。
- 國外：[Microsoft：Fetch Event Source](https://github.com/Azure/fetch-event-source)：採用`Fetch`客戶端需要專門事件解析器的設計，限定示例不包含重連、鑑權和排程功能。

---

## [Q-3153] 專案為什麼選擇 RabbitMQ，還有哪些替代方案？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3153
- **考點聚焦**：訊息語義與替代方案取捨。從專案路由、確認、重試或削峰需求解釋RabbitMQ適配，拿Kafka、Redis佇列等實際替代方案比較回放、吞吐和維護成本。
- **別名關鍵詞**：Q-3430

## 核心回答

**我會在任務需要由一組 worker 分攤，同時需要按訊息型別分發到多條處理鏈時，優先考慮 RabbitMQ。** 例如做檔案處理，上傳完成後，圖片交給縮圖 worker，圖片和 PDF 都進入審計佇列。RabbitMQ 的 topic exchange 可以按路由鍵把同一條訊息送到匹配的佇列。同一個佇列裡的多個 worker 競爭消費，各自處理分到的任務。要是核心需求變成保留幾天事件，允許後來上線的服務從歷史位置重建索引，我會優先評估 Kafka，也會了解 RabbitMQ Streams 和現有叢集的運維成本。

## 專案裡的取捨

假設檔案服務釋出 `file.image.created` 和 `file.pdf.created` 兩類事件。我會讓縮圖佇列繫結 `file.image.created`，審計佇列繫結 `file.#`。圖片事件各投一份到兩個佇列，PDF 只進審計佇列。縮圖處理變慢時，可以給這條佇列加 worker，也可以單獨限制每個 worker 未確認的任務數量。worker 等縮圖寫成功後再 ACK。連線異常時任務可能重投，所以我會用檔案版本和任務型別組成冪等鍵，並設定有限重試和失敗佇列。

這裡有兩種消費關係。同佇列裡的 worker 分擔任務，審計和縮圖則分別處理各自佇列裡的副本。普通 RabbitMQ 工作佇列的訊息被確認後可以移除。後來再繫結一個佇列，新佇列只能收到繫結之後路由給它的訊息。需要歷史重放時，要選支援保留與按位置讀取的資料結構，並單獨計算容量。

| 替代方案         | 哪種專案需求會讓我考慮切換                                                                                                                                                                                |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kafka            | 需要按分割槽持續儲存業務事件，多個消費組各自維護讀取位置，索引或數倉能在保留期內重新消費。要明確分割槽鍵、時間或空間保留限制，以及慢消費者恢復速度。                                                          |
| RocketMQ         | 業務資料庫提交和領域事件釋出要協調，並且團隊已經有 RocketMQ 的運維與 SDK 基礎。事務訊息透過半訊息和事務回查處理生產側狀態。下游仍需應對重複投遞，副作用需要冪等。                                         |
| Redis Streams    | 任務體量可控，團隊已有滿足持久化和容量要求的 Redis，希望先做較輕的佇列。可以用消費組分工，用 `XACK` 確認處理，並單獨用 `XTRIM` 管理保留長度。按型別做較多繫結時，要自己規劃多個 Stream 或在應用層做分發。 |
| RabbitMQ Streams | 已有 RabbitMQ 運維基礎，同時需要從已保留的位置回放。根據保留策略和支援的客戶端來評估。普通佇列繼續承擔需要確認和分發的任務。                                                                              |

如果面試官追問怎麼證明選得合適，我會拿實際峰值的訊息大小、平均和尾部處理時間、可接受的最老待處理任務年齡來壓測。檔案服務還要看縮圖變慢時對審計佇列的影響、worker 重啟後的積壓恢復，以及引入獨立 broker 的部署和告警成本。

## 可公開核驗的例子

OpenStack-Ansible 2024.2 的部署文件把 RabbitMQ 作為預設 RPC 與通知後端，也允許分別配置傳輸。這是一個同時需要服務間呼叫和事件通知的公開例子。上面的檔案處理設計是獨立示例。

我在本地 RabbitMQ 4.2.0 建立了一個 topic exchange 和兩條臨時佇列，用兩個消費者處理縮圖。釋出 6 條圖片事件和 1 條 PDF 事件，兩名 worker 合計確認了全部 6 條圖片任務，審計佇列收到了 7 條訊息，之後再繫結的審計佇列讀不到這 7 條歷史訊息。這次驗證覆蓋正常連線下的分工和路由。實際選型仍需驗證故障與負載。

## 參考資料

- 國內：[阿里雲：RabbitMQ Exchange](https://help.aliyun.com/zh/apsaramq-for-rabbitmq/developer-reference/exchange-definition)：核對 topic exchange 的路由規則以及一條訊息匹配多個佇列。
- 國內：[華為雲：GeminiDB Redis 基本資料型別](https://support.huaweicloud.com/redisug-nosql/nosql_05_0212.html)：核對 Stream 消費組、確認和歷史記錄裁剪。
- 國內：[騰訊雲：RabbitMQ 產品選型建議](https://cloud.tencent.com/document/product/1495/122307)：參考以業務峰值、積壓和資源需求判斷容量。
- 國內：[阿里雲：RocketMQ 事務訊息](https://help.aliyun.com/zh/apsaramq-for-rocketmq/cloud-message-queue-rocketmq-5-x-series/developer-reference/transactional-messages)：核對半訊息、二次確認、事務回查和消費冪等。
- 國外：[RabbitMQ：Streams](https://www.rabbitmq.com/docs/streams)：核對佇列確認與 Stream 保留、重放的區別。
- 國外：[Apache Kafka：Introduction](https://kafka.apache.org/42/getting-started/introduction/)：核對分割槽化主題、事件儲存和重複讀取。
- 國外：[OpenStack：OpenStack-Ansible 2024.2 Messaging](https://docs.openstack.org/openstack-ansible/2024.2/user/messaging/messaging.html)：核對公開部署的 RabbitMQ 預設值與 RPC、通知分別配置。

---

## [Q-0557] Kafka 如何保證訊息不丟失？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0557
- **考點聚焦**：傳送確認、複製與消費進度。生產端確認傳送並留可恢復記錄，Broker 配複製與確認策略，消費成功處理後提交 offset；重試與冪等配套。

## 核心回答

`Kafka` 的訊息可靠性要沿**生產者 → Broker → 消費者**逐段建立可靠交接，關鍵是訊息不能在“上一環認為完成、下一環卻沒有接住”的視窗裡消失。

- **生產端**：檢查非同步傳送結果，失敗或結果不確定時按策略重試。重要業務先留下可恢復的待發記錄，不能只把訊息放進客戶端記憶體緩衝就返回最終成功。使用 `acks=all` 並配合冪等生產者，降低確認不足和傳送重試帶來的風險。
- **Broker 端**：為分割槽配置適當副本，結合 `min.insync.replicas` 限制可接受寫入的同步副本條件，並採用安全的選主策略。訊息保留期和容量要覆蓋允許的故障、消費延遲與恢復時間。
- **消費端**：業務真正處理並提交成功後，再提交相應消費進度；不要拿到訊息或扔進記憶體執行緒池就認為處理完成。提交前崩潰可能重放，所以消費動作還要冪等，失敗訊息要有可追蹤的重試和補償。

常見目標是至少一次交付配合業務冪等。**副本、`ACK` 和提交時機要一起工作，單獨開啟某個引數並不能覆蓋整條鏈路。**

## 進一步解釋

### acks=0、1、all 分別確認到哪裡？

以 `Kafka` 4.1 為例：

- `acks=0`：不等待服務端確認，不能據此判斷訊息是否到達 Broker。
- `acks=1`：Leader 寫入本地日誌後即可確認，不等待全部同步副本；若它此時故障而其他副本還沒接到記錄，就有丟失風險。
- `acks=all`：等待當前同步副本集合確認，不是等待叢集所有機器或所有配置副本，也不等於每條訊息都立即完成物理刷盤。

4.1 文件中 `acks` 預設是 `all`，冪等生產者在沒有衝突配置時也預設啟用；實際配置可以覆蓋或影響這些行為。冪等還要求相容的重試和在途請求配置，不能一邊關閉必要條件，一邊假定重試自動去重。

重試也受可重試錯誤型別、交付超時等條件限制。傳送最終失敗後，應保留記錄、告警並進入可恢復流程，而不是忽略回撥；超時也可能只是確認丟失，重新傳送仍需考慮重複。

### 副本數和 min.insync.replicas 怎樣配合？

例如配置 3 個副本、`min.insync.replicas=2`，並由生產者使用 `acks=all`：當 `ISR` 有 3 個成員時，需要它們都確認，並不是任意 2 個確認就行；`ISR` 只剩 2 個時，需要這 2 個確認；少於要求時，相應寫入應失敗，而不是悄悄按單副本成功返回。

還要關注選主資格和副本故障域。`Kafka` 4.1 新叢集預設啟用 `ELR`，可保留某些已退出當前 `ISR`、但仍具備安全選主資格的副本，因此不能把“只能從當前 `ISR` 選 Leader”當作所有新版本的固定規則。也不應透過不乾淨選主，隨意讓缺少已確認資料的副本接管。

`Kafka` 通常依賴複製和恢復協議提供可靠性，不要求每次寫入都 `fsync`。要討論的是能承受哪些節點、磁碟或故障域失效；若所有有效資料副本都丟失，副本協議不能憑空恢復訊息。

### 業務資料庫與 Kafka 之間的視窗怎麼處理？

例如非同步任務先寫入 `MySQL`，再傳送任務 ID。如果資料庫已提交、程序卻在傳送前退出，`Kafka` 的 `acks` 配置幫不上這一段。

可以在同一資料庫事務中寫任務和 `Outbox` 待發記錄，提交後由投遞程式傳送並重試；也可按場景使用 `CDC` 等可靠事件方案。訊息只帶任務 ID 時，完整任務資料和必要版本還應能從權威儲存取得，不能依賴已經丟失的程序內物件。

`Kafka` 事務可以原子提交適用的輸出訊息和消費位移，配合消費者隔離設定實現相應 `Kafka` 內處理語義；它不會自動把外部資料庫更新或第三方呼叫納入同一個事務。

### 消費進度什麼時候提交？

重點是**提交位置不能越過尚未可靠完成的業務**。常見做法是關閉自動提交，在處理成功後手動提交；自動提交併非天然必丟，關鍵仍是處理、再次 poll 和提交之間的實際順序。

並行處理一批訊息時，要按分割槽追蹤已經連續完成的進度，不能因為後面的任務先結束，就提交一個越過前面未完成任務的位置。進度提交失敗或重新均衡，也可能導致已經完成的動作再次執行，應透過穩定業務鍵、資料庫約束或同事務消費記錄實現冪等。

## 常見追問

**關掉自動提交，就不會丟了嗎？**

還不夠。先提交再落庫、異常被吞掉、只投遞到不持久的記憶體佇列、手動跳過失敗位移，仍可能讓業務漏處理。失敗訊息如果轉移到其他 Topic 或補償儲存，也要確認轉移成功，不能只列印日誌後繼續提交。

**消費者恢復後，為什麼有些訊息已經讀不到？**

`Kafka` 清理日誌不以“每個消費者都處理完”為前提。超過保留期、容量清理或某些壓縮策略下，歷史記錄可能不再完整。因此需要監控積壓與最老未完成訊息的年齡，保留策略和業務補償來源一起設計。

## 參考資料

- 國內：[JavaGuide：Kafka 常見面試題總結](https://javaguide.cn/high-performance/message-queue/kafka-questions-01.html)：借鑑生產、複製和消費三段可靠性的分析，組織正文的逐段交接主線，並解釋業務完成與消費提交之間的重複處理視窗。
- 國內：[advanced-java：如何保證訊息的可靠性傳輸](https://github.com/doocs/advanced-java/blob/main/docs/high-concurrency/how-to-ensure-the-reliable-transmission-of-messages.md)：採用記憶體佇列尚未處理卻提交位移的故障場景，說明為什麼消費進度應以業務可靠完成為依據，而不是僅以訊息被拉取為依據。
- 國內：[阿里雲：Kafka 訂閱者最佳實踐](https://help.aliyun.com/zh/apsaramq-for-kafka/cloud-message-queue-for-kafka/support/best-practices-for-consumers)：採用消費失敗、重複處理和阻塞積壓的討論，解釋失敗訊息如何保留處理入口，以及重試和併發處理需要遵守哪些業務邊界。
- 國外：[Apache Kafka 4.1：Producer Configs](https://kafka.apache.org/41/configuration/producer-configs/)：核對 acks、冪等生產者、在途請求和交付超時的相互條件，說明重試並非無限可靠，確認也不等同於任意故障下資料永存。
- 國外：[Apache Kafka 4.1.2：KafkaConsumer](https://kafka.apache.org/41/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html)：核對拉取位置、已提交位置、處理後提交與自動提交的條件，解釋併發完成順序和故障重放為何影響消費安全。

---

## [Q-18435] 常見訊息佇列有哪些，專案怎樣根據場景選擇？

- **難度**：進階 ｜ **題型**：技術決策 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-18435
- **考點聚焦**：訊息語義與執行約束。比較順序、確認、重試、儲存和消費擴充套件，結合實際負載及維護成本說明選擇，用故障驗證確認適用條件。

## 核心回答

**先問訊息在消費之後還要怎麼用，再看順序、失敗恢復和運維條件。** Kafka 適合把事件長期保留為分割槽日誌，讓多個消費組獨立訂閱並在保留期內回放。RabbitMQ 常用於按路由把訊息交給不同佇列，以及由多個 Worker 分擔同一佇列的任務。RocketMQ 可以優先評估在需要按業務鍵順序投遞、定時或事務訊息的場景。選型時還要看部署和團隊能力，並用真實負載測延遲、積壓恢復及重複處理。

## 放在同一組約束下比較

| 產品         | 儲存與消費擴充套件                                                                               | 順序保證的範圍                                                                       | 失敗後怎麼繼續                                                                                 |
| ------------ | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| Kafka        | 事件追加到有保留策略的分割槽日誌。各消費組有獨立消費進度，同組按分割槽分攤工作                   | 單分割槽按寫入順序讀取，業務處理仍要控制同鍵併發                                       | 提交偏移量記錄恢復位置。跳過、退避重試或死信需要為業務鏈路設計                                 |
| RabbitMQ     | 交換機按繫結把訊息路由到佇列，同一佇列的消費者可以競爭處理。普通佇列在成功確認後結束這次交付 | 普通佇列通常按入隊順序投遞，多消費者並行完成、優先順序和重新入隊都可能改變業務觀察順序 | 分開使用釋出確認與消費確認。按需要配置重新投遞或死信交換機，避免失敗後無限重回原佇列           |
| RocketMQ 5.x | 主題提供訂閱，消費組內可分攤處理，訊息在保留視窗內可以重置進度再消費                         | 同一訊息組的 FIFO 依賴按序生產、按序消費和同步確認。可按業務 ID 劃分訊息組           | 消費返回結果或確認，失敗按組策略重試，重試耗盡可進入死信。事務和定時訊息各有相應型別和使用約束 |

釋出確認說明訊息達到了當前中介軟體配置的接收條件。消費確認或進度提交說明應用承認了處理進度。若消費者已寫入資料庫卻在確認前退出，訊息可能重來，因此要用業務鍵識別同一次操作。事務訊息可以協調生產端本地事務和訊息投遞，消費端仍要自己處理副作用與重放。

## 示例｜零售訂單事件怎樣選？

假設訂單變更要分別被報表和風控消費，二者都有重新計算最近七天資料的需求。可以選 Kafka，用訂單 ID 作為分割槽鍵，讓兩個消費組分別儲存進度。為重算保留所需日誌和磁碟空間，供各組獨立回放。若下游並行處理同一訂單，還需要按訂單版本確認應用順序。

如果該專案另有按配送區域分發列印任務，並只對尚未處理的任務做失敗重投，可以評估 RabbitMQ 的路由和確認。如果重點是定時關單、在成單本地事務結果明確後再投遞事件，則評估 RocketMQ 對應型別。能複用已運維的叢集是一項成本優勢，前提是它滿足回放、順序和恢復要求。

## 怎麼驗證選型？

用真實訊息大小和業務鍵分佈壓測，記錄成功吞吐、端到端 P95/P99、積壓量和最舊待處理訊息的年齡。模擬消費者退出與恢復，檢查同一訂單的順序、副作用去重、重試上限、死信處置與回放。對故障恢復至少用一組可復算的目標對齊。例如假設持續進入 500 條/秒，消費停 60 秒就積壓約 30,000 條。恢復後若穩定處理 750 條/秒，仍有 500 條/秒進入，理想清理時間是 30,000 ÷ 250，也就是 120 秒。實際還要觀察熱點分割槽、重試和下游限流。

## 參考資料

- 國內：[華為雲 Kafka：檢視和重置 Kafka 消費進度](https://support.huaweicloud.com/intl/zh-cn/usermanual-kafka/kafka-ug-0014.html)：參考消費組、分割槽積壓和偏移量重置，核對回放與恢復需要驗證的證據。
- 國內：[騰訊雲：RabbitMQ 訊息可靠性實踐教程](https://www.tencentcloud.com/zh/document/product/1112/64345)：核對釋出確認與消費確認的兩處邊界，以及重複消費的處理。
- 國內：[阿里雲 RocketMQ：事務訊息功能原理與實踐](https://help.aliyun.com/zh/apsaramq-for-rocketmq/cloud-message-queue-rocketmq-5-x-series/developer-reference/transactional-messages)：參考本地事務結果回查和訊息可見性，說明事務訊息覆蓋的邊界。
- 國內：[阿里雲 RocketMQ：死信訊息](https://help.aliyun.com/zh/apsaramq-for-rocketmq/cloud-message-queue-rocketmq-5-x-series/developer-reference/dead-letter-messages)：參考重試耗盡後的死信處置，核對驗證場景。
- 國外：[Apache Kafka：Introduction](https://kafka.apache.org/intro/)：核對分割槽日誌、保留期內重複讀取和分割槽順序。
- 國外：[RabbitMQ：Queues](https://github.com/rabbitmq/rabbitmq-website/blob/main/docs/queues.md)：參考佇列路由、投遞順序及多消費者或重新投遞帶來的約束。
- 國外：[Apache RocketMQ：Ordered Message](https://rocketmq.apache.org/docs/featureBehavior/03fifomessage/)：核對訊息組內 FIFO 的生產、投遞、消費提交及回放邊界。

---

## [Q-0661] 訊息中介軟體出現訊息堆積時如何排查處理？

- **難度**：進階 ｜ **題型**：故障排查 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0661
- **考點聚焦**：生產、消費速率與積壓來源。比較生產速率與成功消費速率，查熱點分割槽、慢處理和下游；限流保護後修瓶頸，再擴消費者追積壓並核冪等。
- **別名關鍵詞**：Q-3431

## 核心回答

訊息堆積先確認**哪些訊息在等、等待多久、積壓是否持續增長**，再比較生產速率與業務處理成功速率，沿著生產端、Broker、消費者和下游依賴定位瓶頸。處理上先保護系統，再修復瓶頸並追趕積壓，最後核對業務結果，不能一看到佇列變長就增加消費者。

首先看積壓範圍：是整個叢集、某個 Topic、某個消費組，還是單個分割槽或佇列。同時觀察積壓趨勢、最老訊息等待時間、生產速率、消費成功速率和錯誤率。削峰期間短暫積壓且能在業務時限內消化，可能符合設計；積壓量不斷增長，或者老訊息遲遲不前進，才需要進一步處理。

指標還要結合訊息系統的語義理解。例如 `Kafka` 基於已提交位點統計的 lag，可能受到提交週期影響，不直接等於業務未處理條數；已拉取位置、已提交位置和業務完成狀態是不同概念。`RabbitMQ` 則要區分尚未投遞的訊息與已投遞但尚未確認的訊息，後者可能已經堆在消費者內部。

## 沿鏈路定位瓶頸

- **生產端**：是否流量突增、重複傳送、重試放大，或者某個業務 key 導致資料傾斜。生產速率沒變而消費速率突然下降，優先找消費鏈路變化。
- **消費者**：例項是否線上、訂閱和分配是否正常，是否剛釋出、頻繁重啟或再均衡；處理執行緒是否在慢 `SQL`、外部介面、鎖、執行緒池或連線池上等待。結合分階段耗時、錯誤日誌和執行緒狀態判斷，不能只看 CPU。
- **下游依賴**：資料庫是否鎖等待、連線耗盡或寫入飽和，外部服務是否超時、限流。消費者多數時間在等一個已經飽和的資料庫時，盲目增加併發可能讓資料庫更慢。
- **Broker 與網路**：是否有磁碟、IO、網路或配額瓶頸，客戶端是否拉取失敗。歷史積壓從磁碟冷讀，也可能增加 Broker 壓力。不能因為報了超時，就直接認定需要擴容 Broker。

還要單獨查持續失敗的“毒訊息”：同一條訊息反覆重試，可能拖住有序佇列，或者造成重投迴圈。應保留失敗原因，透過有上限的重試、退避和失敗佇列等方式處理；有順序要求時，還要明確隔離後是否允許後續事件繼續執行。

## 怎樣處理和追趕積壓

**先止住繼續惡化。** 流量超過能力時，對可延遲業務限流、降級或暫緩生產，保留必要的業務入口；依賴故障時先恢復依賴並限制重試，避免恢復瞬間再次打滿。同步評估磁碟剩餘空間、訊息保留期或 `TTL`，以及業務最晚處理時間，防止還沒追上就發生過期或資料被清理。

**再提高真正有效的消費能力。** 修復慢 `SQL`、重複查詢和阻塞點；業務支援時批次處理，減少逐條網路和資料庫互動。增加消費者、執行緒或預取量，都要確認下游還有餘量，並觀察成功吞吐、延遲和記憶體是否改善。預取變大隻是把更多訊息交到客戶端，不等於它們已經處理完成。

擴容還受分配模型約束。以 `Kafka` 4.1 的常規 `KafkaConsumer` 消費組為例，同組一個分割槽分配給一個消費者，分割槽已經用滿後再加例項不會直接增加分割槽消費並行度。其他 MQ 和 SDK 可能採用不同粒度的負載均衡，不能把這個上限套到所有產品。

**最後有控制地消化歷史積壓。** 保留新流量與補償任務的容量預算，避免追趕任務擠垮實時業務。拆分佇列、遷移訊息或並行處理前，要確定業務 key 的路由和順序要求；不能為了均勻分流，把同一業務實體的有序事件隨意打散。

如果積壓量為 B、穩定的新增速率為 P、有效消費速率為 C，只有 C 大於 P 時，才可以粗略估計追趕時間為 `B / (C - P)`。這裡假設速率相對穩定，實際還要考慮重試、熱點和下游波動。

## 怎樣確認恢復

不只看佇列深度下降，還要看最老訊息等待時間、業務完成狀態、失敗及重試數量、下游負載和消費進度是否持續正常。訊息從 Broker 搬進本地無界執行緒池，或者提前確認、跳過位點，都可能讓監控變好看，卻沒有完成業務處理。

例如訂單事件因資料庫鎖等待而積壓，應先解決鎖競爭，再在資料庫能承受的範圍內恢復消費。訂單寫入成功後推進消費進度，同時保留冪等約束，處理重投；這比直接擴大消費者數量更能對應實際瓶頸。

## 常見追問

**能直接清空佇列或跳到最新位點嗎？**

要看訊息的業務含義和恢復來源。支付、訂單等關鍵事件通常不能直接跳過；可以過期作廢的狀態通知，也要按業務規則處理。需要重放時，應確認源資料完整、補償範圍明確，並控制補償速率和冪等，不能把“以後再補”當成已經恢復。

**擴分割槽後就能保持原來的順序嗎？**

不能直接這樣推斷。`Kafka` 提供的是分割槽內的記錄順序；增加分割槽可能改變後續訊息的 key 路由，應用內部並行處理也可能打亂業務完成順序。需要按業務實體設計路由、遷移和消費方式，跨分割槽不會自動獲得全域性順序。

## 參考資料

- 國內：[JavaGuide：RocketMQ 常見問題總結](https://javaguide.cn/high-performance/message-queue/rocketmq-questions.html)：借鑑“如何解決訊息堆積問題”中的範圍、速率、耗時與分配關係，組織正文的排查順序，並說明擴容須對應真實瓶頸。
- 國內：[advanced-java：訊息佇列延時、過期與積壓](https://github.com/doocs/advanced-java/blob/main/docs/high-concurrency/mq-time-delay-and-expired-failure.md)：採用下游資料庫阻塞、並行度增加存在上限、批次處理和最佳化單條消費流程的分析，解釋吞吐、保留期與補償的關係。
- 國內：[阿里雲 Kafka：使用時出現訊息堆積](https://help.aliyun.com/zh/apsaramq-for-kafka/cloud-message-queue-for-kafka/support/what-do-i-do-if-messages-are-accumulated-when-i-use-apsaramq-for-kafka)：參考位點、提交頻率、消費耗時與例項監控的說明，解釋正文中 lag 波動、處理阻塞及服務端資源問題的區分。
- 國外：[Apache Kafka 4.1：KafkaConsumer](https://kafka.apache.org/41/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html)：位點、消費組和消費進展章節說明拉取位置與提交位置的差別，以及分割槽分配、慢處理和再均衡的約束。
- 國外：[RabbitMQ：Consumers](https://www.rabbitmq.com/docs/consumers)：確認模式、預取和 Consumer Capacity 章節解釋已投遞未確認訊息、消費者過載，以及為何容量指標只能作為擴容線索。

---

## [Q-4224] RocketMQ 與 Kafka 有什麼區別，如何選型？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-4224
- **考點聚焦**：訊息語義與執行成本對照。拿同一業務比較訊息順序範圍、重試/消費模型、事務需求、運維與實測吞吐；例如若核心是可重放事件日誌，重點驗證分割槽與消費者位點，若強調業務訊息語義則驗證對應實現，結論繫結版本與場景。

## 核心回答

**優先看訊息要完成什麼工作。** 如果主需求是訂單超時檢查、生產端事務訊息、失敗重試和死信處理，先評估 RocketMQ，它自帶這些業務訊息能力。如果主需求是日誌或 CDC 事件在多個下游間獨立訂閱、按消費位點重放，並接到流處理和分析系統，先評估 Kafka，它的分割槽日誌和聯結器生態更貼近這種用法。兩者都能做非同步解耦、削峰和資料分發，能否支撐業務還要看訊息語義以及實測結果。

## 選型時先核對這三件事

| 判據                 | RocketMQ                                                                                                                             | Kafka                                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| 訊息什麼時候可消費   | RocketMQ 5.x 有定時、延遲訊息。消費者失敗後還可按消費策略重試，超過配置次數進入死信。                                                | 常規分割槽日誌按位點讀取。如果需要按業務時間投遞，常用獨立排程任務或應用層延遲佇列。                                         |
| 哪些寫入可以一起確認 | 事務訊息把生產者本地事務結果與訊息是否可投遞關聯起來。半訊息先對消費者不可見，生產者按持久化業務狀態確認，必要時由 Broker 發起回查。 | 在 Kafka 內消費並寫另一個主題時，可以把輸出記錄和消費位點放進同一事務。下游採用 `read_committed`，只讀取已提交的事務記錄。 |
| 怎樣保證順序及回放   | RocketMQ 5.x 能按訊息組保序，同組的傳送和消費方式也要滿足順序約束。在訊息保留期內可回溯消費。                                        | Kafka 保證分割槽日誌的順序，同一業務鍵應穩定進入同一分割槽，消費程式碼也要保持處理順序。不同消費組可在保留範圍內獨立追趕或重放。 |

事務的邊界尤其容易混淆。RocketMQ 回查的是生產端本地事務，消費者扣庫存仍要自己處理重複投遞和失敗。Kafka 事務也不會把外部 MySQL 提交或 HTTP 呼叫自動納入同一個原子操作。對寫資料庫的消費者，可以把事件去重記錄和業務狀態更新放進同一個本地事務，提交成功後再確認訊息。

## 同一個訂單業務裡怎麼選？

- **訂單建立後 15 分鐘檢查是否超時。** 可以投遞 RocketMQ 定時訊息，到期後觸發檢查流程，關閉動作由資料庫的條件更新決定，例如只有狀態仍為 `WAIT_PAY` 且當前時間已到截止時間才改為 `CLOSED`。如果支付先完成，檢查不會關閉訂單。如果同一訊息再次投遞，已關閉的訂單也不會再變更。檢查動作是否成功仍由消費者確認。
- **多個下游都要訂閱訂單狀態。** 資料倉儲、審計和實時指標分別維護各自進度，可用 Kafka 接 CDC 流。狀態事件按訂單 ID 分割槽，各組分別向前讀。某個下游修復邏輯後，可以在保留視窗內從舊位點重放。若要重放所有狀態變化，主題的保留及清理策略也要保留這些事件。

已經有成熟的 Kafka 叢集，又只新增少量延遲任務時，可以先評估排程服務的複雜度。單獨運維第二套訊息系統也有成本。壓測要固定訊息大小、熱點鍵比例、副本與確認要求、保留期限和消費者負載，比較端到端 P99、積壓恢復時間和異常重試後的重複率。用同一套業務驗收條件再做決定。

## 參考資料

- 國內：[華為雲架構中心：選擇合適的訊息佇列](https://support.huaweicloud.com/usermanual-architecture/architecture_04_0025.html)：對照實時資料管道與定時、事務、重投等業務訊息的選型維度。
- 國內：[阿里雲 RocketMQ 5.x：事務訊息](https://www.alibabacloud.com/help/zh/apsaramq-for-rocketmq/cloud-message-queue-rocketmq-5-x-series/developer-reference/transactional-messages)：核對半訊息、回查和消費事務邊界。
- 國內：[騰訊雲：RocketMQ 客戶端實踐](https://www-sg.tencentcloud.com/zh/document/product/1113/71875)：核對重複來源、業務冪等鍵以及從指定位置讀取歷史訊息。
- 國內：[火山引擎：投遞日誌到 Kafka](https://docs.volcengine.com/docs/torch-log-service/overview-of-shipping-logs-to-kafka?lang=zh)：核對日誌進入 Kafka 後面向多類客戶端與實時計算的實際接入場景。
- 國外：[Apache Kafka 4.1：Design](https://kafka.apache.org/41/design/design/)：核對 Kafka 消費位點、日誌清理、提交隔離級別和外部系統的事務限制。
- 國外：[Debezium：用 Outbox 在微服務間可靠交換資料](https://debezium.io/blog/2019/02/19/reliable-microservices-data-exchange-with-the-outbox-pattern/)：對照 CDC 管道如何使用業務實體 ID 作為事件鍵，將同一實體的事件送往同一分割槽。

---

## [Q-33073] Canal 的原理是什麼，MySQL binlog 有哪些記錄格式？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-33073
- **考點聚焦**：說明變更讀取方式及三種格式。

## 核心回答

**Canal 使用 MySQL 複製協議訂閱 binlog，把源庫寫入日誌的行變更解析成下游可消費的事件。** 它以複製客戶端身份發出 binlog dump 請求，MySQL 按請求的位置傳送日誌流。Canal 解析事件，從行變更中提取庫表、操作型別以及日誌裡有的變更前後資料，再交給客戶端或投遞到 Kafka 等訊息系統。比如商品表的價格變了，下游可據此重新整理快取或更新搜尋索引。

MySQL 8.0 的三種格式，區別在於怎樣記錄資料修改。

| 格式        | 記錄什麼                                                      | 對下游的影響                                                                                                   |
| ----------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `STATEMENT` | 記錄執行的修改語句                                            | 一條批次修改語句可以只記一份，但消費者拿不到逐行修改結果，某些語句在另一環境重放時還可能得到不同結果           |
| `ROW`       | 資料修改主要記為行事件                                        | 消費者可以識別具體哪些行變了。批次修改許多行時日誌可能更大，前後映象包含哪些列由 `binlog_row_image` 等設定決定 |
| `MIXED`     | 通常記語句，遇到 MySQL 判為不適合按語句記錄的操作就改記行事件 | 同一份日誌裡可以同時出現兩種事件，因此無法保證所有業務變更都帶行資料                                           |

做逐行 CDC 時，源庫使用 `ROW`。想讓常規更新的前後映象中都包含全部列，可以使用 `binlog_row_image=FULL`。表結構變更在 `ROW` 模式下仍可表現為語句事件。MySQL 8.0 預設 `ROW`，從 8.0.34 起 `binlog_format` 與切換格式的做法已被標記為棄用。

## 解碼一次實際更新

在獨立的 MySQL 8.0.46 例項中分三個日誌檔案測試。表 `cdc_demo.score` 的前兩列為 `id`、`points`，第三列 `mark` 初始為空字串。使用 `mysqlbinlog --base64-output=DECODE-ROWS -vv <日志文件>` 檢視事件。

- `STATEMENT` 下，對 `id=1` 加 3 分，輸出儲存了原始的 `UPDATE score SET points=points+3 WHERE id=1`。
- `ROW`、全量映象下，對 `id=2` 加 3 分，輸出有 `Update_rows` 事件。下面節選前兩列，`@1` 和 `@2` 是列序號。

```text
### UPDATE `cdc_demo`.`score`
### WHERE
###   @1=2
###   @2=20
### SET
###   @1=2
###   @2=23
```

- `MIXED` 下，先對 `id=3` 加 3 分，再執行 `UPDATE score SET mark=UUID() WHERE id=3`。同一檔案裡，前一條保留為文字 SQL，後一條記錄為 `Update_rows`，第三列的後映象中是已經生成的 UUID。

Canal 讀到的是這類事件攜帶的變更資訊。以 Canal 客戶端直連為例，可以在一批事件成功寫入下游後再確認。若寫入成功但確認前斷開，同一批事件可能重來，下游需要能冪等處理。恢復讀取還依賴相應的 binlog 位點仍然可用。

## 參考資料

- 國內：[阿里巴巴 Canal：專案原理與部署形態](https://github.com/alibaba/canal)：正文采用複製協議訂閱、解析日誌及向客戶端和訊息系統交付的主線。
- 國內：[阿里巴巴 Canal：ClientExample](https://github.com/alibaba/canal/wiki/ClientExample)：正文采用按批消費後的確認，以及更新事件的前後列資訊。
- 國內：[美團技術團隊：DB 資料同步到資料倉儲的架構與實踐](https://tech.meituan.com/2018/12/06/binlog-dw.html)：正文采用 Canal 從源庫採集變更、交給 Kafka 和下游應用的分工。
- 國內：[騰訊雲資料傳輸服務：binlog 格式及映象配置](https://main.qcloudimg.com/raw/document/product/pdf/571_53341_cn.pdf#page=119)：正文采用 `ROW` 和 `binlog_row_image=FULL` 分別解決行事件和映象列範圍的問題。
- 國外：[MySQL 8.0 Reference Manual：Binary Logging Formats](https://dev.mysql.com/doc/refman/8.0/en/binary-log-formats.html)：正文采用三種格式的語義和按語句重放的限制。
- 國外：[MySQL 8.0 Reference Manual：mysqlbinlog Row Event Display](https://dev.mysql.com/doc/refman/8.0/en/mysqlbinlog-row-events.html)：正文核對日誌檢視引數和行映象的註釋顯示。
- 國外：[MySQL 8.0 Reference Manual：Features Deprecated](https://dev.mysql.com/doc/refman/8.0/en/mysql-nutshell.html)：正文核對預設使用 `ROW` 及 8.0.34 起棄用格式切換。

---

## [Q-0832] 如何保證併發和分散式訊息消費的業務冪等？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0832
- **考點聚焦**：動作去重與原子狀態遷移。業務動作 ID 配唯一約束與原子狀態遷移，重複返回既有結果，外部渠道另對賬。

## 核心回答

訊息消費的業務冪等，是讓**同一業務動作被重複或併發觸發時，不產生額外的業務副作用**。重點是業務狀態的約束和失敗恢復，不能只靠消費者“先查一下是否處理過”。

通常按以下流程設計：

1. **定義穩定的業務冪等鍵**：例如訂單建立請求號、支付流水號、簡訊任務號，並區分動作型別和消費方。重試同一動作複用同一個鍵，不能每次都生成新號。
2. **原子判斷並執行**：透過資料庫唯一約束、條件更新或狀態機決定誰能處理，避免兩個消費者都查到“未處理”後一起執行。
3. **本地事務一起提交**：去重記錄、相關業務修改和本步成功結果放在同一個資料庫事務中，避免只寫了“已處理”卻沒完成業務，或業務完成卻沒有記錄。
4. **提交後再確認消費**：成功提交後才 `ACK` 或提交消費進度；若提交後確認前宕機，重投時讀取已提交結果，不再重複產生業務效果。
5. **外部副作用單獨處理**：簡訊、支付等遠端呼叫不能直接和本地資料庫事務原子提交，需要下游冪等請求號、結果查詢和持久任務恢復等能力配合。

程序內鎖只協調本例項，`Redis` 鎖可以減少多例項競爭，但都不能替代持久業務約束；訊息系統的投遞保證也不能直接延伸成“外部業務永遠只執行一次”。

## 為什麼先查詢、再處理不夠？

假設兩個消費者同時收到同一個下單事件，都查到沒有建立訂單，然後各自插入，普通查詢本身沒有排他性。

可以給訂單建立請求號加唯一約束：同一請求併發插入時，由資料庫決定誰成功。也可以讓任務狀態透過條件更新，從“待處理”轉成“處理中”，只有成功完成狀態轉換的執行者繼續。重點是把檢查與佔有執行資格合成一個原子動作，而不是把兩條普通操作寫在相鄰位置。

冪等鍵要表示業務意圖。例如一次訂單建立與一次簡訊傳送是兩個動作，不應只用同一個訂單號把它們互相去重；使用者確實再次下單，也應有新的請求號。相同冪等鍵卻帶了不同金額、收件人等關鍵引數時，應識別衝突，不能靜默當作同一次操作。

## 本地事務和消費確認怎樣銜接？

以同庫訂單修改為例，可以在一個事務中插入帶唯一約束的消費記錄、修改訂單並記錄成功結果。併發重複請求發生唯一鍵衝突時，要確認已有的成功結果，再按重複完成處理；普通資料庫異常不能一律當成重複訊息吞掉。

三個失敗位置需要分清：

- **本地事務提交前失敗**：業務和去重記錄一起回滾，訊息重投後可以重新執行。
- **事務已提交，`ACK` 前失敗**：業務已完成，重投會命中持久記錄，跳過副作用後重新確認。
- **先 `ACK`，再執行業務時失敗**：訊息系統可能已經不再投遞，本次業務就可能丟失，因此不能把確認放在可靠處理之前。

若將“處理中”狀態單獨提交來認領長任務，還需要記錄執行歸屬、嘗試次數或版本，並設計超時恢復。看到“處理中”只能說明曾被接管，不能證明業務成功；重新認領時也要防止舊執行者恢復後繼續提交結果。

## 下單後發簡訊，怎樣避免重複傳送？

可以先在訂單事務中建立**具有唯一任務號的持久簡訊任務**，把“訂單成功”和“需要傳送簡訊”一起記錄下來。若 MQ 消費職責是可靠登記這個任務，登記事務提交後即可確認消費；獨立傳送器再認領任務、呼叫簡訊平臺並記錄結果。

不過，這隻能可靠儲存傳送意圖，不能消除遠端呼叫的不確定性：簡訊平臺可能已接受傳送，但成功響應丟失；傳送器重啟後只看到本地還沒標成功，直接重發就可能重複。

如果平臺支援冪等請求號，應讓同一簡訊任務的重試複用該號，並確認它的去重範圍與保留期限；支援可靠結果查詢時，可先查詢並恢復本地狀態。若平臺既不能去重、也無法查清結果，僅靠本地鎖和狀態表，就無法同時保證絕不重複、絕不漏發，需要將不確定任務納入對賬和明確的重試策略。

## 常見追問

**`Redis` `SET NX` 去重可以嗎？** 可以作為短期攔截，但它與資料庫修改分屬不同系統。先寫去重鍵後業務失敗，可能錯誤攔住後續重試；業務成功後還沒寫去重鍵就宕機，又可能重複處理。`TTL` 到期、故障切換或快取丟失也會讓歷史去重資訊消失，重要業務仍應有持久約束。

**去重記錄儲存多久？** 至少覆蓋可能的延遲投遞、重試、死信重放和業務補發範圍。沒有通用 `TTL`；超過視窗的歷史重放，應仍能被業務唯一約束、版本或狀態機識別，不能刪完記錄就預設安全。

**冪等也能解決亂序嗎？** 不能直接解決。兩條不同的事件都可能只執行一次，卻按錯誤順序把新狀態覆蓋成舊狀態；還需要按業務版本、允許的狀態轉換或順序處理規則約束。

## 參考資料

- 國內：[JavaGuide：介面冪等性設計詳解](https://javaguide.cn/high-availability/idempotency.html)：業務唯一鍵、去重表和狀態機部分說明怎樣把去重與業務修改放進同一事務，以及鎖為什麼不能代替歷史狀態判斷。
- 國內：[advanced-java：如何保證訊息不被重複消費？](https://github.com/doocs/advanced-java/blob/main/docs/high-concurrency/how-to-ensure-that-messages-are-not-repeatedly-consumed.md)：消費進度尚未確認就重啟的例子解釋訊息為什麼會重投，並透過資料庫唯一鍵說明去重應落到業務資料上。
- 國內：[阿里雲：訊息冪等](https://help.aliyun.com/zh/apsaramq-for-rocketmq/cloud-message-queue-rocketmq-4-x-series/use-cases/consumption-idempotence)：借鑑傳送重試、應答丟失與重平衡的說明，解釋正文中重複消費的來源及穩定業務標識的必要性。
- 國外：[AWS：Making retries safe with idempotent APIs](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/)：呼叫方請求號、原子記錄、遲到請求和引數衝突部分說明冪等鍵如何表達意圖，以及儲存期限和不確定結果如何影響重試。
- 國外：[RabbitMQ：Reliability Guide](https://www.rabbitmq.com/docs/reliability)：消費確認、生產端重發和消費者重投部分說明 ACK 的作用，以及為什麼處理方仍需設計冪等業務邏輯。

---

## [Q-8450] Kafka Rebalance 在哪些情況下觸發，會帶來哪些影響？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-8450
- **考點聚焦**：組成員與分割槽歸屬變化。說明成員、訂閱或分割槽變化如何重新分配工作，分析暫停、重複處理、順序和提交邊界，並結合版本與分配協議解釋。

## 核心回答

**Rebalance 是 Kafka 重新決定一個消費組內各分割槽由誰消費。** 當消費者擴容、退出或丟失心跳，組內成員發生變化。消費者訂閱變化、主題增加分割槽，也可能使現有分配需要更新。使用 Java 客戶端時，業務處理拖得太久，超過 `max.poll.interval.ms` 還沒再次呼叫 `poll()`，也會影響成員資格。配置靜態成員 ID 時，到達這個上限後的分割槽接管可以推遲到會話超時。

Rebalance 會讓交接中的分割槽短暫停止處理，積壓可能上升。新消費者通常從該分割槽已提交的位點繼續，前一個消費者已經做完業務、還沒提交的記錄可能重放。比如已提交位置是 101，舊消費者處理完 101 就被收回分割槽，新消費者接手後可能再次處理 101，所以外部寫入仍需要冪等。

## 為什麼有時全組停，有時只停一部分？

| 分配方式                                                               | 交接行為                                                                                                            |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Classic + Eager，比如 `RangeAssignor`                                  | 組成員先交還各自全部分割槽，再按重新計算的結果領取。原本無須遷移的分割槽也經歷交還。                                    |
| Classic + Cooperative，比如 `CooperativeStickyAssignor`                | 交還要遷移的分割槽，保留的分割槽可繼續消費。分割槽轉移可能需要多輪協作。                                                  |
| Consumer 協議，比如 Kafka 4.2 客戶端顯式配置 `group.protocol=consumer` | Broker 端計算分配，成員逐步協調需要交還和接收的分割槽，無須全組先在一個同步點會合。心跳間隔和會話超時由 Broker 管理。 |

本地 Kafka 4.2.0 用同一套程式分別啟動三組消費者。A 原來獲分配兩個分割槽，B 加入後兩者各分到一個。A 在 Eager 中的撤銷回撥一次收到兩個分割槽，在 Cooperative 和 Consumer 協議中分別只收到一個。B 正常退出後，A 都重新拿到兩個分割槽。另外在 Eager 組把主題從兩個分割槽擴到三個，A 也拿到了新增分割槽。

## 頻繁重平衡怎樣查？

先對照重平衡發生時的客戶端成員變化、部署記錄、心跳超時和兩次 `poll()` 間隔。若時間點總和慢下游或長批次重合，我會先縮小單次拉取批次並控制在途任務，再用實際處理耗時校準超時配置。還要跟蹤重平衡持續時間、分割槽積壓和位點提交錯誤，確認措施有沒有改善消費。

正常交還分割槽時，在 `onPartitionsRevoked` 停止給這些分割槽派發新任務，只提交按分割槽已經連續完成的進度，避免跨過尚未處理成功的記錄。收到 `onPartitionsLost` 說明分割槽已經失去，可以清理本地狀態，並丟棄舊任務遲到的提交結果。

## 參考資料

- 國內：[騰訊雲：Kafka Client Rebalance 技術詳解](https://intl.cloud.tencent.com/zh/document/product/597/73657)：核對 Eager 和 Cooperative 交還範圍及兩階段過程。
- 國內：[阿里雲：檢視 Rebalance 詳情](https://help.aliyun.com/zh/apsaramq-for-kafka/cloud-message-queue-for-kafka/user-guide/view-rebalance-details)：參考定界重新入組、長時間沒有 poll 和提交失敗的日誌。
- 國內：[華為雲：檢視 Kafka 重平衡日誌](https://support.huaweicloud.com/usermanual-kafka/kafka-ug-0037.html)：參考加入、離開、心跳到期的原因和觀測欄位。
- 國內：[程式設計師 Sunday：Kafka 非同步消費後的 Offset 提交時機](https://note.lgdsunday.club/engineering/q075-kafka-consumer-offset/)：核對按分割槽推進完成進度和交接時拒絕舊結果。
- 國外：[Apache Kafka 4.2：Consumer Rebalance Protocol](https://kafka.apache.org/42/operations/consumer-rebalance-protocol/)：核對 KIP-848 的版本、服務端分配和啟用配置。
- 國外：[Apache Kafka 4.2：Consumer Configs](https://kafka.apache.org/42/configuration/consumer-configs/)：核對 `max.poll.interval.ms`、靜態成員及 Classic 分配器配置。
- 國外：[Apache Kafka 4.2：ConsumerRebalanceListener](https://kafka.apache.org/42/javadoc/org/apache/kafka/clients/consumer/ConsumerRebalanceListener.html)：核對撤銷和已經丟失的回撥語義。

---

## [Q-0066] 如何介紹 Kafka 的基本機制？

- **難度**：基礎 ｜ **題型**：概念解釋 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0066
- **考點聚焦**：分割槽日誌與消費進度。生產者寫分割槽日誌，消費者按 offset 讀取；同分割槽有序，消費組分攤分割槽，提交進度用於故障後續讀。

## 核心回答

`Kafka` 可以理解為**分散式、可持久化、可重放的事件日誌系統**，常用於服務間非同步解耦、日誌採集和流式資料管道。介紹基本機制時，可以沿著“生產訊息 → 分割槽儲存與複製 → 消費並提交進度”這條線說。

1. **生產**：`Producer` 把訊息傳送到 `Topic`。一個 `Topic` 可以拆成多個 `Partition`，生產者根據指定分割槽、訊息鍵或分割槽策略選擇目標分割槽，向該分割槽的 `Leader` 寫入。
2. **儲存**：`Partition` 是追加式日誌，訊息在分割槽內有遞增的 offset。分割槽可以分佈在不同 `Broker` 上，並配置副本，由 `Follower` 拉取 `Leader` 的日誌。分割槽提供並行能力，副本提供故障恢復能力，兩者作用不同。
3. **消費**：`Consumer` 主動拉取訊息。以 `Kafka` 4.1 的普通 `Consumer Group` 為例，同組成員分擔分割槽，一個分割槽在組內同一時刻分配給一個消費者；不同組可以獨立讀取同一份日誌，並維護各自進度。
4. **恢復與清理**：消費者提交 offset，供重啟或分割槽重新分配後恢復。訊息不會因為被某個組消費就立即刪除，而是按 `Topic` 的保留、壓縮等策略清理，因此在資料仍保留時可以重放。

## 進一步解釋

### offset、消費位置和提交位置是什麼關係？

offset 標識的是**某個分割槽內的位置**，不是整個 `Topic` 的全域性序號，也不是全域性訊息 ID。壓縮、事務等場景下，消費者看到的 offset 不一定連續。

當前拉取位置會隨拉取推進，已提交位置用於故障恢復。提交的含義是“下一步從哪裡繼續”，並不自動證明此前的業務操作都成功。

例如某分割槽的 40～49 號記錄都已處理，下一條待處理記錄是 50，可以提交位置 50。若業務處理完卻在提交前崩潰，恢復後可能重複處理；若先提交再處理，崩潰後可能跳過未完成的業務。因此常見做法是處理成功後提交，並讓業務寫入具有冪等性。非同步並行處理時，還要避免越過尚未完成的記錄提交進度。

### 訊息可靠性靠什麼？

生產者要檢查傳送結果，合理處理重試；`Broker` 側依賴副本、同步狀態及選主機制。`acks=all` 要求同步副本集合確認，還應結合副本數、`min.insync.replicas` 和故障場景理解，不能解釋為“叢集所有機器都確認”或“任何故障都不會丟”。副本確認也不是每條訊息都立即完成物理刷盤的承諾。

冪等生產者主要處理傳送重試造成的重複寫入。`Kafka` 事務能在適用範圍內，把輸出訊息和消費進度作為一個原子單元；它不會自動把外部資料庫更新、扣款等操作一併納入事務。業務是否重複執行，仍需按實際處理鏈路設計。

### 為什麼有較好的吞吐能力？

主要來自分割槽並行、批次傳送與壓縮、日誌追加寫入，以及對作業系統頁快取和高效資料傳輸的利用。批次可以減少請求和 I/O 開銷，但等待湊批也可能增加延遲；冷資料讀取、網路、磁碟和消費端處理都可能成為瓶頸，不能只用一個固定吞吐數字概括。

## 常見追問

**用使用者 ID 作分割槽鍵，有什麼優缺點？**

在分割槽數和分割槽規則不變時，同一使用者的訊息通常落到同一分割槽，便於按使用者維護狀態和順序處理。但大使用者可能形成熱點，讓一個分割槽積壓而其他分割槽空閒；同組增加消費者也不能把這個分割槽同時分給多個成員來解決問題。

應先確認業務真正要求的是按使用者、按訂單，還是其他粒度有序。拆分熱點鍵能提高並行度，但會改變原來的順序邊界；增加分割槽也可能改變鍵到分割槽的對映，需要考慮遷移期間的順序。即使記錄在分割槽內有序，生產端重試配置或消費端並行執行也可能讓業務完成順序發生變化。

**`Kafka` 是否必須依賴 `ZooKeeper`？**

舊版本曾使用 `ZooKeeper` 管理叢集後設資料；`Kafka` 4.0 起移除了 `ZooKeeper` 模式，使用 `KRaft`。這裡的後設資料協調機制與業務分割槽日誌的 `Leader`/`Follower` 複製，需要分開理解。

## 參考資料

- 國內：[JavaGuide：Kafka 常見面試題總結](https://javaguide.cn/high-performance/message-queue/kafka-questions-01.html)：採用 Producer、Broker、Topic、Partition 的關係，以及分割槽順序、消費進度和可靠性各自承擔的作用，組織訊息從生產到消費的主線。
- 國內：[advanced-java：如何保證訊息佇列的高可用性](https://github.com/doocs/advanced-java/blob/main/docs/high-concurrency/how-to-ensure-high-availability-of-message-queues.md)：採用 Kafka 分割槽分佈、Leader/Follower 複製及故障切換的架構解釋，區分擴大並行能力和增加副本這兩種手段。
- 國內：[美團技術團隊：Kafka 檔案儲存機制那些事](https://tech.meituan.com/2015/01/13/kafka-fs-design-theory.html)：參考分割槽追加日誌的儲存機制，說明正文中 Kafka 以日誌組織持久資料，並利用追加寫和頁快取降低 I/O 開銷；來源中的舊訊息格式和效能實驗數值不作為本文的版本與效能結論。
- 國外：[Apache Kafka 4.1：Design](https://kafka.apache.org/41/design/design/)：依據生產、拉取消費、同步副本與冪等事務的邊界，說明正文中可重放和可靠性仍有配置及業務條件。
- 國外：[Apache Kafka 4.1.2：KafkaConsumer](https://kafka.apache.org/41/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html)：依據消費組分配、當前位置和提交位置的定義，說明正文中提交下一條 offset 的含義及處理與提交之間的故障視窗。

---

## [Q-1951] Kafka 為什麼具有高吞吐，除分割槽並行消費還有哪些影響因素？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1951
- **考點聚焦**：批次順序 I/O 與吞吐限制。順序追加、頁快取、批次壓縮與傳輸減少I/O/網路開銷，分割槽並行外也受副本確認、訊息大小和磁碟限制。

## 核心回答

Kafka 的吞吐來自整條鏈路一起攤薄每條訊息的成本。**生產端按分割槽攢成記錄批，Broker 往分割槽日誌尾部追加，以順序 I/O 和作業系統頁快取處理大量資料，消費者從自己的位點批次拉取。** 批壓縮能減少網路和磁碟位元組。不同分割槽的 Leader 分佈到多個 Broker 後，網路與磁碟負載還能並行分攤。

## 一批訊息經過哪些環節？

| 環節            | 吞吐收益                                                                                                   | 什麼情況下收益會變小                                                                                     |
| --------------- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 生產端攢批      | 同一分割槽的多條記錄合併為一個批。一個傳送請求還能攜帶屬於同一 Broker 的多個批，減少網路往返與請求處理開銷。 | 訊息稀疏或被打散到太多活躍分割槽，批填不滿。加大等待視窗能攢更多記錄，也可能讓低流量時的單條訊息等得更久。 |
| Broker 追加日誌 | 同一分割槽把記錄批追加到日誌段尾部。頁快取能合併寫入，緊跟生產進度的讀請求也較容易命中。                     | 多分割槽的磁碟請求可能交錯。大量回放舊資料會增加實際磁碟讀，並與近期熱點爭用頁快取。                       |
| 讀出與傳送      | 在支援的 Linux 明文傳輸路徑上，Broker 可用 `sendfile` 把檔案資料傳到套接字，省去經使用者態來回搬運。         | Kafka 4.1 的設計文件註明 TLS/SSL 路徑不走這條 `sendfile` 最佳化，還要計算加解密的 CPU 成本。               |
| 批壓縮          | 多條事件的欄位名和取值往往重複，整批壓縮能減少傳輸和儲存量。日誌可用壓縮形式儲存，消費者再解壓。           | 已經壓縮的資料收益可能小。壓縮、解壓及 Broker 校驗也需要 CPU，若 Broker 需要轉換編碼還會有重壓縮開銷。   |

`batch.size` 控制生產者嘗試攢批的位元組數，`linger.ms` 控制未滿批時主動等候的時間。達到任一條件就可以傳送。Broker 背壓仍可能讓實際等待更久。因此這兩個值要結合每個分割槽的流量和延遲目標看。

## 為什麼加分割槽後，有時吞吐還是上不去？

舉個容量估算。4 個分割槽，每個分割槽端到端能處理每秒 1,000 條。均勻分佈時，4,000 條/秒剛好吃滿容量。若同樣的流量有 70% 落在同一個分割槽，該分割槽每秒進入 2,800 條，積壓增長 1,800 條。其他分割槽的空閒容量無法消化這個分割槽的訊息。單純增加消費者，或者加分割槽卻仍讓同一熱點鍵集中，無法解除這個瓶頸。

現場先同時看分割槽級寫入速率、消費延遲和位點積壓。只有少數分割槽持續落後時，檢查鍵分佈和分割槽 Leader 是否集中。如果各分割槽一起落後，再對照生產批的體積、Broker 的 CPU 和磁碟、跟隨副本延遲、消費者的業務處理速率。比較吞吐要固定訊息大小、副本與確認策略、傳輸加密、讀寫併發和延遲目標。重點看積壓能否長期穩定，以及 P99 延遲是否仍可接受。

## 參考資料

- 國內：[美團技術團隊：基於 SSD 的 Kafka 應用層快取架構](https://tech.meituan.com/2021/01/14/Kafka-SSD.html)：核對 Page Cache 命中與冷回放造成的磁碟讀和快取競爭。
- 國內：[阿里雲 Kafka：生產實踐](https://www.alibabacloud.com/help/zh/apsaramq-for-kafka/cloud-message-queue-for-kafka/use-cases/best-practices-for-producers)：參考相同分割槽如何組成記錄批，以及碎片化小批的請求開銷。
- 國內：[華為雲架構中心：Kafka 效能最佳化](https://support.huaweicloud.com/intl/zh-cn/usermanual-architecture/architecture_04_0058.html)：對照熱點鍵、分割槽和 Leader 分佈不均，並確認壓縮率與 CPU 的取捨。
- 國內：[火山引擎開發者社群：Kafka 為什麼快？](https://developer.volcengine.com/articles/7392433777617666058)：用於梳理順序 I/O、批處理、壓縮和複製最佳化，Broker 校驗和 TLS 限制以 Apache 文件為準。
- 國外：[Apache Kafka 4.1：Design](https://kafka.apache.org/41/design/design/)：核對記錄批格式、日誌追加、消費者位點、批壓縮和 TLS 下的傳輸路徑。
- 國外：[Confluent：Kafka 吞吐和延遲實測](https://developer.confluent.io/learn/kafka-performance/)：參考在標明副本確認、訊息大小和負載條件下分別測穩定吞吐和延遲的做法。

---

## [Q-0336] 專案中訊息佇列有哪些作用，QPS 情況如何？

- **難度**：進階 ｜ **題型**：專案深挖 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0336
- **考點聚焦**：非同步解耦、削峰與吞吐口徑。用訂單後通知說明非同步解耦和削峰，講生產、消費與重試；QPS 區分峰值傳送、成功處理及積壓。

## 核心回答

下面以“訂單建立後非同步傳送通知”為參考專案，說明訊息佇列的作用和 `QPS` 的回答口徑。

**業務上，`MySQL` 儲存訂單，MQ 傳遞訂單事件，獨立消費者處理通知。** 下單介面完成必要校驗和訂單事務後返回訂單建立結果，不同步等待通知渠道；通知成功與否透過後續狀態跟蹤。MQ 在這裡主要承擔三件事：

- **非同步處理**：把不影響本次訂單建立結果的通知移出主鏈路，減少等待下游的時間。
- **解耦**：訂單服務釋出有明確契約的事件，由通知服務訂閱；新增其他訂閱方時，不必把它們都接進下單介面的同步呼叫鏈。
- **緩衝短時峰值**：消費者按通知渠道和資料庫能承受的速率處理積壓，同時保留失敗重試、告警和補償入口。

**`QPS` 要分口徑回答**：入口介面每秒多少請求、每秒成功釋出多少訊息、每秒成功完成多少業務處理，並說明平均值還是峰值、觀察視窗、部署規模、訊息大小及可靠性配置。一條請求可能產生多條訊息，重試也可能產生多次投遞，這幾個速率不能直接當成同一個數字。

## 進一步解釋

### 如何把“訂單已提交”可靠地通知出去？

參考設計可以在同一個 `MySQL` 事務內寫訂單和 `Outbox` 事件記錄；事務提交後，由投遞程式讀取事件併傳送到 MQ，確認傳送結果後推進投遞狀態。這樣，程序即使在訂單提交後、釋出訊息前退出，仍有持久記錄可繼續投遞。

傳送超時並不一定表示訊息沒有到達 Broker，因此重試可能帶來重複。消費者應以穩定的業務事件標識處理冪等，記錄業務處理狀態，成功後再確認消費或推進消費進度。需要外部通知渠道時，還應使用其冪等請求能力或結果查詢，處理“通知已發出、響應卻丟失”的情況。

傳送確認與業務完成是不同階段。例如 `RabbitMQ` 的 `publisher confirm` 表示 Broker 已按相應語義接管訊息，並不表示消費者已經發完通知；`consumer acknowledgement` 則由消費者按實際處理結果發出。不同 MQ 的儲存、確認與重試機制應分別說明。

### MQ 削峰，為什麼還會出現積壓？

削峰只是用時間換瞬時處理能力，不會憑空增加消費者或下游容量。短時流入高於消費能力，可以在允許的延遲範圍內排隊；如果長期流入大於有效消費能力，積壓就會持續增長。

因此，這個參考專案還需要限制在途任務、觀察最老訊息等待時間，並設定積壓告警。渠道限速時，應控制消費併發；不可恢復的訊息應進入可追蹤的失敗處理流程。佇列容量、訊息保留期和通知時效也要匹配，不能把訊息放進 MQ 就認為已經解決了超載。

### QPS 的數字具體從哪裡來？

介面速率可從閘道器或服務監控獲得；訊息釋出、投遞、確認、重試及積壓趨勢，應結合 Broker 和應用指標觀察。還要把“拉到訊息”“確認了訊息”和“業務真正完成”分開，批次處理也要統一按訊息條數或業務動作統計。

報實際峰值時，說明它持續了多長時間、成功率和延遲怎樣、當時有多少例項。報壓測能力時，說明訊息體大小、消費者處理邏輯、持久化與副本配置，以及是否接入真實下游。只測 Broker 空訊息寫入，不能代表訂單通知整條鏈路的穩定吞吐。

如果尚未測得吞吐上限，可以先說明目前驗證的功能鏈路和已有監控口徑，再給出準備怎樣測量，以及預期會受哪些瓶頸限制。

## 常見追問

**用了 MQ，介面返回成功代表什麼？**

在上述設計中，代表訂單事務已經成功，可靠事件已記錄；不代表通知已經傳送成功。如果核心業務也改成排隊處理，介面應表達“已受理”，並提供結果查詢或回撥，不能把入隊成功當成最終業務成功。

**為什麼不用執行緒池直接非同步執行？**

程序內執行緒池更簡單，適合允許丟失或能從別處恢復的短任務。跨服務解耦、程序重啟後繼續處理、持久積壓和獨立擴縮容等要求，則更適合評估 MQ。但 MQ 同樣增加了依賴、部署和故障處理成本，低流量簡單鏈路未必需要它。

**下游掛了，能一直重試嗎？**

應區分臨時故障、引數錯誤和已經失去時效的訊息。重試需要退避、次數或時間預算，並配合失敗狀態、死信或補償流程。持續高頻重試既可能壓垮恢復中的下游，也可能擠佔正常訊息的處理能力。

## 參考資料

- 國內：[JavaGuide：訊息佇列基礎](https://javaguide.cn/high-performance/message-queue/message-queue.html)：採用非同步、削峰、解耦及訊息可靠性分階段的說明，把作用對應到主鏈路、通知消費者和失敗恢復，區分受理結果與業務完成。
- 國內：[advanced-java：為什麼使用訊息佇列](https://github.com/doocs/advanced-java/blob/main/docs/high-concurrency/why-mq.md)：採用同步依賴改成事件訂閱、短時流量排隊與最終一致的場景分析，解釋非同步處理的收益及引入後的複雜度。
- 國內：[美團技術團隊：訊息佇列設計精要](https://tech.meituan.com/2016/07/01/mq-design.html)：採用產品變更、訂單後續通知和本地記錄加補償的案例，說明哪些步驟可以非同步，以及可靠通知為什麼需要持久記錄和重複處理設計。
- 國外：[AWS：Transactional outbox pattern](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html)：採用業務資料與事件記錄同事務提交、再非同步投遞的過程，解釋資料庫提交成功而訊息傳送失敗的視窗及重複投遞問題。
- 國外：[RabbitMQ：Reliability Guide](https://www.rabbitmq.com/docs/reliability)：核對生產確認、消費確認與失敗重投的職責，說明 Broker 接管訊息為什麼不等於下游業務完成，以及消費者為何需要冪等處理。

---

## [Q-4086] MQTT 的工作機制、QoS 與適用場景是什麼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-4086
- **考點聚焦**：釋出訂閱、交付等級與去重。MQTT由Broker按Topic轉發釋出訂閱，QoS0盡力、1至少一次、2在協議交付範圍去重；會話和保留訊息服務弱網，業務處理仍需冪等。

## 核心回答

**MQTT 是常用於物聯網的輕量釋出訂閱協議，客戶端透過 Broker 按主題交換訊息。** 裝置通常在 TCP 連線上建立 MQTT 會話。客戶端用 `SUBSCRIBE` 登記感興趣的主題過濾器，用 `PUBLISH` 把訊息發到具體主題，Broker 將訊息轉給匹配的訂閱者。同一裝置可以釋出自己的讀數，也可以訂閱發給它的指令。

MQTT 的 QoS 定義一次傳送方到接收方的交付方式。釋出者到 Broker、Broker 到訂閱者分別確認，因此傳送方收到 Broker 的確認時，只能認定這段協議交付取得了相應進展。業務操作是否執行成功，要由處理端單獨回執。

## 三檔 QoS 怎麼選？

| QoS | 交付語義             | 成功路徑與用法                                                                                                      |
| --- | -------------------- | ------------------------------------------------------------------------------------------------------------------- |
| 0   | 最多一次，允許丟失   | 只有 `PUBLISH`，沒有 MQTT 層確認。適合持續上報、能容忍缺幾條的溫度資料                                              |
| 1   | 至少一次，可能重複   | `PUBLISH → PUBACK`。未確認的訊息可能在會話恢復後重發，適合帶業務訊息 ID 的告警                                      |
| 2   | 單段協議交付恰好一次 | `PUBLISH → PUBREC → PUBREL → PUBCOMP`。雙方用報文識別符號維護去重狀態，增加互動開銷，使用前要確認 Broker 與客戶端支援 |

訂閱回覆 `SUBACK` 會告知授予的 QoS 上限。例如釋出用 QoS 2，某訂閱授予的上限是 1，Broker 對該訂閱使用 QoS 1。處理告警、指令等業務時，可按訊息 ID 冪等執行，需要知道裝置是否完成時再收業務回執。

## 弱網重連和新訂閱各靠什麼？

- **會話恢復。** 同一客戶端標識在已有會話仍保留時，可以恢復訂閱和待交付訊息。MQTT 3.1.1 用 `Clean Session` 控制，MQTT 5.0 用 `Clean Start` 決定是否從舊會話接續，用 `Session Expiry Interval` 決定斷線後保留多久。離線積壓還受平臺限額和訊息過期等條件約束。
- **保留訊息。** 釋出時設定 `RETAIN`，Broker 可按主題儲存最近一條保留訊息。符合保留處理條件的新訂閱可以立即拿到該狀態。例如裝置面板剛上線就顯示最近釋出的線上狀態。

本地用 MQTT 3.1.1 驗證時，釋出側 QoS 2 完成四個報文交換，訂閱上限 1 的客戶端實際以 QoS 1 收到訊息。新訂閱拿到主題的最後一條保留狀態，裝置用同一會話重連後則收到離線期間排隊的 QoS 1 訊息。

這種模式適合一端長期保持連線、需要持續上報和收指令的裝置。偶爾查詢裝置資訊可以用 HTTP 請求響應。若後端還要保留遙測歷史供多個服務回放，可以由 MQTT Broker 將裝置事件轉給 Kafka。

## 參考資料

- 國內：[EMQX：MQTT QoS 0、1、2 解析](https://www.emqx.com/zh/blog/introduction-to-mqtt-qos)：參考三檔確認報文、QoS 2 的報文識別符號釋放和遙測選型。
- 國內：[騰訊雲物聯網開發平臺：MQTT 永續性會話](https://cloud.tencent.com/document/product/1081/102805)：參考 MQTT 3.1.1 透過客戶端標識恢復訂閱和離線訊息的例子。
- 國內：[阿里雲物聯網平臺：MQTT 協議接入規範與版本特性](https://help.aliyun.com/zh/iot/user-guide/mqtt-protocol)：參考釋出保留訊息及 MQTT 5.0 訂閱保留處理的選項。
- 國內：[華為雲 IoTDA：MQTT 使用指導](https://support.huaweicloud.com/devg-iothub/iot_02_2200.html)：參考裝置上報、雲端下發和裝置業務響應使用不同主題的實踐。
- 國內：[EMQX：MQTT 與 Kafka 整合實踐](https://www.emqx.com/zh/blog/mqtt-and-kafka)：參考 MQTT 裝置接入與 Kafka 下游事件處理的分工。
- 國外：[OASIS：MQTT Version 5.0](https://docs.oasis-open.org/mqtt/mqtt/v5.0/mqtt-v5.0.html)：核對分段交付、訂閱 QoS 上限、保留訊息和會話過期。
- 國外：[OASIS：MQTT Version 3.1.1](https://docs.oasis-open.org/mqtt/mqtt/v3.1.1/os/mqtt-v3.1.1-os.html)：核對 Clean Session 和離線待交付訊息的會話規則。
- 國外：[AWS IoT Core：MQTT](https://docs.aws.amazon.com/iot/latest/developerguide/mqtt.html)：用於核對實際雲服務可能只支援 QoS 0 和 1，以及兩個 MQTT 版本的會話引數。

---

## [Q-1627] 訊息佇列結構是什麼？

- **難度**：基礎 ｜ **題型**：概念解釋 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1627
- **考點聚焦**：訊息交接與消費進度。生產者寫Broker儲存，消費者拉/收後處理確認，位置/佇列維護進度，失敗重試和持久化保證交接。

## 核心回答

典型的訊息中介軟體有**生產者、Broker 和消費者**。生產者把事件及業務標識傳送給 Broker，Broker 把它路由到對應佇列或主題分割槽並按配置儲存。消費者訂閱後拉取或接收投遞，處理完成再確認。Broker 或客戶端還要維護消費進度。訊息內容回答「要處理什麼」，消費進度回答「誰已經處理到哪裡」。理解這兩個狀態，就能說明為什麼同一訊息能交給兩組業務，或者在一個消費者斷開後重新交付。

## Broker 需要儲存哪些資訊？

| 內容     | 常見組織                               | 用途                                                     |
| -------- | -------------------------------------- | -------------------------------------------------------- |
| 訊息     | 訊息 ID、事件型別、業務標識、負載      | 例如 `OrderCreated` 以及對應的訂單號                     |
| 儲存位置 | 佇列，或主題下的一個分割槽加訊息位點     | 確定送到哪裡、由哪個分割槽讀出，支援分割槽內有序與多分割槽擴充套件 |
| 訂閱進度 | 每組每分割槽的位點，或已投遞未確認的記錄 | 識別該組的新訊息、未完成交付以及重啟後應從哪裡繼續       |

以訂單事件為例，發票組和統計組分別訂閱同一個主題，通常各有一份處理進度。在 Kafka 這類分割槽日誌裡，同一消費組的成員分擔分割槽，不同組可以從同一日誌獨立讀取。Kafka 的讀取位置會隨著 `poll` 前進，已提交位置才是該組恢復時的依據。訊息在保留週期裡還能被其他組讀取或用於重放。採用逐條確認的系統則可明確記錄各條未確認交付，收到確認後更新投遞狀態。具體何時清理訊息、由誰觸發重試，取決於中介軟體型別及配置。

## 一條訊息怎樣同時交給兩組消費者？

用 Redis Streams 演示佇列資料與組進度。日誌寫入 O1、O2 兩條訂單事件，開兩個消費組，三名消費者依次讀取。

| 操作                               | 看到的結果                                                  |
| ---------------------------------- | ----------------------------------------------------------- |
| 發票組的 b1、b2 分別讀取一次       | b1 得到 O1，b2 得到 O2。發票組有 2 條待確認記錄             |
| 統計組的 a1 讀取一次               | a1 得到 O1。統計組有 1 條待確認記錄                         |
| b1 用 `XACK` 確認 O1               | 發票組待確認數從 2 變 1，統計組仍為 1，日誌中依然有兩條訊息 |
| b1 用 `XCLAIM` 接管 b2 未確認的 O2 | O2 的待確認歸屬轉給 b1，後續仍需成功後確認                  |

生產者收到寫入確認時，只能確定 Broker 按配置處理了傳送。消費者在業務成功後再確認，才能用待確認或已提交的進度恢復。如果業務剛處理完但還沒來得及確認，重投可能讓同一訂單進入處理程式碼兩次，適合用穩定的事件 ID 和冪等寫入保護最終結果。

## 參考資料

- 國內：[騰訊雲 CKafka：詞彙表](https://cloud.tencent.com/document/product/597/32544)：核對 Broker、分割槽、訊息副本和確認的定義。
- 國內：[華為雲 MRS：Kafka 基本原理](https://support.huaweicloud.com/intl/zh-cn/ally-visitor-1-usermanual-mrs/mrs_08_001301.html)：核對主題與分割槽的儲存關係及組內分擔、組間獨立讀取。
- 國內：[阿里雲 Kafka：管理 Consumer 的 Offset](https://help.aliyun.com/zh/apsaramq-for-kafka/cloud-message-queue-for-kafka/support/how-can-i-manage-consumer-offsets-in-the-console)：核對客戶端讀取之後何時把恢復位置提交給 Broker。
- 國內：[Apache RocketMQ 社群：基本概念](https://rocketmq.apache.org/zh/docs/introduction/02concepts/)：核對訊息位點、消費位點、消費者分組和訊息堆積的含義。
- 國外：[Apache Kafka：KafkaConsumer](https://kafka.apache.org/42/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html)：核對已讀取位置和已提交位置，以及恢復時讀取下一條記錄的語義。
- 國外：[Redis：Streams](https://redis.io/docs/latest/develop/data-types/streams/)：核對同組分發、獨立組、待確認記錄、確認及接管的行為。

---

## [Q-15986] Kafka 如何保證訊息的順序消費？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-15986
- **考點聚焦**：分割槽順序與消費併發。說明生產者分割槽、日誌追加和消費者處理的關係，區分分割槽內順序及全域性順序。

## 核心回答

`Kafka` 能提供**同一分割槽內按 offset 讀取**。要讓某一類業務事件按順序完成，還需要兩步。生產者把需要有序的事件放到同一分割槽，消費者對這個分割槽按順序處理，確認前一條成功後再處理後一條。多個分割槽可以並行消費，`Topic` 整體沒有統一的 offset 順序。

## 從生產到處理要守住哪些順序

1. **先定業務範圍。** 例如要求同一訂單的建立、支付、發貨有序，就用訂單 ID 作訊息鍵。在分割槽數和分割槽規則不變的前提下，同一個鍵可以穩定路由到同一分割槽。分割槽記錄的是實際追加順序，多個生產者併發提交時，業務順序仍需要在源頭排序或用業務序號校驗。生產者啟用冪等傳送並滿足相容配置，可避免重試把同一生產者發往一個分割槽的記錄寫亂。
2. **消費端按分割槽序列。** 在常規消費者組裡，一個分割槽同一時刻分配給組內一個消費者。最直接的做法是讓每個分割槽的記錄序列處理，不同分割槽交給不同消費者或不同工作佇列。若用一個執行緒統一 `poll()`，再分發給工作執行緒，應按分割槽排隊，並由持有 `KafkaConsumer` 的執行緒操作拉取和提交。
3. **只提交已完成的處理字首。** 例如分割槽 0 的 offset 10 是“建立訂單”，11 是“支付訂單”。這兩條若並行執行，即使按 10、11 拉到了，11 也可能先寫完。此時提交 12，重啟會從 12 繼續，10 就被跳過。要等 10 和 11 都處理成功才能提交 12。對於必須嚴格依次生效的事件，還要讓 10 處理成功後才開始處理 11。

下面刻意讓同一分割槽的兩條記錄並行完成，用來說明亂序完成時提交位點的風險。嚴格要求業務效果依次生效時，應序列處理這兩條記錄。

```mermaid
flowchart TB
    accTitle: Kafka 只能提交到已处理记录的连续前缀
    A["按 offset 10、11 拉取"]
    A --> B["11 先处理成功，10 仍未完成"]
    B -->|"此时提交 12 并重启"| C["从 12 继续，10 被跳过"]
    B -->|"等待 10 也成功"| D["两条记录均成功，再提交 12"]
```

“已完成的字首”針對實際拉到的記錄順序。日誌壓縮或事務等情況下，消費者看到的 offset 可能跳號，不能把每個數字都當成一條等待完成的記錄。

## 失敗、擴容時怎樣保持順序

前一條處理失敗時，可以暫停該分割槽，按規則重試後再繼續。如果把失敗事件轉到另一個佇列並放行後續事件，就要由業務序號或狀態校驗處理可能的錯序。重新分配分割槽時，應停止繼續派發被收回分割槽的新工作，只提交已成功處理的字首，並讓重放的操作具備冪等性。

增加消費者時，同組任務按現有分割槽重新分配。如果消費者數量已經達到分割槽數，再加消費者也不會提高這組對該主題的分割槽級並行度。增加分割槽則可能改變訊息鍵的對映。若仍要求同一鍵有序，要規劃切換期間如何先處理舊分割槽裡的事件，再接續新分割槽。

如果業務必須在所有事件間建立一個先後順序，可以讓它們進入同一分割槽並序列處理，但會犧牲分割槽級並行。通常先確認是否只需要按訂單、賬戶或其他業務鍵有序。

## 參考資料

- 國內：[JavaGuide：Kafka 常見面試題總結](https://javaguide.cn/high-performance/message-queue/kafka-questions-01.html)：參考同一業務鍵寫入同一分割槽以及多個分割槽之間的順序邊界。
- 國內：[美團技術團隊：Kafka 檔案儲存機制那些事](https://tech.meituan.com/2015/01/13/kafka-fs-design-theory.html)：參考分割槽是獨立有序佇列，以及 offset 如何在分割槽內定位訊息。
- 國內：[阿里雲：Kafka 訂閱者最佳實踐](https://help.aliyun.com/zh/apsaramq-for-kafka/cloud-message-queue-for-kafka/use-cases/best-practices-for-consumers)：參考非同步處理時自動提交可能跳過業務進度的說明。
- 國內：[騰訊雲：訊息佇列 CKafka 版技術架構](https://cloud.tencent.com/document/product/597/10067)：參考消費者與分割槽的分配關係，說明一個消費程序可以同時承接多個分割槽。
- 國外：[Apache Kafka 4.1.2：KafkaConsumer](https://kafka.apache.org/41/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html)：核對常規消費組、按分割槽有序處理、執行緒安全和提交下一位置的語義。
- 國外：[Apache Kafka 4.1：Producer Configs](https://kafka.apache.org/41/configuration/producer-configs/)：核對冪等傳送與重試時的寫入順序約束。
- 國外：[Confluent：Multi-Threaded Messaging with the Apache Kafka Consumer](https://www.confluent.io/blog/kafka-consumer-multi-threaded-messaging/)：參考按分割槽分發工作以及重新分配時停止派發、等待和提交的做法。

---

## [Q-2028] WebSocket 如何工作？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2028
- **考點聚焦**：雙向幀通訊與連線恢復。建立握手後雙向幀傳訊息，應用處理鑑權、心跳、關閉和重連；連線存在不代表訊息自動可靠。

## 核心回答

`WebSocket` 先握手建立一條長期保持的訊息通道，握手成功後，客戶端和伺服器都可以主動發訊息。**握手協商連線，資料幀傳遞訊息，控制幀管理連線。** 誰能進入哪個房間、收到訊息後是否成功處理、斷線後應從哪裡恢復，由應用定義。

## 握手如何切換協議

經典的 `HTTP/1.1` 握手從一個 `GET` 請求開始，包含 `Upgrade: websocket`、`Connection: Upgrade` 和隨機生成的 `Sec-WebSocket-Key`。服務端同意後，返回 `101 Switching Protocols` 和根據這個隨機值計算的 `Sec-WebSocket-Accept`。客戶端校驗響應，隨後在這條連線上讀寫 `WebSocket` 幀。

`wss://` 先建立 `TLS`，再在加密通道里握手。經過反向代理時，要確認代理支援所用的握手方式，以及長連線的空閒超時。使用 `HTTP/2` 時，如果端點支援 `WebSocket` 擴充套件，可以在一條 `HTTP/2` 流上用擴充套件 `CONNECT` 建立通道。上面的 `Upgrade` 和 `101` 是 `HTTP/1.1` 的方式。

服務端可在接受握手前校驗登入會話，並檢查瀏覽器請求帶的 `Origin` 是否被允許。連線建立後，仍要根據使用者身份檢查訂閱房間或傳送訊息的許可權。`Sec-WebSocket-Key` 用於協議握手，登入使用者由會話等身份憑據識別。

## 訊息、心跳和關閉怎麼區分

- **資料幀**承載文字或二進位制訊息。長訊息可以拆成多個幀，接收端按訊息邊界重組。一條 `TCP` 連線提供有序位元組流，訊息邊界由 `WebSocket` 幀格式提供。
- **`Ping` / `Pong` 控制幀**用於探活。例如服務端傳送 `Ping`，活躍的對端按協議回覆 `Pong`。瀏覽器原生 `WebSocket` API 中，頁面可以透過 `send()` 傳送應用層心跳，協議級控制幀由瀏覽器處理。
- **`Close` 控制幀**用於關閉握手。收到 `Close` 的一方如果還沒發過 `Close`，就回復 `Close`。遇到網路斷開時，客戶端可能直接收到異常斷開通知。

例如服務端把一條協作文件更新拆成多個幀推送給客戶端，中間可以插入一個 `Ping`。客戶端收到所有資料片段後重組更新，同時按協議回覆 `Pong`。`Pong` 表明對端協議棧對探測作出了響應，編輯是否寫入應由服務端用業務訊息確認。若斷線，客戶端可以帶著最後確認的版本重連，服務端按保留的操作記錄補齊，超過記錄保留範圍時返回新快照。

## 對應教程

- [深度研搜：FastAPI 介面與專案閉環](https://didilili.github.io/ai-agents-from-zero/#/实战项目-深度研搜/14-FastAPI接口与项目闭环) §1、§5 涵蓋 `POST /api/task` 啟動任務、`/ws/{thread_id}` 按會話回傳進度，以及前端文字心跳與服務端 JSON 回覆。

## 參考資料

- 國內：[阮一峰：WebSocket 教程](https://www.ruanyifeng.com/blog/2017/05/websocket.html)：參考瀏覽器連線狀態與收發示例，解釋長連線上雙方如何主動通訊。
- 國內：[JavaGuide：常見應用層協議總結](https://javaguide.cn/cs-basics/network/application-layer-protocol.html)：參考 WebSocket 一節的請求頭、響應頭和訊息分幀過程。
- 國內：[騰訊雲：負載均衡 WS/WSS 協議支援相關](https://cloud.tencent.com/document/product/214/15186)：參考明文和加密通道的部署說明，核對 WS 與 WSS 的區別。
- 國內：[阿里雲：CLB 使用 WebSocket 協議實現資訊實時推送](https://help.aliyun.com/zh/slb/classic-load-balancer/use-cases/overview-of-websocket-and-websocket-secure)：參考代理監聽和 WebSocket 服務的配置，核對 TLS 與 WebSocket 握手可經由代理處理。
- 國外：[IETF：RFC 6455，WebSocket 協議](https://www.rfc-editor.org/rfc/rfc6455.html)：核對 HTTP/1.1 握手、分片、來源校驗及 Ping、Pong、Close。
- 國外：[IETF：RFC 8441，透過 HTTP/2 建立 WebSocket](https://datatracker.ietf.org/doc/html/rfc8441)：核對支援擴充套件 CONNECT 的端點怎樣在 HTTP/2 流上建立 WebSocket。
- 國外：[MDN：WebSocket API](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket)：核對瀏覽器對頁面開放的傳送、關閉和事件介面。

---

## [Q-0946] SSE 如何處理斷連並進行心跳保活？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0946
- **考點聚焦**：連線保活與任務狀態解耦。服務端定期註釋心跳並感知斷開釋放連線，代理禁緩衝/設合適超時；客戶端退避重連而任務狀態獨立保留。

## 核心回答

`SSE` 保活主要靠服務端週期性寫入並重新整理心跳，以及把代理的空閒超時設定得長於心跳間隔。心跳可以使用 `: ping\n\n` 這樣的註釋事件；具體間隔根據整個鏈路最短的空閒超時選擇，不能只照抄一個固定秒數。

斷連後，連線資源應釋放，業務任務是否繼續由任務模型決定。原生 `EventSource` 會自動嘗試重連；基於 `Fetch` 的實現則要自行約定重試、退避和事件恢復。客戶端重新訂閱同一任務，不應重新建立一次任務。

## 服務端與客戶端分別處理

- **服務端**：任務沒有輸出時仍傳送心跳；感知連線關閉後停止寫入，清理訂閱、佇列和相關協程。若任務需要後臺繼續，任務狀態和結果獨立儲存，不能隨連線一併銷燬。
- **代理層**：關閉會延遲推送的響應緩衝，檢查閘道器、負載均衡和服務容器的空閒與總時長限制。心跳只能緩解空閒超時，不能繞過明確的連線最大壽命。
- **客戶端**：區分認證失敗、限流、業務終態和瞬態網路錯誤；瞬態錯誤採用帶抖動的退避並限制重試頻率。收到任務終態後關閉訂閱，不繼續盲目重連。

## 如何補回斷線期間的資料

服務端為可重放事件分配穩定遞增序號並持久儲存。重連時根據 `Last-Event-ID` 或顯式遊標補發後續事件；已過保留期則返回任務快照或明確的恢復方式。只有設定 `id` 而沒有日誌和重放邏輯，仍然無法補回丟失事件。

下面假設事件 18 已經被客戶端處理，服務端仍保留後續恢復日誌：

```mermaid
sequenceDiagram
  participant C as 客户端
  participant S as 订阅服务
  participant W as 后台任务
  participant L as 事件日志
  S-->>C: 推送任务 T 的事件 18
  Note over C,S: 连接断开，只释放订阅资源
  W->>L: 保存事件 19、20 和任务状态
  C->>S: 重连任务 T，携带游标 18
  S->>L: 读取 18 之后的已保存事件
  L-->>S: 返回事件 19、20
  S-->>C: 补发事件 19、20
  Note over C: 按事件标识去重，收到终态后关闭订阅
```

心跳不要推進業務恢復遊標。慢客戶端也需要有界緩衝和斷開策略，避免一條長連線持續積壓記憶體。網路切換、代理空閒關閉、服務重啟、重複事件和主動取消，都應分別驗證。

## 對應教程

- [電商問數第15章：API介面基礎與FastAPI入門](https://didilili.github.io/ai-agents-from-zero/#/实战项目-电商问数/15-API接口基础与FastAPI入门)：回看流式響應與`SSE`訊息格式。
- [電商問數第17章：前後端聯調與日誌追蹤](https://didilili.github.io/ai-agents-from-zero/#/实战项目-电商问数/17-前后端联调与日志追踪)：回看`progress`、`result`、`error`的前後端約定。

## 參考資料

- 國內：[阿里雲：傳統 HTTP 模式與 SSE](https://help.aliyun.com/en/oss/user-guide/sse-mode-description)：採用事件標識與單向事件流的基礎格式，說明恢復遊標需要在同一任務內使用。
- 國內：[阿里雲百鍊：流式輸出](https://help.aliyun.com/zh/model-studio/stream)：採用連線資源、客戶端實時讀取和代理緩衝的注意事項，解釋保活要檢查整條鏈路。
- 國內：[CloudWeGo：Hertz SSE](https://www.cloudwego.io/zh/docs/hertz/tutorials/basic-feature/sse/)：核對客戶端斷連感知與最後事件標識，說明斷開後要釋放流資源。
- 國內：[阿里雲點金：Agent 事件資料模型](https://dianjin.fis.aliyuncs.com/docs/quickstart/data-model)：借鑑獨立心跳不推進事件ID、業務終態單獨表示的設計，區分連線活躍和任務進展。
- 國外：[WHATWG：Server-sent events](https://html.spec.whatwg.org/multipage/server-sent-events.html)：核對註釋心跳、自動重連與`Last-Event-ID`，並區分遊標傳遞和服務端重放。
- 國外：[Microsoft：Fetch Event Source](https://github.com/Azure/fetch-event-source)：核對`Fetch`客戶端自定義退避和錯誤處理，說明它與原生`EventSource`自動重連的不同。
- 國外：[NGINX：ngx_http_proxy_module](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_buffering)：核對響應緩衝、`X-Accel-Buffering`以及相鄰兩次讀取之間的超時。

---

## [Q-12183] RabbitMQ 如何保證訊息傳遞可靠性？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-12183
- **考點聚焦**：生產確認、儲存與消費確認。逐環節分析失敗視窗，配置必要的持久化與確認機制，並透過重試、去重及故障演練驗證。

## 核心回答

以 `AMQP 0-9-1` 為例，**生產者要同時核對釋出確認和路由結果，佇列要按故障範圍選擇持久化及副本，消費者要等業務提交後再手動確認**。這三個確認點各有含義。尤其要注意，`RabbitMQ` 發來釋出 `basic.ack` 時，這條訊息可能已經路由入隊，也可能是交換機已經處理完一次無法路由的釋出。

## 釋出成功，訊息一定入隊了嗎？

在釋出通道開啟 `Publisher Confirms`，釋出時設定 `mandatory=true`，並同時處理返回事件和釋出確認。比如訂單事件發給 `orders` 交換機，路由鍵拼錯且找不到任何目標佇列。如果沒有可匹配的備用路由，服務端會先發 `basic.return`，隨後仍可能發 `basic.ack`。這次釋出應該記為路由失敗，檢查繫結關係和路由鍵後再決定如何補發。進入某個佇列也只證明實際路由成功，預期的業務佇列還需要用正確的繫結來保證。

併發釋出時，用通道內的釋出序號關聯待確認記錄，按 `multiple` 區分單條確認和批次確認。返回訊息時可用訊息屬性裡的業務事件 ID 關聯處理結果。同一事件同時有返回和肯定確認，應用仍保留路由失敗。遇到 `basic.nack` 時按重試策略處理。通道斷開或等待超時、還沒有確定結果時，保留待發記錄並用相同事件 ID 重試，因為原訊息可能已經入隊。

## 持久化和副本分別防什麼？

如果需要在節點重啟後恢復，經典佇列應宣告為持久化，訊息也要標為持久化，同時保留持久化的交換機和繫結拓撲。可路由的釋出在實際命中的佇列都接受訊息後才得到肯定確認。對於進入持久化經典佇列的持久化訊息，確認要等持久化完成。自 `RabbitMQ 4.0` 起，經典佇列無訊息副本，單節點硬碟永久損壞時，存檔本身無法恢復這份資料。

如果要容忍單節點永久故障，可以把仲裁佇列的三個副本分在不同節點。訊息複製到副本多數後才發發布確認。一個副本不可用時，另兩個仍可形成多數。只剩一個時，佇列無法繼續按該多數規則確認新寫入。

## 消費者什麼時候確認？

關閉自動確認，等業務寫入提交後，在接收這次投遞的通道上發 `basic.ack`。連線或通道關閉後，仍未確認的訊息會重新入隊。以一條預留庫存事件為例，消費端把事件 ID 的唯一記錄和庫存更新放進同一個資料庫事務。如果提交後還沒發確認就退出，重投時先看到這個事件已經處理過，可以直接確認，庫存只預留一次。即使一次重複來自生產者重新發布，也照樣能按業務事件 ID 識別。

臨時失敗可以安排有限次數的延遲重試。確定無法處理時，用 `basic.reject` 或 `basic.nack` 並禁止立即重新入隊。配置了死信交換機才會嘗試轉發，目標路由和佇列仍要核對。仲裁佇列的至少一次死信轉發需要單獨配置，啟用後源佇列會等目標佇列確認。

## 參考資料

- 國內：[JavaGuide：訊息佇列面試題總結](https://interview.javaguide.cn/high-performance/message-queue-interview-questions.html)：參考 RabbitMQ 可靠性段落對釋出確認、路由結果和實際消費的區分。
- 國內：[阿里雲：開源客戶端接入 RabbitMQ 的注意事項](https://www.alibabacloud.com/help/zh/apsaramq-for-rabbitmq/developer-reference/use-open-source-sdks-to-access-apsaramq-for-rabbitmq-servers)：參考返回監聽器和訊息 ID，將路由失敗關聯回傳送記錄。
- 國內：[華為雲：配置 RabbitMQ 仲裁佇列](https://support.huaweicloud.com/intl/zh-cn/usermanual-rabbitmq/rabbitmq_ug_0016.html)：參考多數副本的確認及選舉邏輯，說明三個副本的故障範圍。
- 國內：[騰訊雲：RabbitMQ 訊息可靠性實踐教程](https://intl.cloud.tencent.com/zh/document/product/1112/64345)：採用持久化拓撲與消費確認章節，說明重啟恢復設定及消費者冪等。
- 國外：[RabbitMQ：Consumer Acknowledgements and Publisher Confirms](https://www.rabbitmq.com/docs/confirms)：核對不可路由時先返回後確認、批次確認和消費通道關閉後的重入隊。
- 國外：[RabbitMQ：Classic Queues](https://www.rabbitmq.com/docs/classic-queues)：核對 RabbitMQ 4.x 經典佇列的非複製儲存。
- 國外：[RabbitMQ：Quorum Queues](https://www.rabbitmq.com/docs/quorum-queues)：核對仲裁佇列釋出確認、資料安全條件與可選的至少一次死信轉發。

---

## [Q-0947] 客戶端斷網重連後如何斷點續傳，避免任務從頭執行？

- **難度**：深入 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0947
- **考點聚焦**：事件補發與執行檢查點。穩定 task_id 與事件序號持久化，重連攜最後位置補發；執行程序失敗再從檢查點恢復，不重做已完成副作用。

## 核心回答

把任務執行與客戶端連線解耦：任務有穩定的 `task_id` 和持久狀態，推送事件有可恢復的序號。客戶端斷網後，重新連線同一個任務並攜帶最後處理位置，服務端補發缺失事件；如果工作程序也失敗，再由任務檢查點決定從哪裡恢復執行。

“續傳已經產生的結果”和“繼續未完成計算”是兩件事。只重建 `SSE` 連線，無法自動恢復已經丟失的任務狀態。

## 任務與事件如何儲存

任務提交時持久記錄請求標識、任務狀態和必要輸入，重複提交透過冪等鍵返回同一個任務。執行器持續產生帶任務 ID、遞增事件 ID、型別和內容的事件，並儲存在可重放的儲存中。事件保留期和最大積壓需要有界。

重連時服務端先校驗使用者是否有權訪問該任務，再按遊標讀取之後的事件，然後銜接實時流。歷史補發到實時訂閱的切換要避免間隙，例如先取得訂閱或讀取高水位，再補到對應位置；不能查詢完歷史後才開始監聽，從而漏掉交界處事件。

`SSE` 原生 `EventSource` 可根據事件的 `id` 儲存最後事件 ID，並在重連時使用 `Last-Event-ID`；如果採用 fetch 流式讀取，則需要自行維護遊標和重連。瀏覽器機制不會替服務端儲存歷史，也不提供端到端“恰好一次展示”。

下面用事件 41、42、43 說明：重連補的是事件，後臺繼續的是同一任務。

> 📎 圖解說明：同一任務在斷線期間繼續儲存事件，客戶端帶已處理遊標重連後補發並接續實時流（原圖見 GitHub：`assets/questions/Q-0947/reconnect-events-027be893a6.svg`）

事件編號只作順序示例。歷史補發與實時訂閱必須可靠銜接；若執行器也崩潰，計算恢復仍需另外讀取任務檢查點。

## 如何處理重複、過期與完成

客戶端按事件 ID 去重並按序應用，重要遊標在成功應用後儲存；服務端可以允許重放重疊事件，避免網路不確定性造成漏傳。任務完成後返回明確的終態與結果地址，重連應能查詢已完成結果，而非再啟動一次任務。

如果遊標早於保留視窗，應返回可識別的恢復方式，例如獲取完整結果快照後接後續事件，或說明任務已過期。慢客戶端不能無限拖住執行器，應做背壓、斷開或快照同步。

## 計算過程怎樣恢復

把階段進度與中間產物寫到可靠儲存，執行器恢復後從最近有效檢查點繼續。檢查點與外部副作用不一定原子，重跑節點仍需冪等或結果查詢，特別是訂單、扣費等動作。

[對應教程第 25 章](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/25-LangGraph高级特性.md)區分流式可見性與持久化恢復，可用於理解為什麼 `SSE` 遊標不能替代工作流檢查點。

## 參考資料

- 國內：[JavaGuide / Snailclimb：Web 實時訊息推送：SSE](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/system-design/web-real-time-message-push.md)：借鑑 SSE 的長響應與單向推送機制，說明正文中連線只負責傳輸，任務狀態與可重放歷史需由應用儲存。
- 國內：[JavaGuide / Snailclimb：介面冪等性設計詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/high-availability/idempotency.md)：參考業務請求標識與去重的說明，解釋正文中客戶端重連或重複提交為何應回到同一個任務。
- 國內：[zero2Agent / ranxi2001：故障容錯與安全控制](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/03-fault-tolerance/index.md)：借鑑恢復路徑與狀態繫結的說明，區分正文中的連線恢復與計算檢查點，並說明重跑副作用需要冪等。
- 國外：[WHATWG：HTML Standard: Server-sent events](https://html.spec.whatwg.org/multipage/server-sent-events.html)：事件 ID 與重連請求頭的規範說明遊標怎樣隨原生 EventSource 重連傳遞。
- 國外：[LangChain / LangGraph：Persistence](https://docs.langchain.com/oss/python/langgraph/persistence)：官方持久化職責解釋恢復計算需要儲存圖狀態，而非只重新建立推送連線。

---

## [Q-2060] 用 Redis 做消費冪等時如何設定 Key 過期時間，處理未完就過期會怎樣？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2060
- **考點聚焦**：處理租約與持久冪等狀態。TTL須覆蓋處理/重試視窗，但僅短標記仍可過期重做；完成狀態持久化，處理中租約與完成冪等分開。

## 核心回答

先區分兩種生命週期：**處理租約**防止多消費者同時處理，**完成記錄**防止同一業務事件在將來再次生效。處理中標記的 `TTL` 要覆蓋正常處理與排程抖動，必要時續租；完成記錄的保留期則要覆蓋訊息重試、重放和業務追溯視窗，不能用同一個短超時混在一起。

若處理未完成標記就過期，另一個消費者可能重新進入，舊消費者仍繼續執行，形成併發重複副作用。即使處理正常結束，完成標記過早過期，也會讓遲到的重複訊息再次執行。因此資金、訂單等重要動作應有持久的業務唯一約束或去重記錄作為最終防線。

## 怎樣組織消費狀態

可以按穩定業務事件標識維護待處理、處理中、已完成、可重試失敗等狀態。領取時使用原子操作和持有者標識；只有當前持有者能續租或釋放處理權。消費完成後，把業務更新與持久去重記錄放在同一個本地事務中提交，再確認訊息。

重複訊息若發現已經完成，返回已處理結果；發現仍在處理，應按佇列語義延後檢查，不能立即當成功丟棄尚未完成的工作。發生超時接管時，還需要版本條件或其他資源端約束，阻止舊執行者恢復後重複寫入。

## TTL 不是憑經驗填一個固定數字

處理租約依據最長可接受任務時間、正常尾延遲與續約週期確定，並設定業務截止時間。去重保留期依據訊息保留時間、最大重試和運維重放範圍確定；手工重放可能跨越快取保留期，必須納入業務約束。

`Redis` 標記還可能因淘汰、重啟或故障切換丟失。若先扣款後寫完成標記，扣款成功、標記寫失敗就會產生重複扣款風險；若先寫完成再扣款，又可能丟掉業務。快取標記最佳化併發與查詢，最終正確性仍由可原子提交的業務狀態或下游冪等介面保證。

## 對應教程

- [第25章：LangGraph 高階特性，恢復時節點會重新執行](https://didilili.github.io/ai-agents-from-zero/#/25-LangGraph高级特性)：回看節點重放為何需要業務標識和防重記錄；本文進一步展開操作令牌、持久狀態與事務邊界。

## 參考資料

- 國內：[阿里雲：使用ClientToken保證冪等](https://help.aliyun.com/zh/ecs/developer-reference/how-to-ensure-idempotence)：借鑑同一操作跨重試複用穩定令牌的約定，說明消費狀態應繫結穩定的業務事件標識。
- 國內：[阿里雲：訊息冪等](https://help.aliyun.com/zh/document_detail/146983.html)：採用業務唯一標識處理重複傳送與重複投遞，區分訊息標識和業務動作。
- 國內：[Leo（程式設計導航）：介面冪等性](https://github.com/liyupi/codefather/blob/24587506abdee3f4257a873fed8e18163d925670/%E7%9F%A5%E8%AF%86%E7%A2%8E%E7%89%87/%E4%BB%80%E4%B9%88%E6%98%AF%E6%8E%A5%E5%8F%A3%E7%9A%84%E5%B9%82%E7%AD%89%E6%80%A7%EF%BC%8C%E5%A6%82%E4%BD%95%E4%BF%9D%E8%AF%81%E6%8E%A5%E5%8F%A3%E7%9A%84%E5%B9%82%E7%AD%89%E6%80%A7%EF%BC%9F.md)：參考防重表的唯一約束裁決重複寫入，說明持久去重記錄與業務更新需要共同提交。
- 國內：[JavaGuide：分散式鎖](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/distributed-system/distributed-lock.md)：採用鎖租期失效與業務唯一約束分開的分析，解釋處理中租約不能代替已完成操作的持久去重。
- 國外：[AWS：Making retries safe with idempotent APIs](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/)：借鑑遲到重試與冪等記錄保留視窗的分析，解釋處理租約與完成記錄不能共用一個短 `TTL`。
- 國外：[Stripe：Idempotent requests](https://docs.stripe.com/api/idempotent_requests)：採用儲存首輪處理結果、清理冪等鍵後重用可能被視為新請求的約束，解釋完成記錄過早到期會讓遲到訊息再次生效。

---

## [Q-2058] MQ 消費失敗如何設計自動重試和指數退避？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2058
- **考點聚焦**：退避時間與重試終點。記錄次數/下次時間，間隔按指數增並加抖動，設最大間隔/截止，永久錯誤轉死信或人工。

## 核心回答

**先識別適合重試的故障，再做延遲重投、有上限的指數退避和冪等消費。** 遇到短暫超時、限流或依賴不可用，可以稍後重試。遇到訊息格式錯誤、永久業務拒絕等重試也不會修復的問題，記錄原因並進入明確的失敗流程。成功時先完成業務提交，再確認訊息。訊息可能被重複投遞，所以用穩定的業務鍵或事件 ID 讓副作用只應用一次。

## 重試間隔怎樣算？

令第 $n$ 次重試從 $n=1$ 開始，等待上限為 $d_n=\min(\text{cap},\text{base}\times2^{n-1})$。一種做法是在 $0$ 到 $d_n$ 之間抽取延遲，稱為全抖動。它會讓同時間失敗的大量消費者分開重試。要同時設最大次數和訊息時效。否則即使每次間隔變大，仍可能無限重試已失去業務意義的事件。

假設初始上限 1 秒、封頂 5 秒、允許 4 次重試，各次上限就是 **1、2、4、5 秒**。即使每次都等到上限，等待總和也最多 12 秒，處理時間需另算。4 次重試再加首次處理，最多 5 次嘗試。上游必須在 8 秒內得到結果的場景，還要考慮整條鏈路剩餘時間，不能照搬這組配置。

## 失敗後如何投遞，避免丟失或重複？

1. **由明確的一層負責重試。** 若訊息中介軟體已經支援延遲重投，可按其策略返回失敗狀態並交由它排程，消費者執行緒繼續處理其他訊息。自行設計時，可以持久化下一次可執行時間和嘗試次數，再結束當前投遞。要保證原訊息的確認發生在失敗狀態或下次投遞已可靠記錄後。
2. **用原始業務鍵保證冪等。** 例如匯出任務依賴物件儲存，出現超時可能意味著檔案其實已生成。下次處理先按任務 ID 查已完成結果，只提交一次記錄。消費者若在業務提交後、確認前退出，同一任務仍可安全重投。訊息系統給重試副本分配的新 ID，不能替代原業務鍵。
3. **超限後進入死信或人工恢復。** 保留原事件標識、型別、嘗試次數和錯誤，監控重試率、等待時間及死信數量。修復原因後再按原業務鍵重放符合時效的訊息。順序敏感的業務還要明確同鍵重試時後續訊息是否能越過，否則會把資料寫成倒序狀態。

有些中介軟體的預設重投是固定間隔或階梯間隔。比如 RocketMQ 的具體策略和消費方式有關，線上應按所用 SDK 和消費模式核對，不能直接用上面的小算例推導預設行為。

## 參考資料

- 國內：[阿里雲輕量訊息佇列：客戶端中如何實現重連重試機制](https://help.aliyun.com/zh/mns/support/configure-reconnection-retry-mechanism-for-clients)：參考失敗分類、可見性超時與抖動退避的職責。
- 國內：[阿里雲 RocketMQ：重試和死信](https://help.aliyun.com/zh/apsaramq-for-rocketmq/cloud-message-queue-rocketmq-5-x-series/user-guide/retry-and-dead-letter)：參考訊息整合任務在重試超限後怎樣進入死信。
- 國內：[騰訊雲 RocketMQ：訊息重試](https://cloud.tencent.com/document/product/1493/95726)：參考消費確認、重投和不同消費模式的行為。
- 國內：[華為雲：管理 RocketMQ 死信訊息](https://support.huaweicloud.com/usermanual-hrm/hrm-ug-023.html)：參考死信查詢、重放和嘗試次數等欄位。
- 國外：[AWS Architecture Blog：Exponential Backoff and Jitter](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/)：核對封頂指數退避和全抖動的等待範圍。
- 國外：[AWS Builders’ Library：Timeouts, retries, and backoff with jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/)：參考超時不代表未產生副作用，以及多層重試疊加。
- 國外：[Chris Richardson：Idempotent Consumer](https://microservices.io/patterns/communication-style/idempotent-consumer.html)：核對重複投遞下業務處理記錄與副作用的事務邊界。

---

## [Q-0481] RPC 與 HTTP 分別有什麼用途和區別？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0481
- **考點聚焦**：呼叫抽象與傳輸協議。RPC 是遠端呼叫抽象，HTTP 是請求響應協議；RPC 可基於 HTTP，比較時應具體到契約、序列化、流和生態。

## 核心回答

`RPC` 是遠端過程呼叫的抽象，目的是讓程式透過服務介面呼叫另一程序中的方法；`HTTP` 是應用層協議，定義請求、響應、方法、狀態碼等通訊語義。它們處在不同的比較維度，可以組合使用，例如 `gRPC` 通常基於 `HTTP/2`，因此“用了 `HTTP` 就不是 `RPC`”並不成立。

面試中的“`RPC` 和 `HTTP` 區別”，通常是在比較一套 `RPC` 框架與一套基於 `HTTP` 的介面方案。這時應明確比較具體協議、序列化、介面契約和治理能力，不能只憑名字判斷效能。

## 一次遠端呼叫發生了什麼

以呼叫訂單服務為例，客戶端樁或代理把方法名和引數轉換成請求，選擇服務地址併傳送；服務端接收、反序列化、分派到具體實現，再把結果或錯誤返回。框架往往還提供連線管理、超時、負載均衡、服務發現和攔截器。

`HTTP` 介面也能具備這些能力：用 `OpenAPI` 描述契約，用客戶端生成器產生呼叫程式碼，用註冊中心或 `DNS` 發現地址，再配合閘道器、連線池和可觀測性元件。因此服務發現、長連線、二進位制序列化都不是 `RPC` 獨佔能力；`HTTP` 訊息體也可以攜帶 `Protobuf`，未必是 `JSON`。

## 工程上怎樣選

- **外部開放介面、瀏覽器和跨組織整合**：基於 `HTTP` 的介面通常更便於接入現有閘道器、代理和除錯工具，但仍需設計清楚鑑權、狀態碼、相容性及冪等性。
- **內部服務、契約明確、需要程式碼生成或流式通訊**：可考慮 `gRPC` 等框架，統一介面描述與治理。但要評估客戶端語言支援、代理相容和排障成本。
- **效能要求高**：比較真實負載下的序列化開銷、包體、連線複用、併發模型和尾延遲。不能直接推出“`RPC` 一定比 `HTTP` 快”。

`RPC` 的本地呼叫外觀不會消除網路故障。超時可能意味著請求沒到，也可能是服務端已完成但響應丟失；寫操作重試仍需冪等鍵、去重或狀態查詢。介面設計也要避免大量細粒度遠端呼叫形成往返放大。

## 常見追問

**`RPC` 必須用 `TCP` 嗎？** 不必須，`RPC` 是呼叫抽象，具體實現可建立在不同傳輸和應用協議上。

**`REST` 與 `RPC` 是同一層面的比較嗎？** `REST` 是圍繞資源、統一介面等約束的架構風格，`RPC` 更強調呼叫服務操作；實際系統可以混合使用，不能將所有 `HTTP` 介面直接等同於 `REST`。

## 參考資料

- 國內：[JavaGuide / Snailclimb：RPC 基礎](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/distributed-system/rpc/rpc-intro.md)：借鑑呼叫鏈的說明，解釋正文中客戶端樁怎樣把方法呼叫轉換為網路請求；具體協議能力按官方資料限定。
- 國內：[Doocs / advanced-java：如何設計一個 RPC 框架](https://github.com/doocs/advanced-java/blob/bf2f31459c1ae0b70f40c5a23104c98c1715cf50/docs/distributed-system/dubbo-rpc-design.md)：參考代理、註冊發現、負載均衡和服務端分派的拆解，組織正文中一次 RPC 遠端呼叫的完整過程。
- 國內：[小白 debug（小林 coding 收錄）：既然有 HTTP 協議，為什麼還要有 RPC](https://xiaolincoding.com/network/2_http/http_rpc.html)：借鑑呼叫抽象與通訊協議的區分，說明正文中 RPC 與 HTTP 可以組合的關係，並拆開協議、編碼等效能比較變數。
- 國外：[gRPC：Core concepts, architecture and lifecycle](https://grpc.io/docs/what-is-grpc/core-concepts/)：服務定義與呼叫生命週期說明 RPC 的介面契約和流式能力，並提醒超時不會自動消除服務端副作用。
- 國外：[IETF：RFC 9110 HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110.html)：請求和響應訊息部分用於界定 HTTP 的協議角色，避免把 HTTP 簡化為 JSON 編碼方案。

---

## [Q-0945] 專案中 SSE 推送什麼資料，採用什麼格式？

- **難度**：進階 ｜ **題型**：專案深挖 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0945
- **考點聚焦**：進度事件與任務結果關聯。按任務推節點進度、文字片段和完成/錯誤事件，定義 event/id/data 與結構欄位，結果用穩定任務標識關聯。

## 核心回答

問數介面透過 `SSE` 推送節點進度、最終查詢結果和錯誤資訊，既能展示處理過程，也能承載結構化結果。現有教程用每條事件的 `data` 承載一個 `JSON` 物件，透過 `type=progress/result/error` 區分業務訊息。

事件格式和業務欄位應分層約定：`event` 表示可選的事件型別，`id` 表示可選的恢復序號，`data` 才是業務內容。任務標識應在請求和訊息之間保持一致；事件序號與任務標識各有用途，不能互相替代。

## 用一條請求講清資料格式

下面是可擴充套件的協議示例，`taskId`、`seq` 和恢復能力需要業務系統另行實現：

```text
id: task-42:3
event: progress
data: {"taskId":"task-42","seq":3,"type":"progress","step":"生成SQL","status":"running"}

id: task-42:4
event: result
data: {"taskId":"task-42","seq":4,"type":"result","resultUrl":"/tasks/task-42/result"}

```

進度說明“當前在做什麼”，結果說明“完成了什麼”。結果較大時，推送結果摘要和可查詢地址，避免長連線一次攜帶大量明細。錯誤事件提供穩定錯誤碼、使用者可理解的資訊和是否可以重試，詳細堆疊留在服務端日誌。

## 實際專案裡還要說清什麼

教程中的查詢介面由當前請求驅動圖執行，按 `progress/result/error` 返回事件。若要在斷線後繼續訂閱，需要另外儲存任務狀態與事件日誌，根據恢復遊標補發，並由客戶端處理重複事件。

心跳與業務進度分開：心跳只說明連線仍有資料經過，不代表檢索或模型任務有進展。節點開始、結束和失敗事件應帶上同一任務的關聯標識，才能把前端展示與後端排障連起來。

## 對應教程

- [電商問數第15章：API介面基礎與FastAPI入門](https://didilili.github.io/ai-agents-from-zero/#/实战项目-电商问数/15-API接口基础与FastAPI入门)：回看流式響應與`SSE`訊息格式。
- [電商問數第17章：前後端聯調與日誌追蹤](https://didilili.github.io/ai-agents-from-zero/#/实战项目-电商问数/17-前后端联调与日志追踪)：回看`progress`、`result`、`error`的前後端約定。

## 參考資料

- 國內：[阿里雲：傳統 HTTP 模式與 SSE](https://help.aliyun.com/en/oss/user-guide/sse-mode-description)：採用外層事件欄位與內層業務`JSON`分離的格式，組織訊息示例。
- 國內：[阿里雲百鍊：流式輸出](https://help.aliyun.com/zh/model-studio/stream)：採用增量內容和最終結束訊號的區分，說明不能只依靠連線關閉表示成功。
- 國內：[CloudWeGo：Hertz SSE](https://www.cloudwego.io/zh/docs/hertz/tutorials/basic-feature/sse/)：核對事件型別與標識的讀寫位置，區別任務ID與事件ID。
- 國內：[阿里雲點金：Agent 事件資料模型](https://dianjin.fis.aliyuncs.com/docs/quickstart/data-model)：借鑑進度、工具、完成和失敗事件分別表達的方式，解釋業務協議需要約定哪些內容。
- 國外：[WHATWG：Server-sent events](https://html.spec.whatwg.org/multipage/server-sent-events.html)：核對`event/id/data`、空行以及註釋的標準行為，避免把業務`type`說成標準欄位。
- 國外：[Microsoft：Fetch Event Source](https://github.com/Azure/fetch-event-source)：採用客戶端可按響應狀態與業務終態分類處理的機制，說明業務錯誤不能只依賴`HTTP`狀態。

---

## [Q-2339] SSE 如何工作？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2339
- **考點聚焦**：事件流傳輸與斷線恢復。SSE用HTTP響應保持事件流，服務端按text/event-stream持續傳送事件；客戶端EventSource接收，並可借事件ID恢復斷線後的進度。

## 核心回答

`SSE` 是基於 `HTTP` 響應的服務端事件流。客戶端發起請求，服務端以 `Content-Type: text/event-stream` 持續寫入 `UTF-8` 文字；客戶端按空行分隔事件，再讀取 `event`、`data`、`id` 等欄位。它適合模型輸出、任務進度這類主要由服務端持續推送的場景。

原生瀏覽器 `EventSource` 提供接收、錯誤通知和自動重連。服務端若傳送事件 `id`，瀏覽器重連時可以帶上 `Last-Event-ID`；是否能補發遺漏事件，還取決於服務端有沒有儲存事件及實現重放。

## 一條事件怎樣到達頁面

```text
id: task-42:8
event: progress
data: {"taskId":"task-42","step":"检索完成"}

```

最後的空行結束這條事件。前端用 `addEventListener("progress", handler)` 接收，`event.data` 是字串，約定為 `JSON` 時再解析。多行 `data:` 會以換行拼接；以冒號開頭的行是註釋，適合心跳，不會觸發普通業務訊息。

`SSE` 是事件格式，不等於每次網路讀取恰好是一條事件。一條事件可能分成多次讀取，也可能多條事件一起到達。`HTTP/2` 仍可承載 `SSE`，無需依賴 `HTTP/1.1` 的 `Transfer-Encoding: chunked`。

## 重連不等於重新執行任務

任務提交與事件訂閱可以分開：先建立持久任務，再訂閱其事件。斷線後繼續查詢同一個任務，按事件序號補發或返回最新快照。前端用事件標識去重；業務收到完成或失敗事件後主動關閉訂閱，避免把正常任務結束當成需要無限重連。

雙向高頻通訊可以考慮 `WebSocket`；僅需推送進度時，`SSE` 能沿用常見的 `HTTP` 接入方式。兩者都需要處理鑑權、代理超時和慢客戶端。

## 對應教程

- [電商問數第15章：API介面基礎與FastAPI入門](https://didilili.github.io/ai-agents-from-zero/#/实战项目-电商问数/15-API接口基础与FastAPI入门)：回看流式響應與`SSE`訊息格式。
- [電商問數第17章：前後端聯調與日誌追蹤](https://didilili.github.io/ai-agents-from-zero/#/实战项目-电商问数/17-前后端联调与日志追踪)：回看`progress`、`result`、`error`的前後端約定。

## 參考資料

- 國內：[阿里雲：傳統 HTTP 模式與 SSE](https://help.aliyun.com/en/oss/user-guide/sse-mode-description)：採用`UTF-8`文字及`id/event/data`欄位，說明`SSE`是`HTTP`響應中的事件格式。
- 國內：[阿里雲百鍊：流式輸出](https://help.aliyun.com/zh/model-studio/stream)：採用模型文字逐步返回的例子，說明單向事件流的實際用途。
- 國內：[CloudWeGo：Hertz SSE](https://www.cloudwego.io/zh/docs/hertz/tutorials/basic-feature/sse/)：採用服務端寫事件、客戶端讀取及儲存最後事件標識的職責劃分。
- 國內：[阿里雲點金：Agent 事件資料模型](https://dianjin.fis.aliyuncs.com/docs/quickstart/data-model)：借鑑業務完成、失敗與連線事件分開表達的方式，說明終態需要顯式處理。
- 國外：[WHATWG：Server-sent events](https://html.spec.whatwg.org/multipage/server-sent-events.html)：核對空行分幀、多行`data`、註釋與`Last-Event-ID`的協議語義。
- 國外：[Microsoft：Fetch Event Source](https://github.com/Azure/fetch-event-source)：核對原生客戶端與`Fetch`客戶端的區別，說明重連控制並不是所有實現都自動提供。

---

## [Q-1344] 為何選 Fetch SSE 而非原生 SSE 或 WebSocket？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1344
- **考點聚焦**：請求定製與單向流需求。Fetch可POST帶頭和主動取消，原生EventSource更簡但定製有限；單向文字流無需雙工時不必上WebSocket。

## 核心回答

如果請求需要 `POST` 請求體、自定義認證頭和主動取消，同時響應主要是服務端向客戶端推送文字事件，基於 `Fetch` 讀取 `SSE` 更合適。這裡的“`Fetch` `SSE`”是用 `Fetch` 消費 `SSE` 格式，並不是另一種傳輸協議。

原生 `EventSource` 介面簡單，提供事件分幀和自動重連，但瀏覽器介面主要接受地址和憑證選項，不能像 `Fetch` 一樣指定任意請求方法、請求體與自定義頭。`WebSocket` 適合持續雙向通訊；僅需單向進度或生成文字時，額外引入雙向通道未必值得。

## 怎樣作出具體選擇

提交複雜查詢引數並持續接收結果時，可以用一次 `POST` 流式響應。若任務建立與訂閱已分開，先 `POST` 建立任務，再用 `EventSource` 對任務地址發起 `GET` 訂閱，也能避免把全部引數放進地址。這時應根據鑑權與恢復需求選擇，而不是認為 `EventSource` 一定不能做。

需要客戶端持續傳送實時控制、雙向協作或二進位制訊息時，再評估 `WebSocket`。取消一個後臺任務也可以用獨立 `HTTP` 請求表達，並不天然要求雙向長連線。

## Fetch 方案要自己補什麼

`fetch()` 返回的響應流不會自動解析 `SSE`、重連或重放事件。需要檢查狀態碼與 `Content-Type`，用流式解碼和標準事件解析器讀取，透過 `AbortController` 終止本地請求，並實現退避、最後事件序號及終態判斷。

終止讀取只是關閉客戶端連線，不保證服務端任務已經取消；服務端仍須感知斷連，或接受獨立的取消命令。使用成熟庫時也要核對其後臺頁面、自動重連與錯誤處理策略是否符合業務。

## 對應教程

- [電商問數第15章：API介面基礎與FastAPI入門](https://didilili.github.io/ai-agents-from-zero/#/实战项目-电商问数/15-API接口基础与FastAPI入门)：回看流式響應與`SSE`訊息格式。
- [電商問數第17章：前後端聯調與日誌追蹤](https://didilili.github.io/ai-agents-from-zero/#/实战项目-电商问数/17-前后端联调与日志追踪)：回看`progress`、`result`、`error`的前後端約定。

## 參考資料

- 國內：[阿里雲：傳統 HTTP 模式與 SSE](https://help.aliyun.com/en/oss/user-guide/sse-mode-description)：採用`SSE`單向傳輸的性質，限定與雙向通道比較時的業務前提。
- 國內：[阿里雲百鍊：流式輸出](https://help.aliyun.com/zh/model-studio/stream)：採用客戶端需要逐步讀取並拼接內容的實現約束，說明`Fetch`並非自動事件解析器。
- 國內：[CloudWeGo：Hertz SSE](https://www.cloudwego.io/zh/docs/hertz/tutorials/basic-feature/sse/)：採用`SSE`可由普通`HTTP`客戶端發起和消費的方式，說明事件格式與客戶端API分開選擇。
- 國內：[阿里雲點金：Agent 事件資料模型](https://dianjin.fis.aliyuncs.com/docs/quickstart/data-model)：借鑑任務掛起、繼續和終態分別表達的方式，說明業務控制可透過獨立介面實現。
- 國外：[WHATWG：Server-sent events](https://html.spec.whatwg.org/multipage/server-sent-events.html)：核對原生`EventSource`只公開地址和憑證選項，以及瀏覽器重連與關閉行為。
- 國外：[Microsoft：Fetch Event Source](https://github.com/Azure/fetch-event-source)：核對`Fetch`可定製方法、請求體、請求頭、取消和重試的具體能力。

---

## [Q-2282] 訊息佇列如何保證訊息不丟失，生產端和消費端各做哪些保障？

- **難度**：進階 ｜ **題型**：系統設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2282
- **考點聚焦**：傳送、儲存與消費交接。生產確認與可恢復重試，Broker持久/副本，消費業務成功後確認，未確認重放配冪等，對賬查交接視窗。

## 核心回答

訊息可靠性要覆蓋**生產、佇列儲存、消費處理**整條鏈路。生產端確認傳送結果，對失敗或結果未知的傳送做可恢復重試；Broker 透過持久化、副本和故障切換保護已接收訊息；消費端在業務處理成功後再確認，並用業務冪等處理重投。

可靠性有故障假設：所有副本同時永久丟失、訊息已過保留期等情況仍可能造成損失。更準確的目標是，在約定故障範圍內可恢復、可對賬，而不是隻設定一個引數就承諾絕不丟失。

## 各環節怎樣兜底

生產端先把業務事件可靠記錄下來。若資料庫提交與發訊息需要銜接，可以採用事務發件箱：業務記錄和待發事件一起提交，再由傳送器確認並補發。只在記憶體記“待傳送”會在程序退出時丟失。

`RabbitMQ` 的 `publisher confirm` 只證明生產者與 Broker 一側的接收，不代表消費者已完成業務；還需處理無法路由的訊息，並結合合適的持久化佇列型別與訊息屬性。`Kafka` 則需共同考慮副本數、`ISR`、`acks` 和最小同步副本數，傳送確認也不是整個業務鏈的成功標誌。

消費端先提交業務結果，再傳送 `ack` 或提交 `offset`。若處理完成後、確認前宕機，訊息會重來，業務唯一鍵、去重表或狀態機應保證只產生一次效果；反過來先確認再處理，則宕機會形成業務漏處理。

## 追問

- **失敗訊息怎麼辦？** 區分暫時失敗和不可處理訊息，有限退避重試；進入死信或失敗任務後繼續告警、對賬和補償，不能把轉入死信當作業務成功。
- **Exactly once 是否覆蓋 `MySQL`？** `Kafka` 內部事務可協調輸入位點與輸出 Topic，但外部資料庫還需參與協調，或把消費進度和業務結果放進同一個事務；不能直接外推。
- **怎樣驗證？** 在傳送確認前後、業務提交前後和位點提交前後終止例項，檢查最終業務效果和待補償記錄，同時監控積壓、重投及傳送失敗。

## 參考資料

- 國內：[JavaGuide / Snailclimb：Kafka 常見面試題](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/high-performance/message-queue/kafka-questions-01.md)：借鑑生產者、消費者與 Broker 三段分析，組織正文對逐段可靠交接及確認提前、缺失風險的說明。
- 國內：[doocs：如何保證訊息的可靠性傳輸？](https://github.com/doocs/advanced-java/blob/bf2f31459c1ae0b70f40c5a23104c98c1715cf50/docs/high-concurrency/how-to-ensure-the-reliable-transmission-of-messages.md)：分段討論說明訊息可能丟在哪個環節；具體版本行為仍以官方文件為準。
- 國內：[JavaGuide / Snailclimb：介面冪等性設計詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/high-availability/idempotency.md)：冪等鍵和去重表的例子說明超時後重新投遞時，怎樣避免業務被執行兩次。
- 國外：[RabbitMQ：Consumer Acknowledgements and Publisher Confirms](https://www.rabbitmq.com/docs/confirms)：依據生產與消費確認獨立的約定，區分正文中 Broker 接管訊息和業務處理完成。
- 國外：[Apache Kafka：Design — Message Delivery Semantics](https://kafka.apache.org/41/design/design/#message-delivery-semantics)：消費位點與輸出結果的時序解釋至少一次和最多一次語義怎樣形成。

---

## [Q-0833] 生產 1 萬 QPS、簡訊平臺僅承受 100 QPS 時，如何結合 MQ 恆速消費並避免頻繁回投？

- **難度**：深入 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0833
- **考點聚焦**：消費配額、背壓與訊息時效。按下游 100 QPS 預算安排拉取和傳送，再計算積壓增長與最老訊息年齡，避免用失敗重投實現限流。

## 核心回答

`MQ` 用來可靠緩衝，簡訊傳送端用全域性配額控制出站速率。若平臺要求平滑的 `100 QPS`，按約每 `10 ms` 放行一次或採用等效的平滑排程，再按可用配額拉取、分發訊息；不要把沒搶到令牌的訊息立即消費失敗、重新投遞，形成忙重試。

還要先判斷容量是否可持續：若生產長期為每秒一萬條、出口只有每秒一百條，積壓每秒增長九千九百條。佇列只能延後處理，不能消除這個差額；必須結合業務時效做准入、合併、過期丟棄或增加下游額度。

## 消費端怎樣配合

支援主動獲取訊息的客戶端，可以先為下一批預留配額，再拉取不超過配額的訊息；拉取量、在途訊息數和本地緩衝都有上限。多個例項共享或分配同一份 `100 QPS` 額度，不能每個例項各放行一百條。

已經收到但暫時沒有額度的訊息，可以在有界排程佇列中等到下一個傳送時刻，並保證訊息不可見時間或消費超時覆蓋等待。更長的等待使用明確的延遲排程。`PushConsumer` 若由回撥確認結果，應在真實處理完以後確認，不能先返回成功再把工作隨意丟進記憶體執行緒。

併發數與傳送速率分別控制。簡訊請求耗時不固定時，單純把執行緒數設成一百，不能保證每秒只請求一百次；令牌桶若允許很大的桶容量，也可能產生短時突發，不等於恆速。

## 失敗、確認與時效

平臺接受傳送後再按客戶端契約確認消費；瞬態失敗採用有上限的退避，引數錯誤直接分類處理。簡訊已傳送但確認丟失時可能再次投遞，因此需要穩定的簡訊業務標識，並儘可能使用下游的冪等能力。

若高峰持續一分鐘，新增積壓為 `594000` 條；之後停止生產，僅清理這些積壓仍需約 `5940` 秒，也就是九十九分鐘。驗證碼等短時訊息顯然不能按這個等待時間無限排隊，應在傳送前檢查截止時間，並在入口處理超額需求。監控最老訊息年齡、過期率、實際下游限流和成功率，比只看佇列條數更有業務意義。

## 參考資料

- 國內：[JavaGuide：執行緒池](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/java-thread-pool-summary.md)：採用工作佇列與併發數的區分，解釋有限緩衝和處理執行緒不能直接等同下游QPS。
- 國內：[騰訊雲：RocketMQ限流](https://cloud.tencent.com/document/product/1493/116237)：採用快速失敗、客戶端退避和消費配額的處理方式，區分佇列服務配額與簡訊出口限流。
- 國內：[騰訊雲：RocketMQ配額與限制](https://cloud.tencent.com/document/product/1493/115875)：核對訊息保留期、延時與吞吐受配置限制，說明佇列不能無限緩衝。
- 國內：[阿里雲：訊息冪等](https://help.aliyun.com/zh/document_detail/146983.html)：採用業務唯一標識處理重複傳送與重複投遞，區分訊息標識和業務動作。
- 國外：[Apache RocketMQ：Consumer Types](https://rocketmq.apache.org/docs/featureBehavior/06consumertype/)：核對`SimpleConsumer`的主動獲取/確認，以及`PushConsumer`回撥完成前不能提前確認的契約。
- 國外：[Apache RocketMQ：Consumption Retry](https://rocketmq.apache.org/docs/featureBehavior/10consumerretrypolicy/)：核對持續限流不適合靠失敗重投控制，應延遲獲取訊息。

---

## [Q-0452] WebSocket 地理位置推送長期執行有哪些隱患，如何處理斷線與重連？

- **難度**：進階 ｜ **題型**：故障排查 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0452
- **考點聚焦**：長連線存活、狀態恢復與積壓。心跳發現死連線，斷開清理定時器和訂閱；客戶端退避重連並以序號/快照補狀態，限制積壓和過期位置訊息。

## 核心回答

長期位置推送主要防範**連線失活、資源洩漏、訊息積壓以及重連後狀態斷層**。行動網路切換、代理空閒超時和服務釋出都會斷開連線；若舊定時器、訂閱和連線對映沒有清理，長期執行還會增加記憶體、連線數與重複推送。

處理上用心跳和超時檢測活性，退出時清理資源；客戶端有限指數退避並加抖動，避免集中重連。重新連線後恢復身份與訂閱，按業務決定獲取最新位置快照，還是按序號補傳歷史軌跡，而不是僅重建一個socket就認為恢復完成。

## 地理位置場景的具體邊界

位置訊息攜帶裝置ID、採集時間和遞增序號，接收端識別重複、亂序和過舊更新。實時展示通常更重視最新位置，可以合併或丟棄佇列中的舊位置；軌跡記錄則需要可靠儲存、補傳與去重，兩種需求不能使用同一種任意丟訊息策略。

對慢客戶端限制傳送緩衝和在途訊息，超過閾值時降取樣、傳送快照或斷開後重同步。瀏覽器`WebSocket`沒有自動解決所有背壓，服務端持續推送並不代表前端已經消費。

## 斷線重連怎樣收尾

服務端可用協議`Ping`/`Pong`檢測對端；瀏覽器指令碼通常需要應用層心跳或服務端機制配合。心跳頻率要小於基礎設施相關空閒超時，並控制電量和網路開銷。心跳只能說明連線活性，業務是否追上還需序號或版本判斷。

客戶端只保留一個重連迴圈，成功後取消舊計時器；重連時重新鑑權、校驗訂閱許可權，避免令牌已過期卻無限重試。若斷點已超過伺服器保留範圍，就返回明確的全量同步要求。

外部地圖呼叫還需關注配額、失敗率和請求頻率，位置更新不必每次都重新地理編碼。上線後觀察連線存活、重連、積壓、端到端位置延遲與資源趨勢。

## 參考資料

- 國內：[小白debug / 小林coding收錄：既然有HTTP，為什麼還要有WebSocket？](https://xiaolincoding.com/network/2_http/http_websocket.html)：參考伺服器主動推送的機制，交代正文中位置訊息由服務端持續傳送的通訊場景。
- 國內：[JavaGuide / Snailclimb：高可用系統設計](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/high-availability/high-availability-system-design.md)：借鑑對記憶體洩漏、資源耗盡及依賴故障的分類，補充正文中清理舊定時器與連線對映、限制積壓並監控資源趨勢的要求。
- 國內：[JavaGuide / Snailclimb：超時和重試機制詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/high-availability/timeout-and-retry.md)：超時預算和重試風暴兩節說明怎樣限制每次等待、總時長及重試負載。
- 國外：[IETF：RFC6455 The WebSocket Protocol](https://www.rfc-editor.org/rfc/rfc6455.html)：控制幀和連線關閉約定說明心跳負責檢測活性，斷線恢復仍需應用協議補充。
- 國外：[MDN / Mozilla：WebSockets API](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API)：經典瀏覽器WebSocket缺少自動背壓的說明幫助理解慢客戶端為何可能積壓訊息和消耗記憶體。

