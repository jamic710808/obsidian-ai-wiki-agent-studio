---
knowledge_id: "K-FULFILLMENT-SIGNOFF-EXCEPTION"
title: "簽收異常"
type: "incident"
domain: "fulfillment"
sources: ["SRC-FUL-005", "SRC-FUL-001", "SRC-AFS-001"]
source_versions: ["SV-SRC-FUL-005-1", "SV-SRC-FUL-001-1", "SV-SRC-AFS-001-2"]
updated: "2026-08-03"
status: "accepted"
---

# 簽收異常

## 摘要

包括未收到卻顯示簽收、破損、少件和錯誤交付，需要核查物流證據。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-FULFILLMENT-SIGNOFF-EXCEPTION 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[fulfillment/fulfillment-aftersales-management|履約與售後管理]]（REL-0110，證據 2 條）
- 協同支持 [[fulfillment/signoff|簽收]]（REL-0126，證據 2 條）
- [退貨申請](../fulfillment/return-request.md) 協同支持本知識（REL-0127，證據 2 條）

## 來源

- SRC-FUL-005：SV-SRC-FUL-005-1
- SRC-FUL-001：SV-SRC-FUL-001-1
- SRC-AFS-001：SV-SRC-AFS-001-1、SV-SRC-AFS-001-2

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
