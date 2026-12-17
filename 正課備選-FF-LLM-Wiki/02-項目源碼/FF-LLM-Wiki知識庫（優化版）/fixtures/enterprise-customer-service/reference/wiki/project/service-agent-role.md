---
knowledge_id: "K-PROJECT-SERVICE-AGENT-ROLE"
title: "服務人員"
type: "role"
domain: "project"
sources: ["SRC-PROJ-003", "SRC-PROJ-001", "SRC-PROJ-002", "SRC-ARC-005"]
source_versions: ["SV-SRC-PROJ-003-1", "SV-SRC-PROJ-001-1", "SV-SRC-PROJ-002-1", "SV-SRC-ARC-005-1"]
updated: "2026-08-03"
status: "accepted"
---

# 服務人員

## 摘要

受理客戶問題、核驗身份、查看引用、創建工單並在證據不足時升級處理。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-PROJECT-SERVICE-AGENT-ROLE 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[project/customer-service-knowledge-project|客戶服務知識系統項目]]（REL-0004，證據 2 條）
- 協同支持 [[project/customer-role|客戶]]（REL-0020，證據 2 條）
- [產品運營](../project/product-operator-role.md) 協同支持本知識（REL-0021，證據 2 條）
- 協同支持 [[project/delivery-scope|交付範圍]]（REL-0266，證據 2 條）
- [知識審核人員](../project/knowledge-reviewer-role.md) 協同支持本知識（REL-0268，證據 2 條）
- 由其實現 [[system/ticket-service|工單服務]]（REL-0334，證據 2 條）
- 由其衡量 [[quality/citation-accuracy|引用準確率]]（REL-0387，證據 2 條）

## 來源

- SRC-PROJ-003：SV-SRC-PROJ-003-1
- SRC-PROJ-001：SV-SRC-PROJ-001-1
- SRC-PROJ-002：SV-SRC-PROJ-002-1
- SRC-ARC-005：SV-SRC-ARC-005-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
