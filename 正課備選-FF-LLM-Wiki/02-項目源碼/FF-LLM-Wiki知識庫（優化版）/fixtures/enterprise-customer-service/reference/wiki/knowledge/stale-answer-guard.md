---
knowledge_id: "K-KNOWLEDGE-STALE-ANSWER-GUARD"
title: "舊值防線"
type: "rule"
domain: "knowledge"
sources: ["SRC-KM-008", "SRC-KM-002", "SRC-KM-007"]
source_versions: ["SV-SRC-KM-008-1", "SV-SRC-KM-002-1", "SV-SRC-KM-007-2"]
updated: "2026-08-03"
status: "accepted"
---

# 舊值防線

## 摘要

來源發生變化後標記待編譯；新知識版本發佈前不得把舊結果偽裝為當前答案。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-KNOWLEDGE-STALE-ANSWER-GUARD 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[knowledge/knowledge-model-management|知識處理與模型使用]]（REL-0182，證據 2 條）
- 協同支持 [[knowledge/connection-test|連接測試]]（REL-0198，證據 4 條）

## 來源

- SRC-KM-008：SV-SRC-KM-008-1
- SRC-KM-002：SV-SRC-KM-002-1
- SRC-KM-007：SV-SRC-KM-007-1、SV-SRC-KM-007-2

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
