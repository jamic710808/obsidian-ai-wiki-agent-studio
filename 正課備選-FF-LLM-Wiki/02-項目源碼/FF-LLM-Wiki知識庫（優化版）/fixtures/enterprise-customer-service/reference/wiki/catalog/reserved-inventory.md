---
knowledge_id: "K-CATALOG-RESERVED-INVENTORY"
title: "鎖定庫存"
type: "concept"
domain: "catalog"
sources: ["SRC-CAT-004", "SRC-CAT-001", "SRC-CAT-003", "SRC-ARC-003"]
source_versions: ["SV-SRC-CAT-004-2", "SV-SRC-CAT-001-1", "SV-SRC-CAT-003-1", "SV-SRC-ARC-003-1"]
updated: "2026-08-03"
status: "accepted"
---

# 鎖定庫存

## 摘要

已為待支付或處理中訂單預留、暫不可供其他訂單使用的數量。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-CATALOG-RESERVED-INVENTORY 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[catalog/catalog-inventory-management|商品與庫存管理]]（REL-0041，證據 2 條）
- 協同支持 [[catalog/available-inventory|可用庫存]]（REL-0057，證據 2 條）
- [庫存鎖定](../catalog/inventory-lock.md) 協同支持本知識（REL-0058，證據 4 條）
- 協同支持 [[catalog/inventory|庫存]]（REL-0279，證據 2 條）
- [庫存釋放](../catalog/inventory-release.md) 協同支持本知識（REL-0281，證據 2 條）
- 由其實現 [[system/inventory-service|庫存服務]]（REL-0345，證據 2 條）
- 受其約束 [[quality/data-classification|數據分類]]（REL-0393，證據 2 條）

## 來源

- SRC-CAT-004：SV-SRC-CAT-004-1、SV-SRC-CAT-004-2
- SRC-CAT-001：SV-SRC-CAT-001-1
- SRC-CAT-003：SV-SRC-CAT-003-1
- SRC-ARC-003：SV-SRC-ARC-003-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
