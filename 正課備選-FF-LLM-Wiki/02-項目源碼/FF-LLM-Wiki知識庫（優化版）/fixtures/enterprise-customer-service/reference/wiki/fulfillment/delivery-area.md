---
knowledge_id: "K-FULFILLMENT-DELIVERY-AREA"
title: "配送範圍"
type: "rule"
domain: "fulfillment"
sources: ["SRC-FUL-002", "SRC-FUL-001", "SRC-FUL-003", "SRC-ARC-001"]
source_versions: ["SV-SRC-FUL-002-1", "SV-SRC-FUL-001-1", "SV-SRC-FUL-003-1", "SV-SRC-ARC-001-1"]
updated: "2026-08-03"
status: "accepted"
---

# 配送範圍

## 摘要

根據地址、門店服務能力、商品限制和承運能力判斷是否可配送。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-FULFILLMENT-DELIVERY-AREA 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[fulfillment/fulfillment-aftersales-management|履約與售後管理]]（REL-0103，證據 2 條）
- 協同支持 [[fulfillment/delivery|配送]]（REL-0119，證據 2 條）
- [承諾時效](../fulfillment/promised-time.md) 協同支持本知識（REL-0120，證據 2 條）
- 協同支持 [[fulfillment/fulfillment-method|履約方式]]（REL-0293，證據 2 條）
- [門店自提](../fulfillment/store-pickup.md) 協同支持本知識（REL-0295，證據 2 條）
- 由其實現 [[system/fulfillment-service|履約服務]]（REL-0361，證據 2 條）
- 由其衡量 [[quality/compile-success-rate|編譯成功率]]（REL-0402，證據 2 條）
- [同城即時配送](../fulfillment/instant-delivery.md) 依賴本知識（REL-0435，證據 2 條）

## 來源

- SRC-FUL-002：SV-SRC-FUL-002-1
- SRC-FUL-001：SV-SRC-FUL-001-1
- SRC-FUL-003：SV-SRC-FUL-003-1
- SRC-ARC-001：SV-SRC-ARC-001-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
