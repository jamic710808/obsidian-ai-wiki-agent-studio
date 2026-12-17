---
knowledge_id: "K-PROJECT-KNOWLEDGE-REVIEWER-ROLE"
title: "知識審核人員"
type: "role"
domain: "project"
sources: ["SRC-PROJ-003", "SRC-PROJ-001", "SRC-PROJ-005", "SRC-ARC-006"]
source_versions: ["SV-SRC-PROJ-003-1", "SV-SRC-PROJ-001-1", "SV-SRC-PROJ-005-1", "SV-SRC-ARC-006-1"]
updated: "2026-08-03"
status: "accepted"
---

# 知識審核人員

## 摘要

審核候選知識、關係與來源證據，決定接受、保留待處理或退回。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-PROJECT-KNOWLEDGE-REVIEWER-ROLE 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[project/customer-service-knowledge-project|客戶服務知識系統項目]]（REL-0006，證據 2 條）
- 協同支持 [[project/product-operator-role|產品運營]]（REL-0022，證據 2 條）
- [系統管理員](../project/system-admin-role.md) 協同支持本知識（REL-0023，證據 2 條）
- 協同支持 [[project/service-agent-role|服務人員]]（REL-0268，證據 2 條）
- [服務渠道](../project/service-channel.md) 協同支持本知識（REL-0270，證據 2 條）
- 由其實現 [[system/knowledge-service|知識服務]]（REL-0335，證據 2 條）

## 來源

- SRC-PROJ-003：SV-SRC-PROJ-003-1
- SRC-PROJ-001：SV-SRC-PROJ-001-1
- SRC-PROJ-005：SV-SRC-PROJ-005-1
- SRC-ARC-006：SV-SRC-ARC-006-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
