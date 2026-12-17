---
knowledge_id: "K-ORDER-PAYMENT-STATUS"
title: "支付狀態"
type: "concept"
domain: "order"
sources: ["SRC-ORD-004", "SRC-ORD-001", "SRC-ORD-005", "SRC-ARC-004"]
source_versions: ["SV-SRC-ORD-004-1", "SV-SRC-ORD-001-1", "SV-SRC-ORD-005-1", "SV-SRC-ARC-004-1"]
updated: "2026-08-03"
status: "accepted"
---

# 支付狀態

## 摘要

包括待支付、處理中、成功、失敗和已退款，並與訂單狀態分開記錄。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-ORDER-PAYMENT-STATUS 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[order/order-payment-management|訂單與支付管理]]（REL-0076，證據 2 條）
- 協同支持 [[order/payment-method|支付方式]]（REL-0092，證據 2 條）
- [支付回調](../order/payment-callback.md) 協同支持本知識（REL-0093，證據 2 條）
- 協同支持 [[order/payment|支付]]（REL-0290，證據 2 條）
- 由其實現 [[system/payment-service|支付服務]]（REL-0355，證據 2 條）

## 來源

- SRC-ORD-004：SV-SRC-ORD-004-1
- SRC-ORD-001：SV-SRC-ORD-001-1
- SRC-ORD-005：SV-SRC-ORD-005-1
- SRC-ARC-004：SV-SRC-ARC-004-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
