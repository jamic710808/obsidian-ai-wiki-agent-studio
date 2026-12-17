---
knowledge_id: "K-ORDER-ORDER-ITEM"
title: "訂單項"
type: "data_object"
domain: "order"
sources: ["SRC-ORD-002", "SRC-ORD-001", "SRC-ARC-002"]
source_versions: ["SV-SRC-ORD-002-1", "SV-SRC-ORD-001-1", "SV-SRC-ARC-002-1"]
updated: "2026-08-03"
status: "accepted"
---

# 訂單項

## 摘要

記錄某個 SKU 的購買數量、成交價格、優惠分攤和履約信息。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-ORDER-ORDER-ITEM 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[order/order-payment-management|訂單與支付管理]]（REL-0068，證據 2 條）
- 協同支持 [[order/order|訂單]]（REL-0084，證據 2 條）
- [訂單狀態](../order/order-status.md) 協同支持本知識（REL-0085，證據 2 條）
- [訂單創建](../order/order-create.md) 協同支持本知識（REL-0284，證據 2 條）
- 由其實現 [[system/order-service|訂單服務]]（REL-0351，證據 2 條）

## 來源

- SRC-ORD-002：SV-SRC-ORD-002-1
- SRC-ORD-001：SV-SRC-ORD-001-1
- SRC-ARC-002：SV-SRC-ARC-002-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
