---
knowledge_id: "K-CATALOG-PRODUCT-CORRECTION"
title: "商品信息糾錯"
type: "process"
domain: "catalog"
sources: ["SRC-CAT-007", "SRC-CAT-001", "SRC-CAT-006", "SRC-CAT-008"]
source_versions: ["SV-SRC-CAT-007-1", "SV-SRC-CAT-001-1", "SV-SRC-CAT-006-1", "SV-SRC-CAT-008-1"]
updated: "2026-08-03"
status: "accepted"
---

# 商品信息糾錯

## 摘要

對客戶反饋的標題、規格、圖片或屬性錯誤執行核驗、修正、複核和知識更新。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-CATALOG-PRODUCT-CORRECTION 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[catalog/catalog-inventory-management|商品與庫存管理]]（REL-0049，證據 2 條）
- 協同支持 [[catalog/promotion|促銷規則]]（REL-0065，證據 2 條）
- [庫存異常](../catalog/inventory-exception.md) 協同支持本知識（REL-0066，證據 2 條）
- 由其實現 [[system/order-service|訂單服務]]（REL-0349，證據 2 條）
- 受其約束 [[quality/document-sanitization|文檔安全處理]]（REL-0395，證據 2 條）

## 來源

- SRC-CAT-007：SV-SRC-CAT-007-1
- SRC-CAT-001：SV-SRC-CAT-001-1
- SRC-CAT-006：SV-SRC-CAT-006-1
- SRC-CAT-008：SV-SRC-CAT-008-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
