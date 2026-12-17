---
knowledge_id: "K-ORDER-IDEMPOTENCY-KEY"
title: "冪等鍵"
type: "data_object"
domain: "order"
sources: ["SRC-ORD-005", "SRC-ORD-001", "SRC-ORD-006", "SRC-ARC-004"]
source_versions: ["SV-SRC-ORD-005-1", "SV-SRC-ORD-001-1", "SV-SRC-ORD-006-1", "SV-SRC-ARC-004-1"]
updated: "2026-08-03"
status: "accepted"
---

# 冪等鍵

## 摘要

用於識別重複的創建、回調、取消或退款請求，避免同一業務動作執行多次。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-ORDER-IDEMPOTENCY-KEY 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[order/order-payment-management|訂單與支付管理]]（REL-0078，證據 2 條）
- 協同支持 [[order/payment-callback|支付回調]]（REL-0094，證據 2 條）
- [退款](../order/refund.md) 協同支持本知識（REL-0095，證據 2 條）
- 由其實現 [[system/payment-service|支付服務]]（REL-0356，證據 2 條）
- 由其衡量 [[quality/answer-groundedness|回答有據性]]（REL-0399，證據 2 條）

## 來源

- SRC-ORD-005：SV-SRC-ORD-005-1
- SRC-ORD-001：SV-SRC-ORD-001-1
- SRC-ORD-006：SV-SRC-ORD-006-1
- SRC-ARC-004：SV-SRC-ARC-004-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
