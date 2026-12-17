---
knowledge_id: "K-CATALOG-INVENTORY-SYNC"
title: "庫存同步"
type: "process"
domain: "catalog"
sources: ["SRC-CAT-003", "SRC-CAT-001", "SRC-CAT-004", "SRC-CAT-005"]
source_versions: ["SV-SRC-CAT-003-1", "SV-SRC-CAT-001-1", "SV-SRC-CAT-004-2", "SV-SRC-CAT-005-1"]
updated: "2026-08-03"
status: "accepted"
---

# 庫存同步

## 摘要

門店和中心庫存變化通過版本化事件同步，並對亂序和重複事件執行校驗。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-CATALOG-INVENTORY-SYNC 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[catalog/catalog-inventory-management|商品與庫存管理]]（REL-0044，證據 2 條）
- 協同支持 [[catalog/inventory-release|庫存釋放]]（REL-0060，證據 2 條）
- [缺貨](../catalog/stockout.md) 協同支持本知識（REL-0061，證據 2 條）
- 協同支持 [[catalog/inventory-lock|庫存鎖定]]（REL-0282，證據 4 條）

## 來源

- SRC-CAT-003：SV-SRC-CAT-003-1
- SRC-CAT-001：SV-SRC-CAT-001-1
- SRC-CAT-004：SV-SRC-CAT-004-1、SV-SRC-CAT-004-2
- SRC-CAT-005：SV-SRC-CAT-005-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
