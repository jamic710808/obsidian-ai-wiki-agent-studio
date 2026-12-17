---
knowledge_id: "K-KNOWLEDGE-COMPILE-RUN"
title: "編譯任務"
type: "process"
domain: "knowledge"
sources: ["SRC-KM-002", "SRC-KM-004", "SRC-KM-003", "SRC-KM-001"]
source_versions: ["SV-SRC-KM-002-1", "SV-SRC-KM-004-1", "SV-SRC-KM-003-1", "SV-SRC-KM-001-1"]
updated: "2026-08-03"
status: "accepted"
---

# 編譯任務

## 摘要

記錄一輪來源校驗、讀取、知識重組、關係建立、檢查、審核和發佈狀態。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-KNOWLEDGE-COMPILE-RUN 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[knowledge/knowledge-model-management|知識處理與模型使用]]（REL-0170，證據 2 條）
- 協同支持 [[knowledge/evidence-fragment|來源證據]]（REL-0186，證據 2 條）
- [知識項](../knowledge/knowledge-item.md) 協同支持本知識（REL-0187，證據 2 條）
- 協同支持 [[knowledge/markdown-parser|Markdown 解析]]（REL-0310，證據 2 條）
- [知識類型](../knowledge/knowledge-type.md) 協同支持本知識（REL-0312，證據 2 條）

## 來源

- SRC-KM-002：SV-SRC-KM-002-1
- SRC-KM-004：SV-SRC-KM-004-1
- SRC-KM-003：SV-SRC-KM-003-1
- SRC-KM-001：SV-SRC-KM-001-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
