---
knowledge_id: "K-ORDER-PAYMENT-METHOD"
title: "支付方式"
type: "concept"
domain: "order"
sources: ["SRC-ORD-004", "SRC-ORD-001", "SRC-ORD-003", "SRC-ORD-005"]
source_versions: ["SV-SRC-ORD-004-1", "SV-SRC-ORD-001-1", "SV-SRC-ORD-003-2", "SV-SRC-ORD-005-1"]
updated: "2026-08-03"
status: "accepted"
---

# 支付方式

## 摘要

表示訂單使用的支付渠道及其可用範圍、費用和退款能力。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-ORDER-PAYMENT-METHOD 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[order/order-payment-management|訂單與支付管理]]（REL-0075，證據 2 條）
- 協同支持 [[order/payment|支付]]（REL-0091，證據 2 條）
- [支付狀態](../order/payment-status.md) 協同支持本知識（REL-0092，證據 2 條）
- 協同支持 [[order/cancel-window|取消窗口]]（REL-0289，證據 4 條）
- [支付回調](../order/payment-callback.md) 協同支持本知識（REL-0291，證據 2 條）

## 來源

- SRC-ORD-004：SV-SRC-ORD-004-1
- SRC-ORD-001：SV-SRC-ORD-001-1
- SRC-ORD-003：SV-SRC-ORD-003-1、SV-SRC-ORD-003-2
- SRC-ORD-005：SV-SRC-ORD-005-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
