---
title: "軟體工程基礎｜分散式系統與一致性"
category: "software"
topic: "分散式系統與一致性"
questionCount: 19
source: "https://github.com/didilili/mianstack"
---

# 軟體工程基礎｜分散式系統與一致性

本原件完整彙整面棧 MianStack「**軟體工程基礎 → 分散式系統與一致性**」專題下全部 **19 篇已作答精華題解**（繁體中文版）。

---

## [Q-5149] 租約失效後為什麼還需要 Fencing Token，如何防止舊 Worker 寫回？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-5149
- **考點聚焦**：舊持有者隔離與單調令牌。租約到期只讓新 Worker 獲得資格，舊 Worker 停頓恢復後仍可能寫；每次接管發單調遞增 Fencing Token，下游拒絕小於已見代次的寫入，保護必須由資源端執行。

## 核心回答

租約到期只表示協調系統可以把執行資格交給新的 Worker，**不會讓舊 Worker 的執行緒、計算或在途請求自動消失**。舊 Worker 可能在長時間暫停後恢復，繼續把過期結果寫回；在客戶端寫前再檢查一次租約，也可能在檢查與寫入之間再次發生暫停。

`Fencing Token` 給每次新取得的執行資格分配單調遞增的代次。所有受保護寫入都攜帶代次，由資源端記錄已接受的最大代次，原子地拒絕更舊的請求。這樣，新的代次在資源端生效後，舊 Worker 即使恢復執行，也無法用舊代次覆蓋新結果。[Martin Kleppmann 的分散式鎖分析](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html)。

## 一次遲到寫怎樣被擋住

1. Worker A 獲得代次 `41`，讀取資料後發生長時間暫停。
2. A 的租約失效，Worker B 獲得代次 `42`。
3. B 攜帶 `42` 寫入，資源端儲存資料並將最大已接受代次更新為 `42`。
4. A 恢復後攜帶 `41` 寫入，資源端發現 `41 < 42`，拒絕這次遲到寫。

關鍵在第三、四步的**資源端校驗**。如果資源只記最大已見代次，它在尚未收到新代次之前，並不知道舊租約是否已經到期；這套機制保證的是代次生效後的舊寫隔離，而不是向所有資源自動廣播租約失效。

## 實現時要守住哪些條件

- **代次可靠遞增。** 新持有者得到的代次要大於舊持有者，協調服務重啟或故障切換後也不能回退。隨機 `UUID` 可以區分持有者，卻不能表達新舊順序；普通本地時間戳也不能直接承擔這種保證。
- **比較與寫入原子執行。** 資源端把代次比較、業務更新和最大代次記錄放在同一個條件更新或事務中。若先查詢代次，再無條件寫入，仍會出現併發空隙。
- **覆蓋實際寫入路徑。** 資料庫、物件儲存或外部介面必須各自支援相應校驗；只在任務表檢查一次，不能保護隨後無條件發出的外部請求。失去資格後停止後續工作有助於減少浪費，但已經發出的請求仍需要接收端保護。

同一持有者可能在同一代次內執行多次合法寫入，因此“拒絕更小代次”與“每次寫入都要求代次嚴格變大”不同；是否允許同代次的重複請求，還要結合操作序號或冪等鍵設計。[Hazelcast 的 Fencing Tokens 說明](https://docs.hazelcast.com/hazelcast/5.7/data-structures/fencedlock)。

## 當前嘗試校驗和冪等鍵有什麼區別

如果任務所有權和結果都在同一個資料庫中，也可以儲存當前 `attempt_id`，寫回時以 `任务标识 + 当前状态 + attempt_id` 作為條件，或在鎖行事務中檢查後儲存。接管時替換當前標識，舊標識便無法透過等值校驗。這可以隔離該資料庫中的舊嘗試，但隨機標識並不因此變成能被不同下游比較先後的單調 `Fencing Token`。

冪等鍵則用於識別“同一個業務操作重試了幾次”。同代次的請求仍可能重複，外部呼叫也可能成功後丟失響應，所以舊寫隔離不等於業務只執行一次。接收端不支援代次校驗時，應按其能力使用條件版本、冪等鍵等機制，並明確保護範圍。

## InterviewGuide（Java）

### 核心回答

`InterviewGuide` 的簡歷分析任務透過資料庫中的狀態和隨機 `attemptId` 識別當前執行者。消費者原子地把任務從 `PENDING` 改成 `PROCESSING`，並記錄本次嘗試；超時恢復或重試會清除舊嘗試，新消費者重新領取時生成新的標識。心跳、完成、失敗和重試重置均檢查當前嘗試，分析結果儲存也在資料庫事務中驗證所有權。

這裡採用的是**當前嘗試的等值校驗**，能阻止失去執行權的舊消費者寫入分析結果或改動新嘗試的狀態。`attemptId` 是隨機 `UUID`，並不是面向外部資源的單調遞增 `Fencing Token`；它也無法撤銷已經發給模型的分析請求。

### 怎樣領取與恢復任務

`AnalyzeStreamConsumer.tryMarkProcessing()` 生成 `UUID`，呼叫 `tryMarkAnalyzeProcessing()`。只有資料庫中仍為 `PENDING` 的任務才能更新成功，受影響行數為 `1` 時才繼續分析；重複訊息或其他消費者不會僅憑訊息到達就取得業務執行權。[消費者領取](https://github.com/Snailclimb/interview-guide/blob/ebe2697aeaa1c35fc780238f626165cf3e807782/app/src/main/java/interview/guide/modules/resume/listener/AnalyzeStreamConsumer.java#L131)、[條件領取](https://github.com/Snailclimb/interview-guide/blob/ebe2697aeaa1c35fc780238f626165cf3e807782/app/src/main/java/interview/guide/modules/resume/repository/ResumeRepository.java#L40)。

心跳透過 `PROCESSING + analyzeAttemptId` 條件更新進展時間，更新失敗就丟擲執行權失效異常。當前簡歷分析鏈在下載解析完成、模型分析返回後報告心跳，並非持續執行獨立心跳執行緒。長呼叫可能超過無進展閾值，因此閾值需要考慮呼叫和重試的總耗時。[業務階段與心跳](https://github.com/Snailclimb/interview-guide/blob/ebe2697aeaa1c35fc780238f626165cf3e807782/app/src/main/java/interview/guide/modules/resume/listener/AnalyzeStreamConsumer.java#L145)、[恢復配置說明](https://github.com/Snailclimb/interview-guide/blob/ebe2697aeaa1c35fc780238f626165cf3e807782/app/src/main/java/interview/guide/common/async/AsyncTaskRecoveryProperties.java#L10)。

恢復排程器掃描無進展任務，以狀態和時間條件將過期的 `PROCESSING` 重置為 `PENDING`、清除舊 `attemptId`，再補投訊息。舊消費者仍可能繼續計算，但它持有的舊標識已經無法匹配當前資料庫狀態。[恢復排程](https://github.com/Snailclimb/interview-guide/blob/ebe2697aeaa1c35fc780238f626165cf3e807782/app/src/main/java/interview/guide/modules/resume/listener/ResumeAnalysisRecoveryScheduler.java#L35)、[恢復條件更新](https://github.com/Snailclimb/interview-guide/blob/ebe2697aeaa1c35fc780238f626165cf3e807782/app/src/main/java/interview/guide/modules/resume/repository/ResumeRepository.java#L105)。

### 為什麼儲存前再檢查仍然有用

僅靠模型返回後的心跳仍不夠：消費者可能剛透過心跳檢查，就再次暫停。`saveAnalysisIfOwned()` 會在事務內透過 `findByIdForUpdate()` 鎖住簡歷行，重新檢查狀態和 `attemptId`，透過後才儲存分析結果。這次校驗與結果落庫受同一個事務保護，恢復排程器不能在二者之間替換任務所有權。[鎖行查詢](https://github.com/Snailclimb/interview-guide/blob/ebe2697aeaa1c35fc780238f626165cf3e807782/app/src/main/java/interview/guide/modules/resume/repository/ResumeRepository.java#L24)、[事務內驗證與結果儲存](https://github.com/Snailclimb/interview-guide/blob/ebe2697aeaa1c35fc780238f626165cf3e807782/app/src/main/java/interview/guide/modules/resume/service/ResumePersistenceService.java#L139)。

完成、失敗以及重試重置也帶嘗試條件。舊消費者失權後，它的重試重置更新不到當前任務，就不會重新投遞舊嘗試；舊的完成或失敗回撥也不會覆蓋新嘗試。[條件狀態更新](https://github.com/Snailclimb/interview-guide/blob/ebe2697aeaa1c35fc780238f626165cf3e807782/app/src/main/java/interview/guide/modules/resume/repository/ResumeRepository.java#L59)、[重試處理](https://github.com/Snailclimb/interview-guide/blob/ebe2697aeaa1c35fc780238f626165cf3e807782/app/src/main/java/interview/guide/modules/resume/listener/AnalyzeStreamConsumer.java#L201)。

分析結果儲存與隨後標記 `COMPLETED` 是兩個獨立事務，不能把這條鏈描述為“結果、終態和訊息確認一次原子提交”。它保護的是相應資料庫寫回；模型可能被重複呼叫，端到端也不具備外部副作用只發生一次的保證。[消費執行順序](https://github.com/Snailclimb/interview-guide/blob/ebe2697aeaa1c35fc780238f626165cf3e807782/app/src/main/java/interview/guide/common/async/AbstractStreamConsumer.java#L128)。

### 怎樣驗證舊結果確實被隔離

可以讓嘗試 A 停在模型呼叫中，觸發恢復並讓 B 取得新 `attemptId`，再釋放 A，檢查 A 的心跳與結果寫回被拒絕；還要覆蓋“A 心跳成功後暫停、B 接管、A 再儲存”的時序，以驗證最終事務檢查。分別核對分析記錄、任務狀態和外部模型呼叫次數，才能區分舊結果隔離與重複計算。

## 參考資料

- 國內：[JavaGuide：分散式鎖](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/distributed-system/distributed-lock.md)：參考過期、續約、安全釋放與寫入隔離的不同職責，區分隨機持有者標識和有序代次。
- 國內：[JavaGuide：分散式協調詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/distributed-system/protocol/centralized-and-decentralized.md)：參考租約用於回收資格、資源端原子校驗代次，以及冪等鍵與舊寫隔離的區別。
- 國內：[阿里雲：Java SDK 條件更新](https://help.aliyun.com/zh/tablestore/table-store-service/developer-reference/java-conditional-updates)：參考服務端在列值條件滿足時才更新資料的機制，解釋當前嘗試的等值校驗。
- 國內：[美團技術團隊：分散式系統互斥性與冪等性問題的分析與解決](https://tech.meituan.com/2016/09/29/distributed-system-mutually-exclusive-idempotence-cerberus-gtis.html)：參考重複訊息與介面重試需要獨立處理冪等，不能由互斥或執行資格推導業務只執行一次。
- 國外：[Martin Kleppmann：How to do distributed locking](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html)：參考暫停、網路延遲導致的遲到寫，以及資源端拒絕舊代次的時序。
- 國外：[Hazelcast：FencedLock](https://docs.hazelcast.com/hazelcast/5.7/data-structures/fencedlock)：參考會話失效後舊持有者仍可能執行、單調代次需要傳給受保護資源，以及鎖操作語義與外部寫入保護的範圍。

---

## [Q-8776] 負載均衡解決什麼問題，常見實現方式有哪些？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-8776
- **考點聚焦**：請求分配與服務容量。說明分配位置、策略與健康檢查，結合會話和故障處理解釋實現。

## 核心回答

負載均衡把一份入口流量分給多個可用例項。業務量增長時，可以透過加例項來擴容。例項故障時，可以把它從新流量的候選列表裡摘掉，讓其他例項繼續服務。選方案時，先問**在哪一層做分配，每次分配的是一個地址、一條連線，還是一個請求**。

| 實現           | 怎麼分配                                                                                                                                                  | 適用場景                                |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| DNS 排程       | 域名解析返回一個或多個可用入口地址，可以按地域、權重或健康狀態選擇。客戶端已有的連線和快取影響切換生效時間。                                              | 跨地域、跨機房選擇入口。                |
| 四層轉發       | 以 TCP 為例，在新連線進來時選一個後端，把這條連線的流量持續送到同一後端。實現可以是核心轉發、TCP 代理或雲上的網路型負載均衡。                             | 轉發通用 TCP 服務，或承載很多長連線。   |
| 七層代理       | 讀取 HTTP 請求，按域名、路徑等匹配目標組，再從組裡選擇例項。例如把 `/reports/` 發給報表服務。HTTPS 場景中，負責看路徑的節點需要能讀取解密後的 HTTP 請求。 | Web 入口、多個後端共用域名、灰度路由。  |
| 客戶端負載均衡 | 呼叫庫取得例項列表，選好一個例項後直接呼叫。客戶端要跟上列表變化並處理當前選擇失效的情況。                                                                | 內部 RPC 或已經有服務發現機制的微服務。 |

這些方式可以組合。例如 DNS 先選機房，機房入口用七層代理選服務，服務內部透過客戶端負載均衡選 RPC 例項。

## 怎樣選策略，故障時怎麼切

例項能力和工作量接近時，用輪詢就夠了。例項容量有差異，可以用加權輪詢。連線持續時長差異很大時，最少連線數能避免持續給連線較多的例項分新流量，但還需核對 CPU、排隊等實際負載。確實需要會話親和時，可用 Cookie 或穩定鍵的雜湊實現，考慮熱點和故障後重新分配。若會話只存在單臺例項中，該例項故障後，重新分流也無法恢復其中的狀態。

健康檢查要貼近服務的可用條件。TCP 握手只能確認這個埠能建連，HTTP 檢查可以再核對應用端點的響應。滾動升級時，先停止給準備下線的例項分配新流量，有條件時讓已建立的連線或正在處理的請求在約定時間內完成。真正宕機時，原連線可能已斷，仍要由客戶端重連或按業務語義重試。

## 同一條連線的四次請求去了哪裡

本機搭了 A、B 兩個迴環服務，兩種代理都用輪詢。四層模式在新連線時選後端，同一條 HTTP/1.1 持久連線上的四次請求全由 A 處理。每次新開客戶端連線就能看到 A、B 輪換。七層模式逐請求選後端，同一條客戶端連線上的四次請求得到 A、B、A、B。這個對照解釋了為什麼按連線均攤後，少量高流量長連線仍可能讓後端的請求量不均。

## 參考資料

- 國內：[騰訊雲：智慧全域性流量管理容災解決方案](https://cloud.tencent.com/document/product/1551/84532)：參考 DNS 排程發現故障、修改權威記錄和客戶端生效之間存在時間差。
- 國內：[阿里雲：負載均衡 SLB 產品概述](https://help.aliyun.com/zh/slb/product-overview/slb-overview)：參考四層傳輸轉發和七層內容路由的用途。
- 國內：[華為雲：健康檢查介紹](https://support.huaweicloud.com/usermanual-elb/elb_ug_shdg_0002_01.html)：參考 TCP 握手檢查與 HTTP 請求檢查能驗證的範圍。
- 國內：[火山引擎：網路型負載均衡功能概覽](https://docs.volcengine.com/docs/load-balancer/features-2?lang=zh)：參考排程演算法、會話保持，以及摘掉後端以後對現有連線的處理。
- 國外：[AWS：How Elastic Load Balancing works](https://docs.aws.amazon.com/elasticloadbalancing/latest/userguide/how-elastic-load-balancing-works.html)：核對 TCP 流固定後端與 HTTP 請求匹配規則後再選後端的差別。
- 國外：[IETF：RFC 1034 · Domain Names — Concepts and Facilities](https://www.rfc-editor.org/rfc/rfc1034.html)：核對 TTL 快取期為何影響 DNS 切換。
- 國外：[NGINX：Using nginx as HTTP load balancer](https://nginx.org/en/docs/http/load_balancing.html)：參考輪詢、權重、最少連線和按客戶端鍵保持會話的具體實現。

---

## [Q-0875] Redis 分散式鎖的原理是什麼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0875
- **考點聚焦**：鎖歸屬、租期與釋放原子性。SET NX 租期搶鎖，持有者標識配 Lua 比對釋放，處理續租與舊執行者。

## 核心回答

`Redis` 分散式鎖把鎖狀態放在各個程序都能訪問的 `Redis` 中，利用**原子條件寫入**決定誰獲得鎖，再透過租約和持有者標識管理鎖的有效期與釋放。

基本流程是：

1. **加鎖**：為業務資源確定同一個鎖鍵，用一次帶 `NX` 和 `EX/PX` 的 `SET` 寫入本次獲取獨有的隨機標識及過期時間。鍵不存在才成功；只有確認成功後，才執行臨界區。
2. **持有**：租約限制鎖的有效時間，避免客戶端崩潰後永久佔鎖。業務可能超過租期時，需要縮短臨界區或在確認仍是持有者後原子續約。
3. **釋放**：比較鎖值是否仍等於本次標識，再刪除，比較和刪除要原子完成。通常用 `Lua` 指令碼；`Redis` 8.4 起也可用 `DELEX` 的 `IFEQ` 條件刪除。
4. **競爭失敗**：按業務選擇立即失敗、限時等待或帶退避的重試，不要無限空轉。

這套機制提供的是**有期限、受故障條件約束的互斥協調**。鎖過期不會停止原業務執行緒，非同步主從切換也可能丟失鎖記錄；重要業務約束仍需資料庫條件更新、唯一約束、冪等或下游版本校驗配合。

## 為什麼要原子加鎖和按標識釋放？

如果先執行 `SETNX`，再單獨設定過期時間，客戶端可能在兩步之間崩潰，留下沒有過期時間的鎖。將“鍵不存在才寫入”和 `TTL` 放在同一次 `SET` 中，可以避免這個視窗。

釋放時只執行 `DEL` 也有風險。假設 A 獲得一把租期為 10 秒的鎖，執行時發生長暫停；鎖到期後 B 獲得同一鎖鍵。A 恢復後如果直接刪除，就會刪掉 B 的鎖。因此每次獲取都要有獨立標識，不能只是一個固定的客戶端名字。

“先在客戶端 `GET` 比較，再發 `DEL`”仍存在間隙：比較後鎖可能過期並被別人獲得。`Lua` 或條件刪除把比較和刪除合在 `Redis` 內原子執行，才不會在這兩步之間誤刪新鎖。

## 續約能解決業務超時嗎？

續約要在租約有效時進行，並原子檢查當前持有者，避免替別人的鎖延長時間。`Redisson` 的看門狗可以在自動續約模式下持續延長租期；顯式指定固定 `leaseTime` 的使用方式應按固定租約理解，不能預設看門狗還會替它無限續約。

續約能覆蓋正常的長任務，但長時間 `GC`、程序暫停、網路分割槽或 `Redis` 不可用，都可能使續約錯過期限。**程序還活著，不等於鎖還有效。** 租約已失效時，舊客戶端應停止後續受保護操作；單次檢查鎖是否存在，也無法把“檢查”和之後對外部系統的寫入合成原子操作。

對需要攔截舊持有者遲到寫的資源，可以使用單調遞增的 **fencing token（隔離令牌）**：每次獲得鎖帶上新的代次，下游原子記錄已接受的最大代次，拒絕更舊的寫入。它要求令牌生成機制符合故障模型，且下游真正執行校驗；普通隨機鎖值只能識別持有者，不能表示先後代次。

## Redis 故障時有哪些邊界？

單節點鎖的原子命令並不能自動提供跨節點強一致。若主節點確認加鎖後、鎖尚未複製就故障，新主節點可能沒有該鎖，另一個客戶端又能成功加鎖。客戶端請求超時也可能只是成功響應丟失，不能直接認定自己已經獲得鎖。

`Redlock` 使用多個獨立 `Redis` 節點，結合多數節點成功和剩餘租期判斷獲取結果，但仍有時間、暫停和故障恢復方面的前提，不等同於“部署 `Redis Cluster` 後鎖絕對安全”。應按允許的失敗後果選擇協調方案，並把最終業務約束落實到受保護的資源上。

例如快取熱點重建可以用鎖減少併發回源，但還需限制資料庫回源量；扣庫存則應由資料庫條件更新和事務保證不扣成負數。`Redis` 鎖不會自動把資料庫操作或資料庫與訊息傳送變成分散式事務。

## 常見追問

**`TTL` 越長越安全嗎？** 更長能減少正常執行中提前過期的機率，卻會延長故障後的等待。應結合臨界區耗時、暫停、網路延遲和續約能力選擇，並限制任務執行時間，而不是無限延長。

**基本的 `SET NX` 鎖可重入嗎？** 不可直接重入。同一請求再次執行也會發現鍵存在；可重入鎖需要額外的持有者身份、重入計數和匹配的釋放規則。需要這類能力時，使用已有實現，並理解它的執行緒歸屬和租約語義。

## 參考資料

- 國內：[JavaGuide：分散式鎖入門](https://javaguide.cn/distributed-system/distributed-lock.html)：多例項共享資源、鎖粒度和完整臨界區部分說明為什麼本地鎖不夠，以及資料庫約束何時能直接保證業務規則。
- 國內：[advanced-java：Redis vs ZooKeeper 實現分散式鎖](https://github.com/doocs/advanced-java/blob/main/docs/distributed-system/distributed-lock-redis-vs-zookeeper.md)：借鑑單節點加鎖與按隨機值釋放的過程，解釋正文中原子獲取、誤刪新鎖及非同步複製故障視窗。
- 國內：[小林 coding：Redis 常見面試題](https://xiaolincoding.com/redis/base/redis_interview.html)：分散式鎖小節透過 TTL、唯一值和 Lua 解釋加鎖與釋放，並討論業務超過租期和主從切換的風險。
- 國外：[Redis：Distributed Locks with Redis](https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/)：單例項鎖、條件刪除、續約和一致性邊界部分說明租約內的互斥條件，以及 Redlock 仍依賴哪些故障假設。
- 國外：[Redisson：Locks and synchronizers](https://redisson.pro/docs/data-and-services/locks-and-synchronizers/)：`RLock`、看門狗和 fencing 部分說明固定租約與續約模式、鎖的持有者歸屬，以及下游如何拒絕舊代次寫入。

---

## [Q-2337] 多臺機器如何生成唯一 ID？

- **難度**：進階 ｜ **題型**：系統設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2337
- **考點聚焦**：分散式 ID 的唯一性來源。可用時間戳、機器號和序列號組合生成ID，或由資料庫分配號段；說明機器號衝突、時鐘回撥及重啟後的重複保護。

## 核心回答

要保證多臺機器不會生成相同的 ID，得先確定**唯一性由誰保證**。資料庫號段模式由一個權威分配點把互不重疊的範圍發給各節點，節點在本地用完一段再申請。雪花演算法給每個發號例項一個獨佔的工作節點號，再把時間和該時間刻度內的序列號拼在一起。還可以用 UUID 在本地獨立生成，以足夠的隨機空間把碰撞機率壓低。選型取決於是否需要 64 位整數、是否允許遠端依賴、是否要求按生成順序嚴格遞增。

## 三類常見做法怎麼取捨？

| 方式             | 唯一性來自哪裡                                                                              | 需要面對什麼                                                                                                                                        |
| ---------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| 資料庫自增或號段 | 原子遞增分配計數，或原子地為每個節點分配不重疊的區間。                                      | 逐個取號要訪問分配服務。批次取段能攤薄開銷，號段耗盡前可預取下一段。程序崩潰時未用完的段通常跳過，提前發段後也可能出現大小與真正生成順序不同的 ID。 |
| Snowflake 類     | 同一刻度下，每個節點使用自己的序列號空間。只要時間、節點號和序列號的組合不重複，ID 就不同。 | 要管理節點號獨佔、時鐘回撥、同一刻度內的序列耗盡和重啟恢復。總體上通常按時間排列，跨機器無法承諾嚴格按實際請求順序遞增。                            |
| UUIDv4 / UUIDv7  | 通常從隨機空間取值。UUIDv7 前部還帶毫秒級 Unix 時間。                                       | 可獨立生成，128 位比 64 位更寬。碰撞機率很低，關鍵資料仍應由唯一約束防止重複落庫。UUIDv7 便於按時間粗略排序，同一毫秒內的順序還取決於實現。         |

## 雪花演算法會在哪些情況下重複？

一種常見的 64 位佈局留 1 位符號位，分配 41 位給從自定義紀元起的毫秒數，10 位給工作節點號，12 位給毫秒內序列。單個名稱空間最多有 1,024 個節點號，同一個節點每毫秒有 4,096 個序列值。不同實現可以換位寬和時間單位，容量要按具體配置算。

- **機器號重複。** 兩個例項都拿到節點號 17，在同一毫秒各自從序列 0 開始，第一次生成的 ID 就會重複。節點號可以從協調服務或固定編號池分配。若允許租約回收，失去租約的舊例項必須停止發號，避免新舊例項同時使用同一個號。
- **時間倒退或程序重啟。** 執行中如果讀到的時間小於已發號的最大時間，短回撥可在限時內等待，長回撥可停發並告警。重啟時若複用節點號，要確保時間已超過這個節點此前已經使用的最大刻度，或保留足夠的狀態來安全接續。直接從當前時間和序列 0 重新開始，可能重發歷史 ID。
- **序列空間用完。** 同一毫秒內的 4,096 個序列都佔用後，需要等待下一可用刻度或返回明確失敗。把序列復位後繼續用原時間會產生重複。

如果訂單號主要承擔唯一標識，可以優先用可運維的元件，再用訂單表的唯一約束兜底。若下游實際需要按提交順序消費，單獨使用資料庫提交位置、訊息分割槽位點或有序分配機制。ID 的唯一性和業務事件的順序是兩項需求。

## 參考資料

- 國內：[美團技術團隊：Leaf 分散式 ID 生成系統](https://tech.meituan.com/2017/04/21/mt-leaf.html)：核對號段預取、機器號分配和時鐘處理，區分趨勢遞增與嚴格單調。
- 國內：[百度：UidGenerator](https://github.com/baidu/uid-generator)：對照修改位寬、使用秒級時間及重啟分配新工作節點號的具體實現。
- 國內：[滴滴：Tinyid](https://github.com/didi/tinyid)：參考服務端按號段分配，客戶端在本地取號以減少遠端請求的結構。
- 國內：[騰訊雲開發者社群：分散式唯一 ID 方案](https://cloud.tencent.cn/developer/article/2044375)：核對不同發號機制的比較和工作節點號使用條件。
- 國外：[EDB Postgres Distributed：Sequences](https://www.enterprisedb.com/docs/pgd/5.9/sequences/)：核對時間、節點號和序列組成，及 4096 個序列耗盡後等待的實際實現。
- 國外：[IETF：RFC 9562](https://www.rfc-editor.org/rfc/rfc9562.html#section-5.7)：核對 UUIDv7 的時間欄位及同一毫秒內的排序、計數和隨機性約定。

---

## [Q-4226] CAP 理論是什麼，工程中如何理解一致性、可用性與分割槽容錯？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-4226
- **考點聚焦**：分割槽期間的一致與可用取捨。網路隔斷時，若兩側都繼續獨立應答便可能讀到不同狀態；若堅持線性一致，部分請求就需要等待或失敗。

## 核心回答

`CAP` 定理說的是，共享資料的分散式系統中，**一旦網路分割槽，就無法同時保證線性一致性和每個非故障節點都能完成各自收到的請求。** 此時的取捨是，繼續提供可能讀到舊值的服務，還是為了保證讀寫順序，讓部分請求等待或失敗。

| 屬性       | 在 CAP 中的含義                                                                                                                  |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 一致性 C   | 線性一致性。讀寫效果像在操作同一個副本。寫入已成功，之後發起的讀取應看到這次寫入或更新的值。                                     |
| 可用性 A   | 每個到達非故障節點的請求最終都能收到符合該操作語義的結果。定理裡的可用性沒有固定響應時限，工程上還會單獨衡量超時、延遲和成功率。 |
| 分割槽容錯 P | 網路可能阻斷某些節點之間的訊息。系統仍需在這樣的條件下兌現它所承諾的一致性或可用性保證。                                         |

## 為什麼分割槽時兩項保證無法兼得

假設東區和西區各有一個副本，初始配置都是 `v1`。兩地失去通訊，但節點仍在執行。一個客戶端在東區把配置寫成 `v2`，收到成功確認後，另一個客戶端向西區發起讀取。

- 如果西區繼續按本地副本返回 `v1`，讀取能完成，但它已經排在成功寫入之後，違反線性一致性。
- 如果要求這個讀取仍然線性一致，西區必須確認最新版本。分割槽期間無法確認時，系統只能等待、拒絕這次讀取，或者從寫入側就拒絕這類無法確認的寫入。這些請求的可用性就會受影響。

即使東區實際上沒有寫入，西區在收不到訊息時也無法區分這兩種情況。這就是為什麼它無法既保證自己總能給出結果，又保證結果跟已經完成的寫入一致。

## 工程中怎麼判斷傾向

用具體介面來判斷。比如配置頁面顯示上次同步的版本仍有價值，可以允許讀舊值，並在網路恢復後補同步，這類讀取偏 `AP`。涉及搶佔同一個鎖的操作，如果多個分割槽都獨立授權會破壞互斥，就只允許能夠確認所有權的一側授予鎖，另一側拒絕或等待，這類寫入偏 `CP`。

網路連通時，系統可以同時提供一致性和可用性。分割槽時，同一系統可以按操作取捨。採用多數派確認時，有多數派的一側可能繼續服務，但少數派的非故障節點無法完成相同請求，因此這類操作仍然犧牲了嚴格的 `CAP` 可用性。分割槽解除後，提供舊版本的一側還需補齊更新。若允許多側寫入，還要明確遇到衝突時保留哪個值，或者能否合併寫入。

## 參考資料

- 國內：[JavaGuide：CAP 定理與 BASE 理論詳解](https://javaguide.cn/distributed-system/protocol/cap-and-base-theorem.html)：借鑑按網路分割槽討論取捨的組織方式，明確可用性適用到每個非故障節點。
- 國內：[美團技術團隊：Replication（下），事務、一致性與共識](https://tech.meituan.com/2021/08/25/Replication-in-meituan-02.html)：借鑑寫入完成前後的可見性與選主案例，說明線性一致性何時影響應用正確性。
- 國內：[向清平等：分散式資料庫高可用研究進展](https://rjxb.alljournals.cn/jos/article/pdf/7442#page=3)：借鑑節點級和服務級可用性的區分，解釋多數派能服務時系統為何仍可能犧牲嚴格的可用性。
- 國內：[寫bug的高哈哈：探究分散式架構的理論基石——CAP 定理](https://cloud.tencent.com/developer/article/2415653)：參考對共享資料讀寫和分割槽條件的討論，將取捨落到具體請求。
- 國外：[Seth Gilbert、Nancy Lynch：Brewer’s Conjecture and the Feasibility of Consistent, Available, Partition-Tolerant Web Services](https://www.comp.nus.edu.sg/~gilbert/pubs/BrewersConjecture-SigAct.pdf)：以原始證明核對線性一致性、每個非故障節點的請求響應及分割槽的模型。
- 國外：[Eric Brewer：CAP Twelve Years Later](https://sites.cs.ucsb.edu/~rich/class/cs293b-cloud/papers/brewer-cap.pdf)：借鑑按操作選擇分割槽行為和恢復策略的思路，說明偏向可以按操作與階段變化。
- 國外：[Martin Kleppmann：A Critique of the CAP Theorem](https://www.cl.cam.ac.uk/research/dtg/archived/files/publications/public/mk428/cap-critique.pdf)：核對形式化可用性與工程上觀察到的延遲、超時和成功率的區別。

---

## [Q-4029] 什麼情況下需要分散式事務，有哪些常見方案？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-4029
- **考點聚焦**：跨資源原子性與補償取捨。一項業務跨獨立資源且需協調狀態時考慮分散式事務；強協調可2PC，業務預留TCC，長流程可Saga補償或可靠訊息，按一致性與代價選擇。

## 核心回答

**一項業務要修改多個獨立提交的資源，且部分成功會破壞業務約束時，需要協調這些寫入。** 比如跨服務下單，要把訂單、庫存和付款歸為同一次業務操作。單個資料庫的本地事務只能覆蓋自己的更新，不能自動恢復其他服務已經提交的結果。如果能讓相關資料落在同一個資料庫事務裡，通常可以省掉跨服務協調。

選方案時要問清，業務是要求多個參與者一起提交或回滾，還是允許先顯示處理中、之後收斂。第一類可考慮支援資源協調的 2PC/XA。第二類可以用 TCC 做可預留的資源，用 Saga 管理可補償的長流程，用事務訊息或本地訊息表保證變更後可靠觸發下游。

## 常見方案怎樣分工？

| 方案                 | 怎樣執行                                                             | 適用邊界                                                                   |
| -------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| 2PC，常見實現為 XA   | 協調者先讓各參與者進入準備狀態，持久化統一決定，再要求各方提交或回滾 | 參與資源要支援協議，準備狀態可能持鎖，協調者故障時需要恢復已記錄的決定     |
| TCC                  | `Try` 校驗並預留資源，`Confirm` 確認，`Cancel` 撤銷預留              | 業務需要實現三個動作並確保重試安全，還要處理取消早於預留到達等亂序情形     |
| Saga                 | 各步驟分別提交本地事務，出現業務失敗時執行對應的補償動作             | 適合可補償的長流程，中間狀態會對部分讀者可見，退款等補償也可能失敗並需重試 |
| 本地訊息表或事務訊息 | 把業務變更與後續投遞可靠地關聯，消費者按業務狀態和冪等鍵處理         | 解決訊息與本地寫入的交接，後續服務失敗時仍要安排重試和業務收斂             |

## 以庫存與付款為例

如果庫存、賬戶都支援先預留，可以先在庫存服務鎖定一份商品，在賬戶服務凍結金額。兩邊都成功後確認，已知某個預留失敗時取消先前成功的預留。預留在各自服務的本地事務裡有可查詢的狀態，收到重複確認或取消不會再扣一次。

如果支付渠道只支援直接扣款和退款，可以讓流程先提交付款，後續步驟永久失敗時建立退款補償。訂單要保留「退款中」狀態，等收到或查到退款結果再收尾。網路超時只說明呼叫方沒得到結果，應該先查交易狀態或用同一個業務標識重試。

通知使用者支付成功只需在付款記錄落地後可靠發出時，可以用 outbox 交給訊息系統。簡訊傳送延遲無需阻塞已確認的付款事務，也不應讓重試生成多筆付款。

## 參考資料

- 國內：[Apache Seata：分散式事務 Seata 及其三種模式詳解](https://seata.apache.org/zh-cn/blog/seata-at-tcc-saga/)：核對業務預留、確認和長流程補償的模型。
- 國內：[Apache Seata：深入解讀 Seata 的 XA 模式](https://seata.apache.org/zh-cn/blog/seata-xa-introduce/)：參考參與資源支援、隔離與準備階段佔用的取捨。
- 國內：[華為雲：分散式事務 DTM 最佳實踐](https://servicecomb.apache.org/assets/slides/20190624/7_HuaweiCloud_Distributed_Transaction_DTM_Practices.pdf#page=5)：參考各類方案接入成本和 TCC 分支的冪等要求。
- 國內：[阿里雲開發者社群：分散式系統學習·分散式事務](https://developer.aliyun.com/article/1650587)：參考本地訊息表中寫入、傳送、消費的交接問題。
- 國外：[Azure Architecture Center：Saga Design Pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/saga)：核對本地事務、可補償步驟和已經執行的動作如何收斂。
- 國外：[PostgreSQL：PREPARE TRANSACTION](https://www.postgresql.org/docs/current/sql-prepare-transaction.html)：核對資源準備後的狀態、鎖保留和外部事務管理器的職責。
- 國外：[Chris Richardson：Transactional Outbox](https://microservices.io/patterns/data/transactional-outbox.html)：核對提交後訊息可靠投遞與重複消費的邊界。

---

## [Q-27544] 怎樣理解並保證快取和資料庫之間的資料一致性？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-27544
- **考點聚焦**：結合併發讀寫、失敗場景和允許的不一致視窗說明。

## 核心回答

**先約定讀請求允許看到多舊的資料，再選快取策略。** 以資料庫為準的讀多寫少業務，我通常用旁路快取。讀請求先查快取，未命中就查資料庫並回填。寫請求先提交資料庫事務，再刪除對應快取。刪除讓下一次讀按需重建，也避免兩個寫請求直接回寫快取時，較舊的值晚到後覆蓋新值。

這套做法適合允許短暫讀舊值的場景。資料庫提交和快取刪除之間有視窗，刪除也可能失敗。允許最終一致時，我會讓失效事件能持久化和重試，並用 TTL 限制單次回填的存活時間。提交後立即要讀到本次寫入的請求，可以走主庫的最新讀，或攜帶已提交的版本，快取版本不足時回源。

## 兩種會讀到舊值的時序

以商品介紹為例，資料庫最初為 `v7`，編輯後為 `v8`。

| 場景           | 操作順序                                                                       | 結果                         |
| -------------- | ------------------------------------------------------------------------------ | ---------------------------- |
| 快取沒刪掉     | 寫事務提交 `v8` → 刪除快取超時且實際未執行 → 後續讀命中快取                    | 資料庫為 `v8`，快取仍是 `v7` |
| 刪完後又被寫舊 | 讀請求未命中並讀出 `v7` → 寫事務提交 `v8` 併成功刪快取 → 前一個讀請求回填 `v7` | 快取再次出現 `v7`            |

讀寫分離還會增加一個視窗。即使讀請求在刪除成功後才開始，落後的從庫也可能給出 `v7`。回填走主庫並使用新的讀取快照，可以解決這類回源陳舊問題。已經讀出舊值、尚未完成回填的請求，還需要單獨處理。

## 怎樣縮小或消除視窗

- **失效失敗可恢復。** 讓業務更新和 outbox 失效記錄在同一資料庫事務中提交。提交後可以先嚐試刪除，後臺再消費未確認記錄，失敗重試。也可以訂閱資料庫已提交的變更日誌觸發同類失效。重複刪除同一個鍵最多造成額外未命中，消費方應在刪除結果明確後確認，並監控積壓和最老事件年齡。
- **限制遲到的回填。** 一種做法是記錄每個鍵的最低可接受版本，並讓失效推進版本門檻、回填原子地比較門檻。門檻需要在快取值刪除後仍然可用，覆蓋可能遲到的請求，否則空鍵依舊能被舊值填入。也可以讓同鍵的回填與更新失效經過同一套互斥協議，代價是熱點鍵的等待和更復雜的故障處理。
- **按讀路徑兌現新鮮度。** 對提交後檢視新結果的頁面，攜帶 `v8` 作為可接受版本下限，讀不到就走主庫的新快照。普通瀏覽請求仍可容忍短暫陳舊。如果庫存扣減或餘額校驗要求基於最新事務狀態，判斷應隨寫入一起在權威資料庫完成。

## 常見追問

**TTL 或延時雙刪能提供明確的陳舊上限嗎？** TTL 只能給當前快取副本設壽命。如果落後的從庫或慢請求繼續回填舊值，新副本可能重新開始計時。延時再刪一次能覆蓋部分回填，但固定延遲也無法覆蓋所有排隊、網路抖動和複製滯後。對有陳舊上限的業務，要把回源新鮮度、失效積壓和超時降級一起納入設計。

## 參考資料

- 國內：[JavaGuide：三種常用的快取讀寫策略](https://www.javaguide.cn/database/redis/3-commonly-used-cache-read-and-write-strategies.html)：核對提交後失效、併發回填和讀取快照的邊界。
- 國內：[小林 coding：資料庫和快取如何保證一致性](https://xiaolincoding.com/redis/architecture/mysql_redis_consistency.html)：核對刪除失敗、延時雙刪和 TTL 兜底處理的時間視窗。
- 國內：[攜程技術：攜程最終一致和強一致性快取實踐](https://docs.c-ctrip.com/files/6/ctriptech/1gw291200099iy5uyCC5B.pdf#page=192)：參考快取失效記錄隨業務事務提交、失敗後非同步補償的工程流程。
- 國內：[阿里巴巴：Canal](https://github.com/alibaba/canal#简介)：核對 MySQL 增量日誌如何形成快取失效的事件來源。
- 國外：[Azure Architecture Center：Cache-Aside Pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside)：核對按需回填、寫後失效和快取條目過期的職責。
- 國外：[Chris Richardson：Transactional Outbox](https://microservices.io/patterns/data/transactional-outbox.html)：核對事務內落事件與轉發重複所需的冪等處理。

---

## [Q-0836] 為賣家賬單建立映象表時，如何保證買家表和賣家表雙寫一致？

- **難度**：深入 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0836
- **考點聚焦**：可靠投影與雙表收斂。權威事務寫 outbox，可靠投影賣家表，按版本冪等更新並對賬。

## 核心回答

若賣家賬單表是訂單權威資料的查詢投影，我會用“本地事務記錄訂單與待傳送事件，可靠投遞後冪等更新投影，再持續對賬”的方案實現最終一致。只在業務程式碼裡先寫買家表、再寫賣家表，兩次獨立提交之間總有一邊成功、另一邊失敗的視窗。

若兩表確實在同一資料庫事務內，可直接用本地事務原子提交；跨庫且要求立即強一致，則需要評估分散式事務及其延遲、可用性成本。不能把非同步投影說成兩表任何時刻都完全相同。

## Outbox 怎樣補上可靠交接

1. 在買家訂單所在資料庫的同一個本地事務中，更新訂單並寫入 `outbox`，儲存事件標識、訂單標識、業務版本與變更內容。
2. 投遞程序或 `CDC` 從已提交事件中傳送訊息，投遞失敗可重試；傳送後標記也可能丟失，因此按至少一次交付設計消費者。
3. 賣家庫在同一事務中完成去重記錄和賬單更新。使用事件唯一約束防重複，按訂單業務版本阻止舊事件覆蓋新狀態，提交後再確認訊息。
4. 監控投影延遲、失敗與死信，並按訂單版本或校驗摘要對賬修復。

```mermaid
flowchart TD
  subgraph T["买家订单库：同一本地事务"]
    B["更新权威订单"] --- O["写入 outbox 事件"]
  end
  O -->|"仅投递已提交事件"| R["投递进程或 CDC"]
  R -->|"可重试，可能重复"| M["消息队列"]
  M --> C["卖家库事务：事件去重、版本检查、更新账单"]
  C -->|"事务提交后"| A["确认消息"]
```

圖中的兩個本地事務各自原子提交；訊息傳遞期間允許投影暫時落後，失敗後透過重試和對賬收斂。

事件只包含增量時，不能隨意跳過中間版本，否則可能漏算。若採用“只接受更高版本”的覆蓋策略，事件應包含足以重建該行的完整狀態，或檢測版本缺口並回查權威資料。

## 訂單查詢還要考慮哪些邊界

映象表保留賣家查詢需要的欄位和索引，明確一次訂單是否包含多個賣家、拆單後使用哪個業務標識。刪除和撤銷也要攜帶版本或保留墓碑，避免舊訊息將已撤銷記錄重新建立。

首次構建需要一致的全量基線與增量銜接，再切換查詢流量。投影落後時可以展示更新時間、稍後重試，或對少量關鍵記錄回查權威訂單；讀取哪種結果是產品契約的一部分。

`MQ`、`CDC` 和重試都不能單獨保證業務一致性。權威事務、可靠事件、投影冪等、亂序處理和對賬共同形成完整鏈路。

## 參考資料

- 國內：[JavaGuide：分散式事務](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/distributed-system/distributed-transaction.md)：採用本地訊息表、可靠交接與最終一致的職責劃分。
- 國內：[阿里巴巴：Canal工作原理](https://github.com/alibaba/canal/blob/master/README.md)：核對透過資料庫變更日誌取得已提交變化的`CDC`鏈路；`CDC`不代替投影冪等和對賬。
- 國內：[阿里雲：訊息冪等](https://help.aliyun.com/zh/document_detail/146983.html)：採用業務唯一標識處理重複傳送與重複投遞，區分訊息標識和業務動作。
- 國內：[Leo（程式設計導航）：介面冪等性](https://github.com/liyupi/codefather/blob/24587506abdee3f4257a873fed8e18163d925670/%E7%9F%A5%E8%AF%86%E7%A2%8E%E7%89%87/%E4%BB%80%E4%B9%88%E6%98%AF%E6%8E%A5%E5%8F%A3%E7%9A%84%E5%B9%82%E7%AD%89%E6%80%A7%EF%BC%8C%E5%A6%82%E4%BD%95%E4%BF%9D%E8%AF%81%E6%8E%A5%E5%8F%A3%E7%9A%84%E5%B9%82%E7%AD%89%E6%80%A7%EF%BC%9F.md)：參考唯一索引識別重複寫入的做法，說明投影消費者需要去重約束，並將去重記錄與賬單更新一起提交。
- 國外：[AWS：Transactional outbox pattern](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html)：採用權威資料與事件同事務提交，消除雙寫視窗，並考慮重複訊息與順序。
- 國外：[MySQL 8.4：事務提交與回滾](https://dev.mysql.com/doc/refman/8.4/en/commit.html)：核對單庫事務的原子提交邊界，說明跨庫兩次獨立寫入不在同一本地事務內。

---

## [Q-2713] Redisson 分散式鎖如何工作，如何處理續期與失效？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2713
- **考點聚焦**：鎖持有者、看門狗與失效。Redisson用持有者標識與原子指令碼管理鎖，特定模式可由看門狗續期；按實際版本和租期配置解釋續期何時停止及失效後寫入風險。

## 核心回答

`Redisson RLock` 把鎖狀態放在 `Redis`，透過原子指令碼檢查持有者、記錄重入次數並設定租期；持有者通常由客戶端標識與執行緒標識共同確定。同一持有者可重入，其他持有者等待或獲取失敗，釋放也只能由合法持有者執行。

續期分兩種模式：不指定顯式租期時，常用加鎖方式由看門狗延長過期時間；指定 `leaseTime` 時按這個租期管理，不應再依賴看門狗自動續約。鎖到期或客戶端崩潰後最終可釋放，但業務程式碼不會被 `Redis` 自動終止。

## 加鎖、等待與釋放

常見的 `RLock` 實現用雜湊欄位儲存持有者及重入次數。指令碼把“鍵是否存在、自己是否持有、增加計數、設定過期”作為一組原子操作。競爭失敗後結合剩餘租期和釋出訂閱通知安排等待，而不是不斷無間隔查詢。

解鎖時校驗持有者，重入計數尚未歸零就保留鎖；歸零後刪除鎖並通知等待者。誤用其他執行緒解鎖會違反 `RLock` 的持有者約束。非同步或響應式程式碼尤其要說明操作使用的執行緒標識，不能隨意跨執行緒拼接同步鎖呼叫。

## 看門狗與固定租期

當前參考文件的預設 `lockWatchdogTimeout` 為三十秒。看門狗續約任務在租約到期前執行，成功後延長租期；釋放鎖、客戶端關閉、持有者失效或續約失敗會影響後續續期。具體續期批處理、排程間隔與重試配置應按實際依賴版本核對，不把一個原始碼版本中的常量說成協議保證。

```java
RLock lock = redisson.getLock("lock:order:42");
lock.lock(); // 常用的看门狗模式
try {
    // 在业务侧完成状态检查、写入与幂等约束
} finally {
    lock.unlock();
}
// lock.lock(10, TimeUnit.SECONDS) 是另一种显式租期模式。
```

## 鎖失效以後為什麼還可能寫錯

客戶端長暫停或網路異常時，鎖可能到期，新客戶端獲取鎖；舊客戶端恢復後仍可能提交寫入。普通 `RLock` 不是資源端的隔離令牌，也不自動提供業務恰好一次。主從切換時的複製時序同樣需要評估。

高一致性場景用資料庫條件更新、唯一約束或下游實際校驗的 `fencing token` 保住最終寫入邊界，並對續約失敗和超長臨界區告警。

## 參考資料

- 國內：[JavaGuide：分散式鎖](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/distributed-system/distributed-lock.md)：採用外部鎖只協調併發進入、業務條件仍需獨立保護的分析，解釋 `RLock` 不自動提供業務恰好一次。
- 國內：[JavaGuide：分散式鎖實現方案](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/distributed-system/distributed-lock-implementations.md)：採用租期、續約與失效風險的解釋，說明暫停後的舊執行者仍需隔離。
- 國內：[阿里雲：基於TairString實現分散式鎖](https://help.aliyun.com/zh/redis/use-cases/implementation-of-high-performance-distributed-lock-based-on-tairstring)：核對加鎖隨機值、原子校驗後釋放與續租，避免誤操作其他持有者。
- 國內：[阿里雲：Redis開發運維規範](https://help.aliyun.com/zh/redis/use-cases/development-and-o-and-m-standards-for-apsaradb-for-redis)：參考客戶端連線與超時容錯的執行約束，說明鎖續約依賴實際客戶端和網路，不能忽略失鎖與超長臨界區。
- 國外：[Redis：Distributed Locks](https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/)：核對租期和隨機持有者值的作用，以及故障切換時互斥保證的邊界。
- 國外：[Redisson：Locks and synchronizers](https://redisson.pro/docs/data-and-services/locks-and-synchronizers/)：核對`RLock`持有者、重入、看門狗與顯式`leaseTime`模式。

---

## [Q-2202] 一致性雜湊如何實現？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2202
- **考點聚焦**：雜湊環、虛擬節點與遷移範圍。節點和Key映環，順時針找責任節點，增刪只遷鄰近區間，虛擬節點平衡，但仍需真實狀態遷移。

## 核心回答

**把鍵和節點對映到同一個首尾相接的雜湊空間，鍵歸給順時針遇到的第一個節點。** 實現時先將節點位置排序。查詢鍵時，計算鍵的位置，二分找第一個大於等於該位置的節點。若已超過最後一個位置，就回到陣列開頭。這樣用有序陣列就能實現雜湊環。

新增節點時，它接手從前一個位置到自身位置的區間，這段資料原來歸後繼節點。刪除節點時，它原來負責的區間由該節點的後繼接手。其他區間仍使用原有節點。實際服務通常讓一臺機器在環上對應多個虛擬節點，再從虛擬節點查到物理機器，以緩解單點間隔過大導致的負載傾斜。

## 加一臺機器會遷哪些鍵？

假設環上的位置是 0–99，已有 A 在 20，B 在 50，C 在 80。新增 D 到 35 後，只有 `(20, 35]` 由 B 遷給 D。鍵位置 20 仍在 A，35 歸 D，36 仍在 B。位置 99 越過最後一個節點，環繞回頭仍選 A。

下例只演示路由，`point` 是已算好的雜湊位置。真實實現使用各程序一致的雜湊演算法與輸入編碼。每個虛擬節點可用穩定的節點 ID 和編號生成，例如將 `cache-a#0`、`cache-a#1` 分別雜湊後放入陣列。

```python
from bisect import bisect_left


def owner(positions, nodes, point):
    if not positions:
        raise ValueError("empty ring")
    index = bisect_left(positions, point)
    return nodes[index % len(nodes)]


before = [20, 50, 80]
after = [20, 35, 50, 80]
print([owner(before, ["A", "B", "C"], k) for k in (20, 35, 36, 99)])
print([owner(after, ["A", "D", "B", "C"], k) for k in (20, 35, 36, 99)])
```

輸出依次是 `['A', 'B', 'B', 'A']` 和 `['A', 'D', 'B', 'A']`。有 $V$ 個虛擬節點時，預先排序後路由一次的代價為 $O(\log V)$。

## 工程落地還要解決什麼？

- **統一成員檢視。** 同一輪路由使用相同的節點列表、虛擬節點生成規則及雜湊碰撞處理。若客戶端用的環版本不同，同一鍵可能被路由到不同節點。
- **權重和熱點分開處理。** 可以為容量大的機器分配更多虛擬節點來承接更大份額。虛擬節點有助於均衡區間和不同鍵。單個超熱點鍵仍只對應一個主節點，需要額外的複製或快取策略。
- **路由切換與資料遷移配合。** 雜湊環只計算新的所有者。對可重建快取，變更後可以回源填充。對持久資料，要準備副本或遷移流程並協調讀寫切換，避免新節點接到請求時還沒有對應資料。

## 參考資料

- 國內：[bRPC 中文文件：一致性雜湊](https://brpc.apache.org/docs/rpc-in-depth/consistent-hashing/)：核對以虛擬節點劃分雜湊區間和降低分佈傾斜的設計。
- 國內：[火山引擎開發者社群：分散式資料快取中的一致性雜湊演算法](https://developer.volcengine.com/articles/7063053457607000077)：參考雜湊環路由、快取變更影響和虛擬節點分佈的評估方法。
- 國內：[阿里雲開發者社群：Nginx 一致性雜湊負載均衡的實現原理與原始碼解析](https://developer.aliyun.com/article/604731)：參考有序陣列、權重和順時針區間查詢的實現關係。
- 國內：[清華大學出版社：分散式資料儲存相關試讀章節](https://www.tup.tsinghua.edu.cn/upload/books/yz/090780-01.pdf#page=5)：參考雜湊環歸屬與利用虛擬節點改善負載分佈。
- 國外：[Karger 等：Consistent Hashing and Random Trees](https://people.csail.mit.edu/karger/Papers/web.pdf#page=1)：參考成員變化時減少重新對映的目標。
- 國外：[Amazon：Dynamo 論文](https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf#page=6)：參考虛擬節點與物理節點的對映、權重分配以及持久資料複製。

---

## [Q-6650] Raft 如何實現複製日誌的一致性，適用於哪些系統？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6650
- **考點聚焦**：多數複製與日誌提交。由Leader複製日誌並在滿足Raft提交規則後推進提交索引，各節點按同一順序應用狀態機；用任期、選舉和多數派解釋舊Leader為何不能任意提交。

## 核心回答

Raft 讓一組副本先選出一個 Leader，再由它為請求分配日誌順序並向其他副本複製。日誌條目同時記錄索引和任期，Follower 先核對要追加內容之前的那一項，有衝突時按 Leader 的日誌修正未提交的尾部。Leader 確認**本任期**的某條日誌已複製到多數投票節點後，推進提交索引。各節點再按索引應用已經提交的字首，因此同一位置不會應用不同的命令。

## 寫入與當選怎樣配合？

1. **選舉。** 節點超時後增加任期，向其他投票節點申請選票。每個節點每任期最多投一票。投票者比較候選人與自己的最後日誌任期，較大者更新。任期相同時再比較最後索引，較長者更新。獲得多數票才能成為 Leader。
2. **複製。** Leader 先把命令追加到本地日誌，再發 `AppendEntries`。請求帶上前一條日誌的 `prevLogIndex`、`prevLogTerm`。Follower 的前項不一致時拒絕，Leader 回退該節點的下一複製位置，直到找到公共字首。Follower 接受新條目時，遇到相同索引而任期不同的舊條目，就刪除那條及其字尾再追加。
3. **提交與應用。** 三個投票節點需要兩個持久化副本，包括 Leader 自己。滿足本任期提交規則後，Leader 推進 `commitIndex` 並通知 Follower。每個副本將已提交日誌按序應用到狀態機，然後更新自己的 `lastApplied`。日誌已儲存、已提交和已應用是三個不同進度。

只按副本數統計之前任期的日誌會有問題。另一個候選者可能擁有更高任期的衝突日誌，在後續選舉中勝出。Raft 用本任期條目達成多數後，把它前面的日誌一起提交。多數選票和提交多數總有交集，結合日誌新舊的投票限制，後續當選者會保有已提交字首。

## 三節點斷開重連會發生什麼？

A、B、C 都已提交第 1 條日誌。任期 2 的 Leader A 與其他兩臺斷開，只在本地寫了第 2 條 `x=1`，無法得到多數確認。B、C 能互通，B 在任期 3 當選，向自己和 C 寫入第 2 條 `x=2` 後提交。網路恢復後，A 看到更高任期會退為 Follower。來自 B 的複製請求以第 1 條作為匹配字首，第 2 條在同一索引上任期衝突，A 用任期 3 的條目替換舊的未提交條目，最終三個副本都應用 `x=2`。

若只剩一個健康投票節點，新的寫入無法提交。在數量足夠的節點恢復互通後，系統才可能繼續選舉和寫入。讀請求是否能得到線性一致結果還要看系統如何確認領導權及已應用進度。直接讀取落後的副本可能看到舊值。

## 在哪些系統裡使用？

Raft 適合需要多機容錯、並對一組狀態修改達成統一順序的系統。例子包括存放配置和協調後設資料的 etcd，以及按 Region 對儲存進行多副本複製的 TiKV。每組寫入需要等待多數節點，跨機房延遲和磁碟持久化都會影響提交時間。日誌增長也會帶來儲存與追趕成本，所以實際系統還要管理快照和日誌壓縮。

## 參考資料

- 國內：[PingCAP：TiDB 資料庫的儲存](https://docs.pingcap.com/zh/tidb/stable/tidb-storage/)：核對 TiKV 以 Region 為單位複製和管理多副本。
- 國內：[qeesung：Raft 演算法之日誌複製](https://qeesung.github.io/2020/04/19/Raft-%E7%AE%97%E6%B3%95%E4%B9%8B%E6%97%A5%E5%BF%97%E5%A4%8D%E5%88%B6.html)：參考 `AppendEntries` 字首核對與只在衝突時截斷的說明，提交規則按論文核對。
- 國內：[Zoe：Raft 演算法](https://zoe.im/blog/raft-overview/)：參考選舉限制、較高任期狀態變更以及如何壓縮日誌。
- 國內：[Arthur Chiao：Raft 論文與原始碼註解](https://arthurchiao.art/blog/raft-paper-zh/)：參考日誌進度變數的實現註解，區分確認複製、已提交和已應用。
- 國外：[Ongaro、Ousterhout：In Search of an Understandable Consensus Algorithm](https://raft.github.io/raft.pdf#page=8)：核對 §5.3–5.4 的複製、投票、當任期多數提交規則，以及論文反例。
- 國外：[etcd：FAQ](https://etcd.io/docs/v3.6/faq/)：對照投票人數和可容忍故障數，說明網路分割槽時寫入需要多數派。

---

## [Q-1758] 後端每次下單生成新 ID 時，重複請求如何保持相同冪等 ID？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1758
- **考點聚焦**：首次操作令牌與訂單繫結。首次下單前給操作令牌或由穩定業務鍵查已有記錄，重試帶同令牌，真正建立訂單時繫結唯一約束。

## 核心回答

如果後端在每次收到下單請求時才生成全新的訂單號，而請求又不攜帶任何穩定操作標識，服務端無法僅憑這些新訂單號判斷哪些請求屬於重試。需要把“識別一次購買意圖”前置：首次下單前獲取操作令牌，或由客戶端生成並儲存冪等鍵，後續重試一直攜帶它。

訂單號可以在真正建立訂單時生成，但應與穩定冪等鍵建立唯一繫結。這樣訂單號屬於結果，冪等鍵屬於產生這個結果的業務動作，兩者不會相互迴圈依賴。

## 一條完整處理流程

1. 使用者開始一次確認購買流程，得到 `operationToken`；相同流程超時重試時複用，明確開啟下一次購買才生成新令牌。
2. 服務端校驗身份、令牌適用範圍與引數，將 `(userId, operationToken)` 作為資料庫唯一鍵。
3. 在同一事務中建立冪等記錄、生成訂單、儲存訂單結果；併發重複插入由唯一約束裁決，不能只先查詢“沒有記錄”就分別建立。
4. 首次響應丟失後，重試查詢這個鍵的處理結果，返回同一個訂單。處理中、可重試失敗與已完成要分別表達。

如果冪等記錄和業務寫入位於不同儲存，仍存在一邊成功一邊失敗的視窗，需要重新設計事務邊界或採用可靠事件，而不是單獨加一個 `Redis SET NX` 就結束。

## 為什麼其他替代方案不夠

僅按請求引數雜湊去重，會把使用者合法的兩次相同購買誤判成重複。僅在前端禁用按鈕擋不住網路重試和併發呼叫。每次返回一個新的令牌，又會讓下一次重試變成全新操作。

訂單建立後發生支付或退款，可以使用對應業務動作自己的穩定標識繼續做冪等。建立訂單的令牌不應被無條件複用於所有後續動作。

## 對應教程

- [第25章：LangGraph 高階特性，恢復時節點會重新執行](https://didilili.github.io/ai-agents-from-zero/#/25-LangGraph高级特性)：回看節點重放為何需要業務標識和防重記錄；本文進一步展開操作令牌、持久狀態與事務邊界。

## 參考資料

- 國內：[阿里雲：使用ClientToken保證冪等](https://help.aliyun.com/zh/ecs/developer-reference/how-to-ensure-idempotence)：採用首次建立穩定操作令牌、跨重試複用並返回已有結果的契約，解釋訂單號尚未生成時如何識別同一次意圖。
- 國內：[阿里雲：訊息冪等](https://help.aliyun.com/zh/document_detail/146983.html)：採用業務唯一標識處理重複傳送與重複投遞，區分訊息標識和業務動作。
- 國內：[Leo（程式設計導航）：介面冪等性](https://github.com/liyupi/codefather/blob/24587506abdee3f4257a873fed8e18163d925670/%E7%9F%A5%E8%AF%86%E7%A2%8E%E7%89%87/%E4%BB%80%E4%B9%88%E6%98%AF%E6%8E%A5%E5%8F%A3%E7%9A%84%E5%B9%82%E7%AD%89%E6%80%A7%EF%BC%8C%E5%A6%82%E4%BD%95%E4%BF%9D%E8%AF%81%E6%8E%A5%E5%8F%A3%E7%9A%84%E5%B9%82%E7%AD%89%E6%80%A7%EF%BC%9F.md)：借鑑前置操作令牌和唯一索引識別重複的做法，說明僅先查詢不存在不能裁決併發下單。
- 國內：[JavaGuide：分散式鎖](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/distributed-system/distributed-lock.md)：採用資料庫唯一約束可獨立保護業務條件的分析，說明訂單建立要由唯一鍵與本地事務裁決併發。
- 國外：[AWS：Making retries safe with idempotent APIs](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/)：採用請求標識記錄與業務變更必須原子提交的約束，解釋冪等記錄、訂單與結果應繫結在同一事務中。
- 國外：[Stripe：Idempotent requests](https://docs.stripe.com/api/idempotent_requests)：核對相同冪等鍵重試可返回已儲存結果的契約，解釋首次響應丟失後如何取得已有訂單結果。

---

## [Q-1757] 專案中的冪等 ID 從哪裡來，由誰生成？

- **難度**：進階 ｜ **題型**：專案深挖 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1757
- **考點聚焦**：業務動作標識與重試複用。穩定冪等ID由客戶端預申請或業務服務對一次意圖建立持久記錄，跨重試保持，不按每HTTP請求重新整理。

## 核心回答

冪等 `ID` 標識一次業務動作，由能識別“同一次意圖”的一方在首次嘗試前建立，並在後續重試中複用。客戶端可以生成請求令牌，業務服務也可以預先發放操作令牌；已有訂單的支付、庫存扣減或消費處理，則可以基於穩定業務標識再加動作型別生成鍵。

關鍵不是必須由前端還是後端生成，而是這個標識要跨網路重試保持穩定、在合法業務範圍內唯一，並繫結呼叫方與請求內容。每次 `HTTP` 請求都生成一個新隨機數，只能區分請求，無法識別它們其實在重試同一件事。

## 以建立訂單為例

以下是可採用的設計示例：使用者確認一次購買意圖時生成 `operationId`，服務端在建立訂單前持久記錄 `(userId, operationType, operationId)`，透過唯一約束保證只有一次建立成功。成功後儲存訂單標識和可重用的響應。

後續請求攜帶同一操作標識：已完成時返回已有訂單；處理中返回可查詢狀態；相同標識但商品、金額等關鍵引數發生變化時拒絕複用。請求摘要幫助發現鍵被誤用，卻不能單獨代替操作標識，因為使用者可能確實想連續購買兩份完全相同的商品。

## 幾種標識不要混用

訂單號標識已建立的訂單；在訂單號尚未生成時，需要另一個穩定操作令牌識別建立動作。一次支付嘗試、退款和建立訂單也不是同一業務動作，不能不加區分地都只使用訂單號。

分散式鎖的隨機持有者值用來確認誰能釋放鎖，不承擔業務去重。訊息系統的投遞標識也未必等於業務事件標識；業務事件重發時應保留原事件標識。

冪等記錄保留期覆蓋合理的重試、訊息重投和對賬視窗。對賬務等長期約束，保留永久業務唯一性，不能只依賴一個很快過期的快取標記。

## 對應教程

- [第25章：LangGraph 高階特性，恢復時節點會重新執行](https://didilili.github.io/ai-agents-from-zero/#/25-LangGraph高级特性)：回看節點重放為何需要業務標識和防重記錄；本文進一步展開操作令牌、持久狀態與事務邊界。

## 參考資料

- 國內：[阿里雲：使用ClientToken保證冪等](https://help.aliyun.com/zh/ecs/developer-reference/how-to-ensure-idempotence)：採用首次生成並跨重試複用令牌、校驗相同令牌請求引數的做法。
- 國內：[阿里雲：訊息冪等](https://help.aliyun.com/zh/document_detail/146983.html)：採用業務唯一標識處理重複傳送與重複投遞，區分訊息標識和業務動作。
- 國內：[Leo（程式設計導航）：介面冪等性](https://github.com/liyupi/codefather/blob/24587506abdee3f4257a873fed8e18163d925670/%E7%9F%A5%E8%AF%86%E7%A2%8E%E7%89%87/%E4%BB%80%E4%B9%88%E6%98%AF%E6%8E%A5%E5%8F%A3%E7%9A%84%E5%B9%82%E7%AD%89%E6%80%A7%EF%BC%8C%E5%A6%82%E4%BD%95%E4%BF%9D%E8%AF%81%E6%8E%A5%E5%8F%A3%E7%9A%84%E5%B9%82%E7%AD%89%E6%80%A7%EF%BC%9F.md)：借鑑操作令牌與業務唯一索引的分工，說明首次購買意圖要有穩定標識，並與建立結果繫結。
- 國內：[JavaGuide：分散式鎖](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/distributed-system/distributed-lock.md)：採用鎖持有者校驗與業務唯一約束各自獨立的區分，說明釋放鎖的隨機值不能作為業務冪等標識。
- 國外：[AWS：Making retries safe with idempotent APIs](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/)：採用顯式操作意圖、穩定呼叫標識與遲到重試的處理邊界。
- 國外：[Stripe：Idempotent requests](https://docs.stripe.com/api/idempotent_requests)：核對同鍵重試、請求引數比較與儲存處理結果的介面契約。

---

## [Q-0794] Redisson Watchdog 為什麼需要續租，何時續租？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0794
- **考點聚焦**：鎖租期與自動續約。任務時長不定時 Watchdog 在租期到前續租，避免業務未完鎖先釋放；核是否採用自動續約模式及失聯後的過期行為。

## 核心回答

Watchdog 用來在任務耗時不確定時持續延長鎖租約，降低業務尚未完成、鎖卻先過期而讓另一個執行者進入的風險。它會在租約到期之前安排續約，不是等鎖過期後再把鎖“續回來”。鎖一旦過期，互斥資格可能已經交給別人。

`Redisson` 普通 `RLock` 在未指定固定 `leaseTime` 的獲取方式下使用看門狗；指定明確租期的呼叫通常按固定到期處理，不能再假定看門狗替它續約。

## 什麼時候續，什麼時候停

官方配置中 `lockWatchdogTimeout` 預設是 30 秒。以固定版本 `Redisson` 3.52.0 的實現為例，續約任務按內部租期的約三分之一排程，預設相當於約 10 秒發起一次續約，並把仍屬於本持有者的鎖 `TTL` 延長。這裡是排程間隔，不能理解為任何負載下都精確在該時刻成功。

獲取成功後註冊續約任務，正常解鎖時清理相應續約狀態；客戶端程序退出後無法繼續發起續約，服務端鎖最終會到期。可重入鎖還涉及重入計數，不能把每次 `unlock` 都理解為立刻刪除整個鎖。

續約需要校驗鎖的所有者，避免把別人的鎖延期。解鎖同樣不能無條件刪除 Key；當鎖已經過期並被別人獲取時，舊執行緒不再擁有解鎖資格。

## 看門狗不能保證什麼

長時間 `GC`、程序暫停、網路分割槽或 `Redis` 故障都可能讓續約來不及完成。舊任務恢復後仍可能繼續寫業務資料，所以續約機制不等於任意故障下嚴格互斥，更不等於分散式事務。

重要寫入可以結合資料庫條件更新、唯一約束、版本號或由資源端原子校驗的 fencing token。業務請求本身也要冪等，防止超時重試造成重複副作用。

## 常見追問

**看門狗是否知道業務一直有進展？** 通常續約反映的是客戶端和鎖續約機制仍在運轉，並不證明業務沒有卡死。任務還需要獨立的超時、進度和失敗恢復策略。

**把租期設定得特別長就夠了嗎？** 長租期降低過早釋放機率，卻會拖慢故障後的接管；固定租期與續約都應結合任務時間、暫停風險和業務恢復要求設計。

## 參考資料

- 國內：[JavaGuide / Snailclimb：分散式鎖入門](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/distributed-system/distributed-lock.md)：租約和資源回收部分說明自動續期要解決的過早釋放問題，以及舊執行者遲到寫的風險。
- 國內：[JavaGuide / Snailclimb：分散式鎖實現方案](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/distributed-system/distributed-lock-implementations.md)：看門狗部分說明租約機制怎樣對應 Redisson API；具體版本的續租細節需結合相應原始碼閱讀。
- 國內：[JavaGuide / Snailclimb：分散式協調：Lease 與 Fencing](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/distributed-system/protocol/centralized-and-decentralized.md)：採用舊客戶端暫停後恢復的例子，解釋正文中續租失敗後仍需資源端版本或 fencing 保護的原因。
- 國外：[Redisson：Locks and synchronizers](https://redisson.pro/docs/data-and-services/locks-and-synchronizers/)：官方鎖語義說明未指定固定租期時的續約機制，以及解鎖必須由持有者完成。
- 國外：[Martin Kleppmann：How to do distributed locking](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html)：借鑑暫停恢復與 token 檢驗過程，說明正文中看門狗無法獨自阻止舊持有者繼續修改共享資源，以及資源端校驗的用途。

---

## [Q-0877] Watchdog 持續續租但任務一直卡住時，其他任務如何獲得鎖？

- **難度**：進階 ｜ **題型**：故障排查 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0877
- **考點聚焦**：鎖續約與業務進度的區別。Watchdog 不判進展，卡住仍續，業務截止後確認終止或隔離再釋放。

## 核心回答

如果業務任務卡住，但 `Redisson` 客戶端和續約任務仍能正常執行，`Watchdog` 可能持續續租，其他競爭者就可能一直拿不到這把鎖。看門狗保護的是鎖租約，通常不判斷業務是否仍有進展；固定的租約 `TTL` 也不會自動變成任務總超時。

因此需要把“鎖是否仍有效”和“任務是否應該繼續”分別管理。等待鎖的任務也應設定等待上限，避免請求無限堆積。

## 先確認卡在哪一層

業務執行緒可能阻塞在資料庫、遠端 `HTTP`、執行緒池等待或死鎖，而續約排程仍然活著；也可能整個程序長暫停，導致續約停止，鎖最終過期。兩種情況的接管條件不同。

排查可結合任務開始時間、最近進度、鎖 `TTL` 變化、續約錯誤、執行緒棧和下游超時。`TTL` 週期性回升說明續約仍在發生，但不證明業務有進展。不要僅憑“客戶端程序活著”就把任務標記正常。

## 如何讓其他任務安全接管

給業務設定明確的總期限、單次外部呼叫超時和進度判定。任務超期後先請求取消，關閉或中斷可取消的阻塞呼叫，並在確認舊執行路徑不再產生副作用後，由合法持有者釋放鎖。`Java` 中斷是協作機制，發出中斷請求不代表執行緒已經停止。

如果舊任務無法確認停止，單純強制刪除鎖會讓新舊任務重疊。更可靠的接管需要執行代次、資源版本或 fencing：新任務獲得更高代次後，資料庫或其他共享資源原子拒絕舊代次寫入。對已經發出的外部呼叫，還需要冪等標識和結果查詢，不能把刪除鎖當作撤回請求。

客戶端完全故障時，看門狗無法續約，租約到期後其他任務可嘗試獲取；恢復的舊執行者依然要接受資源端的過期資格校驗。

## 長任務怎樣改造

將大任務拆成可檢查點恢復的階段，持久記錄狀態、`owner`、執行代次與進度，儘量縮短鎖保護的臨界區。看門狗防止正常慢任務過早失鎖，任務超時防止無限佔用，冪等和資源端版本控制保證重複與接管後的業務正確性。

## 常見追問

**直接配置一個更短的 watchdog timeout 呢？** 只要續約持續成功，鎖仍可不斷延期；而過短的租約又容易受暫停和網路延遲影響。總執行期限應作為獨立業務策略。

## 參考資料

- 國內：[JavaGuide / Snailclimb：分散式鎖入門](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/distributed-system/distributed-lock.md)：鎖的續約與安全釋放要求說明持續持有資格和任務進度是兩回事。
- 國內：[JavaGuide / Snailclimb：分散式鎖實現方案](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/distributed-system/distributed-lock-implementations.md)：Watchdog 機制說明只要續約繼續成功，鎖就可能持續保留，固定TTL不會自動成為任務總期限。
- 國內：[JavaGuide / Snailclimb：分散式協調：Lease 與 Fencing](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/distributed-system/protocol/centralized-and-decentralized.md)：Lease 與舊客戶端恢復的討論解釋強制接管必須處理舊任務遲到寫。
- 國外：[Redisson：Locks and synchronizers](https://redisson.pro/docs/data-and-services/locks-and-synchronizers/)：依據 watchdog 與所有者規則，解釋正文中任務卡住但續租繼續時的鎖狀態，以及正常解鎖的持有者條件。
- 國外：[Martin Kleppmann：How to do distributed locking](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html)：fencing 例子說明新任務接管後怎樣由資源端拒絕舊任務的寫入。

---

## [Q-0876] 鎖租期一分鐘但任務未完成時，會發生什麼？

- **難度**：基礎 ｜ **題型**：故障排查 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0876
- **考點聚焦**：租期失效與舊任務繼續執行。到期未續別人可拿鎖，舊任務不自動停，用續約/超時/fencing 防舊寫。

## 核心回答

如果是一分鐘的固定租期，且沒有成功續約，鎖到期後其他客戶端就可能重新獲得鎖；原任務通常不會因此被自動中斷。於是舊任務還沒結束、新任務又進入臨界區，可能出現重複處理和併發寫入。

關鍵要確認“一分鐘”指的是固定 `leaseTime`，還是某種自動續約機制的租約週期。兩者的行為不同。`Redisson` 普通 `RLock` 指定正的固定租期時，不能再假定看門狗會替它續期。

## 一個典型時間線

A 在第 0 秒取得鎖，租期 60 秒；任務因為慢呼叫或長暫停未結束。到第 60 秒，若鎖仍未續約，A 的租約失效。B 隨後獲取同一把鎖並開始工作。A 在第 65 秒恢復後，可能仍按舊上下文繼續操作共享資源。

鎖服務只知道租約到期，並不知道 A 的業務執行緒是否已經停下。即使 A 在寫入前檢查“鎖還在不在”，檢查和真正寫入之間仍可能過期，不能僅靠一次本地判斷封閉競爭視窗。

## 怎樣控制風險

任務時間可預測且臨界區短時，可以選擇覆蓋實際耗時與合理波動的租期；時間不確定時，可使用到期前續約，並監控續約失敗和剩餘租期。但網路分割槽、`GC` 或程序暫停可能持續超過租約，續約不是絕對安全保證。

對重要寫入，應讓資源端參與判斷。例如資料庫按業務狀態和版本條件更新，訂單號唯一約束防止重複建立，或使用可靠生成且由下游原子校驗的 fencing token 拒絕舊執行者。任務恢復與重試還需按業務冪等處理。

如果任務天然很長，可以拆成有明確狀態和檢查點的階段，減少長時間持鎖；對外副作用要記錄請求與結果，避免重新接管後重復執行。

## 解鎖時注意什麼

解鎖必須原子校驗所有者，再釋放對應的鎖。A 的舊租約失效後，直接刪除同名 Key 可能刪掉 B 的新鎖。`Redisson` 的持有執行緒語義也要求由合法所有者解鎖；鎖已丟失時出現異常，應按失去執行資格處理，不能吞掉後繼續當成持鎖成功。

## 常見追問

**把租期改為十分鐘呢？** 只是調整過早到期與故障接管速度的取捨，仍存在任務超時和暫停風險；業務約束和恢復設計同樣必要。

## 參考資料

- 國內：[JavaGuide / Snailclimb：分散式鎖入門](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/distributed-system/distributed-lock.md)：租約與安全釋放部分解釋鎖到期後其他執行者為什麼能重新獲取，以及舊持有者不能無條件刪除鎖。
- 國內：[JavaGuide / Snailclimb：分散式鎖實現方案](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/distributed-system/distributed-lock-implementations.md)：參考固定租期與看門狗的對照，解釋正文中一分鐘固定到期和自動續約模式的區別。
- 國內：[JavaGuide / Snailclimb：分散式協調：Lease 與 Fencing](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/distributed-system/protocol/centralized-and-decentralized.md)：租約與舊執行者例子解釋到期回收資格不會停止業務執行緒，資源端還需拒絕遲到寫。
- 國外：[Redisson：Locks and synchronizers](https://redisson.pro/docs/data-and-services/locks-and-synchronizers/)：依據 leaseTime 與 watchdog 的官方規則，說明正文中如何確認一分鐘的含義及鎖何時自動釋放。
- 國外：[Martin Kleppmann：How to do distributed locking](https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html)：長暫停後恢復的例子解釋雙執行者重疊寫入，以及 fencing 對關鍵資源的作用。

---

## [Q-4351] 微服務如何實現服務發現、負載均衡及例項註冊保活？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-4351
- **考點聚焦**：例項註冊、保活與請求分配。例項啟動向註冊中心登記地址，按租約或心跳維持存活，發現方訂閱/拉取健康例項；呼叫方或代理按負載策略選擇例項，故障剔除存在傳播延遲，仍需超時與重試邊界。

## 核心回答

**註冊中心維護「服務名對應哪些例項」，發現方取得當前可用例項，負載均衡器再從這些例項中選出一個處理請求。** 提供者在能接流量後登記自己的地址、埠和必要的後設資料。註冊中心根據連線、心跳或探測結果維護存活狀態，請求發起方或代理透過查詢、訂閱更新例項列表。

負載均衡可以在客戶端做，也可以在代理側做。客戶端模式下，呼叫庫從候選地址選一個後直接呼叫。代理模式下，應用訪問穩定入口，由代理更新後端列表並選擇例項。例項異常被發現和剔除需要時間，所以呼叫還要有超時和有限重試。

## 一次註冊與發現如何運轉

1. **提供方登記。** 比如兩個判題例項都註冊為同一個服務名，分別提交自己的地址和埠。需要路由時還可登記版本、機房或權重。例項準備好處理請求後才應進入可用列表。
2. **註冊中心維護狀態。** 一類做法是例項定期續約，超時後先標記不健康或在滿足清理條件後刪除。另一類做法由探測方主動檢查應用是否可用。以當前 `Nacos` 臨時例項為例，`gRPC` SDK 的註冊跟客戶端連線繫結，`HTTP` 或相容客戶端則需要心跳續約。連線存活可以說明註冊會話還在，業務能否接流量還要看就緒條件。
3. **發現方更新地址。** 啟動時先查詢服務例項，執行時訂閱變化或定期重新整理，再更新本地列表。註冊中心短時不可用時，已執行的呼叫方可以按策略暫用上一次已知列表；這個列表也可能過時，恢復後需要重新同步。
4. **請求選址。** 先按健康、版本或機房等條件過濾，再用輪詢、按權重隨機或最少活躍請求等策略選擇。在 Dubbo 這類客戶端均衡中，消費端作出選擇。標準 `Kubernetes Service` 則提供穩定入口，後端隨就緒例項集合變化，應用可透過服務名訪問。

## 例項突然掛了，為什麼還會有請求打過去

假設判題服務有 A、B 兩個例項，B 突然退出。註冊中心需要等到連線斷開、續約超時或探測失敗才能確認，然後還要讓變更傳播到呼叫方或代理。在這些環節完成前，某些呼叫方仍會選到 B。應給單次呼叫和總請求設定超時預算，在允許重試的短暫失敗中，按剩餘預算有限次改選其他例項。若請求已經可能執行成功，例如提交了一次計費任務，需要冪等標識或先查業務狀態。

計劃下線時，可先摘掉就緒狀態或主動登出，留出路由更新和處理在途請求的時間，再停止程序。這樣能縮短呼叫方繼續選中該例項的視窗。

## 參考資料

- 國內：[Nacos：例項生命週期](https://nacos.io/docs/latest/manual/user/naming/instance-lifecycle/)：核對臨時例項的 `gRPC` 連線繫結與 `HTTP` 心跳續約。
- 國內：[Nacos：訂閱、推送與運維](https://nacos.io/docs/latest/manual/user/naming/subscription-and-ops/)：核對啟動時查詢、執行時推送和重連恢復的職責。
- 國內：[騰訊雲註冊配置治理：Nacos 客戶端本地快取](https://cloud.tencent.com/document/product/1364/117775)：參考註冊中心短暫失聯時複用地址列表的做法，說明本地檢視的用途。
- 國內：[華為雲 CSE：微服務引擎應用場景](https://support.huaweicloud.com/productdesc-cse/cse_productdesc_0002.html)：核對服務例項登記的地址、埠、版本，以及續約逾期後的狀態處理。
- 國外：[Apache Dubbo：負載均衡](https://cn.dubbo.apache.org/zh-cn/overview/what/core-features/load-balance/)：核對消費者選址以及輪詢、權重和活躍請求等策略。
- 國外：[Consul：Define health checks](https://developer.hashicorp.com/consul/docs/register/health-check/vm)：核對主動探測與 TTL 狀態更新的兩類健康檢查。
- 國外：[Kubernetes：Service](https://kubernetes.io/docs/concepts/services-networking/service/)：核對穩定入口和隨 Pod 就緒狀態變化的服務端點，解釋代理側選址的例子。

---

## [Q-0671] Redis 分散式鎖的 Key 如何設計？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0671
- **考點聚焦**：互斥物件與鎖鍵範圍。鎖鍵標識真正互斥的業務資源，如活動+商品；使用者維度約束另建標識，避免全域性大鎖或包含隨機值使鎖失效。

## 核心回答

鎖的 `Key` 應標識真正需要互斥的業務資源，所有競爭者對同一資源必須算出同一個 `Key`。例如活動庫存按“活動＋商品”互斥，可用 `lock:stock:{activityId:skuId}`；不同商品各自加鎖，避免一把全域性鎖把所有請求序列化。

鎖鍵裡不放每次請求變化的隨機數、執行緒號或時間戳，否則競爭者各鎖各的，失去互斥效果。隨機持有者標識放在鎖的值裡，用於續期和釋放時確認身份。互斥資源標識、鎖持有者標識和業務冪等標識是三種不同的東西。

## 先問清楚哪兩個操作不能同時進行

庫存扣減約束的是同一份庫存；一人一單約束的是“活動＋使用者”；重複提交約束的是同一次業務操作。這三種約束不一定用同一個鍵，也不一定都需要分散式鎖。

例如使用者 `u1` 和 `u2` 購買同一商品，若庫存修改需要互斥，它們必須競爭同一個庫存資源鍵；只按使用者加鎖，仍然不能防止兩人同時修改同一庫存。反過來，對所有訂單使用一個鍵，會讓互不相關的訂單彼此阻塞。

## 命名與實現細節

- 加上業務、環境或租戶名稱空間，避免不同系統恰好使用相同標識；編碼分隔符，避免不同欄位拼接成相同字串。
- 鍵保持穩定且不過長；敏感資訊可以用不可逆摘要或內部標識代替，不把完整個人資訊放入可觀察的鍵名。
- 若 `Redis Cluster` 中的原子指令碼需要操作多個鍵，再設計同槽的 `hash tag`；不是所有鍵都加同一個標籤，以免形成熱點槽。
- 多資源操作約定固定加鎖順序，控制臨界區和最長等待時間。

鎖只能協調併發進入。訂單去重仍需要穩定的冪等鍵、資料庫唯一約束或狀態條件更新；鎖過期、客戶端暫停和主從切換的風險也不會因為鍵名設計正確而自動消失。

## 參考資料

- 國內：[JavaGuide：分散式鎖](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/distributed-system/distributed-lock.md)：採用資源粒度、持有者校驗和鎖不能替代業務一致性的區分。
- 國內：[JavaGuide：分散式鎖實現方案](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/distributed-system/distributed-lock-implementations.md)：結合租期和失效風險，解釋鎖鍵設計正確仍不能排除客戶端暫停、續約失敗或主從切換的影響。
- 國內：[阿里雲：基於TairString實現分散式鎖](https://help.aliyun.com/zh/redis/use-cases/implementation-of-high-performance-distributed-lock-based-on-tairstring)：核對加鎖隨機值、原子校驗後釋放與續租，避免誤操作其他持有者。
- 國內：[阿里雲：Redis開發運維規範](https://help.aliyun.com/zh/redis/use-cases/development-and-o-and-m-standards-for-apsaradb-for-redis)：採用業務名稱空間、鍵長度和叢集 `hash tag` 的約束，解釋鎖鍵如何避免衝突與熱點槽。
- 國外：[Redis：Distributed Locks](https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/)：核對租期和隨機持有者值的作用，以及故障切換時互斥保證的邊界。
- 國外：[Redisson：Locks and synchronizers](https://redisson.pro/docs/data-and-services/locks-and-synchronizers/)：核對 `RLock` 只能由合法持有者釋放的約束，區分共享資源鍵與鎖持有者身份。

---

## [Q-4406] 常見限流演算法有哪些，各自原理是什麼？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-4406
- **考點聚焦**：時間窗、漏桶與令牌容量。固定窗按週期計數易在邊界突發，滑窗統計最近視窗更平滑；令牌桶按速率補令牌允許有限突發，漏桶以固定速率出隊，按是否允許突發與排隊選擇。

## 核心回答

常見限流演算法有四類：**固定視窗**統計每個固定時間段的請求數；**滑動視窗**持續統計最近一段時間；**漏桶**按較穩定的速率放行或輸出；**令牌桶**按固定速率補充令牌，請求消耗令牌，因此可在桶容量內允許短時突發。

選擇取決於希望約束什麼：粗粒度配額可用固定視窗，滾動時間段統計可用滑動視窗，下游要求平滑請求可用漏桶，平均速率受控且允許突發可用令牌桶。請求速率限制還應配合併發數、佇列長度和等待超時。

## 四種機制的邊界

固定視窗簡單、狀態少，但存在交界突刺：每分鐘100次，如果上一分鐘末尾100次、下一分鐘開頭100次，兩個視窗都合規，極短時間內卻透過200次。

滑動日誌保留請求時間戳，精確刪除視窗外記錄，統計較準但空間與請求量相關；分桶計數或前後視窗加權更省資源，但有粒度誤差。滑動視窗是限制整個觀察區間的總量，不要求每個小格都平均分配固定配額。

漏桶若以排隊整形實現，入口可以突發，但出口按設定間隔放行；佇列滿或等待超過預算就拒絕。它限制的不是任務實際執行耗時，因此仍要關注下游併發。

令牌桶以速率r積累令牌，最多存B個，每個請求按成本取令牌。空閒後可立即放過最多B個單位成本的突發，之後受補充速率約束；B不是另一個持續QPS閾值。

## 追問

- **多例項各限100是否全域性100？** 不是，需集中狀態、分配配額或容忍近似誤差；狀態檢查和扣減要原子化。
- **按什麼維度限？** 可按租戶、使用者、介面、下游或全域性組合，先明確公平性和容量邊界。
- **被限後怎麼處理？** 明確拒絕或有限排隊，並返回可理解的重試資訊；客戶端退避，避免立即重試形成更大流量。

## 參考資料

- 國內：[JavaGuide / Snailclimb：常見限流演算法](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/high-availability/limit-request.md)：參考四類演算法的比較，區分正文中按時間統計、平滑輸出與允許突發的限流目標。
- 國內：[doocs：如何限流？](https://github.com/doocs/advanced-java/blob/bf2f31459c1ae0b70f40c5a23104c98c1715cf50/docs/high-concurrency/how-to-limit-current.md)：視窗交界的反例說明一個固定視窗合規，並不代表任意連續時間段都受同樣約束。
- 國內：[Alibaba Sentinel：流量控制](https://sentinelguard.io/zh-cn/docs/flow-control.html)：QPS與在途併發的區分說明限速不能代替資源併發保護；勻速排隊對應平滑輸出。
- 國外：[Cloudflare：How we built rate limiting capable of scaling to millions of domains](https://blog.cloudflare.com/counting-things-a-lot-of-different-things/)：按上一視窗加權估算的示例說明低成本滑動計數為什麼仍是近似統計。
- 國外：[IETF：RFC3290 Appendix A](https://www.rfc-editor.org/rfc/rfc3290.html#appendix-A)：依據令牌積累速率與桶容量的定義，解釋正文中長期速率受限和短期突發額度的區別。

