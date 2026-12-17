---
knowledge_id: "K-FULFILLMENT-STORE-PICKUP"
title: "門店自提"
type: "process"
domain: "fulfillment"
sources: ["SRC-FUL-003", "SRC-FUL-001", "SRC-FUL-002", "SRC-FUL-004"]
source_versions: ["SV-SRC-FUL-003-1", "SV-SRC-FUL-001-1", "SV-SRC-FUL-002-1", "SV-SRC-FUL-004-1"]
updated: "2026-08-03"
status: "accepted"
---

# 門店自提

## 摘要

門店完成備貨後通知客戶，客戶核驗身份和取貨碼後完成核銷。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-FULFILLMENT-STORE-PICKUP 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[fulfillment/fulfillment-aftersales-management|履約與售後管理]]（REL-0105，證據 2 條）
- 協同支持 [[fulfillment/promised-time|承諾時效]]（REL-0121，證據 2 條）
- [取貨碼](../fulfillment/pickup-code.md) 協同支持本知識（REL-0122，證據 2 條）
- 協同支持 [[fulfillment/delivery-area|配送範圍]]（REL-0295，證據 2 條）
- [物流狀態](../fulfillment/logistics-status.md) 協同支持本知識（REL-0297，證據 2 條）
- 由其實現 [[system/fulfillment-service|履約服務]]（REL-0362，證據 2 條）

## 來源

- SRC-FUL-003：SV-SRC-FUL-003-1
- SRC-FUL-001：SV-SRC-FUL-001-1
- SRC-FUL-002：SV-SRC-FUL-002-1
- SRC-FUL-004：SV-SRC-FUL-004-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
