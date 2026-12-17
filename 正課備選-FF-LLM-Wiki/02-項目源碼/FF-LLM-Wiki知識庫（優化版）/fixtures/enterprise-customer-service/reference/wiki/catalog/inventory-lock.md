---
knowledge_id: "K-CATALOG-INVENTORY-LOCK"
title: "庫存鎖定"
type: "process"
domain: "catalog"
sources: ["SRC-CAT-004", "SRC-CAT-001", "SRC-CAT-003"]
source_versions: ["SV-SRC-CAT-004-2", "SV-SRC-CAT-001-1", "SV-SRC-CAT-003-1"]
updated: "2026-08-03"
status: "accepted"
---

# 庫存鎖定

## 摘要

訂單校驗通過後鎖定所需 SKU；更新版本普通訂單鎖定十分鐘，支付處理中訂單執行補償檢查。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-CATALOG-INVENTORY-LOCK 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[catalog/catalog-inventory-management|商品與庫存管理]]（REL-0042，證據 4 條）
- 協同支持 [[catalog/reserved-inventory|鎖定庫存]]（REL-0058，證據 4 條）
- [庫存釋放](../catalog/inventory-release.md) 協同支持本知識（REL-0059，證據 4 條）
- 協同支持 [[catalog/available-inventory|可用庫存]]（REL-0280，證據 4 條）
- [庫存同步](../catalog/inventory-sync.md) 協同支持本知識（REL-0282，證據 4 條）

## 來源

- SRC-CAT-004：SV-SRC-CAT-004-1、SV-SRC-CAT-004-2
- SRC-CAT-001：SV-SRC-CAT-001-1
- SRC-CAT-003：SV-SRC-CAT-003-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
