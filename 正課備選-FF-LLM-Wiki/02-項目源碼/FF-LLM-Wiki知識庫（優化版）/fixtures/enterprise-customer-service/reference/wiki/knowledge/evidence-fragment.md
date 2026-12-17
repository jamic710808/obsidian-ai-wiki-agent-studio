---
knowledge_id: "K-KNOWLEDGE-EVIDENCE-FRAGMENT"
title: "來源證據"
type: "data_object"
domain: "knowledge"
sources: ["SRC-KM-004", "SRC-KM-002", "SRC-KM-001", "SRC-KM-003"]
source_versions: ["SV-SRC-KM-004-1", "SV-SRC-KM-002-1", "SV-SRC-KM-001-1", "SV-SRC-KM-003-1"]
updated: "2026-08-03"
status: "accepted"
---

# 來源證據

## 摘要

通過來源版本和字符範圍定位的原文片段，用於支持知識、關係和回答。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-KNOWLEDGE-EVIDENCE-FRAGMENT 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[knowledge/knowledge-model-management|知識處理與模型使用]]（REL-0169，證據 2 條）
- 協同支持 [[knowledge/markdown-parser|Markdown 解析]]（REL-0185，證據 2 條）
- [編譯任務](../knowledge/compile-run.md) 協同支持本知識（REL-0186，證據 2 條）
- 協同支持 [[knowledge/source-version|資料版本]]（REL-0309，證據 2 條）
- [知識項](../knowledge/knowledge-item.md) 協同支持本知識（REL-0311，證據 2 條）
- 由其實現 [[system/knowledge-service|知識服務]]（REL-0379，證據 2 條）
- 由其衡量 [[quality/citation-accuracy|引用準確率]]（REL-0412，證據 2 條）

## 來源

- SRC-KM-004：SV-SRC-KM-004-1
- SRC-KM-002：SV-SRC-KM-002-1
- SRC-KM-001：SV-SRC-KM-001-1
- SRC-KM-003：SV-SRC-KM-003-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
