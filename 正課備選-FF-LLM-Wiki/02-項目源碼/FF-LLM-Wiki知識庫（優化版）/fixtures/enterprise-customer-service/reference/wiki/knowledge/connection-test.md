---
knowledge_id: "K-KNOWLEDGE-CONNECTION-TEST"
title: "連接測試"
type: "process"
domain: "knowledge"
sources: ["SRC-KM-007", "SRC-KM-002", "SRC-KM-008", "SRC-ARC-006"]
source_versions: ["SV-SRC-KM-007-2", "SV-SRC-KM-002-1", "SV-SRC-KM-008-1", "SV-SRC-ARC-006-1"]
updated: "2026-08-03"
status: "accepted"
---

# 連接測試

## 摘要

更新版本在十五秒內驗證模型連接；可重試網絡錯誤允許重試一次，並繼續隱藏憑據和完整響應。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-KNOWLEDGE-CONNECTION-TEST 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[knowledge/knowledge-model-management|知識處理與模型使用]]（REL-0181，證據 4 條）
- 協同支持 [[knowledge/model-profile|模型配置]]（REL-0197，證據 4 條）
- [舊值防線](../knowledge/stale-answer-guard.md) 協同支持本知識（REL-0198，證據 4 條）
- 由其實現 [[system/qa-service|問答服務]]（REL-0385，證據 4 條）
- 由其衡量 [[quality/compile-success-rate|編譯成功率]]（REL-0415，證據 4 條）

## 來源

- SRC-KM-007：SV-SRC-KM-007-1、SV-SRC-KM-007-2
- SRC-KM-002：SV-SRC-KM-002-1
- SRC-KM-008：SV-SRC-KM-008-1
- SRC-ARC-006：SV-SRC-ARC-006-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
