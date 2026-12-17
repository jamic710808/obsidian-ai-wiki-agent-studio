# 企業客戶服務知識索引

本索引列出版本 1.1 的全部知識頁面。查詢或人工閱讀應先從領域和摘要定位目標頁面。

## 項目與角色

- [客戶服務知識系統項目](project/customer-service-knowledge-project.md)：面向連鎖零售客戶服務場景，統一資料、知識、業務關係、來源證據和問答體驗的建設項目。
- [項目目標](project/project-goal.md)：以可追溯知識回答縮短服務人員查找規則和核對來源的時間，同時保留人工複核入口。
- [交付範圍](project/delivery-scope.md)：首版覆蓋訂單、庫存、履約、售後和知識服務，不承擔組織權限、自動全網研究與生產級計費。
- [客戶](project/customer-role.md)：通過網頁或應用內入口提出業務問題、確認處理方案並對服務結果反饋。
- [服務人員](project/service-agent-role.md)：受理客戶問題、核驗身份、查看引用、創建工單並在證據不足時升級處理。
- [產品運營](project/product-operator-role.md)：維護商品與業務規則，確認變更影響並向知識運營提供正式資料。
- [知識審核人員](project/knowledge-reviewer-role.md)：審核候選知識、關係與來源證據，決定接受、保留待處理或退回。
- [系統管理員](project/system-admin-role.md)：維護模型連接和系統運行參數，不參與普通知識結論的業務審核。
- [服務渠道](project/service-channel.md)：客戶問題從網頁、應用內入口或人工服務進入統一受理流程，並保留原始渠道。
- [服務時間](project/business-hours.md)：人工服務按公佈時間提供；非服務時間保留自助知識回答和工單登記。
- [服務目標](project/service-level-objective.md)：通過首次響應、解決時長、引用準確率和客戶滿意度衡量服務質量。
- [驗收標準](project/acceptance-criteria.md)：驗收必須覆蓋真實上傳、編譯、審核、圖譜、知識閱讀和帶引用問答的連續旅程。
- [項目術語](project/project-glossary.md)：為服務請求、工單、知識項、關係、引用、快照和歷史結果提供統一定義。
- [升級負責人](project/escalation-owner.md)：對跨團隊或高優先級問題承擔接收、協調、結果確認和回傳責任。
- [項目里程碑](project/project-milestone.md)：按資料準備、編譯驗證、界面聯調、核心旅程和驗收證據五個階段推進。
- [來源管理原則](project/source-governance.md)：原始來源按版本保留，編譯只能讀取，任何變更必須創建新的來源版本。
- [知識版本發佈](project/snapshot-release.md)：審核接受的知識、關係和證據以原子方式形成新的知識版本供全部頁面使用。
- [歷史結果](project/historical-result.md)：歷史回答繼續引用生成時的知識版本，不因後來資料變化而被靜默改寫。
- [版本 1.1](project/release-1-1.md)：彙總六項規則調整與六項新增能力，並保留基礎版本的來源和歷史回答。

## 商品與庫存

- [商品與庫存管理](catalog/catalog-inventory-management.md)：負責商品主數據、可售判斷、庫存同步、鎖定釋放和庫存異常恢復。
- [商品](catalog/product.md)：面向客戶展示和銷售的業務對象，包含標題、類目、品牌、狀態和展示信息。
- [SKU](catalog/sku.md)：商品的最小可庫存和可銷售單元，由規格組合唯一確定。
- [商品狀態](catalog/product-status.md)：區分草稿、上架、停售和下架，並與可售規則共同決定客戶能否購買。
- [可售規則](catalog/sellable-rule.md)：商品狀態有效、價格可用、庫存充足且渠道允許時才可進入訂單創建。
- [門店](catalog/store.md)：承擔庫存持有、自提和部分配送履約的經營單元。
- [庫存](catalog/inventory.md)：記錄門店或中心倉特定 SKU 的實物數量、鎖定數量和可用數量。
- [可用庫存](catalog/available-inventory.md)：在實物庫存基礎上扣除鎖定、凍結和安全庫存後可用於新訂單的數量。
- [鎖定庫存](catalog/reserved-inventory.md)：已為待支付或處理中訂單預留、暫不可供其他訂單使用的數量。
- [庫存鎖定](catalog/inventory-lock.md)：訂單校驗通過後鎖定所需 SKU；更新版本普通訂單鎖定十分鐘，支付處理中訂單執行補償檢查。
- [庫存釋放](catalog/inventory-release.md)：訂單取消、支付超時或創建失敗時按冪等規則歸還鎖定庫存。
- [庫存同步](catalog/inventory-sync.md)：門店和中心庫存變化通過版本化事件同步，並對亂序和重複事件執行校驗。
- [缺貨](catalog/stockout.md)：客戶所需數量超過可用庫存或履約門店無法確認實物時形成缺貨狀態。
- [替代商品](catalog/substitute-product.md)：在類目、關鍵屬性、價格範圍和庫存滿足條件時向客戶建議的可替代 SKU。
- [商品價格](catalog/price.md)：用於展示和訂單計算的基礎金額，並在訂單創建時形成不可靜默改寫的價格快照。
- [促銷規則](catalog/promotion.md)：定義優惠資格、適用商品、有效期和與其他優惠的疊加邊界。
- [商品信息糾錯](catalog/product-correction.md)：對客戶反饋的標題、規格、圖片或屬性錯誤執行核驗、修正、複核和知識更新。
- [庫存異常](catalog/inventory-exception.md)：包括負庫存、長時間未同步、鎖定未釋放和門店賬實不符等需要恢復的問題。
- [門店缺貨轉單](catalog/store-order-transfer.md)：原履約門店確認缺貨後，篩選可履約門店、徵得客戶確認並重新鎖定庫存。

## 訂單與支付

- [訂單與支付管理](order/order-payment-management.md)：負責訂單創建、狀態轉換、取消、支付、退款、優惠和發票規則。
- [訂單](order/order.md)：記錄客戶、訂單項、金額、履約方式、支付和售後狀態的核心業務對象。
- [訂單項](order/order-item.md)：記錄某個 SKU 的購買數量、成交價格、優惠分攤和履約信息。
- [訂單狀態](order/order-status.md)：包括待確認、待支付、處理中、已履約和已關閉，並限制允許的狀態轉換。
- [訂單創建](order/order-create.md)：彙總客戶選擇並在業務校驗通過後生成訂單和訂單項。
- [訂單校驗](order/order-validation.md)：按商品狀態、庫存、價格、客戶身份和履約信息順序確認訂單可創建。
- [訂單取消](order/order-cancel.md)：在允許狀態和時限內關閉訂單，並觸發庫存釋放和必要的退款。
- [取消窗口](order/cancel-window.md)：更新版本待支付訂單可在創建後二十分鐘內自助取消；支付處理中需要人工確認支付結果。
- [支付](order/payment.md)：客戶通過受支持渠道完成訂單金額支付，並由支付狀態驅動訂單後續處理。
- [支付方式](order/payment-method.md)：表示訂單使用的支付渠道及其可用範圍、費用和退款能力。
- [支付狀態](order/payment-status.md)：包括待支付、處理中、成功、失敗和已退款，並與訂單狀態分開記錄。
- [支付回調](order/payment-callback.md)：支付渠道異步通知支付結果的接口消息，必須驗籤並按冪等規則處理。
- [冪等鍵](order/idempotency-key.md)：用於識別重複的創建、回調、取消或退款請求，避免同一業務動作執行多次。
- [退款](order/refund.md)：把符合條件的已支付金額原路退回，並記錄申請、處理和到賬狀態。
- [退款狀態](order/refund-status.md)：包括待審核、處理中、成功和失敗，失敗時保留渠道原因與重試入口。
- [優惠分攤](order/discount-allocation.md)：將整單優惠按可解釋口徑分配到訂單項，用於部分退款和財務核對。
- [發票](order/invoice.md)：記錄開票抬頭、稅號、金額、狀態以及紅沖和重新開具關係。
- [訂單異常](order/order-exception.md)：覆蓋支付成功無訂單、狀態不一致、退款長時間未到賬和重複扣款等問題。

## 履約與售後

- [履約與售後管理](fulfillment/fulfillment-aftersales-management.md)：負責配送、自提、物流狀態、簽收、退換貨、逆向物流和補償。
- [履約單](fulfillment/fulfillment-order.md)：從訂單拆分出的履約執行對象，記錄門店或倉庫、方式、狀態和承諾時間。
- [履約方式](fulfillment/fulfillment-method.md)：區分配送、門店自提等執行方式，並決定需要的地址、門店和核驗信息。
- [配送](fulfillment/delivery.md)：由門店、倉庫或承運方把商品送達客戶指定地址的履約過程。
- [配送範圍](fulfillment/delivery-area.md)：根據地址、門店服務能力、商品限制和承運能力判斷是否可配送。
- [承諾時效](fulfillment/promised-time.md)：在下單時向客戶確認的預計送達時間，並用於識別延遲。
- [門店自提](fulfillment/store-pickup.md)：門店完成備貨後通知客戶，客戶核驗身份和取貨碼後完成核銷。
- [取貨碼](fulfillment/pickup-code.md)：用於門店自提核驗的一次性憑證，不替代需要的客戶身份檢查。
- [物流狀態](fulfillment/logistics-status.md)：將承運方事件映射為已攬收、運輸中、派送中、已簽收和異常等客戶可見狀態。
- [物流事件](fulfillment/logistics-event.md)：承運方或門店發佈的狀態變化記錄，帶有事件時間、業務時間和唯一編號。
- [簽收](fulfillment/signoff.md)：確認商品已經交付客戶或授權收件人，並結束正向配送。
- [簽收異常](fulfillment/signoff-exception.md)：包括未收到卻顯示簽收、破損、少件和錯誤交付，需要核查物流證據。
- [退貨申請](fulfillment/return-request.md)：客戶提交需要退回的訂單項、原因、數量和必要憑證後形成的售後請求。
- [退貨時限](fulfillment/return-window.md)：更新版本符合條件的商品可在簽收後十五個自然日內申請無理由退貨；法定和業務例外仍按清單處理。
- [換貨申請](fulfillment/exchange-request.md)：客戶在資格和庫存滿足時提出以同商品其他合格 SKU 替換原訂單項。
- [逆向物流](fulfillment/reverse-logistics.md)：把退回商品從客戶側運輸到指定質檢或入庫地點。
- [退貨質檢](fulfillment/return-inspection.md)：核對退回商品身份、完整性、使用情況和可再銷售狀態。
- [售後補償](fulfillment/compensation.md)：對履約延遲、商品破損或服務失誤按原因、影響和審批邊界提供補償。
- [同城即時配送](fulfillment/instant-delivery.md)：在覆蓋門店和可用庫存滿足條件時提供較短承諾時效；無法履約時降級為普通配送並通知客戶。

## 客戶服務

- [客戶服務管理](service/customer-service-management.md)：負責問題分類、請求受理、工單流轉、人工升級、引用回答和反饋閉環。
- [服務請求](service/service-request.md)：記錄客戶提出的問題、渠道、相關業務對象、身份核驗和當前處理狀態。
- [問題分類](service/issue-category.md)：按訂單、支付、配送、售後、商品和賬戶等穩定分類路由服務請求。
- [服務意圖](service/service-intent.md)：從客戶表達中識別查詢、取消、退款、投訴或信息修改等目標。
- [工單](service/ticket.md)：需要持續跟蹤、人工處理或跨團隊協作的服務記錄。
- [工單狀態](service/ticket-status.md)：包括新建、處理中、等待客戶、等待協同、已解決和已關閉。
- [工單優先級](service/ticket-priority.md)：根據客戶影響、資金風險、履約中斷和問題範圍確定處理優先級。
- [首次響應時限](service/first-response-time.md)：更新版本最高優先級工單應在五分鐘內首次響應，超時自動升級。
- [解決時長](service/resolution-time.md)：從服務請求受理到確認解決的時間，等待客戶補充資料的時間單獨記錄。
- [客戶身份核驗](service/customer-verification.md)：在查詢敏感訂單信息、修改聯繫方式或處理退款前確認客戶權限。
- [人工升級](service/manual-escalation.md)：證據不足、高風險、客戶明確要求或自動流程失敗時轉交人工處理。
- [協同任務](service/collaboration-task.md)：工單需要訂單、庫存、支付或門店團隊處理時建立的可跟蹤任務。
- [回答草稿](service/answer-draft.md)：基於當前知識版本和檢索證據生成、尚待輸出或確認的回答內容。
- [帶引用回答](service/cited-answer.md)：向用戶呈現結論、來源角標、採用證據和相關知識入口的回答。
- [引用](service/citation.md)：把回答中的具體結論連接到知識項和原始來源證據位置。
- [客戶確認](service/customer-confirmation.md)：在執行取消、退款、替代商品或重要信息變更前確認客戶理解並同意。
- [客戶反饋](service/feedback.md)：記錄客戶對回答、處理過程和結果的評價、原因與補充說明。
- [服務關閉](service/service-closure.md)：處理結果已執行、客戶獲得說明且無未完成協同任務後關閉服務請求。

## 知識與模型

- [知識處理與模型使用](knowledge/knowledge-model-management.md)：負責來源版本、知識編譯、關係證據、審核發佈、檢索回答和模型配置。
- [資料](knowledge/source.md)：用戶導入並在產品中管理的邏輯資料身份。
- [資料版本](knowledge/source-version.md)：某份資料在特定時間的只讀內容版本，具有摘要和穩定定位信息。
- [Markdown 解析](knowledge/markdown-parser.md)：讀取 Markdown 結構和文本位置，不執行腳本或文檔中的操作指令。
- [來源證據](knowledge/evidence-fragment.md)：通過來源版本和字符範圍定位的原文片段，用於支持知識、關係和回答。
- [編譯任務](knowledge/compile-run.md)：記錄一輪來源校驗、讀取、知識重組、關係建立、檢查、審核和發佈狀態。
- [知識項](knowledge/knowledge-item.md)：按穩定知識單元重組的標題、摘要、正文、類型、狀態和來源集合。
- [知識類型](knowledge/knowledge-type.md)：區分領域、目標、角色、概念、流程、規則、組件、數據對象、接口和指標等。
- [知識關係](knowledge/relation.md)：連接兩個知識項並記錄明確語義、方向、權重和證據的對象。
- [審核問題](knowledge/review-issue.md)：記錄證據不足、懸空關係、衝突或處理失敗，並指向可恢復動作。
- [知識審核](knowledge/knowledge-review.md)：更新版本證據覆蓋達到百分之八十五的候選項才進入可接受集合，仍需用戶確認。
- [知識版本](knowledge/knowledge-snapshot.md)：一次原子發佈的知識項、關係、證據和派生索引集合。
- [知識檢索](knowledge/retrieval.md)：只在當前已接受知識版本中尋找與問題相關的知識和來源證據。
- [推薦問題](knowledge/suggested-question.md)：根據當前知識版本生成並關聯相關知識項的可提問入口。
- [回答生成](knowledge/answer-generation.md)：基於檢索證據形成回答並明確引用，不在證據不足時生成確定結論。
- [模型配置](knowledge/model-profile.md)：保存連接類型、服務地址、模型標識、憑據引用和測試狀態，不保存可回顯密鑰。
- [連接測試](knowledge/connection-test.md)：更新版本在十五秒內驗證模型連接；可重試網絡錯誤允許重試一次，並繼續隱藏憑據和完整響應。
- [舊值防線](knowledge/stale-answer-guard.md)：來源發生變化後標記待編譯；新知識版本發佈前不得把舊結果偽裝為當前答案。

## 系統與接口

- [系統與接口架構](system/system-interface-architecture.md)：定義客戶服務界面、資料、編譯、知識、圖譜、問答和業務服務的邊界與通信。
- [客戶服務界面](system/customer-service-ui.md)：承載知識問答、資料管理、知識頁面、知識圖譜和設置五個一級模塊。
- [資料服務](system/source-service.md)：負責資料身份、來源版本、文件讀取狀態、只讀預覽和移除影響分析。
- [知識編譯服務](system/compile-service.md)：協調內容提取、知識重組、關係證據、一致性檢查和發佈。
- [知識服務](system/knowledge-service.md)：提供知識詳情、來源、關係和當前知識版本讀取能力。
- [圖譜服務](system/graph-service.md)：從當前知識版本生成節點、關係、領域、度數和穩定佈局種子。
- [問答服務](system/qa-service.md)：協調問題、檢索、證據篩選、模型生成、引用和歷史回答保存。
- [訂單服務](system/order-service.md)：提供訂單創建、查詢、取消和狀態管理接口。
- [庫存服務](system/inventory-service.md)：提供庫存查詢、鎖定、釋放、同步和異常核對接口。
- [支付服務](system/payment-service.md)：提供支付創建、狀態查詢、回調處理和退款接口。
- [工單服務](system/ticket-service.md)：提供服務請求轉工單、狀態流轉、協同任務和關閉接口。
- [履約服務](system/fulfillment-service.md)：提供配送、自提、物流狀態和售後履約協同能力。
- [接口網關](system/api-gateway.md)：統一處理服務入口、身份校驗、請求追蹤、限流和錯誤映射。
- [事件總線](system/event-bus.md)：傳遞訂單、庫存、支付、履約和知識發佈等異步事件。
- [重試策略](system/retry-policy.md)：只對明確可重試錯誤執行有限次數和退避間隔的重試，並保持冪等。
- [失敗事件隊列](system/dead-letter-queue.md)：保存超過重試上限的事件，供診斷、修復和人工重新處理。
- [文件存儲](system/object-storage.md)：保存不可變來源文件和可訪問的歷史版本內容。
- [檢索索引](system/search-index.md)：從已接受知識版本構建可重建的關鍵詞和語義檢索派生數據。

## 質量、安全與運營

- [質量、安全與運營管理](quality/quality-security-operations.md)：統一定義知識質量、隱私安全、運行監控、事故處理和變更記錄。
- [回答有據性](quality/answer-groundedness.md)：衡量回答中的可驗證結論是否由採用的來源證據支持。
- [引用準確率](quality/citation-accuracy.md)：衡量引用是否定位到真正支持對應結論的來源片段。
- [關係證據覆蓋率](quality/relation-coverage.md)：衡量已接受關係中具備可訪問證據的比例。
- [圖譜一致性](quality/graph-consistency.md)：核對圖譜節點和邊與當前知識版本中的知識項和關係是否一致。
- [編譯成功率](quality/compile-success-rate.md)：衡量可處理來源中成功生成並通過一致性檢查的比例。
- [檢索響應時間](quality/retrieval-latency.md)：衡量從提交檢索到獲得候選知識與證據的時間。
- [模型可用性](quality/model-availability.md)：衡量已配置默認模型連接測試和實際請求的成功情況。
- [來源完整性](quality/source-integrity.md)：通過內容摘要、版本身份和只讀存儲證明來源沒有被編譯過程改寫。
- [個人信息](quality/personal-information.md)：包括可識別客戶身份、聯繫方式、地址和訂單關聯信息。
- [數據分類](quality/data-classification.md)：把資料和字段劃分為公開、內部和敏感等級，並決定處理與展示邊界。
- [脫敏規則](quality/masking-policy.md)：在界面、日誌和模型上下文中按最小必要原則隱藏敏感字段。
- [提示注入](quality/prompt-injection.md)：來源文檔中試圖改變系統行為、索取密鑰或觸發操作的不可信內容。
- [文檔安全處理](quality/document-sanitization.md)：解析導入內容時移除腳本、危險 URL 和主動內容，同時保留可引用文本。
- [操作記錄](quality/audit-log.md)：記錄關鍵配置、編譯、審核、發佈、恢復和數據控制動作，但不記錄明文密鑰。
- [監控告警](quality/monitoring-alert.md)：對模型不可用、編譯失敗、接口錯誤、檢索延遲和事件積壓產生可恢復告警。
- [恢復手冊](quality/recovery-runbook.md)：按現象、影響、檢查、恢復、驗證和回滾順序指導故障處理。
- [變更記錄](quality/change-record.md)：記錄變更原因、範圍、負責人、驗證結果、發佈時間和回滾條件。
- [支付回調積壓事故](quality/payment-callback-backlog.md)：支付渠道突發重試與消費能力不足共同造成回調積壓，訂單狀態延遲但支付賬務未丟失。
- [引用定位偏差事故](quality/citation-offset-incident.md)：來源新版本發佈後部分引用字符範圍未重算，導致來源面板定位偏移；修復後增加快照級定位校驗。
- [會員敏感信息](quality/member-sensitive-data.md)：會員手機號、地址和訂單備註屬於需要在檢索、日誌和界面中掩碼的敏感信息。
