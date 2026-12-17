---
knowledge_id: "K-ORDER-CANCEL-WINDOW"
title: "取消窗口"
type: "rule"
domain: "order"
sources: ["SRC-ORD-003", "SRC-ORD-001", "SRC-ORD-004", "SRC-ORD-002"]
source_versions: ["SV-SRC-ORD-003-2", "SV-SRC-ORD-001-1", "SV-SRC-ORD-004-1", "SV-SRC-ORD-002-1"]
updated: "2026-08-03"
status: "accepted"
---

# 取消窗口

## 摘要

更新版本待支付訂單可在創建後二十分鐘內自助取消；支付處理中需要人工確認支付結果。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-ORDER-CANCEL-WINDOW 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[order/order-payment-management|訂單與支付管理]]（REL-0073，證據 4 條）
- 協同支持 [[order/order-cancel|訂單取消]]（REL-0089，證據 4 條）
- [支付](../order/payment.md) 協同支持本知識（REL-0090，證據 4 條）
- 協同支持 [[order/order-validation|訂單校驗]]（REL-0287，證據 4 條）
- [支付方式](../order/payment-method.md) 協同支持本知識（REL-0289，證據 4 條）

## 來源

- SRC-ORD-003：SV-SRC-ORD-003-1、SV-SRC-ORD-003-2
- SRC-ORD-001：SV-SRC-ORD-001-1
- SRC-ORD-004：SV-SRC-ORD-004-1
- SRC-ORD-002：SV-SRC-ORD-002-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
