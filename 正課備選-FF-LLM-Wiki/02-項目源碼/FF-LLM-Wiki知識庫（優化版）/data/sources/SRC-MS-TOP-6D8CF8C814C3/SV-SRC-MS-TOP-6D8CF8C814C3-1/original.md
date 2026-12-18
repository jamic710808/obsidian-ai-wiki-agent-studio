---
title: "RAG 與知識系統｜結構化知識與 Text-to-SQL"
category: "rag"
topic: "結構化知識與 Text-to-SQL"
questionCount: 5
source: "https://github.com/didilili/mianstack"
---

# RAG 與知識系統｜結構化知識與 Text-to-SQL

本原件完整彙整面棧 MianStack「**RAG 與知識系統 → 結構化知識與 Text-to-SQL**」專題下全部 **5 篇已作答精華題解**（繁體中文版）。

---

## [Q-5532] Text-to-SQL 如何區分表結構與業務規則知識，並適應表結構變更？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-5532
- **考點聚焦**：Schema 結構與業務語義。Schema 描述欄位、型別和關聯，業務知識描述指標、過濾與計算口徑；檢索兩類資訊生成 SQL，結構變更使相關快取失效，再校當前庫的執行結果。

## 核心回答

把知識分成結構事實和業務語義，再透過穩定標識與版本關聯。**表結構說明“資料怎樣存”，業務規則說明“這次應該怎樣算”。** 生成時需要兩者共同約束；資料庫變更後更新受影響的後設資料、索引、示例和快取，並重新驗證查詢。

## 兩類知識分別儲存什麼

結構知識包括資料來源、表列名稱、型別、主外來鍵、關聯關係和可用欄位。業務知識包括指標公式、計算粒度、過濾條件、單位、時區、時間口徑、同義詞及生效時間。

例如 `amount` 是數值型別，只是結構事實；“淨銷售額等於已支付金額扣除符合條件的退款，並按支付日統計”屬於業務規則。欄位註釋可以幫助理解，但不足以自動推導全部規則。相同欄位也可能服務於多個指標，不能只按欄位名相似就認定同一口徑。

檢索時先鎖定使用者有權訪問的資料來源，召回相關結構與指標定義，再補齊連線鍵、計算依賴和必要的取值說明。給模型的規則應標明適用範圍和版本；出現相互矛盾的有效規則，應澄清或交給維護者確認。

## 結構變化怎樣處理

從變更流程或週期同步中檢測表列新增、刪除、重新命名、型別和關聯變化，對比舊版本生成影響列表。利用欄位與指標、示例、索引的依賴關係更新受影響內容，並使相關查詢快取和生成快取失效。

重新命名不能簡單做字串替換：要確認它確為同一業務含義；型別變化可能影響比較、聚合和精度，關聯變化可能引起重複統計。沒有可靠對映時暫停受影響能力，比讓模型猜一個近似欄位更穩妥。

業務口徑變化也應版本化。歷史時間段是否沿用舊口徑，需由業務定義，不應因為今天規則更新就悄悄改變歷史統計解釋。

## 如何驗證更新完成

生成和執行校驗要使用相容的結構版本；發現執行時結構已經變化，應重新整理必要上下文並有限重試，不能把未知列錯誤原樣無限回喂模型。新 `SQL` 重新檢查許可權與資源約束。

迴歸受影響的指標、連線、示例和許可權用例，比較預期結果；保留知識來源、變更時間和對應版本，便於說明同一個問題為何在不同日期得到不同結果。`EXPLAIN` 透過只能說明資料庫可以處理相應結構，無法證明業務口徑同步正確。

## 對應教程

- [《實戰專案-電商問數/8-表與欄位資訊同步到後設資料庫》](https://github.com/didilili/ai-agents-from-zero/blob/main/%E5%AE%9E%E6%88%98%E9%A1%B9%E7%9B%AE-%E7%94%B5%E5%95%86%E9%97%AE%E6%95%B0/8-%E8%A1%A8%E4%B8%8E%E5%AD%97%E6%AE%B5%E4%BF%A1%E6%81%AF%E5%90%8C%E6%AD%A5%E5%88%B0%E5%85%83%E6%95%B0%E6%8D%AE%E5%BA%93.md)：第2、3.3—3.4節區分配置中的業務語義與查詢到的欄位型別、取值；本文繼續展開版本變更及依賴失效。

- [《電商問數：SQL生成前的資訊過濾與補全》](https://github.com/didilili/ai-agents-from-zero/blob/main/实战项目-电商问数/13-SQL生成前的信息过滤与补全.md)：對應候選表欄位、指標精篩，以及日期和資料庫環境補全。

## 參考資料

- 國內：[飛致雲：資料來源概覽](https://www.dataease.cn/sqlbot/v1/user_manual/datasource_description.html)：採用欄位、型別、註釋與關聯關係的管理，界定結構事實及變更範圍。
- 國內：[飛致雲：術語配置](https://www.dataease.cn/sqlbot/v1/user_manual/professional.html)：採用術語、解釋和同義詞的分離管理，界定業務語義。
- 國內：[飛致雲：智慧問數常見問題](https://www.dataease.cn/sqlbot/v1/faq/smart_question_description.html)：借鑑問數上下文同時包含結構、術語和示例的說明，解釋結構變化為什麼會影響多類檢索內容。
- 國內：[飛致雲：SQL示例庫](https://www.dataease.cn/sqlbot/v1/user_manual/data_training.html)：採用資料來源繫結的`SQL`示例，說明變更後應檢查示例的結構與口徑依賴。
- 國外：[Yale University：Spider: A Large-Scale Human-Labeled Dataset](https://arxiv.org/pdf/1809.08887)：參考表結構、連線關係與自然語言查詢的對應，說明結構泛化不能靠欄位字串替換。
- 國外：[PostgreSQL：Row Security Policies (PostgreSQL 18)](https://www.postgresql.org/docs/18/ddl-rowsecurity.html)：核對資料訪問策略依賴執行物件的邊界，說明變更後也應迴歸許可權範圍。

## SQLBot（Python）

### 核心回答

`SQLBot` 將表欄位後設資料、人工維護的表關係、業務術語和 `SQL` 示例分開管理，生成時再組合成上下文。表欄位說明有哪些可用物件、型別和註釋，表關係提供連線依據；術語解釋業務含義與同義表達，示例則提供“問題—查詢寫法”的參考。欄位型別本身不能說明庫存餘額採用哪個快照時點、滯銷天數按哪類出庫計算，這類口徑需要補進業務說明或示例。

適應結構變化時，先同步真實表欄位，再檢查人工關係、業務說明和示例是否仍引用正確物件。該版本的結構同步會更新後設資料並觸發表與資料來源的向量更新，但這條同步鏈沒有自動遷移業務術語、改寫示例 `SQL` 或清理全部生成依賴的過程。

### 不同知識怎樣進入 SQL 上下文

以平臺管理的普通資料來源問數為例，`get_table_schema()` 從啟用的表與欄位構造結構資訊，列許可權過濾也在構造前處理。選表後，表名、欄位名、型別與註釋被組織成 `Schema` 文字；已有人工配置的 `table_relation` 會補充相關表及連線欄位。這裡的表關係來自維護的關係圖，不等於系統自動讀取並驗證了資料庫中的外來鍵約束。[表欄位範圍](https://github.com/dataease/SQLBot/blob/fc378c370f200840b3ac5ae23699c42b335bee05/backend/apps/datasource/crud/datasource.py#L426)、[結構與表關係組裝](https://github.com/dataease/SQLBot/blob/fc378c370f200840b3ac5ae23699c42b335bee05/backend/apps/datasource/crud/datasource.py#L531)。

業務語義走獨立匹配：`filter_terminology_template()` 根據未擴充套件的關鍵詞或原問題匹配術語，帶上當前資料來源等適用範圍，返回主詞、同義詞與解釋；`filter_training_template()` 按問題匹配該資料來源範圍內的 `SQL` 示例。開啟向量匹配時可補充語義候選，結果隨後被格式化為上下文，並非修改資料庫結構或訓練模型。[術語匹配入口](https://github.com/dataease/SQLBot/blob/fc378c370f200840b3ac5ae23699c42b335bee05/backend/apps/chat/task/llm.py#L373)、[示例匹配入口](https://github.com/dataease/SQLBot/blob/fc378c370f200840b3ac5ae23699c42b335bee05/backend/apps/chat/task/llm.py#L428)、[術語模板](https://github.com/dataease/SQLBot/blob/fc378c370f200840b3ac5ae23699c42b335bee05/backend/apps/terminology/curd/terminology.py#L975)、[示例模板](https://github.com/dataease/SQLBot/blob/fc378c370f200840b3ac5ae23699c42b335bee05/backend/apps/data_training/curd/data_training.py#L619)。

`sql_sys_question()` 分別構造結構、術語和示例模板，`init_messages()` 將這些內容逐項加入生成 `SQL` 的訊息。結構資訊與業務解釋因此可以同時約束查詢，但前提是對應內容確實被匹配並加入；只維護一條術語，並不代表每次生成都會使用它。[模板構造](https://github.com/dataease/SQLBot/blob/fc378c370f200840b3ac5ae23699c42b335bee05/backend/apps/chat/models/chat_model.py#L267)、[訊息注入](https://github.com/dataease/SQLBot/blob/fc378c370f200840b3ac5ae23699c42b335bee05/backend/apps/chat/task/llm.py#L276)。

### 結構同步更新了什麼

同步邏輯按表名、欄位名匹配記錄：已有表更新資料庫註釋，已有欄位更新型別、原始註釋和順序，新表新欄位建立記錄。已有的 `custom_comment` 不會因此被資料庫註釋覆蓋，所以人工維護的業務說明可以保留，也需要在含義變化時另行檢查。[表與欄位同步](https://github.com/dataease/SQLBot/blob/fc378c370f200840b3ac5ae23699c42b335bee05/backend/apps/datasource/crud/datasource.py#L208)。

同步結束會提交表和資料來源的向量更新任務，這些任務線上程池中執行。觸發更新與更新完成需要區分；重新生成時應檢查實際選表結果及注入的結構，確認使用的是更新後的內容。[單表欄位更新](https://github.com/dataease/SQLBot/blob/fc378c370f200840b3ac5ae23699c42b335bee05/backend/apps/datasource/crud/datasource.py#L185)、[後臺向量更新](https://github.com/dataease/SQLBot/blob/fc378c370f200840b3ac5ae23699c42b335bee05/backend/common/utils/embedding_threads.py#L36)。

欄位重新命名也不會自動識別為同一業務欄位的遷移。舊名稱可能仍出現在術語解釋、示例查詢和人工關係配置中，相關內容需要單獨確認和修改。若要實現“欄位變化後自動定位並停用受影響的規則、示例與快取”，還需要額外維護依賴關係與失效機制，不能僅靠同步表結構完成。

### 怎樣驗證一次變更

例如業務庫把庫存數量欄位從 `stock_qty` 改成 `on_hand_qty`，且業務含義不變：先同步欄位，檢查注入結構是否已使用新名稱；再檢查相關術語、示例及連線配置中是否殘留舊引用。用同一批問數問題重新生成查詢，對照參考 `SQL` 檢查庫存快照、出入庫和日期口徑，並核對查詢結果與可訪問範圍。

這能分別確認結構重新整理、知識匹配與業務結果。查詢成功執行只說明表欄位和語法可用，不能證明新欄位承接了原來的業務含義，也不能證明示例中的統計口徑仍然正確。

## WrenAI（Python / Rust）

### 核心回答

`WrenAI` 把物理結構與業務語義透過邏輯模型連線起來：**資料庫表列說明資料存在哪裡，MDL 語義模型說明對外使用什麼名稱、怎樣關聯和計算。** 當前架構由 `Python` SDK/CLI 載入模型、組織查詢並連線資料來源，`Rust` 語義引擎基於 `Apache DataFusion` 參與規劃，將模型引用展開為目標資料庫可執行的 `SQL`。

表結構改變後，更新物理對映和受影響的欄位、關係或度量定義，重新構建 manifest，再讓查詢呼叫方使用新版本。僅改資料庫，或者只改一段業務說明，都不會自動完成這條更新鏈；編譯和查詢可執行也不等於業務口徑正確。

### YAML 中哪些是結構，哪些是業務規則

專案把模型、關係、檢視和聚合定義儲存為可審閱的 `YAML` 與 `SQL` 檔案：

- **模型與欄位：** `metadata.yml` 宣告邏輯欄位、型別和主鍵等資訊，`ref_sql.sql` 將邏輯模型對映到物理表或查詢。型別是結構事實，對外名稱、描述和計算表示式則帶有語義選擇。
- **度量與維度：** cube 的 `measures` 定義聚合或計算，`dimensions` 定義按什麼欄位分組。它們明確“怎樣算、按什麼粒度看”，並非從欄位型別自動推導。
- **關係：** `relationships.yml` 儲存模型間的連線條件及 `join_type`，讓可複用關係進入規劃，而不是每次讓模型僅憑同名欄位猜連線。

原倉庫的示例很具體：邏輯模型 `orders` 透過 `ref_sql.sql` 讀取 `public.raw_orders`，宣告每行是一筆訂單；`order_metrics` 以 `orders` 為 `base_object`，定義 `SUM(amount)` 和 `COUNT(*)`，以 `customer_id` 為維度。`orders_customer` 則宣告訂單到客戶的 `MANY_TO_ONE` 關係。這裡金額如何聚合、按誰分組、使用哪個連線條件，都是明確維護的定義。見[示例度量與維度](https://github.com/Canner/WrenAI/blob/3eecec4a7a14caa598ea9f7876a3533256f86225/examples/v5-jaffle/cubes/order_metrics/metadata.yml#L1-L15)。

cube 在這條鏈中是邏輯聚合定義：查詢先轉換為普通 `SQL`，再交給引擎執行，不意味著已經自動生成物化聚合表。類似地，宣告 `MANY_TO_ONE` 也不證明客戶鍵在實際資料中唯一。關係粒度或資料質量不符合宣告時，仍可能重複加總。

### 定義怎樣進入查詢規劃

載入器讀取模型目錄的 `metadata.yml`，合併同目錄的 `ref_sql.sql`，並載入關係、檢視與 cube。`wren context build` 預設先檢查專案結構，再呼叫 `build_json()`，將定義轉成引擎使用的命名形式並寫入 `target/mdl.json`。它不是把原始 YAML 直接塞進提示詞。見[模型載入](https://github.com/Canner/WrenAI/blob/3eecec4a7a14caa598ea9f7876a3533256f86225/core/wren/src/wren/context.py#L610-L639)與[構建入口](https://github.com/Canner/WrenAI/blob/3eecec4a7a14caa598ea9f7876a3533256f86225/core/wren/src/wren/context_cli.py#L829-L903)。

查詢時，`WrenEngine.dry_plan()` 解析對邏輯模型的引用，提取相關 manifest，藉助語義引擎與改寫器展開模型和檢視，生成目標方言的 `SQL`；`query()` 再透過對應聯結器執行。cube 查詢也先由 `cube_query_to_sql()` 生成基於其 `base_object` 的查詢，再走相同引擎鏈。

因此，業務定義不只作為自然語言提醒，還會參與實際計算與連線的規劃。Rust 側能夠檢查部分模型依賴，例如 cube 基物件是否存在、派生度量是否成環、層級是否引用已宣告維度；但“退款是否應該扣除”“金額單位是否一致”仍需先由業務定義並用資料核對。

### 結構變化後怎樣更新

如果物理欄位從 `amount` 改為 `gross_amount`，而含義和單位不變，可以修改模型對映，例如用 `gross_amount AS amount` 繼續暴露邏輯欄位 `amount`。這樣，下游已確認的度量可以繼續引用邏輯欄位。若新欄位已經變成含稅金額或統計範圍改變，就不能只加別名維持表面相容，還要修改度量、說明及相關查詢。

更新過程需要區分三件事：

1. **修改源定義。** 檢查物理對映、列型別、連線條件、指標公式和業務說明的影響範圍。
2. **重新構建與索引。** 構建新的 `target/mdl.json`；使用語義檢索時，按專案工作流更新相應 memory 索引，使 Agent 讀取的模型說明與執行定義一致。
3. **讓呼叫方載入新定義。** 直接建立的 `WrenEngine` 儲存傳入的 `manifest_str`，不會因為 YAML 改動自動熱更新。當前 `LangChain` SDK 的 `ProjectMDLSource` 則在載入時重讀 `target/mdl.json`，工具呼叫據此建立引擎，因此外部構建的新檔案可在後續呼叫中被拾取。不能把“改檔案”“構建完成”“呼叫已使用新版本”視為同一時刻。見[SDK 的 manifest 讀取](https://github.com/Canner/WrenAI/blob/3eecec4a7a14caa598ea9f7876a3533256f86225/sdk/wren-langchain/src/wren_langchain/_providers/mdl_source.py#L1-L30)。

驗證時先看規劃後的物理 `SQL` 是否使用新欄位與預期關係，再用固定資料檢查總額、分組、空值和多表連線結果。還應保留一個會發生一對多放大的樣例，核對聚合粒度。物理對映保持相容，可以降低結構變化對上層查詢的影響；業務口徑本身改變時，則需要明確版本和生效範圍，不能由相容對映替業務做決定。

### 參考資料

- 國內：[飛致雲：SQLBot 最佳實踐](https://docs.fit2cloud.com/sqlbot/best_practice/)：參考結構說明、人工關係和業務術語分別維護的方式，解釋僅有資料庫表列不足以確定計算與連線口徑。
- 國內：[阿里雲 Quick BI：資料準備](https://help.aliyun.com/zh/quick-bi/user-guide/prepare-data)：採用欄位描述、資料形態和業務定義需要分別準備的分析，說明物理型別與分析語義不能混同。
- 國內：[阿里雲 Quick BI：問數知識管理](https://help.aliyun.com/zh/quick-bi/user-guide/knowledge-base-configuration/)：依據業務定義、同義詞和生效範圍的分工，說明結構相容不等於口徑相容，業務變化仍需明確適用範圍。
- 國內：[NineData：Text2SQL / Chat2SQL](https://docs.ninedata.cloud/aigc/text2sql/)：參考生成結果要核對物件、列舉、關聯與聚合的要求，組織變更後的結果驗證。
- 國外：[AWS 與 Cisco：Enterprise-grade natural language to SQL generation using LLMs](https://aws.amazon.com/blogs/machine-learning/enterprise-grade-natural-language-to-sql-generation-using-llms-balancing-accuracy-latency-and-scale/)：採用用穩定結構抽象複雜物理關係、同時補充領域規則的思路，解釋邏輯模型與物理對映的分工。
- 國外：[dbt Labs：Semantic models](https://docs.getdbt.com/docs/build/semantic-models)：參考實體、維度和聚合定義共同構成語義層的分工；WrenAI 的實際欄位、載入和規劃方式以固定原始碼為準。

---

## [Q-3746] Text-to-SQL 在 Agent 中如何應用？存在哪些風險和限制？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3746
- **考點聚焦**：自然語言查詢與執行風險。Agent先讀授權schema生成SQL，執行前解析、許可權與成本檢查，再解釋真實結果；只讀賬號和超時硬限制，不能直接執行模型任意SQL。

## 核心回答

`Text-to-SQL` 可以作為 Agent 的結構化資料查詢能力：把使用者問題對映為業務指標與表欄位，生成候選 `SQL`，在受限執行環境裡查詢，再依據實際結果解釋答案。它適合查訂單、庫存或經營指標；開放式知識解釋可以結合文件檢索，不能用模型記憶代替當前資料庫結果。

推薦鏈路是：**識別查詢意圖與歧義 → 檢索授權的結構和業務規則 → 生成 `SQL` → 獨立校驗許可權、語法和成本 → 執行 → 核對並解釋結果。** Agent 負責組織步驟，後端查詢閘道器負責是否允許執行。

## 主要風險與限制

**`SQL` 能執行，業務也可能算錯。** 把支付時間當下單時間、把含稅金額當淨收入、一對多連線重複求和，資料庫都可能正常執行。生成前要明確指標公式、粒度、單位、時間邊界和連線關係；口徑沒有唯一答案時先澄清。

**只讀也可能洩露或拖垮系統。** `SELECT` 能讀取敏感資訊，寬範圍掃描和複雜連線也會消耗大量資源。身份來自後端，表列和行級範圍由獨立策略落實，再配合專用賬號、操作允許列表、超時、併發和結果上限。提示詞、工具描述及模型自檢不能替代這些約束。

**資料庫和後設資料會變化。** 表欄位重新命名、指標規則更新、欄位取值漂移，都可能讓舊示例失效。檢索內容要帶來源與版本，執行前對照當前結構檢查。外部文件或庫中備註裡的指令也應視為不可信輸入，不能據此擴大工具許可權。

## 如何控制錯誤傳播

失敗時按原因處理：缺口徑就澄清，未知欄位就重新整理後設資料，語法錯誤可以帶受控錯誤資訊重新生成；不能把任何失敗都交給模型無限重試，更不能把敏感資料庫錯誤原樣回傳。修正後的 `SQL` 重新走完整校驗，並限制迴圈次數。

結果解釋保留統計時間、單位、篩選條件和資料來源；空結果只代表當前條件下沒有匹配記錄，不自動等於業務值為零。準確率、越權阻斷和查詢耗時應分別評估，不能用“工具呼叫成功”代表整個問數任務成功。

## SQLBot（Python）

### 核心回答

`SQLBot` 把自然語言問數拆成相關表選擇、結構與業務知識組裝、SQL 生成、執行和結果展示。表備註、人工表關係、術語與 SQL 示例幫助模型理解該查什麼、怎樣關聯；生成後仍需由程式檢查實際 SQL，並依據資料庫返回的資料回答。

這裡要區分三件事：模型按格式返回了 SQL、SQL 透過現有執行檢查、查詢結果符合業務口徑。前兩項成立，也不能證明日期條件、連線粒度和統計公式都正確。

### 生成結果怎樣進入執行？

`check_sql()` 從模型返回中提取 JSON，讀取 `success`、`sql` 等欄位，並檢查 SQL 非空。它負責響應格式和生成結果解析，不是完整的語法、安全或成本稽核。

隨後程式用 `sqlglot` 從 SQL 本身提取真實表名，與本次允許的 `table_name_list` 比較，不直接信任模型附帶的 `tables` 欄位。沒有成功提取表或出現白名單外表時拒絕繼續。這個檢查使用裸表名，不能據此推導已經完成任意資料庫、Schema、列和行級許可權校驗。[響應解析](https://github.com/dataease/SQLBot/blob/fc378c370f200840b3ac5ae23699c42b335bee05/backend/apps/chat/task/llm.py#L1127-L1157)、[真實表提取與白名單](https://github.com/dataease/SQLBot/blob/fc378c370f200840b3ac5ae23699c42b335bee05/backend/apps/chat/task/llm.py#L1468-L1489)。

`exec_sql()` 執行前還會呼叫 `check_sql_read()`。該函式檢查允許的首關鍵字、危險模式、解析出的語句型別和危險函式；預設允許 `SELECT/WITH`，後設資料命令另受配置控制。它形成了一層讀取操作檢查，但現有寫型別判斷主要針對每條語句的頂層節點，不能直接稱為已經證明所有巢狀表示式都安全的完整 AST 沙箱。[執行前檢查](https://github.com/dataease/SQLBot/blob/fc378c370f200840b3ac5ae23699c42b335bee05/backend/apps/db/db.py#L875-L881)、[讀取操作檢查](https://github.com/dataease/SQLBot/blob/fc378c370f200840b3ac5ae23699c42b335bee05/backend/apps/db/db.py#L1193-L1258)。

### 查詢失敗後會自動反覆修正嗎？

這條對話鏈路沒有同一輪自動重試迴圈。資料庫執行異常會被包裝、儲存並作為錯誤返回，本輪隨後結束；下一輪初始化時，程式查詢同一會話的最新記錄，如果它屬於 `exec-sql-err`，才把錯誤放入 `<error-msg>` 供模型參考。連線失敗、格式錯誤等情況不能統一當成這條執行錯誤反饋。[錯誤儲存與結束](https://github.com/dataease/SQLBot/blob/fc378c370f200840b3ac5ae23699c42b335bee05/backend/apps/chat/task/llm.py#L1661-L1691)、[下一輪錯誤上下文](https://github.com/dataease/SQLBot/blob/fc378c370f200840b3ac5ae23699c42b335bee05/backend/apps/chat/task/llm.py#L210-L217)。

若要增加自動糾錯，應限制次數，區分可糾正的語法、結構錯誤與許可權拒絕，並讓修正後的 SQL 重新透過執行檢查。這是進一步完善方案，不能寫成該版本已經具備的行為。

### 實際落地還要驗證什麼？

首先核對業務結果。例如一對多連線可能讓庫存數量重複累加，SQL 卻能順利執行；要用明確的樣例資料和參考查詢檢查粒度、時間及過濾條件。術語和示例是生成依據，不是正確性證明。

其次按資料來源核對執行限制。不同聯結器的連線、驅動和執行超時配置並不相同，不能統一稱為查詢的硬截止時間；提示詞中的結果行數要求也不等於所有分支都有後端強制上限。生產接入還應配置適當的資料庫賬號與許可權、結果上限和查詢資源約束，再驗證越權、慢查詢與錯誤反饋。這裡的原始碼審查不替代這些部署測試。

## 對應教程

- [《電商問數：SQL生成與執行閉環》](https://github.com/didilili/ai-agents-from-zero/blob/main/实战项目-电商问数/14-SQL生成与执行闭环.md)：閱讀生成、資料庫解析校驗、校正與執行的分工；本文補充許可權、成本和業務結果校驗。

## 參考資料

- 國內：[飛致雲：智慧問數常見問題](https://www.dataease.cn/sqlbot/v1/faq/smart_question_description.html)：採用表描述、關聯和上下文配置影響問數質量的經驗，說明結構上下文的重要性。
- 國內：[飛致雲：術語配置](https://www.dataease.cn/sqlbot/v1/user_manual/professional.html)：採用業務術語與同義詞管理，解釋語法正確之外的口徑風險。
- 國內：[阿里雲：DMS許可權](https://www.alibabacloud.com/help/zh/dms/permissions/)：採用查詢、匯出及細粒度資料許可權的區分，說明只讀仍有洩露風險。
- 國內：[阿里雲：資料庫開發SQL稽核](https://www.alibabacloud.com/help/zh/dms/sql-review)：參考獨立`SQL`稽核與最佳化規則，組織執行前檢查。
- 國外：[OWASP：AI Agent Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/AI_Agent_Security_Cheat_Sheet.html)：採用不可信輸入、最小許可權和執行層授權原則，限定Agent可做的操作。
- 國外：[Oracle/MySQL：EXPLAIN Statement (MySQL 8.4)](https://dev.mysql.com/doc/refman/8.4/en/explain.html)：核對計劃檢查與真實執行的差異，說明資源限制不能僅依賴生成階段。

## WrenAI（Python / Rust）

### 核心回答

`WrenAI` 可以作為現有 Agent 的語義查詢層：Agent 根據問題和業務上下文，編寫引用 `MDL` 模型的 `SQL`；`Python SDK` 負責策略檢查、規劃與聯結器執行，`Rust` 引擎負責展開模型、計算欄位及關聯語義。模型中維護的指標與關係可以複用，Agent 不必每次從物理表重新猜測口徑。

這條鏈路要區分三種正確性：**查詢符合執行策略、模型定義展開正確、最終統計符合業務要求。** 只讀檢查和模型物件限制主要約束前一項；語義模型幫助穩定計算定義，但不能證明模型定義本身、Agent 選擇的日期條件或聚合粒度一定正確。

### Agent 怎樣把問題交給語義層

當前程式碼提供 `SDK`、`CLI` 及 Agent 工具整合。以 `LangChain` 整合為例，`WrenToolkit` 暴露列出模型、規劃和查詢等工具；啟用專案記憶後，還能讀取相關結構與業務上下文、召回已確認的查詢示例。Agent 據此寫引用模型名稱和欄位的 `SQL`，交給 `wren_query`，而不是把自然語言直接交給 `WrenEngine` 自動完成全部推理。[工具整合](https://github.com/Canner/WrenAI/blob/3eecec4a7a14caa598ea9f7876a3533256f86225/sdk/wren-langchain/README.md#L78)。

例如問“本月訂閱實收淨額”，應先確定訂閱付款、退款及其時間歸屬，再選相應模型和指標。業務說明提供理解依據，`MDL` 中可執行的表示式承接已建模的計算；僅在說明檔案裡寫一句口徑，不等於查詢引擎已經強制實現了該口徑。

### 只讀與嚴格模式分別限制什麼

`WrenEngine._plan()` 用目標資料庫方言解析輸入，呼叫 `validate_sql_policy()`。其中只讀檢查始終執行：除檢查查詢根節點外，還遍歷整棵語法樹，拒絕寫入、建表、修改會話狀態、`SELECT INTO`、寫意圖鎖等節點，因此不會只看開頭是不是 `SELECT`。[規劃入口](https://github.com/Canner/WrenAI/blob/3eecec4a7a14caa598ea9f7876a3533256f86225/core/wren/src/wren/engine.py#L177)、[只讀檢查](https://github.com/Canner/WrenAI/blob/3eecec4a7a14caa598ea9f7876a3533256f86225/core/wren/src/wren/policy.py#L191)。

`strict_mode` 預設是 `False`。開啟後，額外檢查表引用是否對應 `MDL` 中的模型或檢視，並檢查已知的資料讀取型函式，防止透過檔案、外部資料庫等入口繞過模型範圍；`denied_functions` 則是另行配置的函式禁用集合。這些策略不能等同於任意函式和方言都安全的沙箱，模型物件檢查也不能替代按使用者配置的行列許可權和資料庫授權。[預設配置](https://github.com/Canner/WrenAI/blob/3eecec4a7a14caa598ea9f7876a3533256f86225/core/wren/src/wren/config.py#L12)、[嚴格模式與函式檢查](https://github.com/Canner/WrenAI/blob/3eecec4a7a14caa598ea9f7876a3533256f86225/core/wren/src/wren/policy.py#L292)。

### 模型怎樣展開成資料庫查詢

策略檢查後，程式解析查詢引用的模型或檢視，抽取所需的 `MDL`；抽取還會保留關聯模型、檢視依賴及相關規則依賴。`CTERewriter` 識別實際使用的模型和列，呼叫經 `PyO3` 暴露的 `Rust` 語義引擎展開模型定義，將結果作為 `CTE` 注入查詢，再輸出目標資料庫方言。[模型抽取](https://github.com/Canner/WrenAI/blob/3eecec4a7a14caa598ea9f7876a3533256f86225/core/wren-core-py/src/extractor.rs#L117)、[CTE 重寫](https://github.com/Canner/WrenAI/blob/3eecec4a7a14caa598ea9f7876a3533256f86225/core/wren/src/wren/mdl/cte_rewriter.py#L239)、[逐模型展開](https://github.com/Canner/WrenAI/blob/3eecec4a7a14caa598ea9f7876a3533256f86225/core/wren/src/wren/mdl/cte_rewriter.py#L905)。

策略錯誤會直接丟擲，不會靠回退繞過。模型抽取遇到普通異常時，僅在未開啟嚴格模式且沒有函式禁用配置的情況下，才允許改用完整模型繼續規劃。改寫後還會呼叫 `validate_planned_sql()` 檢查展開內容中的寫操作；但該函式遇到輸出重解析失敗會直接返回，不能把它描述為所有方言下都嚴格拒絕不確定輸出的完整安全證明。[抽取回退與輸出檢查](https://github.com/Canner/WrenAI/blob/3eecec4a7a14caa598ea9f7876a3533256f86225/core/wren/src/wren/engine.py#L220)、[輸出重解析邊界](https://github.com/Canner/WrenAI/blob/3eecec4a7a14caa598ea9f7876a3533256f86225/core/wren/src/wren/policy.py#L271)。

`dry_plan()` 返回展開後的查詢，不訪問資料庫；`dry_run()` 再呼叫聯結器做資料庫側檢查；`query()` 才執行並返回 `PyArrow` 表。例如當前 `MySQL` 聯結器的 `dry_run()` 使用普通 `EXPLAIN`，它不會驗證業務統計值是否正確，也不等同於真正執行查詢測量耗時。[三個入口](https://github.com/Canner/WrenAI/blob/3eecec4a7a14caa598ea9f7876a3533256f86225/core/wren/src/wren/engine.py#L97)、[MySQL 檢查方式](https://github.com/Canner/WrenAI/blob/3eecec4a7a14caa598ea9f7876a3533256f86225/core/wren/src/wren/connector/mysql.py#L91)。

### 透過規劃後為什麼仍可能算錯

模型展開不會自動糾正 Agent 在外層查詢中寫錯的連線條件、過濾條件或聚合。假設一筆訂閱付款有兩筆退款，直接連線後累加付款金額，可能重複計算實收；即使引用的模型都合法、查詢成功執行，訂閱實收淨額仍然錯誤。

業務整合應明確訂閱付款與退款粒度、日期歸屬和空值處理，必要時先按各自粒度聚合，再按確定的鍵組合。用一對多退款、無退款、跨月退款等樣本與參考查詢比較，檢查最終數值；語義模型變更後也複查這些樣本。這是驗證設計，不是已經取得的效果資料。

生產執行還要依據真實使用者配置訪問範圍，限制查詢時間、併發及返回結果。只讀查詢仍可能讀取敏感資料或進行昂貴掃描；`dry_plan()` 成功、模型名稱合法、資料庫能夠解析，都不能替代這些執行約束與業務驗收。

---

## [Q-2471] 生成 SQL 後如何檢測全表掃描等慢 SQL？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2471
- **考點聚焦**：執行計劃與真實掃描成本。解析SQL並看EXPLAIN的掃描型別、估算行數與索引；全表掃描不必然慢，應結合表規模、過濾率、超時和實際執行代價判斷。

## 核心回答

先解析並限制候選 `SQL`，再在受控連線上檢視 `EXPLAIN` 的執行計劃，結合表規模、預計掃描量、連線方式和資源預算決定是否執行。**全表掃描是風險訊號，不是慢 `SQL` 的充分條件；計劃估算也不是實際耗時。**

普通 `EXPLAIN` 主要展示最佳化器計劃；`EXPLAIN ANALYZE` 會真正執行查詢，不能作為“執行前的無成本安全檢查”直接執行未經約束的模型 `SQL`。

## 計劃裡看什麼

以 `MySQL` 為例，`type=ALL` 表示全表掃描，`key` 表示實際選擇的索引，不能把 `possible_keys` 當成已經命中索引。繼續看每一步估算的 `rows`、`filtered`、連線次序，以及排序、臨時表等額外操作；多表查詢還要檢查連線條件和中間結果是否可能膨脹。也可使用結構化計劃，方便程式提取風險訊號。

沒有索引不一定值得攔截：很小的維表或需要讀取大部分資料的分析查詢，掃描可能合理。反過來，命中了索引也不保證快，大量回表、多次巢狀迴圈或較大的中間結果仍可能昂貴。`Using filesort` 說明需要額外排序，不等於一定落磁碟。

估算依賴統計資訊和資料分佈，不能把估算行數當作真實掃描行數，也不能給所有業務套用一個固定閾值。

## 怎樣接入問數鏈路

先用語法樹檢查語句型別、物件許可權和明顯危險結構，再檢視計劃。結合資料來源等級、表規模、分割槽或時間條件、估算代價設定預算；高風險查詢可以要求縮小時間範圍，或改走預聚合資料。改寫後重新檢查業務口徑和計劃，不能為了走索引擅自刪除使用者需要的資料。

執行時仍保留只讀許可權、超時、併發與結果大小限制，並支援取消查詢。`LIMIT` 主要約束返回量，不能保證聚合、排序或連線只處理少量底層資料。

實際慢查詢應在獲准的測試環境或受控時段結合真實耗時、掃描量和計劃分析，必要時使用 `EXPLAIN ANALYZE`。把“語法透過”“計劃預算透過”“真實執行達標”分開記錄，便於識別統計失準和資料增長造成的退化。

## 對應教程

- [《電商問數：SQL生成與執行閉環》](https://github.com/didilili/ai-agents-from-zero/blob/main/实战项目-电商问数/14-SQL生成与执行闭环.md)：閱讀生成、資料庫解析校驗、校正與執行的分工；本文補充許可權、成本和業務結果校驗。

## 參考資料

- 國內：[JavaGuide/SnailClimb：MySQL執行計劃分析](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/mysql-query-execution-plan.md)：核對type、key、rows、filtered與普通`EXPLAIN`和ANALYZE的差異。
- 國內：[JavaGuide/SnailClimb：MySQL索引詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/mysql-index.md)：採用小表掃描、回表與覆蓋索引的取捨，避免看到ALL就直接判慢。
- 國內：[阿里雲：資料庫開發SQL稽核](https://www.alibabacloud.com/help/zh/dms/sql-review)：採用`SQL`規範與最佳化稽核的分工，組織執行前的獨立規則檢查。
- 國內：[阿里雲：DMS許可權](https://www.alibabacloud.com/help/zh/dms/permissions/)：參考查詢操作與資料範圍的許可權分離，限定計劃分析和實際執行的連線。
- 國外：[Oracle/MySQL：EXPLAIN Statement (MySQL 8.4)](https://dev.mysql.com/doc/refman/8.4/en/explain.html)：根據官方文件核對`EXPLAIN`輸出和ANALYZE會執行查詢的行為。
- 國外：[PostgreSQL：Using EXPLAIN (PostgreSQL 18)](https://www.postgresql.org/docs/18/using-explain.html)：根據計劃文件區分估算代價、估算行數與實際測量，不把代價直接換成毫秒。

## 電商問數（Python）

### 核心回答

電商問數已有的是**資料庫預檢查，還沒有自動識別慢查詢**。生成 `SQL` 後，校驗節點向 `MySQL` 提交 `EXPLAIN`，利用報錯發現部分語法、表名或欄位名問題；倉儲沒有讀取返回的執行計劃，因此“校驗透過”不能說明沒有全表掃描或查詢足夠快。

進一步實現慢查詢檢測，需要讀取計劃中的訪問方式、實際選擇的索引、估算行數和連線情況，再結合表規模與查詢範圍判斷風險；執行時還要設定時間和資源限制。小維表全表掃描可能合理，大事實表掃描、關聯放大或大量排序才需要結合具體場景處理，不能見到 `ALL` 就一律拒絕。

### 當前預檢查怎樣接入

`generate_sql` 先把候選查詢寫入 `state["sql"]`，`validate_sql` 呼叫數倉倉儲的 `validate()`。倉儲的核心操作是：

```python
sql = f"explain {sql}"
await self.session.execute(text(sql))
```

沒有異常時，校驗節點返回 `error=None`；報錯時返回錯誤文字，條件邊據此選擇執行或校正。當前圖在校正一次後直接進入 `run_sql`，沒有再次預檢查。[資料庫倉儲](https://github.com/didilili/shopkeeper-agent/blob/0ab141086439e385a9cccf5f5acdf3c42b239e65/app/repositories/mysql/dw/dw_mysql_repository.py#L46-L54)與[圖編排](https://github.com/didilili/shopkeeper-agent/blob/0ab141086439e385a9cccf5f5acdf3c42b239e65/app/agent/graph.py#L80-L89)分別說明了檢查行為和真實執行順序。

### 怎樣增加計劃判斷

可以讓倉儲返回普通 `EXPLAIN` 的結構化結果，由獨立步驟提取計劃資訊，再決定是否執行：

1. **檢查掃描與索引。** 看 `type`、`key`、估算 `rows` 與 `filtered`，區分可能使用的索引和實際選擇的索引；不能只看 `possible_keys`。
2. **檢查整個查詢。** 看連線條件、中間結果、排序和臨時表。即使每張表都用了索引，多次匹配和大量回表也可能讓整條查詢變慢。
3. **按業務預算處理。** 結合表規模、資料分割槽、時間範圍與允許延遲判斷。風險過高時可以要求縮小範圍或使用預聚合資料；改寫查詢後重新檢查口徑與計劃。

例如“統計華北地區銷售總額”需要關聯訂單事實表與地區維表。地區表很小時，`ALL` 可能是合理選擇；訂單事實表若缺少預期過濾、掃描範圍很大，則應繼續核查連線和索引。不能為了減少掃描，擅自給使用者原本查詢全部歷史的問題加一個月份條件。

這些是進一步設計；當前專案還需要增加計劃讀取、規則判斷和失敗出口。執行側的只讀許可權、超時與結果大小限制也應獨立落實，`LIMIT` 只能約束返回規模，不能保證聚合或排序只處理少量資料。

### 怎樣驗證判斷有效

用同一組查詢保留計劃、真實耗時和返回結果，比較小維表掃描、大範圍事實表查詢、缺少連線條件和大量排序等情況。預算閾值應基於實際資料與資源確定，不直接把估算行數當成真實掃描量。

普通 `EXPLAIN` 的估算依賴統計資訊；需要測實際行數和耗時時，可在受控環境使用 `EXPLAIN ANALYZE`，但它會真實執行查詢。計劃判斷還應與執行時超時、取消機制配合，避免把估算透過當作執行一定達標。

### 對應教程

- [電商問數：SQL 生成與執行閉環](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/实战项目-电商问数/14-SQL生成与执行闭环.md)：回看候選查詢、資料庫反饋、校正與執行；計劃讀取和風險判斷是本文進一步設計。

### 參考資料

- 國內：[JavaGuide：MySQL 執行計劃分析](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/mysql-query-execution-plan.md)：採用訪問方式、索引、估算行數和附加操作的解釋，組織計劃判斷所需的資訊。
- 國內：[JavaGuide：MySQL 索引詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/mysql-index.md)：參考小表掃描、回表成本與覆蓋索引的取捨，解釋不能僅憑 `ALL` 或“用了索引”判斷整條查詢。
- 國內：[阿里雲 DMS：SQL 稽核](https://help.aliyun.com/zh/dms/sql-review)：借鑑規則稽核與最佳化建議的獨立分工，說明計劃產生後還需要程式判斷，而非資料庫不報錯就直接判定達標。
- 國內：[阿里雲 DMS：訪問控制許可權](https://help.aliyun.com/zh/dms/permissions/)：參考查詢、變更及資料範圍許可權的區分，說明執行授權需要獨立於執行計劃檢查。
- 國外：[MySQL 8.4：EXPLAIN Statement](https://dev.mysql.com/doc/refman/8.4/en/explain.html)：核對普通計劃輸出、統計資訊與 `EXPLAIN ANALYZE` 的真實執行行為，限定預檢查和執行測量各能說明什麼。
- 國外：[PostgreSQL 18：Using EXPLAIN](https://www.postgresql.org/docs/18/using-explain.html)：借鑑計劃估算、實際測量和成本單位的區分，解釋為何計劃成本不能直接當成毫秒或執行保證。

---

## [Q-2470] NL2SQL 生成 SQL 時怎樣處理角色許可權？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2470
- **考點聚焦**：可見資料範圍與 SQL 執行約束。把使用者身份對映為允許的庫表列和行過濾，生成前提供可見schema，生成後再校驗，並由資料庫只讀賬號或行級策略強制執行。

## 核心回答

角色許可權要由業務後端和資料庫執行層決定，不能交給模型自行遵守。**生成前只提供可見後設資料，生成後獨立校驗 `SQL`，執行時繼續用最小許可權和資料範圍策略約束。** 提示詞中的“禁止越權”只能幫助模型生成合適語句，不能作為授權檢查。

使用者身份、租戶和角色來自可信登入態。模型返回的 `user_id`、`tenant_id` 或“使用者已授權”等文字，不能改變這次查詢的許可權。

## 三層分別限制什麼

**生成前限制可見知識。** 後端把當前身份對映為允許的資料來源、表、列和業務範圍，再過濾可檢索的表結構、示例及欄位值。禁止訪問的欄位即使最終沒有查，也不應先被送入模型上下文。業務口徑和許可權規則分開維護，不能讓同義詞配置順帶擴大許可權。

**生成後檢查整個語句。** 按對應資料庫方言解析語法樹，解析真實表、列及別名關係，覆蓋子查詢、公共表表示式、集合操作等結構；拒絕無法可靠解析或無法確定許可權的查詢。不能僅檢查開頭是 `SELECT`，還要限制多語句、寫入、檔案匯出、鎖定查詢、危險函式和系統物件等行為。具體允許集合應由執行閘道器配置。

**資料庫繼續強制執行。** 使用不具備寫入、管理或額外檔案許可權的賬號，只開放所需物件。行級範圍可以透過經過驗證的查詢代理、受控檢視或資料庫原生策略落實；不能聲稱加上只讀賬號就實現了租戶隔離。若透過語法樹注入範圍條件，需驗證別名、連線和巢狀查詢下的語義，並防止繞過代理直連。

`PostgreSQL` 可採用行級安全策略，但要注意表所有者、超級使用者及具有繞過許可權的角色可能不受普通策略限制。不能把這一能力直接套稱為 `MySQL` 的同名原生功能。

## 從提問到執行的許可權鏈

圖中模型只負責生成候選語句，獨立閘道器和資料庫繼續執行許可權約束：

```mermaid
flowchart TD
    A["后端认证身份与有效权限"] --> B["过滤可见结构、术语和示例"]
    B --> C["模型生成候选 SQL"]
    C --> D["独立网关：解析、鉴权与成本检查"]
    D -->|通过| E["最小权限数据库连接：强制数据范围与超时"]
    D -->|不通过| F["拒绝执行并返回受控原因"]
    E --> G["按相同权限范围返回与缓存结果"]
```

校正後的候選語句也回到閘道器檢查。生成時隱藏欄位能減少無關資訊暴露，執行時的強制約束負責防止越權，兩者不能互相替代。

## 查詢後的邊界也要守住

查詢結果、下載介面、快取和日誌要沿用相同的資料範圍。快取鍵應包含租戶、有效許可權範圍及相關版本，許可權變化時使受影響快取失效，避免透過共享快取拿到其他使用者結果。

許可權用後端策略和拒絕用例驗證：跨租戶聚合、未授權列出現在過濾或排序中、透過子查詢讀取敏感表、撤權後命中舊快取，都應被攔截。單純讓模型回答“我無權訪問”不能證明系統已阻斷訪問。

## 對應教程

- [《21-Agent智慧體》](https://github.com/didilili/ai-agents-from-zero/blob/main/21-Agent%E6%99%BA%E8%83%BD%E4%BD%93.md)：第4.8節介紹工具呼叫前的引數、許可權與業務規則守護；本文展開`SQL`物件、行級範圍及資料庫執行約束。

## 參考資料

- 國內：[阿里雲：DMS許可權](https://www.alibabacloud.com/help/zh/dms/permissions/)：採用庫、表、列、行及查詢、匯出等許可權分層，避免把只讀等同於完整授權。
- 國內：[飛致雲：配置MySQL資料來源](https://www.dataease.cn/sqlbot/v1/user_manual/datasource_mysql.html)：採用專用查詢賬號的連線方式，說明執行賬戶需要最小許可權。
- 國內：[飛致雲：資料來源概覽](https://www.dataease.cn/sqlbot/v1/user_manual/datasource_description.html)：採用可配置表欄位範圍，說明生成前的後設資料過濾。
- 國內：[阿里雲：資料庫開發SQL稽核](https://www.alibabacloud.com/help/zh/dms/sql-review)：參考解析`SQL`並依據獨立規則審查的機制，說明生成後需要再次檢查。
- 國外：[PostgreSQL：Row Security Policies (PostgreSQL 18)](https://www.postgresql.org/docs/18/ddl-rowsecurity.html)：核對行級安全的預設拒絕及所有者、超級使用者等繞過條件。
- 國外：[OWASP：AI Agent Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/AI_Agent_Security_Cheat_Sheet.html)：採用代理外的工具授權、可信身份與最小許可權原則，避免模型自報授權。

---

## [Q-1920] 介紹專案的召回、重排和 SQL 生成鏈路。

- **難度**：進階 ｜ **題型**：專案深挖 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1920
- **考點聚焦**：後設資料召回與 SQL 生成。問題召回表/欄位/指標，重排合併補關聯，構上下文生成SQL，校語法/口徑後只讀限時執行。

## 核心回答

以電商問數為例，專案面向需要查詢經營指標的業務使用者。使用者問“上月華北地區的銷售額”，系統需要把“銷售額”對映到確定的指標口徑，把“華北”對映到真實欄位取值，把“上月”換成明確時間區間，最後才能生成可執行的查詢。

完整鏈路可以概括為：**在授權範圍內召回表、欄位、指標和取值，精篩並補齊關聯，生成 `SQL`，再經獨立校驗與受限執行返回結果。** 召回負責不漏關鍵知識，重排負責把有限上下文留給當前問題真正需要的內容，`SQL` 生成負責組合查詢邏輯。

## 召回與重排具體做什麼

先由後端確定使用者可見的資料來源和後設資料範圍，再從問題中提取指標、維度、實體和時間。欄位與指標描述適合語義檢索；欄位名稱、別名和具體取值可以結合關鍵詞檢索；已稽核的問句與 `SQL` 示例能提供寫法參考。精確名稱匹配和語義匹配可以互補，不必把所有知識都放進同一種索引。

合併時按穩定的表、欄位或指標 ID 去重，保留來源和版本。重排可以採用專門的模型，也可以用規則或大模型精篩，但應看它是否改善下游查詢正確性，不能僅憑文字相似度判斷成功。篩選後還要補齊必需的連線鍵、關聯路徑和計算依賴：某張橋接表與問句字面上不相似，也可能是正確連線必需的。

如果兩個“銷售額”指標口徑衝突，或業務上沒有唯一確定的關聯，應先澄清，不能讓重排悄悄替使用者決定。

## 從上下文到查詢結果

給生成模型的上下文應包括選中的表欄位、關聯關係、指標公式與過濾條件、單位、時間邊界、資料庫方言和少量相關示例。欄位取值只提供當前任務必要且允許披露的部分，不把整張表樣本傳給模型。

生成的 `SQL` 仍是候選。後端解析語句，檢查物件與操作許可權；在受控連線上檢查語法、執行計劃和資源預算；透過後以只讀賬號限時執行。校正後的 `SQL` 必須重新走相同檢查，並限制校正次數。

返回前再核對結果粒度、單位、時間和異常規模，基於實際結果解釋答案。追蹤記錄應能區分“沒召回正確指標”“重排刪掉了連線欄位”“生成寫錯條件”和“執行超時”，這樣最佳化才有針對性。

## 對應教程

- [《電商問數：SQL生成前的資訊過濾與補全》](https://github.com/didilili/ai-agents-from-zero/blob/main/实战项目-电商问数/13-SQL生成前的信息过滤与补全.md)：對應候選表欄位、指標精篩，以及日期和資料庫環境補全。

## 參考資料

- 國內：[飛致雲：資料來源概覽](https://www.dataease.cn/sqlbot/v1/user_manual/datasource_description.html)：採用欄位型別、註釋與表關聯的組織方式，說明召回後必須保留的結構資訊。
- 國內：[飛致雲：術語配置](https://www.dataease.cn/sqlbot/v1/user_manual/professional.html)：採用標準術語與同義詞對映，解釋自然語言指標如何對齊業務概念。
- 國內：[飛致雲：SQL示例庫](https://www.dataease.cn/sqlbot/v1/user_manual/data_training.html)：採用按資料來源維護問句、`SQL`與解釋的示例組織方式，限定示例的適用範圍。
- 國內：[飛致雲：智慧問數常見問題](https://www.dataease.cn/sqlbot/v1/faq/smart_question_description.html)：借鑑結構、術語、示例共同佔用上下文的說明，解釋精篩時要保留必要依賴並控制噪聲。
- 國外：[Yale University：Spider: A Large-Scale Human-Labeled Dataset](https://arxiv.org/pdf/1809.08887)：參考跨表結構與複雜查詢組合，說明只看欄位字面相似度不足以生成正確`SQL`。
- 國外：[PostgreSQL：Row Security Policies (PostgreSQL 18)](https://www.postgresql.org/docs/18/ddl-rowsecurity.html)：採用資料庫獨立執行資料範圍策略的原則，避免把生成上下文當成許可權保障。

