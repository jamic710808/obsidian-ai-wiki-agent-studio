---
knowledge_id: "K-CATALOG-STOCKOUT"
title: "缺貨"
type: "concept"
domain: "catalog"
sources: ["SRC-CAT-005", "SRC-CAT-001", "SRC-CAT-003", "SRC-ARC-007"]
source_versions: ["SV-SRC-CAT-005-1", "SV-SRC-CAT-001-1", "SV-SRC-CAT-003-1", "SV-SRC-ARC-007-1"]
updated: "2026-08-03"
status: "accepted"
---

# 缺貨

## 摘要

客戶所需數量超過可用庫存或履約門店無法確認實物時形成缺貨狀態。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-CATALOG-STOCKOUT 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[catalog/catalog-inventory-management|商品與庫存管理]]（REL-0045，證據 2 條）
- 協同支持 [[catalog/inventory-sync|庫存同步]]（REL-0061，證據 2 條）
- [替代商品](../catalog/substitute-product.md) 協同支持本知識（REL-0062，證據 2 條）
- 由其實現 [[system/event-bus|事件總線]]（REL-0347，證據 2 條）
- 受其約束 [[quality/masking-policy|脫敏規則]]（REL-0394，證據 2 條）
- [門店缺貨轉單](../catalog/store-order-transfer.md) 依賴本知識（REL-0438，證據 2 條）

## 來源

- SRC-CAT-005：SV-SRC-CAT-005-1
- SRC-CAT-001：SV-SRC-CAT-001-1
- SRC-CAT-003：SV-SRC-CAT-003-1
- SRC-ARC-007：SV-SRC-ARC-007-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
