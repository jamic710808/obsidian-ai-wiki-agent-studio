---
knowledge_id: "K-ORDER-INVOICE"
title: "發票"
type: "data_object"
domain: "order"
sources: ["SRC-ORD-008", "SRC-ORD-001", "SRC-ORD-007", "SRC-ORD-009"]
source_versions: ["SV-SRC-ORD-008-1", "SV-SRC-ORD-001-1", "SV-SRC-ORD-007-1", "SV-SRC-ORD-009-1"]
updated: "2026-08-03"
status: "accepted"
---

# 發票

## 摘要

記錄開票抬頭、稅號、金額、狀態以及紅沖和重新開具關係。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-ORDER-INVOICE 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[order/order-payment-management|訂單與支付管理]]（REL-0082，證據 2 條）
- 協同支持 [[order/discount-allocation|優惠分攤]]（REL-0098，證據 2 條）
- [訂單異常](../order/order-exception.md) 協同支持本知識（REL-0099，證據 2 條）
- 由其實現 [[system/order-service|訂單服務]]（REL-0358，證據 2 條）
- 由其衡量 [[quality/citation-accuracy|引用準確率]]（REL-0400，證據 2 條）

## 來源

- SRC-ORD-008：SV-SRC-ORD-008-1
- SRC-ORD-001：SV-SRC-ORD-001-1
- SRC-ORD-007：SV-SRC-ORD-007-1
- SRC-ORD-009：SV-SRC-ORD-009-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
