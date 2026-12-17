---
knowledge_id: "K-CATALOG-INVENTORY-EXCEPTION"
title: "庫存異常"
type: "incident"
domain: "catalog"
sources: ["SRC-CAT-008", "SRC-CAT-001", "SRC-CAT-007"]
source_versions: ["SV-SRC-CAT-008-1", "SV-SRC-CAT-001-1", "SV-SRC-CAT-007-1"]
updated: "2026-08-03"
status: "accepted"
---

# 庫存異常

## 摘要

包括負庫存、長時間未同步、鎖定未釋放和門店賬實不符等需要恢復的問題。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-CATALOG-INVENTORY-EXCEPTION 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[catalog/catalog-inventory-management|商品與庫存管理]]（REL-0050，證據 2 條）
- 協同支持 [[catalog/product-correction|商品信息糾錯]]（REL-0066，證據 2 條）

## 來源

- SRC-CAT-008：SV-SRC-CAT-008-1
- SRC-CAT-001：SV-SRC-CAT-001-1
- SRC-CAT-007：SV-SRC-CAT-007-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
