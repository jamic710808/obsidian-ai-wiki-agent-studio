---
knowledge_id: "K-SERVICE-TICKET"
title: "工單"
type: "data_object"
domain: "service"
sources: ["SRC-CS-003", "SRC-CS-001", "SRC-CS-002", "SRC-CS-005"]
source_versions: ["SV-SRC-CS-003-1", "SV-SRC-CS-001-1", "SV-SRC-CS-002-1", "SV-SRC-CS-005-2"]
updated: "2026-08-03"
status: "accepted"
---

# 工單

## 摘要

需要持續跟蹤、人工處理或跨團隊協作的服務記錄。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-SERVICE-TICKET 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[service/customer-service-management|客戶服務管理]]（REL-0136，證據 2 條）
- 協同支持 [[service/service-intent|服務意圖]]（REL-0152，證據 2 條）
- [工單狀態](../service/ticket-status.md) 協同支持本知識（REL-0153，證據 2 條）
- 協同支持 [[service/issue-category|問題分類]]（REL-0301，證據 2 條）
- [工單優先級](../service/ticket-priority.md) 協同支持本知識（REL-0303，證據 2 條）
- 由其實現 [[system/ticket-service|工單服務]]（REL-0370，證據 2 條）
- 受其約束 [[quality/document-sanitization|文檔安全處理]]（REL-0407，證據 2 條）

## 來源

- SRC-CS-003：SV-SRC-CS-003-1
- SRC-CS-001：SV-SRC-CS-001-1
- SRC-CS-002：SV-SRC-CS-002-1
- SRC-CS-005：SV-SRC-CS-005-1、SV-SRC-CS-005-2

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
