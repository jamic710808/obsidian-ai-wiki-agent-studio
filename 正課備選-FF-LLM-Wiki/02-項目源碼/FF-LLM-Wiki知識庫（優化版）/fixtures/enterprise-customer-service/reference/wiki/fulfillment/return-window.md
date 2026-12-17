---
knowledge_id: "K-FULFILLMENT-RETURN-WINDOW"
title: "退貨時限"
type: "rule"
domain: "fulfillment"
sources: ["SRC-AFS-001", "SRC-FUL-001", "SRC-AFS-002"]
source_versions: ["SV-SRC-AFS-001-2", "SV-SRC-FUL-001-1", "SV-SRC-AFS-002-1"]
updated: "2026-08-03"
status: "accepted"
---

# 退貨時限

## 摘要

更新版本符合條件的商品可在簽收後十五個自然日內申請無理由退貨；法定和業務例外仍按清單處理。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-FULFILLMENT-RETURN-WINDOW 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[fulfillment/fulfillment-aftersales-management|履約與售後管理]]（REL-0112，證據 4 條）
- 協同支持 [[fulfillment/return-request|退貨申請]]（REL-0128，證據 4 條）
- [換貨申請](../fulfillment/exchange-request.md) 協同支持本知識（REL-0129，證據 4 條）

## 來源

- SRC-AFS-001：SV-SRC-AFS-001-1、SV-SRC-AFS-001-2
- SRC-FUL-001：SV-SRC-FUL-001-1
- SRC-AFS-002：SV-SRC-AFS-002-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
