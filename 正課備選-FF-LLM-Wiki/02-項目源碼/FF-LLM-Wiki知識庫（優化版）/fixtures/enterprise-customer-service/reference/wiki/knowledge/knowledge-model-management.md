---
knowledge_id: "K-KNOWLEDGE-KNOWLEDGE-MODEL-MANAGEMENT"
title: "知識處理與模型使用"
type: "domain"
domain: "knowledge"
sources: ["SRC-KM-002", "SRC-KM-001", "SRC-KM-004", "SRC-KM-003"]
source_versions: ["SV-SRC-KM-002-1", "SV-SRC-KM-001-1", "SV-SRC-KM-004-1", "SV-SRC-KM-003-1"]
updated: "2026-08-03"
status: "accepted"
---

# 知識處理與模型使用

## 摘要

負責來源版本、知識編譯、關係證據、審核發佈、檢索回答和模型配置。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-KNOWLEDGE-KNOWLEDGE-MODEL-MANAGEMENT 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- [資料](../knowledge/source.md) 屬於本知識（REL-0166，證據 2 條）
- [資料版本](../knowledge/source-version.md) 屬於本知識（REL-0167，證據 2 條）
- [Markdown 解析](../knowledge/markdown-parser.md) 屬於本知識（REL-0168，證據 2 條）
- [來源證據](../knowledge/evidence-fragment.md) 屬於本知識（REL-0169，證據 2 條）
- [編譯任務](../knowledge/compile-run.md) 屬於本知識（REL-0170，證據 2 條）
- [知識項](../knowledge/knowledge-item.md) 屬於本知識（REL-0171，證據 2 條）
- [知識類型](../knowledge/knowledge-type.md) 屬於本知識（REL-0172，證據 2 條）
- [知識關係](../knowledge/relation.md) 屬於本知識（REL-0173，證據 2 條）
- [審核問題](../knowledge/review-issue.md) 屬於本知識（REL-0174，證據 2 條）
- [知識審核](../knowledge/knowledge-review.md) 屬於本知識（REL-0175，證據 4 條）
- [知識版本](../knowledge/knowledge-snapshot.md) 屬於本知識（REL-0176，證據 2 條）
- [知識檢索](../knowledge/retrieval.md) 屬於本知識（REL-0177，證據 2 條）
- [推薦問題](../knowledge/suggested-question.md) 屬於本知識（REL-0178，證據 2 條）
- [回答生成](../knowledge/answer-generation.md) 屬於本知識（REL-0179，證據 2 條）
- [模型配置](../knowledge/model-profile.md) 屬於本知識（REL-0180，證據 2 條）
- [連接測試](../knowledge/connection-test.md) 屬於本知識（REL-0181，證據 4 條）
- [舊值防線](../knowledge/stale-answer-guard.md) 屬於本知識（REL-0182，證據 2 條）
- 由其實現 [[system/knowledge-service|知識服務]]（REL-0377，證據 2 條）
- 由其衡量 [[quality/answer-groundedness|回答有據性]]（REL-0411，證據 2 條）

## 來源

- SRC-KM-002：SV-SRC-KM-002-1
- SRC-KM-001：SV-SRC-KM-001-1
- SRC-KM-004：SV-SRC-KM-004-1
- SRC-KM-003：SV-SRC-KM-003-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
