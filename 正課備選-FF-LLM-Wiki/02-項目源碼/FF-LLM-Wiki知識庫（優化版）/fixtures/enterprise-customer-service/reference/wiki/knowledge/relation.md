---
knowledge_id: "K-KNOWLEDGE-RELATION"
title: "知識關係"
type: "data_object"
domain: "knowledge"
sources: ["SRC-KM-004", "SRC-KM-002", "SRC-KM-003", "SRC-KM-005"]
source_versions: ["SV-SRC-KM-004-1", "SV-SRC-KM-002-1", "SV-SRC-KM-003-1", "SV-SRC-KM-005-2"]
updated: "2026-08-03"
status: "accepted"
---

# 知識關係

## 摘要

連接兩個知識項並記錄明確語義、方向、權重和證據的對象。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-KNOWLEDGE-RELATION 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[knowledge/knowledge-model-management|知識處理與模型使用]]（REL-0173，證據 2 條）
- 協同支持 [[knowledge/knowledge-type|知識類型]]（REL-0189，證據 2 條）
- [審核問題](../knowledge/review-issue.md) 協同支持本知識（REL-0190，證據 2 條）
- 協同支持 [[knowledge/knowledge-item|知識項]]（REL-0313，證據 2 條）
- [知識審核](../knowledge/knowledge-review.md) 協同支持本知識（REL-0315，證據 4 條）
- 由其實現 [[system/knowledge-service|知識服務]]（REL-0381，證據 2 條）
- 由其衡量 [[quality/relation-coverage|關係證據覆蓋率]]（REL-0413，證據 2 條）

## 來源

- SRC-KM-004：SV-SRC-KM-004-1
- SRC-KM-002：SV-SRC-KM-002-1
- SRC-KM-003：SV-SRC-KM-003-1
- SRC-KM-005：SV-SRC-KM-005-1、SV-SRC-KM-005-2

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
