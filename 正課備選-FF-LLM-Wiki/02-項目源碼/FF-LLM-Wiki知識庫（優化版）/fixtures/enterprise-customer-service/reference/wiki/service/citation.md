---
knowledge_id: "K-SERVICE-CITATION"
title: "引用"
type: "data_object"
domain: "service"
sources: ["SRC-CS-007", "SRC-CS-001", "SRC-CS-002", "SRC-ARC-006"]
source_versions: ["SV-SRC-CS-007-1", "SV-SRC-CS-001-1", "SV-SRC-CS-002-1", "SV-SRC-ARC-006-1"]
updated: "2026-08-03"
status: "accepted"
---

# 引用

## 摘要

把回答中的具體結論連接到知識項和原始來源證據位置。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-SERVICE-CITATION 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[service/customer-service-management|客戶服務管理]]（REL-0146，證據 2 條）
- 協同支持 [[service/cited-answer|帶引用回答]]（REL-0162，證據 2 條）
- [客戶確認](../service/customer-confirmation.md) 協同支持本知識（REL-0163，證據 2 條）
- 由其實現 [[system/knowledge-service|知識服務]]（REL-0375，證據 2 條）

## 來源

- SRC-CS-007：SV-SRC-CS-007-1
- SRC-CS-001：SV-SRC-CS-001-1
- SRC-CS-002：SV-SRC-CS-002-1
- SRC-ARC-006：SV-SRC-ARC-006-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
