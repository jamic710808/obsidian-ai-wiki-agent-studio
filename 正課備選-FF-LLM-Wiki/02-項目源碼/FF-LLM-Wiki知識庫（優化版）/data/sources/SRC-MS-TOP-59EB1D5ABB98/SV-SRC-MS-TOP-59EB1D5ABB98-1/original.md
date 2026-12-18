---
title: "Agent 原理與系統｜Agent 框架與 Harness"
category: "agent"
topic: "Agent 框架與 Harness"
questionCount: 31
source: "https://github.com/didilili/mianstack"
---

# Agent 原理與系統｜Agent 框架與 Harness

本原件完整彙整面棧 MianStack「**Agent 原理與系統 → Agent 框架與 Harness**」專題下全部 **31 篇已作答精華題解**（繁體中文版）。

---

## [Q-0117] 何時沿用開源 Agent 框架，何時選擇自行封裝或從零開發？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：優先準備
- **原文連結**：https://mianstack.com/question/q-0117
- **考點聚焦**：框架適配度與自研維護成本。框架已有能力和擴充套件點匹配就複用；業務差異集中則區域性封裝，核心控制模型不匹配且能承擔維護才自研。

## 核心回答

我會先看**業務需要哪些執行能力、框架的控制方式是否匹配，以及團隊長期維護的總成本**。沿用框架、自行封裝和從零開發可以按模組組合，不必給整個系統只選一種。

- **沿用開源框架**：需要的模型接入、工具迴圈、狀態流轉、子任務排程等能力已有合適實現，擴充套件點也能接入業務，就優先複用。收益是少維護通用執行機制；代價是學習抽象、跟蹤版本和處理相容性。
- **區域性自行封裝**：公司資料介面、身份許可權、指標口徑、結果事件等具有業務特性，可以在框架外圍或擴充套件點實現。這樣既保留成熟能力，也能控制關鍵業務行為。
- **直接用 SDK 或從零開發**：流程簡單且固定時，直接呼叫模型和工具可能更清楚；如果現有框架的狀態、排程或部署方式持續不符合核心需求，也可以自建相應部分，但要評估誰負責狀態恢復、重試、取消和後續維護。

例如研搜助手可以複用 `DeepAgents` 的主從排程，業務程式碼自己接入 `Tavily`、`MySQL`、`RAGFlow`，管理會話目錄和前端進度。是否繼續沿用這層框架，應透過實際任務質量、延遲、失敗恢復和升級成本判斷，而不是隻看框架熱度或 Demo 程式碼量。

## 展開說明

### 1. 先確定需要複用的是哪一層

模型 SDK 解決的是向模型發請求、接收響應等問題；Agent 框架可能進一步封裝工具呼叫迴圈、狀態和中介軟體；執行時還可能提供檢查點、流式事件和中斷恢復。不同專案提供的能力範圍不同，不能把“用了一個框架”直接等同於“全部工程問題已經解決”。

如果業務只是“填充模板、呼叫模型、解析結果”，普通程式碼或較薄的封裝就能表達清楚。若任務需要多輪工具反饋、分支、暫停和恢復，複用合適的 Agent 或工作流執行時更有價值。高層封裝不合適時，也可以只使用它的模型適配、工具定義或底層狀態圖，而不是立即替換整個技術棧。

### 2. 框架能力與業務職責要有清楚邊界

以研搜專案為參考例子，`DeepAgents` 負責把主智慧體、專家子智慧體和工具組織起來，底層使用 `LangGraph` 執行。網路搜尋、資料庫查詢和 `RAGFlow` 介面仍由專案工具實現；會話目錄、上傳檔案處理、結果檔案和 `WebSocket` 進度也由應用程式碼接起來。

框架能呼叫資料庫工具，並不代表它已經知道公司的資料許可權和指標口徑；框架支援檢查點，也不代表當前專案已經具備重啟恢復。該參考實現使用 `InMemorySaver`，若需要持久恢復，還要選擇相應儲存並處理業務操作的重複執行。這些邊界應按實際配置和程式碼核對。

適合自行封裝的通常是穩定的業務介面和契約。例如對上提供統一的“查詢業務資料”介面，在內部管理鑑權、`SQL` 校驗、超時和返回格式；框架節點呼叫這個介面。這樣業務約束有明確實現位置，更換編排框架時也不必重寫整套資料訪問邏輯。

### 3. 什麼時候值得自建執行部分

一種情況是需求本來很小：工具少、流程短、不需要持久化或複雜委派，直接用 SDK 和普通函式便於理解和除錯。但即使沒有框架，也要處理工具引數、錯誤反饋和迴圈停止條件。

另一種情況是核心執行語義不匹配。例如公司已有統一任務排程和狀態系統，而框架強制維護另一套難以對接的生命週期，導致取消、恢復和狀態歸屬經常衝突。應先驗證適配層或擴充套件點能否解決；如果需要持續修改框架內部、承擔大量繞行程式碼，自建受影響的執行層可能更合適。

自建的範圍也可以很小：只替換排程、上下文組裝或工具執行器，繼續複用模型 SDK 和通用元件。只有當這些分層組合仍無法滿足核心需求、且團隊能維護完整執行鏈路時，才考慮更大範圍的從零開發。

### 4. 用同一條業務鏈路評估維護成本

做選型驗證時，可以選一條有代表性的真實任務，比較框架方案和薄封裝方案：完成目標需要哪些適配，模型與工具的輸入輸出能否追蹤，失敗後能否按預期重試、取消和恢復，已有身份與部署體系能否接入。

結果質量、延遲、Token 和工具呼叫費用要一起看。框架本身可能主要增加本地抽象開銷，也可能因為預設提示詞、中介軟體、規劃或子代理策略改變模型呼叫和上下文消耗；具體成本應透過執行軌跡確認，不能籠統說“框架一定慢”或“自研一定省錢”。

長期還要看升級影響：鎖定依賴後能否回放同一批樣例，工具訊息格式或狀態結構變化會影響哪些模組，舊任務和產物能否繼續讀取。自行封裝一個穩定的業務介面有助於收攏變化，但不必為了隱藏所有框架型別，再寫一層與框架介面完全相同的包裝。

## 常見追問

### 已經用了框架，哪些工作可以體現自己的實現？

具體說明實現了哪項業務能力及其輸入輸出。例如把業務資料庫接成工具，處理鑑權、查詢約束和結果結構；或者把任務事件接到前端，支援進度、取消和結果下載。框架提供的執行機制與業務實現分別說明，就能把技術邊界講清楚。

### 框架不支援某個能力，是改原始碼還是自己寫？

先確認是否已有公開擴充套件點，可以用自定義工具、節點、中介軟體或介面卡接入。若需要修改核心程式碼，再比較上游貢獻、維護補丁和替換區域性元件的成本。關鍵是改動範圍、相容性和後續負責人明確，而不是預設修改原始碼或重寫全部。

### 從零寫出的程式碼更少，是否說明更適合生產？

不一定。程式碼量少可能是業務確實簡單，也可能省略了持久化、限額、異常處理或觀測。應比較滿足同一需求後的實現與運維成本；同樣，框架帶有很多功能，也不代表這些功能都應該啟用。

## 對應教程

- [LangGraph 概述與快速入門](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/22-LangGraph%E6%A6%82%E8%BF%B0%E4%B8%8E%E5%BF%AB%E9%80%9F%E5%85%A5%E9%97%A8.md)：檢視圖與狀態適合的流程，以及何時普通程式碼、線性鏈或較高層 Agent 已經夠用。
- [DeepAgents 基礎與核心概念](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/%E5%AE%9E%E6%88%98%E9%A1%B9%E7%9B%AE-%E6%B7%B1%E5%BA%A6%E7%A0%94%E6%90%9C/1-DeepAgents%E5%9F%BA%E7%A1%80%E4%B8%8E%E6%A0%B8%E5%BF%83%E6%A6%82%E5%BF%B5.md)：對照 LangChain、LangGraph、DeepAgents 的分層，理解可以複用到哪一層，以及更高層封裝解決什麼任務。
- [深度研搜配套原始碼：主智慧體組裝與執行](https://github.com/didilili/deepsearch-agents/blob/075a5337d855192f8a14543fcbd3b71d7060ce2c/app/agent/main_agent.py)：檢視框架提供的主從組織方式，以及專案自己實現的檔案工具、會話上下文與事件交接。

## 參考資料

- 國內：[JavaGuide：AI 應用架構設計](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/system-design/ai-application-architecture.md)：借鑑業務編排、模型接入和工具執行時的職責劃分，說明正文中複用框架之後仍需自行封裝的業務介面與許可權規則。
- 國內：[Datawhale：第六章 框架開發實踐](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter6/%E7%AC%AC%E5%85%AD%E7%AB%A0%20%E6%A1%86%E6%9E%B6%E5%BC%80%E5%8F%91%E5%AE%9E%E8%B7%B5.md)：依據框架對主迴圈、工具、狀態與觀測的封裝，說明正文中複用能減少的重複工作及圖式編排的適用條件。
- 國內：[WeThinkIn：企業級 Agent 平臺與產品落地高頻考點](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/07_%E4%BC%81%E4%B8%9A%E7%BA%A7Agent%E5%B9%B3%E5%8F%B0%E4%B8%8E%E4%BA%A7%E5%93%81%E8%90%BD%E5%9C%B0%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：採用工具生態、部署、長任務與團隊維護能力等選型條件，組織正文中框架與薄封裝方案的驗證維度。
- 國外：[LangChain：Deep Agents overview](https://docs.langchain.com/oss/python/deepagents/overview)：依據 Harness、LangChain 元件與 LangGraph 執行時的層次關係，解釋正文中高層框架與自定義工具、底層工作流如何組合。
- 國外：[Anthropic：Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)：借鑑框架抽象與基礎元件的取捨，說明正文中從簡單方案逐步增加複雜度的選擇；文中歷史工具清單不作為當前選型排名。

---

## [Q-7069] 同一工具如何按場景控制許可權，OpenClaw 的工具策略管道如何分層？

- **難度**：進階 ｜ **題型**：系統設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-7069
- **考點聚焦**：策略作用域與組合規則。用不同身份和場景呼叫同一命令工具，說明各層策略怎樣合成最終允許範圍，以及執行時怎樣複核物件和引數。

## OpenClaw（TypeScript）

### 核心回答

**同一工具的許可權應由可信的身份和場景決定：先限制這次任務允許使用哪些工具，再在執行時檢查具體引數、資源和呼叫者許可權。** 模型可以提出呼叫，但不能透過填寫“我是管理員”給自己授權。

`OpenClaw` 把工具策略分成基礎工具集、全域性與 Agent 配置、渠道會話與傳送者、沙箱與子 Agent 等層，逐層過濾候選工具。普通策略中 `deny` 優先，各層允許範圍共同約束結果；後層寫了 `allow`，不會恢復前層已經移除的工具。owner 許可權還會作用於當輪執行，**模型看見工具定義，不等於本輪能夠呼叫。**

例如，本地開發者可以用 `exec` 除錯，群聊助手則可透過群組策略禁止 `exec`、`process` 以及檔案修改工具。這裡解決的是工具准入；命令在哪執行、能寫哪些目錄，以及業務介面能操作哪個物件，仍分別由執行環境和具體工具檢查。

### 工具策略管道怎樣分層？

固定版本的 `buildDefaultToolPolicyPipelineSteps()` 按以下順序使用已經解析好的策略：

1. **基礎工具集**：`profilePolicy`、`providerProfilePolicy`，分別對應通用和模型供應方的工具 profile。
2. **全域性與 Agent**：`globalPolicy`、`globalProviderPolicy`、`agentPolicy`、`agentProviderPolicy`。
3. **當前會話與傳送者**：`groupPolicy`、`senderPolicy`。同一個 Agent 在不同群組、不同傳送者的請求下，可以得到不同工具範圍。

會話管道隨後追加 `sandboxPolicy`、`subagentPolicy`、按需要納入的 `runtimeToolPolicy`，以及 `inheritedToolPolicy`。未配置的層跳過；已配置的層繼續收窄當前候選。沙箱層只在相應沙箱場景生效，子 Agent 層與繼承限制也不是每次普通聊天都憑空產生。[預設層次](https://github.com/openclaw/openclaw/blob/e8cde7518c558f1b4e44cb8139a149289b9719ad/src/agents/tool-policy-pipeline.ts#L57-L119)、[會話附加層](https://github.com/openclaw/openclaw/blob/e8cde7518c558f1b4e44cb8139a149289b9719ad/src/agents/conversation-tool-policy-pipeline.ts#L64-L108)。

`applyToolPolicyPipeline()` 儲存當前工具陣列，每經過一層，就對上層結果執行 `filterToolsByPolicy()`。匹配器先檢查拒絕規則，再檢查允許規則，支援工具組和通配模式。`alsoAllow` 是向相應層已有允許集合補充條目，不是跨層的授權通行證。[逐層過濾](https://github.com/openclaw/openclaw/blob/e8cde7518c558f1b4e44cb8139a149289b9719ad/src/agents/tool-policy-pipeline.ts#L142-L212)、[名稱匹配](https://github.com/openclaw/openclaw/blob/e8cde7518c558f1b4e44cb8139a149289b9719ad/src/agents/tool-policy-match.ts#L34-L97)。

### 渠道、外掛與子 Agent 各影響什麼？

**渠道策略約束請求所處的對話。** 群組、賬號與傳送者資訊應由宿主解析，不能信任模型自報的身份。當前實現透過請求者策略解析群組和傳送者範圍；子 Agent 還會攜帶持久化的繼承限制，不能換一個會話就丟掉來源約束。[請求者策略解析](https://github.com/openclaw/openclaw/blob/e8cde7518c558f1b4e44cb8139a149289b9719ad/src/agents/requester-tool-policy.ts#L345-L432)。

**外掛擴充套件工具來源，不自動擴大許可權。** 管道按外掛後設資料把外掛 ID、`group:plugins` 展開成具體工具名，再應用策略。已載入外掛的工具仍可能被全域性、傳送者或沙箱層排除；配置了 `MCP` 服務，也不代表當前沙箱會話可以呼叫它。[外掛工具組展開](https://github.com/openclaw/openclaw/blob/e8cde7518c558f1b4e44cb8139a149289b9719ad/src/agents/tool-policy.ts#L162-L220)。

**子 Agent 另受子任務限制與繼承範圍約束。** 例如控制平面、直接跨會話投遞等工具存在額外限制。顯式的跨 Agent 工具委派是運維配置授予的能力，不能由模型在 `sessions_spawn` 引數裡自行宣告；普通 `allow` 也不能消除其它來源的拒絕。[子 Agent 工具策略](https://github.com/openclaw/openclaw/blob/e8cde7518c558f1b4e44cb8139a149289b9719ad/docs/tools/subagents/tool-policy.md#L9-L107)。

### owner 許可權為什麼不能只靠隱藏工具？

這個版本會區分提供給模型的工具定義與當輪真正可呼叫的工具。`resolveTurnToolSurface()` 對未獲 owner 許可權或超出當輪請求者許可權的工具，保留定義幷包裝執行入口；呼叫會被拒絕，同時從本輪 `callableTools` 和後代繼承的 `exportedTools` 中排除。這既保持會話工具字首穩定，也避免把“定義仍在”當成有效授權。具體工具仍可以擁有動作級和物件級檢查。[當輪工具許可權處理](https://github.com/openclaw/openclaw/blob/e8cde7518c558f1b4e44cb8139a149289b9719ad/src/agents/agent-tools.turn-authority.ts#L8-L50)。

### 工具策略能保證什麼，不能替代什麼？

工具策略回答“允許呼叫哪個工具”，沙箱回答“工具在哪裡執行、能接觸什麼”。允許 `exec` 後，即使拒絕 `write`、`edit`，命令仍可能修改檔案，因此不能據此宣稱整個 Agent 只讀。`elevated` 也不增加工具集合，不能繞過已經拒絕的 `exec`。

對同一個被允許的工具，執行層仍應依據真實身份檢查目標、引數和當前狀態。例如允許呼叫發訊息工具，不等於可以向任意群組投遞；允許執行命令，也不等於獲得所有主機或目錄的訪問權。實際系統需要把工具准入、具體動作授權與執行隔離分別落實。[沙箱、工具策略與 elevated 的區別](https://github.com/openclaw/openclaw/blob/e8cde7518c558f1b4e44cb8139a149289b9719ad/docs/gateway/sandbox-vs-tool-policy-vs-elevated.md#L8-L145)。

## 對應教程

- [17-Tools工具呼叫](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/17-Tools%E5%B7%A5%E5%85%B7%E8%B0%83%E7%94%A8.md)：回看模型提出工具呼叫、應用程式碼校驗和執行的職責劃分；OpenClaw 的具體策略順序與當輪許可權機制按上述原始碼展開。

## 參考資料

- 國內：[JavaGuide：Harness Engineering](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/agent/harness-engineering.md)：採用模型負責生成、宿主負責工具和約束的分工，說明許可權不能僅由提示詞決定。
- 國內：[JavaGuide：Agent 專案面試指南](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/interview-questions/agent-project-interview-guide.md#L255-L283)：採用引數格式、業務條件與資源許可權分別檢查的劃分，說明允許工具名之後仍要檢查本次動作。
- 國內：[WeThinkIn：Agent Harness 工程高頻考點](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/08_Agent_Harness_Engineering%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：採用任務允許動作與執行環境分別定義的方式，解釋同一命令工具的准入範圍和執行環境需要分別配置。
- 國內：[WeThinkIn：工具許可權、沙箱和人工審批如何協同](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/06_Agent%E5%AE%89%E5%85%A8%E8%AF%84%E6%B5%8B%E4%B8%8EAgentOps%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：採用可信身份、資源所有權和服務端授權的解釋，說明模型引數不能成為許可權憑證。
- 國外：[OpenClaw：Configuration — tool policy](https://github.com/openclaw/openclaw/blob/e8cde7518c558f1b4e44cb8139a149289b9719ad/docs/gateway/config-tools/tool-policy.md)：依據工具 profile、外掛選擇和沙箱附加准入的約定，區分工具已安裝、工具被提供與本輪獲准執行。
- 國外：[OpenClaw：Sandbox vs tool policy vs elevated](https://github.com/openclaw/openclaw/blob/e8cde7518c558f1b4e44cb8139a149289b9719ad/docs/gateway/sandbox-vs-tool-policy-vs-elevated.md)：依據工具策略只控制工具名、允許命令仍可能寫檔案，以及 elevated 不繞過工具拒絕的規則，解釋各層保障的邊界。

---

## [Q-7068] 多渠道多 Agent 系統如何設計訊息路由，OpenClaw 的匹配優先順序是什麼？

- **難度**：進階 ｜ **題型**：系統設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-7068
- **考點聚焦**：身份繫結與路由優先順序。把渠道、賬號、使用者或群組對映到目標 Agent，說明多條規則同時命中時如何決策，並結合 OpenClaw 的規則順序展開。

## OpenClaw（TypeScript）

### 核心回答

多渠道多 Agent 系統需要分開解決三件事：**誰處理、使用哪段會話、回覆發到哪裡**。渠道介面卡先提供渠道、接入賬號、聊天物件、組織和執行緒等身份資訊；路由層按確定的優先順序選 Agent；會話層生成上下文標識；投遞層保留回覆的渠道、賬號、目標和執行緒。入口身份應來自可信的渠道上下文，不能讓模型生成的引數決定使用者身份。

`OpenClaw` 使用 `TypeScript` 和 `Node.js` 構建 `Gateway`，連線訊息渠道與 Agent 執行層。普通入站路由由配置規則決定，選出一個 Agent，再確定其工作區和會話。它的匹配順序是：**精確聊天物件 → 父聊天物件 → 聊天物件通配 → Guild 與角色 → Guild → Team → 賬號 → 渠道 → 可確定的兜底 Agent**。同一級按配置順序選第一個滿足條件的規則。

這類規則路由與按問題內容選擇專家可以同時存在：渠道繫結先確定負責這段對話的 Agent，選中的 Agent 內部再決定是否委派任務。普通渠道路由本身不要求模型判斷，也不意味著把訊息廣播給所有 Agent。

### 實際匹配優先順序

解析前先規範化渠道名和 `accountId`，只取當前渠道、當前賬號及賬號通配規則作為候選。這裡的賬號是接入平臺的機器人或賬號例項，傳送訊息的人則屬於聊天物件身份，兩者不能混用。

當前共享路由解析器按以下順序檢查：

1. **精確聊天物件**：匹配 `peer.kind` 與 `peer.id`，例如指定某個私聊使用者、群或頻道。
2. **父聊天物件**：當前物件未命中時，使用渠道提供的 `parentPeer` 查詢繫結，讓執行緒可以繼承父頻道的 Agent。
3. **聊天物件通配**：匹配指定物件型別的 `peer.id: "*"`，例如該賬號下所有私聊。
4. **Guild 與角色**：匹配 `guildId`，並要求傳送者的角色 ID 與配置的 `roles` 至少有一個相同，常用於 `Discord`。
5. **Guild**：匹配所在伺服器的 `guildId`。
6. **Team**：匹配 `teamId`，例如 `Slack` 工作區。
7. **賬號**：當前渠道下的具體 `accountId` 繫結。
8. **渠道**：該渠道中 `accountId: "*"` 的繫結，覆蓋任意賬號。
9. **兜底 Agent**：使用呼叫方明確給出的所屬 Agent，或配置中可以唯一確定的所屬 Agent；多 Agent 場景無法確定時，需要補繫結或指定 Agent，不會任取名冊第一項。

**優先順序先於配置順序，配置順序解決同級衝突。** 一個精確物件規則即使排在賬號規則後面，也仍先檢查；兩個同級規則都能命中時，則由先出現的規則獲勝，而不是按欄位數量臨時計算“更具體”。

複合條件仍然全部有效。繫結同時寫了 `peer`、`guildId`、`teamId` 或 `roles`，不能只滿足其中一個就命中；父物件繼承階段也繼續檢查組織與角色條件。角色匹配使用平臺提供的角色 ID，不是看到訊息裡提到某個角色就轉發。

還有一個容易配錯的地方：省略 `accountId` 表示預設賬號，顯式寫 `"*"` 才覆蓋任意賬號。入站賬號和配置賬號使用同一套歸一化規則，例如 `" WORK "` 會按 `work` 參與匹配。

### Session key 決定上下文範圍

選定 Agent 後，還要確定訊息進入哪段歷史。`SessionKey` 用於持久化上下文和控制會話併發，不能簡單固定為“渠道加使用者”。`OpenClaw` 的私聊作用域由 `session.dmScope` 或命中繫結中的覆蓋配置決定：

- `main`：預設值，進入該 Agent 的主會話，形如 `agent:<agentId>:main`。
- `per-peer`：按聊天物件區分，可跨渠道共享同一物件的會話。
- `per-channel-peer`：按渠道與聊天物件區分。
- `per-account-channel-peer`：進一步包含接入賬號，適合同一渠道存在多個賬號的情況。

`session.identityLinks` 可以把已配置的跨渠道身份對映為統一物件標識，在非 `main` 的私聊模式中參與生成會話標識。是否最終合併，還取決於所選作用域是否繼續包含渠道與賬號；它不是自動識別人，也不是授權機制。

群或頻道預設使用 `per-group` 範圍，執行緒或話題由渠道繼續補充標識；配置也可以將選定群組併入主會話。因此私聊預設並不按使用者隔離，多人接入時需要明確選擇合適的範圍。會話劃分解決上下文共享問題，入口授權和工具執行許可權還要分別控制。

### 路由目標與回覆投遞目標分開

`agentId` 和 `SessionKey` 決定在哪裡執行、讀寫哪段上下文；回覆的 `channel`、`accountId`、`to` 和 `threadId` 決定發給誰。同一個主會話可能承接多個渠道的輸入，但本輪迴復仍應使用對應來源的投遞座標，不能從共享主會話推匯出唯一收件人。

`OpenClaw` 會結合當前 `OriginatingChannel`、`OriginatingTo`、賬號和執行緒解析回覆路由；內部事件或符合條件的 `sessions_send` 交接可以繼承已儲存的外部投遞資訊。普通互動不能任意借用舊的外部目標，當前顯式路線與已儲存路線不同，也不應繼承舊房間的描述資訊。選中 Agent、獲得執行准入、生成回覆和確認投遞，是不同階段。

### 用衝突場景驗證路由

例如在同一個 `Discord` 賬號 `work` 下，分別配置：頻道 `C17` 交給 `reviewer`，伺服器 `G1` 交給 `support`，整個賬號兜底交給 `general`。

- `G1` 中來自 `C17` 的訊息命中精確物件，交給 `reviewer`。
- `C17` 的子執行緒沒有自己的繫結時，渠道提供父物件資訊，可繼承 `reviewer`；執行緒自身有精確繫結時，精確繫結優先。
- `G1` 的其他頻道交給 `support`，其他伺服器中未命中的訊息再落到賬號規則。
- 另一賬號的訊息不能誤用僅屬於 `work` 的規則；兩條同級規則重疊時，應檢查配置順序。

還應覆蓋跨賬號相同聊天物件、角色不符、私聊作用域切換，以及當前回覆來源與歷史投遞路線不同的情況。檢查路由結果中的 `matchedBy`、`agentId` 和 `SessionKey`，再單獨核對投遞座標，可以區分“選錯 Agent”和“回覆發錯地方”。

## 對應教程

- [《LangGraph 多智慧體與 A2A》](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/26-LangGraph%E5%A4%9A%E6%99%BA%E8%83%BD%E4%BD%93%E4%B8%8EA2A.md)：回看路由、主管排程和控制權交接的區別；這裡進一步展開渠道身份繫結、會話作用域和回覆投遞。

## 參考資料

- 國內：[zero2Agent：OpenClaw 的應用層與執行時分工](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-openclaw/01-core-idea/index.md)：參考其對閘道器、訊息渠道、會話和 Agent 執行層的區分，建立多渠道路由的整體職責。
- 國內：[zero2Agent：Agent Loop 與事件橋接](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-openclaw/02-node-to-agent/index.md)：借鑑執行事件由上層渠道消費的分工，說明選定 Agent 執行與把結果返回渠道應分別處理。
- 國內：[zero2Agent：多 Agent 與多渠道路由](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-openclaw/06-multi-agent/index.md)：參考統一渠道入口與會話路由的組織方式，具體匹配順序及私聊預設範圍以本文所引實現為依據。
- 國內：[JavaGuide：多 Agent 協作系統設計](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/agent/multi-agent.md)：參考規則路由、動態委派和交接的區別，說明渠道先選擇負責對話的 Agent，內部仍可繼續分工。
- 國外：[OpenClaw：Channel routing](https://github.com/openclaw/openclaw/blob/e8cde7518c558f1b4e44cb8139a149289b9719ad/docs/channels/channel-routing.md)：依據普通訊息的九級匹配順序、複合條件與賬號規則，解釋衝突決策和執行路由、回覆路線的區別。
- 國外：[OpenClaw：Session management](https://github.com/openclaw/openclaw/blob/e8cde7518c558f1b4e44cb8139a149289b9719ad/docs/concepts/session.md)：依據私聊作用域和跨渠道身份關聯的語義，解釋預設共享主會話與可配置會話劃分。
- 國外：[OpenClaw：路由實現](https://github.com/openclaw/openclaw/blob/e8cde7518c558f1b4e44cb8139a149289b9719ad/src/routing/resolve-route.ts#L230-L364)、[候選規則索引](https://github.com/openclaw/openclaw/blob/e8cde7518c558f1b4e44cb8139a149289b9719ad/src/routing/route-binding-index.ts#L99-L232)、[會話標識](https://github.com/openclaw/openclaw/blob/e8cde7518c558f1b4e44cb8139a149289b9719ad/src/routing/session-key.ts#L205-L335)與[回覆目標解析](https://github.com/openclaw/openclaw/blob/e8cde7518c558f1b4e44cb8139a149289b9719ad/src/auto-reply/reply/effective-reply-route.ts#L98-L163)：對應優先順序、同級配置順序、會話作用域與條件式投遞繼承的具體實現。

---

## [Q-3796] 用 Python 呼叫 Dify 或 Coze 工作流時，應關注哪些工程細節？

- **難度**：進階 ｜ **題型**：操作實踐 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3796
- **考點聚焦**：介面契約與執行狀態。核對憑據、輸入和響應模式，區分執行查詢與任務停止的標識；超時後先確認執行結果，按業務介面的冪等約定處理重試。

## 核心回答

用 `Python` 呼叫這類工作流，重點是**把介面契約、網路連線和業務執行狀態分別管理**。先核對應用是否釋出、憑據許可權、輸入變數及輸出結構；再按阻塞或流式模式配置超時並解析響應；最後儲存執行標識，依據工作流狀態判斷成功、失敗或等待處理。

`HTTP 200` 不等於業務成功，連線超時也不等於服務端已經停止。斷線後有執行標識就先查狀態或按平臺介面續接，沒有拿到標識則保留“結果未知”，不能直接重新提交。流程中若有建立工單、退款等寫操作，還要由業務介面提供冪等或結果核對機制，不能假定工作流平臺會消除重複副作用。

## 介面與憑據怎樣接好

先確認部署地址、介面版本、已釋出的工作流，以及開始節點要求的欄位名、型別、必填條件和檔案傳遞方式。輸出也要有明確結構：哪個欄位是最終結果、哪個欄位表示錯誤，不能把任意節點輸出都當成最終答案。

應用金鑰由服務端從環境變數或憑據管理服務讀取，透過平臺規定的鑑權頭髮送；不放進瀏覽器，也不寫進普通日誌。終端使用者身份由已認證的業務使用者對映，不能把使用者傳來的任意字串直接當成授權依據。`Dify` 與 `Coze` 的引數、事件和非同步介面各有約定，應分別適配，不能只替換地址就共用全部請求和解析程式碼。

網路層複用 `HTTPX` 客戶端與連線池，分別設定連線、讀取、寫入和連線池等待超時，併為整個業務操作設定總時限。讀取超時通常約束等待下一塊資料的時間，不是工作流的總執行時間；流式連線持續有資料，也可能超過業務允許的時長。反向代理和平臺自身的限制同樣需要核對，不能把某個雲部署的固定秒數當成所有環境的通用規則。

## 流式響應怎樣判斷完成

阻塞模式按返回的 `JSON` 結構檢查工作流狀態和輸出。流式模式先確認響應型別，再按 `SSE` 協議以空行劃分完整事件，合併同一事件中的多行 `data:` 後解析 `JSON`，跳過註釋和心跳；網路讀取到的一塊位元組不一定是一條完整事件。

解析協議與解釋業務事件是兩層工作。`Dify` 把事件型別放在資料物件的 `event` 欄位中；`Coze` 的工作流流式介面使用 `Message`、`Error`、`Done`、`Interrupt` 等事件。應使用對應平臺的介面卡處理輸出、錯誤、結束與中斷，不能把收到文字、連線關閉或任意結束事件都記為業務成功。

客戶端應在拿到執行標識時及時儲存，並保留最近已確認的狀態。若沒有收到可確認結果的終態就斷流，先標記連線中斷、執行結果待確認。重新建立網路連線、續接原執行和重新執行工作流是三種不同操作，只有平臺明確提供的續接介面才能繼續原執行的事件消費。

## 重試與業務狀態怎樣配合

業務記錄應關聯一次呼叫嘗試、平臺執行標識、當前狀態、最終輸出和錯誤原因；業務單號與平臺執行標識分開儲存。同一業務可能因人工重試產生多個執行，不能讓舊執行的遲到結果覆蓋新執行。

鑑權失敗和引數錯誤先修正配置，不做無效重試。查詢操作可按平臺限制採用有上限的退避；執行請求出現限流、服務端錯誤或讀取超時時，還要判斷請求是否可能已被接收。尤其是寫入型流程，重試前應查詢已有執行或業務辦理結果。

若下游業務介面支援冪等鍵，使用同一業務操作的穩定標識，並核對相同標識是否允許不同引數；若不支援，就需要業務側的唯一約束、狀態轉換或結果核對。**給工作流請求多傳一個欄位，並不會自動獲得冪等保證。** 工作流執行成功與退款、發貨等業務辦理成功也要分別記錄，以業務介面返回的辦理狀態為準。

## Dify（Python）

### 核心回答

接入 `Dify` 時，由 `Python` 業務服務持有應用金鑰，呼叫已釋出工作流，把開始節點輸入對映到 `inputs`，再分別處理阻塞結果或 `SSE` 事件。`Dify` 的 `Flask` 介面把執行請求交給應用生成服務，工作流節點由 `graphon` 引擎執行；這裡不是把 `LangGraph` 當成 `Dify` 的執行器。

接入層最關鍵的是分清兩類標識：`workflow_run_id` 用於查詢這次執行，`task_id` 用於請求停止任務。它們都不是業務單號或冪等鍵。流式接入應儘早儲存這些標識，以最終狀態和輸出完成業務記錄；斷線後查詢或顯式續接原執行，不重複提交同一次業務。

### 從請求到結果

向 `POST /v1/workflows/run` 傳送應用級 `Bearer` 憑據，請求包含 `inputs`、`response_mode` 和穩定的 `user`。例如工作流的開始節點定義了 `target`，才在 `inputs` 中傳入這個名字；換成另一個工作流時，應重新核對輸入定義。`user` 表示終端使用者，同一使用者的不同執行可以使用同一個值，它不負責請求去重。

`response_mode=blocking` 等待返回結果；`response_mode=streaming` 返回 `text/event-stream`。接收 `workflow_started` 時儲存執行標識與任務標識，節點事件可用於展示執行進度；接收 `workflow_finished` 後檢查 `data.status`，成功時再按約定讀取 `data.outputs`，失敗時儲存 `error`。不能只憑 `HTTP 200` 或出現過節點輸出就認定整個流程成功；遇到人工輸入暫停，也應保留等待狀態，而不是把連線結束記為失敗。

[固定版本的執行入口](https://github.com/langgenius/dify/blob/7e29f20494cae533ac202f235d8199441c99e65e/api/controllers/service_api/app/workflow.py#L286-L414)明確區分兩種響應模式；[流事件資料結構](https://github.com/langgenius/dify/blob/7e29f20494cae533ac202f235d8199441c99e65e/api/core/app/entities/task_entities.py#L206-L256)分別提供執行開始和執行完成的資訊。

### 斷線、續接與停止

已知 `workflow_run_id` 時，使用 `GET /v1/workflows/run/{workflow_run_id}` 查詢執行狀態、輸出和錯誤。這個查詢用於確認結果，不是重新執行流程；若請求在收到執行標識前就斷開，不能聲稱已經能可靠查詢原執行，需要結合平臺日誌或業務結果進一步核對。

這個版本還提供 `GET /v1/workflow/{workflow_run_id}/events`，由客戶端使用原 `user` 主動續接事件流。`include_state_snapshot=true` 可先返回已執行節點的狀態摘要；執行已結束時會傳送完成事件。**這不等於自動重連，也不是按事件遊標逐條補齊所有歷史事件。** 接入層仍應以執行狀態和最終輸出確認結果，不能透過再次呼叫執行介面來“恢復連線”。具體約定見[事件續接入口](https://github.com/langgenius/dify/blob/7e29f20494cae533ac202f235d8199441c99e65e/api/controllers/service_api/app/workflow_events.py#L35-L185)。

需要停止時，呼叫 `POST /v1/workflows/tasks/{task_id}/stop`，按介面要求傳入 `user`，不能把 `workflow_run_id` 填進停止地址。[停止介面](https://github.com/langgenius/dify/blob/7e29f20494cae533ac202f235d8199441c99e65e/api/controllers/service_api/app/workflow.py#L551-L599)呼叫任務停止服務；執行中的任務透過停止標記與引擎中止命令處理。停止請求返回成功，不應解釋成已經撤銷此前的業務寫入，外部介面的辦理結果仍需單獨確認。

### 接入層怎樣驗證

先用一個輸入輸出明確的小流程確認欄位對映，再覆蓋成功、節點失敗、人工暫停、收到執行標識後斷線和停止請求等情況。若流程包含業務寫入，還應模擬“下游已辦理，但呼叫方沒收到結果”後再次提交，核對是否重複辦理；這部分保證依賴業務介面和接入層設計，不能由 `Dify` 的執行 ID 推匯出來。

## 對應教程

- [Python 呼叫 Dify 平臺工作流](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/4-Python%E8%B0%83%E7%94%A8Dify%E5%B9%B3%E5%8F%B0%E5%B7%A5%E4%BD%9C%E6%B5%81.md)：採用釋出工作流、配置鑑權與輸入、讀取完成事件的呼叫主線，補充超時、狀態查詢、事件續接和重複副作用的處理。

## 參考資料

- 國內：[釦子：執行工作流](https://docs.coze.cn/developer_guides_workflow_run)：依據其釋出、許可權和非同步執行約定，說明不同平臺的輸入、執行模式與結果查詢標識需要分別適配。
- 國內：[釦子：執行工作流（流式響應）](https://docs.coze.cn/developer_guides_workflow_stream_run)：採用其輸出、錯誤、結束和中斷事件的區分，說明流式解析器不能直接套用另一平臺的事件名稱與結構。
- 國內：[騰訊雲：實現第三方系統對接工作流](https://cloud.tencent.com/document/product/1301/84767)：借鑑流程例項與業務記錄分別建關聯的設計，解釋業務單號、執行標識和業務狀態應怎樣對應。
- 國內：[阿里雲：如何保證冪等性](https://help.aliyun.com/zh/analyticdb/analyticdb-for-postgresql/support/ensure-idempotence)：採用顯式冪等令牌及引數一致性的約定，說明安全重試依賴服務端支援，不能向任意工作流介面新增一個欄位就獲得保證。
- 國外：[Dify：Get Started with the Dify API](https://docs.dify.ai/en/api-reference/guides/get-started)：依據應用金鑰的服務端呼叫要求及終端使用者區分方式，說明金鑰與 `user` 各自承擔的職責。
- 國外：[HTTPX：Timeouts](https://www.python-httpx.org/advanced/timeouts/)：依據連線、讀取、寫入與連線池等待超時的定義，解釋讀取超時和業務總時限為何需要分開設定。
- 國外：[MDN：Using server-sent events](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events)：採用空行分幀、多行資料合併和註釋心跳的協議規則，說明流式接收不能把網路資料塊直接當成完整事件。

---

## [Q-11093] LangGraph 的節點、邊和狀態如何定義並組成可執行圖？

- **難度**：進階 ｜ **題型**：操作實踐 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-11093
- **考點聚焦**：狀態轉換與圖編譯執行。定義共享狀態和節點輸入輸出，用普通邊或條件邊組織路徑，說明編譯、呼叫及迴圈終止。

## 核心回答

`LangGraph` 用 **`State` 承載資料、Node 執行邏輯、Edge 決定下一步**，再把這些定義編譯成可執行的圖。

開發時先宣告狀態欄位及更新規則，再註冊節點。節點讀取當前狀態，返回本節點修改的欄位；普通邊連線固定步驟，條件邊根據更新後的狀態選擇分支或退出。最後呼叫 `compile()` 得到可執行物件，用 `invoke()` 取最終結果，或用 `stream()` 觀察中間更新。

例如問答流程可以拆成“規範問題 → 檢索 → 檢查資料 → 回答”。資料不足且仍有預算時回到檢索；資料足夠時生成答案。迴圈次數和結束條件都放在控制邏輯中，而不是僅提醒模型不要死迴圈。

## 定義一張可執行圖

下面用不呼叫模型的簡化例子說明介面：第一輪檢索沒有資料，第二輪取得資料，最多檢索兩輪。實際專案中用真實檢索與生成實現替換兩個節點即可。

```python
from typing import TypedDict
from langgraph.graph import StateGraph, START, END

class State(TypedDict):
    question: str
    attempts: int
    docs: list[str]
    answer: str

def retrieve(state: State):
    attempt = state["attempts"] + 1
    docs = ["可回看的资料"] if attempt >= 2 else []
    return {"attempts": attempt, "docs": docs}

def route(state: State):
    if state["docs"]:
        return "answer"
    return "retrieve" if state["attempts"] < 2 else "stop"

def answer(state: State):
    return {"answer": "依据资料回答：" + state["question"]}

def stop(state: State):
    return {"answer": "资料不足"}

builder = StateGraph(State)
builder.add_node("retrieve", retrieve)
builder.add_node("answer", answer)
builder.add_node("stop", stop)
builder.add_edge(START, "retrieve")
builder.add_conditional_edges("retrieve", route, {
    "retrieve": "retrieve", "answer": "answer", "stop": "stop"
})
builder.add_edge("answer", END)
builder.add_edge("stop", END)
graph = builder.compile()
result = graph.invoke({
    "question": "如何配置设备？", "attempts": 0,
    "docs": [], "answer": ""
}, config={"recursion_limit": 10})
```

`compile()` 負責檢查並組裝圖結構和執行時，不會提前執行檢索，也不意味著把 `Python` 編譯成機器碼。這裡節點返回的是區域性更新，未修改的 `question` 繼續保留。

## State 怎樣合併？

無 `Reducer` 的欄位預設由新值覆蓋，例如本輪 `docs` 替換上輪結果。需要累積多個分支的證據時，可以給欄位宣告追加或按文件 ID 去重的 `Reducer`。訊息歷史常用 `add_messages`，它支援按訊息 ID 追加或更新，不能等同於簡單列表拼接。

如果並行節點都更新同一個預設覆蓋欄位，執行時無法判斷應該採用哪一個值，可能報併發更新錯誤。應分別寫獨立欄位，或定義能正確歸併的 `Reducer`；還應考慮去重、順序與重放，不能只是把並行寫入當作修改全域性字典。

## 圖在執行時怎樣推進？

`LangGraph` 的 `Pregel` 執行時把節點排程為 Actor，透過 Channel 傳播資料。每個 super-step 先確定可執行節點，再執行，隨後統一應用該步更新；同一步中的並行節點不會直接讀取彼此尚未提交的更新。

`recursion_limit` 約束圖的 super-step 數，不是 `Python` 遞迴深度，也不等於工具呼叫次數。示例中的 `attempts` 才是業務檢索輪次。需要暫停恢復時，編譯階段接入 `Checkpointer`，並在呼叫配置中傳入 `thread_id`；需要跨程序儲存時，應選擇持久化後端。

## 常見追問

**節點一定是 Agent 嗎？**

不一定。普通函式、檢索、格式校驗、模型呼叫或完整子圖都可以成為節點。拆分依據是職責和狀態邊界，不是每個節點都要用一次模型。

**條件邊和普通邊能隨意一起加嗎？**

同一節點配置多條出路，可能導致多條路徑一起觸發。若本意是互斥選擇，應明確採用條件路由；不要在已有固定後繼的情況下再加一條條件邊，並誤認為後者會覆蓋前者。

## 對應教程

- [22-LangGraph概述與快速入門](https://github.com/didilili/ai-agents-from-zero/blob/96e115d510c76cec7e22598fe6f0449e99b344fd/22-LangGraph%E6%A6%82%E8%BF%B0%E4%B8%8E%E5%BF%AB%E9%80%9F%E5%85%A5%E9%97%A8.md)：回看定義狀態、註冊節點連邊、編譯、呼叫的過程。
- [23-LangGraphAPI：圖與狀態](https://github.com/didilili/ai-agents-from-zero/blob/96e115d510c76cec7e22598fe6f0449e99b344fd/23-LangGraphAPI%EF%BC%9A%E5%9B%BE%E4%B8%8E%E7%8A%B6%E6%80%81.md)：理解Schema、Reducer和Pregel排程。
- [24-LangGraphAPI：節點、邊與進階](https://github.com/didilili/ai-agents-from-zero/blob/96e115d510c76cec7e22598fe6f0449e99b344fd/24-LangGraphAPI%EF%BC%9A%E8%8A%82%E7%82%B9%E3%80%81%E8%BE%B9%E4%B8%8E%E8%BF%9B%E9%98%B6.md)：檢視條件邊、回邊及recursion_limit。

## 參考資料

- 國內：[JavaGuide：AI工作流中的Workflow、Graph與Loop](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/agent/workflow-graph-loop.md)：參考節點、邊、欄位合併與有界回邊的講法，說明問答流程怎樣拆分和收斂。
- 國內：[Datawhale Hello-Agents：第六章：框架開發實踐](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter6/%E7%AC%AC%E5%85%AD%E7%AB%A0%20%E6%A1%86%E6%9E%B6%E5%BC%80%E5%8F%91%E5%AE%9E%E8%B7%B5.md)：借鑑StateGraph註冊、條件邊對映、compile和invoke的完整開發流程。
- 國內：[WeThinkIn：Agent設計模式與工作流編排](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/03_Agent%E8%AE%BE%E8%AE%A1%E6%A8%A1%E5%BC%8F%E4%B8%8E%E5%B7%A5%E4%BD%9C%E6%B5%81%E7%BC%96%E6%8E%92%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：採用State/Node/Edge與Runtime的職責區分，說明業務輪次和框架執行邊界。
- 國內：[小林面試筆記：LangChain的底層架構與實現原理](https://xiaolinnote.com/ai/langchain/langchain_architecture.html)：參考模型與工具被組織為狀態圖的解釋，說明節點可以承接Agent而不必全是Agent。
- 國外：[LangChain：Graph API](https://docs.langchain.com/oss/python/langgraph/graph-api)：核對區域性狀態更新、預設覆蓋、Reducer和條件邊的API語義。
- 國外：[LangChain：LangGraph runtime](https://docs.langchain.com/oss/python/langgraph/pregel)：依據Plan、Execution、Update三個階段，解釋super-step及並行更新可見性。

---

## [Q-7072] Agent 外掛系統如何設計，OpenClaw 的外掛 API 提供哪些擴充套件契約？

- **難度**：進階 ｜ **題型**：系統設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-7072
- **考點聚焦**：擴充套件點、註冊與相容。圍繞渠道、工具和 Hook 的註冊說明外掛介面、生命週期及錯誤隔離，解釋宿主如何校驗和載入第三方擴充套件。

## OpenClaw（TypeScript）

### 核心回答

Agent 外掛系統需要把**能力宣告、載入策略、執行時註冊和資源生命週期**分開：宿主定義渠道、工具和事件的介面，外掛提供實現，再由配置選擇啟用哪些提供者。登錄檔儲存能力及所屬外掛，宿主統一負責呼叫、診斷和解除安裝，避免每增加一種能力就修改主迴圈。

`OpenClaw` 使用 `openclaw.plugin.json` 宣告身份、配置結構和能力，再向外掛的同步 `register(api)` 入口注入 `OpenClawPluginApi`。外掛透過 `registerTool`、`registerChannel`、`api.on(...)` 和 `registerService` 等契約貢獻行為；宿主將它們登記為可呼叫的執行時能力。

設計時還應明確介面版本、同名衝突、呼叫上下文、失敗處理和資源釋放。清單合法與註冊成功只代表接入滿足契約，不意味著第三方程式碼已獲得程序隔離或業務操作授權。

### 清單、配置與載入怎樣配合

該版先發現外掛根目錄並讀取清單與包後設資料，檢查路徑安全，再依據 `plugins.enabled`、`allow`、`deny`、`entries`、槽位和啟用條件決定載入範圍。清單中的 `configSchema` 用於校驗該外掛的配置，靜態能力宣告允許宿主在不匯入執行時程式碼時完成發現和歸屬判斷。

選中的執行時模組才進入載入與註冊。例如工具須出現在 `contracts.tools` 中，`registerTool` 會核對執行時工具名稱與宣告；匯出身份與清單身份不一致也會產生載入錯誤。這樣能區分“目錄裡存在一個包”“配置允許它參與”和“其執行時能力已註冊”三個狀態。

`register(api)` 必須同步完成註冊，該版會拒絕返回 `Promise` 的註冊函式。需要連線外部系統或執行長期後臺任務時，應先登記服務，把非同步工作交給服務的啟動階段；不能在註冊結束後繼續補註冊。

### 主要擴充套件契約是什麼

- **工具**：`api.registerTool(...)` 接受工具物件或按上下文建立工具的工廠，定義名稱、描述、引數和執行結果。工具進入模型可見集合後，實際呼叫仍受宿主工具策略和執行層約束；引數結構也不能替代業務欄位與許可權校驗。
- **渠道**：`api.registerChannel(...)` 提交渠道外掛，配置介面卡負責賬號解析，按能力提供認證、收發、狀態、執行緒或訊息轉換等介面卡。渠道的執行和投遞透過統一介面接入 Gateway，而不把平臺細節散佈到 Agent 主迴圈裡。
- **事件 Hook**：`api.on("before_tool_call", ...)`、`api.on("agent_end", ...)` 等註冊有型別的執行階段回撥，引數與返回值由具體事件契約決定。`api.registerHook(...)` 則屬於內部事件 Hook 路徑，兩者不能按名稱互換；將 `before_tool_call` 註冊到後一條路徑並不會獲得同樣的呼叫。
- **後臺服務與清理**：`api.registerService(...)` 提供 `id`、`start` 與可選 `stop`，由宿主安排服務執行和停止。受宿主管理的外掛例項還可透過 `api.lifecycle` 接入取消訊號、銷燬回撥與 `registerRuntimeLifecycle`，把外掛持有的後臺工作和狀態納入清理。

外掛還可以擴充套件模型提供者、HTTP 路由、CLI 命令等，但每個擴充套件點都要使用對應的身份、輸入輸出與所有權契約，而不是拿到一個宿主內部物件後任意修改共享狀態。

在多渠道故障工單平臺的場景化接入中，可將查詢與進度記錄做成兩個外掛工具：前者接收工單號，後者再接收進度文字；渠道、賬號與執行緒由宿主上下文傳入，返回工單號、辦理狀態與回執，供來源會話答覆。寫入超時應先保留“待確認”狀態並查詢工單結果，再決定是否重試，避免把網路超時當作未寫入。工單介面及這項處置屬於業務適配設計，不是 `OpenClaw` 已內建工單系統或業務冪等。

### 怎樣處理相容、失敗和解除安裝

相容性需要固定宿主與 SDK 版本，核對包宣告及實際使用的 API，並驗證發現、註冊、呼叫、停用這條完整路徑。該版 `OpenClawPluginApi` 仍標為實驗性介面，不能僅因為 `TypeScript` 型別檢查透過，就認為後續宿主升級一定相容。

載入或註冊拋錯時，宿主記錄外掛歸屬與失敗階段，並回收已登記的宿主側貢獻；外掛停用時，也要停止連線、定時任務和事件訂閱，避免舊例項繼續處理請求。對狀態變更類 Hook 和純觀測 Hook，應分別定義失敗後停止還是繼續，不能把所有異常統一吞掉。

原生外掛在宿主程序中執行。清單校驗、配置允許名單和註冊回收有助於管理能力，但不能撤銷外掛程式碼任意產生的檔案或網路副作用。若設計要求執行不可信程式碼，需要額外的程序、容器或遠端服務邊界，不能把記憶體登錄檔當成安全沙箱。

## 對應教程

- [深度研搜第 7 章：中介軟體機制與 Skills 配置](https://github.com/didilili/ai-agents-from-zero/blob/main/%E5%AE%9E%E6%88%98%E9%A1%B9%E7%9B%AE-%E6%B7%B1%E5%BA%A6%E7%A0%94%E6%90%9C/7-%E4%B8%AD%E9%97%B4%E4%BB%B6%E6%9C%BA%E5%88%B6%E4%B8%8ESkills%E9%85%8D%E7%BD%AE.md)：回看執行階段攔截和技能配置的職責；本文進一步說明外掛的程式碼註冊、載入與生命週期，技能說明本身不等於外掛執行時。

## 參考資料

- 國內：[WeThinkIn：自進化 Agent 與多平臺執行時高頻考點](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/09_%E8%87%AA%E8%BF%9B%E5%8C%96Agent%E4%B8%8E%E5%A4%9A%E5%B9%B3%E5%8F%B0%E8%BF%90%E8%A1%8C%E6%97%B6%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：參考外掛擴充套件點、配置、依賴與生命週期的劃分，組織正文的四類契約；具體 API 仍按 `OpenClaw` 實現核對。
- 國內：[JavaGuide / Kingshion：Java SPI 機制詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/basis/spi.md)：借鑑宿主定義介面、外部提供實現的解耦方式，解釋外掛為何不必直接修改主流程。
- 國內：[Doocs：Dubbo 的 SPI 機制](https://github.com/doocs/advanced-java/blob/bf2f31459c1ae0b70f40c5a23104c98c1715cf50/docs/distributed-system/dubbo-spi.md)：參考介面實現按配置選擇的機制，說明能力存在與宿主實際選用之間的區別；不將其 Java 載入方式套用於 `OpenClaw`。
- 國內：[Datawhale：第七章 構建你的 Agent 框架](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter7/%E7%AC%AC%E4%B8%83%E7%AB%A0%20%E6%9E%84%E5%BB%BA%E4%BD%A0%E7%9A%84Agent%E6%A1%86%E6%9E%B6.md)：採用第 7.5.1 節工具抽象、引數描述與登錄檔的分工，解釋工具宣告和執行實現如何統一接入宿主。
- 國外：[OpenClaw：Building plugins](https://docs.openclaw.ai/plugins/building-plugins)：依據清單、能力宣告及執行時註冊示例，說明外掛接入需要哪些材料和契約。
- 國外：[OpenClaw：Plugin load pipeline and registry](https://docs.openclaw.ai/plugins/architecture-internals/load-pipeline)：參考後設資料先行、啟用策略和按範圍載入的過程，說明配置檢查與執行時匯入為何分開。
- 國外：[OpenClaw：固定版本外掛 API](https://github.com/openclaw/openclaw/blob/e8cde7518c558f1b4e44cb8139a149289b9719ad/src/plugins/plugin-api.types.ts)：正文中的擴充套件方法與生命週期介面以此為依據；[工具與 Hook 註冊](https://github.com/openclaw/openclaw/blob/e8cde7518c558f1b4e44cb8139a149289b9719ad/src/plugins/registry-registrars-tools-hooks.ts)核對宣告匹配及兩種 Hook 的區別，[註冊入口](https://github.com/openclaw/openclaw/blob/e8cde7518c558f1b4e44cb8139a149289b9719ad/src/plugins/api-lifecycle.ts)核對同步註冊要求。

---

## [Q-7022] Hermes Agent 的學習閉環如何工作？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-7022
- **考點聚焦**：任務經驗、技能固化與後續複用。沿任務執行、經驗提取、Skill 寫入和再次載入說明閉環，區分執行時經驗積累與模型引數訓練。

## Hermes Agent（Python）

### 核心回答

`Hermes Agent` 的學習閉環是**執行任務、保留過程、篩選經驗、寫入記憶或技能，再在後續任務中載入使用並修訂**。它改變的是執行時可用的知識與操作流程，不涉及模型引數訓練。

這裡有三種不同的材料：會話歷史保留“當時說過什麼、做過什麼”，`Memory` 保留跨任務穩定的事實，`Skill` 儲存一類任務的步驟、易錯點和可選指令碼。主 Agent 可以主動寫入；滿足配置的計數條件後，也可由後臺覆盤 Agent 檢查是否值得儲存。最終仍需實際呼叫儲存工具，不能把一句“我記住了”當作已經持久化。

### 任務經驗從哪裡來

Agent 執行工具、收到結果和使用者更正後，可以從當前上下文提取有效方法。較早的細節則由 `session_search` 回查：該版從 `SQLite FTS5` 發現相關會話，按會話沿襲根去重，但保留原始 `session_id` 與訊息錨點配對，再讀取附近原文或瀏覽近期會話。這樣可以減少壓縮、續接記錄重複佔據結果，同時保住回讀原文的位置。[歷史發現與沿襲去重](https://github.com/NousResearch/hermes-agent/blob/81a55437f3f31a9f12a30c53b6c5d49d420898aa/tools/session_search_tool.py#L354-L427)。

沒有命中時，工具會提示 `FTS5` 預設按 `AND` 組合詞項，可改用 `OR`、短語或字首查詢；檢索出錯或資料庫不可用則返回錯誤，不能把它當作“沒有歷史”。已檢索到的材料仍可能過時，需要回讀上下文後判斷。[資料庫不可用處理](https://github.com/NousResearch/hermes-agent/blob/81a55437f3f31a9f12a30c53b6c5d49d420898aa/tools/session_search_tool.py#L601-L650)。

檢索結果提供資料庫中的歷史材料與訊息位置。歷史命中也只是證據，仍需判斷當時的方法是否成功、適用於什麼環境，以及後來有沒有被更正。把整段失敗軌跡原樣儲存成“可靠流程”，會讓下次任務重複走彎路。

### 怎樣篩選並寫入

系統提示引導 Agent 把可複用流程記錄為技能。`skill_manage` 能建立技能、修改已有步驟和寫入配套檔案；已有技能只是漏了一個檢查步驟時，適合修訂原技能，避免每次任務再建一份近似版本。使用者明確請求 `/learn` 時，也由普通 Agent 回合收集材料，再透過同一工具儲存。

穩定環境事實或跨任務個人資訊進入受容量限制的 `MEMORY.md`、`USER.md`；任務專屬方法與偏好優先放在對應技能中。外接檔案只是載體，儲存動作仍可能因容量、校驗或寫入審批配置而失敗或等待處理，應以工具結果與實際檔案為準。

該版還有自動後臺覆盤：記憶按使用者回合累計，技能按工具迭代累計，達到相應間隔且本輪正常交付後，可啟動獨立覆盤。覆盤模型讀取會話快照，判斷要更新什麼，也可以選擇沒有值得儲存的內容；配置可關閉自動覆盤。因此它具備自動積累入口，但沒有“每完成一個任務就必然生成技能”的保證。

### 後續怎樣複用並繼續改進

啟用內建記憶時，Agent 在會話載入階段把檔案渲染為提示快照。寫盤當時不會立即重刷當前系統提示；壓縮邊界重建提示或後續會話載入時，才重新讀取這些記憶。

技能採用漸進載入：先透過名稱與描述發現候選，再用 `skill_view` 讀取正文，需要細節時繼續讀取對應參考檔案。會話中新增或刪除的技能，在支援該通知路徑時可透過後續使用者回合攜帶的變化說明被發現；這不要求把全部技能正文長期放進視窗。

當後續使用暴露了新限制或錯誤，Agent 可以再次修訂技能，形成“使用、反饋、更新、再使用”的迴圈。閉環是否有效，要看儲存內容能否被正確發現、是否減少同類錯誤，以及舊方法是否隨環境變化得到修訂；技能數量增加本身不能證明能力提升。

## 對應教程

- [第 27 章：Skills 技能與 AI 程式設計工具實踐](https://github.com/didilili/ai-agents-from-zero/blob/main/27-Skills%E6%8A%80%E8%83%BD%E4%B8%8EAI%E7%BC%96%E7%A8%8B%E5%B7%A5%E5%85%B7%E5%AE%9E%E8%B7%B5.md)：參考前兩節對可複用流程、技能發現與按需載入的解釋；`Hermes Agent` 的歷史檢索和後臺覆盤按其實際實現展開。

## 參考資料

- 國內：[JavaGuide：Agent Skills 是什麼](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/agent/skills.md)：參考技能後設資料、按需正文和工具能力的分工，解釋經驗固化後怎樣進入後續任務，而非把技能檔案等同於新的模型能力。
- 國內：[Onefly / zero2Agent：記憶與上下文](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/04-memory-context/index.md)：借鑑經驗提煉與普通曆史摘要的區別，說明任務軌跡需要經過篩選才能成為可複用方法。
- 國內：[WeThinkIn：自進化 Agent 與多平臺執行時高頻考點](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/09_%E8%87%AA%E8%BF%9B%E5%8C%96Agent%E4%B8%8E%E5%A4%9A%E5%B9%B3%E5%8F%B0%E8%BF%90%E8%A1%8C%E6%97%B6%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：採用任務、軌跡、經驗資產與後續執行之間的關係，組織閉環說明，並區分錯誤經驗固化與有效改進。
- 國內：[Datawhale：第九章 上下文工程](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter9/%E7%AC%AC%E4%B9%9D%E7%AB%A0%20%E4%B8%8A%E4%B8%8B%E6%96%87%E5%B7%A5%E7%A8%8B.md)：參考第 9.4 節 `NoteTool` 外接結構化狀態並按需回注的實現，解釋持久化資料與當前模型上下文之間仍有載入環節。
- 國外：[Nous Research：Skills System](https://hermes-agent.nousresearch.com/docs/user-guide/features/skills)：依據 `/learn`、漸進載入與會話中技能變化通知，說明技能寫入後的發現和複用路徑。
- 國外：[Nous Research：Persistent Memory](https://hermes-agent.nousresearch.com/docs/user-guide/features/memory)：依據記憶快照、歷史檢索及後臺覆盤說明，區分持久事實、完整歷史與可配置的經驗積累。
- 國外：[Hermes Agent：固定版本後臺覆盤](https://github.com/NousResearch/hermes-agent/blob/81a55437f3f31a9f12a30c53b6c5d49d420898aa/agent/turn_finalizer.py#L764)：實際觸發條件與[覆盤提示和執行器](https://github.com/NousResearch/hermes-agent/blob/81a55437f3f31a9f12a30c53b6c5d49d420898aa/agent/background_review.py)支援自動覆盤的說明；[歷史檢索工具](https://github.com/NousResearch/hermes-agent/blob/81a55437f3f31a9f12a30c53b6c5d49d420898aa/tools/session_search_tool.py)與[技能變化通知](https://github.com/NousResearch/hermes-agent/blob/81a55437f3f31a9f12a30c53b6c5d49d420898aa/agent/skills_index_delta.py)用於核對本版的檢索及載入行為。

---

## [Q-9714] Claude Code 的整體架構與執行鏈路是什麼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-9714
- **考點聚焦**：元件職責與任務執行過程。沿輸入、模型互動、工具執行和狀態管理說明各部分怎樣協作，依據可靠資料區分產品實現與自行歸納的層次。

## 核心回答

Claude Code 是把 Claude 模型接到程式碼工作區和工具上的執行框架。以本地終端為例，入口收使用者的任務和補充說明；執行框架組織工作目錄、專案指令、會話上下文和可用工具，呼叫模型。模型提出下一步工具請求，框架按當前許可權判斷是否執行，並將真實工具結果送回模型。它可以反覆讀程式碼、改檔案、跑測試，再根據結果調整。會話負責把這些輪次串起來，使用者也能在過程中中斷或補充要求。

## 用三部分講清職責

| 部分           | 職責                                                                                                                                                                                                 |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 使用者入口       | 終端收任務、展示流式反饋和需要使用者處理的請求。介面與執行環境可以分開，例如本地 CLI 的檔案工具在本地工作區執行。                                                                                      |
| 執行框架和模型 | 框架準備本輪模型能看到的工作材料、專案約束和工具定義。模型返回普通文字或結構化的工具呼叫；工具結果回到下一輪，驅動後續決策。                                                                         |
| 工具與執行環境 | 框架在工具邊界應用許可權規則和模式。檔案、搜尋及命令等工具執行實際操作並返回結果，失敗也應進入後續決策。配置的 Hook 可以在對應事件上執行檢查或記錄，MCP 可以提供外部工具，Skill 可以按需提供任務做法。 |

這三部分是按職責向面試官解釋的方式。Anthropic 官方描述的是「收集上下文、操作、驗證」反覆推進的過程，三項經常交錯。一次只讀程式碼問答也可以在讀完後直接回答。

## 一次本地修復會怎樣跑？

假設使用者說「修正空標題時的錯誤提示，並保持現有介面」。模型可能先選擇搜尋和讀取，工具返回程式碼及測試入口。模型再提出修改請求。若當前許可權允許，工具實際改檔案；若需要人工決定，先顯示待確認操作。使用者拒絕時，該呼叫不會產生檔案變更，接下來可交付分析或等待指示。

檔案修改後，模型可能發起測試，工具回傳結果。測試失敗時，可以讀錯誤、修正後再執行。最後說明改了哪些檔案、實際執行了哪些檢查、結果如何。檢視檔案差異和測試輸出，就能把提出呼叫、工具執行以及任務驗收分別核對。具體工具順序由任務和中間反饋決定。

## 會話恢復、檔案回退有什麼區別？

本地終端會話可儲存訊息、工具呼叫與結果，恢復會話會接回已有互動。本輪模型輸入仍受上下文視窗限制，長會話可能壓縮，並按需讀取資料。檔案檢查點負責恢復已跟蹤的檔案改動，對外部系統已發生的動作沒有回退效果。許可權、持續規則與待完成操作也要看當前配置和實際工作區。驗收時，可以分別核當前差異、測試輸出以及會話裡的工具記錄。

## 對應教程

- [《AI 智慧體從 0 到 1》第 21 章 · Agent 智慧體](https://github.com/didilili/ai-agents-from-zero/blob/96e115d510c76cec7e22598fe6f0449e99b344fd/21-Agent%E6%99%BA%E8%83%BD%E4%BD%93.md)：§4 用通用 Agent 講模型與工具迴圈，§4.5 講如何觀察執行過程。Claude Code 的具體許可權和恢復語義按其產品文件核對。

## 參考資料

- 國內：[shareAI-lab：Learn Claude Code](https://github.com/shareAI-lab/learn-claude-code/blob/main/README-zh.md)：採用「核心模式」教學實現的工具呼叫與結果關聯理解迴圈。倉庫用於教學。
- 國內：[qhchen96：Claude Code 2.1.314 圖解講義](https://qhchen96.github.io/posts/2026/10/31/p20-claude-code-original/)：用作者固定版本實操講義對照工作材料、會話記錄、檔案檢查點和 Git 的用途。
- 國內：[Qwen 團隊：Claude Code 中讀取影片和 PDF 的案例](https://qwenlm.github.io/qwen-mm-plugins-hub/cases/core/case-core-cc-basic-use/index.html)：對照該配置下的實際工具請求、依賴缺失結果與後續改用另一工具，理解反饋如何改變下一步。
- 國內：[騰訊雲開發者社群：OMC 工作流實戰](https://developer.cloud.tencent.com/article/2672199?from=15425&frompage=seopage)：參考第三方擴充套件監聽會話和執行事件的示例，理解 Hook 怎樣接入已有過程。
- 國外：[Anthropic：How Claude Code works](https://code.claude.com/docs/en/how-claude-code-works)：核產品迴圈、執行環境、工具、許可權、會話和檢查點的公開行為。
- 國外：[Borowiecki：Claude Code Complete User Handbook](https://arxiv.org/html/2608.26742)：用完成報告的實操練習和許可權章節對照審批、實際改動、測試證據及恢復邊界。

---

## [Q-2029] Agent 專案使用了什麼框架？

- **難度**：進階 ｜ **題型**：專案深挖 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-2029
- **考點聚焦**：框架分工與選擇依據。報實際框架版本與模型/工具/狀態分工，用一請求標它提供與自己補的部分，再解釋選擇。

## 核心回答

下面以**企業研搜助手**為參考示例：它把公開網路資訊、內部業務資料和私有文件結合起來，回答研究問題，並按需生成 `Markdown` 或 `PDF`。後端使用 `Python`，Agent 主要由 **`DeepAgents`** 組織，同時複用 `LangChain` 和 `LangGraph` 的基礎能力。

- **`DeepAgents`**：透過 `create_deep_agent` 組裝主 Agent、三個自定義業務專家和工具。主 Agent 理解任務、選擇專家、彙總結果並生成檔案；專家分別查詢網路、資料庫和內部知識庫。
- **`LangChain`**：統一模型接入和工具介面，把搜尋、`SQL`、知識庫等業務函式交給 Agent 呼叫。
- **`LangGraph`**：作為底層執行時承接圖狀態、流式執行和檢查點。專案透過 `thread_id` 關聯會話，當前檢查點使用程序內的 `InMemorySaver`。
- **`FastAPI`**：承接任務提交、上傳下載和取消介面，後臺非同步執行 Agent，透過 `WebSocket` 推送進度和結果。

資料側，`Tavily` 提供公開搜尋，`MySQL` 儲存結構化業務資料，`RAGFlow` 提供內部文件問答。選擇這套組合，是因為任務需要按資訊來源動態委派並交付報告；業務工具、會話目錄和前端事件由專案程式碼接入，通用工具迴圈與專家委派複用框架。

## 展開說明

### 1. 說清各層實際用了什麼

這個實現直接呼叫的是 `create_deep_agent`，註冊模型、主提示詞、檔案工具、專家配置和檢查點；底層圖執行由框架組合提供。因此可以說“用 `DeepAgents` 構建，底層依賴 `LangChain` 和 `LangGraph`”，再分別說明各層實際承擔的職責。

`LangChain` 的模型初始化介面建立專案統一使用的模型物件；工具裝飾器把業務函式的名稱、引數和說明暴露給 Agent。模型決定發起什麼呼叫，實際訪問網路、執行 `SQL` 或請求 `RAGFlow` 的仍是 `Python` 工具程式碼。模型透過 OpenAI 相容介面接入，具體模型名由環境配置決定。

`LangGraph` 承接執行狀態和訊息流。專案傳入 `thread_id`，把同一會話關聯到檢查點，並使用 `astream` 消費執行過程。這裡配置的是 `InMemorySaver`，可支援程序執行期間的會話狀態，但沒有因此獲得跨重啟的持久恢復能力。

### 2. 用一個請求串起框架和業務程式碼

例如使用者要求：“讀取上傳材料，結合內部藥品銷售資料和知識庫說明，生成一份 `PDF` 報告。”參考實現的處理鏈路是：

1. `FastAPI` 接收任務，建立後臺協程並返回會話標識。執行入口為該會話準備工作目錄，將上傳檔案複製到工作目錄，並向 Agent 提供檔案列表。
2. 主 Agent 先透過檔案工具讀取材料，再按需要透過框架的 `task` 工具委派業務專家。資料庫專家掌握列出表、檢視樣例和執行 `SQL` 的工具；知識庫專家先查詢可用 `RAGFlow` 助手，再向匹配的助手提問。只有需要公開資訊時才呼叫網路專家。
3. 專家結果回到主 Agent。主 Agent 組織報告內容，呼叫 `Markdown` 生成工具，再轉換為 `PDF`。附件讀取和最終檔案交付由主 Agent 自己的工具完成。
4. 應用消費流式執行結果，把工具呼叫、專家呼叫和最終回答轉成前端事件；產物儲存在對應會話目錄，透過檔案介面提供檢視和下載。

這裡，框架負責組織模型與工具的互動及委派；業務程式碼負責具體資料訪問、目錄處理、介面和事件推送。兩者連線起來，才形成從使用者請求到可下載報告的完整流程。

### 3. 為什麼這樣選，還有什麼需要自己補

研搜任務所需的資訊來源和補查順序可能隨返回結果變化，主 Agent 加專家工具的組織方式比較貼合這種需求。`DeepAgents` 提供已有的執行與委派方式，可以減少自行維護通用迴圈的工作；`LangChain` 的模型和工具介面便於接入業務函式，`LangGraph` 提供相應執行能力。

這並不意味著每個業務步驟都應交給模型決定。確定的檔案轉換、路徑解析和事件封裝，仍適合用普通程式碼實現。資料許可權、查詢約束、外部呼叫超時和業務冪等，也需要在應用或工具層落實。比如能呼叫 `SQL` 工具，只說明已經打通查詢能力，不能據此認為已經具備完整的只讀許可權控制。

如果任務變成固定的“校驗輸入、查詢資料、生成報告”，可以考慮普通函式或顯式工作流；如果需要精確控制分支、暫停和恢復，也可以直接用 `LangGraph` 編排。替代方案應比較同一條業務鏈路需要補齊的工具迴圈、狀態、錯誤處理和事件介面，不能只比較入口程式碼有多少行。

## 常見追問

### 你在專案裡具體負責什麼？

可以接著說明自己承擔的模組及輸入輸出。例如，如果負責業務工具接入，就講如何把查詢需求轉成工具引數、訪問資料、處理異常並返回結構化結果；如果負責執行與前端聯調，就講會話如何關聯後臺任務、進度事件和最終檔案。再選一個實際遇到的問題展開，職責就會比“用了某個框架”更清楚。

### 已有 LangGraph，為什麼還用 DeepAgents？

`LangGraph` 可以更直接地描述狀態、節點和分支；`DeepAgents` 在其上提供適合較長任務的 Agent 組織方式。這個參考專案主要複用高層主從委派，再接入業務工具，減少手寫執行迴圈。如果高層控制方式與業務不匹配，可以下沉到顯式圖或自定義節點，按模組調整。

### 使用框架是否就支援任務恢復和取消？

要看實際接法。參考程式碼能取消後臺 `asyncio.Task`，但第三方同步阻塞呼叫可能要等返回後才結束；檢查點又採用記憶體實現，程序重啟後狀態不會保留。若需要持久恢復，還要配置相應儲存，並處理恢復時可能重複執行的外部操作。

## 對應教程

- [深度研搜：專案總覽與工程初始化](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/%E5%AE%9E%E6%88%98%E9%A1%B9%E7%9B%AE-%E6%B7%B1%E5%BA%A6%E7%A0%94%E6%90%9C/8-%E9%A1%B9%E7%9B%AE%E6%80%BB%E8%A7%88%E4%B8%8E%E5%B7%A5%E7%A8%8B%E5%88%9D%E5%A7%8B%E5%8C%96.md)：先看使用者任務、三個資訊來源專家和技術分工，建立完整專案用途，再進入具體框架介面。
- [DeepAgents 基礎與核心概念](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/%E5%AE%9E%E6%88%98%E9%A1%B9%E7%9B%AE-%E6%B7%B1%E5%BA%A6%E7%A0%94%E6%90%9C/1-DeepAgents%E5%9F%BA%E7%A1%80%E4%B8%8E%E6%A0%B8%E5%BF%83%E6%A6%82%E5%BF%B5.md)：理解 DeepAgents、LangChain 與 LangGraph 的層次，以及規劃、工具和專家委派適合解決什麼任務。
- [深度研搜配套原始碼：主智慧體與非同步執行](https://github.com/didilili/deepsearch-agents/blob/075a5337d855192f8a14543fcbd3b71d7060ce2c/app/agent/main_agent.py)：檢視 `create_deep_agent` 的實際註冊項，以及會話目錄、`thread_id` 和 `astream` 如何連線執行過程。
- [深度研搜配套原始碼：FastAPI 介面層](https://github.com/didilili/deepsearch-agents/blob/075a5337d855192f8a14543fcbd3b71d7060ce2c/app/api/server.py)：檢視 HTTP 任務提交、後臺協程、取消介面與 WebSocket 事件的職責，理解框架之外的應用閉環。

## 參考資料

- 國內：[JavaGuide：AI 應用架構設計](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/system-design/ai-application-architecture.md)：採用業務編排、模型接入與工具執行的分工，說明正文中應用自建介面和框架基礎機制的邊界。
- 國內：[Datawhale：第六章 框架開發實踐](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter6/%E7%AC%AC%E5%85%AD%E7%AB%A0%20%E6%A1%86%E6%9E%B6%E5%BC%80%E5%8F%91%E5%AE%9E%E8%B7%B5.md)：依據模型、工具、狀態與圖編排的層次，說明正文中專案複用框架的範圍和控制粒度。
- 國內：[WeThinkIn：企業級 Agent 平臺與產品落地高頻考點](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/07_%E4%BC%81%E4%B8%9A%E7%BA%A7Agent%E5%B9%B3%E5%8F%B0%E4%B8%8E%E4%BA%A7%E5%93%81%E8%90%BD%E5%9C%B0%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：參考框架選型中工具生態、長任務、部署和維護能力的判斷條件，把框架名稱與專案需求聯絡起來。
- 國外：[LangChain：Deep Agents overview](https://docs.langchain.com/oss/python/deepagents/overview)：依據 DeepAgents 與 LangChain、LangGraph 的關係及工具、子 Agent 組合方式，說明正文中的框架分層；實際啟用能力以專案配置為準。
- 國外：[LangChain：Graph API overview](https://docs.langchain.com/oss/python/langgraph/graph-api)：依據狀態、節點與重新執行機制，說明正文中圖執行時的職責及恢復後業務操作仍需冪等的原因。

---

## [Q-3287] 展示 Pi 的自定義 Extension 配置。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-3287
- **考點聚焦**：擴充套件入口、註冊與執行驗證。展示實際Extension入口、註冊的命令或工具與配置檔案，用最小觸發任務說明如何載入和生效；具體API以所用Pi版本為準。

## Pi（TypeScript）

### 核心回答

可以用一個 `/inspect` 擴充套件展示完整配置：預設匯出函式接收 `ExtensionAPI`，註冊命令切換檢查工具集，再註冊 `context` 事件處理器，為當輪模型輸入補一條階段說明。下面示例採用 `@earendil-works/pi-coding-agent 1.4.0` 的介面，`/inspect off` 會恢復進入前的工具集合。[擴充套件入口與載入方式](https://github.com/earendil-works/pi/blob/58c0b02ce552adab76014e7ed712ab7981359aa8/packages/coding-agent/docs/extensions.md#L13)。

### 最小擴充套件檔案

將檔案儲存為專案中的 `.pi/extensions/inspect.ts`：

```typescript
import type { UserMessage } from "@earendil-works/pi-ai";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function inspectExtension(pi: ExtensionAPI) {
  let previousTools: string[] | undefined;
  const upgradeTask = {
    targetVersion: "3.0（示例）",
    compatibility: "保留旧接口入口；列出必须修改的调用点"
  };

  pi.registerCommand("inspect", {
    description: "切换检查阶段；/inspect off 恢复原工具集",
    handler: async (args, ctx) => {
      if (args.trim() === "off") {
        if (previousTools) pi.setActiveTools(previousTools);
        previousTools = undefined;
        ctx.ui.notify("已退出检查阶段", "info");
        return;
      }
      previousTools ??= pi.getActiveTools();
      const available = new Set(pi.getAllTools().map((tool) => tool.name));
      pi.setActiveTools(["read", "grep", "find", "ls"].filter((name) => available.has(name)));
      ctx.ui.notify(`检查工具：${pi.getActiveTools().join(", ")}`, "info");
    }
  });

  pi.on("context", (event) => {
    if (!previousTools) return;
    const notice: UserMessage = {
      role: "user",
      content: `[inspect 阶段说明] 目标 SDK 版本：${upgradeTask.targetVersion}；兼容约束：${upgradeTask.compatibility}。当前只检查代码并提出建议，不修改文件或执行命令。`,
      timestamp: Date.now()
    };
    const messages = [...event.messages];
    const at = messages.at(-1)?.role === "user" ? messages.length - 1 : messages.length;
    messages.splice(at, 0, notice);
    return { messages };
  });
}
```

這裡用了三個具體入口：

- `registerCommand()` 註冊 `/inspect`，命令回撥儲存原工具集合，再選取已註冊的 `read`、`grep`、`find`、`ls`；重複開啟不會覆蓋最初儲存的集合。
- `setActiveTools()` 改變向模型宣告的活動工具；`getAllTools()` 用於排除當前環境中不存在的工具名。它切換的是工具集合，不是重新註冊工具。
- `on("context", ...)` 在模型請求前返回新的訊息列表，把明確標識的階段說明放在最後一條使用者問題之前。原歷史陣列沒有被改寫，當前問題也仍在末尾。[API 與事件型別](https://github.com/earendil-works/pi/blob/58c0b02ce552adab76014e7ed712ab7981359aa8/packages/coding-agent/src/core/extensions/types.ts#L1625)、[context 事件執行](https://github.com/earendil-works/pi/blob/58c0b02ce552adab76014e7ed712ab7981359aa8/packages/coding-agent/src/core/extensions/runner.ts#L1305)。

`context` 處理的是不含系統訊息的對話列表，執行器會恢復系統提示和工具狀態；示例沒有呼叫持久化訊息 API，只為當輪輸入補充說明。`previousTools` 是擴充套件例項內狀態，若要支援重新載入和會話分支切換，需要另行儲存並恢復這份狀態。

`upgradeTask` 用示例值展示目標版本和相容約束怎樣進入當輪訊息；業務接入時應從當前升級任務裝載這些欄位，切換任務或遷移分支後重新繫結，避免沿用上個任務的約束。階段訊息只補充模型輸入，程式碼是否相容仍由實際呼叫點和測試結果判斷。

### 怎樣載入和觸發

專案擴充套件在授予專案信任後載入；開發時也可以顯式指定檔案：

```bash
pi --extension ./.pi/extensions/inspect.ts
```

不需要為這個本地 `TypeScript` 檔案單獨打包。修改檔案後，可在互動會話中執行 `/reload` 重新載入。[專案擴充套件目錄](https://github.com/earendil-works/pi/blob/58c0b02ce552adab76014e7ed712ab7981359aa8/packages/coding-agent/docs/configuration.md#L25)。

驗證時可按三個觀察點檢查：

1. 輸入 `/inspect`，介面應顯示本環境可用的檢查工具名；命令本身不需要發起模型請求。
2. 觸發一次 `context` 事件時，返回列表增加一條階段說明，原問題保持末尾，傳入的歷史列表保持原樣。可以先用模擬事件檢查，不必呼叫模型。
3. 再次輸入 `/inspect` 後執行 `/inspect off`，應恢復第一次進入前的工具集合；退出後 `context` 鉤子不再增加說明。

單檔案轉譯只能檢查可轉譯性，模擬 API 能檢查命令與事件邏輯；完整依賴型別檢查、真實載入和模型行為需要分別驗證。`import type` 在轉譯後會被移除，不會成為執行時模組匯入。

### 工具集合與執行許可權的區別

這個示例定製了模型看到的工具和當前任務階段，並不提供作業系統沙箱。該版本的 `codemode`、`deferred` 工具即使不在活動集合中，仍可能由 codemode 指令碼呼叫；需要約束真實動作時，還應按工具呼叫入口和執行環境設定相應策略。[工具暴露與活動集合](https://github.com/earendil-works/pi/blob/58c0b02ce552adab76014e7ed712ab7981359aa8/packages/coding-agent/src/core/extensions/types.ts#L500)。

### 參考資料

- 國內：[JavaGuide：Harness Engineering](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/agent/harness-engineering.md)：參考工具和鉤子由執行系統提供的分工，將階段說明與真正改變工具集合的程式碼分開。
- 國內：[zero2Agent：工具管理](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/02-tool-management/index.md)：參考按任務階段選擇本輪工具定義，解釋註冊工具與啟用工具的區別。
- 國內：[Spring AI Alibaba：Hooks 和 Interceptors](https://java2ai.com/en/docs/frameworks/agent-framework/tutorials/hooks/)：參考在模型呼叫前透過鉤子調整上下文的組織；示例介面採用 `Pi` 自身的事件 API。
- 國內：[WeThinkIn：Agent Harness 工程](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/08_Agent_Harness_Engineering%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：參考任務動作、執行環境和預期結果分別定義，為工具集合、訊息變化與退出恢復設定獨立觀察點。
- 國外：[TypeScript：Modules Reference](https://www.typescriptlang.org/docs/handbook/modules/reference.html#type-only-imports-and-exports)：依據型別匯入被擦除的規則，說明示例的介面型別與執行時模組載入不同。
- 國外：[TypeScript：isolatedModules](https://www.typescriptlang.org/tsconfig/isolatedModules.html)：依據單檔案轉譯的限制，區分轉譯檢查、完整型別檢查與實際執行驗證。

---

## [Q-0862] LangGraph 的核心機制、作用與優缺點是什麼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-0862
- **考點聚焦**：圖狀態、控制流與恢復機制。State 載資料，Node 處理，Edge 控流，Reducer 合併，Checkpoint 恢復，代價是圖契約維護。

## 核心回答

`LangGraph` 是面向**有狀態、多步驟任務的編排框架與執行時**。它把流程表示成圖：`State` 儲存當前資料，`Node` 讀取狀態並執行模型、工具或普通程式碼，`Edge` 決定下一步，`Reducer` 定義各欄位怎樣合併更新。定義後編譯成可執行圖，執行時推進分支、迴圈和並行步驟。

它的價值是把任務進度和控制流顯式化，並能結合檢查點、人工中斷、流式輸出和子圖支援較長流程。比如“分析銷量並形成報告”，可以明確哪些條件不足要澄清、哪些資料可以並行獲取、哪些結果到齊後才彙總。

優點是流程可控、狀態與失敗位置較容易定位，適合分支多、需要暫停恢復的任務。代價是要維護狀態 Schema、合併與路由規則、檢查點及版本相容；節點重跑時的業務冪等也需要應用處理。簡單線性呼叫未必需要引入這層抽象，`LangGraph` 也不會自動提高模型判斷或工具結果的正確性。

## 展開說明

### 1. 核心機制是圖結構與狀態更新共同工作

**`State`** 是當前執行資料的契約，可以包含請求、已確認條件、訊息、工具結果和重試次數。**`Node`** 是執行函式，通常返回本次更新的欄位；它可以呼叫模型、查詢資料或做確定性校驗，不要求每個節點都是一個 Agent。**`Edge`** 負責順序轉移或按狀態選擇分支，也可以形成迴圈。

同一個欄位怎樣更新由 `Reducer` 決定：預設更新通常覆蓋舊值，累積列表可以配置相應合併函式。並行節點若都寫同一個欄位，必須設計適當的合併規則或分開結果槽；不能指望把兩個賦值自動拼成正確答案。訊息合併和業務結論合併也不是同一件事，最終口徑仍需應用校驗。

構建時可以用 `StateGraph` 定義狀態、加入節點和邊，再 `compile`。編譯進行基礎結構檢查並配置執行引數，不驗證每個業務判斷。`TypedDict` 表達欄位型別也不等於每份模型輸出都會自動透過完整的執行時或業務校驗。

執行演算法按離散的 **`super-step`** 推進：本輪被排程的節點執行並提交更新，後續步驟根據狀態繼續。可以並行執行的節點屬於同一輪排程；是否真正並行以及怎樣等待依賴，取決於圖的連線和呼叫方式，不能僅從使用 `astream` 推斷所有任務都並行了。

### 2. 動態決策怎樣放進圖裡

圖可以固定關鍵步驟，同時讓某些節點由模型判斷下一步。比如意圖節點輸出已登記的分類，條件邊據此選擇資料查詢或文件檢索；結果不足時進入補查，完成或到達預算時結束。

如果需要同時更新狀態和選擇後續節點，可以在節點返回 `Command`；執行時才知道子任務數量時，可以透過 `Send` 為不同輸入分派同類節點。它們表達的是動態控制與分派，目標、允許的路徑和結果契約仍由開發者設計。

研搜參考專案透過 Deep Agents 使用 `LangGraph` 執行時，在主 Agent 入口配置檢查點、`thread_id` 和流式執行，模型選擇業務專家及工具。若業務需要更明確地控制澄清、查詢、驗證與交付順序，也可以進一步把這些階段建成顯式節點和條件邊。

### 3. 主要優點對應哪些需求

- **控制流清楚**：條件、迴圈、依賴和終止可以落到程式碼與狀態，便於表達需要穩定順序的業務步驟。
- **狀態便於檢查和複用**：中間結果、錯誤和下一步可以明確讀取，除錯時能定位到具體節點，而不只看到一大段最終對話。
- **支援較長任務**：配置合適的 `checkpointer` 和穩定執行緒標識後，可儲存進度，結合中斷等待使用者輸入，再按框架契約恢復；子圖也能封裝可複用流程。
- **易於接入過程輸出**：可以輸出節點更新、模型訊息或自定義事件，再由應用對接前端和監控，讓使用者看到任務進展。

這些能力對複雜任務有幫助，但需按業務配置。例如需要程序重啟後恢復，就要使用持久化檢查點後端；研搜當前的 `InMemorySaver` 用於同一程序內儲存上下文。

### 4. 主要代價與限制

首先是狀態和路由維護成本。欄位越來越多、`Reducer` 選擇不當、靜態邊和動態路由混用，都可能導致重複執行或錯誤歸併。圖能展示控制結構，但不會自動把業務拆成合理節點；一個節點包攬全部邏輯時，仍然很難除錯。

其次是持久化與恢復的成本。檢查點會帶來序列化、儲存和 I/O 開銷，大物件和不斷增長的訊息歷史需要管理；具體持久化方式也影響崩潰時能保留多少進度。升級狀態、工具和節點實現時，還應驗證歷史任務能否繼續。

再次是外部副作用。恢復可能從節點開頭重跑，檢查點不能讓遠端資料庫提交或郵件傳送自動回滾。寫操作需要業務冪等、回執核對和適當補償，超時也不表示外部動作一定沒發生。詳細恢復設計可看[中斷後如何繼續任務](/question/q-0965/)。

最後是能力邊界。流程控制解決的是怎樣執行和儲存進度；模型是否理解問題、檢索證據是否可靠、業務許可權是否正確，仍由模型、資料、工具和應用設計共同決定。選型時應結合任務質量、開發維護成本和延遲評測，不能單憑“支援圖和檢查點”判斷一定值得使用。

## 常見追問

### LangGraph 和 LangChain 是替代關係嗎？

可以組合。`LangChain` 提供模型、工具和 Agent 等較高層介面，`LangGraph` 提供有狀態圖執行能力；`LangChain` 的 Agent 也可以使用 `LangGraph` 執行時。需要更多控制時，可以直接設計圖或將已有 Agent 放進圖節點，具體取決於業務需要。

### 框架裡的 Agent 怎麼“自由發揮”？

通常是模型在某個節點內根據狀態選擇工具、提出子目標或給出路由結果，隨後執行時按合法動作和路徑執行。動態決策發生在應用定義的能力範圍內，圖仍控制關鍵檢查、狀態更新和退出條件。

### 什麼時候不用 LangGraph？

如果流程只有少量固定呼叫，沒有複雜分支、共享狀態或暫停恢復需求，普通函式或輕量工作流可能更直接。可以先實現清楚的節點輸入輸出，等控制與恢復需求增加時再決定是否引入圖執行時。

## 對應教程

- [LangGraph API：圖與狀態](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/23-LangGraphAPI%EF%BC%9A%E5%9B%BE%E4%B8%8E%E7%8A%B6%E6%80%81.md)：閱讀 State Schema 與 Reducer，理解節點更新如何形成下一步可讀取的狀態。
- [LangGraph API：節點、邊與進階](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/24-LangGraphAPI%EF%BC%9A%E8%8A%82%E7%82%B9%E3%80%81%E8%BE%B9%E4%B8%8E%E8%BF%9B%E9%98%B6.md)：閱讀節點、條件邊與迴圈，將任務分支和終止條件表達成可執行控制流。
- [LangGraph 高階特性](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/25-LangGraph%E9%AB%98%E7%BA%A7%E7%89%B9%E6%80%A7.md)：繼續學習檢查點、執行緒標識和中斷恢復，結合節點重跑語義理解框架能力的使用條件。
- [研搜配套原始碼：主 Agent 執行入口](https://github.com/didilili/deepsearch-agents/blob/075a5337d855192f8a14543fcbd3b71d7060ce2c/app/agent/main_agent.py)：對照 Deep Agents、checkpointer、`thread_id` 與流式事件的實際分工，理解高層 Agent 介面怎樣使用底層圖執行時。

## 參考資料

- 國內：[JavaGuide：Workflow、Graph 與 Loop](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/agent/workflow-graph-loop.md)：依據狀態覆蓋合併、迴圈退出與失敗處理，說明正文中圖結構之外仍需維護的工程規則。
- 國內：[Datawhale：LangGraph 框架實踐](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter6/%E7%AC%AC%E5%85%AD%E7%AB%A0%20%E6%A1%86%E6%9E%B6%E5%BC%80%E5%8F%91%E5%AE%9E%E8%B7%B5.md)：採用 State、Node 與 Edge 的配合，說明正文中節點執行、資料交接和條件流轉的機制。
- 國內：[WeThinkIn：LangGraph 與 Agent Runtime 分工](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/03_Agent%E8%AE%BE%E8%AE%A1%E6%A8%A1%E5%BC%8F%E4%B8%8E%E5%B7%A5%E4%BD%9C%E6%B5%81%E7%BC%96%E6%8E%92%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：依據意圖、檢索、確認、恢復與執行時的分工，說明正文中框架職責及業務工具、驗收的接入位置。
- 國外：[LangChain：Graph API 概覽](https://docs.langchain.com/oss/python/langgraph/graph-api)：依據圖編譯、Reducer、super-step、條件邊、`Send` 與 `Command`，說明正文中動態執行如何遵守狀態規則。
- 國外：[LangChain：Checkpointers](https://docs.langchain.com/oss/python/langgraph/checkpointers)：依據檢查點粒度、執行緒狀態與儲存方式，說明正文中恢復能力的配置條件和儲存成本。

---

## [Q-0215] LangChain 和 LangGraph 分別是什麼，有什麼區別，適合哪些需求？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-0215
- **考點聚焦**：元件複用與顯式狀態編排。LangChain 提供模型、工具和檢索元件與高層 Agent，LangGraph 顯式編排狀態和轉移；按控制與恢復需求組合使用。

## 核心回答

**`LangChain` 側重用元件和高層 Agent 架構構建應用，`LangGraph` 側重顯式控制有狀態流程的執行。** 兩者可以一起使用，不能簡單理解為“`LangChain` 只能順序執行，`LangGraph` 才能做 Agent”。

- **`LangChain`** 提供模型、訊息、工具和檢索等整合，以及可透過中介軟體定製的 Agent 封裝，適合快速連線模型與業務能力、構建常見工具呼叫 Agent。
- **`LangGraph`** 是較底層的編排框架與執行時。開發者定義狀態、節點及流轉規則，組織分支、迴圈、並行和暫停恢復，適合需要精細控制執行路徑與狀態生命週期的任務。
- **當前 `LangChain` 的 Agent 建立在 `LangGraph` 之上**，也能使用持久化、流式輸出和人工介入等能力；直接寫 `LangGraph`，主要是為了進一步掌控流程結構，而不是獲得前者完全沒有的功能。

例如普通知識問答，可以先用模型、檢索器和提示片語成清楚的處理流程；標準工具呼叫助手，可以從 `LangChain` Agent 開始。若問數系統要顯式安排檢索、`SQL` 生成、校驗、有限糾錯和人工處理分支，直接用 `LangGraph` 更容易表達這些控制規則，節點裡仍可複用 `LangChain` 元件。

## 區別主要在控制粒度

`LangChain` 幫助解決“模型和應用能力怎樣接起來”。統一的模型與訊息介面減少不同供應商接入方式的差異，工具介面把業務函式交給 Agent 使用，檢索元件用於獲取外部資料。高層 Agent 則提供模型與工具反覆互動的常見執行結構，並透過中介軟體定製模型呼叫、工具處理等行為。

`LangGraph` 幫助解決“任務執行到哪一步、接下來怎樣走、狀態怎樣延續”。以 `Graph API` 為例：

- **State** 儲存流程需要的資料，例如使用者問題、候選資料、`SQL`、校驗結果和糾錯次數。
- **Node** 執行某項操作，讀取必要狀態並返回更新，可以是普通程式碼、模型呼叫、檢索器或一個完整 Agent。
- **Edge 與路由規則**決定下一步執行哪些節點，既可以按固定順序，也可以根據狀態選擇分支或回到前一步。
- **執行時**負責排程這些步驟，並提供狀態持久化、流式事件和中斷恢復等基礎能力；具體儲存哪些資訊、何時結束，仍由應用設計。

下圖按層次概括兩種構建入口及其共同執行基礎，箭頭表示依賴關係。應用也可以組合使用兩種入口，節點內仍能複用模型和工具元件。

```mermaid
flowchart TD
    APP[业务应用] --> ENTRY[两种编排入口<br/>LangChain 高层 Agent<br/>自定义 LangGraph 图]
    ENTRY --> RUNTIME[LangGraph 运行时<br/>状态、持久化与流式<br/>暂停与恢复]
```

因此，使用 `LangGraph` 後仍然可以需要 `LangChain` 的元件；也可以在節點中直接呼叫供應商 SDK 或普通函式，`LangGraph` 不要求應用一定採用 `LangChain` 的高層介面。

## 根據流程複雜度選擇

**單次呼叫或少量固定步驟**，先考慮普通函式或輕量元件組合。例如檢索後生成答案，流程和錯誤處理都很簡單時，顯式建圖可能增加狀態和節點維護工作。`LCEL` 等元件組合也不只支援順序執行，不能把一段 `prompt | model | parser` 示例當作 `LangChain` 的全部能力。

**標準模型—工具迴圈**，`LangChain` 的高層 Agent 通常是合適起點。需要換模型、增加工具、設定工具策略、接入會話狀態或人工稽核時，先判斷現有配置與中介軟體能否滿足，而不是因為出現“迴圈”或“持久化”就立即重寫整張圖。

**業務自己決定關鍵流轉**，更適合直接使用 `LangGraph`。例如問數流程要求先準備後設資料，再生成 `SQL`；校驗失敗只允許在預算內糾錯；某類異常轉人工；多個召回分支需要匯合後繼續。這時顯式狀態和邊讓約束的位置更清楚，也便於單獨檢查某個節點或分支。

**固定步驟與自主決策混合**，可以把兩者組合起來：外層用 `LangGraph` 安排查詢、核驗和提交，某個資料調研節點內部呼叫 `LangChain` Agent，由模型自行選擇搜尋工具。這樣把模型的靈活性限制在需要它的環節，不必讓所有步驟都由模型決定。

## 採用 LangGraph 後，還要自己設計什麼？

圖結構讓流程更容易控制，但不能自動保證每個節點的業務結果正確。還需定義狀態欄位與更新規則、異常分支、迴圈次數和停止條件，並透過任務驗收檢查結果。並行節點寫同一欄位時，也要安排合併語義，避免互相覆蓋或產生更新衝突。

要支援故障後繼續執行，還需接入合適的持久化後端，正確劃分會話或任務標識，並考慮節點恢復時可能重新執行。建立訂單等外部動作需要冪等或狀態核對，儲存檢查點本身不等於外部操作絕不會重複。

這些額外設計是控制力的代價。選型時可以說明具體收益：哪些分支原來難以維護，哪些任務需要等待人工後繼續，哪些中間結果需要恢復。僅以“`LangGraph` 更先進”或“多 Agent 就要用圖”作為理由，解釋不了為什麼它適合當前需求。

## 追問：有了 LangGraph，可以完全不用 LangChain 嗎？

可以。`LangGraph` 可以獨立編排普通函式和模型 SDK；如果已有統一模型、工具和檢索封裝，不一定需要再引入一層元件。但兩者經常搭配，是因為 `LangChain` 提供整合與高層 Agent，`LangGraph` 提供更細的狀態和控制流。決定是否保留某個元件，應看它是否減少實現和維護成本，而不是根據兩個框架的名稱做互斥選擇。

## 對應教程

- [第 22 章：LangGraph 概述與快速入門](https://github.com/didilili/ai-agents-from-zero/blob/main/22-LangGraph%E6%A6%82%E8%BF%B0%E4%B8%8E%E5%BF%AB%E9%80%9F%E5%85%A5%E9%97%A8.md)：§1.1～§1.5 講解圖、狀態、與 LangChain 的關係及適用場景；§1.3 已說明當前高層 Agent 與 LangGraph 的關係。
- [第 25 章：LangGraph 高階特性](https://github.com/didilili/ai-agents-from-zero/blob/main/25-LangGraph%E9%AB%98%E7%BA%A7%E7%89%B9%E6%80%A7.md)：流式、檢查點和人工中斷部分，幫助把“需要更細控制”落到具體執行需求，並理解恢復執行的條件。

## 參考資料

- 國內：[zero2Agent：LangChain：最流行的 LLM 框架](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-survey/09-langchain/index.md)：借鑑元件組合、並行呼叫與 RAG 的實現，說明正文中 LangChain 的整合職責及其不侷限於順序執行；文中舊 Agent API 與當前官方介面分別看待。
- 國內：[JavaGuide：AI 工作流中的 Workflow、Graph 與 Loop](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/agent/workflow-graph-loop.md)：依據 Node、Edge、State 與迴圈終止條件，解釋正文中如何把業務流程組織成可檢查的執行結構；Java 框架介面與 LangGraph 介面分別對應各自實現。
- 國內：[Datawhale：第六章 框架開發實踐](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter6/%E7%AC%AC%E5%85%AD%E7%AB%A0%20%E6%A1%86%E6%9E%B6%E5%BC%80%E5%8F%91%E5%AE%9E%E8%B7%B5.md)：借鑑 §6.5 對狀態、節點、條件邊及實現代價的說明，解釋正文中顯式編排的工作方式和簡單任務增加這層結構的成本。
- 國外：[LangChain：LangChain overview](https://docs.langchain.com/oss/python/langchain/overview)：當前 Agent 封裝、模型介面和“Built on top of LangGraph”部分，說明 LangChain 的高層職責及其與底層執行時的關係。
- 國外：[LangChain：LangGraph overview](https://docs.langchain.com/oss/python/langgraph/overview)：依據低層編排、固定邏輯與模型決策混合及獨立執行能力，說明正文中直接使用 LangGraph 獲得的控制粒度。

---

## [Q-0118] 不依賴開源 Agent 框架時，需要自行實現哪些邏輯？

- **難度**：進階 ｜ **題型**：系統設計 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-0118
- **考點聚焦**：自建執行迴圈與狀態管理。自行實現上下文適配、模型—工具迴圈、工具校驗執行、狀態持久化及預算和終止控制，並留可回放軌跡。

## 核心回答

不使用開源 Agent 框架，需要自己承擔的是**把模型決策轉成可持續執行、可檢查的任務流程**，不只是封裝一次模型 API。

至少要實現五項職責：

1. **模型與上下文適配**：組織指令、歷史、任務狀態和工具定義，解析模型響應及終止狀態。
2. **執行迴圈**：根據響應決定呼叫工具、繼續推理、等待輸入或結束，並控制輪次、時間和成本。
3. **工具執行時**：註冊工具，校驗引數和許可權，執行呼叫，把成功或失敗結果按呼叫 ID 回填。
4. **狀態與恢復**：區分會話和任務，儲存進度，處理超時、取消、重試，以及外部動作重複執行的問題。
5. **驗證與觀測**：檢查輸出及實際結果，記錄關鍵呼叫、狀態變化、耗時和失敗原因，便於除錯與迴歸。

可以繼續使用模型 SDK、資料庫和現成校驗庫；不依賴 Agent 框架，不代表所有基礎設施都要重寫。RAG、長期記憶和多 Agent 編排則按業務需要增加。

## 展開說明

### 1. 先把模型呼叫與工具反饋連成迴圈

每輪從當前狀態構造模型輸入，包括有效指令、使用者目標、必要歷史及可用工具。呼叫結束後，儲存模型的公開回復和結構化工具請求，再判斷下一步。

如果有工具請求，就進入工具執行階段；結果回填後，重新組織上下文呼叫模型。如果模型給出最終輸出，則檢查是否滿足任務要求。拒絕、輸出截斷、協議異常和呼叫失敗應分別處理，不能把“這次沒有工具呼叫”一律當成任務成功。

模型適配層還需處理不同介面的響應結構、流式事件和結束原因。流式工具引數應組裝完整後再校驗執行；供應商要求保留的協議狀態也應正確傳遞，不依賴模型必須公開完整思維過程。

### 2. 工具呼叫需要登錄檔、契約和執行器

建立工具名稱到執行函式、引數 Schema 和說明之間的對映。模型返回請求後，先檢查工具是否存在、引數是否合法，以及當前呼叫者能否訪問目標資源，再透過介面卡執行。

工具結果要對應到具體呼叫 ID，尤其同一輪有多個工具或多次呼叫同名工具時，不能按名稱猜測。成功結果、引數錯誤、許可權不足、超時等都應有清楚的返回語義，使後續步驟知道應補引數、換路徑還是停止。

對於帶副作用的工具，還要定義穩定業務冪等標識和結果查詢方式。模型呼叫 ID 用來關聯訊息，未必能代表跨重試的同一個業務動作。執行許可權也由程式控制，不能因為模型提出了呼叫就直接放行。

### 3. 狀態、上下文和恢復要分清

會話歷史讓模型知道之前發生了什麼；任務狀態記錄已完成步驟、當前進度、待處理呼叫及產物。儲存鍵需要區分使用者、會話與相應執行，避免多個任務讀寫同一份可變狀態。

長任務要在合適位置儲存可恢復狀態，選用滿足重啟和多例項需求的持久化儲存。恢復時，除了重新取得上下文，還需確認外部動作是否已經發生。比如請求發出後連線中斷，不能僅憑本地沒有結果就斷定遠端沒執行；應查詢、對賬或按業務冪等規則處理。

上下文持續增長時，再加入篩選、摘要和按需檢索。完整歷史儲存下來，不代表每輪都全部傳送；壓縮後的訊息也需要保持工具請求與結果之間的關聯。

### 4. 退出、失敗和驗證由執行層明確管理

完成條件應與業務目標對應，同時設定最大步驟、總時限和預算。遇到重複行為且沒有進展時，反饋原因、調整策略或結束，不能讓模型無限重試。

模型請求的修正與網路層重試要分開：非法引數可以作為錯誤結果反饋，臨時網路錯誤可有限退避重試；許可權錯誤不應透過不斷重試解決。任務超時或取消後，還要處理未結束的工具和遲到結果。

輸出需要檢查格式、必要欄位和實際產物；重要業務結果以工具或業務系統狀態為依據。記錄模型與工具呼叫的關聯、耗時、失敗和狀態變化，才能區分協議問題、工具錯誤、上下文缺失及模型判斷問題，而不是隻儲存最終一句回答。

### 5. 用一個查詢任務串起來

以“查詢某訂單的物流並判斷是否需要跟進”為設計示例：程式先確認使用者對訂單的訪問範圍，再把訂單查詢和物流查詢工具提供給模型。模型請求查詢訂單，執行器校驗並返回運單資訊；模型據此請求物流工具，程式把物流狀態按呼叫 ID 回填，最後檢查回答是否依據當前查詢結果。

若訂單查到了但物流介面失敗，任務狀態應保留這兩種不同結果；可以按策略有限重試或說明資訊不完整，不能把“工具都呼叫過”當作查詢已成功。

最初可以先完成單會話、少量只讀工具的迴圈，再用可控的模擬響應檢查非法引數、多呼叫 ID、超時及終止分支。只有業務需要時再增加複雜規劃、長期記憶、子 Agent 或跨服務協議，不必一次複製某個框架的全部功能。

## 常見追問

### 最簡單的 Loop Agent 怎麼設計？

保留當前訊息和任務狀態，迴圈執行“組裝輸入 → 調模型 → 判斷響應 → 執行工具並回填，或返回結果”，並加上明確的退出與錯誤處理。最容易漏的是完整儲存工具請求、結果按 ID 關聯，以及達到上限時返回當前進度和失敗原因。

### 不用框架，還能使用 Function Calling 或 MCP 嗎？

可以。Function Calling 提供模型表達呼叫請求的方式，`MCP` 提供工具接入協議；工具選擇後的校驗、執行、結果回填及任務迴圈仍需應用組織。它們與是否使用 Agent 框架是不同層面的選擇。

### 多工具並行是必須的嗎？

不是。有依賴的呼叫必須等待上游結果；無依賴且執行安全的呼叫才考慮並行。自行實現時，要管理每個呼叫的結果、超時和歸屬，再彙總給模型，而不是簡單開幾個非同步任務就結束。

### 自己封裝與從零開發怎麼區別？

可以保留成熟的模型客戶端、儲存、工具適配和驗證元件，只定制業務需要的執行狀態與策略。重點是明確哪些職責由現成元件承擔、哪些由自己維護。是否值得這樣做，可結合[框架與自行封裝的取捨](/question/q-0117/)回答；本題重點是接過了哪些實現責任。

## 對應教程

- [Tools 工具呼叫](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/17-Tools%E5%B7%A5%E5%85%B7%E8%B0%83%E7%94%A8.md)：閱讀模型請求、程式執行和工具結果回填，理解不用 Agent 框架也必須自行連起來的基礎鏈路。
- [Agent 智慧體](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/21-Agent%E6%99%BA%E8%83%BD%E4%BD%93.md)：閱讀模型、工具、迴圈與狀態的最小結構，以及檢查點和會話歸屬，反向理解框架替應用封裝了哪些邏輯。

## 參考資料

- 國內：[JavaGuide：AI Agent 基礎](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/agent/agent-basis.md)：採用模型接入、工具反饋、上下文和執行迴圈的職責，說明自行封裝超出一次 API 呼叫的部分。
- 國內：[zero2Agent：Loop Engineering](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-basic/10-loop-engineering/index.md)：參考結構化呼叫軌跡、呼叫 ID、完整流式引數和退出條件，補足手寫迴圈容易忽略的協議細節。
- 國內：[WeThinkIn：Agent Harness](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/08_Agent_Harness_Engineering%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：參考執行軌跡、最終狀態與結果驗證維度，說明自建執行層還需提供哪些除錯和驗收依據。
- 國外：[Anthropic：構建有效 Agent](https://www.anthropic.com/engineering/building-effective-agents)：採用環境反饋、工具契約和停止條件的基本機制，說明如何從小的執行閉環逐步擴充套件。
- 國外：[LangChain：Agents](https://docs.langchain.com/oss/python/langchain/agents)：依據框架對模型與工具迴圈、狀態和中介軟體的封裝，說明正文中取消框架後仍需自行承擔的控制職責。

---

## [Q-0418] Context Engineering、Prompt Engineering 與 Harness Engineering 分別是什麼？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-0418
- **考點聚焦**：指令、可用資訊與執行環境。Prompt 表達本步指令，Context 組織本輪可用資訊，Harness 管工具執行、狀態、許可權和預算；三者共同支撐任務。

## 核心回答

三者是構建 Agent 時不同的工程關注點，範圍存在重疊：

- **Prompt Engineering（提示詞工程）**：把目標、規則、示例和輸出要求表達清楚，並透過測試改進指令，讓模型理解“這一步要怎樣做”。
- **Context Engineering（上下文工程）**：決定當前步驟給模型看什麼，包括指令、歷史、記憶、檢索證據、工具定義與結果；負責篩選、組織、按需載入和預算管理。
- **Harness Engineering**：建設模型周邊的執行與反饋系統，把模型呼叫、工具執行、狀態、許可權、停止條件、結果驗證和失敗恢復接成可執行的任務閉環。

例如售後助手中，寫清楚回答規則屬於 Prompt；取到當前訂單、有效政策和必要歷史屬於 Context；真正校驗許可權、執行工具、記錄結果並處理超時屬於 Harness。把這理解為工程關注範圍的擴充套件比較合適，它們不是相互替代的三個時代，也不是業界統一規定、邊界嚴格的三層架構。

## 展開說明

### 1. 分別在改什麼

Prompt Engineering 的直接修改物件是模型收到的指令及其組織方式，例如任務邊界、訊息模板、典型示例和輸出格式。它不只是調整幾個詞，也包括設計可檢驗的提示模板，並根據失敗樣例迭代。

Context Engineering 的物件是一次次模型呼叫的完整輸入。例如當前步驟需要哪條政策、保留哪段歷史、召回哪些使用者偏好、提供哪些工具、長結果怎樣裁剪。提示詞是上下文的一部分；上下文工程還要處理來自儲存和環境的動態資訊，不能只靠修改固定 System Prompt 完成。

Harness Engineering 則處理執行過程。模型返回工具呼叫以後，由誰解析和校驗引數，如何執行並把反饋送回模型，任務狀態存在哪裡，什麼時候結束或等待確認，遇到故障怎樣繼續，這些都需要程式碼和執行環境支撐。上下文組裝通常也會透過 Harness 中的中介軟體或呼叫前處理實現，所以它們不是互不相干的三個模組。

### 2. 同一個任務怎樣串起三者

假設要設計一個售後助手，使用者要求“核對訂單 A17 的售後條件，符合時建立一張工單”。

**Prompt** 可以明確：先依據訂單和有效政策判斷，資訊不足時澄清，回答中說明依據與處理狀態。示例展示如何區分“符合條件”“還缺資料”和“已經建立成功”。這些指令指導模型如何理解和表達。

**Context** 負責給這一步補齊依據：當前訂單狀態、適用版本的售後政策、使用者已確認的資訊，以及查詢和建立工單工具的用途與引數 Schema。只提供當前需要的內容，避免把舊政策、其他使用者訂單和冗長工具日誌混進來；服務端憑據由工具執行環境管理。

**Harness** 接到模型提出的建立請求後，驗證呼叫者與訂單許可權、業務條件及必要授權，執行建立並儲存工單回執。若網路超時，按照服務端冪等契約核對真實結果；只有取得相應證據才把狀態推進為成功。最後將結果反饋給模型，生成使用者能理解的答覆。

因此，寫“不要重複建立”屬於指令設計，給模型提供“此前已建立工單”的可靠狀態屬於上下文組織，而服務端用業務標識防重、核對超時結果才落實了執行保證。

### 3. 如何理解“從 Prompt 到 Context 再到 Harness”

這種說法強調：當任務從一次回答擴充套件到檢索、多輪互動和真實操作，工程問題隨之增加。系統除了要表達清楚，還要提供合適依據，並把動作、反饋和狀態維護好。簡單文字任務可能只需要清楚的模板與結果檢查，多步驟業務則需要更多執行支撐。

這不是要求每個專案建設完整的平臺，也不意味著換了術語就不再需要提示詞。一個函式中的輕量迴圈也可以承擔必要的 Harness 職責；狀態恢復、沙箱、多 Agent、跨服務排程等能力，應按任務需要增加。

還要看資料中的具體語境。有些文章把 Harness 用來指 Agent 的執行支撐，有些評測文件說的是 **evaluation harness**，即準備環境、執行任務、收集軌跡和評分的測試執行系統。兩者會複用工具和執行能力，但不能把 Harness 一概解釋成測試框架，也不能把它等同模型本身。

## 常見追問

### 三者之間怎麼判斷問題應該改在哪裡？

先看失敗證據。模型拿到了正確資料，卻誤解任務或輸出格式，先檢查指令和示例；關鍵政策未召回、舊事實被注入，則檢查上下文鏈路；工具越權、重複提交、狀態沒有儲存，則檢查執行層。一次失敗可能涉及多處，要沿實際輸入、工具請求和業務結果定位，不能只憑術語歸類。

### RAG、Skill 和 MCP 分別屬於哪一個？

它們可能參與多個環節。RAG 為當前呼叫提供外部證據，檢索配置和結果注入涉及上下文工程；Skill 提供可複用任務知識與流程，其說明和示例也涉及提示設計，發現與按需載入涉及上下文管理；`MCP` 提供工具等能力的連線協議，宿主還需把發現的能力適配給模型，並由執行層管理實際呼叫。不能簡單把一個元件永遠歸到唯一一層。

### 換更強的模型以後，Harness 可以省掉嗎？

更強的模型可能更會選工具、規劃和理解資料，但實際訪問外部系統、儲存狀態及執行許可權仍由程式負責。可以減少不再有價值的規則和補丁，同時保留業務真正需要的執行約束與結果驗證；用同一批任務比較整體行為，而不是隻比較模型的文字回答。

## 對應教程

- [提示詞工程基礎](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/1-2-%E6%8F%90%E7%A4%BA%E8%AF%8D%E5%B7%A5%E7%A8%8B%E5%9F%BA%E7%A1%80.md)：閱讀提示詞工程的目標、輸入邊界、示例與上下文定義，建立 Prompt 和本輪可見資訊的區別。
- [Agent 智慧體](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/21-Agent%E6%99%BA%E8%83%BD%E4%BD%93.md)：閱讀模型、工具、迴圈和狀態的最小組成，以及工具反饋如何繼續進入決策，理解執行支撐承擔哪些具體工作。

## 參考資料

- 國內：[JavaGuide：Harness Engineering](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/agent/harness-engineering.md)：參考模型外部執行系統的職責和 Prompt、Context、Harness 的關係；文中分層用作工程分析，不當作統一標準。
- 國內：[JavaGuide：上下文工程](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/agent/context-engineering.md)：參考本輪輸入的選擇、規則來源和 Context Assembler，說明固定指令與動態證據如何共同進入模型呼叫。
- 國內：[WeThinkIn：Agent Harness Engineering](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/08_Agent_Harness_Engineering%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：依據任務執行、環境、軌跡和評分的評測語境，區分正文中的 Agent 執行支撐與 evaluation harness，並說明真實狀態檢查的作用。
- 國外：[Anthropic：Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)：參考提示詞與上下文工程的概念關係，以及每輪推理前整理輸入的過程，說明二者如何協作。
- 國外：[LangChain：Deep Agents overview](https://docs.langchain.com/oss/python/deepagents/overview)：借鑑實際 Harness 對執行環境、上下文、委派和人工反饋的組織，說明正文中這些職責如何接入 Agent 迴圈。

---

## [Q-3493] 使用 Dify 繪製 Agent 流程時需要注意什麼？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-3493
- **考點聚焦**：節點契約與流程驗證。核對變數選擇器、資料型別、分支和迭代邊界，設計錯誤出口，並用真實輸入檢查節點結果與釋出版本。

## 核心回答

重點檢查**節點職責和輸入輸出、變數引用、分支與迭代邊界、失敗處理及釋出驗證**。畫布上連好線，只說明設計了執行路徑，不代表上游一定產生了下游需要的資料。

我會先把任務的成功條件拆到節點：哪些步驟用模型，哪些用檢索、程式碼或工具；逐項核對變數來源、型別和空值處理，再給錯誤、超時和無法滿足條件的情況安排出口。最後既測試單個節點，也用真實輸入跑完整流程，檢查實際分支、輸出內容和外部操作，釋出後再驗證正式入口。

## 具體檢查什麼

- **節點是否承擔清楚的職責。** 確定性的資料轉換可用程式碼或模板，檢索負責取資料，模型負責需要理解與生成的部分。把所有操作塞進一個提示詞，會讓失敗原因和中間結果難以定位。
- **資料是否真正接上。** 核對上游輸出欄位、變數選擇器、字串／物件／陣列／檔案型別，以及欄位缺失時的行為。上傳檔案通常還需要提取內容，檢索結果也要明確傳給模型；僅連線節點不能代替這些配置。
- **控制路徑是否完整。** 條件分支要覆蓋邊界和兜底；下游不能依賴另一條未執行分支才會產生的值。迭代要明確輸入陣列、每項輸出、彙總方式和失敗項如何處理；迴圈另外設定退出條件及執行預算。
- **錯誤和副作用是否可控。** 區分停止、返回預設值、錯誤分支和有限重試。預設值要符合下游型別；鑑權失敗、引數錯誤不能靠無限重試解決。傳送通知、建立工單等寫操作還要考慮重複執行，恢復流程不等於這些副作用自動具備冪等性。
- **測試是否覆蓋真實配置。** 檢查空輸入、檢索無結果、欄位型別錯誤、工具失敗、分支切換和批次中單項失敗。單節點除錯可用快取輸入，但整流程與正式入口還要驗證真實上游、模型和工具憑據、執行日誌、結果及釋出版本。

## Dify（Python）

### 核心回答

在 `Dify` 中，最容易遺漏的是：**連線控制執行走向，節點的變數選擇器才指定讀取什麼資料**。應對照每個節點的輸入、輸出和錯誤處理配置，檢查它在當前路徑下能否取得正確型別的值，再用實際執行記錄確認。

例如批次處理文件，要先確認提取節點輸出的是單份文字還是文字陣列，迭代節點逐項讀取哪一項，模型結果怎樣彙總，以及提取失敗或空檔案時走哪裡。不能因為畫布能連到輸出節點，就認定所有文件都處理成功。

### 變數引用要對應執行時的資料

當前實現由工作流配置構建執行圖，並準備 `VariablePool` 與 `RuntimeState`。初次執行會把系統變數、環境變數和起始輸入放進變數池，節點再透過選擇器讀取需要的值。[工作流執行準備](https://github.com/langgenius/dify/blob/7e29f20494cae533ac202f235d8199441c99e65e/api/core/app/apps/workflow/app_runner.py#L74-L157)可以看到這個過程。具體圖排程由該版本接入的 `graphon` 承接，不能把其他框架的預設行為直接套過來。

因此，修改節點輸出欄位、輸入型別或分支後，要一起核對下游引用。單節點除錯中的快取值可以幫助定位問題，但不能證明正式執行時上游也會產生同樣的值；需要用新的實際輸入跑完整路徑。

### 檢索結果和工具引數要明確對映

知識檢索節點按選擇器讀取查詢或附件，並檢查查詢是否為字串、附件是否為檔案或檔案陣列；型別不符會返回失敗。檢索後把結果作為 `result` 陣列輸出給下游，而不是自動把全部資料附到任意模型節點。[知識檢索節點](https://github.com/langgenius/dify/blob/7e29f20494cae533ac202f235d8199441c99e65e/api/core/workflow/nodes/knowledge_retrieval/knowledge_retrieval_node.py#L101-L155)說明了輸入檢查和輸出結構。

畫布中還需核對資料集範圍、查詢來源、`Top K`、閾值及是否啟用重排，並在模型節點配置實際使用的檢索上下文。工具節點同樣要核對引數來自使用者輸入、上游欄位還是固定配置，返回值怎樣進入下游；金鑰由受控的工具配置提供，不能讓模型自行生成。

### 分支與迭代要連同錯誤結果一起設計

`Dify` 支援的錯誤處理包括停止、預設值和失敗分支。把失敗改成預設值只是讓流程能繼續，不代表業務步驟已經完成：例如查詢失敗時返回空字串，後續模型不能據此聲稱“未查到任何記錄”。

迭代還應區分“整批停止”“保留失敗位置繼續”和“過濾失敗輸出繼續”等策略。過濾掉失敗項後，結果數量可能少於輸入數量，不能再僅憑陣列下標認定結果與原始任務一一對應。並行度也要結合工具限流、費用和共享資源確定。實際可用配置應按部署版本檢查。

如果加入人工輸入節點，還要測試等待、提交、超時和續跑路徑。人工提交值、舊錶單預設值與暫停時的變數狀態不是同一份資料；不能把重新執行整條流程當成恢復，也不能據此保證外部寫操作不會重複。

### 釋出前檢查實際結果，而非只看綠色節點

先用單節點結果定位欄位、型別和工具響應，再用正常及異常任務檢查整條流程。記錄期望輸出和實際輸出，檢查是否走了正確分支、是否遺漏條目、是否重複呼叫外部寫操作，以及耗時和呼叫成本是否在預算內。

編輯後的工作流需要釋出更新，正式入口還應再測一次；除錯透過不能代替釋出版本與正式憑據的驗證。對於多輪任務，也應分別檢查 `Chatflow` 的會話狀態和單次 `Workflow` 的輸入，避免把某次除錯保留的變數當成所有新執行都會具備的值。

### 對應教程

- [《Dify 案例：客戶投訴分類助手》](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/案例与源码-1-Coze%26Dify工作流智能体/3.5-Dify案例：客户投诉分类助手/3.5-客户投诉分类助手.md)：回看開始輸入、分類器輸出、模型提示詞變數與訊息工具引數的銜接；本文進一步展開型別、錯誤路徑和釋出驗證。

### 參考資料

- 國內：[Datawhale：Dify 智慧體搭建實戰指南](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/Extra-Chapter/Extra03-Dify智能体创建保姆级操作流程.md)：借鑑分類器、模型與工具分別組成不同任務路徑的案例，解釋節點職責和工具配置需要與任務邊界對應。
- 國內：[JavaGuide：AI 工作流中的 Workflow、Graph 與 Loop](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/agent/workflow-graph-loop.md)：採用節點、邊與狀態的分工，以及錯誤出口、迴圈預算和回放檢查的討論，解釋畫布連線與資料契約為何需要分別核對。
- 國內：[zero2Agent：工程化實戰與踩坑](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/07-engineering-pitfalls/index.md)：參考重複工具呼叫、狀態丟失和結構化輸出錯誤的故障，說明為何需要明確變數、格式校驗及有限重試；不沿用其中的示例閾值。
- 國內：[AgentGuide：如何落地一個可寫進簡歷的 Agent 專案](https://github.com/adongwanai/AgentGuide/blob/663d91056d20823e2a2084b8e6a88c7706e8aa85/docs/03-practice/05-ship-agent-project.md)：採用成功條件、預期與實際結果、工具失敗和冪等性的檢查方法，組織本文提出的整流程驗收。
- 國外：[Dify：30-Minute Quick Start](https://docs.dify.ai/en/quick-start)：參考結構化陣列、檔案提取、迭代、快取變數除錯和重新發布的操作，解釋資料型別銜接及單節點測試與正式入口測試的區別。
- 國外：[Dify：Handle Errors](https://docs.dify.ai/en/cloud/use-dify/build/predefined-error-handling-logic)：依據停止、預設值、失敗分支與迭代錯誤模式，說明失敗後繼續執行時應保留什麼狀態，以及過濾失敗項為何會改變輸出數量。

---

## [Q-0048] 如何理解 Agent 中 Harness 的作用？

- **難度**：基礎 ｜ **題型**：概念解釋 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-0048
- **考點聚焦**：執行環境與模型決策的分工。Harness 管工具、沙箱、狀態、預算與執行反饋；模型決定下一步，Harness 讓這一步可執行、可觀測、可停止。

## 核心回答

Agent 中的 **Harness 是圍繞模型搭建的執行系統**，負責把模型的判斷轉成實際操作，再把操作結果反饋給模型。模型主要負責理解任務、推理和選擇動作；Harness 負責提供上下文、執行工具、維護狀態，並落實許可權、預算和驗證規則。

可以從四項職責理解它：

1. **準備上下文**：組織任務要求、歷史訊息和相關資料，控制每次呼叫給模型看什麼。
2. **執行動作**：提供工具和執行環境，校驗呼叫引數與許可權，執行後返回真實結果或錯誤。
3. **管理過程**：維護任務狀態，限制迴圈次數、時間和成本，並按任務需要儲存恢復點。
4. **驗證與反饋**：透過測試、業務規則和執行日誌判斷結果是否達標，失敗時讓模型修正或轉人工處理。

例如查詢兩座城市的天氣，模型可以決定呼叫哪個工具、傳什麼城市；真正發起查詢、處理超時、回傳溫度和檢查結果是否齊全的，是 Harness。它的作用是讓 Agent 能持續、可控地完成任務，而不只是生成一段看起來合理的回答。

## 展開說明

### 模型生成呼叫請求，Harness 才真正執行

以“比較北京和上海今天誰更熱”為例，執行過程可以這樣拆：

1. Harness 把使用者問題、天氣工具說明和必要的歷史訊息交給模型。
2. 模型生成查詢城市的工具呼叫請求。Harness 檢查工具是否存在、引數是否符合約定，以及當前任務是否有呼叫許可權。
3. 工具執行查詢，返回城市、溫度、時間等資料；如果請求超時，就回傳明確的失敗資訊。
4. Harness 把工具結果交給模型，模型據此比較並生成回答。如果只查到一座城市，系統應繼續補查或明確說明缺少資料。

這裡的關鍵是：**模型說“查到了”，不等於工具真的執行成功；生成了最終回答，也不等於任務已經滿足驗收條件。** Harness 要讓模型的動作、外部執行結果和最終結論能夠對應起來。

### 提示詞、上下文工程和 Harness 分別解決什麼

提示詞主要說明目標、規則和輸出要求；上下文工程負責挑選、組織模型當前需要的資訊；Harness 還要負責資訊之外的執行、狀態、約束和反饋。它們會配合使用，並不是互相替代的三個產品。

例如在提示詞裡寫“只讀查詢”，可以幫助模型選擇正確動作；真正限制資料庫賬號只能讀取資料，仍要靠工具介面和許可權系統。類似地，寫“完成後測試”只是行為要求，提供測試環境、執行測試並讀取退出碼，才形成可檢查的反饋。

Harness 也不等於某一個框架。框架可以提供迴圈、檢查點和中介軟體，但具體業務的許可權判斷、驗收標準和恢復策略，仍需接入這些能力。

### 長任務為什麼需要狀態和恢復機制

長任務會遇到上下文容量有限、工具失敗、程序中斷或重複執行。只保留聊天記錄，下一輪可能不知道哪些步驟真正完成、哪些操作只嘗試過。

因此應把關鍵狀態單獨儲存，例如當前目標、已完成步驟、產物位置和驗證結果；上下文太長時，保留關鍵事實並按需讀取原始材料。恢復時先檢查當前環境與記錄是否一致，再繼續未完成部分。

狀態恢復不等於外部操作自動回滾。例如一次寫入已經成功，只是響應丟失，恢復後直接重試可能造成重複寫入。這類動作還要結合冪等鍵、操作狀態查詢或業務補償設計。

迴圈控制也不能只靠模型主動停下。Harness 應設定最大步數、總耗時或成本預算，並識別連續相同錯誤、重複呼叫等無進展情況；達到邊界後停止、降級或交給人工處理。

### 怎樣判斷 Harness 是否有效

先明確任務成功條件，再檢查它解決了什麼失敗。例如天氣比較要核對兩地資料是否齊全、時間是否符合要求，而不是隻檢查回答是否流暢。

保留每輪模型呼叫、工具引數、執行結果、錯誤和耗時，能夠區分失敗來自模型選錯動作、引數錯誤、外部服務異常，還是狀態恢復有問題。改動工具說明、上下文策略或模型後，用同一批代表性任務迴歸，比較任務成功、越權攔截、恢復表現和資源開銷。

系統複雜度應跟任務匹配。簡單任務可能只需要清晰的輸入、少量工具和結果校驗；多步驟、有寫入副作用或需要跨會話繼續的任務，再補持久化、審批和恢復機制。

## 遞進追問

### Harness 和 Evaluation Harness 有什麼區別？

Agent Harness 主要負責讓模型在環境中執行任務；Evaluation Harness 主要負責提供評測任務、可控環境和評分邏輯，判斷 Agent 的表現。兩者可以共用執行日誌和測試工具，但“能執行”和“能可靠評價”是不同職責。

### 模型越來越強，Harness 還需要嗎？

更強的模型可能減少複雜提示、格式修補和過度規劃等輔助邏輯，但工具執行、身份許可權、外部狀態、資源預算和結果驗收仍需要系統實現。應透過迴歸測試精簡已無收益的機制，同時保留實際業務需要的約束。

### 如果 Agent 一直重試同一個失敗，先改模型嗎？

先看執行記錄：錯誤是否可讀、引數是否穩定錯誤、工具是否缺少必要能力，以及系統有沒有檢測無進展。引數錯誤應給出欄位級反饋；短暫服務故障可以有限重試；許可權不足或確定性業務錯誤則應停止或換路徑。只有確認模型持續誤判這些反饋，才進一步考慮調整提示或模型。

## 對應教程

- [《從零構建 AI 智慧體》第 21 章：Agent 智慧體](https://github.com/didilili/ai-agents-from-zero/blob/main/21-Agent%E6%99%BA%E8%83%BD%E4%BD%93.md)：其中關於執行迴圈、執行時狀態、checkpointer 和過程觀察的講解，幫助理解模型之外為什麼需要一套持續執行系統；本文進一步補充許可權、預算與驗收職責。
- [第 27 章：Skills 技能與 AI 程式設計工具實踐](https://github.com/didilili/ai-agents-from-zero/blob/main/27-Skills%E6%8A%80%E8%83%BD%E4%B8%8EAI%E7%BC%96%E7%A8%8B%E5%B7%A5%E5%85%B7%E5%AE%9E%E8%B7%B5.md)：其中關於指令碼分工與安全邊界的說明，幫助區分“把規則寫進 Skill”和“由工具許可權、沙箱及業務機制實際執行約束”。

## 參考資料

- 國內：[JavaGuide：Harness 是什麼？Harness Engineering 六層架構與 Agent 工程實踐](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/agent/harness-engineering.md)：借鑑文中對模型執行能力缺口的分析，說明正文中 Harness 對上下文、工具、狀態與驗證的職責。
- 國內：[AgentGuide：Agent Harness Engineering](https://github.com/adongwanai/AgentGuide/blob/663d91056d20823e2a2084b8e6a88c7706e8aa85/docs/02-tech-stack/27-agent-harness-engineering.md)：參考執行迴圈、引數校驗、預算和日誌的設計，說明正文中 Harness 的執行控制，並區分 Agent Harness 與評測系統。
- 國內：[ranxi2001：概念考察——Harness Engineering、Context Engineering 與前沿正規化](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/15-agent-concepts/index.md)：採用約束、增強和驗證的分析角度，解釋正文中 Harness 超出提示詞的職責及其與上下文工程的配合。
- 國外：[LangChain：The Anatomy of an Agent Harness](https://www.langchain.com/blog/the-anatomy-of-an-agent-harness)：依據模型與外部執行系統的分工，說明正文中檔案、工具、執行環境及反饋機制為何由 Harness 補足。
- 國外：[Anthropic：Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)：借鑑進度記錄、任務清單與逐步驗證的長任務實踐，說明正文中持久狀態和明確完成條件的作用。

---

## [Q-2302] 專案的 Harness 如何設計？

- **難度**：進階 ｜ **題型**：系統設計 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-2302
- **考點聚焦**：執行控制與失敗恢復。模型決策外由Harness管上下文、工具、許可權、預算、狀態恢復與驗證，用一次失敗/重試說明執行控制。

## 核心回答

專案的 `Harness` 是模型外側的執行系統，負責把“模型提出下一步”變成**有上下文、有邊界、能驗證和恢復的實際動作**。設計時沿一次任務，把輸入組織、工具執行、狀態與預算、驗證反饋和失敗恢復接起來。

可以抓五類職責：

1. **任務與上下文**：儲存目標和約束，按當前階段提供相關歷史、資料與工具定義，大材料透過檔案引用按需讀取。
2. **動作執行**：把模型呼叫轉換為受控工具請求，完成引數、身份、資源範圍和副作用檢查，回填真實結果。
3. **執行控制**：記錄狀態與檢查點，限制時間、步數、費用和併發，支援取消、等待輸入及恢復。
4. **驗證反饋**：根據任務檢查產物、業務規則或測試結果，把具體失敗反饋給下一輪，而不是隻依賴模型宣佈完成。
5. **觀測與迭代**：關聯模型、工具、狀態變化和產物，用實際失敗軌跡改進上下文、工具介面和控制策略。

`ReAct` 描述行動反饋迴圈，`MCP` 提供工具接入協議，Harness 把這些能力連到可管理的執行環境中；它沒有必須照搬的統一分層數。

## 以程式碼修復任務說明設計

下面是一個設計示例：使用者要求修復某介面的空輸入錯誤。

入口建立任務和工作區，固定可修改範圍、復現輸入及驗收命令。上下文只包含相關模組、現有約定和失敗日誌。模型提出讀檔案、修改或測試等動作，執行器按工作區和工具策略執行，輸出退出碼、錯誤摘要和完整日誌引用。

測試失敗後，Harness 把失敗用例、相關差異和上一輪嘗試留給模型，繼續修復；測試透過後檢查變更範圍及使用者要求，再產生可審閱的補丁。寫檔案和執行測試是不同動作，產物存在、命令成功與任務驗收也分別記錄。

一次修改不一定需要多 Agent、長期記憶或複雜任務佇列。先把復現、修改、驗證和停止做清楚，長任務再增加摘要交接、持久化和獨立驗證器。

## 關鍵控制怎樣落地？

| 環節     | 不能只寫在提示詞裡的部分 | 可實施的控制                                   |
| -------- | ------------------------ | ---------------------------------------------- |
| 檔案操作 | “只改這個專案”           | 路徑解析、工作區邊界、操作工具策略或隔離環境   |
| 工具結果 | “認真看錯誤”             | 返回錯誤型別、退出碼、關鍵日誌及原始結果引用   |
| 上下文   | “記住目標”               | 結構化任務狀態、相關材料選擇、摘要及可回讀證據 |
| 迴圈     | “不要一直嘗試”           | 總Deadline、呼叫/費用上限、重複無進展檢測      |
| 交付     | “做完再結束”             | 對輸入、補丁、測試和產物定義獨立驗收條件       |
| 恢復     | “失敗後繼續”             | 檢查點、任務接管、動作冪等與未知回執核對       |

沙箱控制工具在哪裡執行及能訪問什麼資源，工具策略控制允許哪些動作，兩者共同構成執行邊界。敏感身份、憑證與許可權從可信執行環境注入，網頁或工具輸出中的指令不能獲得同等許可權。

## 一次失敗與恢復怎樣講清？

假設測試工具執行超時。Harness 應記錄對應程序或遠端任務控制代碼，先確認仍在執行、已結束還是結果未知；若仍在執行就按策略取消或繼續觀察，不立刻重複啟動第二份。

任務因程序故障中斷時，從檢查點恢復目標、已確認改動、產物和預算。模型呼叫和某些節點可能重新執行，涉及建立工單或釋出操作時，還需查詢回執並使用冪等鍵。儲存了檢查點並不能跨資料庫、工具服務自動形成一次完整事務。

## 常見追問

**Harness和Runtime有什麼關係？**

Runtime通常強調排程、狀態、事件與執行生命週期；Harness強調圍繞模型的完整工作環境，包括上下文、工具、策略和驗證。具體專案可能把二者放在同一元件，也可能分層實現，回答時應說明實際職責。

**Evaluation Harness也一樣嗎？**

它主要負責組織樣本、執行被測物件、評分與記錄，衡量系統是否完成任務。生產Harness產生執行軌跡，評測Harness可以回放或分析這些軌跡，兩者能共享工具，但目標不同。

**怎樣證明改進有效？**

固定一組真實失敗任務，保持模型與任務條件可比，只改變某個工具介面、上下文或策略。比較任務完成質量、錯誤型別、耗時和費用，並檢查恢復是否產生重複動作；不能只用提示詞變長或模組變多證明改善。

## 對應教程

- [21-Agent智慧體](https://github.com/didilili/ai-agents-from-zero/blob/96e115d510c76cec7e22598fe6f0449e99b344fd/21-Agent%E6%99%BA%E8%83%BD%E4%BD%93.md)：回看模型—工具迴圈與Middleware；本文擴充套件任務驗收和執行環境控制。
- [25-LangGraph高階特性](https://github.com/didilili/ai-agents-from-zero/blob/96e115d510c76cec7e22598fe6f0449e99b344fd/25-LangGraph%E9%AB%98%E7%BA%A7%E7%89%B9%E6%80%A7.md)：對照檢查點、中斷和恢復在Harness中的位置。

## 參考資料

- 國內：[JavaGuide：Harness Engineering詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/agent/harness-engineering.md)：採用模型外側執行環境、上下文與驗證閉環的職責，組織核心五類設計。
- 國內：[AgentGuide作者adongwanai：Agent Harness Engineering](https://github.com/adongwanai/AgentGuide/blob/663d91056d20823e2a2084b8e6a88c7706e8aa85/docs/02-tech-stack/27-agent-harness-engineering.md)：參考工具系統、Cost Guard、許可權、冪等與Evaluation Harness的區別，明確控制面。
- 國內：[Datawhale Hello-Agents：第七章：構建你的Agent框架](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter7/%E7%AC%AC%E4%B8%83%E7%AB%A0%20%E6%9E%84%E5%BB%BA%E4%BD%A0%E7%9A%84Agent%E6%A1%86%E6%9E%B6.md)：借鑑訊息、模型、工具註冊與Agent介面的解耦，說明基礎Harness如何從小閉環建設。
- 國內：[WeThinkIn：Agent設計模式與工作流編排](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/03_Agent%E8%AE%BE%E8%AE%A1%E6%A8%A1%E5%BC%8F%E4%B8%8E%E5%B7%A5%E4%BD%9C%E6%B5%81%E7%BC%96%E6%8E%92%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：採用Workflow約束與區域性Agent自主決策的結合，說明編排和迴圈的職責。
- 國外：[Anthropic：Building effective agents](https://www.anthropic.com/research/building-effective-agents)：依據簡單可組合流程、工具介面及環境反饋，設計修復—測試—反饋的閉環。
- 國外：[LangChain：Fault tolerance](https://docs.langchain.com/oss/python/langgraph/fault-tolerance)：核對持久執行中的重放與副作用冪等要求，解釋超時與恢復不能直接重複操作。

---

## [Q-0960] 專案採用或參考了什麼 Agent 框架，哪些部分由自己實現？

- **難度**：進階 ｜ **題型**：專案深挖 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-0960
- **考點聚焦**：框架能力與個人實現邊界。按框架提供的模型/工具/狀態能力與業務自己實現的路由/工具分開，沿一次請求指出每層實際負責什麼。

## 核心回答

以深度研搜專案為參考，它基於 **Deep Agents 組裝任務型 Agent**，複用 `LangChain` 的模型與工具介面、`LangGraph` 的狀態執行與檢查點能力；應用層實現業務工具、專家配置、會話檔案處理和前後端任務互動。

可以分三層介紹：

1. **框架提供執行機制**：模型與工具迴圈、子任務委派、圖狀態和流式執行，避免應用重複編寫整套執行器。
2. **專案定義業務能力**：配置網路搜尋、資料庫查詢和 `RAGFlow` 知識庫三個自定義業務專家，並實現相應工具；主 Agent 還可讀取附件、生成 `Markdown` 並轉換 `PDF`。
3. **應用完成交付鏈路**：`FastAPI` 接收任務，後臺協程執行，按會話準備檔案目錄和上下文，監控模組透過 `WebSocket` 推送工具、專家呼叫與結果，前端展示進度和產物。

個人職責可以圍繞實際參與的一條鏈路展開，講清輸入怎樣處理成可用結果，而不是隻報框架名稱或程式碼檔案數量。

## 框架和業務程式碼怎樣銜接

模型透過 `LangChain` 的統一介面初始化，再交給 `create_deep_agent`。應用傳入主提示詞、檔案工具、三個業務專家配置和 `checkpointer`，得到可以非同步流式呼叫的主 Agent。

框架負責根據模型響應繼續調工具或完成回答；專案負責定義工具到底訪問哪個業務系統、接收什麼引數、返回什麼結果。專家的名稱、職責描述、提示詞與工具列表也由專案配置，主 Agent 透過 `task` 委派目標，專家完成後把結果交回。

例如資料庫專家包含檢視錶、讀取表結構與樣本、執行 `SQL` 等工具。應用程式碼建立資料庫連線，執行查詢，讀取列名和記錄並組織返回內容，幫助模型依據實際表結構回答。網路專家包裝 `Tavily` 搜尋；知識庫專家先取得可用助手列表，再訪問相應 `RAGFlow` 助手。這些外部系統與業務口徑都需要專案自行接入。

## 應用層具體做了哪些處理

**任務入口與非同步執行。** API 接收問題和會話標識，建立後臺任務並登記活躍執行物件。主 Agent 使用 `astream` 輸出執行片段，應用識別模型、工具及子任務事件，再轉換成前端能夠展示的進度。

**檔案與會話上下文。** 上傳材料先進入會話上傳目錄，執行前複製到本次輸出目錄，並把檔案資訊加入任務輸入。`ContextVar` 讓深層工具取得當前會話目錄與事件標識，結束後恢復原上下文，減少後續任務串用資訊的風險。

**報告與可觀測交付。** 檔案工具讀取附件、寫出 `Markdown`，再呼叫轉換工具生成 `PDF`；監控程式碼上報工作目錄、工具引數、專家委派和最終結果。前端能夠看到過程，並瀏覽或下載生成產物。

這裡的價值是把執行機制接到資料獲取、檔案處理和使用者互動上。業務工具的錯誤反饋、結果格式與上下文傳遞，會直接影響 Agent 是否能繼續做出正確決策。

## 怎樣講清自己負責的部分

例如實際負責資料庫工具，就從一條查詢說明：接收查詢意圖，取得表結構與欄位，組織工具引數，執行資料庫請求，轉換查詢結果，再把錯誤或資料交回 Agent。繼續解釋為什麼先查真實表結構、怎樣限制結果規模，以及查詢失敗時如何向上反饋。

如果負責前後端任務鏈路，則介紹任務 ID 怎樣關聯後臺協程與推送通道，上傳檔案怎樣進入當前會話，工具過程和最終結果怎樣對映到前端。選一處實際實現的難點展開，比把所有框架能力都列成個人貢獻更清楚。

## 已有機制和繼續完善的方向

當前專案顯式使用 `InMemorySaver`，檢查點保留在程序內。要在服務重啟後繼續任務，可以接入持久化檢查點、任務登記和執行接管，再處理外部操作的結果核對。框架提供可接入機制，應用仍要選擇儲存並定義恢復規則。

檔案按會話分目錄，有利於組織產物；面向多使用者服務時，還要由服務端校驗身份、資源歸屬和檔案訪問範圍。資料庫工具當前直接執行傳入 `SQL`，真實業務接入可進一步使用只讀賬戶、語句校驗、資料範圍限制和資源預算。

這些完善方向適合結合專案需求展開，不需要為了使用更多框架特性而重寫已經清楚的業務流程。

## 常見追問

**為什麼沒有全部從零寫？** 這個場景需要動態選擇工具、委派專家並持續獲取資訊，複用框架可以集中處理執行與介面機制。業務工具、任務約束和交付邏輯仍由應用控制；若某個固定流程用普通程式碼更清楚，也可以獨立實現。

**怎樣證明自己的改動有效？** 選擇與負責模組對應的任務：工具接入檢查引數、返回結果和錯誤處理；檔案鏈路檢查上傳、讀取與產物；任務入口檢查啟動、進度、取消和失敗反饋。效能或質量提升使用自己的對照結果，功能實現則用實際輸入輸出說明。

**需要比較所有框架嗎？** 重點說明選擇依據和關鍵替代方案。更完整的取捨可看[何時沿用框架、何時自行封裝](/question/q-0117/)，本題重點是現有專案怎樣組合、自己承擔了哪部分實現。

## 對應教程

- [DeepAgents 基礎與核心概念](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/实战项目-深度研搜/1-DeepAgents基础与核心概念.md)：§3 說明 LangChain、LangGraph 與 Deep Agents 的層次，幫助將基礎介面、狀態執行時和任務組織能力分開。
- [研搜配套原始碼：主 Agent 組裝與非同步執行](https://github.com/didilili/deepsearch-agents/blob/075a5337d855192f8a14543fcbd3b71d7060ce2c/app/agent/main_agent.py)：對照業務專家、工具註冊、會話上下文與流式事件，理解應用如何把框架能力組織成可交付任務。

## 參考資料

- 國內：[JavaGuide：AI 應用架構設計](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/system-design/ai-application-architecture.md)：依據入口、編排與工具執行時的職責劃分，說明正文中框架通用機制和應用業務介面、許可權及結果處理的邊界。
- 國內：[Datawhale：第六章 框架開發實踐](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter6/%E7%AC%AC%E5%85%AD%E7%AB%A0%20%E6%A1%86%E6%9E%B6%E5%BC%80%E5%8F%91%E5%AE%9E%E8%B7%B5.md)：依據模型、工具、迴圈與狀態的框架抽象，說明正文中複用的執行能力及應用仍需定義的輸入輸出。
- 國內：[WeThinkIn：企業 Agent 平臺與開發框架](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/07_%E4%BC%81%E4%B8%9A%E7%BA%A7Agent%E5%B9%B3%E5%8F%B0%E4%B8%8E%E4%BA%A7%E5%93%81%E8%90%BD%E5%9C%B0%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：採用平臺、狀態圖與 SDK 的分層及部署維護條件，說明正文中技術選型如何服務應用需求。
- 國外：[LangChain：Deep Agents overview](https://docs.langchain.com/oss/python/deepagents/overview)：依據框架分層、任務委派與工具接入的機制，說明正文中 Deep Agents 的職責；專案事實按配套固定版本原始碼展開。
- 國外：[Anthropic：Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)：借鑑框架抽象與底層呼叫除錯的取捨，說明正文中複用執行機制、保留可檢查業務實現的選擇。

---

## [Q-1016] 如何理解 LangChain 的底層原理？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-1016
- **考點聚焦**：統一介面與可組合呼叫。模型、訊息、Prompt、工具與檢索被統一介面封裝，以呼叫組合傳遞輸入輸出；執行行為仍需核具體執行器。

## 核心回答

`LangChain` 的底層思路是**把模型應用中的資料和呼叫統一成協議，再把元件組合成執行流程**。模型接入不是直接散落在業務程式碼中的 `HTTP` 請求，而是經介面卡轉成統一的訊息、工具呼叫和響應物件。

可以分三層理解：

1. **元件與適配**：`Message` 表達使用者、模型和工具的訊息，模型介面遮蔽廠商請求差異，`Tool` 描述名稱、引數結構和執行入口，檢索器返回帶後設資料的文件。
2. **呼叫組合**：`Runnable` 提供 `invoke`、`ainvoke`、`batch`、`stream` 等入口；`LCEL` 把遵循這些協議的元件組合成順序、分支或並行流程。例如 `Prompt` 生成模型輸入，模型返回訊息，解析器轉換為業務結果。
3. **Agent 執行**：在 v1 路線中，`create_agent` 基於 `LangGraph` 組織模型與工具節點。模型提出工具呼叫，程式執行並把結果寫回狀態，再呼叫模型，直到結束。狀態、檢查點和中斷恢復由執行時承接，業務規則透過工具、節點和中介軟體接入。

所以，`LangChain` 既有可獨立使用的類庫元件，也有高層 Agent 入口；它並不是“上傳文件就自動得到知識庫”的託管平臺。

## 展開說明

### 一條鏈為什麼能夠組合？

關鍵是相鄰元件的輸入輸出契約能接上。`prompt | model | parser` 中，`Prompt` 接收變數字典併產生提示物件，聊天模型讀取訊息併產生 `AIMessage`，解析器再提取文字或結構化結果。管道符會構造組合物件，執行時再按順序呼叫各步；它不是在定義鏈時立刻傳送模型請求。

組合後的整體仍然遵循 `Runnable` 介面，因此可以繼續嵌入另一條流程。並行組合讓同一輸入交給多條分支，再按鍵彙總結果；是否真正非同步、能否逐塊透傳，還取決於元件實現及呼叫方式，不能把所有 `stream()` 都理解成每一步逐 Token 輸出。

### Agent 為什麼不能只理解成普通 Chain？

固定鏈的處理結構由程式碼提前確定，Agent 的下一次動作還取決於模型和工具反饋。例如問題是“查詢兩地天氣後給出行建議”：

- 模型收到使用者訊息和工具定義，產生帶 `tool_calls` 的模型訊息。
- 執行器用工具名找到實現，校驗引數並執行。
- 每個結果透過 `tool_call_id` 與對應請求關聯，形成 `ToolMessage`。
- 訊息進入 `State`，模型讀取實際天氣，再決定補查或給建議。

這些步驟由圖中的節點、路由和狀態更新驅動。`Middleware` 可以在模型呼叫或工具呼叫周圍裁剪上下文、處理錯誤或攔截動作；可信身份和資源許可權仍由應用傳入並校驗。

### State、Context、Store 分別放什麼？

`State` 儲存這條執行執行緒中會變化的資料，例如訊息、當前計劃和中間結果。執行上下文提供本次呼叫的使用者身份、配置、依賴等資訊，避免讓模型自己生成可信身份。`Store` 用於應用定義的跨執行緒資料，例如使用者偏好或長期事實。檢查點則儲存圖執行狀態，支援繼續同一執行緒。

它們可以協作，但職責不同。設定了 `thread_id` 仍需配置檢查點後端；記憶體後端只能在相應程序存活期間儲存狀態。舊版 `Chain`、`AgentExecutor` 和 v1 `create_agent` 的入口及執行結構也應分別講清。

## 常見追問

**為什麼不直接用廠商 SDK？**

單次呼叫、供應商固定時直接用 SDK 很合適。多模型適配、工具協議、流式事件和追蹤開始重複出現時，統一元件能降低業務與廠商格式的耦合。代價是多一層抽象和版本維護，仍需理解請求、響應與底層執行。

**它會自動完成 `RAG` 嗎？**

它提供文件載入、切分、`Embedding`、向量儲存和 `Retriever` 等元件。開發者需要組織離線入庫和線上檢索鏈路，確定更新、過濾與引用規則；並非安裝框架就已經建立可用知識庫。

## 對應教程

- [15-LCEL與鏈式呼叫](https://github.com/didilili/ai-agents-from-zero/blob/96e115d510c76cec7e22598fe6f0449e99b344fd/15-LCEL%E4%B8%8E%E9%93%BE%E5%BC%8F%E8%B0%83%E7%94%A8.md)：回看Runnable統一入口及順序、分支、並行組合。
- [21-Agent智慧體](https://github.com/didilili/ai-agents-from-zero/blob/96e115d510c76cec7e22598fe6f0449e99b344fd/21-Agent%E6%99%BA%E8%83%BD%E4%BD%93.md)：對照舊版執行器與v1 create_agent的模型—工具迴圈。

## 參考資料

- 國內：[小林面試筆記：LangChain的底層架構與實現原理](https://xiaolinnote.com/ai/langchain/langchain_architecture.html)：採用協議層、整合層與Agent執行層的分工，組織核心回答和模型—工具訊息迴路。
- 國內：[wdndev：LangChain核心模組](https://github.com/wdndev/llm_interview_note/blob/581d54dd9a72e1d0a4eb28ae50859db83901b783/10.%E5%A4%A7%E8%AF%AD%E8%A8%80%E6%A8%A1%E5%9E%8B%E5%BA%94%E7%94%A8/1.langchain/1.langchain.md)：沿用Model I/O與Data Connection的職責解釋，說明模型介面和RAG元件；舊介面沒有作為現行API使用。
- 國內：[Datawhale Hello-Agents：第七章：構建你的Agent框架](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter7/%E7%AC%AC%E4%B8%83%E7%AB%A0%20%E6%9E%84%E5%BB%BA%E4%BD%A0%E7%9A%84Agent%E6%A1%86%E6%9E%B6.md)：參考Message、配置和Agent介面的拆分，解釋元件協議為什麼能減少業務耦合。
- 國內：[Datawhale Hello-Agents：第六章：框架開發實踐](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter6/%E7%AC%AC%E5%85%AD%E7%AB%A0%20%E6%A1%86%E6%9E%B6%E5%BC%80%E5%8F%91%E5%AE%9E%E8%B7%B5.md)：借鑑狀態、節點與條件路由的實現，解釋固定鏈和有狀態Agent執行的差異。
- 國外：[LangChain：Agents](https://docs.langchain.com/oss/python/langchain/agents)：核對create_agent、工具、thread_id和執行上下文的現行職責，說明訊息迴圈與檢查點條件。
- 國外：[LangChain：Graph API](https://docs.langchain.com/oss/python/langgraph/graph-api)：依據狀態更新、節點與邊的語義，說明Agent執行由圖推進，而非僅把Prompt串聯。

---

## [Q-2867] 為什麼選擇 Agent，而不採用 Workflow 或 Prompt 加大模型？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-2867
- **考點聚焦**：動態決策收益與固定流程成本。任務需根據新證據決定下一動作時才有Agent價值；固定查一份資料並總結可用檢索加LLM，穩定步驟可用Workflow，比較收益與迴圈成本。

## 核心回答

選擇 Agent 的理由，是任務需要根據執行中的新資訊決定下一步：查哪個來源、呼叫什麼工具、是否補查或改變方案。它把模型的判斷與真實執行、結果反饋連成迴圈；如果路徑已經清楚，一次模型呼叫或固定 Workflow 就能穩定完成，應優先採用更簡單的方案。

這幾種方式可以組合。Prompt 決定怎樣向模型描述任務，Workflow 控制明確的步驟和分支，Agent 在允許的範圍內動態決策。專案選型要具體回答：**開放了哪項決策，模型實際採取過哪些不同動作，得到什麼收益，又付出了多少延遲、費用與維護成本。**

以技術調研為參考：固定查詢一份材料並總結，可以直接檢索後呼叫模型；若需要根據資料中的新版本、缺失證據或相互矛盾的結論，決定繼續查文件、比較資料並調整研究方向，Agent 才有更明確的作用。最後生成檔案、檢查格式等穩定步驟，仍可以交給程式或 Workflow。

## 先把比較物件說清楚

“Prompt 加大模型”本身並不與 Agent 對立，Agent 同樣依賴提示和模型。這裡比較的是：一次或少數幾次預先安排的呼叫，能否完成任務，還是需要持續觀察環境並決定後續動作。

一次呼叫適合輸入已經齊全、輸出目標清楚的任務，例如提取欄位、分類或對給定材料做摘要。需要實時資料時，可以由程式先取資料，再呼叫模型，不必因此引入動態迴圈。

Workflow 適合依賴和分支相對穩定的過程，例如檢索、重排、生成、格式校驗；它也可以包含 LLM 節點、條件判斷、迴圈、重試和併發，節點結果不一定是確定的。Agent 的區別在於把更大範圍的行動選擇交給模型，而不是“有迴圈就是 Agent”。

## 專案裡，Agent 到底多做了什麼？

以上述調研為例，使用者要求比較兩個方案的相容性與部署代價。Agent 可以在讀取初步資料後發現某項能力只在新版本存在，於是補查對應版本說明；發現兩篇材料結論衝突，再核對釋出時間、測試條件和原始來源；某個渠道沒有證據，則換渠道或明確留下缺口。

關鍵在於這些後續動作由當前證據觸發，行動的物件、順序和停止時機隨任務變化。執行記錄應能顯示“看到了什麼資訊，因此選擇哪個動作，結果如何影響下一步”。只把固定的三次介面呼叫換成 Agent 框架，不能說明獲得了這種收益。

動態決策也有範圍。可以限定可用資料來源、工具和預算，由程式負責引數檢查、許可權、執行與結果儲存；模型負責選擇下一步，不代替這些工程職責。研究方向的調整可以動態進行，產物生成和必要校驗仍保留清楚的執行順序。

## 怎樣證明新增複雜度值得？

先建立能解決大部分問題的簡單基線，例如單次檢索加生成，或帶有限分支的 Workflow。用同一批代表性任務、資料和驗收要求，對比 Agent 在什麼場景減少了漏查、錯誤結論或人工補充，再看完整任務的耗時、呼叫量、費用及失敗處理成本。

最好把任務分組：固定資料問答、需要補充一次查詢的任務、需要多輪探索的任務。若收益只出現在第三組，可以只讓這類任務進入 Agent，其他請求沿用更短的路徑。若核心問題是缺文件、工具不可靠或提示不清，先修這些問題，增加自主迴圈未必有效。

對照還要儘量可比。不能給 Agent 更強的模型、更多工具和更大的預算，再把全部改善歸因於架構。若必須採用不同配置，應分別說明模型、工具與執行策略的變化。

## 面試官認為沒必要用 Agent，怎麼回答？

先回到專案事實，說明原流程在哪個節點遇到了變化、固定方案為何難以經濟地覆蓋，以及 Agent 承擔的具體決策。例如“初次檢索後依據缺失項決定補查哪個來源，得到證據後再調整比較範圍”，比“模型會自主思考”更有說服力。

如果實際流程就是固定取數後總結，也可以判斷當前 Workflow 更合適，解釋為什麼保留或簡化實現。選型能力體現在能用證據調整方案，而不是一定要為 Agent 這個名稱辯護。

## 常見追問

**分支都可以繼續寫進 Workflow，為什麼還要 Agent？**

確實可以。應比較新增任務變化時的開發維護成本，以及模型動態選擇是否達到需要的質量。有限且穩定的分支適合顯式表達；變化方向多、需要持續理解中間材料時，可以在區域性使用 Agent。不存在必須證明“任何程式碼都寫不出來”才可以採用 Agent 的條件。

**更大的模型能不能一次完成所有規劃？**

它可以提出更好的初始計劃，但尚未執行的查詢結果、環境變化和工具故障仍然未知。後續是否需要重新判斷，取決於任務反饋，而不只取決於引數規模。如果輸入已經完整，強模型一次完成也可能是更好的方案。

**用了 Agent，會不會更難控制？**

開放行動選擇會增加路徑和輸出的不確定性，所以需要明確任務狀態、工具結果、終止條件與執行預算。複雜度應與實際收益匹配；可以收窄決策範圍、減少工具，或把成熟穩定的步驟收回明確流程。

## 對應教程

- [Agent 智慧體](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/21-Agent智能体.md)：關於路徑是否固定和 Workflow 與 Agent 混合的解釋，幫助把專案中的動態決策需求說具體。

## 參考資料

- 國內：[JavaGuide：AI Agent 基礎](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/agent/agent-basis.md)：採用 Agent、傳統程式與 Workflow 的控制方式比較及執行反饋機制，說明正文中專案具體需要模型決定什麼。
- 國內：[ranxi2001：架構設計與方案邊界](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/01-architecture-design/index.md)：依據執行時工具選擇、狀態與調整能力，說明正文中選型為何不能只看任務複雜度。
- 國內：[WeThinkIn：Agent 設計模式與工作流編排](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/03_Agent%E8%AE%BE%E8%AE%A1%E6%A8%A1%E5%BC%8F%E4%B8%8E%E5%B7%A5%E4%BD%9C%E6%B5%81%E7%BC%96%E6%8E%92%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：借鑑 Prompt、Agent 與 Workflow 的組合，說明正文中固定主幹和區域性動態執行的設計。
- 國外：[Anthropic：Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)：依據從簡單呼叫開始、按反饋比較收益成本的原則，組織正文中的公平基線驗證。
- 國外：[LangChain：Agents](https://docs.langchain.com/oss/python/langchain/agents)：採用模型、工具與執行迴圈的職責，區分正文中的實際行動和單次文字生成。

---

## [Q-3651] 如果自行構建 Harness，需要完成哪些工作？

- **難度**：進階 ｜ **題型**：系統設計 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-3651
- **考點聚焦**：模型工具迴圈與執行環境。搭建模型與工具的互動迴圈、檔案和執行環境、狀態持久化及上下文組裝，再補許可權、超時、取消和獨立驗收；用失敗恢復任務驗證 Harness。

## 核心回答

自行構建 `Harness`，需要把模型輸出接成可執行、可觀察、可恢復的任務系統。最小閉環包括模型適配、上下文組裝、工具執行、執行迴圈和任務狀態；可用於真實任務時，還要補許可權與隔離、超時和取消、持久化恢復、執行預算以及獨立驗收。

例如修復一個登入缺陷：模型決定讀哪些程式碼、怎樣修改；`Harness` 負責在允許範圍內讀寫檔案、啟動檢查，收集真實結果並交回模型。模型提出完成時，系統檢查修改是否滿足需求、相關驗證是否完成，再結束任務。

實現可以先放在一個程序裡，把介面和狀態分清楚，不需要一開始就拆成多服務或多 Agent。

## 從最小迴圈搭起

模型適配層處理輸入訊息、結構化呼叫、流式事件和介面異常。上下文層為每輪準備目標、約束、當前進度、必要歷史與工具說明；長日誌放外部，返回關鍵摘要和可繼續讀取的位置。

迴圈至少區分四個分支：提出工具呼叫、需要使用者補充、提出完成、執行失敗。工具執行器檢查引數和許可權，再呼叫處理器，返回成功、失敗或未知狀態。動作結果要與呼叫標識關聯並更新任務狀態，不能把“準備執行”寫成“執行成功”。

工具可以從讀檔案、應用補丁和執行檢查開始；後續再按需求接 `MCP` 等外部能力。增加工具前先確定它的輸入、結果、錯誤和副作用，避免只堆能力名稱。

## 怎樣儲存與恢復

任務狀態需要儲存目標、約束、當前階段、產物、已經完成的動作和未決操作。聊天曆史可以作為上下文材料，但不能代替業務狀態。

假設補丁已經寫入檔案，服務在記錄成功前崩潰。恢復時應先檢視檔案和操作記錄，確認補丁是否生效，再決定繼續驗證或重新執行。直接從舊快照重複所有動作，可能造成重複修改或重複業務請求。

檢查點也不等於自動回滾。以 `LangGraph` 為例，恢復中斷時節點會從開頭重新執行，暫停前的副作用可能重複發生；要拆分準備、等待和執行，或使用業務冪等機制。記憶體檢查點只適合單程序演示，跨重啟恢復需要持久儲存。

## 執行控制與驗收怎樣落地

- **執行環境**：限制工作目錄、檔案和網路訪問；許可權由執行層落實，提示詞不形成沙箱。
- **執行控制**：任務與單次工具分別設超時，支援取消，記錄取消後程序或遠端動作的真實狀態。
- **預算**：限制輪數、總時間與費用，發現重複動作且沒有新資訊時停止或調整。
- **可觀測性**：關聯模型呼叫、工具引數、結果、耗時及狀態變化，完整日誌可回查。
- **驗收**：按預定需求核對行為、產物和檢查結果；只生成了總結或測試程序啟動，不等於任務透過。

可以用一個帶故障的任務驗證整套執行層：工具超時、執行後斷連、重啟恢復、使用者中途取消、模型提前聲稱完成，分別檢查狀態是否正確、操作是否重複和剩餘工作能否解釋。

## 追問

**必須有 Todo、長期記憶和多 Agent 嗎？**

不必須。待辦清單能幫助長任務，長期記憶解決跨任務經驗，多 Agent 解決分工；它們都不是最小執行閉環的必選項。

**有 checkpoint 就能保證只執行一次嗎？**

不能。儲存狀態與外部動作通常不是同一個事務。需要動作標識、結果查詢、冪等或業務補償，才能處理兩者之間的失敗視窗。

**回放是否需要重新執行所有工具？**

除錯回放可以讀取歷史結果來分析決策；重新執行可能改變環境，應與只讀回放分開，並標明使用歷史結果還是現場結果。

## 對應教程

- [第 21 章：Agent 智慧體](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/21-Agent%E6%99%BA%E8%83%BD%E4%BD%93.md)：回看模型、工具、狀態和執行迴圈的責任分工。
- [第 25 章：LangGraph 高階特性](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/25-LangGraph%E9%AB%98%E7%BA%A7%E7%89%B9%E6%80%A7.md)：回看檢查點、等待外部輸入與恢復時節點重執行。
- [記憶體檢查點示例](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/%E6%A1%88%E4%BE%8B%E4%B8%8E%E6%BA%90%E7%A0%81-3-LangGraph%E6%A1%86%E6%9E%B6/07-senior/state_persistence/MemoryPersistence.py)：理解狀態快照與 thread_id；程序記憶體示例不等於生產持久化。

## 參考資料

- 國內：[JavaGuide：Harness Engineering 詳解](https://javaguide.cn/ai/agent/harness-engineering.html)：採用模型之外的執行環境、上下文和驗證分工，組織最小閉環與後續模組。
- 國內：[Datawhale：構建你的智慧體框架](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter7/%E7%AC%AC%E4%B8%83%E7%AB%A0%20%E6%9E%84%E5%BB%BA%E4%BD%A0%E7%9A%84Agent%E6%A1%86%E6%9E%B6.md)：借鑑模組分層和輕量起步的設計，說明為何先明確模型、訊息與工具介面。
- 國內：[小林：如何設計一個完整的 Agent Harness？](https://xiaolinnote.com/ai/agent/26_harness_design.html)：採用工具執行、未決操作核對和獨立驗收的過程，展開補丁落盤後崩潰的恢復問題。
- 國內：[AgentScope：State/Session Management](https://doc.agentscope.io/tutorial/task_state.html)：參考執行狀態與會話狀態的儲存載入機制，說明聊天文字不等於完整執行狀態。
- 國外：[Anthropic：Effective harnesses for long-running agents](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents)：採用長任務需要可交接進度與明確完成條件的經驗，說明壓縮聊天本身不足以保證任務持續推進。
- 國外：[LangGraph：Interrupts](https://docs.langchain.com/oss/python/langgraph/interrupts)：核對中斷恢復需要檢查點和同一任務標識、節點會重執行，說明檢查點不提供外部動作只執行一次保證。

---

## [Q-3845] Spring AI 為開發 Agent 提供了哪些核心設計和能力？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-3845
- **考點聚焦**：模型、工具、記憶與觀測抽象。框架統一模型訊息、Prompt與工具介面，再接記憶、檢索和觀測；用一次請求說明哪些由Spring AI處理、哪些業務狀態仍需自建，核所用版本。

## 核心回答

`Spring AI` 為`Java`應用提供統一的**模型介面、呼叫門面和可組合增強能力**，讓模型、工具、記憶、檢索和觀測能夠接進現有`Spring`服務。

核心可以分為四部分：

1. **模型與訊息抽象**：`ChatModel`、`Prompt`、`Message`和模型選項統一基本互動，由不同實現適配模型服務；`ChatClient` 提供構造請求、同步呼叫、流式輸出和結果轉換的門面。
2. **`Advisor`增強鏈**：在模型呼叫前後組合記憶、`RAG`、日誌、重試及自定義邏輯。執行順序決定每一步看到哪些訊息與上下文。
3. **工具呼叫**：用 `@Tool` 或 `ToolCallback` 描述工具，模型提出呼叫，應用執行`Java`方法或業務API，再把結果交回模型繼續生成。
4. **資料與執行整合**：`Embedding`、`VectorStore`和檢索元件連線業務知識，`ChatMemory`組織會話上下文，`Micrometer`觀測與`Spring Boot`自動配置接入現有應用。

它提供Agent的重要積木，任務狀態機、業務許可權、長期任務排程和交付驗收仍要由應用或配套編排元件組織。

## 沿一次請求理解這些能力

以裝置售後問答的設計為例，使用者問“這臺裝置報錯是什麼原因，還在保修期內嗎”。

入口先從業務身份確定使用者及可訪問裝置，校驗會話歸屬，再呼叫`ChatClient`。記憶`Advisor`按會話讀取必要歷史，檢索增強獲取與裝置型號相關的手冊片段，模型讀取這些上下文。若需要保修狀態，模型提出呼叫裝置服務工具，工具再次檢查資源許可權後讀取真實資料，結果回到模型；最後返回帶依據的解釋。

這裡，`ChatClient`組織一次呼叫，`ChatModel`適配模型服務，`Advisor`增強上下文或響應，工具執行器真正訪問業務系統。記憶與檢索的前後順序應按目的配置，不能預設記憶會替檢索自動改寫問題，也不能把檢索過濾引數當成最終鑑權。

## 工具迴圈要注意版本

以當前 `Spring AI 2.0.2` 官方文件為例，`ChatClient`把工具迴圈組織在 `ToolCallingAdvisor` 中，由 `ToolCallingManager` 執行工具，其他`Advisor`透過順序參與每輪或整次呼叫的處理。

較早的1.x路線主要在具體`ChatModel`中處理內部工具執行，1.1也提供名為 `ToolCallAdvisor` 的`Advisor`控制方式。因此講原始碼時，要以專案使用的版本說明誰驅動迴圈，不應把1.x的舊類名和2.x的自動序號產生器制混寫。

無論哪條路線，工具定義和執行都分開：模型看到名稱、描述及引數Schema；業務程式碼持有實際API與憑證。模型請求呼叫不等於被允許執行，外部寫操作還要檢查冪等和回執。

## 記憶、RAG與可觀測性怎樣配合？

`ChatMemory`提供模型當前需要的會話檢視，適合配合視窗和儲存後端。它不等同於完整歷史歸檔、審計日誌或工作流檢查點。每次請求的conversation ID需和可信使用者、業務會話關聯，不能讓多個使用者意外共享預設會話。

`RAG`元件將資料檢索後加入模型上下文。`Embedding`和`VectorStore`解決表示與檢索，引用支援、資料更新、訪問範圍和無答案處理仍需業務設計。

觀測用於關聯`ChatClient`、`Advisor`、模型和工具耗時、錯誤及使用量，幫助判斷慢在檢索、模型還是工具。啟用流式輸出也不代表所有工具自動非阻塞，應檢查實際工具實現與執行執行緒。

## 常見追問

**`Spring AI`與`Spring AI Alibaba`是什麼關係？**

它們是分別維護的專案。`Spring AI`提供基礎模型、工具、`Advisor`等抽象；`Spring AI Alibaba`在其基礎上提供阿里生態整合以及Graph等擴充套件能力。若用到了`Alibaba Graph`的節點和狀態API，應明確歸屬，不能全部稱為`Spring AI`基礎API。

**有工具呼叫就能做生產級Agent嗎？**

工具呼叫讓模型能夠查詢或行動；生產任務還需要生命週期、預算、取消、恢復、許可權及結果驗證。簡單場景可直接組合`ChatClient`與工具，複雜任務再用明確工作流或Agent編排把這些能力連線起來。

## 參考資料

- 國內：[JavaGuide：Spring AI應用實踐：從知識庫問答到工具呼叫](https://javaguide.cn/ai/framework/spring-ai.html)：參考ChatClient、ChatModel、Advisor、Memory、RAG和工具的業務職責，組織售後請求示例。
- 國內：[影子（Spring AI Alibaba Committer）：Spring AI原始碼解讀：chat初體驗](https://java2ai.com/docs/1.0.0.2/spring-ai-sourcecode-explained/chapter-1-chat-first-experience/)：採用ChatClient門面、ChatModel與自動配置的原始碼分工；舊版介面只用於理解職責。
- 國內：[影子（Spring AI Alibaba Committer）：Spring AI原始碼解讀：advisor增強](https://java2ai.com/docs/1.0.0.2/spring-ai-sourcecode-explained/chapter-2-advisor-enhancement/)：參考AdvisorChain與Memory/Repository的關係，解釋呼叫增強和會話檢視的區別。
- 國內：[影子（Spring AI Alibaba Committer）：Spring AI原始碼解讀：tool整合](https://java2ai.com/docs/1.0.0.2/spring-ai-sourcecode-explained/chapter-3-tool-integration/)：採用工具定義、ToolCallback與ToolCallingManager的職責，解釋模型提案和Java執行的分離。
- 國外：[Spring團隊：Chat Client API](https://docs.spring.io/spring-ai/reference/api/chatclient.html)：依據2.0.2官方ChatClient API核對同步/流式門面、請求選項及自動配置。
- 國外：[Spring團隊：Tool Calling](https://docs.spring.io/spring-ai/reference/api/tools.html)：依據2.0.2官方工具架構核對ToolCallingAdvisor迴圈，並與1.1.8 ToolCallAdvisor資料比較。

---

## [Q-1269] 自建 Agent 框架與開源框架有哪些差異？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-1269
- **考點聚焦**：定製控制與維護責任。同任務比較控制權、擴充套件和維護責任，自研解決哪個具體限制，開源可複用哪些機制，用驗證支撐。

## 核心回答

主要差異是**哪些能力由團隊控制，哪些通用工程責任由誰維護**，不能只用“自研更靈活、開源更方便”概括。

開源框架提供模型和工具接入、編排、狀態或協作等能力，可以減少重複實現；代價是理解其抽象、適配業務和跟進版本。自建可以直接圍繞內部工具、許可權、任務狀態和觀測設計介面，但相應的異常、恢復、相容和維護也要自己負責。

首先還要分清“自建”的範圍：內部 SDK 可能只是對開源底座的業務封裝，也可能替換部分執行機制，或者完全自寫迴圈。常見方案是複用成熟元件，再自建業務策略和適配層；是否值得替換底層，要用明確的能力缺口和同條件驗證決定。

## 展開說明

### 1. 先把框架拆成職責，才能比較

可以按模型適配、工具註冊執行、任務編排、上下文、狀態持久化、許可權和追蹤分別說明。內部 SDK 若只增加統一身份注入、工具目錄和日誌格式，底層仍使用開源狀態圖，就應講清“複用了哪些機制、自己增加了哪些能力”。

以 `LangGraph` 為例，它提供狀態、節點、邊及檢查點等低層編排能力，業務仍需要定義狀態欄位、工具許可權、成功條件和外部副作用處理。它能支援暫停恢復，不意味著僅安裝依賴就已經具備持久資料庫和完整業務授權。

反過來，一個封裝了統一業務工具與介面的內部 SDK，也不必實現自己的圖引擎才能有價值。重點是它解決了什麼重複問題，以及底層依賴是否清楚。

### 2. 開發、控制與維護成本怎樣比較？

開源方案能複用生態整合和已有執行機制，但要理解訊息、狀態更新、錯誤和回撥語義；框架抽象不匹配時，可能產生適配程式碼或難排查的行為。升級還要驗證介面、序列化狀態和外掛相容。

自建初期可以更貼近少量業務，但需求增加後，需要持續處理併發狀態、超時取消、失敗重試、檢查點、版本遷移和可觀測性。程式碼由自己維護有利於修改，卻不自動意味著更可靠或更便宜。

效能也應拆開測。模型和外部工具耗時、重複呼叫、上下文大小、持久化策略都可能主導延遲。只有相同任務、模型、工具、恢復保證和併發條件下的比較，才能說明某層封裝是否值得最佳化，不能憑類和依賴少就斷言自研快。

### 3. 一個實際可執行的選擇過程

先列出當前必須支援的流程和約束，例如多步檢索、指定業務許可權、中途暫停和跨程序恢復。用代表性任務驗證開源方案，並標出可透過配置、適配層或擴充套件點滿足的部分。

若核心迴圈和狀態能力合適，就在上層封裝統一的任務、工具、身份和追蹤介面，避免業務到處依賴底層實現細節。若某個抽象持續阻礙業務，先考慮區域性替換；只有確實需要不同的執行模型且團隊能長期維護時，再擴大自研範圍。

驗證不只看正常完成，還看工具失敗、取消、狀態恢復、版本升級，以及任務成功質量、延遲、費用和排障成本。遷移時先保留舊方案作為對照，確認關鍵路徑與恢復語義一致，再逐步替換。

## 常見追問

### 自建框架與 AutoGen、CrewAI 有沒有本質區別？

先對照實際使用的版本和職責：是否依賴模型動態分工，任務和共享狀態怎樣組織，工具如何註冊，異常與恢復由誰處理。如果主要能力相近，差異可能在業務整合、執行控制和內部部署要求；不能只因內部類名不同，就認為發明了另一種 Agent 原理。

### 內部 SDK 和開源框架是同一個東西嗎？

可能存在依賴關係，但要看程式碼邊界。可以說“開源框架負責圖排程和檢查點，內部 SDK 負責企業工具、許可權及日誌約定”，也可能部分元件完全自研。用真實呼叫鏈和模組說明，比籠統回答“都是自研”更清楚。

### 不用框架是不是就沒有依賴風險？

仍有模型 API、資料庫、`HTTP` 客戶端和工具服務等依賴，也有自建實現本身的缺陷與維護風險。只是改變了依賴與責任分佈；應看版本鎖定、相容驗證、可替換邊界和團隊維護能力。

## 對應教程

- [LangGraph 概述與快速入門](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/22-LangGraph%E6%A6%82%E8%BF%B0%E4%B8%8E%E5%BF%AB%E9%80%9F%E5%85%A5%E9%97%A8.md)：介紹圖、狀態與執行時承擔的職責，可用來判斷哪些通用能力適合複用，哪些仍由業務程式碼定義。

## 參考資料

- 國內：[JavaGuide：Harness Engineering](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/agent/harness-engineering.md)：依據模型外資訊、工具、狀態、驗證和恢復的職責，說明正文中自建能力與複用機制的邊界。
- 國內：[zero2Agent：架構設計](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/01-architecture-design/index.md)：採用原生實現與狀態圖方案的控制、持久化和觀測責任比較，說明正文中自建的維護成本。
- 國內：[WeThinkIn：企業 Agent 平臺與產品落地](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/07_%E4%BC%81%E4%B8%9A%E7%BA%A7Agent%E5%B9%B3%E5%8F%B0%E4%B8%8E%E4%BA%A7%E5%93%81%E8%90%BD%E5%9C%B0%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：依據許可權、工具、身份、部署與維護能力等條件，說明正文中業務層與通用元件如何組合選型。
- 國外：[Anthropic：Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)：借鑑框架接入收益與抽象成本的取捨，說明正文中為何要理解底層並按任務需要增加複雜度。
- 國外：[LangChain：LangGraph 概述](https://docs.langchain.com/oss/python/langgraph/overview)：依據低層執行時、上層 Agent 框架與部署平臺的分工，說明正文中不同層次的職責比較。

---

## [Q-2036] 如何看待 DeepSeek Harness？

- **難度**：進階 ｜ **題型**：開放討論 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-2036
- **考點聚焦**：執行時機制與適配收益。按公開版本的外掛、工具、會話狀態與執行能力評價，再用同一任務比較完成質量、故障恢復和維護成本。

## 核心回答

`DeepSeek Harness` 是 DeepSeek 開源的 Agent 執行框架，命令入口是 `dsh`。我比較看重它的 **Everything is a Plugin** 設計：基於 `Cordis`，連模型適配、工具註冊、會話日誌和 Agent 迴圈都作為外掛組合，便於按應用替換其中一層，而不是每次修改整套執行系統。

它的價值主要在可組合的工程底座：用統一服務與事件連線模組，工具執行有引數、策略和結果管線，會話日誌能重建模型看到的歷史。代價是開發者需要理解外掛依賴、作用域、生命週期和配置組合，並承擔具體業務許可權與驗收。

截至 2026 年 11 月，官方仍將其標為開發預覽。我的判斷是適合研究和驗證定製 Agent 路線；是否適合作為專案底座，應以固定版本、同一模型和任務下的實際完成、恢復行為與維護成本來決定，不能從外掛化直接推導效能更好。

## 外掛化具體解決什麼問題

`Cordis` 透過共享上下文提供 `ctx.tools`、`ctx.llm`、`ctx.sessions` 等服務；外掛宣告所需服務，依賴就緒後再載入。事件用於觀察或攔截執行過程，註冊的監聽器和能力在外掛解除安裝時進行清理。

例如為程式碼助手增加企業工單能力，可以註冊查詢工單的工具；若要增加統一稽核規則，可以在工具執行前接入策略；若要切換模型提供方，則實現相應介面卡。這裡的好處是改動沿明確擴充套件點進入，不必把所有業務邏輯寫進 Agent 迴圈。

但“解除安裝可清理註冊”不等於“撤銷已經發生的業務操作”。外掛取消了監聽器，已經提交的工單或寫入的資料不會因此自動恢復，仍需業務冪等、狀態查詢或補償。

## 工具和狀態有什麼值得關注

工具層不只儲存函式名稱。`dsh-tools` 將工具說明與引數契約交給模型，執行前校驗引數，並支援允許、拒絕、詢問等策略以及執行前後的擴充套件點。普通工具失敗會形成可反饋的結果，供後續判斷，而不必直接結束整輪任務。

需要區分宣告與實際執行：當前工具定義中的 `timeoutMs` 只是超時宣告，真正限制截止時間還需要裝配對應超時策略外掛。工具也要合作響應取消訊號，不能僅憑配置裡有超時欄位就認為程序一定會被終止。

會話層採用追加式事件日誌，從記錄中推導模型歷史；壓縮可以改變當前可見內容，同時保留歷史記錄，便於檢查與分叉。`dsh-session` 本身將會話儲存在記憶體，跨程序持久化需要額外後端。事件日誌幫助解釋“模型看到了什麼、發生過什麼”，也不等於所有外部副作用都能自動重放或回滾。

## 我會怎樣評價實際適配收益

以修復一個帶邊界條件的程式碼缺陷為例，固定倉庫、任務、模型和驗收條件，對比現有執行層與 `DeepSeek Harness`：檢查工具能否正確執行，失敗反饋能否幫助繼續，任務中斷後能否恢復，最終改動是否滿足要求。

進一步測外掛更換與升級：替換一個模型介面卡或許可權策略時，需要改多少業務程式碼；外掛解除安裝後是否殘留監聽器；恢復是否重複執行副作用。再結合總耗時、模型和工具呼叫次數、人工修正及版本升級成本判斷收益。

對只需幾個固定介面的小流程，外掛體系可能增加理解成本；對模型、執行環境和策略經常變化的產品，可替換擴充套件點更可能體現價值。這是按任務約束做選擇，不是給所有 Agent 排一個統一名次。

## 追問

**它和 DeepSeek 模型是什麼關係？**

模型負責推理與生成，`Harness` 負責工具、上下文、狀態與執行控制。評價某個模型的能力，與評價這個執行框架是否適合業務，是兩組問題。

**與自己寫一個 while 迴圈相比，多了什麼？**

最小迴圈能連線模型和工具；這裡進一步提供外掛組合、服務依賴、策略擴充套件及會話記錄等基礎結構。是否值得引入，取決於這些共同基礎能否減少自己的維護工作。

**有會話日誌就能無損恢復嗎？**

不能直接保證。先確認持久化後端、落盤時點和中斷狀態，再核對外部動作；未完成寫入的記錄或結果未知的呼叫仍需恢復策略。

## 參考資料

- 國內：[DeepSeek：DeepSeek Harness Architecture](https://github.com/deepseek-ai/deepseek-harness/blob/8bd073392eef6f54e921a093b95076248eb08cbb/docs/architecture.md)：採用模型、工具、會話與迴圈均可替換的架構，以及配置組合和服務擴充套件點，解釋外掛化適合解決什麼問題。
- 國內：[DeepSeek：Cordis Primer](https://github.com/deepseek-ai/deepseek-harness/blob/8bd073392eef6f54e921a093b95076248eb08cbb/docs/cordis-primer.md)：採用依賴注入、服務上下文和可清理註冊的機制，說明生命週期清理與撤銷業務副作用的區別。
- 國內：[DeepSeek：dsh-tools 工具註冊與執行管線](https://github.com/deepseek-ai/deepseek-harness/blob/8bd073392eef6f54e921a093b95076248eb08cbb/packages/core/tools/README.md)：核對引數校驗、策略擴充套件、協作取消及 timeoutMs 僅宣告的限制，說明工具執行需要怎樣驗收。
- 國內：[DeepSeek：dsh-session 會話事件日誌](https://github.com/deepseek-ai/deepseek-harness/blob/8bd073392eef6f54e921a093b95076248eb08cbb/packages/core/session/README.md)：核對追加式日誌、歷史投影、壓縮和記憶體儲存邊界，解釋日誌與跨重啟恢復的關係。
- 國外：[LangChain：The Anatomy of an Agent Harness](https://www.langchain.com/blog/the-anatomy-of-an-agent-harness)：採用模型之外的狀態、工具、環境和驗證責任，組織固定任務比較與工程收益判斷。
- 國外：[Anthropic：Effective harnesses for long-running agents](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents)：採用長任務中提前完成和跨上下文交接的失敗經驗，說明評估需要看持續進展與真實驗收。

---

## [Q-1341] DeepSeek Harness 與 Cursor、Claude Code 有何區別？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-1341
- **考點聚焦**：擴充套件層次與整合維護成本。以替換 Agent Loop 或會話儲存為例，比較 DSH 的外掛組合與 Cursor、Claude Code 的產品擴充套件；再看編碼、執行和差異反饋是否滿足同一任務。

## 核心回答

這裡的 `DeepSeek Harness` 按基於 `Cordis` 的開源專案 `deepseek-ai/deepseek-harness` 來理解，以 **`dsh-v0.2.1-rc.2` 預釋出版**為例。三者都能支撐 Agent 編碼，區別主要在**產品互動與可改造的執行時範圍**。

`DeepSeek Harness` 的特色是把模型適配、工具、會話日誌和 Agent Loop 都做成可組合、可替換的外掛，適合需要改造底層執行方式的開發者。`Cursor` 以編輯器中的編碼、搜尋、修改和結果審查體驗見長；`Claude Code` 提供圍繞倉庫和命令執行的現成 Agent 工作流，也能透過 Skills、`MCP`、Hooks、子 Agent 等擴充套件。

不能概括為“`DeepSeek Harness` 是執行時沒有介面，另外兩個是不能定製的應用”：`DSH` 自帶 Web 等入口，`Cursor` 也有 CLI，`Claude Code` 也有多種介面。真正要比較的是能否滿足任務、需要改哪一層，以及誰承擔整合與維護成本。

## 展開說明

### 1. “一切皆外掛”具體指什麼？

`DSH` 透過 `Cordis` 的共享上下文註冊服務與事件，模型介面卡、工具登錄檔、會話日誌、執行迴圈本身都屬於可組合元件。消費方依賴穩定服務介面，外掛透過依賴與生命週期機制進入或離開執行環境。

因此，定製不只是在提示詞裡增加規則，也可以替換上下文處理、會話儲存或迴圈策略。外掛解除安裝時清理其註冊與受管理資源，有助於控制替換過程；但業務狀態遷移、已經寫入的檔案和外部操作，仍需相應元件處理。

這個版本提供 `web`、`headless`、`sdk` 等 profile，組織不同用途的組合。它既可以作為開發底座，也提供現成應用入口，不能只看“開源執行時”幾個字就認為一切都要從空白介面做起。

### 2. 與 Cursor、Claude Code 的擴充套件有什麼不同？

`Cursor` 和 `Claude Code` 已經把程式碼讀取、修改、命令執行、上下文與互動整合成產品。通常先透過規則、可複用任務流程和外部工具等入口適配團隊工作；`Claude Code` 官方還明確提供 Hooks 與子 Agent 等擴充套件方式。

`DSH` 更突出開放元件的重新組合與實現替換。比如要改變會話事件如何投影成模型歷史，或替換 Agent Loop，研究它的原始碼與外掛介面比較直接。只是要增加一個內部查詢工具或一套程式碼審查規範，現有產品的工具和流程擴充套件可能已經足夠，不必因此改造執行時。

開放程度增加了控制範圍，也帶來外掛依賴、併發、升級和故障排查責任。程序內外掛不會因為被稱為外掛就自動安全，更不能把可以替換元件等同於效能或完成質量必然更好。

### 3. 實際任務中怎樣選擇？

日常改程式碼時，先看程式碼導航、Diff 審查、除錯與開發環境是否順手；需要指令碼、CI 或遠端執行時，確認對應入口、許可權和會話能力。介面偏好只是其中一項，不能直接推出底層是否支援長任務或協作。

若團隊主要需要穩定的編碼助手，優先驗證現成工作流和擴充套件入口。若確實要重新設計工具執行、會話語義、上下文或排程，並願意維護相關實現，可以用 `DSH` 等開放底座做試驗，再驗證業務正確性和執行條件。

比較效果時固定模型、倉庫、任務和工具許可權，記錄成功質量、返工、耗時、費用及操作體驗。不同產品會調優模型和工具配合，不能只換一個相同模型名就認為已經公平比較。

## 常見追問

### Claude Code 不能定製嗎？

可以。Skills、`MCP`、Hooks、子 Agent 等都能改變知識、工具和流程。它們不等同於任意改寫產品內部所有實現；這裡比較的是擴充套件層次和控制範圍，不能簡單說成“一個能擴充套件、另一個完全不能”。

### DeepSeek Harness 是不是 DeepSeek 模型本身？

不是。模型負責推理與生成，Harness 負責工具、上下文、狀態與執行等環境。`DSH` 將模型介面卡也作為元件；具體可接哪些後端、支援哪些能力，要看實際介面卡和版本。

### 外掛化為什麼還需要依賴與清理機制？

外掛可能持有連線、監聽器、定時器和執行狀態。替換提供方時，依賴方何時暫停、舊資源怎樣釋放、新實現失敗怎樣處理，都需要明確。普通外部工具未必需要這種程序內組合；在執行時替換有狀態元件才更能體現它的價值。

## 參考資料

- 國內：[DeepSeek 官方：Harness 架構](https://raw.githubusercontent.com/deepseek-ai/deepseek-harness/687f282e8625c6b8d11ff58211a90524be2e4317/docs/architecture.zh.md)：依據 Cordis、profile、應用入口、服務與執行事件，說明正文中 DeepSeek Harness 的元件和組合方式；範圍固定在 rc.2 版本。
- 國內：[zero2Agent：Cordis 外掛核心](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-deepseek-harness/02-cordis-plugin-kernel/index.md)：依據依賴、事件、生命週期與程序內外掛的維護代價，說明正文中“一切皆外掛”的收益和成本。
- 國內：[JavaGuide：CLI 與 IDE](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai-coding/practices/cli-vs-ide.md)：採用編輯器與終端互動及其融合的分析，說明正文中使用者入口為何不能直接代表底層 Agent 能力上限。
- 國外：[Cursor：Agent 概述](https://cursor.com/docs/agent/overview)：依據指令、工具和模型的協作及程式碼搜尋、修改和命令執行能力，說明正文中 Cursor 的編碼產品定位。
- 國外：[Anthropic：Claude Code 工作機制](https://code.claude.com/docs/en/how-claude-code-works)：依據 Claude Code 的自身 Harness、執行迴圈與公開擴充套件，說明正文中其定製能力及與底層元件替換的邊界。

---

## [Q-0798] 為什麼普通介面查詢不能完全替代 Agent？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-0798
- **考點聚焦**：固定查詢與動態補查。固定查詢用介面即可，需根據中間結果決定補查和行動的任務才顯 Agent 價值；用訂單排障串起區別。

## 核心回答

**固定、明確的查詢，普通介面就可以完成；Agent 的價值是圍繞目標，根據中間結果決定下一步。** 比如“查訂單狀態”直接呼叫介面即可，而“排查訂單遲遲沒發貨的原因，並給出下一步處理建議”，可能需要結合訂單、庫存、物流和業務規則繼續查證。

兩者也不是同一層面的概念：API 是呼叫能力的介面，Agent 是一種任務決策與執行方式。Agent 可以呼叫普通 API，自己也可以透過 API 對外提供服務。普通後端程式同樣能實現多步流程；如果規則足以覆蓋需求，就應優先用程式或 Workflow。

只有當使用者目標表達多樣、下一步依賴實時證據，且模型的語義理解和動態判斷有實際價值時，我才會加 Agent，並用狀態、許可權、預算和結果校驗限制它的執行範圍。

## 展開說明

### 1. 普通查詢解決什麼，任務決策還缺什麼？

查詢介面通常接收明確引數，返回約定資料。呼叫方已經知道要查什麼、引數從哪裡來、結果如何使用。複雜業務介面也可以聚合多個系統並處理分支，並不侷限於“一次查一張表”。

開放任務中，這些問題可能在請求開始時尚不確定：缺哪些引數、應該先查哪類資料、當前結果是否足夠、是否需要追問或換一條路線。Agent 可以把自然語言目標轉換為動作，並根據反饋繼續判斷。但資料讀取、業務寫入和權威校驗仍應交給介面及其背後的系統。

### 2. 用一個補充資料的參考場景說明

假設系統要根據已有申請資料，向客戶補問缺失資訊。固定方案可以由後端查詢缺項，再按規則選擇模板傳送；如果這些規則已經充分覆蓋場景，使用介面和工作流即可。

若客戶的回答是自然語言，還會出現“這個材料我之前交過”“地址剛變更了”等情況，系統就可能需要理解含義、核對已有資料、決定下一項追問。Agent 可以承擔這部分語義判斷，迴圈執行“讀取任務狀態—選擇問題或查詢工具—接收反饋—檢查是否完成”。客戶回覆仍須繫結到正確的任務與問題，避免把其他申請的答案寫進來。

最終資料是否滿足業務條件，由既有規則和業務系統判定。Agent 不能僅憑自己的總結繞過校驗，也不能把“已經發出問題”當作“資料已經補齊”。這只是說明分工的參考方案，具體專案應按真實職責展開。

### 3. 新需求怎樣在 API、Workflow 與 Agent 之間選擇？

先看現有介面和固定規則能否滿足驗收標準。若只是引數提取困難，可以用一次模型呼叫把自然語言轉成結構化引數，再走確定流程；不一定需要持續的 Agent Loop。

若流程順序和分支明確，用後端或工作流組織。若需要根據新證據動態選擇查詢、追問和分析方向，可以把 Agent 放在這些節點，保留其餘確定流程。

最後用同一組任務比較完成質量、錯誤型別、延遲、呼叫成本與維護工作。Agent 增加了模型判斷和迴圈開銷，只有它解決的輸入變化或開放決策值得這些成本，選型才成立。

## 常見追問

### 我用程式碼寫很多 if/else，也能實現，為什麼要 Agent？

能穩定覆蓋需求就可以這樣做。Agent 主要幫助應對難以事先窮舉的語義輸入和證據路徑，但它也會判斷失誤。應比較擴充套件規則的維護成本與模型方案的評測、執行控制成本，而不是把程式碼分支多當成必須使用 Agent 的理由。

### 給查詢介面加一層大模型，就是 Agent 嗎？

不一定。自然語言轉引數、固定查詢、格式化輸出，可以只是一個帶模型節點的流程。通常所說的工具型 Agent，還會根據執行時反饋決定後續動作或結束；是否用某個框架、有沒有長期記憶，都不是必要判據。

### 普通 API 能不能對外提供和 Agent 一樣的效果？

可以。`HTTP` 等介面形式不限制後端內部實現。如果後端已經實現了目標理解、狀態管理、動態工具選擇和反饋迴圈，它本身就承擔了 Agent 的執行職責。因此比較時要看內部任務邏輯，不能只看呼叫入口是不是 API。

## 對應教程

- [Agent 智慧體](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/21-Agent%E6%99%BA%E8%83%BD%E4%BD%93.md)：區分工具的能力封裝與 Agent 的執行決策，用工具反饋迴圈和 Workflow 選型解釋兩者怎樣組合。

## 參考資料

- 國內：[JavaGuide：AI Agent 基礎](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/agent/agent-basis.md)：借鑑固定業務流程與證據驅動排查的比較，說明正文中動態判斷適合放入哪些節點及其成本。
- 國內：[zero2Agent：架構設計](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/01-architecture-design/index.md)：依據設計時流程與執行時工具選擇的區別，說明正文中 Agent 和 Workflow 的控制邊界。
- 國內：[WeThinkIn：AI Agent 基礎](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/01_AIGC%E6%97%B6%E4%BB%A3AI%20Agent%E5%9F%BA%E7%A1%80%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：依據工具選擇、引數、反饋、失敗處理和目標驗證的流程，說明正文中查詢介面如何接入任務閉環。
- 國外：[Anthropic：Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)：採用預定義工作流與模型動態決策的劃分，說明正文中何時值得增加 Agent 的複雜度。
- 國外：[LangChain：Agents](https://docs.langchain.com/oss/python/langchain/agents)：依據模型、工具與執行迴圈的關係，說明正文中 Agent 如何依靠已有函式和介面執行動作。

---

## [Q-0211] 主流 Agent Harness 的核心差異是什麼？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-0211
- **考點聚焦**：執行迴圈與狀態恢復的職責分配。比較誰負責迴圈、工具、狀態恢復和許可權；用同一長任務中斷恢復場景，看框架原生承擔什麼、應用還需補什麼。

## 核心回答

主流Harness的核心差異在於**把多少執行能力與控制責任交給框架，哪些仍由應用實現**。比較應看執行迴圈、工具執行、上下文、狀態恢復、許可權隔離與觀測，而不只是都能不能呼叫工具。

完整編碼產品、可嵌入的通用Harness和底層圖執行時處在不同層次。`Codex`、`Claude Code`更接近帶開發環境互動的編碼執行產品；`DeepAgents`提供可組合的長任務能力；`LangGraph`更強調應用自己定義狀態和控制流。名稱相近，也不能把執行Harness與專門的評測Harness混成同一個東西。

## 按關鍵維度看差異

控制迴圈決定是模型自由選下一步，還是程式碼管理固定階段與條件分支；工具層決定串並行、超時、錯誤與副作用如何處理；上下文層決定如何檢索程式碼、裁剪結果、使用Skill、壓縮歷史和派發子任務。

狀態層要看持久化範圍、檢查點與恢復語義，許可權層要看檔案、終端、網路、憑證與租戶邊界。觀測層則要能回答某次失敗發生在哪一步、使用了什麼輸入和工具、成本與耗時是多少。一個框架有日誌，不等於具備可恢復執行；有沙箱配置，也不等於所有工具都經過同樣邊界。

## 用具體方案作參照

`Claude Code`官方將採集上下文、行動與驗證作為迴圈，檔案、搜尋、終端等工具提供環境反饋。`Codex`公開指南體現了專案指令注入、工具驅動任務和上下文壓縮等編碼Harness設計。比較兩者需要具體版本、模型與部署方式，不能僅憑品牌推斷誰必然更可靠。

`DeepAgents`把檔案系統、上下文管理、子Agent等常用能力組合在一起，減少自行拼裝的工作；計劃能力還存在版本差異，現行文件將其描述為可選配置。`LangGraph`側重底層有狀態編排，適合把確定步驟和模型決策混合，但業務工具、狀態Schema與許可權仍需設計。

## 怎樣做選型實驗

用同一模型或可比模型、相同任務與初始環境，比較任務成功、錯誤恢復、重複工具呼叫、上下文成本和除錯工作量。先對照預設方案，再做元件消融，例如只換工具格式、壓縮或規劃方式；否則無法判斷收益來自模型還是Harness。

低層方案更靈活，但要自行維護更多元件；完整Harness上手快，但可能帶來預設行為和適配限制。合適的方案取決於業務控制需求與團隊維護能力。

## 常見追問

**越厚的Harness越好嗎？** 不一定。模型和任務改變後，曾經有用的規則也可能製造額外呼叫和限制，應透過任務對照決定保留哪些能力。

## 對應教程

- [實戰專案-深度研搜/1-DeepAgents基礎與核心概念](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/%E5%AE%9E%E6%88%98%E9%A1%B9%E7%9B%AE-%E6%B7%B1%E5%BA%A6%E7%A0%94%E6%90%9C/1-DeepAgents%E5%9F%BA%E7%A1%80%E4%B8%8E%E6%A0%B8%E5%BF%83%E6%A6%82%E5%BF%B5.md)：回看框架、執行時與長任務能力的分工。

## 參考資料

- 國內：[JavaGuide：Harness Engineering](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/agent/harness-engineering.md)：借鑑模型與外部執行環境的職責劃分，為正文比較 Harness 的執行支援提供分析主線。
- 國內：[WeThinkIn：編碼Agent執行架構](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/02_%E7%BC%96%E7%A0%81Agent%E4%B8%8EAgentOS%E5%B7%A5%E7%A8%8B%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：採用會話、工具、許可權與觀測的分層，組織正文對各 Harness 執行職責的比較。
- 國內：[zero2Agent：LangChain與LangGraph選型](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/01-architecture-design/index.md)：借鑑底層狀態圖與自研方案的取捨，說明正文中不同封裝層次帶來的控制權和維護成本。
- 國內：[WeThinkIn：Agent Harness工程](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/08_Agent_Harness_Engineering%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：依據任務環境、Runner 與評估的分工，區分正文中的執行 Harness 與評測系統。
- 國外：[OpenAI：Codex Prompting Guide](https://developers.openai.com/cookbook/examples/gpt-5/codex_prompting_guide)：依據專案指令注入與上下文壓縮的公開說明，介紹正文中 Codex 組織這兩類能力的設計。
- 國外：[Anthropic：How Claude Code works](https://code.claude.com/docs/en/how-claude-code-works)：依據工具驅動的上下文采集、行動和驗證迴圈，說明正文中 Claude Code 的執行方式。
- 國外：[LangChain：Deep Agents overview](https://docs.langchain.com/oss/python/deepagents/overview)：依據上下文、檔案、子 Agent 與可選規劃的組合，說明正文中通用 Harness 如何組織長任務能力。

---

## [Q-3290] 專案為什麼選擇當前 Agent 框架？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-3290
- **考點聚焦**：框架能力、約束與原型實測。用專案必須的工具接入、狀態恢復或部署約束篩框架，再做同任務原型比較；說明覆用了什麼以及仍需自行補建的能力。

## 核心回答

專案選 Agent 框架，應先看**工具接入、控制流、狀態恢復、部署與團隊維護**這些約束，再用同任務原型驗證，而不是因為某個框架流行。

以需要“檢索資料、生成草稿、人工審閱、不合格則補查”的專案為選型示例：我會考慮 `LangGraph`，因為共享狀態、節點和條件邊適合表達分支與迴圈，檢查點和中斷機制可以支援恢復與人工介入。若只有一次模型呼叫或固定檢索生成，普通程式碼或較高層元件可能已經足夠。框架複用的是通用執行機制，業務規則、工具契約和驗收仍要自己實現。

## 展開說明

### 從必須滿足的條件篩選

先列真實需求：是否需要迴圈補查、是否等待人工、任務是否跨程序恢復、工具能否接入、資料在哪部署。再看團隊語言、依賴升級、除錯和運維能力。擁有某個功能名不夠，還要確認其實際語義是否滿足業務。

`LangChain` 主要提供模型、工具、檢索等抽象和整合；`LangGraph` 提供更顯式的有狀態編排。兩者可以配合，`LangGraph` 也可以獨立使用。選擇較高層 Agent 迴圈還是自己構圖，取決於是否需要控制每一步狀態與流轉，不是兩者只能選一個。

### 用一條完整任務驗證選型

對同一份資料、工具、模型和驗收問題，比較最小原型。除了正常完成，還測試工具失敗、人工暫停後繼續、服務中斷恢復和重複提交，記錄能否完成、錯誤能否定位、狀態是否正確、時間與呼叫成本。

例如草稿沒有證據，應該補查而不是直接結束；人工改了結論，後續節點應讀取更新狀態。恢復時檢查當前步驟是否重執行，工具寫入使用業務冪等鍵。`LangGraph` 的檢查點不等於外部介面天然“只執行一次”，業務副作用需要自己約束。

### 為什麼有時選擇自己做 Runtime？

如果現成框架在事件協議、工具排程、部署或狀態格式上與專案有明確衝突，可以用較小的自定義迴圈控制這些邊界。但要承擔訊息配對、錯誤處理、取消、狀態儲存、觀測與迴歸的維護成本。

只有少量定製時，優先使用擴充套件介面或在框架外做業務適配；確實需要自建時，說明具體衝突、替代實現及驗證。把“自己寫更靈活”當作理由，無法解釋總成本和可靠性。

## 可能的追問

### 選擇 LangGraph 後，最容易忽略什麼？

狀態欄位的更新方式、並行寫入衝突、檢查點持久化，以及中斷或重試時節點可能重執行。尤其不能把程序內儲存器當成服務重啟後的持久恢復；寫操作在恢復後可能重做，要設計冪等和結果核對。

### 不用框架是不是更容易除錯？

短鏈路可能更直接；複雜狀態與恢復自行實現後也會產生隱性框架。應比較實際問題定位時間、程式碼複雜度和維護負擔，不能只比較初版行數。

## 對應教程

- [第 22 章 LangGraph 概述與快速入門](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/22-LangGraph%E6%A6%82%E8%BF%B0%E4%B8%8E%E5%BF%AB%E9%80%9F%E5%85%A5%E9%97%A8.md)：回看狀態、節點、邊及複雜流程的適用條件。

## 參考資料

- 國內：[Snailclimb：AI 工作流中的 Workflow、Graph 與 Loop](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/agent/workflow-graph-loop.md)：採用State、Node、Edge與迴圈的職責，解釋複雜專案為什麼需要顯式控制流。
- 國內：[WeThinkIn：Agent 設計模式與工作流編排高頻考點](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/03_Agent%E8%AE%BE%E8%AE%A1%E6%A8%A1%E5%BC%8F%E4%B8%8E%E5%B7%A5%E4%BD%9C%E6%B5%81%E7%BC%96%E6%8E%92%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：借鑑按任務確定性、風險和反饋方式選Agent/Workflow，說明選型從約束出發。
- 國內：[datawhalechina：第六章 框架開發實踐](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter6/%E7%AC%AC%E5%85%AD%E7%AB%A0%20%E6%A1%86%E6%9E%B6%E5%BC%80%E5%8F%91%E5%AE%9E%E8%B7%B5.md)：採用框架複用迴圈、工具、狀態與觀測的講解，說明覆用範圍和維護代價。
- 國內：[adongwanai：Agent Harness Engineering](https://github.com/adongwanai/AgentGuide/blob/663d91056d20823e2a2084b8e6a88c7706e8aa85/docs/02-tech-stack/27-agent-harness-engineering.md)：採用缺工具反饋、持久狀態、觀測和成本邊界的故障分類，組織原型驗收。
- 國外：[LangChain：LangGraph overview](https://docs.langchain.com/oss/python/langgraph/overview)：採用官方對LangGraph低層編排及與LangChain關係的定義，核對具名框架能力。
- 國外：[Anthropic：Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)：採用先從簡單方案開始及框架抽象可能遮蔽細節的取捨，解釋何時不用或擴充套件框架。

---

## [Q-1123] 專案如何整合 Spring AI？

- **難度**：進階 ｜ **題型**：專案深挖 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-1123
- **考點聚焦**：模型適配與應用呼叫鏈路。引入對應 Spring AI 模型適配與配置，注入客戶端組織訊息/工具，業務層補許可權、狀態與輸出驗證。

## 核心回答

我會先在 Spring Boot 專案選一個模型提供方的 Starter，用 Spring AI 的 BOM 對齊依賴，再在應用配置裡繫結模型 ID、連線地址和金鑰。Starter 自動配置底層 `ChatModel`，專案的業務服務透過構造器注入 `ChatClient.Builder` 並構造 `ChatClient`。呼叫端只提交系統說明和使用者輸入、處理模型結果。這樣 Controller 還能沿用專案原有的校驗、許可權和錯誤處理，模型接入集中在配置和服務層。

## 最小接入怎麼寫？

下面用 Spring Boot 3.5.15、Spring AI 1.1.8 和 DeepSeek 的模型適配舉例。先在 Maven 的依賴管理中匯入 `org.springframework.ai:spring-ai-bom:1.1.8`，再新增 `org.springframework.ai:spring-ai-starter-model-deepseek`。金鑰和目標模型 ID 由執行環境提供。

```properties
spring.ai.deepseek.api-key=${DEEPSEEK_API_KEY}
spring.ai.deepseek.chat.options.model=${AI_CHAT_MODEL}
```

```java
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.stereotype.Service;

@Service
public class TicketSummaryService {
    private final ChatClient chatClient;

    public TicketSummaryService(ChatClient.Builder builder) {
        this.chatClient = builder.build();
    }

    public String summarize(String ticket) {
        return chatClient.prompt()
                .system("把售后工单概括成一句话，仅根据工单内容。")
                .user(ticket)
                .call()
                .content();
    }
}
```

業務入口先檢查工單存在、當前使用者有權讀取，再傳入摘要服務。摘要供人工檢視。如果要把模型結果寫進工單的某個欄位，可以改用結構化輸出，並由程式校驗所需欄位和長度，滿足業務條件後再儲存。

## 專案裡還需要處理什麼？

- **多模型。** 單模型使用自動配置的 Builder。確實需要接不同模型時，可以為各 `ChatModel` 顯式建立 Client，用名稱區分，在服務內宣告選擇規則。同時核兩端支援的訊息、工具和結構化輸出能力。
- **按使用場景接元件。** 摘要功能一次請求即可完成。需要多輪對話時，按會話標識接記憶；需要查內部售後政策時，接檢索 Advisor 和有許可權的知識來源，再把附帶引用的結果交給介面。
- **驗證配置和失敗路徑。** 用模擬模型介面檢查容器是否注入成功、實際收到什麼模型和訊息，再覆蓋鑑權失敗、超時和空結果。上線可記錄模型、耗時、用量和失敗原因，使用者輸入和金鑰避免直接寫入日誌。

## 對應教程

- [《AI 智慧體從 0 到 1》第 13 章 · 提示詞與訊息模板](https://github.com/didilili/ai-agents-from-zero/blob/96e115d510c76cec7e22598fe6f0449e99b344fd/13-%E6%8F%90%E7%A4%BA%E8%AF%8D%E4%B8%8E%E6%B6%88%E6%81%AF%E6%A8%A1%E6%9D%BF.md)：§2.6 對照 Spring AI 的訊息型別，理解服務裡系統說明與工單內容為何分別組織。

## 參考資料

- 國內：[DeepSeek：Chat Completions API](https://api-docs.deepseek.com/zh-cn/api/create-chat-completion/)：核模型 ID、系統和使用者訊息在實際請求裡的分工。
- 國內：[Spring AI Alibaba：生態整合](https://www.java2ai.com/integration/)：對照按提供方選擇 Starter，以及按需接知識庫、檢索與工具的依賴邊界。
- 國內：[倪東林：用 Spring AI 與 DeepSeek 搭智慧客服](https://nidonglin.com/posts/spring-ai-smart-customer-service/)：參考實踐中的 ChatClient Bean、會話記憶 Advisor 和業務服務分工，區分一次摘要與多輪客服。
- 國內：[騰訊雲日誌服務：接入 Spring AI 資料](https://cloud.tencent.cn/document/product/614/139887)：參考模型、工具與檢索的觀察關係，明確監測模型呼叫和業務入口各需哪些資訊。
- 國外：[Spring AI 1.1：Chat Client API](https://docs.spring.io/spring-ai/reference/1.1/api/chatclient.html)：核 Builder 的自動配置、同步呼叫，以及多模型 Client 的組裝方式。
- 國外：[Spring AI 1.1.8：DeepSeek Chat 參考文件](https://github.com/spring-projects/spring-ai/blob/v1.1.8/spring-ai-docs/src/main/antora/modules/ROOT/pages/api/chat/deepseek-chat.adoc)：核版本對應的 Starter、連線和預設模型配置屬性。

---

## [Q-3833] 為什麼在 Java 專案中選擇 Spring AI Alibaba 或 Spring AI 開發智慧體？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-3833
- **考點聚焦**：Spring 生態複用與整合成本。若現有系統以Java/Spring為主，可複用依賴注入、運維與模型工具適配；用實際狀態控制和整合成本對照，而非框架名稱決定架構。

## 核心回答

如果現有系統已經用 Java 和 Spring Boot，選 Spring AI 的主要理由是**把模型應用接進現有的依賴注入、業務服務、測試和觀測體系**。業務程式碼可以透過 `ChatClient` 連線聊天模型，把已有的 Java 服務包裝為有明確輸入和輸出的工具，許可權和資料訪問仍由業務層負責。需要 DashScope 原生適配，或確實要把多個 Agent、審批和可恢復步驟組成一條流程時，再評估 Spring AI Alibaba 的擴充套件和編排元件。

## 一個已有 Spring 服務怎樣逐步接入？

以一個只讀的訂單助手為例，現有訂單介面、租戶過濾、許可權校驗和監控都已經用 Spring 實現。

| 要解決的問題                           | 元件與取捨                                                                                                               |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| 查詢訂單後生成摘要                     | 可用 Spring AI 的 `ChatClient`，原有訂單服務繼續負責取數和許可權。流程固定時，應用程式碼先查訂單，再把允許顯示的欄位交給模型 |
| 根據問題選擇查訂單或查物流             | 把兩個動作定義成工具。工具由 Spring Bean 呼叫現有服務，複用相同的輸入校驗、許可權與異常分類                                |
| 需要通義模型的專用功能                 | 使用相應的 DashScope 適配並在模型層裝配，單獨核對模型版本和流式、結構化輸出、工具呼叫等實際支援情況                      |
| 多階段任務還要等待人工確認或從斷點恢復 | 評估 Spring AI Alibaba 的 Agent、Graph 和持久檢查點，把可預測的校驗和審批邊界寫程序序                                    |

Spring AI Alibaba 的公開 Supervisor 示例把日曆和郵件子 Agent 包裝成父 Agent 可呼叫的工具。它的 POM 同時管理 Spring AI、Spring AI Alibaba 及擴充套件的版本，並引入 DashScope 和 Agent Framework。這個示例適合說明多個元件怎麼整合。若應用只需要固定取數後做一次摘要，先用一個模型呼叫就能保留 Spring 專案的主要收益，依賴也更少。

## 怎樣證明選擇降低了整合成本？

可以先寫一個小對照。業務呼叫接收通用 `ChatModel`，用測試替身檢查輸入和結果，替換底層模型時逐項迴歸結構化輸出、工具引數、流式結束和錯誤處理。共享介面使呼叫入口容易複用，實際模型能力、引數與限流仍需分別驗證。上線前再看現有配置體系能否管理模型地址與超時、追蹤能否區分業務服務和模型耗時、一個失敗的工具呼叫能否按既有規則降級。選擇帶檢查點的編排後，還應驗證真實的階段恢復，不能只透過一次成功問答就判斷整合完成。

## 對應案例

- [Spring AI Alibaba v2.0.3.0：Supervisor 示例](https://github.com/alibaba/spring-ai-alibaba/tree/v2.0.3.0/examples/multiagent-patterns/supervisor)：核對 Spring Boot 入口、子 Agent 工具包裝及 POM 中模型與框架的依賴分工。

## 參考資料

- 國內：[Spring AI Alibaba：2.0.x 快速開始](https://java2ai.com/docs/2.0.x/quick-start/)：核對模型、工具、Agent 與會話狀態的連線方式。
- 國內：[楊賽：企業級場景中大模型應用開發工具的選型分析](https://www.sdie.org.cn/staticjt/upload/file/20260122/1769045461651131.pdf#page=6)：參考部署、治理、可觀測性和擴充套件等選型維度。
- 國內：[騰訊雲開發者社群：Spring AI 接入混元的實踐](https://developer.cloud.tencent.com/article/2724739)：參考 Java 應用複用 Spring 呼叫與流式介面接入其他模型的案例。
- 國內：[觀測雲：Spring AI 與 Spring AI Alibaba 接入實踐](https://www.guance.com/learn/articles/SpringAI-SpringAIAlibaba)：參考把模型耗時、工具呼叫和 Token 用量納入 Java 服務觀測。
- 國外：[Spring AI：Chat Client API](https://docs.spring.io/spring-ai/reference/api/chatclient.html)：核對 `ChatClient` 與模型、工具及配置擴充套件的關係。
- 國外：[Spring Boot：Observability](https://docs.spring.io/spring-boot/reference/actuator/observability.html)：核對現有 Micrometer 指標和追蹤基礎設施的複用條件。

---

## [Q-4048] 為什麼選擇 LangGraph，而不是 LangChain 或其他編排框架？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-4048
- **考點聚焦**：顯式狀態圖與迴圈恢復。用State、節點與邊顯式管理分支、迴圈和中斷恢復，適合需精細控制的長流程；LangChain高層Agent可建立在LangGraph上，不能說它只支援直線。

## 核心回答

選擇`LangGraph`，通常是專案需要**顯式狀態、分支迴圈、中斷恢復或跨步驟協作**，希望把流程控制與模型區域性決策分開。它用狀態、節點和邊組織執行，便於觀察某次任務走到哪裡、為什麼回退，以及怎樣從已有結果繼續。

`LangChain`與`LangGraph`不是簡單替代關係：當前`LangChain`提供模型、工具和`create_agent`等較高層能力，Agent執行建立在`LangGraph`之上；需要自定義業務控制流時才直接編排`LangGraph`。不能用“`LangChain`只能做直線、不能迴圈”概括現行框架。

## 結合需求說明選型

以研搜方案為設計示例，狀態儲存問題、證據清單、草稿、稽核意見和預算；節點分別做檢索、綜合和檢查；根據證據是否足夠決定補查還是輸出。若需要暫停等待輸入或失敗後續跑，檢查點能保留圖狀態，而不是重新執行全部已完成步驟。

但恢復圖狀態不等於外部動作恰好執行一次。寫工單、發通知等仍要使用業務冪等鍵或回執核對；資料庫、檔案和遠端服務是否恢復，也取決於具體基礎設施。使用`InMemorySaver`只能儲存程序內狀態，不能把它描述成重啟後可恢復。

## 與其他方案怎樣取捨

標準工具呼叫Agent優先看`LangChain`的高層入口；固定的短資料流可用普通函式、鏈或現有工作流；對複雜狀態和恢復有明確要求時，再用`LangGraph`。需要更完整的長任務能力，還可以評估`DeepAgents`等Harness，而不是自己從零拼所有元件。

如果已有可靠工作流平臺，主要任務是跨服務排程或長事務，也應比較其成熟的排程、重試與運維能力。自研迴圈能更直接控制協議與效能，但狀態、回放、並行合併和恢復都需要團隊自行維護。

## 成本與短板

圖模型增加了狀態Schema、reducer、檢查點生命週期和版本相容的學習成本。並行節點寫同一欄位需要明確歸併策略；大量節點或冗長狀態也會增加除錯與儲存成本。它不會自動解決模型幻覺、許可權和業務正確性。

選型時用相同業務樣例比較實現複雜度、失敗恢復、可觀測性、耗時和維護成本。真正的理由應是某個專案需求被滿足，而不是“更先進”或“大家都在用”。

## 對應教程

- [22-LangGraph概述與快速入門](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/22-LangGraph%E6%A6%82%E8%BF%B0%E4%B8%8E%E5%BF%AB%E9%80%9F%E5%85%A5%E9%97%A8.md)：回看非線性控制流、顯式狀態與框架分工。

## 參考資料

- 國內：[JavaGuide：Workflow、Graph與Loop](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/agent/workflow-graph-loop.md)：依據狀態、節點、邊與並行更新語義，說明正文中圖編排提供的控制能力。
- 國內：[zero2Agent：LangChain與LangGraph選型](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/01-architecture-design/index.md)：採用狀態圖與自研的取捨維度，組織正文中的方案比較；舊 LangChain 能力描述按現行官方介面糾正。
- 國內：[WeThinkIn：Agent設計模式](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/03_Agent%E8%AE%BE%E8%AE%A1%E6%A8%A1%E5%BC%8F%E4%B8%8E%E5%B7%A5%E4%BD%9C%E6%B5%81%E7%BC%96%E6%8E%92%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：採用框架與工作模式的分層，解釋正文中上層 Agent 封裝與底層圖編排的職責差別。
- 國外：[LangGraph：Overview](https://docs.langchain.com/oss/python/langgraph/overview)：依據官方定位，說明正文中 LangGraph 的底層執行能力及其與上層框架的分工。
- 國外：[LangChain：Overview](https://docs.langchain.com/oss/python/langchain/overview)：依據現行 create_agent 與生態關係，糾正正文中將 LangChain 理解為只支援線性鏈的誤區。

