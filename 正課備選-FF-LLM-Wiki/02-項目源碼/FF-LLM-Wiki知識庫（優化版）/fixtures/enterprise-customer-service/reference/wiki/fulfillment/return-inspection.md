---
knowledge_id: "K-FULFILLMENT-RETURN-INSPECTION"
title: "退貨質檢"
type: "process"
domain: "fulfillment"
sources: ["SRC-AFS-003", "SRC-FUL-001", "SRC-AFS-004", "SRC-ARC-003"]
source_versions: ["SV-SRC-AFS-003-1", "SV-SRC-FUL-001-1", "SV-SRC-AFS-004-1", "SV-SRC-ARC-003-1"]
updated: "2026-08-03"
status: "accepted"
---

# 退貨質檢

## 摘要

核對退回商品身份、完整性、使用情況和可再銷售狀態。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-FULFILLMENT-RETURN-INSPECTION 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[fulfillment/fulfillment-aftersales-management|履約與售後管理]]（REL-0115，證據 2 條）
- 協同支持 [[fulfillment/reverse-logistics|逆向物流]]（REL-0131，證據 2 條）
- [售後補償](../fulfillment/compensation.md) 協同支持本知識（REL-0132，證據 2 條）
- 由其實現 [[system/inventory-service|庫存服務]]（REL-0367，證據 2 條）
- 受其約束 [[quality/source-integrity|來源完整性]]（REL-0405，證據 2 條）

## 來源

- SRC-AFS-003：SV-SRC-AFS-003-1
- SRC-FUL-001：SV-SRC-FUL-001-1
- SRC-AFS-004：SV-SRC-AFS-004-1
- SRC-ARC-003：SV-SRC-ARC-003-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
