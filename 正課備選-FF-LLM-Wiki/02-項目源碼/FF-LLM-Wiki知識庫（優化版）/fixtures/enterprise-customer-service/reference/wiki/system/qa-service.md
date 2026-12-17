---
knowledge_id: "K-SYSTEM-QA-SERVICE"
title: "問答服務"
type: "component"
domain: "system"
sources: ["SRC-ARC-006", "SRC-ARC-001", "SRC-ARC-002", "SRC-ARC-003"]
source_versions: ["SV-SRC-ARC-006-1", "SV-SRC-ARC-001-1", "SV-SRC-ARC-002-1", "SV-SRC-ARC-003-1"]
updated: "2026-08-03"
status: "accepted"
---

# 問答服務

## 摘要

協調問題、檢索、證據篩選、模型生成、引用和歷史回答保存。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-SYSTEM-QA-SERVICE 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[system/system-interface-architecture|系統與接口架構]]（REL-0204，證據 2 條）
- 協同支持 [[system/graph-service|圖譜服務]]（REL-0220，證據 2 條）
- [訂單服務](../system/order-service.md) 協同支持本知識（REL-0221，證據 2 條）
- 協同支持 [[system/knowledge-service|知識服務]]（REL-0319，證據 2 條）
- [庫存服務](../system/inventory-service.md) 協同支持本知識（REL-0321，證據 2 條）
- [服務目標](../project/service-level-objective.md) 由其實現本知識（REL-0337，證據 2 條）
- [回答草稿](../service/answer-draft.md) 由其實現本知識（REL-0374，證據 2 條）
- [回答生成](../knowledge/answer-generation.md) 由其實現本知識（REL-0384，證據 2 條）
- [連接測試](../knowledge/connection-test.md) 由其實現本知識（REL-0385，證據 4 條）
- 受其約束 [[quality/recovery-runbook|恢復手冊]]（REL-0427，證據 2 條）

## 來源

- SRC-ARC-006：SV-SRC-ARC-006-1
- SRC-ARC-001：SV-SRC-ARC-001-1
- SRC-ARC-002：SV-SRC-ARC-002-1
- SRC-ARC-003：SV-SRC-ARC-003-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
