---
knowledge_id: "K-CATALOG-INVENTORY-RELEASE"
title: "庫存釋放"
type: "process"
domain: "catalog"
sources: ["SRC-CAT-004", "SRC-CAT-001", "SRC-CAT-003", "SRC-ARC-003"]
source_versions: ["SV-SRC-CAT-004-2", "SV-SRC-CAT-001-1", "SV-SRC-CAT-003-1", "SV-SRC-ARC-003-1"]
updated: "2026-08-03"
status: "accepted"
---

# 庫存釋放

## 摘要

訂單取消、支付超時或創建失敗時按冪等規則歸還鎖定庫存。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-CATALOG-INVENTORY-RELEASE 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[catalog/catalog-inventory-management|商品與庫存管理]]（REL-0043，證據 2 條）
- 協同支持 [[catalog/inventory-lock|庫存鎖定]]（REL-0059，證據 4 條）
- [庫存同步](../catalog/inventory-sync.md) 協同支持本知識（REL-0060，證據 2 條）
- 協同支持 [[catalog/reserved-inventory|鎖定庫存]]（REL-0281，證據 2 條）
- 由其實現 [[system/inventory-service|庫存服務]]（REL-0346，證據 2 條）

## 來源

- SRC-CAT-004：SV-SRC-CAT-004-1、SV-SRC-CAT-004-2
- SRC-CAT-001：SV-SRC-CAT-001-1
- SRC-CAT-003：SV-SRC-CAT-003-1
- SRC-ARC-003：SV-SRC-ARC-003-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
