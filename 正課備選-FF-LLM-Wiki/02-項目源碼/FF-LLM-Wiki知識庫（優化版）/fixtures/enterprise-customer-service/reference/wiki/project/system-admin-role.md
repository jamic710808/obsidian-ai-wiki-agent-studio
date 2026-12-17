---
knowledge_id: "K-PROJECT-SYSTEM-ADMIN-ROLE"
title: "系統管理員"
type: "role"
domain: "project"
sources: ["SRC-PROJ-003", "SRC-PROJ-001", "SRC-PROJ-005"]
source_versions: ["SV-SRC-PROJ-003-1", "SV-SRC-PROJ-001-1", "SV-SRC-PROJ-005-1"]
updated: "2026-08-03"
status: "accepted"
---

# 系統管理員

## 摘要

維護模型連接和系統運行參數，不參與普通知識結論的業務審核。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-PROJECT-SYSTEM-ADMIN-ROLE 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[project/customer-service-knowledge-project|客戶服務知識系統項目]]（REL-0007，證據 2 條）
- 協同支持 [[project/knowledge-reviewer-role|知識審核人員]]（REL-0023，證據 2 條）
- [服務渠道](../project/service-channel.md) 協同支持本知識（REL-0024，證據 2 條）
- 協同支持 [[project/product-operator-role|產品運營]]（REL-0269，證據 2 條）
- [服務時間](../project/business-hours.md) 協同支持本知識（REL-0271，證據 2 條）

## 來源

- SRC-PROJ-003：SV-SRC-PROJ-003-1
- SRC-PROJ-001：SV-SRC-PROJ-001-1
- SRC-PROJ-005：SV-SRC-PROJ-005-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
