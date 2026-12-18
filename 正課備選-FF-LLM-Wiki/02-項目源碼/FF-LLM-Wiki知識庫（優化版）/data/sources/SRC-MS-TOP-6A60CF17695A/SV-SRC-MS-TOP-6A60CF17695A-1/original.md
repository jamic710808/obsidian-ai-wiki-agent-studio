---
title: "軟體工程基礎｜容器、雲原生與工程交付"
category: "software"
topic: "容器、雲原生與工程交付"
questionCount: 7
source: "https://github.com/didilili/mianstack"
---

# 軟體工程基礎｜容器、雲原生與工程交付

本原件完整彙整面棧 MianStack「**軟體工程基礎 → 容器、雲原生與工程交付**」專題下全部 **7 篇已作答精華題解**（繁體中文版）。

---

## [Q-0111] 如何理解 CI/CD，它怎樣用於專案交付？

- **難度**：基礎 ｜ **題型**：概念解釋 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0111
- **考點聚焦**：構建驗證與自動交付鏈路。CI在提交後自動構建與測試，持續交付讓版本保持可釋出，持續部署再將透過約定檢查的版本自動上線；用一次提交串起這條交付鏈。

## 核心回答

`CI/CD` 是把程式碼變更持續地驗證、打包並交付到執行環境的一套工程流程。

**`CI`（持續整合）**強調頻繁整合程式碼，透過自動構建、靜態檢查和測試儘早發現問題。**持續交付（`Continuous Delivery`）**進一步把經過驗證的版本保持在可釋出狀態，生產釋出時機可以由團隊決定。**持續部署（`Continuous Deployment`）**則把滿足釋出條件的變更自動部署到生產環境，因此 `CD` 的具體含義需要結合上下文說明。

以 `Jenkins` + `Harbor` 交付一個後端服務為例：程式碼變更觸發 `Jenkins`，檢出確定的提交併安裝依賴，執行檢查和測試，構建映象並推送 `Harbor`，再部署同一映象到測試或生產環境，最後做健康與業務驗證。`Jenkins` 編排步驟，`Harbor` 儲存和分發映象，主機或容器平臺負責執行服務。

流水線的價值是讓交付可重複、失敗可定位、版本可追溯，並在釋出異常時有恢復辦法。它不只是定時跑一輪迴歸測試，也不等於執行一次遠端部署指令碼。

## 一次交付包含哪些環節

1. **觸發與檢出：** 根據提交、合併請求、標籤或人工觸發規則啟動，記錄程式碼提交、分支和構建編號，避免執行過程中取到另一份程式碼。
2. **準備與驗證：** 使用明確的執行環境和依賴版本，執行格式、型別、單元及必要整合檢查。檢查範圍按專案和變更風險配置，報告與失敗日誌保留到對應構建。
3. **構建與歸檔：** 生成可部署的軟體包或映象，關聯程式碼版本、構建編號和映象摘要。驗證後的製品繼續向後交付，而不是在每個環境重新構建一份無法對應的程式。
4. **環境部署：** 注入目標環境的配置，執行必要遷移並啟動新版本。測試環境驗證後，按專案釋出策略進入後續環境；部署許可權和憑據由平臺管理。
5. **釋出驗證與觀察：** 檢查例項就緒、關鍵介面和核心業務流程，並關注錯誤率、延遲等變化；異常時停止繼續放量或執行恢復。

獨立的檢查可以並行，存在前後依賴的步驟順序執行。例如測試和靜態檢查可以並行，但部署必須拿到構建產物，並滿足相應檢查要求。測試任務未執行、全部被跳過或報告未生成，也需要與真正透過區分。

## Jenkins、Harbor 和 Docker 各做什麼

`Jenkins` 是自動化執行與編排工具。可以把流水線寫成 `Jenkinsfile`，與應用程式碼一起版本管理，讓階段、觸發條件和失敗處理能夠複查。`Stage` 用來劃分構建、測試、部署等階段，`Step` 是階段中的具體動作；執行這些動作的機器仍需要相應工具和許可權。

`Dockerfile` 描述映象怎樣構建，映象包含應用及必要執行依賴，容器是映象執行後的例項。`Harbor` 接收並儲存構建出的映象，部署端再拉取執行。把映象推到 `Harbor`，只說明製品已可獲取，服務還沒有因此自動更新。

映象標籤預設可以被重新指向另一份內容。釋出記錄可以儲存可讀的版本標籤，同時用 `digest` 明確鎖定製品；`Harbor` 的標籤不可變規則也能限制覆蓋。這樣才容易確認測試驗證的映象與生產執行的映象是否相同。

應用配置和資料生命週期另外管理。生產憑據無需寫進映象，資料庫和上傳檔案也不應隨著替換應用容器而丟失。

## 怎樣判斷髮布成功，失敗後怎樣恢復

部署命令退出成功，只覆蓋了命令執行這一層。還需要檢查程序是否健康、依賴是否可達、目標版本是否生效，以及關鍵業務是否正常。例如 API 服務啟動了，但資料庫遷移未完成，仍可能無法處理請求。

釋出記錄應關聯程式碼提交、製品摘要、配置版本、目標環境和檢查結果。回退時重新部署已知可用的歷史製品及匹配配置，部署來源應明確到版本；使用一個不斷變化的 `latest` 無法可靠表達要回到哪一版。

程式碼回退不一定能撤銷資料庫結構變更、已傳送訊息或外部業務操作。因此遷移需要考慮新舊版本相容，必要時採用分步變更、補償或單獨的資料恢復方案。回滾後同樣檢查業務恢復情況。

## 追問：持續交付是否意味著每次提交都上線

不是。`CI` 可以在每次提交或合併請求上執行，交付流程還會決定哪些版本具備釋出條件、進入哪個環境以及何時釋出。持續交付的重點是讓釋出成為可重複執行的流程；持續部署才進一步自動完成生產釋出。

專案較小時，也可以從“自動檢查、構建制品、部署測試環境、驗證結果”這條短鏈路起步，再根據釋出頻率和風險增加所需能力，無需一開始就堆滿平臺和階段。

## 對應教程

- [《AI Agents 從零到一》：Docker 快速入門與 Dify 部署排障](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/8-Docker快速入门与Dify部署排障.md)：映象、容器、倉庫、資料卷以及 Dockerfile/Compose 的分工，幫助理解交付產物如何被儲存和執行；本文進一步補充 CI/CD 的編排、驗證和恢復流程。

## 參考資料

- 國內：[阿里雲：自動化的持續整合持續交付全流程](https://help.aliyun.com/zh/well-architected/application-integration)：依據持續整合、交付、部署和釋出觀察的區別，說明正文中各階段目標及生產釋出自動化程度的邊界。
- 國內：[騰訊雲 CODING：DevOps 快速開始](https://cloud.tencent.com/document/product/1726/97052)：檢出、單元測試、映象構建、製品推送與可選部署的示例，將程式碼到執行環境的鏈路具體串起來。
- 國內：[華為雲 CodeArts Deploy：如何回滾部署版本](https://support.huaweicloud.com/deployman_faq/deployman_faq_10198.html)：從歷史部署記錄選擇版本，以及 latest 構建來源的限制，說明回退為什麼需要明確製品版本。
- 國外：[Jenkins：Pipeline](https://www.jenkins.io/doc/book/pipeline/)：Jenkinsfile、Stage、Step 和流水線即程式碼的概念，解釋 Jenkins 如何編排與記錄交付過程。
- 國外：[Harbor：Tag Immutability Rules](https://goharbor.io/docs/main/working-with-projects/working-with-images/create-tag-immutability-rules/)：依據標籤可變、digest 和不可變規則，說明正文中釋出記錄需指向確定映象以保證測試與生產製品一致的原因。

---

## [Q-4328] 雲原生監控體系應覆蓋哪些層面，如何選擇搭建工具？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-4328
- **考點聚焦**：指標、追蹤、日誌與基礎設施。應用指標看請求錯誤與延遲，trace關聯依賴，日誌給故障證據；容器節點看資源和重啟，統一服務、例項、版本標籤與告警路由，讓告警可定位。

## 核心回答

在 Kubernetes 上，我會同時覆蓋**使用者請求、工作負載、宿主機和叢集控制面**。使用者請求的錯誤率、延遲和成功率告訴我業務有沒有受影響。Pod 的可用副本和重啟記錄告訴我工作負載發生了什麼，再對照容器的資源使用、節點容量和控制面指標縮小範圍。

指標可以從 `kube-prometheus` 這類現成元件組合起步：Prometheus 採集指標、計算告警規則，Grafana 展示，Alertmanager 負責告警分組和通知。接下來補應用的業務指標、集中日誌及關鍵呼叫鏈，讓值班人能從告警找到實際失敗的請求。

## 每層具體採什麼

| 要查什麼             | 採集來源與例子                                                                                                                              |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| 業務有沒有受影響     | 從閘道器和服務自身採集流量、錯誤率、P95 等響應延遲。關鍵業務加成功計數，如支付完成、訊息處理完成。叢集外的探測可以覆蓋入口和關鍵使用者路徑。    |
| 工作負載是否符合預期 | `kube-state-metrics` 根據 Kubernetes API 中的物件狀態提供 Deployment 可用副本、Pod 就緒條件、容器重啟次數等指標。                           |
| 容器為什麼慢或退出   | 從 kubelet 的 `/metrics/cadvisor` 等端點看容器的 CPU 使用和限流、記憶體和網路等指標。結合 Pod 事件與日誌判斷重啟和資源問題的關係。            |
| 宿主機還有多少餘量   | `node-exporter` 提供節點 CPU、記憶體、檔案系統和網絡卡等指標。先看問題是否集中在某臺節點，再檢查它上面的工作負載。                              |
| 控制面能否正常工作   | 關注 API Server 的錯誤率和請求延遲、排程積壓、etcd 的寫入延遲和健康狀態。託管叢集中實際能採到哪些端點和欄位，依雲平臺開放的能力及授權而定。 |

## 工具如何落地

公開的 `kube-prometheus` v0.17.0 配置給 kubelet、kube-state-metrics 和 node-exporter 分別定義了採集目標。接入業務時，再給應用暴露指標介面並配置 `ServiceMonitor`。核對它是否被 Prometheus 選中、是否匹配到正確的 Service 和埠，最後在採集目標頁看有沒有實際採到資料。容器的標準輸出可以交給 Fluent Bit 匯聚，關鍵下游呼叫的鏈路則可透過 OpenTelemetry Collector 送到鏈路儲存。用叢集、名稱空間、服務等穩定欄位把它們對起來，請求 ID 留在日誌和鏈路中。

單叢集、團隊能負責採集規則和資料保留時，標準元件組合足以起步。如果多叢集、保留期更長或需要跨叢集查詢，再評估分散式儲存或託管 Prometheus。具體比較訪問許可權、保留期和容量成本，也要把滾動釋出造成的時序更替、高基數標籤和採集間隔算進去。

## 怎樣確認監控確實起作用

用本機 Prometheus 拉取一個迴環服務。業務介面開始返回 503 後，3 次失敗進入業務計數器，採集指標仍是 `up=1`。讓指標端點也返回 503 後，下一次失敗採集才得到 `up=0`。所以業務錯誤和採集失敗應有各自的告警。實際排查可以先看入口錯誤，再檢查業務指標、Pod 就緒狀態和資源，最後沿關聯日誌或鏈路找到失敗的依賴。

## 參考資料

- 國內：[騰訊雲：K8s 指標採集](https://intl.cloud.tencent.com/zh/document/product/614/72797)：參考節點、容器執行與 Kubernetes 物件狀態由不同元件負責。
- 國內：[華為雲：使用 Prometheus 監控控制節點元件指標](https://support.huaweicloud.com/usermanual-cce/cce_10_0559.html)：參考按控制面元件選擇 API Server 請求、排程和 etcd 指標。
- 國內：[阿里雲：接入中心支援產品列表](https://help.aliyun.com/zh/arms/prometheus-monitoring/data-access-via-access-center)：參考叢集指標接入後再用 ServiceMonitor 或 PodMonitor 補業務指標的做法。
- 國內：[火山引擎雲原生團隊：火山引擎釋出新一代雲原生監控引擎 VMP](https://developer.volcengine.com/articles/7317077371561967643)：參考滾動釋出和擴縮容不斷產生新時序的容量問題。
- 國外：[Kubernetes：Observability](https://kubernetes.io/docs/concepts/cluster-administration/observability/)：核對 kubelet 指標端點、日誌採集和鏈路採集的分工。
- 國外：[Prometheus Operator：kube-prometheus v0.17.0](https://github.com/prometheus-operator/kube-prometheus/blob/v0.17.0/README.md)：參考叢集監控預配置、指標採集元件和規則展示等元件的組合。
- 國外：[Prometheus：Jobs and instances](https://prometheus.io/docs/concepts/jobs_instances/)：核對 `up` 表示指定採集目標最近一次抓取是否成功，解釋本機結果。

---

## [Q-8833] Docker 常用哪些命令，分別用於什麼操作？

- **難度**：基礎 ｜ **題型**：操作實踐 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-8833
- **考點聚焦**：映象、容器與診斷操作。說明構建、啟動、檢視和排障的常用命令及關鍵引數。

## 核心回答

`Docker` 常用命令可以沿著**準備映象、啟動容器、檢查執行結果**來記。映象是建立容器的模板，容器是具體例項。拉映象和構建映象還沒有啟動服務，`docker run` 才會用映象建立並啟動一個新容器。

| 場景           | 命令與作用                                                                                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 準備映象       | `docker pull <镜像:标签>` 從倉庫拉取映象，`docker image ls` 檢視本地映象。用 `docker build -t demo-web:1.0 .` 從當前目錄構建映象並打標籤，末尾的點表示構建上下文。 |
| 建立並啟動     | `docker run -d --name demo-web -p 127.0.0.1:8080:80 demo-web:1.0` 建立容器，在後臺執行並命名。這裡把本機的 8080 埠對映到容器的 80 埠。                         |
| 檢視狀態       | `docker ps` 列出執行中的容器，`docker ps -a` 也列出已停止的容器。可以檢查容器是否處於重啟或退出狀態，以及是否釋出了預期埠。                                      |
| 檢視日誌和配置 | `docker logs --tail 100 -f demo-web` 先看最近日誌，再跟蹤輸出；`docker inspect demo-web` 看狀態、埠釋出和掛載配置。                                              |
| 在容器內檢查   | `docker exec -it demo-web sh` 在已經執行的容器裡啟動互動式 shell，前提是映象內有 `sh`。也可以直接執行映象已有的檢查命令。                                          |
| 停止或再次啟動 | `docker stop demo-web` 停止容器，之後用 `docker start demo-web` 啟動同一個容器。需要清退例項時可用 `docker rm` 移除已停止的容器，該容器可寫層上的資料也隨之刪除。  |

## 服務訪問失敗時先用哪幾個

假設上表的 Web 映象已構建，並且其應用監聽容器的 80 埠。啟動後訪問本機 8080 失敗，先用 `docker ps -a` 確認是否啟動後就退出。再用 `docker logs --tail 100 demo-web` 看啟動報錯。容器如果仍在執行，可以用 `docker inspect` 核對實際釋出埠和掛載，再到容器內檢查程序或配置。“容器在執行”和“應用已經能夠響應”是兩項檢查。

一個專案有多個服務時，常用 `docker compose up -d` 按配置啟動，`docker compose ps` 看服務容器狀態，`docker compose logs --tail 100 <服务名>` 對準其中一個服務查日誌。

## 對應教程

- [Docker 快速入門與 Dify 部署排障](https://didilili.github.io/ai-agents-from-zero/#/8-Docker快速入门与Dify部署排障) §2.8–2.9、§6、§8 對照容器列表、執行日誌和 Dify 多服務診斷命令。

## 參考資料

- 國內：[JavaGuide：Docker 實戰](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/tools/docker/docker-in-action.md)：參考映象列表、容器狀態和查日誌的常用引數。
- 國內：[yeasy 等：Docker 從入門到實踐，啟動容器](https://docker-practice.github.io/zh-cn/container/run.html)：借鑑新建並啟動與啟動已停止容器的區分。
- 國內：[FreeMac：Docker 常用命令](https://freemac.cn/blog/docker-cli-commands-guide)：參考構建上下文、埠對映和分階段檢查的例子。
- 國內：[阿里雲：部署並使用 Docker](https://help.aliyun.com/zh/document_detail/2842585.html)：參考先拉取映象、再檢視映象與容器的操作順序。
- 國外：[Docker：docker container run](https://docs.docker.com/reference/cli/docker/container/run/)：核對新建容器和埠釋出、後臺執行、命名等引數。
- 國外：[Docker：docker container logs](https://docs.docker.com/reference/cli/docker/container/logs/)：核對檢視末尾日誌和繼續跟蹤輸出的選項。
- 國外：[Docker：docker container exec](https://docs.docker.com/reference/cli/docker/container/exec/)：核對容器需處於執行中、互動式終端以及要執行的命令必須存在。

---

## [Q-0741] CI/CD 流水線如何部署服務並設定質量門禁？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0741
- **考點聚焦**：自動驗收與部署回滾。程式碼入庫後構建、測試和掃描，產物版本化再部署；關鍵驗收失敗阻斷，灰度監測異常則回滾並保日誌。

## 核心回答

我會在**合併前、進生產前、灰度擴量前**設三道門禁。合併前看構建、測試和程式碼檢查。合併後固定提交構建映象，用映象摘要鎖定產物，預發驗證和生產部署都用這一份。預發確認關鍵業務、依賴和資料庫相容性後，才給新版本少量線上流量。灰度期間和同一時間的穩定版本對比，指標達標才逐步放量，明確退化就切回穩定版，樣本不足則停在當前階段。

配置門禁時要明確用什麼證據、怎樣算透過，以及失敗後流水線停在哪裡。檢查任務跑完之後，由規則根據結果決定能否繼續。

## 每道門禁需要哪些證據？

| 卡點       | 透過條件舉例                                                                                           | 未透過時的動作                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| 合併到主幹 | 必需測試和程式碼檢查的報告對應當前待合併程式碼，訂單關鍵用例透過，新增阻斷級問題為 0。                     | 保持合併受阻，保留失敗用例和報告。必需檢查沒跑、異常結束或報告缺失時同樣不放行。     |
| 映象進生產 | 預發使用目標映象摘要，完成依賴和遷移相容性檢查，並走通一次測試訂單的建立與查詢。                       | 停止生產部署，定位是產物、配置還是資料變更問題。                                     |
| 灰度擴量   | 穩定版和新版本的觀察視窗與請求型別可比，達到樣本量要求，關鍵介面的錯誤率、延遲和業務成功率在允許範圍。 | 明確退化時停止放量並切回穩定版。監控採集異常或樣本不足時先暫停，繼續觀察或人工判斷。 |

## 一次灰度怎樣決定繼續還是回退？

假設新版本先接 5% 的訂單流量。示例規則要求至少觀察 10 分鐘，且兩組各有 1,000 次同類請求。新版本 `5xx` 比例最多比穩定版高 0.5 個百分點，`P95` 延遲和下單成功率也得滿足各自預設標準。這些數值是示例，實際按流量、歷史波動和業務影響設門檻。就緒探測或核心業務驗證明確失敗時可以立即停止，無需等到樣本量達標。

- 若穩定版 `10 / 2,000 = 0.5%`，新版本 `40 / 2,000 = 2%`，同一視窗內差了 1.5 個百分點，停止放量並切回穩定版本。
- 若新版本只收到 30 次請求且沒有報錯，繼續保留少量流量，等證據足以判斷再決定。
- 若視窗、流量和各指標均滿足門檻，再進入下一檔灰度，每一步重新評估。

每次釋出記錄提交號、映象摘要、環境配置版本、檢查報告及灰度判定依據。切回時恢復已驗證的製品和對應配置，再複測下單鏈路。資料庫變更要保證舊版本在回退視窗內仍能讀寫，涉及資料修復時另按資料恢復步驟處理。

## 對應教程

- [Docker 快速入門與 Dify 部署排障](https://didilili.github.io/ai-agents-from-zero/#/8-Docker快速入门与Dify部署排障) §4、§6、§7 介紹映象、資料持久化及升級後的驗證，可對照本文的預發驗收和回退邊界。

## 參考資料

- 國內：[騰訊雲 CODING：設定保護分支](https://cloud.tencent.com/document/product/1726/97018)：參考將持續整合狀態繫結到合併許可權的做法，明確第一道門禁的攔截位置。
- 國內：[阿里云云效：如何快速實現持續交付](https://help.aliyun.com/zh/yunxiao/use-cases/how-to-achieve-continuous-delivery-quickly)：根據質量紅線阻斷下一階段的實踐設計檢測閾值、報告留存和失敗去向。
- 國內：[華為雲 CodeArts：配置準出條件並對程式碼檢查結果進行校驗](https://support.huaweicloud.com/intl/zh-cn/bestpractice-pipeline/pipeline_practice_0003.html)：用規則讀取檢查任務的輸出再決定是否進入下一階段，說明檢查執行和門禁判定的區別。
- 國內：[美團技術團隊：外賣客戶端容器化架構的演進](https://tech.meituan.com/2020/09/30/Waimai-Mobile-Architecture-Evolution.html)：參考其中灰度期按時間視窗觀察關鍵指標及停止灰度和回退的做法。
- 國外：[Docker：Image digests](https://docs.docker.com/dhi/explore/security-concepts/digests/)：依據映象摘要固定內容的機制，說明怎樣讓預發與生產使用同一製品。
- 國外：[Google SRE Workbook：Canarying Releases](https://sre.google/workbook/canarying-releases/)：參考可比的穩定版本、灰度觀察視窗和流量代表性，設計按樣本量和指標共同判斷的例子。
- 國外：[Argo Rollouts：Analysis and Progressive Delivery](https://argo-rollouts.readthedocs.io/en/stable/features/analysis/)：依據分析結果對暫停、放量和失敗處理的不同影響，說明證據不足應保留待判斷狀態。

---

## [Q-12273] Kubernetes 有哪些核心元件，它們如何協作？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-12273
- **考點聚焦**：控制平面與工作節點。沿期望狀態提交、排程和容器執行說明各元件職責，結合控制迴圈和狀態儲存理解叢集工作。

## 核心回答

**Kubernetes 的元件圍繞 API 物件裡的期望狀態協作。** 控制平面裡，`kube-apiserver` 提供統一的 API 入口，將叢集物件持久化到 `etcd`。`kube-controller-manager` 執行多個控制器，把實際狀態往期望狀態推進。`kube-scheduler` 為還未繫結節點的 Pod 選擇節點。節點上的 `kubelet` 負責執行分配給本節點的 Pod，透過容器執行時拉取映象、管理容器，並向 API 上報狀態。

用一句話記分工：**API 記錄目標和狀態，控制器補齊物件，排程器分配節點，kubelet 在節點上把 Pod 跑起來。**

## 部署兩個副本時，元件怎樣接力？

假設提交一個 Deployment，期望執行兩個 Web 例項。

| 步驟         | 元件和動作                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------- |
| 接收宣告     | 客戶端向 API server 提交 `replicas: 2` 及 Pod 模板。請求透過認證、授權和准入後，API server 儲存 Deployment。        |
| 建立所需物件 | Deployment 控制器協調 ReplicaSet，ReplicaSet 控制器發現副本不足，建立 Pod 物件。這些控制器透過 API 觀察和更新狀態。 |
| 選擇節點     | 排程器發現尚未繫結的 Pod，按資源和約束過濾、評分，並經 API 寫入繫結結果。若沒有合適節點，Pod 可以繼續等候。         |
| 啟動並上報   | 被選節點的 kubelet 從 API 看到分配給它的 Pod，呼叫支援 CRI 的執行時拉映象、啟動容器，並上報 Pod 狀態。              |

如果另建一個 Service 管理訪問入口，通常由 EndpointSlice 控制器維護符合條件的後端資訊，`kube-proxy` 或等價的 Service 實現使用 Service 和 EndpointSlice 配置轉發。這個步驟負責把流量送到後端，容器的建立和健康檢查仍由節點相關元件負責。

## Pod 還沒就緒時，先看哪裡？

先看 Pod 是否已經繫結節點。沒有節點且事件是 `FailedScheduling`，優先核對資源請求、節點約束、汙點和容忍。已經繫結節點，情況就不同了。若狀態為 `ImagePullBackOff`，沿 kubelet 和容器執行時查映象地址、拉取憑據與映象倉庫連通性。如果容器已執行但接不到 Service 流量，則檢視就緒條件、Service 選擇器和 EndpointSlice，再看轉發。這樣能沿著狀態變化找到卡住的元件。

## 參考資料

- 國內：[華為雲：Kubernetes 開源知識](https://support.huaweicloud.com/intl/zh-cn/basics-cce/cce-basics-pdf.pdf#page=18)：參考 API server 的訪問控制環節及控制器、排程器、kubelet 如何透過 API 交換狀態。
- 國內：[騰訊雲開發者社群：Kubernetes 工作原理概述](https://cloud.tencent.com/developer/article/2363154)：參考將提交應用、建立 Pod 和節點分配串到一次部署中的講解。
- 國內：[清華大學出版社：《再也不踩坑的 Kubernetes 實戰指南》試讀](https://www.tup.tsinghua.edu.cn/upload/books/yz/084076-01.pdf#page=10)：參考排程繫結與節點執行的先後關係。
- 國內：[觀測雲：Kubernetes 架構、控制平面與節點故障排查](https://www.guance.com/learn/articles/kubernetes-architecture-ko?lang=zh-CN)：參考不同元件異常應觀察哪些事件和狀態。
- 國外：[Kubernetes：Core Components](https://kubernetes.io/docs/concepts/overview/components/)：核對核心元件及 kube-proxy 可選的邊界。
- 國外：[Kubernetes：Deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/)：核對 Deployment、ReplicaSet 與 Pod 的控制層次。
- 國外：[Kubernetes：Virtual IPs and Service Proxies](https://kubernetes.io/docs/reference/networking/virtual-ips/)：核對 Service 轉發與 EndpointSlice 之間的依賴。

---

## [Q-0581] Docker Container 的基本機制是什麼？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0581
- **考點聚焦**：核心共享與資源隔離。容器共享宿主核心，以 namespace 隔離檢視、cgroup 控資源，映象提供檔案系統；不是每容器自帶完整虛擬機器。

## 核心回答

`Docker` 的 Linux 容器是在共享核心上執行的一組程序。**`namespace` 管程序能看到的系統檢視，`cgroup` 管程序能用的資源，映象層提供程序看到的應用檔案和依賴。** 普通虛擬機器需要啟動自己的核心，Linux 容器共享承載它的 Linux 核心。

| 機制               | 執行時做什麼                                                                                                                                                               |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `namespace`        | 給程序提供分開的檢視。例如 `PID namespace` 讓容器裡的程序使用獨立的程序編號，`network namespace` 隔開網路介面和路由，`mount namespace` 隔開檔案系統掛載檢視。              |
| `cgroup`           | 把容器程序歸組，記錄資源用量，並按設定限制 CPU 和記憶體等資源。容器是否有某項上限，要看執行配置。                                                                            |
| 映象與容器檔案系統 | 多個容器可以複用只讀映象層。執行時通常給每個容器加一層私有可寫層，例如使用 `OverlayFS`。普通寫入存在這一層，刪除容器時會一起刪除；需要獨立儲存的資料可以寫到掛載的資料卷。 |

## 同一個映象起兩個容器會怎樣

以兩個執行同一服務的容器為例。它們可以共享底層映象檔案，各自儲存修改過的配置。使用獨立網路名稱空間時，兩個服務可以同時監聽各自容器裡的 `8080` 埠。要讓宿主機上的客戶端訪問兩者，可以將兩個容器埠分別釋出到宿主機的不同埠。

同一個服務從容器內看和從宿主機看，程序號也可能不同。容器初始程序在自己的 `PID namespace` 裡是第 1 號程序，宿主機能用宿主機的程序號看到它。限制其中一個容器的記憶體，則由核心對該容器程序組執行，與它的程序號和檔案檢視是分開的。

如果在 macOS 上用 `Docker Desktop` 跑 Linux 容器，承載這些容器的是一個 Linux 虛擬機器。容器共享的是虛擬機器裡的 Linux 核心。

## 對應教程

- [Docker 快速入門與 Dify 部署排障](https://didilili.github.io/ai-agents-from-zero/#/8-Docker快速入门与Dify部署排障) §1.2–1.5、§4.1–4.3 用虛擬機器對照、容器埠和資料卷說明同一映象如何執行多個隔離例項。

## 參考資料

- 國內：[JavaGuide：Docker 入門介紹](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/tools/docker/docker-intro.md)：借鑑容器共享核心、分發映象及複用公共檔案的說明。
- 國內：[yeasy 等：Docker 從入門到實踐，控制組](https://docker-practice.github.io/zh-cn/underly/cgroups.html)：參考控制組的資源統計和限額，解釋容器程序怎樣共享宿主資源。
- 國內：[jinjunzhu：容器中的隔離與限制](https://cloud.tencent.com/developer/article/1683410)：參考程序、網路和掛載名稱空間的例子，區分檢視與資源配額的職責。
- 國內：[vitovzhong：Docker 底層原理淺析](https://cloud.tencent.com/developer/article/1742494)：借鑑聯合檔案系統的上下層示例，說明同一映象啟動的容器為何可以分別寫入。
- 國外：[Linux man-pages：namespaces(7)](https://man7.org/linux/man-pages/man7/namespaces.7.html)：核對名稱空間虛擬化的物件和不同名稱空間的隔離範圍。
- 國外：[Docker：Resource constraints](https://docs.docker.com/engine/containers/resource_constraints/)：核對 CPU、記憶體限制的設定及預設資源行為。
- 國外：[Docker：Storage drivers](https://docs.docker.com/engine/storage/drivers/)：核對映象只讀層、容器可寫層、刪除容器和資料卷的邊界。

---

## [Q-1155] 是否寫過 Dockerfile，內部指令做什麼？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1155
- **考點聚焦**：映象分層與啟動命令。FROM 選基映象，COPY放檔案，RUN構建，CMD/ENTRYPOINT定義啟動，分層快取與多階段減少映象體積。

## 核心回答

**我會按映象構建和容器啟動兩段來講。** `FROM` 選基礎映象並開始一個構建階段，`WORKDIR` 設工作目錄，`COPY` 複製構建輸入，`RUN` 在構建階段編譯或安裝。映象做完後，容器啟動用 `ENTRYPOINT` 指定程式，`CMD` 給預設命令或引數。多階段構建可以在有編譯器的映象裡產出檔案，再把執行所需的檔案拷到最終映象。

## 一個 Java 程式如何構建和啟動？

下面是一個最小命令列示例。把這段程式碼儲存為 `Main.java`，和下方的 `Dockerfile` 放在同一目錄。

```java
public class Main {
    public static void main(String[] args) {
        System.out.printf("argument=%s mode=%s%n", args[0], System.getenv("APP_MODE"));
    }
}
```

```dockerfile
FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /src
COPY Main.java .
RUN javac -d /out Main.java

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=build /out/ /app/
ENV APP_MODE=prod
USER 10001
ENTRYPOINT ["java", "-cp", "/app", "Main"]
CMD ["hello"]
```

用 `docker build -t demo .` 構建映象。用 Docker Engine 29.5.3 實際構建後，執行 `docker run --rm demo` 得到引數 `hello`、模式 `prod`。執行 `docker run --rm -e APP_MODE=test demo bye` 得到引數 `bye`、模式 `test`。兩次啟動的程式都是 `java -cp /app Main`。容器內預設使用者的 UID 是 10001，執行階段沒有從構建階段帶入原始碼和 `javac`。

## 還有哪些容易混淆？

- `ARG` 是 Dockerfile 指定作用域內的構建引數，可以用 `--build-arg` 傳入。`ENV` 寫入映象配置，後續構建步驟可用，啟動時也有預設值，可用 `-e` 覆蓋。構建機密應使用專門的 secret 掛載。
- `EXPOSE 8080` 記錄映象預期服務埠。程式仍要實際監聽，宿主埠對映由執行時顯式配置，例如 `-p 127.0.0.1:8080:8080`。
- `ENTRYPOINT` 與 `CMD` 同寫時可使用 JSON 陣列形式，讓預設引數和命令列覆蓋規則清楚。需要把某條命令放在容器啟動時執行，就使用啟動配置，放進 `RUN` 只會讓它在構建時執行。
- 專案有依賴鎖檔案時，可以先複製依賴描述和鎖檔案並安裝，再複製業務原始碼。`.dockerignore` 限制送入構建上下文的檔案，減少無關內容影響構建。

## 參考資料

- 國內：[華為雲 · 編寫高效的 Dockerfile](https://support.huaweicloud.com/intl/zh-cn/bestpractice-swr/swr_bestpractice_0002.html)：參考構建上下文、分層快取和容器入口的工程用法。
- 國內：[阿里雲開發者社群 · Docker Dockerfile](https://developer.aliyun.com/article/1794743)：核對工作目錄、檔案複製和埠宣告。
- 國內：[騰訊雲開發者社群 · Docker 是怎麼實現的](https://developer.cloud.tencent.com/article/2159919?from=15425&frompage=seopage)：參考前端製品從構建階段複製進執行映象的例子。
- 國內：[騰訊雲開發者社群 · 翻新篇：Dockerfile](https://developer.cloud.tencent.com/article/2011727?from=15425&frompage=seopage)：參考減少構建上下文和分離 Go 編譯階段的例子。
- 國外：[Docker · Dockerfile reference](https://docs.docker.com/reference/dockerfile/)：核對 exec 形式的入口與預設引數，以及 USER 的語義。
- 國外：[Docker · Multi-stage builds](https://docs.docker.com/build/building/multi-stage/)：核對階段別名與跨階段只複製指定產物的行為。

