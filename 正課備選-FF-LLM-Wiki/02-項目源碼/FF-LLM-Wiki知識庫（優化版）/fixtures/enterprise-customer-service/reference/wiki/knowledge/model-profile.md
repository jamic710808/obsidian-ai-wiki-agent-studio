---
knowledge_id: "K-KNOWLEDGE-MODEL-PROFILE"
title: "模型配置"
type: "data_object"
domain: "knowledge"
sources: ["SRC-KM-007", "SRC-KM-002", "SRC-KM-006"]
source_versions: ["SV-SRC-KM-007-2", "SV-SRC-KM-002-1", "SV-SRC-KM-006-1"]
updated: "2026-08-03"
status: "accepted"
---

# 模型配置

## 摘要

保存連接類型、服務地址、模型標識、憑據引用和測試狀態，不保存可回顯密鑰。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-KNOWLEDGE-MODEL-PROFILE 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[knowledge/knowledge-model-management|知識處理與模型使用]]（REL-0180，證據 2 條）
- 協同支持 [[knowledge/answer-generation|回答生成]]（REL-0196，證據 2 條）
- [連接測試](../knowledge/connection-test.md) 協同支持本知識（REL-0197，證據 4 條）

## 來源

- SRC-KM-007：SV-SRC-KM-007-1、SV-SRC-KM-007-2
- SRC-KM-002：SV-SRC-KM-002-1
- SRC-KM-006：SV-SRC-KM-006-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
