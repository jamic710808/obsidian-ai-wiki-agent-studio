---
knowledge_id: "K-FULFILLMENT-EXCHANGE-REQUEST"
title: "換貨申請"
type: "process"
domain: "fulfillment"
sources: ["SRC-AFS-002", "SRC-FUL-001", "SRC-AFS-001", "SRC-AFS-003"]
source_versions: ["SV-SRC-AFS-002-1", "SV-SRC-FUL-001-1", "SV-SRC-AFS-001-2", "SV-SRC-AFS-003-1"]
updated: "2026-08-03"
status: "accepted"
---

# 換貨申請

## 摘要

客戶在資格和庫存滿足時提出以同商品其他合格 SKU 替換原訂單項。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-FULFILLMENT-EXCHANGE-REQUEST 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[fulfillment/fulfillment-aftersales-management|履約與售後管理]]（REL-0113，證據 2 條）
- 協同支持 [[fulfillment/return-window|退貨時限]]（REL-0129，證據 4 條）
- [逆向物流](../fulfillment/reverse-logistics.md) 協同支持本知識（REL-0130，證據 2 條）
- 由其實現 [[system/fulfillment-service|履約服務]]（REL-0366，證據 2 條）

## 來源

- SRC-AFS-002：SV-SRC-AFS-002-1
- SRC-FUL-001：SV-SRC-FUL-001-1
- SRC-AFS-001：SV-SRC-AFS-001-1、SV-SRC-AFS-001-2
- SRC-AFS-003：SV-SRC-AFS-003-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
