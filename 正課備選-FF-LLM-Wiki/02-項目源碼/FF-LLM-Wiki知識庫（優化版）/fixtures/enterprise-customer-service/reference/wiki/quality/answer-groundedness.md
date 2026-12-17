---
knowledge_id: "K-QUALITY-ANSWER-GROUNDEDNESS"
title: "回答有據性"
type: "metric"
domain: "quality"
sources: ["SRC-QA-001", "SRC-PROJ-001", "SRC-ORD-005", "SRC-KM-002"]
source_versions: ["SV-SRC-QA-001-1", "SV-SRC-PROJ-001-1", "SV-SRC-ORD-005-1", "SV-SRC-KM-002-1"]
updated: "2026-08-03"
status: "accepted"
---

# 回答有據性

## 摘要

衡量回答中的可驗證結論是否由採用的來源證據支持。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-QUALITY-ANSWER-GROUNDEDNESS 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[quality/quality-security-operations|質量、安全與運營管理]]（REL-0232，證據 2 條）
- [引用準確率](../quality/citation-accuracy.md) 協同支持本知識（REL-0249，證據 2 條）
- [關係證據覆蓋率](../quality/relation-coverage.md) 協同支持本知識（REL-0324，證據 2 條）
- [客戶服務知識系統項目](../project/customer-service-knowledge-project.md) 由其衡量本知識（REL-0386，證據 2 條）
- [冪等鍵](../order/idempotency-key.md) 由其衡量本知識（REL-0399，證據 2 條）
- [知識處理與模型使用](../knowledge/knowledge-model-management.md) 由其衡量本知識（REL-0411，證據 2 條）
- [庫存服務](../system/inventory-service.md) 由其衡量本知識（REL-0429，證據 2 條）

## 來源

- SRC-QA-001：SV-SRC-QA-001-1
- SRC-PROJ-001：SV-SRC-PROJ-001-1
- SRC-ORD-005：SV-SRC-ORD-005-1
- SRC-KM-002：SV-SRC-KM-002-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
