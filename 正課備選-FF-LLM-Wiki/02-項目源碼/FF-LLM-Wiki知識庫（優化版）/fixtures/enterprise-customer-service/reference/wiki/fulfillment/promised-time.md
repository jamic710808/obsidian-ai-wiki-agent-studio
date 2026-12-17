---
knowledge_id: "K-FULFILLMENT-PROMISED-TIME"
title: "承諾時效"
type: "metric"
domain: "fulfillment"
sources: ["SRC-FUL-002", "SRC-FUL-001", "SRC-FUL-003"]
source_versions: ["SV-SRC-FUL-002-1", "SV-SRC-FUL-001-1", "SV-SRC-FUL-003-1"]
updated: "2026-08-03"
status: "accepted"
---

# 承諾時效

## 摘要

在下單時向客戶確認的預計送達時間，並用於識別延遲。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-FULFILLMENT-PROMISED-TIME 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[fulfillment/fulfillment-aftersales-management|履約與售後管理]]（REL-0104，證據 2 條）
- 協同支持 [[fulfillment/delivery-area|配送範圍]]（REL-0120，證據 2 條）
- [門店自提](../fulfillment/store-pickup.md) 協同支持本知識（REL-0121，證據 2 條）
- 協同支持 [[fulfillment/delivery|配送]]（REL-0294，證據 2 條）
- [取貨碼](../fulfillment/pickup-code.md) 協同支持本知識（REL-0296，證據 2 條）

## 來源

- SRC-FUL-002：SV-SRC-FUL-002-1
- SRC-FUL-001：SV-SRC-FUL-001-1
- SRC-FUL-003：SV-SRC-FUL-003-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
