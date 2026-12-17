---
knowledge_id: "K-FULFILLMENT-SIGNOFF"
title: "簽收"
type: "process"
domain: "fulfillment"
sources: ["SRC-FUL-005", "SRC-FUL-001", "SRC-FUL-004", "SRC-ARC-001"]
source_versions: ["SV-SRC-FUL-005-1", "SV-SRC-FUL-001-1", "SV-SRC-FUL-004-1", "SV-SRC-ARC-001-1"]
updated: "2026-08-03"
status: "accepted"
---

# 簽收

## 摘要

確認商品已經交付客戶或授權收件人，並結束正向配送。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-FULFILLMENT-SIGNOFF 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[fulfillment/fulfillment-aftersales-management|履約與售後管理]]（REL-0109，證據 2 條）
- 協同支持 [[fulfillment/logistics-event|物流事件]]（REL-0125，證據 2 條）
- [簽收異常](../fulfillment/signoff-exception.md) 協同支持本知識（REL-0126，證據 2 條）
- 協同支持 [[fulfillment/logistics-status|物流狀態]]（REL-0299，證據 2 條）
- 由其實現 [[system/fulfillment-service|履約服務]]（REL-0364，證據 2 條）

## 來源

- SRC-FUL-005：SV-SRC-FUL-005-1
- SRC-FUL-001：SV-SRC-FUL-001-1
- SRC-FUL-004：SV-SRC-FUL-004-1
- SRC-ARC-001：SV-SRC-ARC-001-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
