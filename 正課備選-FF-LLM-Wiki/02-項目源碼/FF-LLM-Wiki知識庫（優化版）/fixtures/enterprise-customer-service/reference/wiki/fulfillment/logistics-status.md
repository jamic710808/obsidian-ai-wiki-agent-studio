---
knowledge_id: "K-FULFILLMENT-LOGISTICS-STATUS"
title: "物流狀態"
type: "concept"
domain: "fulfillment"
sources: ["SRC-FUL-004", "SRC-FUL-001", "SRC-FUL-003", "SRC-FUL-005"]
source_versions: ["SV-SRC-FUL-004-1", "SV-SRC-FUL-001-1", "SV-SRC-FUL-003-1", "SV-SRC-FUL-005-1"]
updated: "2026-08-03"
status: "accepted"
---

# 物流狀態

## 摘要

將承運方事件映射為已攬收、運輸中、派送中、已簽收和異常等客戶可見狀態。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-FULFILLMENT-LOGISTICS-STATUS 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[fulfillment/fulfillment-aftersales-management|履約與售後管理]]（REL-0107，證據 2 條）
- 協同支持 [[fulfillment/pickup-code|取貨碼]]（REL-0123，證據 2 條）
- [物流事件](../fulfillment/logistics-event.md) 協同支持本知識（REL-0124，證據 2 條）
- 協同支持 [[fulfillment/store-pickup|門店自提]]（REL-0297，證據 2 條）
- [簽收](../fulfillment/signoff.md) 協同支持本知識（REL-0299，證據 2 條）
- 由其實現 [[system/fulfillment-service|履約服務]]（REL-0363，證據 2 條）
- 由其衡量 [[quality/retrieval-latency|檢索響應時間]]（REL-0403，證據 2 條）

## 來源

- SRC-FUL-004：SV-SRC-FUL-004-1
- SRC-FUL-001：SV-SRC-FUL-001-1
- SRC-FUL-003：SV-SRC-FUL-003-1
- SRC-FUL-005：SV-SRC-FUL-005-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
