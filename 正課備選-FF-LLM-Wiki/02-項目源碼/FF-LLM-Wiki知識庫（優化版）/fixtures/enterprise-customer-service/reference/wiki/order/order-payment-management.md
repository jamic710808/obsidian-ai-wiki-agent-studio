---
knowledge_id: "K-ORDER-ORDER-PAYMENT-MANAGEMENT"
title: "訂單與支付管理"
type: "domain"
domain: "order"
sources: ["SRC-ORD-001", "SRC-ORD-002", "SRC-ORD-003", "SRC-ORD-004"]
source_versions: ["SV-SRC-ORD-001-1", "SV-SRC-ORD-002-1", "SV-SRC-ORD-003-2", "SV-SRC-ORD-004-1"]
updated: "2026-08-03"
status: "accepted"
---

# 訂單與支付管理

## 摘要

負責訂單創建、狀態轉換、取消、支付、退款、優惠和發票規則。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-ORDER-ORDER-PAYMENT-MANAGEMENT 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- [訂單](../order/order.md) 屬於本知識（REL-0067，證據 2 條）
- [訂單項](../order/order-item.md) 屬於本知識（REL-0068，證據 2 條）
- [訂單狀態](../order/order-status.md) 屬於本知識（REL-0069，證據 2 條）
- [訂單創建](../order/order-create.md) 屬於本知識（REL-0070，證據 2 條）
- [訂單校驗](../order/order-validation.md) 屬於本知識（REL-0071，證據 2 條）
- [訂單取消](../order/order-cancel.md) 屬於本知識（REL-0072，證據 2 條）
- [取消窗口](../order/cancel-window.md) 屬於本知識（REL-0073，證據 4 條）
- [支付](../order/payment.md) 屬於本知識（REL-0074，證據 2 條）
- [支付方式](../order/payment-method.md) 屬於本知識（REL-0075，證據 2 條）
- [支付狀態](../order/payment-status.md) 屬於本知識（REL-0076，證據 2 條）
- [支付回調](../order/payment-callback.md) 屬於本知識（REL-0077，證據 2 條）
- [冪等鍵](../order/idempotency-key.md) 屬於本知識（REL-0078，證據 2 條）
- [退款](../order/refund.md) 屬於本知識（REL-0079，證據 2 條）
- [退款狀態](../order/refund-status.md) 屬於本知識（REL-0080，證據 2 條）
- [優惠分攤](../order/discount-allocation.md) 屬於本知識（REL-0081，證據 2 條）
- [發票](../order/invoice.md) 屬於本知識（REL-0082，證據 2 條）
- [訂單異常](../order/order-exception.md) 屬於本知識（REL-0083，證據 2 條）
- 由其實現 [[system/order-service|訂單服務]]（REL-0350，證據 2 條）
- 受其約束 [[quality/monitoring-alert|監控告警]]（REL-0396，證據 2 條）

## 來源

- SRC-ORD-001：SV-SRC-ORD-001-1
- SRC-ORD-002：SV-SRC-ORD-002-1
- SRC-ORD-003：SV-SRC-ORD-003-1、SV-SRC-ORD-003-2
- SRC-ORD-004：SV-SRC-ORD-004-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
