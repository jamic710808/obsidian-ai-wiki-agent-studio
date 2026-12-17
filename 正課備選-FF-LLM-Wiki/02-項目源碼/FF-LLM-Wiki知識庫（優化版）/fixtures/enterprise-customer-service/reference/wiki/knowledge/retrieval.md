---
knowledge_id: "K-KNOWLEDGE-RETRIEVAL"
title: "知識檢索"
type: "process"
domain: "knowledge"
sources: ["SRC-KM-006", "SRC-KM-002", "SRC-KM-005", "SRC-ARC-006"]
source_versions: ["SV-SRC-KM-006-1", "SV-SRC-KM-002-1", "SV-SRC-KM-005-2", "SV-SRC-ARC-006-1"]
updated: "2026-08-03"
status: "accepted"
---

# 知識檢索

## 摘要

只在當前已接受知識版本中尋找與問題相關的知識和來源證據。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-KNOWLEDGE-RETRIEVAL 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[knowledge/knowledge-model-management|知識處理與模型使用]]（REL-0177，證據 2 條）
- 協同支持 [[knowledge/knowledge-snapshot|知識版本]]（REL-0193，證據 2 條）
- [推薦問題](../knowledge/suggested-question.md) 協同支持本知識（REL-0194，證據 2 條）
- 由其實現 [[system/search-index|檢索索引]]（REL-0383，證據 2 條）
- 由其衡量 [[quality/graph-consistency|圖譜一致性]]（REL-0414，證據 2 條）

## 來源

- SRC-KM-006：SV-SRC-KM-006-1
- SRC-KM-002：SV-SRC-KM-002-1
- SRC-KM-005：SV-SRC-KM-005-1、SV-SRC-KM-005-2
- SRC-ARC-006：SV-SRC-ARC-006-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
