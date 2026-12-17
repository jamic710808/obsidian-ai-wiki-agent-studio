---
knowledge_id: "K-FULFILLMENT-PICKUP-CODE"
title: "取貨碼"
type: "data_object"
domain: "fulfillment"
sources: ["SRC-FUL-003", "SRC-FUL-001", "SRC-FUL-004", "SRC-FUL-002"]
source_versions: ["SV-SRC-FUL-003-1", "SV-SRC-FUL-001-1", "SV-SRC-FUL-004-1", "SV-SRC-FUL-002-1"]
updated: "2026-08-03"
status: "accepted"
---

# 取貨碼

## 摘要

用於門店自提核驗的一次性憑證，不替代需要的客戶身份檢查。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-FULFILLMENT-PICKUP-CODE 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[fulfillment/fulfillment-aftersales-management|履約與售後管理]]（REL-0106，證據 2 條）
- 協同支持 [[fulfillment/store-pickup|門店自提]]（REL-0122，證據 2 條）
- [物流狀態](../fulfillment/logistics-status.md) 協同支持本知識（REL-0123，證據 2 條）
- 協同支持 [[fulfillment/promised-time|承諾時效]]（REL-0296，證據 2 條）
- [物流事件](../fulfillment/logistics-event.md) 協同支持本知識（REL-0298，證據 2 條）

## 來源

- SRC-FUL-003：SV-SRC-FUL-003-1
- SRC-FUL-001：SV-SRC-FUL-001-1
- SRC-FUL-004：SV-SRC-FUL-004-1
- SRC-FUL-002：SV-SRC-FUL-002-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
