---
knowledge_id: "K-KNOWLEDGE-SOURCE-VERSION"
title: "資料版本"
type: "data_object"
domain: "knowledge"
sources: ["SRC-KM-001", "SRC-KM-002", "SRC-KM-004", "SRC-ARC-006"]
source_versions: ["SV-SRC-KM-001-1", "SV-SRC-KM-002-1", "SV-SRC-KM-004-1", "SV-SRC-ARC-006-1"]
updated: "2026-08-03"
status: "accepted"
---

# 資料版本

## 摘要

某份資料在特定時間的只讀內容版本，具有摘要和穩定定位信息。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-KNOWLEDGE-SOURCE-VERSION 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[knowledge/knowledge-model-management|知識處理與模型使用]]（REL-0167，證據 2 條）
- 協同支持 [[knowledge/source|資料]]（REL-0183，證據 2 條）
- [Markdown 解析](../knowledge/markdown-parser.md) 協同支持本知識（REL-0184，證據 2 條）
- [來源證據](../knowledge/evidence-fragment.md) 協同支持本知識（REL-0309，證據 2 條）
- 由其實現 [[system/source-service|資料服務]]（REL-0378，證據 2 條）
- [引用定位偏差事故](../quality/citation-offset-incident.md) 依賴本知識（REL-0444，證據 2 條）

## 來源

- SRC-KM-001：SV-SRC-KM-001-1
- SRC-KM-002：SV-SRC-KM-002-1
- SRC-KM-004：SV-SRC-KM-004-1
- SRC-ARC-006：SV-SRC-ARC-006-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
