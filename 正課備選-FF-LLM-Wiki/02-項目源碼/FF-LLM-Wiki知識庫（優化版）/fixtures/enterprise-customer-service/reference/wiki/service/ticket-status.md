---
knowledge_id: "K-SERVICE-TICKET-STATUS"
title: "工單狀態"
type: "concept"
domain: "service"
sources: ["SRC-CS-003", "SRC-CS-001", "SRC-CS-005", "SRC-CS-002"]
source_versions: ["SV-SRC-CS-003-1", "SV-SRC-CS-001-1", "SV-SRC-CS-005-2", "SV-SRC-CS-002-1"]
updated: "2026-08-03"
status: "accepted"
---

# 工單狀態

## 摘要

包括新建、處理中、等待客戶、等待協同、已解決和已關閉。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-SERVICE-TICKET-STATUS 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[service/customer-service-management|客戶服務管理]]（REL-0137，證據 2 條）
- 協同支持 [[service/ticket|工單]]（REL-0153，證據 2 條）
- [工單優先級](../service/ticket-priority.md) 協同支持本知識（REL-0154，證據 2 條）
- 協同支持 [[service/service-intent|服務意圖]]（REL-0302，證據 2 條）
- [首次響應時限](../service/first-response-time.md) 協同支持本知識（REL-0304，證據 4 條）

## 來源

- SRC-CS-003：SV-SRC-CS-003-1
- SRC-CS-001：SV-SRC-CS-001-1
- SRC-CS-005：SV-SRC-CS-005-1、SV-SRC-CS-005-2
- SRC-CS-002：SV-SRC-CS-002-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
