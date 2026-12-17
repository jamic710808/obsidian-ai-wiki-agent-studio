---
knowledge_id: "K-SERVICE-ANSWER-DRAFT"
title: "回答草稿"
type: "data_object"
domain: "service"
sources: ["SRC-CS-007", "SRC-CS-001", "SRC-CS-004", "SRC-ARC-006"]
source_versions: ["SV-SRC-CS-007-1", "SV-SRC-CS-001-1", "SV-SRC-CS-004-1", "SV-SRC-ARC-006-1"]
updated: "2026-08-03"
status: "accepted"
---

# 回答草稿

## 摘要

基於當前知識版本和檢索證據生成、尚待輸出或確認的回答內容。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-SERVICE-ANSWER-DRAFT 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[service/customer-service-management|客戶服務管理]]（REL-0144，證據 2 條）
- 協同支持 [[service/collaboration-task|協同任務]]（REL-0160，證據 2 條）
- [帶引用回答](../service/cited-answer.md) 協同支持本知識（REL-0161，證據 2 條）
- 由其實現 [[system/qa-service|問答服務]]（REL-0374，證據 2 條）
- 受其約束 [[quality/monitoring-alert|監控告警]]（REL-0409，證據 2 條）

## 來源

- SRC-CS-007：SV-SRC-CS-007-1
- SRC-CS-001：SV-SRC-CS-001-1
- SRC-CS-004：SV-SRC-CS-004-1
- SRC-ARC-006：SV-SRC-ARC-006-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
