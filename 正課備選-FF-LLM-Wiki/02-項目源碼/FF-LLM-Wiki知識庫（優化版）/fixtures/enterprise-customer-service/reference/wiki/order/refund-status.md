---
knowledge_id: "K-ORDER-REFUND-STATUS"
title: "退款狀態"
type: "concept"
domain: "order"
sources: ["SRC-ORD-006", "SRC-ORD-001", "SRC-ORD-007", "SRC-ARC-004"]
source_versions: ["SV-SRC-ORD-006-1", "SV-SRC-ORD-001-1", "SV-SRC-ORD-007-1", "SV-SRC-ARC-004-1"]
updated: "2026-08-03"
status: "accepted"
---

# 退款狀態

## 摘要

包括待審核、處理中、成功和失敗，失敗時保留渠道原因與重試入口。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-ORDER-REFUND-STATUS 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[order/order-payment-management|訂單與支付管理]]（REL-0080，證據 2 條）
- 協同支持 [[order/refund|退款]]（REL-0096，證據 2 條）
- [優惠分攤](../order/discount-allocation.md) 協同支持本知識（REL-0097，證據 2 條）
- 由其實現 [[system/payment-service|支付服務]]（REL-0357，證據 2 條）

## 來源

- SRC-ORD-006：SV-SRC-ORD-006-1
- SRC-ORD-001：SV-SRC-ORD-001-1
- SRC-ORD-007：SV-SRC-ORD-007-1
- SRC-ARC-004：SV-SRC-ARC-004-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
