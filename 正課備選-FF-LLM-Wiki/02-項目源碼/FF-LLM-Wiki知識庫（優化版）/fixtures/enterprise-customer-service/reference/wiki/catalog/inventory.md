---
knowledge_id: "K-CATALOG-INVENTORY"
title: "庫存"
type: "data_object"
domain: "catalog"
sources: ["SRC-CAT-003", "SRC-CAT-001", "SRC-CAT-002", "SRC-CAT-004"]
source_versions: ["SV-SRC-CAT-003-1", "SV-SRC-CAT-001-1", "SV-SRC-CAT-002-1", "SV-SRC-CAT-004-2"]
updated: "2026-08-03"
status: "accepted"
---

# 庫存

## 摘要

記錄門店或中心倉特定 SKU 的實物數量、鎖定數量和可用數量。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-CATALOG-INVENTORY 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[catalog/catalog-inventory-management|商品與庫存管理]]（REL-0039，證據 2 條）
- 協同支持 [[catalog/store|門店]]（REL-0055，證據 2 條）
- [可用庫存](../catalog/available-inventory.md) 協同支持本知識（REL-0056，證據 2 條）
- 協同支持 [[catalog/sellable-rule|可售規則]]（REL-0277，證據 2 條）
- [鎖定庫存](../catalog/reserved-inventory.md) 協同支持本知識（REL-0279，證據 2 條）
- 由其實現 [[system/inventory-service|庫存服務]]（REL-0344，證據 2 條）

## 來源

- SRC-CAT-003：SV-SRC-CAT-003-1
- SRC-CAT-001：SV-SRC-CAT-001-1
- SRC-CAT-002：SV-SRC-CAT-002-1
- SRC-CAT-004：SV-SRC-CAT-004-1、SV-SRC-CAT-004-2

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
