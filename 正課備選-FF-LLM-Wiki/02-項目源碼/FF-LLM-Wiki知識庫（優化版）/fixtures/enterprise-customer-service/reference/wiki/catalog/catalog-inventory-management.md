---
knowledge_id: "K-CATALOG-CATALOG-INVENTORY-MANAGEMENT"
title: "商品與庫存管理"
type: "domain"
domain: "catalog"
sources: ["SRC-CAT-001", "SRC-CAT-002", "SRC-CAT-003", "SRC-CAT-004"]
source_versions: ["SV-SRC-CAT-001-1", "SV-SRC-CAT-002-1", "SV-SRC-CAT-003-1", "SV-SRC-CAT-004-2"]
updated: "2026-08-03"
status: "accepted"
---

# 商品與庫存管理

## 摘要

負責商品主數據、可售判斷、庫存同步、鎖定釋放和庫存異常恢復。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-CATALOG-CATALOG-INVENTORY-MANAGEMENT 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- [商品](../catalog/product.md) 屬於本知識（REL-0034，證據 2 條）
- [SKU](../catalog/sku.md) 屬於本知識（REL-0035，證據 2 條）
- [商品狀態](../catalog/product-status.md) 屬於本知識（REL-0036，證據 2 條）
- [可售規則](../catalog/sellable-rule.md) 屬於本知識（REL-0037，證據 2 條）
- [門店](../catalog/store.md) 屬於本知識（REL-0038，證據 2 條）
- [庫存](../catalog/inventory.md) 屬於本知識（REL-0039，證據 2 條）
- [可用庫存](../catalog/available-inventory.md) 屬於本知識（REL-0040，證據 2 條）
- [鎖定庫存](../catalog/reserved-inventory.md) 屬於本知識（REL-0041，證據 2 條）
- [庫存鎖定](../catalog/inventory-lock.md) 屬於本知識（REL-0042，證據 4 條）
- [庫存釋放](../catalog/inventory-release.md) 屬於本知識（REL-0043，證據 2 條）
- [庫存同步](../catalog/inventory-sync.md) 屬於本知識（REL-0044，證據 2 條）
- [缺貨](../catalog/stockout.md) 屬於本知識（REL-0045，證據 2 條）
- [替代商品](../catalog/substitute-product.md) 屬於本知識（REL-0046，證據 2 條）
- [商品價格](../catalog/price.md) 屬於本知識（REL-0047，證據 2 條）
- [促銷規則](../catalog/promotion.md) 屬於本知識（REL-0048，證據 2 條）
- [商品信息糾錯](../catalog/product-correction.md) 屬於本知識（REL-0049，證據 2 條）
- [庫存異常](../catalog/inventory-exception.md) 屬於本知識（REL-0050，證據 2 條）
- 由其實現 [[system/inventory-service|庫存服務]]（REL-0341，證據 2 條）
- 由其衡量 [[quality/model-availability|模型可用性]]（REL-0391，證據 2 條）
- [門店缺貨轉單](../catalog/store-order-transfer.md) 屬於本知識（REL-0436，證據 2 條）

## 來源

- SRC-CAT-001：SV-SRC-CAT-001-1
- SRC-CAT-002：SV-SRC-CAT-002-1
- SRC-CAT-003：SV-SRC-CAT-003-1
- SRC-CAT-004：SV-SRC-CAT-004-1、SV-SRC-CAT-004-2

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
