---
knowledge_id: "K-SERVICE-CUSTOMER-SERVICE-MANAGEMENT"
title: "客戶服務管理"
type: "domain"
domain: "service"
sources: ["SRC-CS-001", "SRC-CS-002", "SRC-CS-003", "SRC-CS-005"]
source_versions: ["SV-SRC-CS-001-1", "SV-SRC-CS-002-1", "SV-SRC-CS-003-1", "SV-SRC-CS-005-2"]
updated: "2026-08-03"
status: "accepted"
---

# 客戶服務管理

## 摘要

負責問題分類、請求受理、工單流轉、人工升級、引用回答和反饋閉環。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-SERVICE-CUSTOMER-SERVICE-MANAGEMENT 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- [服務請求](../service/service-request.md) 屬於本知識（REL-0133，證據 2 條）
- [問題分類](../service/issue-category.md) 屬於本知識（REL-0134，證據 2 條）
- [服務意圖](../service/service-intent.md) 屬於本知識（REL-0135，證據 2 條）
- [工單](../service/ticket.md) 屬於本知識（REL-0136，證據 2 條）
- [工單狀態](../service/ticket-status.md) 屬於本知識（REL-0137，證據 2 條）
- [工單優先級](../service/ticket-priority.md) 屬於本知識（REL-0138，證據 2 條）
- [首次響應時限](../service/first-response-time.md) 屬於本知識（REL-0139，證據 4 條）
- [解決時長](../service/resolution-time.md) 屬於本知識（REL-0140，證據 2 條）
- [客戶身份核驗](../service/customer-verification.md) 屬於本知識（REL-0141，證據 2 條）
- [人工升級](../service/manual-escalation.md) 屬於本知識（REL-0142，證據 2 條）
- [協同任務](../service/collaboration-task.md) 屬於本知識（REL-0143，證據 2 條）
- [回答草稿](../service/answer-draft.md) 屬於本知識（REL-0144，證據 2 條）
- [帶引用回答](../service/cited-answer.md) 屬於本知識（REL-0145，證據 2 條）
- [引用](../service/citation.md) 屬於本知識（REL-0146，證據 2 條）
- [客戶確認](../service/customer-confirmation.md) 屬於本知識（REL-0147，證據 2 條）
- [客戶反饋](../service/feedback.md) 屬於本知識（REL-0148，證據 2 條）
- [服務關閉](../service/service-closure.md) 屬於本知識（REL-0149，證據 2 條）
- 由其實現 [[system/ticket-service|工單服務]]（REL-0368，證據 2 條）
- 受其約束 [[quality/masking-policy|脫敏規則]]（REL-0406，證據 2 條）

## 來源

- SRC-CS-001：SV-SRC-CS-001-1
- SRC-CS-002：SV-SRC-CS-002-1
- SRC-CS-003：SV-SRC-CS-003-1
- SRC-CS-005：SV-SRC-CS-005-1、SV-SRC-CS-005-2

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
