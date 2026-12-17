---
knowledge_id: "K-CATALOG-PRODUCT"
title: "商品"
type: "data_object"
domain: "catalog"
sources: ["SRC-CAT-001", "SRC-CAT-002"]
source_versions: ["SV-SRC-CAT-001-1", "SV-SRC-CAT-002-1"]
updated: "2026-08-03"
status: "accepted"
---

# 商品

## 摘要

面向客戶展示和銷售的業務對象，包含標題、類目、品牌、狀態和展示信息。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-CATALOG-PRODUCT 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[catalog/catalog-inventory-management|商品與庫存管理]]（REL-0034，證據 2 條）
- [SKU](../catalog/sku.md) 協同支持本知識（REL-0051，證據 2 條）
- [商品狀態](../catalog/product-status.md) 協同支持本知識（REL-0274，證據 2 條）

## 來源

- SRC-CAT-001：SV-SRC-CAT-001-1
- SRC-CAT-002：SV-SRC-CAT-002-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
