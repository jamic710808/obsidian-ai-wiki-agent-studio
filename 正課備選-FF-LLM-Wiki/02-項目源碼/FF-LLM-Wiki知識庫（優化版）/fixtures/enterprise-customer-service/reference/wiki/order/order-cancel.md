---
knowledge_id: "K-ORDER-ORDER-CANCEL"
title: "訂單取消"
type: "process"
domain: "order"
sources: ["SRC-ORD-003", "SRC-ORD-001", "SRC-ORD-002", "SRC-ORD-004"]
source_versions: ["SV-SRC-ORD-003-2", "SV-SRC-ORD-001-1", "SV-SRC-ORD-002-1", "SV-SRC-ORD-004-1"]
updated: "2026-08-03"
status: "accepted"
---

# 訂單取消

## 摘要

在允許狀態和時限內關閉訂單，並觸發庫存釋放和必要的退款。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-ORDER-ORDER-CANCEL 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[order/order-payment-management|訂單與支付管理]]（REL-0072，證據 2 條）
- 協同支持 [[order/order-validation|訂單校驗]]（REL-0088，證據 2 條）
- [取消窗口](../order/cancel-window.md) 協同支持本知識（REL-0089，證據 4 條）
- 協同支持 [[order/order-create|訂單創建]]（REL-0286，證據 2 條）
- [支付](../order/payment.md) 協同支持本知識（REL-0288，證據 2 條）
- 由其實現 [[system/order-service|訂單服務]]（REL-0353，證據 2 條）

## 來源

- SRC-ORD-003：SV-SRC-ORD-003-1、SV-SRC-ORD-003-2
- SRC-ORD-001：SV-SRC-ORD-001-1
- SRC-ORD-002：SV-SRC-ORD-002-1
- SRC-ORD-004：SV-SRC-ORD-004-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
