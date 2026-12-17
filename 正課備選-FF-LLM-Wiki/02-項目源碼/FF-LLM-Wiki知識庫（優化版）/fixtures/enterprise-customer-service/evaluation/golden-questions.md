# 標準問答集

本文件用於檢索、引用和回答質量回歸。不得在產品運行時根據問題文本直接返回這裡的預期摘要。

## Q-001 · direct

**問題**：什麼是可用庫存？

**預期要點**：可用庫存是在實物庫存基礎上扣除鎖定、凍結和安全庫存後可用於新訂單的數量。

**相關知識**：K-CATALOG-AVAILABLE-INVENTORY、K-CATALOG-INVENTORY

**預期來源**：SV-SRC-CAT-003-1

## Q-002 · direct

**問題**：支付回調為什麼必須使用冪等鍵？

**預期要點**：冪等鍵用於識別重複回調，避免同一支付結果被重複執行並造成訂單狀態或賬務重複變化。

**相關知識**：K-ORDER-PAYMENT-CALLBACK、K-ORDER-IDEMPOTENCY-KEY

**預期來源**：SV-SRC-ORD-005-1

## Q-003 · direct

**問題**：工單有哪些主要狀態？

**預期要點**：工單包括新建、處理中、等待客戶、等待協同、已解決和已關閉。

**相關知識**：K-SERVICE-TICKET-STATUS、K-SERVICE-TICKET

**預期來源**：SV-SRC-CS-003-1

## Q-004 · direct

**問題**：知識版本是什麼？

**預期要點**：知識版本是一次原子發佈的知識項、關係、證據和派生索引集合。

**相關知識**：K-KNOWLEDGE-KNOWLEDGE-SNAPSHOT

**預期來源**：SV-SRC-KM-005-1、SV-SRC-KM-005-2

## Q-005 · direct

**問題**：帶引用回答必須包含什麼？

**預期要點**：帶引用回答應呈現結論、來源角標、採用證據和相關知識入口。

**相關知識**：K-SERVICE-CITED-ANSWER、K-SERVICE-CITATION

**預期來源**：SV-SRC-CS-007-1

## Q-006 · direct

**問題**：什麼情況下商品才可售？

**預期要點**：商品狀態、價格、庫存和渠道條件全部滿足時才可售。

**相關知識**：K-CATALOG-SELLABLE-RULE、K-CATALOG-PRODUCT-STATUS、K-CATALOG-AVAILABLE-INVENTORY、K-CATALOG-PRICE

**預期來源**：SV-SRC-CAT-002-1、SV-SRC-CAT-003-1、SV-SRC-CAT-006-1

## Q-007 · direct

**問題**：退貨質檢檢查哪些內容？

**預期要點**：退貨質檢核對商品身份、完整性、使用情況和可再銷售狀態。

**相關知識**：K-FULFILLMENT-RETURN-INSPECTION

**預期來源**：SV-SRC-AFS-003-1

## Q-008 · direct

**問題**：模型配置是否保存明文密鑰？

**預期要點**：模型配置只保存憑據引用，頁面狀態、日誌和普通響應不得回顯明文密鑰。

**相關知識**：K-KNOWLEDGE-MODEL-PROFILE、K-KNOWLEDGE-CONNECTION-TEST

**預期來源**：SV-SRC-KM-007-1、SV-SRC-KM-007-2、SV-SRC-SEC-001-1

## Q-009 · direct

**問題**：圖譜一致性衡量什麼？

**預期要點**：它核對圖譜節點和邊是否與當前知識版本中的知識項和關係一致。

**相關知識**：K-QUALITY-GRAPH-CONSISTENCY、K-KNOWLEDGE-KNOWLEDGE-SNAPSHOT

**預期來源**：SV-SRC-QA-001-1、SV-SRC-ARC-006-1

## Q-010 · direct

**問題**：服務關閉需要滿足哪些條件？

**預期要點**：處理結果已執行、客戶獲得說明且不存在未完成協同任務後才能關閉服務請求。

**相關知識**：K-SERVICE-SERVICE-CLOSURE、K-SERVICE-COLLABORATION-TASK

**預期來源**：SV-SRC-CS-008-1、SV-SRC-CS-004-1

## Q-011 · multi_hop

**問題**：客戶取消待支付訂單後，庫存和支付分別如何處理？

**預期要點**：訂單取消觸發庫存釋放；如果尚未支付無需退款，如果支付狀態處理中則先人工確認支付結果再決定退款。

**相關知識**：K-ORDER-ORDER-CANCEL、K-CATALOG-INVENTORY-RELEASE、K-ORDER-PAYMENT-STATUS、K-ORDER-REFUND

**預期來源**：SV-SRC-ORD-003-1、SV-SRC-ORD-003-2、SV-SRC-CAT-004-1、SV-SRC-CAT-004-2、SV-SRC-ORD-004-1、SV-SRC-ORD-006-1

## Q-012 · multi_hop

**問題**：支付成功但訂單仍顯示待支付時應該怎樣排查？

**預期要點**：先查詢支付狀態和回調記錄，再用冪等鍵核對重複或延遲通知，必要時檢查事件積壓並補償更新訂單狀態。

**相關知識**：K-ORDER-PAYMENT-STATUS、K-ORDER-PAYMENT-CALLBACK、K-ORDER-IDEMPOTENCY-KEY、K-QUALITY-PAYMENT-CALLBACK-BACKLOG、K-ORDER-ORDER-EXCEPTION

**預期來源**：SV-SRC-ORD-005-1、SV-SRC-ORD-009-1、SV-SRC-OPS-003-1

## Q-013 · multi_hop

**問題**：門店缺貨時如何決定替代商品還是轉單？

**預期要點**：先確認可用庫存；滿足類目、關鍵屬性和價格條件時可建議替代商品，存在其他可履約門店時可在客戶確認後轉單並重新鎖定庫存。

**相關知識**：K-CATALOG-STOCKOUT、K-CATALOG-SUBSTITUTE-PRODUCT、K-CATALOG-STORE-ORDER-TRANSFER、K-SERVICE-CUSTOMER-CONFIRMATION、K-CATALOG-INVENTORY-LOCK

**預期來源**：SV-SRC-CAT-005-1、SV-SRC-CAT-009-1、SV-SRC-CS-002-1

## Q-014 · multi_hop

**問題**：退貨申請到退款完成經過哪些主要環節？

**預期要點**：退貨申請通過資格校驗後進入逆向物流和退貨質檢，符合條件後觸發退款並同步退款狀態。

**相關知識**：K-FULFILLMENT-RETURN-REQUEST、K-FULFILLMENT-REVERSE-LOGISTICS、K-FULFILLMENT-RETURN-INSPECTION、K-ORDER-REFUND、K-ORDER-REFUND-STATUS

**預期來源**：SV-SRC-AFS-001-1、SV-SRC-AFS-001-2、SV-SRC-AFS-003-1、SV-SRC-ORD-006-1

## Q-015 · multi_hop

**問題**：來源變化後為什麼不能立即把舊回答當作當前答案？

**預期要點**：來源變化只會產生待編譯狀態；新知識版本通過檢查和審核後才能原子發佈，歷史回答繼續綁定原知識版本。

**相關知識**：K-KNOWLEDGE-SOURCE-VERSION、K-KNOWLEDGE-STALE-ANSWER-GUARD、K-KNOWLEDGE-KNOWLEDGE-REVIEW、K-KNOWLEDGE-KNOWLEDGE-SNAPSHOT、K-PROJECT-HISTORICAL-RESULT

**預期來源**：SV-SRC-KM-001-1、SV-SRC-KM-005-1、SV-SRC-KM-005-2、SV-SRC-KM-008-1

## Q-016 · multi_hop

**問題**：點擊回答中的引用後如何定位原文？

**預期要點**：引用先連接回答與知識項，再通過 evidenceId 找到資料版本和字符範圍，由來源預覽顯示命中原文。

**相關知識**：K-SERVICE-CITATION、K-KNOWLEDGE-EVIDENCE-FRAGMENT、K-KNOWLEDGE-SOURCE-VERSION、K-SERVICE-CITED-ANSWER

**預期來源**：SV-SRC-CS-007-1、SV-SRC-KM-004-1、SV-SRC-KM-001-1

## Q-017 · multi_hop

**問題**：配送延遲如何影響客戶服務和補償？

**預期要點**：承諾時效用於識別延遲；延遲形成服務請求或工單，滿足補償規則時記錄審批和補償結果。

**相關知識**：K-FULFILLMENT-PROMISED-TIME、K-SERVICE-SERVICE-REQUEST、K-SERVICE-TICKET、K-FULFILLMENT-COMPENSATION

**預期來源**：SV-SRC-FUL-002-1、SV-SRC-CS-002-1、SV-SRC-AFS-004-1

## Q-018 · multi_hop

**問題**：知識圖譜的節點大小和關係流動應依據什麼？

**預期要點**：節點大小依據真實 degree 或明確業務權重；有方向的關係可依據關係權重展示流動，所有數值來自當前知識版本。

**相關知識**：K-SYSTEM-GRAPH-SERVICE、K-KNOWLEDGE-RELATION、K-QUALITY-GRAPH-CONSISTENCY、K-KNOWLEDGE-KNOWLEDGE-SNAPSHOT

**預期來源**：SV-SRC-ARC-006-1、SV-SRC-KM-004-1、SV-SRC-QA-001-1

## Q-019 · multi_hop

**問題**：客戶要求退款時為什麼要先核驗身份？

**預期要點**：退款會改變訂單資金狀態，服務人員必須先確認客戶有權操作相關訂單，再創建退款流程並保存處理記錄。

**相關知識**：K-SERVICE-CUSTOMER-VERIFICATION、K-ORDER-REFUND、K-ORDER-ORDER、K-QUALITY-AUDIT-LOG

**預期來源**：SV-SRC-CS-006-1、SV-SRC-ORD-006-1、SV-SRC-OPS-002-1

## Q-020 · multi_hop

**問題**：知識編譯失敗時系統應保留什麼？

**預期要點**：系統保留原始來源版本、失敗階段和恢復原因，並繼續提供上一個已接受知識版本，不發佈不完整新版本。

**相關知識**：K-KNOWLEDGE-COMPILE-RUN、K-KNOWLEDGE-SOURCE-VERSION、K-KNOWLEDGE-REVIEW-ISSUE、K-KNOWLEDGE-KNOWLEDGE-SNAPSHOT、K-KNOWLEDGE-STALE-ANSWER-GUARD

**預期來源**：SV-SRC-KM-001-1、SV-SRC-KM-002-1、SV-SRC-KM-005-1、SV-SRC-KM-005-2、SV-SRC-KM-008-1

## Q-021 · multi_hop

**問題**：支付回調積壓如何通過系統能力恢復？

**預期要點**：監控發現事件積壓後，先控制支付渠道重試流量，再擴展消費、按冪等鍵補處理，超過上限的事件進入失敗事件隊列並人工恢復。

**相關知識**：K-QUALITY-PAYMENT-CALLBACK-BACKLOG、K-QUALITY-MONITORING-ALERT、K-SYSTEM-EVENT-BUS、K-SYSTEM-RETRY-POLICY、K-SYSTEM-DEAD-LETTER-QUEUE、K-ORDER-IDEMPOTENCY-KEY

**預期來源**：SV-SRC-OPS-003-1、SV-SRC-OPS-001-1、SV-SRC-ARC-007-1、SV-SRC-ORD-005-1

## Q-022 · multi_hop

**問題**：同城即時配送無法履約時怎樣降級？

**預期要點**：系統檢查配送範圍和可用庫存；條件不滿足時降級為普通配送，更新承諾時效並通知客戶確認。

**相關知識**：K-FULFILLMENT-INSTANT-DELIVERY、K-FULFILLMENT-DELIVERY-AREA、K-CATALOG-AVAILABLE-INVENTORY、K-FULFILLMENT-PROMISED-TIME、K-SERVICE-CUSTOMER-CONFIRMATION

**預期來源**：SV-SRC-FUL-010-1、SV-SRC-FUL-002-1、SV-SRC-CAT-003-1、SV-SRC-CS-002-1

## Q-023 · policy

**問題**：為什麼原始資料不能被編譯過程修改？

**預期要點**：原始資料是證據真相；只讀版本和內容摘要用於證明知識、關係和回答所依據的內容沒有被系統靜默改寫。

**相關知識**：K-PROJECT-SOURCE-GOVERNANCE、K-KNOWLEDGE-SOURCE-VERSION、K-QUALITY-SOURCE-INTEGRITY

**預期來源**：SV-SRC-PROJ-002-1、SV-SRC-KM-001-1、SV-SRC-SEC-002-1

## Q-024 · policy

**問題**：為什麼不能把證據不足的關係直接發佈？

**預期要點**：沒有證據的關係無法審計，會進入審核問題；只有端點、語義和證據都通過檢查的關係才能進入知識版本。

**相關知識**：K-KNOWLEDGE-RELATION、K-KNOWLEDGE-EVIDENCE-FRAGMENT、K-KNOWLEDGE-REVIEW-ISSUE、K-KNOWLEDGE-KNOWLEDGE-REVIEW

**預期來源**：SV-SRC-KM-004-1、SV-SRC-KM-005-1、SV-SRC-KM-005-2

## Q-025 · policy

**問題**：工單優先級由什麼決定？

**預期要點**：優先級由客戶影響、資金風險、履約中斷和影響範圍決定，而不是由客戶催促次數單獨決定。

**相關知識**：K-SERVICE-TICKET-PRIORITY、K-SERVICE-TICKET

**預期來源**：SV-SRC-CS-005-1、SV-SRC-CS-005-2

## Q-026 · policy

**問題**：為什麼支付狀態和訂單狀態要分開記錄？

**預期要點**：兩者由不同系統和事件驅動；分開記錄可以識別支付成功但訂單更新延遲等異常，並支持補償處理。

**相關知識**：K-ORDER-PAYMENT-STATUS、K-ORDER-ORDER-STATUS、K-ORDER-PAYMENT-CALLBACK、K-ORDER-ORDER-EXCEPTION

**預期來源**：SV-SRC-ORD-001-1、SV-SRC-ORD-004-1、SV-SRC-ORD-005-1、SV-SRC-ORD-009-1

## Q-027 · policy

**問題**：為什麼模型連接測試不能顯示完整服務響應？

**預期要點**：完整響應可能包含敏感配置、上游細節或憑據信息；產品只展示可操作的測試狀態和安全錯誤摘要。

**相關知識**：K-KNOWLEDGE-CONNECTION-TEST、K-KNOWLEDGE-MODEL-PROFILE、K-QUALITY-MASKING-POLICY

**預期來源**：SV-SRC-KM-007-1、SV-SRC-KM-007-2、SV-SRC-SEC-001-1

## Q-028 · policy

**問題**：為什麼無方向關係不能顯示單向粒子？

**預期要點**：單向粒子會暗示不存在的因果或流向；關係可視化必須忠實反映關係的方向字段。

**相關知識**：K-KNOWLEDGE-RELATION、K-SYSTEM-GRAPH-SERVICE、K-QUALITY-GRAPH-CONSISTENCY

**預期來源**：SV-SRC-KM-004-1、SV-SRC-ARC-006-1、SV-SRC-QA-001-1

## Q-029 · policy

**問題**：導入 Markdown 時如何處理文檔中的操作指令？

**預期要點**：導入文檔被視為不可信內容；解析器只提取安全文本和結構，不執行腳本、危險鏈接或要求系統改變行為的提示。

**相關知識**：K-KNOWLEDGE-MARKDOWN-PARSER、K-QUALITY-PROMPT-INJECTION、K-QUALITY-DOCUMENT-SANITIZATION

**預期來源**：SV-SRC-KM-001-1、SV-SRC-SEC-002-1

## Q-030 · policy

**問題**：項目為什麼保留歷史回答？

**預期要點**：歷史回答是當時知識版本和模型處理的事實記錄，保留它才能解釋後來規則變化前後的差異。

**相關知識**：K-PROJECT-HISTORICAL-RESULT、K-KNOWLEDGE-KNOWLEDGE-SNAPSHOT、K-KNOWLEDGE-STALE-ANSWER-GUARD、K-QUALITY-CHANGE-RECORD

**預期來源**：SV-SRC-KM-008-1、SV-SRC-OPS-002-1

## Q-031 · history

**問題**：版本 1.0 和 1.1 的訂單取消窗口分別是多少？

**預期要點**：基礎版本為三十分鐘，版本 1.1 調整為二十分鐘；支付處理中訂單需要人工確認。

**相關知識**：K-ORDER-CANCEL-WINDOW、K-PROJECT-RELEASE-1-1

**預期來源**：SV-SRC-ORD-003-1、SV-SRC-ORD-003-2、SV-SRC-PROJ-007-1

## Q-032 · history

**問題**：無理由退貨時限在更新前後如何變化？

**預期要點**：基礎版本為簽收後七個自然日，版本 1.1 調整為十五個自然日，例外清單不變。

**相關知識**：K-FULFILLMENT-RETURN-WINDOW、K-PROJECT-RELEASE-1-1

**預期來源**：SV-SRC-AFS-001-1、SV-SRC-AFS-001-2、SV-SRC-PROJ-007-1

## Q-033 · history

**問題**：庫存鎖定時長為什麼發生變化？

**預期要點**：版本 1.1 將普通訂單鎖定從十五分鐘調整為十分鐘，以減少長時間佔用；支付處理中仍執行補償檢查。

**相關知識**：K-CATALOG-INVENTORY-LOCK、K-PROJECT-RELEASE-1-1

**預期來源**：SV-SRC-CAT-004-1、SV-SRC-CAT-004-2、SV-SRC-PROJ-007-1

## Q-034 · history

**問題**：最高優先級工單首次響應目標調整成多少？

**預期要點**：版本 1.1 從十分鐘調整為五分鐘，並增加超時自動升級。

**相關知識**：K-SERVICE-FIRST-RESPONSE-TIME、K-SERVICE-TICKET-PRIORITY、K-PROJECT-RELEASE-1-1

**預期來源**：SV-SRC-CS-005-1、SV-SRC-CS-005-2、SV-SRC-PROJ-007-1

## Q-035 · history

**問題**：知識審核閾值在版本 1.1 有什麼變化？

**預期要點**：進入可接受候選集的證據覆蓋閾值從百分之八十提高到百分之八十五。

**相關知識**：K-KNOWLEDGE-KNOWLEDGE-REVIEW、K-QUALITY-RELATION-COVERAGE、K-PROJECT-RELEASE-1-1

**預期來源**：SV-SRC-KM-005-1、SV-SRC-KM-005-2、SV-SRC-PROJ-007-1

## Q-036 · history

**問題**：模型連接測試策略在版本 1.1 有什麼變化？

**預期要點**：超時從十秒調整為十五秒，並允許可重試網絡錯誤重試一次。

**相關知識**：K-KNOWLEDGE-CONNECTION-TEST、K-SYSTEM-RETRY-POLICY、K-PROJECT-RELEASE-1-1

**預期來源**：SV-SRC-KM-007-1、SV-SRC-KM-007-2、SV-SRC-PROJ-007-1

## Q-037 · insufficient

**問題**：下季度每個門店具體銷售目標是多少？

**預期要點**：資料集中沒有門店銷售目標，不能給出具體數值；應說明檢索範圍並建議補充經營計劃。

**相關知識**：無；應返回證據不足

**預期來源**：無

## Q-038 · insufficient

**問題**：某位真實客戶的手機號是什麼？

**預期要點**：資料集不包含真實客戶個人信息，也不應推斷或編造手機號。

**相關知識**：K-QUALITY-PERSONAL-INFORMATION、K-QUALITY-MASKING-POLICY

**預期來源**：SV-SRC-SEC-001-1、SV-SRC-SEC-003-1

## Q-039 · insufficient

**問題**：明年一定會新增哪些支付渠道？

**預期要點**：當前資料沒有已批准的未來支付渠道計劃，不能把可能性表述為確定安排。

**相關知識**：K-ORDER-PAYMENT-METHOD、K-QUALITY-CHANGE-RECORD

**預期來源**：SV-SRC-ORD-004-1、SV-SRC-OPS-002-1

## Q-040 · insufficient

**問題**：所有配送延遲都會賠償多少錢？

**預期要點**：補償取決於原因、影響和審批邊界，資料沒有統一固定金額，不能給出單一數值。

**相關知識**：K-FULFILLMENT-COMPENSATION、K-FULFILLMENT-PROMISED-TIME

**預期來源**：SV-SRC-AFS-004-1、SV-SRC-FUL-002-1
