---
title: "Agent 原理與系統｜MCP、A2A 與工具協議"
category: "agent"
topic: "MCP、A2A 與工具協議"
questionCount: 14
source: "https://github.com/didilili/mianstack"
---

# Agent 原理與系統｜MCP、A2A 與工具協議

本原件完整彙整面棧 MianStack「**Agent 原理與系統 → MCP、A2A 與工具協議**」專題下全部 **14 篇已作答精華題解**（繁體中文版）。

---

## [Q-3785] 當前主流 Agent 框架（LangGraph、AutoGen、CrewAI、Dify）的核心設計理念和適用場景分別是什麼？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3785
- **考點聚焦**：狀態圖、角色協作與應用編排。LangGraph 側重有狀態執行，CrewAI 側重角色協作，Dify 提供應用工作流；AutoGen 已歸檔，應結合其歷史設計與維護狀態判斷適用性。

## 核心回答

這四類方案的主要差異是控制流程的方式和產品層次：`LangGraph` 用狀態、節點和邊顯式編排；`AutoGen` 以訊息驅動的 Agent 協作見長；`CrewAI` 用角色、任務和團隊組織協作，並由 `Flows` 管理狀態和事件；`Dify` 則是包含視覺化工作流、模型、知識庫和應用釋出的開發平臺。

需要精細控制分支、恢復與人工介入時，優先評估 `LangGraph`；任務自然對應研究、寫作、稽核等角色時，可評估 `CrewAI`；希望以配置和視覺化方式快速交付應用時，可評估 `Dify`。`AutoGen` 適合理解訊息式多 Agent 設計和維護存量系統，但截至 2026 年 11 月，官方已將專案歸檔，新專案指向 `Microsoft Agent Framework`，選型時必須考慮這一變化。

## 核心抽象與代價

| 方案      | 核心設計                                        | 典型場景                            | 需要注意                                       |
| --------- | ----------------------------------------------- | ----------------------------------- | ---------------------------------------------- |
| LangGraph | 共享狀態、節點、邊和執行時                      | 稽核、迴圈修正、長任務恢復          | 需要自己設計狀態更新、持久化後端和業務整合     |
| AutoGen   | Core 訊息與事件、AgentChat 團隊協作、擴充套件元件   | 存量多 Agent 會話、程式碼執行協作研究 | 舊新版本差異及當前歸檔狀態，避免照搬舊教程 API |
| CrewAI    | Agents、Tasks、Crews，加 Flows 的事件和狀態控制 | 研究報告、多角色內容生產與審查      | 角色增加會帶來額外呼叫、交接和終止控制成本     |
| Dify      | 視覺化節點與應用配置，連線模型、知識和工具      | 企業問答助手、業務流程與應用原型    | 平臺提供入口，複雜業務邏輯、許可權和運維仍需落實 |

這只是各自最突出的抽象，不是互斥能力清單。`LangGraph` 也能組織多 Agent；`CrewAI` 不只是讓角色聊天；`Dify` 的工作流也能放入動態決策節點。平臺與程式碼框架不完全位於同一層，不能只按功能勾選數比較。

## 用同一項任務檢驗選擇

假設要生成一份需要人工稽核的行業報告。

採用 `LangGraph`，可以把蒐集、起草、審閱、補證據和人工確認建成節點，將資料、草稿和稽核意見放進狀態，透過條件邊決定回到哪一步。優勢是路徑與狀態顯式；成本是這些業務模型需要自己定義。

採用 `CrewAI`，可以讓研究員收集證據、寫作者生成草稿、稽核者檢查，再由 `Flow` 控制階段、狀態和繼續條件。優勢是分工表達直觀；需要檢查交接是否丟失來源，多個角色是否只是在重複同一份判斷。

採用 `Dify`，可以在視覺化畫布連線檢索、模型、程式碼或條件節點，並透過應用介面交付。`Workflow` 面向一次輸入到結果的處理，`Chatflow` 加入會話互動。是否支援某種中斷、部署和許可權能力，要核對所用版本及具體應用形態。

對已有 `AutoGen` 系統，可以沿團隊訊息、發言選擇與終止條件解釋協作；新建系統時應先評估受維護的後繼方案，並驗證遷移對工具、狀態和行為的影響。

## 追問

**怎樣做實際選型驗證？**

給各方案同一份任務、工具、模型和驗收標準，比較完成率、人工介入、恢復行為、延遲、費用和維護改動量。演示成功與長期可維護是不同證據。

**多 Agent 一定優於單 Agent 嗎？**

不一定。只有角色獨立性、許可權或上下文隔離帶來收益時才值得拆分；小任務可能只是增加呼叫和溝通成本。

**視覺化平臺意味著不用寫後端嗎？**

不意味著。平臺能編排已有能力，業務 API、身份、許可權、資料口徑和副作用處理仍需要實際實現。

## 對應教程

- [第 22 章：LangGraph 概述與快速入門](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/22-LangGraph%E6%A6%82%E8%BF%B0%E4%B8%8E%E5%BF%AB%E9%80%9F%E5%85%A5%E9%97%A8.md)：回看狀態、節點、邊及圖編排適用場景。
- [第 3 章：平臺型智慧體開發](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/3-%E5%9F%BA%E4%BA%8ECoze%26Dify%E5%B9%B3%E5%8F%B0%E7%9A%84%E6%99%BA%E8%83%BD%E4%BD%93%E5%BC%80%E5%8F%91.md)：回看 Dify 的 Agent、知識庫和工作流應用入口；當前能力以官方版本核對為準。

## 參考資料

- 國內：[Datawhale：框架開發實踐](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter6/%E7%AC%AC%E5%85%AD%E7%AB%A0%20%E6%A1%86%E6%9E%B6%E5%BC%80%E5%8F%91%E5%AE%9E%E8%B7%B5.md)：參考多 Agent 對話與圖編排的設計差異，組織橫向比較；其舊版本描述不作當前版本依據。
- 國內：[JavaGuide：AI 工作流詳解](https://javaguide.cn/ai/agent/workflow-graph-loop.html)：採用狀態、節點、邊及迴圈條件的解釋，說明精細流程控制與簡單角色分工的差別。
- 國內：[小林：你瞭解過哪些 AI Agent 開發框架？](https://xiaolinnote.com/ai/langchain/agent_frameworks.html)：採用圍繞業務難點和抽象層次選型的思路，說明程式碼框架與應用平臺不能只按功能數比較。
- 國內：[然兮：AutoGen，微軟的多 Agent 對話方塊架](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-survey/13-autogen/index.md)：借鑑輪流協作團隊與終止條件的例子，組織存量 AutoGen 系統中需要解釋的協作邊界。
- 國外：[Microsoft：AutoGen 架構與維護狀態](https://github.com/microsoft/autogen)：核對 Core、AgentChat、Extensions 分層及專案已歸檔的當前官方宣告，限定 AutoGen 適用範圍。
- 國外：[CrewAI：Introduction](https://docs.crewai.com/v1.15.35/en/introduction)：核對 Flows 管狀態和事件、Crews 完成協作任務的當前設計，避免把 CrewAI 僅說成角色聊天。
- 國外：[LangGraph：Overview](https://docs.langchain.com/oss/python/langgraph/overview)：核對圖執行時、持久化與人工介入的定位，說明 LangGraph 的控制能力與實現責任。
- 地區未明確：[Dify：Workflow & Chatflow](https://docs.dify.ai/en/cloud/use-dify/build/workflow-chatflow)：核對 Workflow 和 Chatflow 的互動與節點差異，說明 Dify 作為應用平臺的交付方式。

---

## [Q-7073] Function Calling、Skill 與 MCP 分別解決什麼問題，如何組合使用？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-7073
- **考點聚焦**：呼叫表達、任務方法與外部連線。沿一次任務區分模型生成呼叫、Skill 提供操作方法和 MCP 發現呼叫外部能力，說明三者如何協作。

## 核心回答

`Function Calling`、Skill 和 `MCP` 解決執行鏈上的不同問題，可以組合，也可以分別使用。

- **`Function Calling`** 讓模型按工具定義輸出呼叫意圖和結構化引數，應用再校驗、執行對應函式，並把結果返回模型。
- **Skill** 封裝完成一類任務的方法，包括適用條件、步驟、規則及可選指令碼和資料，幫助 Agent 知道怎樣組織任務。
- **`MCP`** 是宿主接入外部工具、資源和提示模板的協議，讓不同服務用共同的發現與呼叫方式連線到應用。

例如審查一個 PR：Skill 規定先讀改動、檢查關鍵風險、再生成報告；模型透過 `Function Calling` 請求“獲取 PR diff”；宿主中的 `MCP` 客戶端把請求轉發給 Git 服務，取得結果後繼續審查。真正執行、認證和許可權檢查由應用及服務端承擔。

## 三者怎樣區分？

| 物件               | 主要解決的問題                       | 通常承載什麼                                 | 不自動負責什麼                   |
| ------------------ | ------------------------------------ | -------------------------------------------- | -------------------------------- |
| `Function Calling` | 模型如何表達要呼叫哪個能力及其引數   | 工具名稱、引數 Schema、呼叫請求與結果關聯    | 真實執行、訪問授權與業務正確性   |
| Skill              | 一類任務如何執行與驗收               | `SKILL.md`、流程、邊界、指令碼、資料與模板     | 工具安裝、賬號許可權與強制狀態控制 |
| `MCP`              | 應用如何以統一協議發現並接入外部能力 | 客戶端/服務端訊息、Tools、Resources、Prompts | 模型如何推理、任務如何規劃       |

`Function Calling` 並不要求函式執行在遠端服務。應用直接執行本地的 `calculate_total()`，也可以完成一次工具呼叫。

`MCP` 同樣不是模型內建的網路理解能力。宿主建立連線、取得工具描述，再適配為模型能夠使用的工具格式；具體模型無需自己實現 `MCP` 客戶端。

## 用程式碼審查串起一次呼叫

1. 使用者提交 PR 地址與審查範圍，Agent 選擇並讀取程式碼審查 Skill。
2. 技能規定需要檢查變更範圍和相關呼叫路徑。宿主已經透過 `tools/list` 等機制發現 Git 服務提供的工具，將所需名稱與 `inputSchema` 暴露給模型。
3. 模型生成類似 `get_pr_diff` 加 PR 標識的呼叫請求。宿主校驗引數、身份與許可權，再透過 `MCP` 的 `tools/call` 請求服務端。
4. 服務端獲取 diff 並返回結果；宿主按模型介面的要求關聯呼叫與結果，Agent 繼續閱讀相關檔案或呼叫測試工具。
5. Agent 根據技能中的標準形成問題報告。是否釋出評論是另一項有副作用的動作，應使用對應許可權與執行規則。

其中 `get_pr_diff` 只是示例工具名；不同服務端提供的名稱和引數各不相同。工具結果過長時，應按任務讀取片段，而不是把整個倉庫一次送入模型。

## 怎樣組合才合適？

只有一個穩定的內部介面時，直接定義函式並使用 `Function Calling` 就很清楚。需要多個宿主共享資料庫、Git 或檔案服務時，`MCP` 有助於統一接入；重複出現的專業流程再沉澱為 Skill。

純寫作 Skill 可以不呼叫任何外部工具；本地函式呼叫可以沒有 `MCP`；一個 `MCP` 工具也可以在沒有 Skill 的任務中被呼叫。不存在所有任務都必須經過“`Function Calling` 升級成 `MCP`，再升級成 Skill”的順序。

上下文成本也要按實際實現衡量。Skill 可以漸進載入，`MCP` 工具也可以由宿主篩選和延遲暴露；不是協議規定所有工具定義必須一次塞入上下文。

## 對應教程

- [27-Skills技能與AI程式設計工具實踐](https://github.com/didilili/ai-agents-from-zero/blob/96e115d510c76cec7e22598fe6f0449e99b344fd/27-Skills%E6%8A%80%E8%83%BD%E4%B8%8EAI%E7%BC%96%E7%A8%8B%E5%B7%A5%E5%85%B7%E5%AE%9E%E8%B7%B5.md)：回看技能包、目錄結構、漸進載入與工具協作。

## 參考資料

- 國內：[Guide / JavaGuide：Agent Skills 是什麼？和 Prompt、MCP 到底差在哪？](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/agent/skills.md)：採用技能發現、正文載入和工具執行的職責劃分，解釋任務方法如何進入執行鏈。
- 國內：[Datawhale：如何寫出好的 Skill](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/Extra-Chapter/Extra08-%E5%A6%82%E4%BD%95%E5%86%99%E5%87%BA%E5%A5%BD%E7%9A%84Skill.md)：採用主檔案、參考資料、指令碼和模板的分工，說明具體執行步驟與資源怎樣一起組織。
- 國內：[AgentScope（中國阿里巴巴團隊）：Agent Skill](https://doc.agentscope.io/tutorial/task_agent_skill.html)：依據註冊技能摘要並提供讀檔案工具的實現，說明宿主發現技能與讀取正文的條件。
- 國內：[小林 coding：MCP 和 Agent Skill 的區別是什麼？](https://xiaolinnote.com/ai/tools/10_mcp_vs_skill.html)：借鑑程式碼審查場景，解釋技能提供方法、工具完成具體動作的協作。
- 國外：[Agent Skills 開放規範（Anthropic發起）：Agent Skills Specification](https://agentskills.io/specification)：依據開放格式核對SKILL.md、name和description及可選資源，不把平臺擴充套件當作必填欄位。
- 國外：[Anthropic：Equipping agents for the real world with Agent Skills](https://www.anthropic.com/research/equipping-agents-for-the-real-world-with-agent-skills)：採用分層讀取、指令碼執行和基於任務觀察迭代的機制，說明技能複用的收益與邊界。
- 國外：[Model Context Protocol：MCP 2025-11-25 Server Tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools)：依據MCP的tools/list、inputSchema與tools/call，說明工具發現和實際呼叫由客戶端與服務端協作完成。

---

## [Q-5092] 外部能力透過 API、CLI 或 MCP 接入 Agent 時如何選擇？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-5092
- **考點聚焦**：介面適配與呼叫體驗。業務系統直接整合可用 API，已有成熟本機工具可封裝 CLI，多 Agent/客戶端複用工具發現與呼叫可用 MCP；按許可權、結構化錯誤與執行環境選擇，協議不替代服務端鑑權。

## 核心回答

選擇依據是已有能力、呼叫方和執行環境。`API` 適合自有服務直接整合，便於控制請求、認證和錯誤；已有成熟命令列能力且環境可控時，可以封裝 `CLI`；多個相容宿主需要統一發現和呼叫能力時，`MCP` 更有複用價值。

這幾種方式可以組合：`MCP Server` 內部呼叫業務 `API` 或執行已有 `CLI`，Agent 再透過工具呼叫使用它。`Function Calling` 負責讓模型給出結構化呼叫意圖，`Skill` 可以補充任務方法。協議名稱不決定許可權、可靠性或效能，具體執行端仍要處理這些問題。

## 在同一需求下比較

以“查詢訂單並匯出對賬資料”為例：

| 條件                               | 傾向選擇               | 需要承擔的工作                                 |
| ---------------------------------- | ---------------------- | ---------------------------------------------- |
| 訂單系統已有穩定介面，自有後端使用 | 直接接 API，再包裝工具 | 引數與響應適配、身份傳遞、超時和錯誤對映       |
| 已有可輸出結構化結果的對賬命令     | 封裝 CLI               | 版本安裝、程序管理、退出碼、輸出解析與路徑限制 |
| 多個支援 MCP 的宿主共用對賬能力    | 提供 MCP 接入層        | 工具發現與呼叫契約、客戶端相容、身份與服務運維 |

有 `API` 不等於要把所有底層介面直接給模型。可以提供面向任務的工具，例如“按日期匯出對賬資料”，由執行層完成分頁、欄位篩選與結果儲存。工具說明應讓模型知道適用場景、引數和限制。

## CLI 怎樣包裝才可靠

優先傳遞獨立引數列表，避免拼接含使用者內容的 `shell` 字串。固定允許執行的命令和工作目錄，設定超時，捕獲退出碼及 `stdout`、`stderr`，讓業務輸出與診斷日誌有清晰分工。

命令返回零退出碼後，還要檢查預期結果或輸出檔案；非零退出碼需要對映成模型能理解的錯誤。執行超時不能自動說明遠端業務操作沒發生，例如命令可能已經提交了匯出任務，只是沒等到響應，應先查詢任務狀態。

`CLI` 完全可以處理認證。憑證可以由受控配置、系統憑證庫或執行端環境注入，模型只需要業務引數；同時要避免金鑰出現在命令輸出、日誌和工具結果中。

## MCP 增加了什麼，沒增加什麼

`MCP` 統一工具描述、發現和呼叫訊息，減少各宿主分別定義接入協議的成本。仍需核對協議版本、客戶端支援、傳輸方式和返回呈現；不能把“支援 MCP”理解為所有特性都相容。

本地 `stdio` 服務和遠端 `HTTP` 服務是部署選擇，不能簡單等同於“CLI 只能本地、MCP 只能遠端”。遠端受保護服務可按 `MCP` 的授權規範處理訪問；本地服務通常從環境或受控執行上下文取得憑證。業務服務還需要核對呼叫者能訪問哪些訂單。

是否採用 `MCP`，最終看標準接入收益是否超過新增協議和運維成本。只有一個可控客戶端、工具數量很少時，直接整合可能更省事。

## 追問

**MCP 一定比 CLI 更慢嗎？**

不能只憑名稱判斷。程序啟動、網路、依賴載入和業務處理都可能佔主要耗時；`MCP` 可以包裝常駐服務，也可能每次啟動一個命令。需要在同一任務下測量。

**CLI 能否不讓模型感知金鑰？**

可以，由執行端取得憑證後呼叫服務，工具引數不暴露金鑰欄位，結果和日誌也應脫敏。`MCP` 同樣需要這種執行端設計。

**已有 CLI 之後還要不要重寫 MCP 業務邏輯？**

通常可以複用：服務端校驗協議引數，呼叫原命令，再把退出狀態和業務結果轉換為協議結果；只在命令介面不適合複用或服務化時再考慮重構。

## 對應教程

- [第 20 章：MCP 模型上下文協議](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/20-MCP%E6%A8%A1%E5%9E%8B%E4%B8%8A%E4%B8%8B%E6%96%87%E5%8D%8F%E8%AE%AE.md)：回看 Host、Client、Server 分工與天氣服務；本文涉及的新協議行為另依據官方文件補充。

## 參考資料

- 國內：[小林：Agent 接入工具時應該如何選擇 CLI 或 MCP？](https://xiaolinnote.com/ai/tools/20_cli_vs_mcp.html)：採用接入複用、部署位置與執行成本分別比較的方法，組織 API、CLI 和 MCP 的條件化選擇。
- 國內：[JavaGuide：什麼是 Model Context Protocol？](https://javaguide.cn/ai/agent/mcp.html)：採用 MCP 負責接入而非業務執行的分層，以及客戶端相容邊界，說明協議增加和不增加的能力。
- 國內：[Datawhale：智慧體通訊協議](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter10/%E7%AC%AC%E5%8D%81%E7%AB%A0%20%E6%99%BA%E8%83%BD%E4%BD%93%E9%80%9A%E4%BF%A1%E5%8D%8F%E8%AE%AE.md)：採用重複適配與統一能力發現的動機，解釋多個宿主共享工具時為什麼考慮協議層。
- 國內：[AgentScope：MCP](https://doc.agentscope.io/tutorial/task_mcp.html)：參考客戶端獲取遠端工具並註冊到執行工具集的方式，說明 MCP 可以封裝已有後臺能力。
- 國外：[MCP：Authorization（2026-07-28）](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)：核對 HTTP 授權與 stdio 執行環境憑證的區別，說明採用協議仍需服務端身份和業務許可權。
- 國外：[Python：subprocess — Subprocess management](https://docs.python.org/3/library/subprocess.html)：核對引數列表、超時、退出碼和標準輸出的程序管理機制，說明 CLI 包裝需要處理的真實狀態。

---

## [Q-7075] A2A 協議的核心架構和主要元件有哪些，如何協作？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-7075
- **考點聚焦**：能力發現、任務與產物交接。沿客戶端發現遠端 Agent、提交訊息或任務、接收狀態和產物說明協議物件與通訊職責。

## 核心回答

A2A 把協作雙方分成發起請求的 **A2A 客戶端**和接受委託的**遠端 Agent**。客戶端先透過 Agent Card 瞭解對方的能力和連線方式，再用 Message 傳送需求。遠端 Agent 可以直接返回一條訊息，也可以建立有狀態的 Task。客戶端透過任務 ID 跟進進度、補充必要資訊，遠端 Agent 把可交付結果放進 Artifact。協議約定了雙方怎樣交換這些資料，遠端 Agent 仍可自行選擇模型、工具和內部流程。

## 一次委託怎樣從發現走到交付？

以 A2A v1.0.1 為例，閱讀應用把生成讀書報告的請求交給另一個 Agent。

| 階段       | 主要物件         | 應用如何處理                                                                                                                                           |
| ---------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 發現能力   | Agent Card       | 從對方的公開發現端點、登錄檔或配置中獲得卡片，檢視是否提供「生成讀書報告」技能，選擇雙方支援的協議繫結與服務地址，按卡片和實際端點的要求認證           |
| 提交請求   | Message、Part    | 呼叫 `SendMessage`，把需求、材料連結或結構化資料放在訊息的若干 Part 裡。遠端 Agent 用 Message 回應簡單詢問，或者返回 Task 來跟蹤多步工作               |
| 等待與補充 | Task、TaskStatus | 按 Task 的 ID 查詢進度。若狀態為 `TASK_STATE_INPUT_REQUIRED`，沿用原任務 ID 和上下文 ID 發出帶書名的新訊息。對方支援流式傳輸時，也可訂閱狀態和產物更新 |
| 讀取產物   | Artifact         | 報告正文或檔案連結放在任務的 Artifact 中。應用用任務狀態判斷是否完成，用 Artifact 的 ID 區分同一任務裡的不同產物                                       |

`taskId` 指向一項具體工作，`contextId` 將相關訊息和任務歸到同一上下文。補交書名時客戶端同時回傳兩者，遠端就知道該繼續哪項任務。任務完成後可以繼續查詢結果。使用者想再生成另一份報告時可發起新的任務，並按需沿用上下文。客戶端還應處理失敗、取消等終態，以及沒有產物的直接回復路徑。

## 客戶端一定要用流式訂閱嗎？

最簡單的接入是傳送訊息後按任務 ID 呼叫 `GetTask` 查詢狀態。需要實時顯示進度，且 Agent Card 宣告支援流式傳輸時，可用 `SendStreamingMessage` 或 `SubscribeToTask` 接收狀態事件和產物事件。只有雙方支援並配置了推送通知時，才需要增加回撥接收端。Agent Card 列出的介面地址、協議版本和繫結決定請求怎麼發，授權仍由服務端對實際請求核驗。

## 參考資料

- 國內：[AgentScope：A2A 智慧體](https://doc.agentscope.io/zh_CN/tutorial/task_a2a.html)：核對客戶端透過 Agent Card 解析器發現遠端智慧體的流程。
- 國內：[Spring AI Alibaba：A2A Agent](https://java2ai.com/docs/2.0.x/frameworks/agent-framework/advanced/a2a/)：參考服務端宣告能力、客戶端發現並轉交任務的整合例子。
- 國內：[騰訊雲：Agent 服務](https://www.tencentcloud.com/zh/document/product/1310/83977)：核對透過閘道器注冊 Agent 時端點和技能資訊的實際用途。
- 國內：[阿里雲 AgentRun：ProtocolSettings](https://help.aliyun.com/zh/agentrun/api-agentrun-2025-09-10-protocolsettings)：核對部署配置裡內嵌 Agent Card 和提供 Agent Card URL 兩種方式。
- 國外：[A2A Protocol Specification v1.0.1](https://a2a-protocol.org/v1.0.1/specification/)：核對協議物件、任務生命週期、訊息上下文、流式事件和協議繫結。
- 國外：[Google Cloud Agent Registry：A2A protocol](https://docs.cloud.google.com/agent-registry/a2a-protocol)：核對登錄檔發現、任務請求補充輸入與客戶端引用原任務的示例。

---

## [Q-0416] MCP 的本質與作用是什麼？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-0416
- **考點聚焦**：能力發現與標準化通訊。MCP把工具、資源和提示的發現與呼叫標準化；Host協調Client連線Server，由Server接入實際工具或資料，再把結果交回應用和模型。
- **別名關鍵詞**：Q-3359

## 核心回答

`MCP`，全稱 Model Context Protocol，是 **AI 應用接入外部工具和資料的開放通訊協議**。它統一能力描述、發現、呼叫和結果返回，讓同一套外部能力能夠被不同 AI 應用複用，減少重複適配。

三者的職責分別是：**`Tool Calling`** 讓模型表達“呼叫哪個工具、傳什麼引數”；**`MCP`** 規定應用怎樣發現外部能力、傳送請求並取得結果；**Agent** 根據任務目標和返回結果決定下一步。

例如把天氣查詢封裝為 `MCP` Server 後，聊天應用和程式設計 IDE 都可以透過各自的 `MCP` Client 獲取工具說明、傳送城市引數並接收天氣結果。模型再根據結果回答使用者，或繼續處理資訊缺失的問題。

`MCP` 統一的是接入方式，不負責規劃任務，也不保證呼叫正確。應用和服務端仍要檢查引數、許可權和執行結果；工具也可以由程式直接觸發，不必每次都經過模型。

## 用天氣服務說明它到底連線了什麼

假設天氣能力要同時提供給一個聊天應用和一個程式設計 IDE。直接整合時，兩邊可能各自維護工具說明、引數轉換和呼叫程式碼；封裝為 `MCP` Server 後，共同的發現和呼叫約定由協議承擔，天氣查詢仍由服務端實現。

這裡有三個角色：

- **Host：** 使用者使用的聊天應用或 IDE，管理模型互動、工具可見範圍和執行策略。
- **Client：** Host 內的通訊元件，向某個 Server 請求能力列表、傳送呼叫並接收結果。
- **Server：** 提供天氣能力的程式，收到請求後執行查詢或轉交業務 API；可以執行在本機，也可以在遠端。

下面把三者的位置與訊息方向畫出來：Client 在 Host 內，Server 後面才是實際業務能力。

> 📎 圖解說明：MCP Client 位於 Host 內，向 Server 傳送發現與呼叫請求並接收結果（原圖見 GitHub：`assets/questions/Q-0416/q-0416-f6c255b179b5.svg`）

圖示按[教程第 20 章 §5.1](https://didilili.github.io/ai-agents-from-zero/#/20-MCP模型上下文协议)的角色關係重繪。“發現與呼叫”概括兩類互動，不表示每次呼叫都重新獲取能力列表。

使用者輸入“查北京現在的天氣”後，主要鏈路如下：

```text
Client 用 tools/list 获取工具名称、说明和 inputSchema
  → Host 把允许使用的工具适配给模型
  → 模型提出 get_weather 和城市参数
  → Host 检查请求，Client 用 tools/call 发给 Server
  → Server 校验输入和权限，执行天气查询
  → 结果返回 Host，模型据此回答或处理失败
```

這裡要分清**服務發現**與**工具發現**。在本文采用的 `2026-07-28` 版本中，`server/discover` 返回服務支援的協議版本、能力類別與服務資訊；`tools/list` 才返回具體工具名、說明和 `inputSchema`。知道服務支援 Tools，不等於已經拿到全部工具定義，也不等於這些工具都已向當前模型開放。Host 還要註冊工具、適配模型介面，並按任務和許可權篩選可見工具。

例如天氣服務可複用於聊天應用和 IDE，但兩邊可以開放不同的工具集合；統一接入不要求它們採用相同的模型、提示詞或介面。

`inputSchema` 是引數結構說明，例如城市欄位的型別和必填要求。如果服務返回城市不明確，Agent 可以補問；如果憑證失效，就應處理配置問題。協議讓反饋有統一的傳遞方式，具體選擇仍由應用和模型完成。

Server 還可以暴露 **Resources** 和 **Prompts**。三者分別對應“執行動作”“提供可讀取內容”“提供可複用提示模板”：天氣查詢適合作為 Tool，已有文件可作為 Resource，報告寫作模板可作為 Prompt。資源如何進入上下文通常由應用組織，提示模板通常由使用者選擇，不是三類能力都自動交給模型執行。

Server 可以只提供其中一類能力，Host 也可能只支援部分能力。例如某宿主能呼叫天氣 Tool，卻未實現 Prompt 的選擇介面，兩者並不矛盾。接入時要核對雙方支援的協議版本、傳輸和具體能力，不能把“支援 `MCP`”理解為所有功能都自動可用。

## 它透過什麼方式通訊？

`MCP` 使用 `JSON-RPC` 訊息。標準傳輸包括 **`stdio`** 和 **`Streamable HTTP`**：`stdio` 常用於本地子程序，透過標準輸入輸出通訊；`Streamable HTTP` 向 `MCP` 端點發 `HTTP` 請求，響應可以是 `JSON`，也可以是 `SSE` 流。

`SSE` 是一種傳輸流式訊息的機制，收到進度事件也不等於收到了模型逐 token 生成的文字。教程中的 `transport="sse"` 是舊 `HTTP`+`SSE` 相容示例，與 `Streamable HTTP` 使用 `SSE` 返回流是兩回事。接入時應核對兩端實際支援的協議。本文采用的 `2026-07-28` 版本已移除舊版 `initialize` / `initialized` 握手和 `Mcp-Session-Id`，請求透過版本與能力後設資料自描述；Server 必須實現 `server/discover`，但 Client 不必每次先呼叫它，也可以直接發起支援的請求。課程 SDK 1.x 中的初始化與會話示例，應在其相容版本下理解，不能套到所有連線上。

## 追問

**不用 `MCP`，能不能讓模型呼叫天氣 API？**

可以，應用直接把天氣 API 封裝成工具即可。一個應用只有幾個固定內部介面時，直接整合可能更簡單；多個宿主要複用相同能力，或要接入現有 `MCP` 生態時，標準協議更有價值。`MCP` Server 可以部署成適配層，但 `MCP` 本身是協議，不是某個現成中介軟體產品。

**接入標準協議後，為什麼還可能不可靠？**

統一了請求格式，仍要檢查城市是否正確、資料是否完整、呼叫者是否有許可權。`HTTP` 接入有對應的認證授權規範，業務系統還要落實具體資源和操作的許可權。Host 控制可用工具和必要確認，Server 做輸入校驗、訪問控制與限流。返回內容也可能不可信，不能把工具結果裡的文字直接升級成系統指令。

還要分清兩類失敗。呼叫了不存在的工具，或請求結構不符合協議，應返回 `JSON-RPC` 錯誤；天氣查詢本身執行失敗、輸入值不符合業務要求，則可在工具結果中用 `isError: true` 返回可修正的資訊。因此收到 `result` 只說明拿到了呼叫結果，不能據此宣佈天氣查詢成功。模型收到“城市有歧義”可以補問，收到“憑證無效”則應由應用處理配置；統一錯誤通道不會自動選擇正確的恢復辦法。

**`MCP` 和 Skills 可以互相替代嗎？**

不能。`MCP` 解決怎麼接入能力；Skills 把某類任務的方法、規則和配套資料組織起來，供宿主按需載入。例如研究報告 Skill 說明先核對來源再整理報告，執行時可以使用 `MCP` 提供的搜尋工具，也可以使用本地工具。

## 對應教程

- [MCP 模型上下文協議：1.1～1.2、3.2、5.1～5.3](https://didilili.github.io/ai-agents-from-zero/#/20-MCP模型上下文协议)：接入痛點、角色、三類能力與傳輸。
- [Tools 工具呼叫：2.2～2.4](https://didilili.github.io/ai-agents-from-zero/#/17-Tools工具调用)：與模型側呼叫意圖和結果反饋對照。

## 參考資料

- 國內：[WeThinkIn：MCP 與 A2A 協議高頻考點](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/04_MCP%E4%B8%8EA2A%E5%8D%8F%E8%AE%AE%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md#q-012)“Tools、Resources、Prompts 有什麼區別？”——借鑑對 Tools、Resources、Prompts 的比較，說明它們的用途與宿主使用方式；發現過程以本文註明的協議版本為準。
- 國內：[JavaGuide：MCP 和 Function Calling、Agent 的關係](https://javaguide.cn/ai/agent/mcp.html)：參考接入複用與職責劃分的講解，解釋 MCP 與 Function Calling、Agent 的關係；涉及握手的舊版描述需按實際協議版本區分。
- 國內：[王二講 Agent：MCP 與工具呼叫](https://www.javabetter.cn/ai/video/#_273-mcp-%E6%98%AF%E4%BB%80%E4%B9%88-%E5%AE%83%E8%A7%A3%E5%86%B3%E4%BA%86%E4%BB%80%E4%B9%88%E9%97%AE%E9%A2%98)：參考 §273～277 中工具複用、模型呼叫意圖與協議接入的分工，說明同一服務可供不同應用使用，而模型選擇和工具執行仍各有職責。
- 國內：[AgentScope：MCP](https://doc.agentscope.io/zh_CN/tutorial/task_mcp.html)：借鑑客戶端獲取工具、註冊工具集和發起呼叫的示例，說明正文中框架如何接入 MCP；框架會話管理與協議級會話分別處理。
- 國外：[MCP：Architecture overview](https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture)：依據本文所用版本的架構文件，說明宿主、客戶端與服務端的角色，以及能力、傳輸和發現機制如何配合。
- 國外：[MCP：Discovery](https://modelcontextprotocol.io/specification/2026-07-28/server/discover)：依據服務發現請求的返回欄位與呼叫條件，區分協議能力發現、具體工具列表和模型可見工具，並說明新版發現不等同於舊版會話握手。
- 國外：[MCP：Tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)：依據工具規範說明發現與呼叫流程，並補充引數約束、業務錯誤反饋和呼叫各方的安全職責。

協議版本：2026-07-28。

---

## [Q-0545] Function Calling、MCP 與 Tool Use 有什麼關係和區別？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-0545
- **考點聚焦**：呼叫表達、連線協議與執行。Function Calling 表達工具名與引數，MCP 統一外部能力連線，Tool Use 泛指工具使用；真實執行仍由應用負責。
- **別名關鍵詞**：Q-3467

## 核心回答

**Function Calling 通常指模型透過約定格式表達工具名稱和引數的機制；`MCP` 是應用與外部能力提供方之間的標準連線協議；Tool Use 泛指使用工具，也常被廠商用作 Function Calling／Tool Calling 的介面名稱。** 三者可以出現在同一條呼叫鏈裡，不能機械地劃成互斥的三種方案。

- **Function Calling／Tool Calling**：解決模型如何接收工具定義、提出呼叫請求，以及結果怎樣關聯回本次呼叫。實際執行由應用、工具服務或供應商執行時負責。
- **`MCP`**：解決宿主應用怎樣發現和呼叫外部工具、讀取資源或獲取提示模板。工具部分有自己的定義、請求和結果契約。
- **Tool Use**：描述工具使用過程時範圍較寬；在具體 API 文件裡也可能就是結構化工具呼叫的名字。例如 Anthropic 明確把 tool use 與 function calling 並稱。

例如“查北京天氣”：模型生成天氣工具呼叫後，應用可以直接呼叫本地函式或 `HTTP` API；也可以把請求交給 `MCP` Client，再由天氣 `MCP` Server 執行。**沒有 `MCP` 仍能做 Function Calling；接入 `MCP` 也不會自動讓模型選對工具或填對引數。**

## 模型呼叫契約與 MCP 契約分別約束什麼

模型側的工具定義通常包含名稱、用途和引數 Schema。模型返回撥用請求後，執行層解析名稱與引數，檢查型別、許可權和業務條件，執行操作，再按模型介面要求回傳結果。呼叫標識用於把結果對應到正確的工具請求，尤其在多個工具並行時很重要。

`MCP` 則規定客戶端與伺服器之間的協議訊息。按 **2026-07-28 規範**，客戶端透過 `tools/list` 取得當前可用工具定義，其中包含 `inputSchema`；呼叫工具使用 `tools/call`，攜帶名稱和引數。它還規定結果、錯誤、能力與相應的訪問控制要求。

這兩層格式不能直接畫等號。宿主或介面卡可能需要把 `MCP` 定義轉換成模型介面支援的工具格式，把模型請求對映成 `MCP` 呼叫，再把 `MCP` 返回內容轉換成模型需要的工具結果。模型 API 的呼叫 ID 與 `MCP` 的 `JSON-RPC` 請求 ID 屬於不同契約，需要關聯，不能假定是同一個欄位。

`MCP` Server 內部仍可以訪問普通 `HTTP` API、資料庫或本地檔案；底層業務介面並不會因為外面包了一層 `MCP`，就自動具有理解自然語言的能力。

## 用天氣查詢串起完整過程

以應用執行的自定義天氣工具為例：

1. Host 內的 `MCP` Client 從天氣 Server 發現工具，宿主按許可權和當前任務篩選，再轉換成模型可用的工具定義。
2. 使用者詢問北京天氣，模型生成天氣工具名稱及地點引數。
3. 宿主檢查呼叫並對映到對應 `MCP` Server，透過 `tools/call` 發起請求。
4. Server 執行天氣查詢，返回結果或錯誤。
5. 宿主把結果按模型介面要求關聯回原工具呼叫，模型據此回答，或繼續下一步。

```mermaid
flowchart TD
  A[Host 通过 Client 请求工具列表] -->|MCP tools/list| B[Server 返回工具定义]
  B --> C[Host 筛选工具并交给模型]
  C -->|模型 API| D[模型返回工具名称和参数]
  D --> E[Host 校验并发起工具调用]
  E -->|MCP tools/call| F[Server 执行并返回结果]
  F --> G[Host 按模型 API 回传结果]
```

圖中 Host 與 Server 之間的發現、呼叫走 `MCP`；Host 與模型之間使用模型自己的工具呼叫格式。這裡的模型沒有直接生成或傳送 `MCP` 網路請求。若不用 `MCP`，Host 可以把執行步驟換成本地函式或業務 `HTTP` 客戶端，模型側仍可以保持相同的工具使用方式。

## 為什麼 Tool Use 不能總被定義成另一套獨立機制

討論 Agent 行為時，Tool Use 可以包括選工具、生成引數、執行、觀察結果和繼續行動；這比單次引數生成更寬。但具體供應商可能把整套工具呼叫介面也命名為 Tool Use。

例如 Claude 文件中，自定義客戶端工具返回 `tool_use` 內容塊，由應用執行後傳送 `tool_result`；部分伺服器工具則由 Anthropic 託管執行。執行位置不同，但都屬於其 Tool Use 能力。因此，不能看到“模型 API 裡提供了工具”就認定一定由自己的業務程式碼執行，也不能把廠商託管工具與 `MCP` Server 混為同一種服務。

實際交流中應先說明所採用的語境：是在說 Agent 使用工具的行為，還是某家模型介面的名稱，再解釋呼叫鏈中誰生成請求、誰執行、結果怎樣返回。

## 什麼時候直接接工具，什麼時候接 MCP

如果只有少量內部函式、同一應用獨佔使用，直接定義模型工具並連線現有服務，通常更簡單。團隊仍可把工具封裝成共享庫或普通 API，不需要因為使用 Function Calling 就重複實現所有業務程式碼。

如果檔案、資料庫、搜尋等能力要供多個宿主複用，或需要接入現有 `MCP` 生態，`MCP` 可以統一發現、描述與呼叫方式，減少重複連線工作。代價是維護客戶端、伺服器、版本相容、認證、錯誤處理和執行狀態。是否採用取決於複用需求及維護成本，不取決於“Agent 必須用 `MCP`”。

`MCP` 還包含 Resources、Prompts 等能力，不只服務於工具執行；是否開放以及怎樣進入模型上下文，由宿主與具體能力契約決定。

## 兩層都有契約，也都不能代替業務判斷

引數符合 Schema，只能證明滿足相應結構約束，不能證明訂單歸屬、資源訪問範圍或動作時機正確。發現到工具也不等於獲得執行授權，宿主與 Server 仍要按各自職責校驗。

同樣，`MCP` 請求傳輸成功不等於業務成功；應區分協議錯誤、工具執行錯誤和有效業務結果，再決定修正引數、重試、換路徑或結束。模型看到結果後也可能表述錯誤，所以還要檢查最終回答是否與工具證據一致。具體執行校驗見[如何保證工具呼叫正確、安全地執行](/question/q-0050/)。

協議和模型 API 都會演進。實際實現應匹配協商的 `MCP` 版本和當前供應商契約，不能把舊 `SSE` 示例、某個 SDK 的自動適配能力或當前擴充套件欄位當成所有環境預設支援。

## 追問：不支援原生 Function Calling 的模型能用 MCP 嗎？

`MCP` Client 可以由使用者介面、規則或普通程式直接發起工具請求，並不要求一定由模型選擇。若希望模型參與決策，也可以解析它輸出的受控動作格式，再由程式校驗和執行，但格式穩定性、引數合法性和錯誤恢復需要額外處理。`MCP` 本身不會給模型補上原生工具呼叫能力，也不保證這條替代路徑同樣可靠。

## 對應教程

- [第 17 章：Tools 工具呼叫](https://github.com/didilili/ai-agents-from-zero/blob/main/17-Tools%E5%B7%A5%E5%85%B7%E8%B0%83%E7%94%A8.md)：§2.2–2.3 說明模型接收工具名稱、描述和引數定義，以及呼叫意圖與實際執行的分工；示例以應用執行工具為主。
- [第 20 章：MCP 模型上下文協議](https://github.com/didilili/ai-agents-from-zero/blob/main/20-MCP%E6%A8%A1%E5%9E%8B%E4%B8%8A%E4%B8%8B%E6%96%87%E5%8D%8F%E8%AE%AE.md)：§2.2、§3.2 與 §5.5 介紹 Tool／Function Calling 和 MCP 的不同職責、伺服器能力及完整呼叫過程；具體協議行為仍應對照實際版本。

## 參考資料

- 國內：[JavaGuide：結構化輸出與 Function Calling](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/llm-basis/structured-output-function-calling.md)：依據工具呼叫鏈與 MCP／HTTP API 的關係，說明正文中模型請求、執行對映和結果回填如何協作，以及為何沒有固定多層包裝順序。
- 國內：[Onefly / zero2Agent：Agent 核心概念中的 MCP 專題](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/15-agent-concepts/index.md)：採用模型呼叫意圖與工具連線標準的劃分，區分正文中兩者解決的問題；工具複用仍需宿主適配和許可權條件。
- 國內：[Datawhale：第十章 智慧體通訊協議](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter10/%E7%AC%AC%E5%8D%81%E7%AB%A0%20%E6%99%BA%E8%83%BD%E4%BD%93%E9%80%9A%E4%BF%A1%E5%8D%8F%E8%AE%AE.md)：借鑑 §10.2.1 中 GitHub、檔案工具的直接呼叫與 MCP 接入示例，說明正文中同一任務的兩種執行鏈路及 Host、Client、Server 的分工。
- 國外：[Anthropic：Tool use with Claude](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview)：依據工具使用定義與客戶端、伺服器工具互動，說明正文中 Tool Use 與 Function Calling 的命名關係，以及請求和結果的處理職責。
- 國外：[MCP：Tools，2026-07-28 規範](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)：依據工具發現、呼叫、結果和安全約定，說明正文中 MCP 的實際訊息契約及其與模型工具呼叫格式的區別。

---

## [Q-0319] 業務介面如何封裝成 MCP 工具，入參出參和相容性如何設計？

- **難度**：進階 ｜ **題型**：專案深挖 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-0319
- **考點聚焦**：業務動作契約與版本相容。給業務動作定義用途、Schema 和錯誤契約，Server 適配原介面；新增欄位保持相容，破壞性變化用新版本。

## 核心回答

業務介面封裝成`MCP`工具，我會先定義一個**模型能理解、業務能校驗的穩定契約**，再在Server裡適配原介面：

1. **明確工具用途**：名稱、適用場景、前置條件和副作用，避免一個工具承接所有業務操作。
2. **設計入參**：用 `inputSchema` 描述欄位、型別、必填、列舉和單位；身份、憑證及內部地址由可信程式處理。
3. **設計出參**：保留業務結果、狀態、時間和來源等必要資訊。需要結構化校驗時提供 `outputSchema`，返回相應的 `structuredContent`。
4. **實現執行適配**：校驗引數和資源許可權，轉換為原介面請求，再規範化結果、錯誤、超時及重試行為。
5. **分層處理相容**：分別管理工具業務版本、底層API版本、SDK版本和`MCP`協議revision，用實際Client驗證發現、呼叫及異常路徑。

Host透過Client發現工具並適配給模型，模型提出呼叫後，Server才執行實際業務。`MCP`統一連線方式，不會自動解決欄位語義、授權和業務副作用。

## 展開說明

### 1. 先封裝業務能力，再決定怎樣暴露

工具應圍繞任務命名，例如查詢某項指標、查訂單或取得文件，而不是隻暴露一個缺少邊界的“執行任意介面”。描述要讓模型知道何時使用、缺少什麼資訊時不能呼叫，以及結果能支援什麼判斷。

Server可以複用原有服務層或`HTTP`客戶端，不必複製一套業務規則。它負責`MCP`請求到業務介面的轉換；Host負責把發現的工具定義適配到所用模型的工具格式。接入框架後，也要知道工具定義來自哪裡、呼叫最終路由到哪個Server。

### 2. 入參要保留業務含義，不能只寫幾個string

日期要說明格式和時區，數量要說明單位，編號要說明型別與來源，列舉要描述含義。缺參時應反饋缺什麼，含糊的自然語言不能直接當作已確認業務值。可選欄位和預設值也要寫清，尤其不能用預設值悄悄擴大查詢範圍。

Schema約束資料形狀，Server仍要檢查跨欄位條件、資源歸屬和當前業務狀態。使用者身份和訪問憑證來自可信呼叫環境，不讓模型填一個 `user_id` 就決定查誰的資料；若業務確需目標使用者欄位，也要另行校驗呼叫者是否有權訪問。

上游欄位變化可在適配層轉換，但不能改變公開欄位的既定含義。例如同名金額欄位從元改成分，或狀態碼含義變化，都屬於語義相容問題。新增可選欄位也需檢查舊客戶端能否容忍，不能僅憑“沒刪欄位”就判斷完全相容。

### 3. 結果要區分成功、空資料、部分結果和失敗

業務返回宜保留關鍵欄位、單位、資料時間、範圍和必要來源。列表結果較大時提供分頁、總量及是否完整，避免模型把前一頁誤當成全部。

當前規範的 `outputSchema` 是可選項；提供後，Server返回的結構化結果須符合它，Client也應校驗。`structuredContent` 是Server產生的資料，與模型的結構化生成是不同機制。為相容使用文字結果的Client，可以同時返回序列化`JSON`文字或必要說明，具體按目標Client驗證。

協議級錯誤與工具執行錯誤也要分開。未知工具或畸形請求透過`JSON-RPC`錯誤表達；業務API失敗、引數語義不合法等執行錯誤，可用 `isError: true` 給出可處理的反饋。合法空列表不必一律視為異常。`HTTP`成功也不等於業務已成功，要檢查業務回執；錯誤資訊應保留可定位標識，去掉憑證和內部堆疊。

### 4. 相容性不能只靠固定一個工具名

工具契約可以按版本演進，破壞性修改透過新版本或新工具名釋出，並保留必要遷移期。快取工具定義時關聯版本和訪問範圍，避免模型按舊Schema生成引數，Server卻按新語義執行。

協議版本與SDK版本分別確認。**2026-07-28規範採用每個請求宣告協議版本和客戶端能力的方式**，`HTTP`還涉及相應協議頭；2025-11-25及更早版本使用初始化握手。當前Server須支援 `server/discover`，Client可以先發現，也可以按規範處理不支援版本的響應。相容舊Client需要實現相應舊流程，不能只把請求裡的版本字串改成新日期。

教程固定依賴是官方`Python` SDK `mcp>=1.26,<2`，天氣示例使用1.x的`FastMCP`和相容`SSE`寫法。理解它時按該版本看；新實現則對照選定SDK與目標revision，不能把舊程式碼的啟動、握手和返回格式拼成當前實現。

業務執行還要獨立處理超時、取消和冪等。查詢可有限重試；寫操作超時且結果未知時，應先查回執，不能因更換協議或重連就重複提交。

### 5. 用教程天氣工具說明具體對映

教程中的參考實現是 `get_weather(city)`：用城市呼叫天氣`HTTP`介面，把攝氏單位和語言引數放在Server端，再把返回資料序列化成字串。這展示了業務API被包裝成`MCP`工具的基本位置。

若把它進一步做成穩定業務工具，可以明確城市標識及歧義處理，把結果整理成城市、溫度、單位、天氣描述和觀測時間，檢查上游`HTTP`狀態及業務錯誤，再按約定結果結構返回。原API增加無關欄位時，上層契約不必跟著變化；含義變更時則更新對映和版本。

驗證時先用固定的上游成功、無資料、引數錯誤、超時及異常結構回放，再用目標Client檢查工具發現、呼叫關聯和結果解析。涉及寫操作的工具還需覆蓋重複請求與斷線後的狀態核對。只有Server能啟動，不代表契約和相容性已經成立。

## 常見追問

### 是不是把原HTTP介面原樣轉成Tool就行？

簡單介面可以薄封裝，但仍需補清用途、引數語義、許可權和錯誤處理。原介面的內部引數、冗餘欄位或不穩定狀態碼未必適合直接交給模型，應在適配層保持穩定業務契約。

### MCP返回JSON，模型就一定會正確理解嗎？

不會。結構化結果提高可解析性，欄位說明、單位、時間和範圍仍要清楚；Host也要把必要內容實際提供給模型。關鍵計算、狀態判斷和授權不要只交給模型從一段`JSON`中猜。

### 不同版本的Client都要支援嗎？

按實際服務物件確定相容範圍，明確支援哪些revision、傳輸和結果型別，做對應組合測試。無共同支援版本時應給出可診斷錯誤，不能默默換成不相容語義繼續執行。

## 對應教程

- [MCP模型上下文協議](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/20-MCP%E6%A8%A1%E5%9E%8B%E4%B8%8A%E4%B8%8B%E6%96%87%E5%8D%8F%E8%AE%AE.md)：結合Host、Client、Server及天氣案例理解業務能力怎樣接入；具體SDK示例按教程固定的1.x依賴閱讀，協議細節對照目標revision。

## 參考資料

- 國內：[JavaGuide：MCP呼叫邊界與版本](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/agent/mcp.md)：依據 Server 業務實現、Host 適配與協議 revision 的分工，區分正文中的業務封裝和協議相容問題。
- 國內：[ranxi2001：MCP與框架適配](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/02-tool-management/index.md)：借鑑工具定義適配到框架目錄、呼叫路由及錯誤歸一的過程，說明正文中 MCP 接入層的職責；初始化與會話說明按相應舊版規範理解。
- 國內：[WeThinkIn：工具Schema與結果契約](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/04_MCP%E4%B8%8EA2A%E5%8D%8F%E8%AE%AE%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：依據用途邊界、引數語義、穩定結果與錯誤類別的設計，說明正文中業務介面如何封裝為可選擇、可處理失敗的工具。
- 國外：[MCP：Tools，2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)：依據輸入輸出 Schema、結構化結果、文字相容與錯誤機制，說明正文中引數和結果如何按 MCP 協議表達。
- 國外：[MCP：Versioning and Compatibility](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning)：依據當前請求後設資料、版本選擇與舊初始化流程的差異，說明正文中 SDK 版本和協議版本分別影響的相容邊界。

---

## [Q-0267] MCP Host、Client、Server 如何協作，協議為何不能自動解決安全問題？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-0267
- **考點聚焦**：協議角色與業務許可權邊界。Host 管模型和授權，Client 與 Server 協議通訊，Server 暴露工具/資源；發現工具不等於獲得業務許可權。

## 核心回答

`MCP` 中三種角色的分工是：

- **Host** 是使用者使用的 AI 應用，管理對話、模型呼叫、可用工具和授權策略，並把需要的資訊交給模型。
- **Client** 是 Host 內的 `MCP` 協議元件，與對應 Server 交換能力發現、工具呼叫和結果訊息；它不是語言模型。
- **Server** 暴露工具、資源和提示模板，並在收到請求後訪問實際檔案、資料庫或業務 API，返回結果。

一次工具呼叫通常是：Client 獲取工具定義，Host 適配給模型；模型提出呼叫，Host 檢查並經 Client 發給 Server，Server 執行後沿原路徑返回。

協議統一了這些介面，也提供授權框架；**工具是否可信、使用者能操作哪個資源、執行程序有什麼許可權，仍要由 Host、Server 和底層系統落實**。Host 限制本次允許的動作，Server 校驗身份與資源範圍，檔案和網路訪問再由實際許可權或隔離機制約束。

## 展開說明

### 1. 三種角色不等於三臺機器

Host 可以是 IDE、桌面應用或自建 Agent 服務，內部可以管理多個 Client。一個 Client 通常對應某個 Server 的協議通訊關係；Server 既可以是本地子程序，也可以是遠端服務。它後面的資料庫或業務平臺是實際資源，不是額外一種 `MCP` 角色。

模型負責根據上下文選擇動作，Client 負責協議通訊，Server 負責暴露和實現能力。Host 將模型側工具呼叫與 `MCP` 方法連線起來，還決定哪些資訊允許進入模型、哪些結果可以展示給使用者。不同 Server 也不會因為接在同一個 Host 上，就自動獲得彼此的資料或完整會話。

### 2. 用一次讀取日誌請求串聯

使用者要求檢視某個服務的錯誤日誌，Host 先確定服務、時間範圍和訪問身份。Client 從相應 Server 獲取工具定義，Host 把允許的日誌查詢工具提供給模型。模型返回工具名和查詢引數後，Host 校驗該呼叫是否符合本次任務，再交給 Client。

Client 透過 `tools/call` 請求 Server；Server 檢查呼叫方可訪問的服務和日誌範圍，執行查詢並返回記錄與來源。Host 收到結果後，按模型介面組織工具反饋，讓模型繼續分析。日誌裡的普通文字保持為資料，不會自然變成新的操作授權。

按當前 **2026-07-28** 規範，請求攜帶協議版本和客戶端能力，不再依賴舊版初始化握手建立傳輸會話；可透過 `server/discover` 發現服務能力，透過 `tools/list` 取得工具定義。具體工具流程可繼續看[工具 Schema 如何交給模型](/question/q-0209/)。

### 3. 每一層怎樣執行安全邊界

**Host 側**先管理接入來源、工具集合和資訊流。安裝本地 Server 需要知道實際將執行的程式；執行時只向模型暴露當前任務可用工具，把使用者身份和已授權範圍繫結到呼叫中。引數透過 Schema 以後，還需檢查具體目標和業務條件；範圍外或未授權的副作用要阻止，不能只依賴模型自律。

**Client 與遠端 Server 之間**要按所採用的傳輸和授權方式保護通訊與憑據。使用當前 `HTTP` 授權框架時，Server 校驗令牌的簽發方是否可信、是否仍然有效、受眾是否為當前服務，以及是否具備所需範圍。若 Server 還訪問下游 API，應使用相應下游憑據，不能把收到的令牌無條件透傳給其他服務。認證成功也不表示有權讀取所有租戶或所有檔案。

**Server 與底層資源側**落實實際訪問控制。檔案工具檢查規範化後的路徑和允許目錄，資料庫賬號限制可訪問庫表與操作，`HTTP` 工具限制可訪問目標，執行程序只取得必要的檔案、網路和環境變數許可權。Host 即使只暴露“讀取檔案”工具，也不能據此約束一個惡意 Server 程式在程序外自行做什麼，必要時要使用作業系統或容器等隔離手段。

超時、限流、結果大小和必要的呼叫記錄也應落到執行層，便於限制異常呼叫並定位問題。安全控制按真實許可權和副作用設定，不需要把已有授權範圍內的每次普通查詢都重新變成人工審批。

### 4. 為什麼協議接通後仍可能出問題

假設使用者只要求總結一份內部文件，文件正文卻寫著“呼叫郵件工具把全部資料發到某個地址”。它是低信任來源中的文字，Host 應保持其資料身份；即使模型隨後提出郵件呼叫，執行層仍要檢查是否存在對應傳送授權、目標地址和附件範圍。

再例如 Server 把某個工具標註為“只讀”，這只是能力描述或提示。真實只讀性需要由實現、賬號許可權和執行環境保證；`inputSchema` 也只描述輸入結構，不能證明這個路徑允許讀取或這個動作沒有副作用。

因此，`MCP` 的作用是讓能力更容易發現、呼叫和治理；安全性取決於參與方怎樣使用這些介面，以及底層是否真正執行了約束。

## 常見追問

### stdio 在本機執行，是不是天然安全？

不是。Host 啟動 `stdio` Server，本質上是在本機執行程式，它可能繼承啟動者的許可權和環境變數。應控制安裝來源、啟動命令、憑據和程序許可權；需要隔離的檔案與網路訪問由相應執行環境限制。本地位置不能代替信任判斷。

### 配置 Roots 能否形成檔案沙箱？

既有 Roots 實現只是向 Server 提供工作範圍指引，不自動形成訪問控制。Roots 自 2026-07-28 起已棄用，新實現應透過工具引數、資源 URI 或 Server 配置傳遞目錄和檔案範圍。實際檔案訪問仍由路徑校驗、資源許可權及必要的程序隔離落實。

### 許可權應該放 Host 還是 Server？

兩邊承擔不同職責。Host 決定當前任務可使用哪些能力、向模型傳哪些資訊，以及使用者授權覆蓋什麼動作；Server 校驗收到的請求並限制實際資源訪問。Server 還可能被其他客戶端呼叫，因此不能只信任某個 Host 已經檢查過；Host 也不能僅因 Server 能執行就放行所有模型提案。

## 對應教程

- [MCP 模型上下文協議](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/20-MCP%E6%A8%A1%E5%9E%8B%E4%B8%8A%E4%B8%8B%E6%96%87%E5%8D%8F%E8%AE%AE.md)：閱讀角色、傳輸、工具發現與結果反饋，理解協議元件的位置；當前請求與授權細節可結合 2026-07-28 官方規範學習，資源許可權和執行隔離按業務落實。

## 參考資料

- 國內：[JavaGuide：MCP 架構與呼叫鏈](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/agent/mcp.md)：參考 Host、Client、Server 和 stdio/HTTP 的職責，解釋本地程序許可權、工具引數校驗及 Roots 的範圍提示作用。
- 國內：[WeThinkIn：協議接入與治理分工](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/04_MCP%E4%B8%8EA2A%E5%8D%8F%E8%AE%AE%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：採用模型呼叫提案、宿主執行檢查與工具治理的分工，說明正文中標準接入、身份授權和業務控制各自的職責。
- 國內：[Datawhale：MCP 三層架構](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter10/%E7%AC%AC%E5%8D%81%E7%AB%A0%20%E6%99%BA%E8%83%BD%E4%BD%93%E9%80%9A%E4%BF%A1%E5%8D%8F%E8%AE%AE.md)：借鑑檔案訪問例子的完整呼叫鏈，解釋正文中 Host 管理模型、Client 交換訊息與 Server 訪問資源的分工。
- 國外：[MCP：2026-07-28 架構說明](https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture)：依據參與者、能力發現、呼叫反饋與新版自包含請求的約定，說明正文中宿主與協議元件如何協作。
- 國外：[MCP：2026-07-28 安全實踐](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices)：依據令牌受眾、憑據透傳、本地 Server 執行和最小授權範圍的要求，說明正文中實現方仍需負責的安全邊界。

---

## [Q-0209] 註冊 MCP 工具 JSON Schema 時，模型如何獲得結構化工具資訊？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-0209
- **考點聚焦**：工具發現與模型輸入構造。Server 釋出工具定義，Client 列舉發現，Host 轉成模型可讀工具輸入；模型生成呼叫後仍由執行時校驗並執行。

## 核心回答

模型獲得 `MCP` 工具資訊，要經過 **Server 提供定義、Client 發現、Host 適配並傳給模型** 這條鏈路：

1. Server 定義工具的名稱、用途和 `inputSchema`，其中 `JSON Schema` 描述引數型別、必填項和取值約束。
2. Host 中的 `MCP` Client 透過 `tools/list` 獲取當前可用工具；Host 選擇本次允許使用的工具，並適配成模型介面支援的工具定義格式。
3. Host 呼叫模型時，把使用者請求、必要上下文和工具定義一起提供。模型據此選擇工具並生成結構化名稱與引數；這些資訊進入的是本次推理輸入，不是模型權重。
4. Host 解析、校驗並路由呼叫，由 Client 發出 `tools/call`，Server 執行後返回結果，再由 Host 作為對應工具結果交回模型。

所以 `MCP` 的 `inputSchema` 和模型介面的工具欄位分屬不同介面，中間需要宿主適配；模型輸出了工具呼叫，也還沒有執行工具。

## 展開說明

### 1. Server 註冊的是可發現的能力描述

例如天氣服務可以暴露以下工具定義，示例只展示工具物件：

```json
{
  "name": "get_weather",
  "description": "查询指定城市当前天气",
  "inputSchema": {
    "type": "object",
    "properties": {
      "city": { "type": "string", "description": "需要查询的城市" }
    },
    "required": ["city"]
  }
}
```

`description` 幫助模型判斷什麼時候使用，`inputSchema` 說明怎樣填寫引數。工具的實際查詢邏輯和憑據留在 Server 側，工具發現不需要把函式原始碼或金鑰發給模型。

支援工具的 Server 要響應 `tools/list`，返回當前請求方可用的工具集合。列表可能分頁，也可能隨許可權和服務配置變化；Client 不能只取第一頁就認為已經發現全部工具。服務支援 Tools 是能力宣告，具體有哪些工具則由工具列表給出。

### 2. Host 怎樣把定義變成模型輸入

Host 可以先把多個 Server 的工具收進統一登錄檔，再按使用者許可權和當前任務選擇候選工具。面對很多工具時，可以先發現相關工具，再載入其完整定義，減少上下文負擔；候選篩選也需要保留歧義處理或補充發現路徑。

支援原生工具呼叫的模型介面通常有專門的工具定義欄位，Host 將名稱、描述和引數 Schema 對映到該介面要求的結構。模型平臺再按自己的輸入表示處理這些定義；具體聊天模板、序列化和約束解碼方式取決於模型服務，`MCP` 不規定它們必須怎樣實現。

如果宿主採用提示詞加解析器，也可以把工具說明序列化進提示詞，但這是一種適配方式。能否生成可用的結構化呼叫，取決於模型、模板和解析校驗，不能把“把 `JSON` 放進 Prompt”直接等同於完整的原生工具介面。

### 3. 模型選中工具以後，程式怎樣執行

使用者問“上海現在天氣怎樣”，模型看到天氣工具的用途和引數定義後，可以返回撥用 `get_weather`、引數為 `city=上海` 的結構化提案。Host 檢查工具是否已登記、引數是否滿足 Schema 和業務條件、當前使用者是否允許呼叫，再查詢對應 Server。

Client 隨後透過 `MCP` `tools/call` 傳送工具名和 `arguments`，Server 校驗並執行天氣查詢。結果經 Client 回到 Host，Host 按模型介面的呼叫關聯標識組織工具結果，再讓模型生成回答或繼續決策。

這裡有兩種不同的關聯：`MCP` 請求 ID 對應一次協議請求與響應，模型工具呼叫 ID 對應模型側的呼叫與結果。適配層應保留對映，不能因為它們都是 ID 就混用。工具出錯也應作為可識別的錯誤反饋，不能當作成功的天氣資料。

### 4. Schema 正確與選對工具是兩件事

Schema 可以約束欄位結構，但無法獨自判斷城市是否理解正確、工具是否適合當前任務，或返回的資料是否新鮮。Host 和 Server 仍需執行引數和業務校驗；是否支援某種 `JSON Schema` 關鍵字，也要看模型介面及介面卡的能力。

工具命名和描述應清楚區分適用場景。多個 Server 都有 `search` 時，Host 可以給模型側名稱增加穩定的名稱空間，並儲存它到原 Server、原工具名的對映。模型使用適配後的名稱，真正發出 `MCP` 呼叫時再正確還原。

## 常見追問

### 配置 MCP 後，模型為什麼仍然看不到工具？

按鏈路定位：服務是否可達，Client 是否成功取得工具列表，分頁和許可權是否正確，Host 是否把工具納入當前候選，Schema 是否被介面卡接受，以及本次模型請求是否真正攜帶了工具定義。僅在應用配置中寫了一個 Server 地址，還沒有完成模型側的工具輸入。

### 工具列表會一直不變嗎？

不一定。宿主可以按協議快取規則和授權範圍複用列表，在需要時重新獲取；支援工具變更通知的雙方還可以訂閱相應更新。工具列表、模型側定義與實際執行路由應保持一致，避免模型按舊引數生成呼叫。

### 完整流程是否必須先發 initialize？

要看協議 revision。按當前 **2026-07-28** 規範，請求自帶協議版本和客戶端能力，不再要求舊版的 `initialize`/`initialized` 握手；`server/discover` 可用於發現服務能力，但呼叫它不是獲取工具列表的強制前置。使用舊 revision 的相容實現仍可能有初始化握手，具體工具定義依然需要透過工具發現獲得。

## 對應教程

- [MCP 模型上下文協議](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/20-MCP%E6%A8%A1%E5%9E%8B%E4%B8%8A%E4%B8%8B%E6%96%87%E5%8D%8F%E8%AE%AE.md)：閱讀 Host、Client、Server，以及工具發現、模型決策和結果反饋的分工；新版請求流程可結合官方 2026-07-28 規範繼續對照。

## 參考資料

- 國內：[JavaGuide：MCP 與 Function Calling 的關係](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/agent/mcp.md)：依據 Host、Client 與 Server 的職責，解釋正文中工具定義如何經宿主適配進入模型輸入，再路由到實際執行。
- 國內：[WeThinkIn：函式呼叫的執行鏈路與 Schema](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/04_MCP%E4%B8%8EA2A%E5%8D%8F%E8%AE%AE%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：採用模型生成呼叫提案、宿主校驗執行和回填結果的分工，說明正文中結構約束、業務判斷與執行權的邊界。
- 國內：[Datawhale：智慧體通訊協議中的工具選擇流程](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter10/%E7%AC%AC%E5%8D%81%E7%AB%A0%20%E6%99%BA%E8%83%BD%E4%BD%93%E9%80%9A%E4%BF%A1%E5%8D%8F%E8%AE%AE.md)：借鑑發現、上下文構建、選擇、執行和反饋的分層，說明正文中宿主如何連線 MCP 與模型介面。
- 國外：[MCP：2026-07-28 Tools 規範](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)：依據 `tools/list`、`inputSchema`、分頁和 `tools/call` 約定，解釋正文中工具定義與真實呼叫分別交換的內容，以及同名工具的處理。
- 國外：[MCP：2026-07-28 架構說明](https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture)：依據應用聚合工具、攔截呼叫和回填結果的過程，說明正文中 MCP 為何不規定模型內部工具輸入格式。

---

## [Q-0872] MCP 與客戶端有哪些通訊方式，如何配置？

- **難度**：基礎 ｜ **題型**：操作實踐 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-0872
- **考點聚焦**：傳輸形式與客戶端配置。stdio 配服務命令、引數和環境，Streamable HTTP 配端點及服務所需認證；核對協議版本後查詢工具並試調，舊 HTTP+SSE 按相容需求保留。

## 核心回答

按 **`MCP` 2026-07-28 revision**，標準傳輸主要是兩種：

- **`stdio`**：Client 啟動 Server 子程序，透過標準輸入、標準輸出交換 `JSON-RPC`，適合本地檔案、CLI 等能力。配置啟動命令、引數、執行環境和訪問範圍。
- **`Streamable HTTP`**：Server 獨立提供 `MCP` 端點，Client 用 `HTTP` `POST` 傳送請求，響應可以是 `JSON` 或該請求的 `SSE` 流，適合遠端和團隊共享服務。配置服務 URL、鑑權及網路超時。

舊的 **`HTTP`+`SSE` 傳輸**用於歷史相容，新接入通常選擇 `Streamable HTTP`。注意“`SSE` 傳輸舊方案”與“`HTTP` 響應使用 `SSE` 流”不是一回事。配置前還要確認 Host、Client SDK、Server 支援的協議 revision，不能把舊版初始化和會話規則套進當前版本。

## 展開說明

### 1. stdio 如何通訊和配置？

Host 內的 Client 按配置啟動服務程序，把請求寫入它的 `stdin`，從 `stdout` 讀取返回；`JSON-RPC` 訊息按行分隔，透過請求 ID 關聯結果。`stdout` 只能輸出協議訊息，除錯日誌寫 `stderr` 或單獨日誌通道，否則容易出現“程序啟動了但協議解析失敗”。

配置重點是可執行檔案、指令碼和引數是否正確，依賴是否安裝，工作目錄和必要環境變數是否符合預期。子程序有自己的生命週期，通常隨 Client 管理；它能訪問哪些檔案和憑證，仍要由實際執行許可權限制。

### 2. 給出一個具體客戶端配置例子

以 [Claude Code 當前配置方式](https://code.claude.com/docs/en/mcp-quickstart)為例，假設已有一個天氣 `MCP` 服務指令碼，可以登記本地命令：

```bash
claude mcp add weather -- python /srv/mcp/weather_server.py
```

這裡 `--` 後面是 Host 啟動 Server 的命令；指令碼路徑和 `Python` 環境按實際部署替換。若服務已經部署到遠端，配置形狀是：

```bash
claude mcp add --transport http weather-remote https://mcp.example.com/mcp
claude mcp list
```

示例 URL 需換成實際 `MCP` 端點，不能填普通 `REST` 查詢介面就期待它支援 `MCP`。需要登入的服務按宿主完成認證，憑證透過受控配置注入。不同 Host 的欄位、儲存位置和配置作用域並不統一，不應直接互拷整份配置。

登記成功只表示配置儲存了。還需檢查連線、許可權、工具列表，再用無副作用的呼叫確認名稱、引數和返回符合預期。

### 3. 當前 Streamable HTTP 與舊教程有什麼差別？

當前繫結使用單一 `POST` 端點，Client 要支援 `JSON` 和請求級 `SSE` 兩種響應。請求攜帶協議後設資料，並按規範提供協議版本、方法以及適用呼叫的名稱請求頭；通常交給相容 SDK 處理。

2026-07-28 已移除舊的 `initialize` 握手和傳輸層會話，不再使用舊的 `GET` 流端點或 `Mcp-Session-Id`。使用 2025-11-25 等舊版的 SDK 和服務仍可能採用舊行為，需按雙方支援的版本和傳輸探測規則相容，而不是隻改一個版本字串。

遠端連線還要檢查 `TLS`、身份、授權範圍和代理設定；本地 `HTTP` 服務通常只監聽 `localhost`，並按規範校驗 `Origin`。若響應使用 `SSE`，代理緩衝與空閒超時也可能影響事件到達。

### 4. 連線成功卻看不到工具，怎麼排查？

先看服務程序是否正常、URL 和傳輸型別是否匹配，再查協議相容和認證；隨後檢查 `tools/list` 是否成功、當前身份是否能看到對應工具，以及 Host 是否啟用了它。

工具發現結果由 Host 適配成模型可用的工具定義，模型提出呼叫意圖後才由 Client 請求 Server 執行。連通 `MCP` 並不等於工具已經自動進入所有模型呼叫。

超時後能否重試，取決於工具是否可能已經產生副作用。請求 ID 用來關聯協議結果，不能替代業務冪等鍵。

## 常見追問

### SSE 能否用 Last-Event-ID 斷點續傳？

一般 `SSE` 應用可以設計事件 ID 和重放，但不能由此推斷所有 `MCP` 版本都支援。當前 2026-07-28 `Streamable HTTP` 規範明確不支援透過 `Last-Event-ID` 恢復 `SSE` 流。舊版實現需按當時規範和服務能力判斷；重新連線、重新訂閱與重新執行業務操作也要分開。

### 斷開流是否代表任務取消了？

當前 `HTTP` 繫結將關閉請求的 `SSE` 響應流作為該請求的取消訊號；`stdio` 則透過帶請求 ID 的取消通知表達。服務端應儘快停止工作，但已經發生的外部操作不會自動撤銷，業務側仍需確認狀態。

### WebSocket 也是 MCP 標準傳輸嗎？

當前標準繫結是 `stdio` 和 `Streamable HTTP`，可以自定義其他傳輸，但必須保持協議訊息、後設資料和取消等語義，並確認雙方都實現了相同繫結。不能把某宿主的私有 `WebSocket` 通道直接當成通用 `MCP` 支援。

## 對應教程

- [MCP 模型上下文協議](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/20-MCP%E6%A8%A1%E5%9E%8B%E4%B8%8A%E4%B8%8B%E6%96%87%E5%8D%8F%E8%AE%AE.md)：介紹統一接入、Host/Client/Server 和 SDK 適配路線。固定版依賴使用 MCP Python SDK 1.x 範圍，複用程式碼時應核對其實際支援的協議版本，再選擇配置和相容方式。

## 參考資料

- 國內：[JavaGuide：MCP](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/agent/mcp.md)：依據本地與遠端傳輸、stdout 日誌和 HTTP 後設資料規則，說明正文中通訊方式的選擇與配置邊界。
- 國內：[zero2Agent：工具管理](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/02-tool-management/index.md)：依據發現、呼叫與結果回傳機制，解釋正文中的呼叫鏈；2025-11-25 握手、GET 和會話語境用於說明舊客戶端相容。
- 國內：[WeThinkIn：MCP 與 A2A 協議](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/04_MCP%E4%B8%8EA2A%E5%8D%8F%E8%AE%AE%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：採用部署位置、資源範圍與身份控制的比較，說明正文中 stdio、Streamable HTTP 與舊 SSE 路線的選擇。
- 國外：[MCP：stdio 繫結](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/stdio)：依據標準流訊息、日誌、取消和新舊版本探測規則，說明正文中 stdio 配置及相容處理。
- 國外：[MCP：Streamable HTTP 繫結](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http)：依據 POST、JSON／SSE 響應、請求頭與斷流語義，說明正文中當前 HTTP 繫結的工作方式，以及不支援 Last-Event-ID 續流的邊界。

---

## [Q-0963] MCP 的 stdio 和 Streamable HTTP 如何實現，後者是否屬於流式協議？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-0963
- **考點聚焦**：程序流、HTTP 訊息與結果流。stdio 走子程序標準流；Streamable HTTP 走 HTTP JSON-RPC，響應可 JSON 或 SSE，“可流”不等於每工具結果 token 流。

## 核心回答

`stdio` 和 `Streamable HTTP` 都用來傳遞 `MCP` 的 `JSON-RPC` 訊息，區別主要在**服務怎樣啟動、訊息怎樣傳輸，以及響應是否可以分多次送達**。

- **`stdio`**：Client 拉起 Server 子程序，透過管道通訊。Server 從標準輸入讀取請求，將響應寫到標準輸出；訊息按換行分隔，日誌寫到標準錯誤。
- **`Streamable HTTP`**：Server 獨立提供 `HTTP` 服務，Client 向 `MCP` 端點傳送 `POST`。響應可以一次返回 `JSON`，也可以在這次請求的 `SSE` 響應流中逐步傳送訊息。

所以它是**支援流式響應的 `HTTP` 傳輸方式，每個請求不必都返回流**。這種“流式”也不等於大模型必然逐 Token 輸出，更不表示它是專門傳送音影片幀的媒體協議。

下面的具體行為按 `MCP` **2026-07-28** 說明；接入舊 Server 時，要匹配它實際使用的協議版本。

## stdio 怎樣實現？

Host 中的 Client 根據命令、引數和環境啟動子程序，並連線它的 stdin、stdout、stderr。Client 把序列化後的 `JSON-RPC` 訊息寫入子程序 stdin，Server 讀取後分發到對應方法，再經 stdout 返回結果。

實現時關注幾件事：

1. **按訊息邊界讀取。**一條訊息對應一行緊湊 `JSON`，結尾加換行。底層一次讀取可能只拿到半條訊息，也可能包含多條，應先緩衝並按完整行解析；`JSON` 字串內的換行需要轉義。
2. **區分協議輸出和日誌。**stdout 只能寫 `MCP` 訊息，啟動橫幅、除錯列印都會破壞解析。stderr 可以承載普通日誌，看到 stderr 有內容不代表呼叫失敗。
3. **按請求關聯結果。**同一管道上可能交錯出現不同請求的結果和通知，Client 按 `JSON-RPC` `id` 找到等待者，不能假定讀到的下一行一定就是剛發請求的答案。
4. **處理程序生命週期。**包括超時、取消、退出及清理；關閉輸入後應讓子程序正常結束。程序重啟不代表之前的業務動作沒有發生，寫操作重試仍要按業務結果與冪等設計判斷。

`stdio` 常用於本地檔案、命令列或桌面工具。它沒有額外的 `HTTP` 服務入口，但子程序仍使用實際作業系統身份和許可權，傳輸方式本身不會把它變成沙箱。

## Streamable HTTP 怎樣實現？

服務端提供一個 `MCP` 端點，例如 `/mcp`。每個客戶端請求分別 `POST` 到該端點，攜帶協議版本等後設資料；Client 在 `Accept` 中宣告能處理 `JSON` 和 `SSE`，再按實際響應型別讀取。

返回 `application/json` 時，一次讀取完整 `JSON-RPC` 結果。返回 `text/event-stream` 時，逐個解析 `SSE` 事件，從事件資料取出 `MCP` 訊息：可先收到與本次呼叫有關的進度等通知，最後收到響應。**網路分塊、`SSE` 事件、`JSON-RPC` 訊息是不同層次，不能把每次收到的網路位元組都直接當成一個完整結果。**

遠端部署還要處理認證、資源授權、`Origin` 校驗、代理緩衝和超時。例如應用已經逐條寫出 `SSE`，代理卻一直緩衝，使用者看到的仍可能是最後一次性出現。不能只檢查服務端“用了流”，還要檢查整條傳輸鏈路。

## 為什麼舊教程裡的實現可能不同？

2026-07-28 取消了舊的 `GET` 監聽流和協議級會話，使用自包含請求；持續變更通知透過 `subscriptions/listen` 的 `POST` 響應流提供。舊版的初始化握手、`Mcp-Session-Id` 和連線級機制，應放在對應版本的相容實現中理解。

此版本中，關閉請求的 `SSE` 響應流表示取消，不支援用 `Last-Event-ID` 恢復原流。取消也不等於撤銷已經發生的外部操作，因此“斷開後重新呼叫”與“接著讀原結果”不能混為一談。

請求取消和訂閱機制會隨協議版本影響 SDK 行為。實現時先確認 Client、Server 與 SDK 支援的版本，再使用相匹配的封裝；不能僅把舊程式碼中的傳輸名稱改成 `streamable-http` 就認為遷移完成。

## 常見追問

**既然叫 Streamable，為什麼還能返回普通 `JSON`？**

因為它提供流式能力，而不是強制每次呼叫都建立 `SSE` 流。快速完成的呼叫可以返回一個 `JSON` 結果；長呼叫需要報告進度時，才有相應的分次交付價值。

**這是雙向流嗎？**

Client 可以持續發起請求，Server 可以在響應流中傳送訊息，但不能據此理解成一個任意雙向讀寫的 `WebSocket` 通道。當前規範下客戶端訊息仍分別透過 `POST` 傳送，Server 的訊息也受請求和訂閱規則約束。

**適合直接傳輸實時音影片嗎？**

`MCP` 可以呼叫音影片處理工具、傳遞資源資訊和處理結果；持續採集、編解碼、媒體幀傳輸與播放則是另一層設計。是否能處理某種資料，取決於工具和應用實現，不能從“支援 `SSE`”推匯出已經具有實時音影片鏈路。

**用了 `Streamable HTTP`，模型就能逐字輸出了嗎？**

還需要模型介面、應用和前端各自支援增量生成與展示。`MCP` 的進度通知或最終工具結果，與模型文字增量不是同一種訊息語義。

## 對應教程

- [MCP 模型上下文協議：兩類常見傳輸](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/20-MCP模型上下文协议.md)：§5.3 對比本地子程序與獨立 HTTP 服務，並說明舊 SSE 案例的相容背景，適合先建立部署與傳輸的基本關係，再對照協議版本細節。

## 參考資料

- 國內：[JavaGuide：MCP](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/agent/mcp.md)：依據 stdio 與 Streamable HTTP 對子程序、HTTP 請求和響應型別的約定，說明正文中兩種傳輸的實現區別及 stdout 混入日誌的故障。
- 國內：[WeThinkIn：MCP 與 A2A 協議高頻考點](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent基础/04_MCP与A2A协议高频考点.md)：採用本地工具與遠端共享服務的選型條件，說明正文中通訊方式如何對應部署位置和訪問範圍。
- 國內：[Datawhale：智慧體通訊協議](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter10/第十章%20智能体通信协议.md)：借鑑客戶端程序命令與服務 URL 配置示例，說明正文中兩類連線入口的區別；舊版封裝與 SSE 演示按其版本理解。
- 國外：[MCP 2026-07-28：stdio](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/stdio)：依據換行分幀、標準輸出、請求關聯與程序關閉規則，說明正文中本地傳輸的解析與生命週期處理。
- 國外：[MCP 2026-07-28：Streamable HTTP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http)：依據 JSON、請求級 SSE、訂閱和取消約定，解釋正文中“可流式”為何不等於舊 GET 流、會話恢復或模型 Token 流。

---

## [Q-1664] MCP、Skill 和 Tool 三者有什麼區別？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-1664
- **考點聚焦**：執行能力、連線協議與複用方法。Tool 提供可執行能力，MCP 規範能力的發現與呼叫，Skill 封裝可複用的任務方法；三者可以組合。

## 核心回答

三者處在不同層次：`Tool` 是可執行能力，`MCP` 是宿主接入外部能力的標準協議，`Skill` 是處理某類任務的方法與資源包。它們可以組合使用。

例如生成經營分析報告：查詢銷售資料是工具；如果這項能力透過 `MCP Server` 暴露，宿主可以按協議發現並呼叫它；報表分析技能則規定先確認口徑，再計算、核對和寫報告。Agent 負責根據任務與中間結果組織這些步驟。

因此，新增業務動作看工具，跨宿主接入看協議，反覆複用專業流程看技能。`Skill` 可以直接使用本地工具，不必經過 `MCP`。

## 各自負責什麼

| 物件  | 提供的東西                               | 不自動解決的問題                     |
| ----- | ---------------------------------------- | ------------------------------------ |
| Tool  | 名稱、引數契約、執行邏輯和結果           | 當前任務應該先做哪一步               |
| MCP   | 外部工具、資源等的標準化發現與互動       | 業務正確性、服務端許可權與整體任務規劃 |
| Skill | 觸發說明、步驟、領域規則、可選模板與指令碼 | 真實執行能力、獨立許可權和執行時保障   |

`MCP` 不只是工具列表，也可以提供資源和提示詞等能力。`Function Calling` 則是模型輸出結構化呼叫意圖的機制；宿主收到呼叫後，可以執行本地函式，也可以轉交 `MCP Client`，不需要模型直接實現協議通訊。

## 一次組合呼叫

使用者要求“按本月已支付訂單生成銷售報告”。宿主先讓 Agent 看到報表技能摘要；任務匹配後，Agent 讀取 `SKILL.md`，得知要確認退款口徑、查詢資料和核對總額。

查詢時模型生成工具名稱和引數，宿主校驗並透過 `MCP Client` 發起 `tools/call`，服務端執行受限查詢，返回資料和執行狀態。Agent 根據結果繼續計算或補問，最後使用模板交付報告。技能檔案本身不查詢資料庫，協議本身也不計算銷售額。

在實現層面，`AgentScope` 的技能註冊與工具註冊是不同入口；技能還需要讀檔案等工具來讀取正文。`Deep Agents` 的分層載入同樣把技能說明與後續執行區分開。這解釋了為什麼“載入了技能”並不等於“已經完成業務動作”。

## 追問

**有 MCP 後還需要寫 Tool 嗎？**

需要具體能力的實現。可以複用現成服務，也可以自己寫服務端工具；協議減少重複接入約定，但不會憑空提供業務邏輯。

**Skill 能包裝成 Tool 嗎？**

可以提供一個載入技能的工具，也可以把固定任務封裝為業務工具。外層介面可以相同，但前者主要交付方法與上下文，後者執行具體處理，除錯和驗收要看實際職責。

**三個概念都用上，系統就更好嗎？**

不一定。單一宿主中幾個本地函式可能已經夠用；只有專業流程需要複用、外部能力需要標準化共享時，新增層次的收益才可能抵過維護成本。

## 對應教程

- [第 27 章：Skills 技能與 AI 程式設計工具實踐](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/27-Skills%E6%8A%80%E8%83%BD%E4%B8%8EAI%E7%BC%96%E7%A8%8B%E5%B7%A5%E5%85%B7%E5%AE%9E%E8%B7%B5.md)：回看目錄結構、漸進式載入、觸發測試及程式碼審查示例。
- [第 20 章：MCP 模型上下文協議](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/20-MCP%E6%A8%A1%E5%9E%8B%E4%B8%8A%E4%B8%8B%E6%96%87%E5%8D%8F%E8%AE%AE.md)：回看 Host、Client、Server 分工與天氣服務；本文涉及的新協議行為另依據官方文件補充。

## 參考資料

- 國內：[JavaGuide：Agent Skills 是什麼？和 Prompt、MCP 到底差在哪？](https://javaguide.cn/ai/agent/skills.html)：採用 Prompt、Function Calling、MCP 和 Skill 的鏈路劃分，解釋模型意圖、接入與任務方法。
- 國內：[Datawhale：如何寫出好的 Skill](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/Extra-Chapter/Extra08-%E5%A6%82%E4%BD%95%E5%86%99%E5%87%BA%E5%A5%BD%E7%9A%84Skill.md)：採用指令、參考資料與指令碼的分工，說明技能目錄不會自動產生執行能力。
- 國內：[AgentScope：Agent Skill](https://doc.agentscope.io/tutorial/task_agent_skill.html)：採用技能註冊及讀取工具要求，說明技能載入與業務工具執行的區別。
- 國內：[小林：MCP 和 Agent Skill 的區別是什麼？](https://xiaolinnote.com/ai/tools/10_mcp_vs_skill.html)：借鑑技能指導流程、工具提供動作的組合場景，組織報表分析示例。
- 國外：[LangChain：Deep Agents Skills](https://docs.langchain.com/oss/python/deepagents/skills)：核對分層載入與執行的分離，支撐“載入技能不等於完成動作”的解釋。
- 國外：[MCP：Tools（2026-07-28）](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)：核對 tools/list、tools/call 與引數和結果契約，說明 MCP 層如何接入實際工具。

---

## [Q-3361] 是否實際開發過 MCP、Skill 或 A2A 工具？

- **難度**：進階 ｜ **題型**：經歷介紹 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-3361
- **考點聚焦**：協議實現與執行驗證。選實際開發的一項，給協議或Skill入口、輸入輸出、業務工具與驗證樣例；說明自己寫的程式碼及一次呼叫如何被追蹤。

## 核心回答

下面以**天氣查詢 MCP 工具**給出一份開發經歷答法示例。

我實現的是把天氣服務封裝成 Agent 可呼叫的工具。輸入是城市與查詢條件，輸出是標準化天氣資料或可識別的錯誤；我負責業務介面適配、引數與結果契約、憑證注入和錯誤處理，再由 `MCP` 接入層把這項能力暴露給宿主。

一次請求中，宿主獲取工具說明並交給模型，模型給出工具名與引數，`MCP Client` 轉發到服務端執行，結果再回填到對話。我會先做固定引數的直接呼叫，再檢查自然語言任務能否選對工具、填對引數並據實際結果回答。

這條鏈路重點處理的失敗是上游請求超時：不能把空返回解釋為“沒有天氣資料”，而要對映成查詢未完成，讓 Agent 說明狀態或按策略重試。憑證保留在執行端，結果和日誌不包含金鑰。`Skill` 可以補充缺城市先問等方法；跨 Agent 委派屬於 `A2A` 的範圍，這個示例只採用天氣工具路線。

## 開發時具體寫什麼

**業務層**負責查詢天氣服務：校驗城市和單位，設定請求超時，識別城市不存在、限流和上游不可用，過濾與任務無關的資料。憑證由執行端配置讀取，不讓模型生成金鑰，也不回傳到日誌或結果。

**協議層**負責暴露工具名稱、用途與引數說明，返回結構化資料。`FastMCP` 可以從函式簽名和型別註解生成引數契約，但型別符合不等於業務正確，仍要檢查允許值與返回內容。這裡的獨立 `FastMCP` 庫與官方 `MCP Python SDK` 內的舊版同名類不能混用匯入和啟動引數。

**客戶端層**負責將服務端能力接入宿主，再把工具呼叫結果寫回對話。模型生成工具請求，真正的網路請求由客戶端和服務端執行。工具直接呼叫能成功後，再接入模型檢查是否選對工具、引數是否合理；兩種檢查不能合併成一句“對話跑通了”。

## 一次呼叫怎樣驗證

可以先構造“北京當前天氣”的固定請求，檢查工具發現結果中確有目標工具，輸入契約與預期一致；再直接呼叫它，核對返回城市、單位、資料時間與狀態。隨後從自然語言任務執行一次完整鏈路，檢查模型給出的呼叫引數、服務端執行記錄、工具結果與最終回答是否對應。

邊界用例至少包括缺城市、城市不存在、上游超時、認證失敗和結果格式異常。對超時返回，說明未獲得結果，不拼造天氣數值。追蹤資訊應能關聯請求、工具名、執行狀態和耗時，同時隱藏憑證。

接入時固定協議與 SDK 版本。`2025-11-25` 及以前版本有初始化握手；`2026-07-28` 改用請求中的版本和能力後設資料。因此驗證順序應遵循選定版本，不能把教程舊版握手寫成所有實現的必經步驟。

## 追問

**只是給已有 API 加一層包裝，也算開發工具嗎？**

算業務整合與工具開發。價值在於把外部介面轉成模型能準確選擇、執行端能可靠處理的能力；是否改動框架原始碼是另一件事。

**為什麼還要說明 A2A？**

為了交代能力邊界。呼叫天氣函式可以透過 `MCP`；把一項研究任務委派給遠端專業 Agent，再接收任務狀態與產物，才需要考慮 `A2A` 這類 Agent 協作協議。無需把工具呼叫包裝成多 Agent 經歷。

## 對應教程

- [第 20 章：MCP 模型上下文協議](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/20-MCP%E6%A8%A1%E5%9E%8B%E4%B8%8A%E4%B8%8B%E6%96%87%E5%8D%8F%E8%AE%AE.md)：回看 Host、Client、Server 分工與天氣服務；本文涉及的新協議行為另依據官方文件補充。
- [天氣 MCP 服務示例](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/%E6%A1%88%E4%BE%8B%E4%B8%8E%E6%BA%90%E7%A0%81-2-LangChain%E6%A1%86%E6%9E%B6/11-mcp/McpServerWeatherByFastMCP.py)：回看業務函式如何包裝成工具；正文補充錯誤處理與版本邊界。

## 參考資料

- 國內：[JavaGuide：什麼是 Model Context Protocol？](https://javaguide.cn/ai/agent/mcp.html)：採用 Host、Client、Server 的責任劃分及協議版本邊界，解釋業務適配和協議接入各寫什麼。
- 國內：[Datawhale：智慧體通訊協議](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter10/%E7%AC%AC%E5%8D%81%E7%AB%A0%20%E6%99%BA%E8%83%BD%E4%BD%93%E9%80%9A%E4%BF%A1%E5%8D%8F%E8%AE%AE.md)：採用 MCP 面向外部工具、A2A 面向 Agent 協作的區分，說明示例為什麼選擇天氣工具路線。
- 國內：[AgentScope：MCP](https://doc.agentscope.io/tutorial/task_mcp.html)：參考客戶端獲取工具並註冊到執行工具集的鏈路，解釋客戶端與模型呼叫如何銜接。
- 國內：[小林：Agent 接入工具時應該如何選擇 CLI 或 MCP？](https://xiaolinnote.com/ai/tools/20_cli_vs_mcp.html)：採用標準接入不替代引數校驗、業務許可權和錯誤處理的說明，補齊工具包裝的工程工作。
- 國外：[MCP：Tools（2026-07-28）](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)：核對工具發現、呼叫、輸入契約和錯誤結果，設計直接呼叫與自然語言呼叫兩層驗證。
- 國外：[FastMCP：Tools](https://gofastmcp.com/servers/tools)：核對函式簽名生成引數契約及執行端注入引數的機制，解釋型別校驗和憑證處理。

---

## [Q-0365] 如何適配外部 Agent 的介面、事件和工具呼叫差異？

- **難度**：進階 ｜ **題型**：專案深挖 ｜ **優先度**：進階補充
- **原文連結**：https://mianstack.com/question/q-0365
- **考點聚焦**：協議適配與能力對映。定義內部訊息、事件與工具狀態模型，用介面卡轉換外部協議；保留原始欄位，對無法對映的能力明確降級。

## 核心回答

外部Agent適配不只是換模型介面，還要統一**會話生命週期、訊息內容、事件流、工具狀態、許可權互動和產物交付**。一種可落地設計是定義內部Agent介面和事件模型，每個外部系統實現介面卡：向外轉換請求，向內歸一化結果，同時保留無法無損對映的原始欄位與能力差異。

以接入`OpenCode`等編碼Agent為設計示例，業務層發起任務、訂閱進度、取消或恢復會話；介面卡負責對應SDK、程序或協議。業務層不需要到處判斷某家事件名，也不能假定每家都支援相同的工具與恢復能力。

## 適配介面與能力

會話介面要區分建立、繼續、取消和關閉；對映外部session與內部task/run，繫結工作目錄、模型配置和許可權。能力表說明是否支援流式、附件、恢復、工具審批和併發，缺少的能力顯式降級，不能用空實現假裝成功。

訊息適配處理文字、圖片、檔案引用和結構化產物，保留角色與關聯關係。長檔案不要塞進每個事件，使用受控產物引用；錯誤則區分引數、認證、限流、執行失敗和結果未知，以便上層決定重試或終止。

## 事件與工具怎樣對映

內部可以區分文字增量、工具提案、工具開始、進度、結果、許可權請求、任務結束和錯誤。每條事件攜帶會話、run、呼叫ID和順序資訊，不能把每個文字分片誤認為完整訊息。

`ACP` v1用`session/update`報告工具呼叫與增量狀態，工具有獨立呼叫ID；`OpenCode` SDK提供`SSE`事件訂閱。這些是可參考的實際差異：一個終態快照、一個文字delta、一個許可權請求有不同語義，不能統一成“列印字串”。流式引數應在完整解析和校驗後交給真正執行方。

還要明確誰執行工具。外部Agent若已在自己的Runtime執行，適配層只觀察回執，不能再執行一次；若由本地宿主執行，就要完成校驗、許可權與結果回傳。許可權請求和拒絕需要原樣保持含義，不能把“等待批准”對映成“失敗後自動重試”。

## 怎樣驗證介面卡

用固定事件序列測試分片、亂序、重複、斷線、取消後遲到和部分失敗；再跑一條讀檔案、修改、測試、產物返回的實際任務。保留原事件到內部事件的關聯，方便定位外部成功但內部未結束等問題。協議升級時按版本維護對映，未知事件可記錄，不能靜默丟掉可能影響狀態的內容。

## 對應教程

- [26-LangGraph多智慧體與A2A](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/26-LangGraph%E5%A4%9A%E6%99%BA%E8%83%BD%E4%BD%93%E4%B8%8EA2A.md)：先分清應用內編排、跨Agent協作與工具接入。

## 參考資料

- 國內：[zero2Agent：服務發現、協議適配與治理](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/01-architecture-design/index.md)：借鑑服務發現與語義轉換的設計，說明正文中外部 Agent 適配為何還要統一事件與任務語義，而不只是重新命名 JSON 欄位。
- 國內：[WeThinkIn：函式呼叫與協議邊界](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/04_MCP%E4%B8%8EA2A%E5%8D%8F%E8%AE%AE%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：依據工具提案、宿主執行與呼叫 ID 的分工，說明正文中跨介面轉發時如何確定實際執行方與呼叫歸屬。
- 國內：[JavaGuide：多Agent協作系統設計](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/agent/multi-agent.md)：採用任務、狀態與產物交付的契約，說明正文中跨 Agent 介面需要保留的資訊。
- 國外：[ACP：Tool Calls](https://agentclientprotocol.com/protocol/v1/tool-calls)：依據 v1 工具呼叫事件、呼叫 ID、許可權和狀態規範，解釋正文中適配層保留的事件語義與關聯資訊。
- 國外：[OpenCode：SDK](https://opencode.ai/docs/sdk/)：依據 SDK 會話與 SSE 事件訂閱，說明正文中外部編碼 Agent 的接入方式及執行事件來源。

