---
knowledge_id: "K-KNOWLEDGE-SOURCE"
title: "資料"
type: "data_object"
domain: "knowledge"
sources: ["SRC-KM-001", "SRC-KM-002"]
source_versions: ["SV-SRC-KM-001-1", "SV-SRC-KM-002-1"]
updated: "2026-08-03"
status: "accepted"
---

# 資料

## 摘要

用戶導入並在產品中管理的邏輯資料身份。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-KNOWLEDGE-SOURCE 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[knowledge/knowledge-model-management|知識處理與模型使用]]（REL-0166，證據 2 條）
- [資料版本](../knowledge/source-version.md) 協同支持本知識（REL-0183，證據 2 條）
- [Markdown 解析](../knowledge/markdown-parser.md) 協同支持本知識（REL-0308，證據 2 條）

## 來源

- SRC-KM-001：SV-SRC-KM-001-1
- SRC-KM-002：SV-SRC-KM-002-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
