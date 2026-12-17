---
knowledge_id: "K-CATALOG-PRICE"
title: "商品價格"
type: "data_object"
domain: "catalog"
sources: ["SRC-CAT-006", "SRC-CAT-001", "SRC-CAT-005", "SRC-ARC-006"]
source_versions: ["SV-SRC-CAT-006-1", "SV-SRC-CAT-001-1", "SV-SRC-CAT-005-1", "SV-SRC-ARC-006-1"]
updated: "2026-08-03"
status: "accepted"
---

# 商品價格

## 摘要

用於展示和訂單計算的基礎金額，並在訂單創建時形成不可靜默改寫的價格快照。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-CATALOG-PRICE 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[catalog/catalog-inventory-management|商品與庫存管理]]（REL-0047，證據 2 條）
- 協同支持 [[catalog/substitute-product|替代商品]]（REL-0063，證據 2 條）
- [促銷規則](../catalog/promotion.md) 協同支持本知識（REL-0064，證據 2 條）
- 由其實現 [[system/knowledge-service|知識服務]]（REL-0348，證據 2 條）

## 來源

- SRC-CAT-006：SV-SRC-CAT-006-1
- SRC-CAT-001：SV-SRC-CAT-001-1
- SRC-CAT-005：SV-SRC-CAT-005-1
- SRC-ARC-006：SV-SRC-ARC-006-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
