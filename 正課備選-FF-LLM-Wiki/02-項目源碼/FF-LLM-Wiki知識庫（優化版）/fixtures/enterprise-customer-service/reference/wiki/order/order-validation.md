---
knowledge_id: "K-ORDER-ORDER-VALIDATION"
title: "訂單校驗"
type: "process"
domain: "order"
sources: ["SRC-ORD-002", "SRC-ORD-001", "SRC-ORD-003"]
source_versions: ["SV-SRC-ORD-002-1", "SV-SRC-ORD-001-1", "SV-SRC-ORD-003-2"]
updated: "2026-08-03"
status: "accepted"
---

# 訂單校驗

## 摘要

按商品狀態、庫存、價格、客戶身份和履約信息順序確認訂單可創建。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-ORDER-ORDER-VALIDATION 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[order/order-payment-management|訂單與支付管理]]（REL-0071，證據 2 條）
- 協同支持 [[order/order-create|訂單創建]]（REL-0087，證據 2 條）
- [訂單取消](../order/order-cancel.md) 協同支持本知識（REL-0088，證據 2 條）
- 協同支持 [[order/order-status|訂單狀態]]（REL-0285，證據 2 條）
- [取消窗口](../order/cancel-window.md) 協同支持本知識（REL-0287，證據 4 條）

## 來源

- SRC-ORD-002：SV-SRC-ORD-002-1
- SRC-ORD-001：SV-SRC-ORD-001-1
- SRC-ORD-003：SV-SRC-ORD-003-1、SV-SRC-ORD-003-2

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
