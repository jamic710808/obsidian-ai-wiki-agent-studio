---
knowledge_id: "K-FULFILLMENT-FULFILLMENT-AFTERSALES-MANAGEMENT"
title: "履約與售後管理"
type: "domain"
domain: "fulfillment"
sources: ["SRC-FUL-001", "SRC-FUL-002", "SRC-FUL-003", "SRC-FUL-004"]
source_versions: ["SV-SRC-FUL-001-1", "SV-SRC-FUL-002-1", "SV-SRC-FUL-003-1", "SV-SRC-FUL-004-1"]
updated: "2026-08-03"
status: "accepted"
---

# 履約與售後管理

## 摘要

負責配送、自提、物流狀態、簽收、退換貨、逆向物流和補償。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-FULFILLMENT-FULFILLMENT-AFTERSALES-MANAGEMENT 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- [履約單](../fulfillment/fulfillment-order.md) 屬於本知識（REL-0100，證據 2 條）
- [履約方式](../fulfillment/fulfillment-method.md) 屬於本知識（REL-0101，證據 2 條）
- [配送](../fulfillment/delivery.md) 屬於本知識（REL-0102，證據 2 條）
- [配送範圍](../fulfillment/delivery-area.md) 屬於本知識（REL-0103，證據 2 條）
- [承諾時效](../fulfillment/promised-time.md) 屬於本知識（REL-0104，證據 2 條）
- [門店自提](../fulfillment/store-pickup.md) 屬於本知識（REL-0105，證據 2 條）
- [取貨碼](../fulfillment/pickup-code.md) 屬於本知識（REL-0106，證據 2 條）
- [物流狀態](../fulfillment/logistics-status.md) 屬於本知識（REL-0107，證據 2 條）
- [物流事件](../fulfillment/logistics-event.md) 屬於本知識（REL-0108，證據 2 條）
- [簽收](../fulfillment/signoff.md) 屬於本知識（REL-0109，證據 2 條）
- [簽收異常](../fulfillment/signoff-exception.md) 屬於本知識（REL-0110，證據 2 條）
- [退貨申請](../fulfillment/return-request.md) 屬於本知識（REL-0111，證據 2 條）
- [退貨時限](../fulfillment/return-window.md) 屬於本知識（REL-0112，證據 4 條）
- [換貨申請](../fulfillment/exchange-request.md) 屬於本知識（REL-0113，證據 2 條）
- [逆向物流](../fulfillment/reverse-logistics.md) 屬於本知識（REL-0114，證據 2 條）
- [退貨質檢](../fulfillment/return-inspection.md) 屬於本知識（REL-0115，證據 2 條）
- [售後補償](../fulfillment/compensation.md) 屬於本知識（REL-0116，證據 2 條）
- 由其實現 [[system/fulfillment-service|履約服務]]（REL-0359，證據 2 條）
- 由其衡量 [[quality/graph-consistency|圖譜一致性]]（REL-0401，證據 2 條）
- [同城即時配送](../fulfillment/instant-delivery.md) 屬於本知識（REL-0433，證據 2 條）

## 來源

- SRC-FUL-001：SV-SRC-FUL-001-1
- SRC-FUL-002：SV-SRC-FUL-002-1
- SRC-FUL-003：SV-SRC-FUL-003-1
- SRC-FUL-004：SV-SRC-FUL-004-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
