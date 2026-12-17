---
knowledge_id: "K-CATALOG-SELLABLE-RULE"
title: "可售規則"
type: "rule"
domain: "catalog"
sources: ["SRC-CAT-002", "SRC-CAT-001", "SRC-CAT-003", "SRC-ARC-003"]
source_versions: ["SV-SRC-CAT-002-1", "SV-SRC-CAT-001-1", "SV-SRC-CAT-003-1", "SV-SRC-ARC-003-1"]
updated: "2026-08-03"
status: "accepted"
---

# 可售規則

## 摘要

商品狀態有效、價格可用、庫存充足且渠道允許時才可進入訂單創建。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-CATALOG-SELLABLE-RULE 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[catalog/catalog-inventory-management|商品與庫存管理]]（REL-0037，證據 2 條）
- 協同支持 [[catalog/product-status|商品狀態]]（REL-0053，證據 2 條）
- [門店](../catalog/store.md) 協同支持本知識（REL-0054，證據 2 條）
- 協同支持 [[catalog/sku|SKU]]（REL-0275，證據 2 條）
- [庫存](../catalog/inventory.md) 協同支持本知識（REL-0277，證據 2 條）
- 由其實現 [[system/inventory-service|庫存服務]]（REL-0343，證據 2 條）
- 受其約束 [[quality/source-integrity|來源完整性]]（REL-0392，證據 2 條）

## 來源

- SRC-CAT-002：SV-SRC-CAT-002-1
- SRC-CAT-001：SV-SRC-CAT-001-1
- SRC-CAT-003：SV-SRC-CAT-003-1
- SRC-ARC-003：SV-SRC-ARC-003-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
