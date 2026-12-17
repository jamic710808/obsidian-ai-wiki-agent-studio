---
knowledge_id: "K-ORDER-REFUND"
title: "退款"
type: "process"
domain: "order"
sources: ["SRC-ORD-006", "SRC-ORD-001", "SRC-ORD-005"]
source_versions: ["SV-SRC-ORD-006-1", "SV-SRC-ORD-001-1", "SV-SRC-ORD-005-1"]
updated: "2026-08-03"
status: "accepted"
---

# 退款

## 摘要

把符合條件的已支付金額原路退回，並記錄申請、處理和到賬狀態。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-ORDER-REFUND 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[order/order-payment-management|訂單與支付管理]]（REL-0079，證據 2 條）
- 協同支持 [[order/idempotency-key|冪等鍵]]（REL-0095，證據 2 條）
- [退款狀態](../order/refund-status.md) 協同支持本知識（REL-0096，證據 2 條）

## 來源

- SRC-ORD-006：SV-SRC-ORD-006-1
- SRC-ORD-001：SV-SRC-ORD-001-1
- SRC-ORD-005：SV-SRC-ORD-005-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
