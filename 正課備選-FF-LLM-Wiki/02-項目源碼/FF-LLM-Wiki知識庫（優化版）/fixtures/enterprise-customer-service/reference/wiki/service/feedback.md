---
knowledge_id: "K-SERVICE-FEEDBACK"
title: "客戶反饋"
type: "data_object"
domain: "service"
sources: ["SRC-CS-008", "SRC-CS-001", "SRC-CS-002", "SRC-ARC-005"]
source_versions: ["SV-SRC-CS-008-1", "SV-SRC-CS-001-1", "SV-SRC-CS-002-1", "SV-SRC-ARC-005-1"]
updated: "2026-08-03"
status: "accepted"
---

# 客戶反饋

## 摘要

記錄客戶對回答、處理過程和結果的評價、原因與補充說明。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-SERVICE-FEEDBACK 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[service/customer-service-management|客戶服務管理]]（REL-0148，證據 2 條）
- 協同支持 [[service/customer-confirmation|客戶確認]]（REL-0164，證據 2 條）
- [服務關閉](../service/service-closure.md) 協同支持本知識（REL-0165，證據 2 條）
- 由其實現 [[system/ticket-service|工單服務]]（REL-0376，證據 2 條）
- 受其約束 [[quality/recovery-runbook|恢復手冊]]（REL-0410，證據 2 條）

## 來源

- SRC-CS-008：SV-SRC-CS-008-1
- SRC-CS-001：SV-SRC-CS-001-1
- SRC-CS-002：SV-SRC-CS-002-1
- SRC-ARC-005：SV-SRC-ARC-005-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
