---
title: "RAG 與知識系統｜混合檢索與重排序"
category: "rag"
topic: "混合檢索與重排序"
questionCount: 13
source: "https://github.com/didilili/mianstack"
---

# RAG 與知識系統｜混合檢索與重排序

本原件完整彙整面棧 MianStack「**RAG 與知識系統 → 混合檢索與重排序**」專題下全部 **13 篇已作答精華題解**（繁體中文版）。

---

## [Q-1441] RRF 如何融合向量檢索與 ES 結果？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1441
- **考點聚焦**：排名貢獻與跨路結果歸併。按同文件ID合併，各路貢獻1/(c+rank)後相加排序，不直接加向量/BM25原分，校K與權重。

## 核心回答

`RRF`（Reciprocal Rank Fusion，倒數排名融合）把多路檢索結果按**名次**合成一份排序，不直接相加 `BM25` 分數與向量相似度。

以向量語義檢索和 `ES` 的 `BM25` 關鍵詞檢索為例：先讓兩路分別返回有序候選，再按同一片段 ID 對齊。某個片段在一路排名為 `r`，這一路就貢獻 `1 / (c + r)`；將它在各路的貢獻相加，按總分降序排列。`c` 是平滑常數，名次通常從 1 開始；未進入某路候選的片段，在該路貢獻為 0。兩路都靠前的片段容易獲得較高總分，也能保留只被一路找到的候選。

融合後可以直接取結果，也可以把有限候選交給 Rerank 模型進一步判斷內容是否回答了問題。**`RRF` 解決的是不同排序怎樣合併，Rerank 解決的是候選與問題究竟有多相關。**這裡用 `ES` 指代關鍵詞通道；`Elasticsearch` 本身也支援向量檢索，兩路可以由同一個引擎完成。

## 為什麼用排名，而不是直接加原始分數

`BM25` 分數受詞頻、文件長度等影響，向量分數則取決於相似度或距離定義，數值範圍和含義不同。例如一路的 8 分和另一路的 0.8 分，不能直接認為前者貢獻應是後者的十倍。

`RRF` 只需要兩路各自的名次，因此不用先把原始分數校準到同一尺度。不過，它也捨棄了原分數之間的差距：第一名領先第二名很多，還是隻領先一點，`RRF` 都只看到名次差 1。是否採用 `RRF`，仍要與單路檢索及其他融合方法在實際問題集上比較。

## 用一個例子算清楚

假設返回的都是同一批知識片段的 ID，兩路結果如下，左側排名更靠前：

- 向量檢索：A、B、C。
- `ES` 關鍵詞檢索：B、D、A。

取 `c = 60`，不設定額外通道權重，排名從 1 開始：

- B：`1/62 + 1/61 ≈ 0.032522`。
- A：`1/61 + 1/63 ≈ 0.032266`。
- D：`1/62 ≈ 0.016129`。
- C：`1/63 ≈ 0.015873`。

所以融合排序為 **B、A、D、C**。B 在兩路分別排第二、第一，累計貢獻超過 A；D 雖然沒有進入向量候選，也可以透過關鍵詞通道進入合併結果。這裡的數字只是排名計算示例，不是相關機率或實際檢索效果。

## 實現時怎樣把兩路接起來

1. **準備可對齊的候選。** 同一知識片段在兩路使用一致的 ID，並能取回正文、來源和版本。若一路按整篇文件返回、另一路按片段返回，先確定共同的融合單位，否則不能把兩個排名直接相加。
2. **分別完成檢索。** 兩路使用相符的租戶、許可權、時間或版本範圍，返回各自候選及排名。每路候選數可不同，要給它們足夠的覆蓋空間，也要考慮檢索與後續處理成本。
3. **按 ID 累加貢獻。** 同一片段在一條結果列表裡只計一次；出現在不同通道時，各貢獻一次。保留原通道、原排名和融合分數，便於檢查結果為什麼排到前面。
4. **排序並控制後續預算。** 融合後按分數取有限候選；需要精排時再交給 Rerank，最後根據證據長度和問題需要選入上下文。片段未被任何通道召回時，`RRF` 無法把它補回來。

`Elasticsearch` 的 `RRF` retriever 可以組合關鍵詞與 `kNN` 等子檢索器。`rank_constant` 對應公式中的平滑常數；`rank_window_size` 控制參與融合的每路候選視窗，最終返回數量又是另一層設定。使用具體版本時，應核對這些引數的約束，不能把它們都叫作同一個 `Top-K`。

## 常見追問

**調大 c，會讓向量檢索權重更高嗎？**

不會。等權 `RRF` 的 `c` 同時作用於兩路，調整的是單個列表內不同名次的相對差異。`c` 越大，前後名次的貢獻越接近。若要偏重某一路，需要顯式使用通道權重，例如把其貢獻寫為 `w / (c + r)`，並評估效果；具體引擎和版本對加權 `RRF` 的支援不同。

**`RRF` 後為什麼還可能需要 Rerank？**

`RRF` 沒有重新閱讀問題和片段，只利用上游名次。候選可能都談同一個主題，卻只有部分滿足版本、否定條件或業務限制。`Cross-Encoder` 等重排模型聯合處理問題與候選內容，可以進一步區分這些差異，但會增加推理成本。相關機制可繼續看[混合檢索的排序融合方式](/question/q-0314/)。

**怎樣判斷融合有用，而不是增加了噪聲？**

把精確編號、專有名詞、同義表達和複雜條件等問題分組，在相同資料與上下文預算下比較向量、關鍵詞和融合方案。既看相關證據是否被召回、前排是否更相關，也看最終回答、延遲和成本。若正確片段在合併前就缺失，先查檢索與過濾；若已進入候選但被擠出，再查融合和精排。

## 對應教程

- [RAG 檢索增強生成：進階方向速覽](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/19-RAG检索增强生成.md#24-进阶方向速览)：回看關鍵詞、向量檢索和後續重排的分工，本文進一步用具體名次演算 RRF，並說明候選視窗與融合常數的區別。

## 參考資料

- 國內：[JavaGuide：RAG 檢索最佳化](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/rag/rag-optimization.md)：借鑑混合檢索的多階段候選預算，說明正文中 RRF 處於兩路召回與可選精排之間的位置。
- 國內：[Datawhale：Hello-Agents 第八章——記憶與檢索](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter8/第八章%20记忆与检索.md)：參考按穩定 ID 彙總候選的實現，說明正文中兩路片段對齊；原例是多查詢向量檢索，異構分數另按 RRF 計算。
- 國內：[zero2Agent：RAG 與檢索](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/09-rag-retrieval/index.md)：借鑑查詢分組、原始排名記錄和兩階段排序，說明正文中融合收益評估及召回與排序排錯的安排。
- 國外：[Microsoft：Hybrid search scoring with RRF](https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking)：依據倒數名次累加的計算，解釋正文算例和 RRF 融合與後續語義重排的不同職責。
- 國外：[Elastic：RRF retriever](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/retrievers/rrf-retriever)：依據關鍵詞與 kNN 子檢索器、排名常數、視窗和權重配置，說明正文中 Elasticsearch 的對應實現及各引數分工。

## Ragent（Java Workflow）

### 核心回答

`Ragent` 的 `Java Workflow` 在知識檢索後，按“去重、加權 `RRF` 融合、截斷候選、可選模型重排”處理多路結果。去重保證同一片段只保留一份；`RRF` 根據它在各通道中的原始名次累計貢獻，避免直接比較向量相似度與 `BM25` 分數；重排模型再閱讀問題與候選內容，判斷哪些片段更能回答問題。

以向量加 `ES` 關鍵詞檢索為例，需要先配置啟用關鍵詞後端和通道。該版本預設 `rag.keyword.type=none`，關鍵詞通道也預設關閉，不能把這條雙路融合寫成預設執行狀態。

### 去重以後，怎樣保留多路貢獻

`MultiChannelRetrievalEngine` 儲存各通道的 `SearchChannelResult`，並將後置處理器按順序執行。`DeduplicationPostProcessor` 的順序為 `1`，用 `RetrievedChunkKey` 放入 `LinkedHashMap`，同鍵片段保留首次出現的物件。鍵優先取片段 `id`，缺失時使用文字的 `SHA-256` 摘要；兩路索引應使用一致的片段標識，才能正確對齊。[去重處理器](https://github.com/nageoffer/ragent/blob/ff93871ab88fff24a5dac7feee7ea342359a3439/rag/src/main/java/com/nageoffer/ai/ragent/rag/core/retrieval/postprocessor/DeduplicationPostProcessor.java#L37)、[片段鍵](https://github.com/nageoffer/ragent/blob/ff93871ab88fff24a5dac7feee7ea342359a3439/framework/src/main/java/com/nageoffer/ai/ragent/framework/convention/RetrievedChunkKey.java#L24)。

去重處理的是輸出物件，原通道列表仍然保留。例如片段 A 同時命中向量和關鍵詞通道，去重後只有一個 A，但融合時仍能分別找到它在兩路中的名次，不會因為只保留一個物件而丟掉另一路貢獻。

### 加權 RRF 怎樣實現

`FusionPostProcessor` 的順序為 `5`。它遍歷每條原通道列表，按片段鍵累計：

```text
score(chunk) = Σ channelWeight / (rrfK + rank)
```

原始碼迴圈下標從 `0` 開始，所以計算用 `weight / (k + rank + 1)`。得到所有貢獻後，把融合分寫回去重後的片段，再按融合分降序排列。這裡用的是各通道原始召回名次，不是去重後的遍歷順序，也不是原始相似度分數。[融合計算](https://github.com/nageoffer/ragent/blob/ff93871ab88fff24a5dac7feee7ea342359a3439/rag/src/main/java/com/nageoffer/ai/ragent/rag/core/retrieval/postprocessor/FusionPostProcessor.java#L99)。

`rrfK` 控制名次之間的貢獻差異，通道權重控制各路貢獻大小，兩者作用不同。當前配置的 `rrf-k` 為 `20`，向量和關鍵詞權重均為 `1.0`；它們是該版本配置值，是否適合具體知識庫仍應評估。只有一條通道時，處理器跳過跨路融合，保留原順序並執行候選截斷。[檢索與融合配置](https://github.com/nageoffer/ragent/blob/ff93871ab88fff24a5dac7feee7ea342359a3439/bootstrap/src/main/resources/application.yaml#L152)。

### 候選截斷與模型重排怎樣分工

融合後按 `candidateLimit` 截斷候選池，控制送入重排階段的數量。`RerankPostProcessor` 的順序為 `10`，開啟時把當前子問題、候選片段和 `contextTopK` 傳給重排服務；後者決定內容相關性的排序及返回條數。若使用 `NoopRerankClient`，則僅擷取前若干條，沒有模型重新評分。[候選截斷](https://github.com/nageoffer/ragent/blob/ff93871ab88fff24a5dac7feee7ea342359a3439/rag/src/main/java/com/nageoffer/ai/ragent/rag/core/retrieval/postprocessor/FusionPostProcessor.java#L124)、[可選重排](https://github.com/nageoffer/ragent/blob/ff93871ab88fff24a5dac7feee7ea342359a3439/rag/src/main/java/com/nageoffer/ai/ragent/rag/core/retrieval/postprocessor/RerankPostProcessor.java#L47)、[無模型重排實現](https://github.com/nageoffer/ragent/blob/ff93871ab88fff24a5dac7feee7ea342359a3439/infra-ai/src/main/java/com/nageoffer/ai/ragent/infra/rerank/NoopRerankClient.java#L35)。

重排呼叫丟擲異常時，多通道引擎會捕獲異常並跳過該處理器，後續流程繼續使用當時已有的候選。這裡沒有重排自動重試，返回候選也不代表本次完成了模型精排。[處理器異常分支](https://github.com/nageoffer/ragent/blob/ff93871ab88fff24a5dac7feee7ea342359a3439/rag/src/main/java/com/nageoffer/ai/ragent/rag/core/retrieval/MultiChannelRetrievalEngine.java#L201-L241)。

這條鏈路區分三段預算：`recallBudget` 是各通道召回的基數，`candidateLimit` 是融合後的候選上限，`contextTopK` 是後續上下文的條數預算。檢索結果格式化時也會使用 `contextTopK`，因此不能把三者合成一個含義模糊的 `Top-K`。[預算定義](https://github.com/nageoffer/ragent/blob/ff93871ab88fff24a5dac7feee7ea342359a3439/rag/src/main/java/com/nageoffer/ai/ragent/rag/core/retrieval/RetrievalBudget.java#L20)、[上下文裝配](https://github.com/nageoffer/ragent/blob/ff93871ab88fff24a5dac7feee7ea342359a3439/rag/src/main/java/com/nageoffer/ai/ragent/rag/core/retrieval/RetrievalEngine.java#L151)。

### 怎樣驗證這套實現有價值

固定文件、問題集和檢索範圍，分別比較向量單路、關鍵詞單路、融合，以及融合後加模型重排。先檢查正確證據是否進入各路，再看融合排名、候選截斷和精排各淘汰了什麼，最後比較答案、引用和延遲。

加權 `RRF` 實現簡單，不需要校準不同通道的原始分數，但會捨棄分數差距，也可能讓噪聲通道貢獻過高。模型重排能補充內容判斷，卻無法找回已被候選截斷淘汰的片段；擴大候選池又會增加重排成本，應在同一任務集上取捨。

### 參考資料

- 國內：[JavaGuide：RAG 檢索最佳化](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/rag/rag-optimization.md)：參考召回、融合、精排與上下文預算分開控制的解釋。
- 國內：[Datawhale：Hello-Agents 第八章——記憶與檢索](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter8/第八章%20记忆与检索.md)：參考擴充套件檢索按穩定標識合併候選及擴大候選池的組織；其多查詢向量分數合併不等同本文的異構通道 `RRF`。
- 國內：[zero2Agent：RAG 與檢索系統](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/09-rag-retrieval/index.md)：參考多路召回、合併與精排的職責，以及按召回和答案分別評估的安排。
- 國內：[BAAI：BGE-M3 模型說明](https://huggingface.co/BAAI/bge-m3)：參考詞項與語義訊號的互補，以及混合召回後再重排的兩階段取捨。
- 國外：[Microsoft：Hybrid search scoring with RRF](https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking)：依據倒數名次累加及融合後再語義重排的機制，說明融合與模型重排的區別。
- 國外：[Elastic：RRF retriever](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/retrievers/rrf-retriever)：依據名次貢獻加權、排名常數和候選視窗的定義，核對演算法與引數職責；本專案在 `Java` 處理器中融合，不依賴 `ES` 內建 `RRF` 介面。
- 國外：[Sentence Transformers：Retrieve & Re-Rank](https://sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html)：參考高效候選召回與內容互動精排的分工，以及候選規模與模型成本的關係。

---

## [Q-0315] 混合檢索比單路檢索在哪個環節獲得收益？

- **難度**：進階 ｜ **題型**：效果評估 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0315
- **考點聚焦**：召回互補與收益歸因。先比較單路與混合候選的證據召回，再固定重排和生成看答案收益；分清是召回互補還是後續環節變化。

## 核心回答

混合檢索的直接收益通常先發生在**候選召回與排序階段**：關鍵詞和向量通道可以補充彼此漏掉的證據，融合再將兩路訊號整理為統一排序。後續重排、上下文構建和生成，決定這些證據能否轉化為更好的回答。

- **召回互補**：`BM25` 擅長利用詞項命中訊號，向量檢索擅長匹配不同措辭的相近含義。兩路並集可能覆蓋單路漏掉的正確片段。
- **排序改善**：共同命中或某一路特別有效的候選，可能經融合進入更靠前的位置；排序不當也可能把它擠掉。
- **回答改善**：正確證據還要經過重排與上下文選擇，模型才能用它回答。因此召回率提升不等於答案正確率必然提升。

要回答“收益在哪裡”，應固定資料與下游配置，分別比較單路召回、混合召回、加重排後的結果，再檢查最終答案和延遲成本。

## 用一個查詢看收益怎樣傳遞

使用者問：“`E1027` 報錯時，怎樣保留任務進度並重新執行？”一份手冊明確包含錯誤碼，另一份恢復說明用了“儲存檢查點後繼續”的表述。

向量檢索可能找到通用恢復說明，卻把錯誤碼相似的其他故障也排在前面；關鍵詞檢索可能準確找到 `E1027` 手冊，卻漏掉與使用者措辭不同的檢查點說明。兩路結合，有機會同時把故障條件和恢復步驟送入候選池。

接下來仍有三種不同結果：

1. 正確片段原先未被單路召回，混合後進入候選池，這是**覆蓋範圍的收益**。
2. 正確片段原先已在候選池，但融合或重排後才進入前幾名，這是**排序的收益**。
3. 片段已經靠前，但上下文被截斷、引用了舊版或生成遺漏關鍵條件，回答仍可能錯誤，這需要繼續檢查後續環節。

這個例子說明可能的作用位置，實際收益大小取決於查詢和知識庫，需用業務問題驗證。

## 怎樣設計比較，避免把其他變化算給混合檢索

先準備帶有相關證據位置的問題集，並按精確編號、專有名詞、同義表達、多個條件和無答案等型別分組。相同問題使用同一文件快照、切塊、許可權與版本條件，比較 `BM25`、向量和兩路融合。

可以做兩組互補實驗：

- **看互補性**：保持各單路配置不變，檢查兩路候選並集新增了哪些相關證據。這能回答“另一條通道補回了什麼”，但並集更大，不能只據此判斷相同成本下更優。
- **看實際取捨**：在接近的總候選、重排數量、最終上下文和延遲預算下比較單路與混合方案，避免僅靠多取一倍候選獲得優勢。某些預算無法同時完全相等時，明確記錄差異。

再固定同一個 `Reranker`，對單路和混合候選分別重排。這樣才能分清提升來自候選池變化，還是來自額外增加了精排模型。比較最終回答時，也應固定生成模型、Prompt 和上下文預算，保留逐題結果及其波動。

融合引數在一部分問題上調整，再用未參與調整的問題檢查；反覆在同一組題上挑權重，會高估泛化效果。

## 每一階段看什麼指標

**召回階段**看證據 `Recall@K`、有效候選和重複比例，並定位新增相關片段來自哪條通道。這裡的 Recall 是相對於標註相關證據的覆蓋率，不是 `ANN` 與精確向量近鄰的重合率。

**融合和重排階段**看相關證據在最終 `Top-N` 中的位置。只有一個主要答案時可以觀察首個相關結果的排名；存在多個分級相關片段時，可用 `nDCG` 等排序指標。指標應配合具體錯誤案例，不能只看平均分。

**上下文與回答階段**看必需證據是否真正進入模型輸入，檢查條件是否完整、引用是否正確、答案是否忠實。特別留意無答案、舊版本和多條件問題。

**成本階段**分別記錄兩路查詢、合併和重排耗時，以及候選數、Token 和資源消耗。並行檢索通常要等兩路達到合併條件，還會受共享資源競爭影響，不能直接把兩路延遲相加或只取其中較快的一路。

## 為什麼混合檢索也可能變差

如果兩路召回幾乎相同，新增通道主要增加成本；如果精確匹配通道的分詞不合適，或語義模型把相似型號混在一起，融合也可能把錯誤證據推到前面。候選過多還會增加重排開銷，重複片段可能擠佔上下文。

在相同條件下，未截斷的兩路並集不會丟掉任一單路已有的候選；但實際系統要融合、排序並擷取有限條數，因此最終 `Top-K` 的召回和準確性都可能下降。可以透過分組評估調整候選數、融合方式或查詢路由，而不是假定兩路始終同時使用最好。

## 追問：怎樣在面試中講實驗結果

先說明問題集和比較條件，再講哪個查詢型別得到改善、改善發生在哪個階段，以及付出了什麼代價。例如“新增關鍵詞通道補回了錯誤碼手冊，但通用解釋類問題變化不大；重排後相關片段更靠前，代價是增加檢索和精排耗時”。具體數字使用自己的實驗結果，並保留一個改善案例和一個未改善案例，便於繼續追問。

## 對應教程

- [向量資料庫與 Embedding 實戰](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/18-%E5%90%91%E9%87%8F%E6%95%B0%E6%8D%AE%E5%BA%93%E4%B8%8EEmbedding%E5%AE%9E%E6%88%98.md)：§6.4 解釋過濾、混合召回與重排分別解決什麼問題，適合先建立階段劃分；本文進一步展開分階段比較和預算控制。

## 參考資料

- 國內：[JavaGuide：RAG 檢索最佳化](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/rag/rag-optimization.md)：借鑑混合召回、候選預算與重排的分工，說明正文中覆蓋、排序和回答收益需要分階段歸因。
- 國內：[JavaGuide：RAG 向量儲存與索引](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/rag/rag-vector-store.md)：依據語義、關鍵詞與 ANN 的不同評測物件，說明正文中業務證據 Recall 與近似近鄰重合率的區別。
- 國內：[Onefly / zero2Agent：RAG 與檢索](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/09-rag-retrieval/index.md)：借鑑精確術語、同義表達及無增益場景，組織正文中按查詢分組的收益評估和反例。
- 國外：[Microsoft：Hybrid search ranking](https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking)：依據 RRF 合併與後續語義排序的職責，說明正文中候選覆蓋和排名改善可能發生的不同位置。
- 國外：[Sentence Transformers：Retrieve & Re-Rank](https://sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html)：依據 Bi-Encoder 召回與 Cross-Encoder 精排的兩階段結構，說明正文中固定重排器比較候選覆蓋、且精排不能補回漏召回的原因。

## RAGFlow（Python）

### 核心回答

`RAGFlow` 混合檢索的收益，首先看**關鍵詞與向量訊號是否讓正確證據進入候選並排到前面**。關鍵詞適合保留型號、錯誤碼等精確詞，向量適合覆蓋不同措辭的相近含義；配置重排模型後，再對這些候選做更細的相關性判斷。召回、融合與模型重排是不同環節，不能把最後答案的改善全部歸因於混合檢索。

例如使用者同時給出一個錯誤碼和口語化的故障描述，詞項訊號有助於區分相近錯誤碼，語義訊號有助於找到使用另一種措辭的處理步驟。是否真正受益，要在同一批文件和問題上比較關鍵詞、向量、混合三組結果，再固定生成配置檢查答案。

用於裝置售後時，可在業務層維護“裝置型號、韌體適用區間到知識庫與文件”的關係，先確定本次允許範圍，再傳入檢索。型號或韌體缺失時補問，沒有適用手冊時直接返回資料缺口，避免把空匹配變成不限文件查詢。這屬於裝置適用範圍的接入設計，混合檢索只在給定範圍內排序。

### 候選召回與重排怎樣銜接

`Dealer.search()` 先構建關鍵詞匹配表示式和查詢向量，帶上知識庫、文件範圍等過濾條件，把詞項、稠密向量及融合表示式交給底層儲存檢索。`knn_top_k`、`knn_num_candidates` 控制向量檢索範圍；`rerank_candidates_count` 控制送入後續排序的候選視窗；`page_size` 決定最終返回數量。這些引數不是同一個 `Top-K`。[混合查詢構造](https://github.com/infiniflow/ragflow/blob/a024bea0cd93f39e6652a42bf84dd20c55bc560b/rag/nlp/search.py#L186)、[檢索引數與候選視窗](https://github.com/infiniflow/ragflow/blob/a024bea0cd93f39e6652a42bf84dd20c55bc560b/rag/nlp/search.py#L593)。

模型重排只能重排這個視窗裡已有的片段。正確證據沒進入候選，換一個重排模型也找不回來；候選變多則會增加重排開銷。因此應分別檢查證據有沒有召回、融合後排在哪裡、重排後有沒有進入最終上下文。

### 為什麼要說明使用哪個後端

當前實現的評分路徑與文件引擎有關，不能統一概括為 `RRF`：

- **`Infinity`**：在後端歸一化各路分數並加權融合，未配置重排模型時直接使用融合分數。
- **`Elasticsearch`**：取得候選後，再發起限定候選標識的向量查詢，獲取乾淨的餘弦分數，與本地詞項相似度按使用者權重組合。
- **`OceanBase`、`SereneDB`**：返回片段向量，沿用依賴向量的本地評分路徑。
- **`GaussDB`**：在資料庫側完成融合及 `PageRank` 評分，本地再補標籤等排序特徵。

配置 `rerank_mdl` 時，則進入 `rerank_by_model()`：模型對問題和候選文字評分，隨後與詞項分數、排序特徵組合。`vector_similarity_weight` 在這一分支作為模型分數的組合權重使用，不能仍把該項解釋成原始向量餘弦相似度。[後端分支與最終排序](https://github.com/infiniflow/ragflow/blob/a024bea0cd93f39e6652a42bf84dd20c55bc560b/rag/nlp/search.py#L674)、[模型重排的分陣列合](https://github.com/infiniflow/ragflow/blob/a024bea0cd93f39e6652a42bf84dd20c55bc560b/rag/nlp/search.py#L558)。

### 怎樣驗證收益來自哪裡

先固定文件快照、解析和切分結果、知識庫與文件範圍、模型版本，準備帶正確證據標註的問題集，並區分精確詞查詢、同義表達和混合查詢。

1. **看候選覆蓋**：比較單路和混合的證據 `Recall@K`，記錄正確片段由哪一路補入。若混合組用了更大候選池，再補一組相同候選數量或相近成本的對照。
2. **看排序**：固定同一個重排模型，比較正確片段的排名、`nDCG@K` 或前若干條證據命中率；再在同一候選集上開關重排，區分融合收益與模型收益。
3. **看最終回答和代價**：固定提示詞、上下文預算和生成模型，檢查答案正確性、引用是否支援結論，以及檢索和重排延遲。

這是一套評估方法，不能由原始碼直接推出準確率提升。混合後的噪聲、候選截斷和重排成本，都可能抵消召回互補的收益。

### 參考資料

- 國內：[BAAI：BGE-M3 模型說明](https://huggingface.co/BAAI/bge-m3)：參考稠密、稀疏檢索的互補性，以及先混合召回、再模型重排的分工；不表示本專案必用該模型。
- 國內：[JavaGuide：RAG 最佳化](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/rag/rag-optimization.md)：參考精確詞與語義查詢的區別，以及候選池、重排結果和上下文預算應分別控制的解釋。
- 國外：[Microsoft：Hybrid Search Scoring](https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking)：參考融合與語義重排是不同階段；其中的 `RRF` 是該服務的實現，不能直接套用到全部 `RAGFlow` 後端。
- 國外：[Sentence Transformers：Retrieve & Re-Rank](https://sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html)：參考高效召回與高成本精排的兩階段取捨。

---

## [Q-0665] 混合檢索權重如何配置？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0665
- **考點聚焦**：融合權重與分數校準。固定候選集試權重或 RRF，按問題型別觀察召回/排序與最終答案；原始分數先校準，避免大分值一路支配。

## 核心回答

先確定系統採用**分數加權還是排名融合**，再調權重。分數加權需要先統一分數方向並歸一化，避免 `BM25` 與向量相似度的量綱差異主導排序；`RRF` 則根據各路名次融合，可以直接調整各路的排名貢獻。

配置時可從語義、關鍵詞等權開始，固定知識庫、候選集和重排配置，用同一批問題比較幾組權重。型號、錯誤碼等精確查詢重點看關鍵詞結果是否被保留，同義改寫問題重點看語義召回；同時檢查正確證據的排名、最終答案和延遲。權重由分組評測決定，沒有適用於所有知識庫的固定比例。

## 兩種融合方式的權重含義不同

**分數加權**可以寫成：

$$
S(d)=\alpha\,\hat{s}_{\text{vector}}(d)+(1-\alpha)\,\hat{s}_{\text{keyword}}(d)
$$

其中，帶帽分數表示經過歸一化、且都以高分表示更相關的得分。這裡約定 $\alpha$ 是向量權重，具體產品的引數方向要按其定義確認。歸一化方法也影響結果，例如按當前候選集做 `min-max` 會保留分數差距，但候選集變化也會改變歸一化值。[阿里雲混合搜尋說明](https://help.aliyun.com/zh/polardb/polardb-for-xscale/hybrid-search)、[Weaviate 融合策略](https://docs.weaviate.io/weaviate/concepts/search/hybrid-search)。

**加權 `RRF`** 可以寫成：

$$
S(d)=\sum_{i:\,d\in L_i}\frac{w_i}{c+\operatorname{rank}_i(d)}
$$

$L_i$ 是第 $i$ 路候選列表，$w_i$ 控制該路貢獻，名次從 1 開始；未被某一路召回的文件不從該路獲得貢獻。$c$ 是平滑引數，與每路召回多少條是兩個不同引數。`RRF` 無需將原始分數換到同一尺度，代價是忽略原始得分之間的差距。[Azure RRF 機制](https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking)。

兩種方式裡的權重都表示排序貢獻，最終來自某一路的結果比例還取決於候選數量、名次以及兩路重合情況。

## 實際怎樣調

1. **先保住候選覆蓋。** 分別測試向量、關鍵詞和混合召回，確認正確證據是否進入候選池。若錯誤碼被分詞拆壞，或正文根本沒有入庫，應先處理這些問題；調整融合權重不能找回兩路都沒召回的證據。
2. **固定條件比較權重。** 在同一批已儲存的候選列表上比較權重，例如向量權重取 `0.3`、`0.5`、`0.7`，觀察精確匹配、語義問法與混合問題各自的命中和排序。這只是試驗取點；選出方案後，還要在未參與調參的問題上覆核，避免只適合少數樣例。
3. **再驗證完整鏈路。** 分開記錄候選池的證據覆蓋、融合後的排名、重排後的排名和最終引用。可用命中率看是否找對證據，用 `MRR` 看第一個正確證據排得多靠前，再檢查答案是否得到引用支撐，以及重排耗時和 `Token` 成本。

候選數、融合權重、過濾閾值和最終引用量各有職責：候選數影響召回覆蓋，權重改變候選順序，閾值按指定分數剔除低相關結果，引用量控制模型讀取的內容。需要單獨確認閾值作用於哪種分數，不能把向量相似度閾值直接當成融合分數或重排分數閾值。

## FastGPT（TypeScript）

### 核心回答

`FastGPT` 的預設文字檢索流程在選擇 `mixedRecall` 後，同時召回向量結果與全文結果，透過 `embeddingWeight` 控制加權 `RRF`：向量一路用 $w$，全文一路用 $1-w$。它融合的是**名次貢獻**，不是把原始向量分數與全文分數按比例相加。

調參時需要把兩種權重分開：`embeddingWeight` 控制向量與全文的融合；`rerankWeight` 控制原召回排名與模型重排排名的融合。最低相關度 `similarity` 是否生效，還取決於搜尋模式和重排是否成功；最終引用量由 `limit` 的 `Token` 預算控制。

### 雙路召回與融合

`countRecallLimit()` 在混合模式中將向量和全文候選上限分別設為 `80`、`60`；多查詢結果先在各自通道內合併，再分別截到該上限。這些是當前實現的候選配置，不是最終引用條數。[候選數量](https://github.com/labring/FastGPT/blob/6f1f6f074912aaa4eb92841793810c02a9a821ac/packages/service/core/dataset/search/defaultRecall/utils.ts#L13)、[通道內合併](https://github.com/labring/FastGPT/blob/6f1f6f074912aaa4eb92841793810c02a9a821ac/packages/service/core/dataset/search/defaultRecall/result.ts#L48)。

服務函式中 `embeddingWeight` 預設為 `0.5`。兩路都有結果且參與融合時，`datasetSearchResultConcat()` 按資料塊標識合併，累加：

$$
S(d)=\frac{w}{60+r_{\text{vector}}(d)}+\frac{1-w}{60+r_{\text{fulltext}}(d)}
$$

其中，$r$ 表示該通道中從 1 開始的名次，只計入該資料塊實際出現的通道。這裡的 `60` 是原始碼中的平滑常數；若僅剩一路有效列表，函式直接返回該列表。[權重傳入](https://github.com/labring/FastGPT/blob/6f1f6f074912aaa4eb92841793810c02a9a821ac/packages/service/core/dataset/search/defaultRecall/index.ts#L111)、[RRF 實現](https://github.com/labring/FastGPT/blob/6f1f6f074912aaa4eb92841793810c02a9a821ac/packages/global/core/dataset/search/utils.ts#L5)。

### 重排、閾值和引用上限

重排需要開啟 `usingReRank`，並有有效查詢和重排模型。文字候選去重後交給模型；`rerankWeight` 預設為 `0.5`，模型重排結果與原融合結果再做一次加權 `RRF`。設為 `1` 時採用模型重排列表；重排失敗則回退到原召回列表，並返回 `usingReRank=false`。[重排啟用條件](https://github.com/labring/FastGPT/blob/6f1f6f074912aaa4eb92841793810c02a9a821ac/packages/service/core/dataset/search/defaultRecall/index.ts#L45)、[重排融合與失敗回退](https://github.com/labring/FastGPT/blob/6f1f6f074912aaa4eb92841793810c02a9a821ac/packages/service/core/dataset/search/defaultRecall/rerank.ts#L72)。

最終先做內容去重，再處理閾值和引用預算。有效重排時，帶 `reRank` 分數的結果按該分數與 `similarity` 比較，缺少這類分數的結果保留；未有效重排時，只有純向量模式按向量分數過濾，混合模式不啟用這項最低相關度過濾。因此，混合搜尋裡只提高 `similarity`，未必會減少結果，需要同時檢查實際返回的 `usingReRank` 和 `usingSimilarityFilter`。[過濾條件](https://github.com/labring/FastGPT/blob/6f1f6f074912aaa4eb92841793810c02a9a821ac/packages/service/core/dataset/search/defaultRecall/result.ts#L77)。

隨後按 `limit` 控制引用的 `Token` 預算。該實現按塊累計並保留跨過預算的當前塊，因此不是嚴格逐 `Token` 截斷，也不能用增大 `limit` 代替擴大召回候選池。[最終處理順序](https://github.com/labring/FastGPT/blob/6f1f6f074912aaa4eb92841793810c02a9a821ac/packages/service/core/dataset/search/defaultRecall/index.ts#L170)、[引用預算處理](https://github.com/labring/FastGPT/blob/6f1f6f074912aaa4eb92841793810c02a9a821ac/packages/service/core/dataset/search/defaultRecall/utils.ts#L39)。

### 用什麼問題驗證

例如在供應商准入資料庫中，分別準備“`ISO 9001` 證書需要提交哪些材料”和“質量管理資質怎麼準備”這類問題。先固定重排、問題擴充套件與引用預算，只調整 `embeddingWeight`，檢查對應資料條款能否進入前列；再獨立調整 `rerankWeight`，觀察精確標準名稱有沒有被相近資質說明擠掉。

如果文件已在候選池中但融合後靠後，才針對權重比較；若候選池沒有對應文件，則回查索引、全文分詞、查詢與集合過濾。上述答法針對文字混合檢索，圖片描述和圖片向量在該版本中還有獨立融合分支。

## 對應教程

- [《從零開始學 AI 智慧體》第 19 章：RAG 檢索增強生成](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/19-RAG检索增强生成.md)：參考混合檢索、重排與問題—期望證據迴歸的分工；本文補充融合公式和具體權重除錯。
- [第 18 章：向量資料庫與 Embedding 實戰](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/18-向量数据库与Embedding实战.md)：參考後設資料過濾、混合召回和候選重排的區別。

## 參考資料

- 國內：[JavaGuide：RAG 系統最佳化](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/rag/rag-optimization.md)：參考按查詢型別保留關鍵詞或語義訊號、區分候選覆蓋與排序問題，以及命中率、`MRR` 和答案引用的分層評測。
- 國內：[Datawhale：混合檢索](https://github.com/datawhalechina/all-in-rag/blob/main/docs/chapter4/11_hybrid_search.md)：參考稠密與稀疏檢索互補，以及原始分數加權和倒數排名融合的不同含義。
- 國內：[阿里雲：AI 搜尋—混合搜尋](https://help.aliyun.com/zh/polardb/polardb-for-xscale/hybrid-search)：參考得分歸一化後加權的必要性，以及按關鍵詞和自然語言查詢側重調整權重的做法。
- 國內：[FastGPT：知識庫搜尋方案和引數](https://doc.fastgpt.io/zh-CN/guide/dataset/dataset_engine)：參考語義、全文、混合檢索與結果重排的職責，以及最低相關度和引用上限的適用範圍；具體順序按上方固定原始碼說明。
- 國外：[Microsoft：Hybrid Search Scoring with RRF](https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking)：參考按名次融合、平滑引數與召回數量相互獨立，以及融合分數與模型重排分數分開理解。
- 國外：[Weaviate：Hybrid search](https://docs.weaviate.io/weaviate/concepts/search/hybrid-search)：參考分數融合保留原始得分差距、排名融合捨棄差距的取捨，以及歸一化和權重引數對結果的影響。

---

## [Q-0251] 向量檢索、BM25、重排在混合 RAG 中如何配合？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0251
- **考點聚焦**：多路召回、融合與重排。向量召回覆蓋語義，BM25 抓精確詞，兩路合併去重或融合後重排；先統一許可權過濾，再按預算組裝上下文。

## 核心回答

**向量檢索與 `BM25` 負責從不同角度召回候選，融合負責合併兩路排序，重排負責進一步判斷問題與候選片段的相關性。** 它們通常按以下流程協作：

1. 確定租戶、許可權和版本等檢索範圍，讓兩路召回都遵守這些條件。
2. 並行執行向量召回和 `BM25` 召回：前者覆蓋語義改寫，後者保留錯誤碼、型號等詞項訊號。
3. 按片段 ID 合併候選，保留各路排名與來源，再用 `RRF` 等方法融合。
4. 對有上限的候選集合執行 Rerank，選取更相關的片段；最後去冗餘、補充必要上下文並保留引用，交給大模型生成答案。

例如，問“E1042 導致頻繁退出怎麼辦”，`BM25` 有助於找準錯誤碼，向量檢索補充不同表述的排障資料，重排再區分“只提到故障”和“給出適用處理步驟”的候選。**候選裡沒有正確證據時，重排無法把它補回來。**

## 從召回到上下文，怎樣接起來？

下面展示線上檢索部分。許可權和業務範圍應進入兩路檢索條件，不能等資料進入模型上下文後才處理。

```mermaid
%%{init: {"themeVariables":{"fontSize":"16px"},"flowchart":{"nodeSpacing":16,"rankSpacing":30,"padding":10}}}%%
flowchart TB
    Q[问题与过滤条件] --> V[向量召回]
    Q --> B[BM25 召回]
    V --> U[按 ID 合并<br/>保留两路排名与来源]
    B --> U
    U --> F[RRF 融合]
    F --> R[有限候选重排]
    R --> C[构建证据上下文]
    C --> A[生成并引用来源]
```

圖中把融合和模型重排分成了兩步：前者利用已有檢索名次，後者重新閱讀問題與候選文字。

### 先保住候選，再統一排序

向量召回按模型學到的語義表示找相近片段；`BM25` 根據詞項頻次、稀有程度及長度等訊號排序。假設某篇“E1042 處理手冊”只在 `BM25` 通道命中，取兩路候選的並集就能保留它，避免直接取交集造成漏召回。

同一片段可能被兩路同時命中。合併時用穩定的片段 ID 關聯結果，並保留它在兩個列表中的名次，不能去重後只剩一個分數。文件版本不同的片段也不應僅因文字相近而混成同一證據。過濾發生在 `ANN` 前、搜尋過程中還是搜尋後，要核對具體引擎；嚴格過濾導致結果不足時，還需要檢查候選規模與過濾後的有效召回。

### 融合不直接相加異構原始分數

`BM25` 分數與向量相似度通常沒有統一量綱和取值範圍，直接相加可能讓某一路支配結果。`RRF` 使用名次規避這一步校準，其等權形式為：

```text
RRF(d) = Σ 1 / (c + rank_i(d))
```

其中 `rank_i` 從 1 開始，只對片段實際出現的列表求和；沒有命中的一路貢獻為 0。`c` 是平滑常數，與每路召回多少條的 `Top-K` 不同。設 `c=60`，A 在兩路都排第 2，則得分約為 `0.03226`；B 只在一路排第 1，則得分約為 `0.01639`，因此 A 會排在 B 前面。這個推演說明多路一致命中如何影響排名，並不表示 A 的內容一定更正確。[Azure RRF 文件](https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking)解釋了融合過程及其與後續語義重排的關係。

`RRF` 會捨棄原始分數之間的距離資訊。若要採用加權分數融合，應先定義並驗證歸一化與權重；`RRF` 的平滑常數本身也不等於通道權重。

### 重排之後，仍要構建證據上下文

常見 `Cross-Encoder` 將“問題—候選片段”一起輸入模型，讓兩段文字直接互動，比獨立向量比較更細緻；代價是每個候選都需要額外推理。因此，召回量、送入重排的數量、最終上下文大小應分別設定，結合延遲和成本調優。

排在前面的片段還要經過證據組織：刪除高度重複內容，必要時補回相鄰條款，保留產品、版本、否定條件和來源位置，再按 Token 預算組裝上下文。重排分數衡量相關性，不負責驗證手冊是否過時、處理步驟是否真實有效。

## 常見追問

**怎樣驗證混合檢索確實有收益？** 固定知識庫、切塊、過濾條件、查詢集和生成配置，對比 `BM25`、向量、混合、混合加重排四組。分別檢查候選證據的 `Recall@K`、排序質量、最終答案與引用，以及延遲、成本；再按錯誤碼和自然語言改寫等查詢型別看變化。評測方法可參考[如何設計 RAG 評估方案和指標](/question/q-0543/)。

**答案仍然不準，先調哪一層？** 正確片段未召回，先查資料、查詢和召回；已經召回卻被排掉，查融合、候選截斷與重排；進入上下文後仍答錯，再查證據組織與生成。這樣才能把改動與具體失敗關聯起來。

**混合檢索一定要加模型重排嗎？** 不一定。`RRF` 可以直接融合兩路排名；如果融合結果已經滿足質量與延遲要求，可以先保留這條基線。增加模型重排後，再比較排序質量、答案效果和額外成本，決定是否採用。

## 對應教程

- [向量資料庫與 Embedding 實戰](https://github.com/didilili/ai-agents-from-zero/blob/main/18-%E5%90%91%E9%87%8F%E6%95%B0%E6%8D%AE%E5%BA%93%E4%B8%8EEmbedding%E5%AE%9E%E6%88%98.md)：6.4 節區分過濾、混合檢索與重排的職責。
- [RAG 檢索增強生成](https://github.com/didilili/ai-agents-from-zero/blob/main/19-RAG%E6%A3%80%E7%B4%A2%E5%A2%9E%E5%BC%BA%E7%94%9F%E6%88%90.md)：2.4 節介紹混合、重排與評測方向。
- [電商問數：召回資訊合併與上下文構建](https://github.com/didilili/ai-agents-from-zero/blob/main/%E5%AE%9E%E6%88%98%E9%A1%B9%E7%9B%AE-%E7%94%B5%E5%95%86%E9%97%AE%E6%95%B0/12-%E5%8F%AC%E5%9B%9E%E4%BF%A1%E6%81%AF%E5%90%88%E5%B9%B6%E4%B8%8E%E4%B8%8A%E4%B8%8B%E6%96%87%E6%9E%84%E5%BB%BA.md)：第 2、5 節展示召回資訊如何合併為上下文；BM25、RRF 與 Cross-Encoder 的組合見本文的通用流程。

## 參考資料

- 國內：[JavaGuide：RAG 最佳化——從召回、重排到上下文工程](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/rag/rag-optimization.md)：參考候選預算、重排與上下文組織的工程討論，把多路召回接成可評測的完整流程。
- 國內：[JavaGuide：RAG 場景下的向量資料庫](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/rag/rag-vector-store.md)：結合近似檢索與過濾的互動，解釋為什麼過濾後可能不足量，以及應該檢查哪個環節。
- 國內：[Hello-Agents：第八章記憶與檢索](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter8/%E7%AC%AC%E5%85%AB%E7%AB%A0%20%E8%AE%B0%E5%BF%86%E4%B8%8E%E6%A3%80%E7%B4%A2.md)：借鑑候選合併與按 ID 去重的實現，說明怎樣整理多路結果；文中的多查詢擴充套件與本文的 BM25 混合召回屬於不同策略。
- 國內：[zero2Agent：RAG 與檢索](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/09-rag-retrieval/index.md)：參考混合檢索的適用條件和 Cross-Encoder 的兩階段分工，說明候選覆蓋、排序精度與推理成本如何取捨。
- 國內：[BAAI：BGE-M3 模型文件](https://huggingface.co/BAAI/bge-m3)：參考混合召回後接模型重排的組合，說明正文中候選檢索與精排的分工；所參考的模型稀疏檢索與本文 BM25 通道屬於不同詞法實現。
- 國外：[Elastic：BM25 Similarity](https://www.elastic.co/docs/reference/elasticsearch/index-settings/similarity)：依據 BM25 的詞頻飽和與長度歸一化機制，說明關鍵詞通道的排序依據。
- 國外：[Microsoft：Hybrid Search Scoring with RRF](https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking)：依據 RRF 的排名融合方法，解釋融合分數怎樣計算，以及它與後續模型重排有什麼區別。
- 國外：[Sentence Transformers：Retrieve & Re-Rank](https://sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html)：參考 Bi-Encoder 召回與 Cross-Encoder 重排的計算方式，說明為何先縮小候選集，再逐對判斷相關性。

---

## [Q-0489] 召回已足夠多時能否去掉 Reranker，排序為何影響最終回答？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0489
- **考點聚焦**：排名截斷與重排增益。正確證據在候選中仍可能因排名靠後被截掉；固定候選池對比有無重排的上下文證據覆蓋、答案和時延再決定。

## 核心回答

**可以去掉獨立 `Reranker`，但不能因為“候選已經很多”就判斷它沒有價值。**召回關注正確證據有沒有進入候選池，重排關注其中哪些更能回答問題、應當優先進入有限的模型上下文。

即使關鍵證據已經召回，如果排在後面被截掉，或被大量相似但無用的內容淹沒，最終回答仍可能出錯。重排透過更精細地比較問題與候選，改善證據選擇；它不能找回根本沒召回的內容，也不保證排序一定正確。

是否保留，應在相同候選和上下文預算下做有無重排的對照，同時看答案質量、引用、延遲和成本。初始排序已足夠好、候選少或延遲要求嚴格時，可以不用獨立模型重排，保留必要的過濾、去重和排序即可。

## 展開說明

### 1. 候選數量、證據覆蓋和最終上下文不是一回事

兩路各返回很多條，可能只是重複、泛相關內容更多，並不說明已經覆蓋答案所需的證據。即使相關證據確實在候選池裡，最終給模型的內容仍受條數、長度和 Token 預算限制。

假設融合後有 50 個候選，最終只能放入少量片段。這只是示意配置：如果關鍵證據位於初始排序後部，它可能根本沒進入模型輸入；增加候選數不會自動解決這個問題。因此粗召回範圍、重排處理範圍與最終上下文規模應分別控制。

即使全部放得下，材料的干擾、重複和位置也可能影響模型使用證據。長上下文研究展示過這種位置敏感性，但具體程度取決於模型和任務，不能簡單說“越靠前權重永遠越高”。排序首先決定哪些材料被選入，其次還影響輸入組織。

### 2. 重排為什麼可能比初始相似度更有用？

向量檢索通常分別編碼問題和文件，便於在大規模集合中快速尋找相近內容；`BM25` 強調詞項匹配。兩者都可能召回主題相近，卻沒有回答關鍵條件的片段。

`Cross-Encoder` 是一種常見重排方式：把問題與候選一起輸入模型，判斷二者的匹配程度，可以更細緻地比較實體、條件和語義關係。還存在規則、其他專用模型或 LLM 等重排方式，不必把 `Reranker` 限定成某一種架構。

例如假設產品知識庫裡同時有“匯出功能簡介”“離線模式說明”和“離線模式下的匯出限制”，使用者問離線時能否匯出指定格式。前兩段可能很相似，第三段才含決定答案的限制。好的重排有機會把它優先選入，但仍要驗證模型是否正確識別了限制條件。

重排也有上限：正確證據沒有進入候選、片段被切壞或打分時被截斷，都不是再排一次就能解決。排序分數還只表達特定模型的相關性判斷，不等於事實正確性或來源權威性。

### 3. 哪些情況下可以不加獨立 Reranker？

如果透過精確標識、結構化過濾或高質量初始檢索就能得到少量清楚的證據，額外模型打分可能收益有限。低延遲任務也可能接受更簡單的流程，前提是已有證據選擇和回答質量滿足要求。

如果混合召回包含大量近似候選，關鍵條件常被初始排序漏到後面，則更值得評估重排。候選越多，成對打分通常也越耗資源，可以限制重排範圍、批次處理或快取相容結果，不能為了覆蓋率把全部知識庫都交給昂貴的打分模型。

去掉獨立 `Reranker`，不等於完全沒有排序。仍可沿用檢索分數、排名融合或明確業務規則，並進行去重與上下文選擇。版本、適用範圍等確定條件應先處理，不能指望相關性模型替代這些規則。

### 4. 怎樣做一個能回答選型問題的消融實驗？

先固定資料版本、查詢集、候選池、生成模型和提示詞，對比“初始排序後選上下文”與“同一候選重排後選上下文”。兩組使用相同的上下文預算，避免把增加材料量帶來的變化誤算成重排收益。

先看候選是否覆蓋標準證據，再比較前排相關性和必要證據的保留情況，可用 `Precision@N`、`MRR` 或 `nDCG` 等合適指標；最後看答案正確性、引用是否支援結論、無答案問題的處理，以及平均和 `P95` 延遲、費用。

問題集應包含精確術語、同義表達、否定或限定條件、長片段及無答案情況，並分組檢視結果。重排平均有效但某個領域明顯變差時，還需檢查模型適配、輸入截斷和分數閾值，不能只看總體平均值。

如果去掉重排後質量仍滿足要求且明顯降低成本，就可以簡化；如果重排減少了關鍵錯誤且延遲可接受，就保留。也可以進一步評估只在困難查詢啟用重排，但條件選擇本身同樣需要驗證。

## 常見追問

### 兩路召回後已有 RRF，還需要 Reranker 嗎？

`RRF` 根據各路候選的名次融合，主要利用不同檢索方式的互補性；它並不重新細讀問題與正文。獨立 `Reranker` 增加了一次相關性判斷，是否值得由對照結果決定。融合機制可結合[多路召回融合](/question/q-0314/)理解。

### 把更多文件交給 LLM，讓它自己挑可以嗎？

可以作為一種待比較方案，但會增加輸入量，也把證據篩選交給生成模型承擔。要檢查是否漏用關鍵片段、受干擾內容誤導，以及額外耗時和費用；視窗能容納不等於模型能夠穩定利用全部資訊。

### 加了 Reranker，Recall 就一定提高嗎？

候選池沒有變化時，粗召回的覆蓋不會因重新排序憑空增加；重排可以改變前 N 條的證據覆蓋，也可能把正確證據排低。所以要說明評估在哪一層、截斷位置是什麼，不能混用候選 Recall 和最終上下文質量。

### 重排分最高的片段，就應該完全相信嗎？

不能。相關性與正確性不同，還要看適用版本、來源和證據之間是否衝突。重排通常幫助選材料，最終結論仍需被材料支援。

## 對應教程

- [RAG 檢索增強生成](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/19-RAG%E6%A3%80%E7%B4%A2%E5%A2%9E%E5%BC%BA%E7%94%9F%E6%88%90.md)：在召回、重排與上下文組裝之間解釋職責，並把檢索條數和重排列為可進一步驗證的最佳化項，適合對照候選怎樣變成最終模型輸入。

## 參考資料

- 國內：[JavaGuide：RAG 最佳化](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/rag/rag-optimization.md)：區分候選範圍、重排結果和最終上下文，說明“主題相關”為什麼未必“足以回答”。
- 國內：[zero2Agent：RAG 與檢索](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/09-rag-retrieval/index.md)：借鑑同候選有無重排的消融與分階段評估，說明正文中獨立 Reranker 是否值得保留需看質量、延遲和成本。
- 國內：[WeThinkIn：RAG 與混合檢索工程](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/10_Agent_RAG%E4%B8%8E%E6%B7%B7%E5%90%88%E6%A3%80%E7%B4%A2%E5%B7%A5%E7%A8%8B%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：說明混合檢索與重排的不同作用，以及候選預算、輸入截斷和分組對照怎樣影響結論。
- 國外：[Sentence Transformers：Retrieve & Re-Rank](https://sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html)：用完整兩階段檢索示例解釋雙塔召回和 Cross-Encoder 聯合打分，以及細粒度判斷的執行成本。
- 國外：[Liu 等：Lost in the Middle](https://arxiv.org/abs/2307.03172)：透過改變證據位置和干擾文件數量的受控實驗，展示候選已經進入上下文之後，模型仍可能受到輸入組織的影響。

---

## [Q-0314] BM25 與向量檢索結果如何融合？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0314
- **考點聚焦**：候選去重與分數、排名融合。兩路按同一塊 ID 去重，用 RRF 融合排名；若加權原始分數須先校準量綱和方向，再重排。

## 核心回答

`BM25` 與向量檢索的原始分數含義和尺度不同，通常先分別召回，再以同一知識塊 ID 合併，用 **`RRF` 按排名融合**；需要保留分數差異時，也可以在校準後加權。實現主線是：

1. 兩路使用一致的業務範圍、許可權和版本條件，各自返回候選、分數與排名。
2. 按穩定的 `chunk_id` 對齊同一知識塊，保留它在每一路的排名，避免重複文字佔滿候選池。
3. 用融合規則計算統一排序。`RRF` 讓在多路靠前的候選累積貢獻，無需直接比較 `BM25` 分數和餘弦相似度。
4. 對融合後的候選按預算擷取，再按需要交給 Reranker 精排，最後組裝回答上下文。

例如使用者查詢帶錯誤碼的故障處理方法，關鍵詞通道可以補充準確命中錯誤碼的手冊，向量通道可以補充不同措辭的處理說明。融合負責把這些候選排到一個列表裡，是否真正改進回答還要用問題集評估。

## RRF 具體怎麼算

採用從 1 開始的排名，等權 `RRF` 可以寫成：

`融合分数(d) = 各路中 1 / (c + 该路排名(d)) 的总和`

`c` 是正的平滑常數；某一路沒有召回該候選，該路就不貢獻分數。下面只做算術示例，取 `c = 10`：

- A 在 `BM25` 第 1、向量第 10：`1/11 + 1/20 ≈ 0.14091`。
- B 在兩路都排第 2：`1/12 + 1/12 ≈ 0.16667`。
- C 只在向量排第 1：`1/11 ≈ 0.09091`。

融合後是 B、A、C。它體現的是“多路共同靠前”能夠累積優勢，並不證明 B 在業務上一定比 A 正確。

`c` 控制排名差異的衰減：較小時更強調頭部名次；較大時，前後名次貢獻更接近。它不是兩路各自的權重，也不是每路取多少候選的 `Top-K`。需要偏向某個通道時，可以顯式設計通道權重；具體產品可能採用不同的加權公式、排名起點和預設值，接入時應按對應實現計算。

## 合併時保留什麼，在哪裡去重

先明確排序單元。如果兩路都檢索知識塊，同一個 `chunk_id` 應歸為一個候選，並保留 `BM25` 排名、向量排名及各自分數，再計算融合貢獻。不能先把它當重複項刪到只剩某一路，否則會丟掉共同命中的資訊。不同索引中的 ID 若不一致，需要先對映到同一份文件版本與知識塊。

相同知識塊去重和近似文字去重也不同。不同文件可能包含近似內容，卻有不同版本、適用物件或出處；不宜僅憑文字相似就合成一條。重排後還可以控制同一文件的片段數量，並在上下文構建時補充必要鄰塊，減少重複內容擠佔預算。

各路召回數、融合後交給重排的數量、最終進入上下文的數量分別配置。融合前就把每路截得很小，可能讓原本有用的候選沒有機會參與比較；把全部候選都交給重排，則可能增加延遲與成本。

## 什麼時候用分數加權

如果分數大小本身具有穩定的區分資訊，可以先把兩路分數變換到可比較的尺度，再計算類似下面的組合：

`融合分数 = w × 词项分数 + (1 - w) × 向量分数`

這裡的“詞項分數”和“向量分數”指變換後的值；若介面返回距離，還需先統一越大越相關的方向。簡單 `Min-Max` 受候選中的極值影響，相同原始分數在不同查詢下可能對應不同歸一化值；候選分數全相等時也要單獨處理。`Qdrant` 的 `DBSF` 則根據每次候選分佈變換後合併，不等於任何輸入都會被截到 0～1。

`RRF` 比較容易作為起點，但會丟棄原始分數差距；分數融合保留的資訊更多，也更依賴校準。選擇哪種、權重多少，應在獨立評估問題上比較，不能把某個固定比例作為通用答案。

## 常見追問

**融合後還要重排嗎？** 根據任務和預算決定。融合利用各路已經給出的排名或分數；`Cross-Encoder` 則把問題和候選正文一起讀，重新判斷相關性。兩者作用不同，但重排只能處理進入其輸入的候選。

**一條通道超時怎麼辦？** 可以按產品要求降級使用成功通道，同時記錄缺失通道和耗時，避免把單路結果計成完整混合檢索實驗。許可權等必要條件在降級時仍需保持。

**怎樣說明融合帶來了收益？** 對比候選召回、融合後排序和最終回答，具體見[混合檢索比單路檢索在哪個環節獲得收益](/question/q-0315/)。

## 對應教程

- [向量資料庫與 Embedding 實戰](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/18-%E5%90%91%E9%87%8F%E6%95%B0%E6%8D%AE%E5%BA%93%E4%B8%8EEmbedding%E5%AE%9E%E6%88%98.md)：§6.4 區分後設資料過濾、混合檢索與重排序；本文進一步展開候選對齊、RRF 計算及分數融合的取捨。

## 參考資料

- 國內：[JavaGuide：RAG 檢索最佳化](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/rag/rag-optimization.md)：借鑑混合檢索的階段候選預算，說明正文中召回、融合後重排與最終上下文數量應獨立設定。
- 國內：[Datawhale：第八章 記憶與檢索](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter8/%E7%AC%AC%E5%85%AB%E7%AB%A0%20%E8%AE%B0%E5%BF%86%E4%B8%8E%E6%A3%80%E7%B4%A2.md)：擴充套件檢索的合併實現展示怎樣按知識塊標識彙總多次召回；這裡借鑑候選身份的組織方式，異構通道的分數融合另按 RRF 等規則處理。
- 國內：[Onefly / zero2Agent：RAG 與檢索](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/09-rag-retrieval/index.md)：參考精確術語與語義查詢的不同收益，說明正文中融合應保留兩路有效候選並按問題型別評估。
- 國外：[Microsoft：Hybrid search ranking](https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking)：依據 RRF 計算過程，解釋正文中排名貢獻和平滑常數、每路 Top-K 的區別。
- 國外：[Qdrant：Hybrid and Multi-Stage Queries](https://qdrant.tech/documentation/search/hybrid-queries/)：依據 RRF 與 DBSF 的融合機制，說明正文中按排名與按分數分佈融合的取捨及具體實現邊界。

---

## [Q-0632] RAG 如何實現 Rerank？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0632
- **考點聚焦**：候選相關性與重排預算。粗召回合併去重後，將問題與每個候選送重排模型打分，擷取能支撐答案的片段；比較證據覆蓋與額外時延。

## 核心回答

Rerank 通常放在粗召回之後：先由向量、`BM25` 等檢索器找出一批候選，統一標識並去重，再用重排模型結合**使用者問題與每個候選內容**重新打分，按分數選出適量證據，最後組裝上下文交給生成模型。

常見實現是 `Cross-Encoder`：將 query 和候選文字一起輸入模型，讓兩者在編碼時直接互動，輸出相關性分數。它比預先分別編碼再算向量相似度更細緻，但查詢時要處理每一對候選，因此只對召回池做精排。重排可以提升候選順序，不能找回沒有召回的證據；許可權、版本和業務條件也需要確定性處理。

## 實現鏈路怎樣銜接

1. 根據真實身份與業務範圍執行檢索，取得候選文字、`chunk_id`、文件版本、原文位置和各路名次。
2. 合併重複候選，保留來源資訊，按所用模型整理問題與候選文字。標題和章節能幫助理解時可以一併提供。
3. 批次計算 query 與候選的相關性分數，按返回的候選索引或標識恢復原文，避免排序後取錯內容。
4. 選取重排結果，必要時補相鄰條件或父段，合併重複上下文，並在 Token 預算內組織證據與引用。

粗召回候選數、重排保留數與最終上下文大小是三個不同的控制量。例如可以先比較較寬的候選池，再把精排後更少的內容送入模型；具體數量由證據覆蓋、任務跨度與延遲評測決定。

## 為什麼不是再算一次向量相似度

雙塔檢索通常預先計算文件向量，查詢時計算問題向量，再快速查近鄰。候選文字與問題在編碼階段沒有逐對互動。

`Cross-Encoder` 在查詢時聯合處理兩者，能夠更具體地比較問題條件與原文表達。例如“某版本支援什麼功能”與“另一版本已取消該功能”主題很像，聯合打分有機會區分版本和否定條件。但這仍是模型判斷，不能替代產品版本過濾，也不能保證每次排序正確。

專用重排模型並非都採用完全相同架構，LLM 也可以按點、成對或列表方式評分。選型時需要比較中文與領域表現、輸入長度、批處理能力、延遲和成本；不用一個固定分數閾值套所有模型。分數可能是 logits 或經過變換的值，不天然等於答案可信機率。

## 工程上容易漏掉什麼

**輸入截斷。** 如果重要條件在長塊末尾，重排模型沒讀到，再精細也無法據此判斷。應先檢查模型輸入限制，合理組織標題、正文和塊邊界，而不是隻擴大候選數。

**對映與去重。** 保持模型輸入順序與返回索引一致，多路同一塊只保留適當的一份；跨塊合併時儲存原始命中位置。不能把多個近似切片當成多份獨立證據。

**許可權與版本。** 它們屬於內容可用範圍，不應讓相關性模型決定。擴充套件父段後也要檢查可見範圍，防止子塊可讀而父文件含受限內容。

**失敗回退。** 記錄重排超時和錯誤，按業務選擇使用已過濾的融合結果、縮小候選或返回明確失敗。回退後也保留引用和質量觀察，不能把“介面返回了結果”當成精排已經成功。

## 如何驗證有提升

固定同一份候選池，先比較有無重排的 `MRR`、`nDCG` 或前列證據精度，再做完整鏈路的答案正確性、引用、延遲和成本對照。候選漏證據時回到召回；候選有證據卻被排掉時，再檢查訓練領域、輸入截斷和模型。

評估不應偷偷把未召回的正確文件補進候選，再聲稱線上效果提高。需要區分重排模型本身的能力測試與真實召回後的系統評測。關於是否值得保留重排，可繼續看[召回已足夠多時能否去掉 Reranker？](/question/q-0489/)。

## 對應教程

- [RAG檢索增強生成](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/19-RAG%E6%A3%80%E7%B4%A2%E5%A2%9E%E5%BC%BA%E7%94%9F%E6%88%90.md)：第1.3.4節說明候選召回後再過濾、重排並組裝上下文；本題補充打分、對映與評估過程。

## 參考資料

- 國內：[RAG最佳化：候選、重排與上下文](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/rag/rag-optimization.md)：依據候選池、精排和最終上下文的職責，說明正文中三個數量控制量需要獨立設定。

- 國內：[RAG與檢索：候選已多仍答差、重排取捨](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/09-rag-retrieval/index.md)：借鑑聯合打分、輸入截斷與候選覆蓋邊界，說明正文中重排失敗需要檢查模型是否讀到關鍵條件的原因。

- 國內：[RAG與混合檢索工程：分階段預算和評估](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/10_Agent_RAG%E4%B8%8E%E6%B7%B7%E5%90%88%E6%A3%80%E7%B4%A2%E5%B7%A5%E7%A8%8B%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：參考階段候選預算與固定條件評估，說明正文中融合、模型重排和上下文選擇需分別驗證的安排。

- 國外：[Sentence Transformers：Retrieve & Re-Rank](https://sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html)：雙塔檢索與 Cross-Encoder 聯合打分的過程，是解釋二階段實現的直接依據。

- 國外：[Cohere：Reranking with Cohere](https://docs.cohere.com/docs/reranking-with-cohere)：依據 query、候選列表與返回索引的對應，說明正文中重排後恢復原文和保留對映的方法。

---

## [Q-3402] 初篩召回後為什麼需要 Rerank，它能彌補向量搜尋哪些侷限？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3402
- **考點聚焦**：獨立編碼侷限與聯合重排。向量初篩分別壓縮查詢與文件，可能混淆近似主題或條件；Cross-encoder聯合讀候選可細判關係與否定，但只重排有限候選以控制成本。

## 核心回答

初篩召回要在大量文件中快速找到候選，重排則在這批候選裡更細地判斷**哪些片段真正回答了當前問題**。向量檢索通常把查詢和文件分別壓成向量，擅長找語義相近內容，但可能把相似主題、相近型號或條件不符的片段排到前面。

常見`Cross-Encoder`重排將查詢與一個候選一起輸入模型，讓兩者在注意力層中互動，因此能更細地比較物件、關係、否定條件和語境。代價是每個查詢—文件對都要重新計算，所以先高效召回，再對有限候選重排，而不是對整個知識庫逐對評分。

## 它能彌補什麼侷限

例如查詢“`E1027`在3.2版本下的修復方式”，初篩可能找到同一故障主題，卻混入其他錯誤碼、舊版本或只有現象描述的片段。重排可以利用查詢與候選的聯合資訊，把包含正確物件、條件和處理過程的證據放到更前面。

雙編碼器為了讓文件向量預先建立索引，需要獨立編碼文件；查詢時主要比較已生成的表示。`Cross-Encoder`則在本次查詢中重新處理候選，更細的資訊互動是它的主要優勢。並非所有`Reranker`都是`Cross-Encoder`，也不是聯合輸入就必然適合所有領域，仍需實際評估。

## 重排解決不了什麼

正確證據根本沒進入候選集，重排無法憑空恢復；片段切掉了關鍵表頭或上下文，也要先修正文件處理。過長候選被模型截斷時，關鍵內容可能仍然不可見。

許可權、文件版本和生效時間等硬條件應作為檢索與業務約束處理，不能把安全邊界交給相關性分數。即使候選順序正確，生成模型仍可能誤解證據；最終回答還需要對應來源。

## 候選數量與輸出怎樣安排

召回階段保留足夠候選，去重並保留ID、來源和後設資料，再送入重排。重排輸出的順序與分數重新對映到原候選，最後按上下文預算選擇證據，必要時補回相鄰內容。

候選數量影響重排成本，最終片段數量影響生成上下文。`Top-K`是取固定數量，生成裡的`Top-P`是按機率累計取樣，兩者不能混為一談。重排分數也不天然是“答案正確的機率”，不同模型、版本或領域的閾值需要單獨驗證。

## 怎樣證明值得增加這一層

先固定同一批查詢和召回候選，對比有無重排時的前幾位相關性、證據覆蓋、最終回答，以及增加的延遲與費用。再按精確實體、語義改寫、否定條件和領域術語分層看結果。

如果正確證據已在前面，增加重排未必有收益；如果主要失敗是漏召回，應優先調整索引、檢索和查詢表達。把“候選裡有沒有答案”和“答案排得夠不夠靠前”分開，才知道該最佳化哪一層。

## 常見追問

**為什麼不全部重排？** 對大庫逐對聯合計算成本很高，小文件集合則可以直接比較，是否需要初篩取決於規模和延遲要求。

**預訓練重排模型能直接用於業務嗎？** 可以先作為基線，但需檢查領域詞、長文字、語言和錯誤條件；若與業務標籤持續不一致，再考慮模型選擇、訓練或其他排序訊號。

## 對應教程

- [第19章：RAG檢索增強生成](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/19-RAG检索增强生成.md)：回看入庫檢索與線上生成的分工；本文進一步解釋初篩與重排如何配合。

## 參考資料

- 國內：[RAG最佳化：候選、重排與上下文](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/rag/rag-optimization.md)：依據候選、重排與上下文的階段分工，說明正文中初篩覆蓋和最終證據選擇是不同目標。
- 國內：[RAG與檢索：候選已多仍答差、重排取捨](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/09-rag-retrieval/index.md)：借鑑候選充足仍答差的診斷與重排取捨，說明正文中漏召回、排序不佳和生成誤解不能都靠重排解決。
- 國內：[RAG與混合檢索工程：分階段預算和評估](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/AI%20Agent%E5%9F%BA%E7%A1%80/10_Agent_RAG%E4%B8%8E%E6%B7%B7%E5%90%88%E6%A3%80%E7%B4%A2%E5%B7%A5%E7%A8%8B%E9%AB%98%E9%A2%91%E8%80%83%E7%82%B9.md)：混合檢索和重排工程部分解釋候選預算、身份與去重資訊為何要貫穿後續排序和上下文組裝。
- 國外：[Sentence Transformers：Retrieve & Re-Rank](https://sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html)：Bi-Encoder與Cross-Encoder對照說明獨立編碼與查詢—文件聯合注意力的不同，以及先檢索再重排的計算取捨。
- 國外：[Cohere：Reranking with Cohere](https://docs.cohere.com/docs/reranking-with-cohere)：依據 Rerank 輸入輸出和相關性分數的約定，說明正文中候選索引對映、長文字限制和分數解釋的處理。

---

## [Q-11450] RAG 專案使用了什麼重排模型，如何驗證選擇效果？

- **難度**：進階 ｜ **題型**：專案深挖 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-11450
- **考點聚焦**：模型身份與排序對照。說明實際重排模型及其輸入輸出，用固定候選與查詢比較排序和最終回答的變化。

## 核心回答

以英文幫助中心原型為例，可以用 `cross-encoder/ms-marco-TinyBERT-L2-v2` 做輕量重排。召回先給出候選片段，重排模型再把**問題與每個候選片段作為一對輸入**，按相關性分數重新排序，取靠前片段給生成模型。這個模型面向英文 MS MARCO 任務。專案如果以中文為主，可以把 `bge-reranker-v2-m3` 等多語模型列為候選，使用本專案中文問句驗證。

驗證時固定召回結果，比較**原排序、候選模型排序、最終回答**。排序要看完整證據是否更靠前，也要比較新增的延遲、成本和錯誤率。模型選型的結論應當能說明用的版本、統計樣本和實際部署條件。

## 怎樣做一次公平的重排對照？

1. **先給證據打標籤。** 從真實問題抽實體和限定條件，標出完整支援、部分相關和不相關的候選。保留同名不同版本、僅有關鍵詞重合，以及需要多條資料的問題。
2. **固定候選、截斷和輸出預算。** 把同一批召回候選交給各模型，比較相同的 `K`。改變分塊、候選數或回填策略時單獨做實驗。先算全候選中的證據覆蓋，再看前幾位的 Hit@K、MRR@K、nDCG@K。
3. **驗收回答和執行代價。** 保持生成模型、提示詞、上下文預算和訪問範圍一致，檢查答案要點與引用，測重排的 P50、P95 延遲和失敗比例。記錄候選數、輸入長度、併發、硬體和是否含網路排隊，再決定是否擴大候選範圍或縮小模型。

## 一個可復算的原型結果

用 ONNX Runtime 在本機 CPU 執行 TinyBERT，對 5 條自擬英文支援問題逐一打分，每題固定 4 個候選。完整支援標為 2、部分相關標為 1、其它標為 0。原排序是為測試構造的初排樣例，完整證據原來分別處於第 3、2、4、3、2 位，重排後均到第 1 位。像“入門版含電話支援嗎”，相關片段包括“專業版有電話支援”和“入門版沒有電話支援”，只有後者直接回答了所問版本。

| 指標            | 樣例原排序 | TinyBERT 重排 |
| --------------- | ---------: | ------------: |
| 完整證據 Hit@1  |        0/5 |           5/5 |
| 完整證據 MRR@3  |      0.333 |         1.000 |
| 分級證據 nDCG@3 |      0.526 |         1.000 |

本地單請求每組 4 段，在預熱後重復 50 次，記錄了分詞與推理耗時。這個小樣用於證明計算流程和判斷標準，不能外推為業務漲幅或線上延遲承諾。正式比較應使用獨立的業務測試集，並統計退步案例。

## 哪些情況下應該先改召回？

如果完整證據在所有候選中都沒有，重排也無法把它排到前面。可以先檢查語料、切片、許可權過濾或召回，再測試排序。另一個常見誤差是片段講對了主題但不適用當前版本。這類條件需要用可信後設資料過濾並在評測裡保留難負樣本。模型分數用於排序，分數高只能說明模型傾向於它，結論仍要由文件證據確認。

## 對應教程

- [《AI Agents 從零到一》第 19 章：RAG 檢索增強生成](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/19-RAG检索增强生成.md)：說明檢索與上下文生成的階段關係，便於理解重排測量在哪一層。

## 參考資料

- 國內：[北京智源人工智慧研究院：BGE Reranker v2 M3](https://huggingface.co/BAAI/bge-reranker-v2-m3)：核對多語候選處理問題和片段並輸出相關性分數的介面。
- 國內：[Datawhale：Easy-Vibe RAG 模型選型](https://datawhalechina.github.io/easy-vibe/zh-cn/stage-3/ai-advanced/rag-introduction/)：參考固定候選後獨立比較重排排序和延遲。
- 國內：[騰訊雲開發者社群：RAG 從 Demo 到生產，繞不開 Rerank](https://developer.cloud.tencent.com/article/2698084)：參考在召回後對候選排序以及衡量任務效果和成本。
- 國內：[王昉芊等：AgE-Rerank](https://journal.scau.edu.cn/cn/article/pdf/preview/10.7671/j.issn.1001-411X.202608016.pdf#page=8)：參考對同一批候選報告前列排名，並按業務實體觀察失敗。
- 國外：[Sentence Transformers：MS MARCO TinyBERT L2 v2](https://huggingface.co/cross-encoder/ms-marco-TinyBERT-L2-v2/tree/81d1926f67cb8eee2c2be17ca9f793c7c3bd20cc)：核對實測模型的訓練任務、版本與 ONNX 產物。
- 國外：[Microsoft Learn：Semantic ranking overview](https://learn.microsoft.com/en-us/azure/search/semantic-search-overview)：核對重排在已召回候選集上的位置和侷限。

---

## [Q-2889] 為什麼選擇 RRF，而不採用簡單加權？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2889
- **考點聚焦**：名次融合與分數標定。BM25與向量分數尺度不同，RRF按名次貢獻融合無需直接校準；代價是丟掉分差，已有可靠校準和標註時加權也可能更合適。

## 核心回答

選擇`RRF`，主要因為`BM25`與稠密向量的原始分數**尺度、分佈和含義不同**，直接加權難以穩定表達兩路的重要性。`RRF`先使用各路排名，再把同一候選的名次貢獻相加，不需要先把`BM25`分和向量相似度校準到同一尺度，適合缺少標註資料時建立簡單穩健的融合基線。

它的代價是丟掉了分數間距：第一名比第二名只高一點，和高出很多，在普通`RRF`中貢獻差異相同。若已有可靠標註、可校準的分數或明確的通道偏好，歸一化加權或學習排序也可能更合適，應在相同候選和預算下比較。

## 原始分數直接相加有什麼問題

`BM25`受詞頻、逆文件頻率、文件長度和查詢詞影響；向量分數取決於模型及所用距離。即便都叫“相關性分數”，數值也不天然可比，距離還可能是越小越好。

假設保持`BM25`路的文件順序不變，只將它的所有分數乘以10，直接加權的融合排名就可能改變，而這一路自身並沒有增加新的排序資訊。此時權重既承擔“重要性”，又承擔“單位換算”，不便解釋和遷移。

做歸一化能緩解這個問題，但還需考慮每個查詢的分佈、異常值以及候選視窗。它不是不可用，只是需要明確校準方法和驗證資料，不能看到兩個數字就預設直接相加合理。

## RRF怎樣融合

普通`RRF`可寫成：

`score(d) = Σ 1 / (c + rank_i(d))`

排名從1開始，候選未出現在某路結果中，該路貢獻為0；透過穩定文件或片段ID識別同一個候選。c平滑名次差異，與各路召回條數、最終返回數量是不同引數。

例如c=60，A在兩路分別排第1和第5，得分為 `1/61+1/65≈0.03178`；B分別排第3和第1，得分為 `1/63+1/61≈0.03227`，B略高。兩路都支援一個候選時，貢獻能夠累加；不需要知道兩路原始分數是多少。

實際系統可能擴充套件通道權重或採用不同名次起點，接入時按實現約定計算。c不是兩路權重，也不存在所有專案都最優的統一常數。

## 什麼時候值得改用加權或學習排序

某類查詢明顯更依賴精確關鍵詞、不同通道質量差異較大，或者模型分數經過可靠校準時，可以比較查詢路由、帶權融合與排序模型。擁有足夠標註資料後，也可以學習多種檢索訊號及業務特徵之間的關係。

對比時固定兩路候選、去重方式、許可權過濾和上下文預算，按錯誤碼、自然語言、實體與版本等查詢型別分別檢查排序指標、證據覆蓋和最終答案。融合不能補回兩路都沒召回的內容，也不能代替許可權與時效過濾。

## 常見追問

**`RRF`之後還需要重排嗎？** `RRF`組合多個檢索器的意見，重排則重新判斷查詢與候選是否匹配，解決的問題不同。是否增加重排取決於質量增益和延遲成本。

**`RRF`一定比加權好？** 不是。它減少了分數校準負擔，但也忽略分數間距，應作為可解釋基線而不是預設結論。

## 參考資料

- 國內：[RAG最佳化：候選、重排與上下文](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/rag/rag-optimization.md)：混合檢索部分比較RRF與歸一化加權，並說明不同檢索訊號怎樣進入統一候選列表。
- 國內：[RAG與檢索：候選已多仍答差、重排取捨](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/09-rag-retrieval/index.md)：依據混合檢索和 RRF 的分工，說明正文中排名融合、候選規模與精排是不同階段，平滑常數並非通道權重。
- 國內：[阿里雲：混合檢索與Rerank排序](https://help.aliyun.com/zh/tablestore/memory-storage-service-sub-product-test/knowledge-storage-retrieval)：依據融合與後續精排的工程鏈路，說明正文中 RRF 組合意見和重排重新判斷匹配的不同職責與預算。
- 國外：[Cormack等：Reciprocal Rank Fusion](https://plg.uwaterloo.ca/~gvcormac/cormacksigir09-rrf.pdf)：依據 RRF 原始公式，解釋正文中按名次累加貢獻、不依賴兩路原始分數尺度的優勢。
- 國外：[Elasticsearch：Reciprocal rank fusion](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion)：依據 RRF 的常數與視窗約定，說明正文中實際系統的排名起點、候選截斷和預設值需分別核對的原因。

---

## [Q-1683] RRF 中常數如何確定？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1683
- **考點聚焦**：排名平滑與融合常數。常數平滑名次差，小值更重前排、大值更平均，可從60作基線，用標註集掃參而非當通用最優。

## 核心回答

`RRF` 的常數控制**名次差異對融合得分的影響**，可以從常用的 60 建立基線，再用本業務的標註問題集驗證。60 來自原論文的預實驗選擇，並在後續驗證中固定，不是對所有知識庫推匯出的最優值。

為避免與 `TopK` 混淆，記它為 c：文件在某一路排第 r，其貢獻為 `1 / (c + r)`，多路貢獻相加，缺席通道貢獻為 0，名次從 1 開始。c 較小更強調各路前幾名；c 較大讓同一路前後名次的貢獻更接近，有限候選列表中，多路共同出現的文件會相對更佔優勢。具體選擇還要與各路候選深度和權重一起看。

## 常數為什麼能改變順序

假設文件 A 只在一路排第 1，文件 B 在兩路都排第 4，通道權重相同。

- c = 1：A 得分 `1/2 = 0.5`，B 得分 `2/5 = 0.4`，A 更靠前。
- c = 60：A 得分約 `0.01639`，B 得分 `0.03125`，B 更靠前。

這個算例說明平滑程度會改變“單路極靠前”與“多路較靠前”的相對貢獻，不代表多路共同出現一定更相關，也不能據此直接選定某個 c。

## 怎樣調，而不是隻報一個數

先固定文件與索引版本、每路召回策略、候選深度和去重規則，統一文件或塊標識。建立包含精確編號、同義表達、不同版本、長問題與難負例的標註集，保留調參集與獨立驗證集。

圍繞當前基線選若干不同量級的合法常數，比較融合後前列的 `MRR`、`nDCG` 或證據精度，以及所需證據覆蓋。需要完整 RAG 結果時，再看最終上下文和答案質量、延遲與成本。按查詢型別分析，避免總體分數掩蓋編號查詢變差。

確認常數影響後，再比較通道權重和候選深度，或者採用有控制的組合實驗。若 `BM25` 候選少而向量候選很多，或多路實際高度重複，僅調 c 不一定解決偏向問題。固定並公開比較口徑，才能解釋提升來自哪裡。

## 常數、候選深度與閾值的區別

c 平滑名次貢獻，不決定每一路取多少候選；各路候選數決定哪些文件有資格參與融合；最終 `TopN` 決定返回或進入下一階段的數量。部分產品分別使用 `rank_constant`、`rank_window_size` 等引數名，不能把搜尋請求中所有 k 都理解為同一含義。

`RRF` 得分也不是跨查詢通用的可信機率。通道數量、權重和候選出現情況變化後，分數範圍隨之變化；不能只設一個固定融合分閾值，就保證知識庫有答案。

## 面試中怎樣說明實際選值

可以說明以 60 為基線，比較過哪些查詢型別、候選深度與其他常數，再給出資料集、指標和最終選擇，讓引數與實際任務關聯。

工程實現還要檢查同一路重複候選只計一次、缺席貢獻為零、許可權與版本範圍一致。關於融合流程，可繼續看[BM25 與向量檢索結果如何融合？](/question/q-0314/)。

## 參考資料

- 國內：[RAG最佳化：候選、重排與上下文](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/rag/rag-optimization.md)：依據 RRF 按名次而非原始分數融合的機制，說明正文中平滑常數在貢獻公式中的作用。

- 國內：[RAG與檢索：候選已多仍答差、重排取捨](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/09-rag-retrieval/index.md)：借鑑常數、權重與候選截斷的評估，說明正文中固定其他條件再比較引數、且多路需統一去重的安排。

- 國內：[阿里雲：混合檢索與Rerank排序](https://help.aliyun.com/zh/tablestore/memory-storage-service-sub-product-test/knowledge-storage-retrieval)：依據 RRF 引數定義，說明正文中平滑常數、通道權重和返回數量需要獨立配置的區別。

- 國外：[Cormack等：Reciprocal Rank Fusion](https://plg.uwaterloo.ca/~gvcormac/cormacksigir09-rrf.pdf)：原始公式及預實驗說明了 60 的由來，避免把經驗基線理解為普遍最優值。

- 國外：[Elasticsearch：Reciprocal rank fusion](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion)：依據 rank_constant 與候選視窗的定義，說明正文中平滑名次貢獻和限制參與候選是兩項不同控制。

---

## [Q-0333] 為什麼稠密向量與 BM25 分數不能直接相加？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0333
- **考點聚焦**：檢索分數量綱與融合偏差。BM25 與向量分數尺度、分佈和方向不同，直接加會偏向數值大的一路；先校準加權或用排名融合。

## 核心回答

兩者都用於排序，但**原始分數的含義、尺度和分佈沒有天然對齊**：`BM25`取決於查詢詞在語料中的統計、文件詞頻與長度；稠密檢索取決於編碼模型和距離度量。直接相加會讓數值較大的一路主導，距離若是越小越好，還可能把方向加反。

並非數學上不能加，而是需要先定義可比性和校準方式。工程上可以用`RRF`融合排名，或在代表性資料上做歸一化、權重調優與學習排序，再比較真實檢索和問答效果。

## 為什麼一個權重不能自動解決

假設向量路A=0.8、B=0.7，`BM25`路A=2、B=4。等權求和偏向B；如果`BM25`實現或語料變化使同一路分數整體縮小，融合結果可能改變，而`BM25`內部的排名並未改變。此時權重同時承擔尺度換算與通道重要性，很難直接解釋。

餘弦相似度通常在-1到1之間，特定模型的分數可能集中於很窄區間；內積不天然有界，歐氏距離越小越近。`BM25`也不是固定範圍或正確機率，其數值會隨查詢詞、索引欄位和統計變化；“都歸到0到1”並不自動變成同一種置信度。

## 有哪些處理方式

按查詢候選做`Min-Max`簡單，但受極端值和截斷視窗影響，全部相同還要處理分母為零；`Z-Score`依賴均值方差，分佈很偏或方差很小時也需兜底。跨查詢統一閾值要另外驗證，不能只看某次歸一化後的數值。

`RRF`只利用候選排名，不要求原始分數校準，適合建立穩健基線，但丟失分數差距。已有足夠標註時，可以用查詢型別、兩路分數、名次和欄位特徵學習排序；訓練和驗證需考慮領域變化，避免只擬合一批查詢。

## 還有哪些前提不能忽略

先統一候選ID和粒度，避免一個文件被多份重複片段反覆加權；限制各路候選預算並記錄缺席情況。許可權、生效時間和租戶邊界由硬條件過濾，不能變成“分數低一點但仍可能返回”的軟偏好。

固定候選和上下文預算，按錯誤碼、縮寫、實體名和語義改寫分桶比較Recall、`MRR`/`NDCG`及最終答案。兩路都漏掉證據時，換融合公式也補不回來。

## 常見追問

**`RRF`與重排是一回事嗎？** `RRF`彙總多個檢索器的排名；重排通常重新判斷查詢與候選的相關性，可以在融合後再使用。選擇`RRF`的詳細取捨見[混合檢索為什麼選擇RRF](/question/q-2889/)。

## 參考資料

- 國內：[RAG最佳化：候選、重排與上下文](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/rag/rag-optimization.md)：混合檢索部分說明向量與詞項排序的分數不天然可比，以及歸一化加權與RRF的區別。
- 國內：[RAG與檢索：候選已多仍答差、重排取捨](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/09-rag-retrieval/index.md)：依據分數融合與 RRF 的區分，說明正文中原始分數量級、排名和候選深度的不同作用。
- 國內：[阿里雲：混合檢索與Rerank排序](https://help.aliyun.com/zh/tablestore/memory-storage-service-sub-product-test/knowledge-storage-retrieval)：參考候選合併、統一 ID 與後續重排的鏈路，說明正文中融合前需對齊候選身份和粒度的原因。
- 國外：[Cormack等：Reciprocal Rank Fusion](https://plg.uwaterloo.ca/~gvcormac/cormacksigir09-rrf.pdf)：排名貢獻求和公式說明為何RRF不依賴原始分數範圍，同時會丟失分數間距。
- 國外：[Elasticsearch：Reciprocal rank fusion](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion)：依據 RRF 的引數和視窗約定，說明正文中候選預算與截斷同樣會改變融合結果。

---

## [Q-0488] BM25 與向量召回為什麼並用，各召回多少條進入重排？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0488
- **考點聚焦**：召回互補與候選預算。BM25 補精確詞，向量補語義；各路候選與重排輸入/最終上下文分別設預算，用召回增益和延遲曲線定數量。

## 核心回答

`BM25`擅長保留明確詞項、實體、版本和錯誤碼，向量召回擅長覆蓋同義表達與語義改寫。兩路並用是為了**互補漏召回**：先分別取候選，按統一片段ID合併去重和融合，再讓重排判斷哪些證據最能回答當前問題。

每路取多少沒有固定答案，需要區分`BM25`候選數、向量候選數、送入重排的去重數量，以及最終進入生成上下文的數量。專案中應報實際配置、評測依據和代價，不能把某份面經的數字當預設最優值。

## 為什麼不是候選越多越好

精確型號可能被向量檢索成相似型號，`BM25`能補詞項約束；使用者說“怎麼撤銷申請”，文件寫“申請作廢流程”，語義檢索可能更有幫助。二者並非絕對分工，中文分詞、領域詞典、Embedding和文件質量都會改變效果。

增加候選通常提高覆蓋機會，也會增加噪聲、重排計算和尾延遲。兩路高度重合時，加量可能只引入重複；某路一直輸出無關項時，應先查查詢與索引，而不是按固定比例分配更多預算。

## 候選預算怎樣確定

在固定問題和語料上，從幾組可承受的候選配置建立曲線，統計各路獨有正確證據、並集證據覆蓋、去重後數量、重排耗時和最終答案。按錯誤碼、縮寫、自然語言和多條件問題分桶，判斷是否需要不同配額或查詢路由。

例如每路各取20條，合併後最多40條，實際可能因重合和過濾更少；隨後可以只讓有限候選進入重排，再按生成token預算取證據。這裡的20是說明集合關係的假設，不是推薦配置或專案實測。

## 融合到重排還要注意什麼

使用穩定片段ID處理重複，記錄各路原始名次與分數。`RRF`可避免先校準異構分數；加權融合則要說明歸一化和權重依據。許可權、租戶與有效版本在所有檢索路徑一致執行，不能讓某一路漏掉過濾。

重排判斷相關性，不補回兩路都沒有找到的證據。最終上下文還需去重、補條件和控制總長度；重排分數也不天然表示回答正確機率。

## 常見追問

**可不可以只保留一路？** 可以。若問題主要是精確欄位查詢或單路已經滿足質量和成本要求，簡單方案更易維護；應比較單路、雙路及加入重排的增量收益。

## 參考資料

- 國內：[JavaGuide：RAG檢索最佳化](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/rag/rag-optimization.md)：依據關鍵詞、向量和重排的階段分工，說明正文中初篩覆蓋、去重融合及最終證據選擇的區別。
- 國內：[JavaGuide：RAG向量儲存與檢索](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/ai/rag/rag-vector-store.md)：依據兩路能力對照，說明正文中錯誤碼、型號與同義表達分別可能由哪些訊號補回。
- 國內：[zero2Agent：RAG與檢索](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/09-rag-retrieval/index.md)：借鑑多路候選、RRF 和截斷的組織，說明正文中統一 ID、保留來源排名及分別配置階段預算的做法。
- 國外：[Microsoft Azure Hybrid search ranking](https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking)：依據混合檢索與排名融合，解釋正文中異構原始分數不能直接混加、可用 RRF 合併的原因。
- 國外：[Qdrant Hybrid and Multi-Stage Queries](https://qdrant.tech/documentation/search/hybrid-queries/)：依據混合查詢的預取與返回數量分工，說明正文算例中每路候選、去重並集和最終上下文數量不能混作同一個值。

