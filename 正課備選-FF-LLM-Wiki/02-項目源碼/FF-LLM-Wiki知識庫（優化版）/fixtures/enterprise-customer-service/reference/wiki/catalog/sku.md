---
knowledge_id: "K-CATALOG-SKU"
title: "SKU"
type: "data_object"
domain: "catalog"
sources: ["SRC-CAT-001", "SRC-CAT-002", "SRC-ARC-003"]
source_versions: ["SV-SRC-CAT-001-1", "SV-SRC-CAT-002-1", "SV-SRC-ARC-003-1"]
updated: "2026-08-03"
status: "accepted"
---

# SKU

## 摘要

商品的最小可庫存和可銷售單元，由規格組合唯一確定。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-CATALOG-SKU 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[catalog/catalog-inventory-management|商品與庫存管理]]（REL-0035，證據 2 條）
- 協同支持 [[catalog/product|商品]]（REL-0051，證據 2 條）
- [商品狀態](../catalog/product-status.md) 協同支持本知識（REL-0052，證據 2 條）
- [可售規則](../catalog/sellable-rule.md) 協同支持本知識（REL-0275，證據 2 條）
- 由其實現 [[system/inventory-service|庫存服務]]（REL-0342，證據 2 條）

## 來源

- SRC-CAT-001：SV-SRC-CAT-001-1
- SRC-CAT-002：SV-SRC-CAT-002-1
- SRC-ARC-003：SV-SRC-ARC-003-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
