---
knowledge_id: "K-ORDER-PAYMENT"
title: "支付"
type: "process"
domain: "order"
sources: ["SRC-ORD-004", "SRC-ORD-001", "SRC-ORD-003", "SRC-ARC-004"]
source_versions: ["SV-SRC-ORD-004-1", "SV-SRC-ORD-001-1", "SV-SRC-ORD-003-2", "SV-SRC-ARC-004-1"]
updated: "2026-08-03"
status: "accepted"
---

# 支付

## 摘要

客戶通過受支持渠道完成訂單金額支付，並由支付狀態驅動訂單後續處理。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-ORDER-PAYMENT 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[order/order-payment-management|訂單與支付管理]]（REL-0074，證據 2 條）
- 協同支持 [[order/cancel-window|取消窗口]]（REL-0090，證據 4 條）
- [支付方式](../order/payment-method.md) 協同支持本知識（REL-0091，證據 2 條）
- 協同支持 [[order/order-cancel|訂單取消]]（REL-0288，證據 2 條）
- [支付狀態](../order/payment-status.md) 協同支持本知識（REL-0290，證據 2 條）
- 由其實現 [[system/payment-service|支付服務]]（REL-0354，證據 2 條）
- 受其約束 [[quality/change-record|變更記錄]]（REL-0398，證據 2 條）

## 來源

- SRC-ORD-004：SV-SRC-ORD-004-1
- SRC-ORD-001：SV-SRC-ORD-001-1
- SRC-ORD-003：SV-SRC-ORD-003-1、SV-SRC-ORD-003-2
- SRC-ARC-004：SV-SRC-ARC-004-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
