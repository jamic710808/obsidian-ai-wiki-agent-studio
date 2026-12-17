---
knowledge_id: "K-SYSTEM-INVENTORY-SERVICE"
title: "庫存服務"
type: "component"
domain: "system"
sources: ["SRC-ARC-003", "SRC-ARC-001", "SRC-ARC-002", "SRC-ARC-004"]
source_versions: ["SV-SRC-ARC-003-1", "SV-SRC-ARC-001-1", "SV-SRC-ARC-002-1", "SV-SRC-ARC-004-1"]
updated: "2026-08-03"
status: "accepted"
---

# 庫存服務

## 摘要

提供庫存查詢、鎖定、釋放、同步和異常核對接口。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-SYSTEM-INVENTORY-SERVICE 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[system/system-interface-architecture|系統與接口架構]]（REL-0206，證據 2 條）
- 協同支持 [[system/order-service|訂單服務]]（REL-0222，證據 2 條）
- [支付服務](../system/payment-service.md) 協同支持本知識（REL-0223，證據 2 條）
- 協同支持 [[system/qa-service|問答服務]]（REL-0321，證據 2 條）
- [工單服務](../system/ticket-service.md) 協同支持本知識（REL-0323，證據 2 條）
- [商品與庫存管理](../catalog/catalog-inventory-management.md) 由其實現本知識（REL-0341，證據 2 條）
- [SKU](../catalog/sku.md) 由其實現本知識（REL-0342，證據 2 條）
- [可售規則](../catalog/sellable-rule.md) 由其實現本知識（REL-0343，證據 2 條）
- [庫存](../catalog/inventory.md) 由其實現本知識（REL-0344，證據 2 條）
- [鎖定庫存](../catalog/reserved-inventory.md) 由其實現本知識（REL-0345，證據 2 條）
- [庫存釋放](../catalog/inventory-release.md) 由其實現本知識（REL-0346，證據 2 條）
- [退貨質檢](../fulfillment/return-inspection.md) 由其實現本知識（REL-0367，證據 2 條）
- 受其約束 [[quality/data-classification|數據分類]]（REL-0418，證據 2 條）
- 由其衡量 [[quality/answer-groundedness|回答有據性]]（REL-0429，證據 2 條）
- [門店缺貨轉單](../catalog/store-order-transfer.md) 由其實現本知識（REL-0437，證據 2 條）

## 來源

- SRC-ARC-003：SV-SRC-ARC-003-1
- SRC-ARC-001：SV-SRC-ARC-001-1
- SRC-ARC-002：SV-SRC-ARC-002-1
- SRC-ARC-004：SV-SRC-ARC-004-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
