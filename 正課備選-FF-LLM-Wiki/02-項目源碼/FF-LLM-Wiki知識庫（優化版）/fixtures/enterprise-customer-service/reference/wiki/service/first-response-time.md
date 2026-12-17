---
knowledge_id: "K-SERVICE-FIRST-RESPONSE-TIME"
title: "首次響應時限"
type: "metric"
domain: "service"
sources: ["SRC-CS-005", "SRC-CS-001", "SRC-CS-003", "SRC-CS-006"]
source_versions: ["SV-SRC-CS-005-2", "SV-SRC-CS-001-1", "SV-SRC-CS-003-1", "SV-SRC-CS-006-1"]
updated: "2026-08-03"
status: "accepted"
---

# 首次響應時限

## 摘要

更新版本最高優先級工單應在五分鐘內首次響應，超時自動升級。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-SERVICE-FIRST-RESPONSE-TIME 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[service/customer-service-management|客戶服務管理]]（REL-0139，證據 4 條）
- 協同支持 [[service/ticket-priority|工單優先級]]（REL-0155，證據 4 條）
- [解決時長](../service/resolution-time.md) 協同支持本知識（REL-0156，證據 4 條）
- 協同支持 [[service/ticket-status|工單狀態]]（REL-0304，證據 4 條）
- [客戶身份核驗](../service/customer-verification.md) 協同支持本知識（REL-0306，證據 4 條）

## 來源

- SRC-CS-005：SV-SRC-CS-005-1、SV-SRC-CS-005-2
- SRC-CS-001：SV-SRC-CS-001-1
- SRC-CS-003：SV-SRC-CS-003-1
- SRC-CS-006：SV-SRC-CS-006-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
