---
knowledge_id: "K-ORDER-DISCOUNT-ALLOCATION"
title: "優惠分攤"
type: "rule"
domain: "order"
sources: ["SRC-ORD-007", "SRC-ORD-001", "SRC-ORD-006", "SRC-ORD-008"]
source_versions: ["SV-SRC-ORD-007-1", "SV-SRC-ORD-001-1", "SV-SRC-ORD-006-1", "SV-SRC-ORD-008-1"]
updated: "2026-08-03"
status: "accepted"
---

# 優惠分攤

## 摘要

將整單優惠按可解釋口徑分配到訂單項，用於部分退款和財務核對。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-ORDER-DISCOUNT-ALLOCATION 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[order/order-payment-management|訂單與支付管理]]（REL-0081，證據 2 條）
- 協同支持 [[order/refund-status|退款狀態]]（REL-0097，證據 2 條）
- [發票](../order/invoice.md) 協同支持本知識（REL-0098，證據 2 條）

## 來源

- SRC-ORD-007：SV-SRC-ORD-007-1
- SRC-ORD-001：SV-SRC-ORD-001-1
- SRC-ORD-006：SV-SRC-ORD-006-1
- SRC-ORD-008：SV-SRC-ORD-008-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
