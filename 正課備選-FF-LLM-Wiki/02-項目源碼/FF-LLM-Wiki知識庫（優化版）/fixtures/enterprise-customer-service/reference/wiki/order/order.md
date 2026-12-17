---
knowledge_id: "K-ORDER-ORDER"
title: "訂單"
type: "data_object"
domain: "order"
sources: ["SRC-ORD-001", "SRC-ORD-002"]
source_versions: ["SV-SRC-ORD-001-1", "SV-SRC-ORD-002-1"]
updated: "2026-08-03"
status: "accepted"
---

# 訂單

## 摘要

記錄客戶、訂單項、金額、履約方式、支付和售後狀態的核心業務對象。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-ORDER-ORDER 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[order/order-payment-management|訂單與支付管理]]（REL-0067，證據 2 條）
- [訂單項](../order/order-item.md) 協同支持本知識（REL-0084，證據 2 條）
- [訂單狀態](../order/order-status.md) 協同支持本知識（REL-0283，證據 2 條）

## 來源

- SRC-ORD-001：SV-SRC-ORD-001-1
- SRC-ORD-002：SV-SRC-ORD-002-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
