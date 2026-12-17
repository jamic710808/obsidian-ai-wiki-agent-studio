---
knowledge_id: "K-CATALOG-STORE-ORDER-TRANSFER"
title: "門店缺貨轉單"
type: "process"
domain: "catalog"
sources: ["SRC-CAT-009", "SRC-CAT-001", "SRC-ARC-003", "SRC-CAT-005"]
source_versions: ["SV-SRC-CAT-009-1", "SV-SRC-CAT-001-1", "SV-SRC-ARC-003-1", "SV-SRC-CAT-005-1"]
updated: "2026-08-03"
status: "accepted"
---

# 門店缺貨轉單

## 摘要

原履約門店確認缺貨後，篩選可履約門店、徵得客戶確認並重新鎖定庫存。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-CATALOG-STORE-ORDER-TRANSFER 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[catalog/catalog-inventory-management|商品與庫存管理]]（REL-0436，證據 2 條）
- 由其實現 [[system/inventory-service|庫存服務]]（REL-0437，證據 2 條）
- 依賴 [[catalog/stockout|缺貨]]（REL-0438，證據 2 條）

## 來源

- SRC-CAT-009：SV-SRC-CAT-009-1
- SRC-CAT-001：SV-SRC-CAT-001-1
- SRC-ARC-003：SV-SRC-ARC-003-1
- SRC-CAT-005：SV-SRC-CAT-005-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
