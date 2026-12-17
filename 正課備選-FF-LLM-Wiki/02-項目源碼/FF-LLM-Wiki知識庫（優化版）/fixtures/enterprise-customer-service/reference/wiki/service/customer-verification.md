---
knowledge_id: "K-SERVICE-CUSTOMER-VERIFICATION"
title: "客戶身份核驗"
type: "process"
domain: "service"
sources: ["SRC-CS-006", "SRC-CS-001", "SRC-CS-005", "SRC-CS-004"]
source_versions: ["SV-SRC-CS-006-1", "SV-SRC-CS-001-1", "SV-SRC-CS-005-2", "SV-SRC-CS-004-1"]
updated: "2026-08-03"
status: "accepted"
---

# 客戶身份核驗

## 摘要

在查詢敏感訂單信息、修改聯繫方式或處理退款前確認客戶權限。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-SERVICE-CUSTOMER-VERIFICATION 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[service/customer-service-management|客戶服務管理]]（REL-0141，證據 2 條）
- 協同支持 [[service/resolution-time|解決時長]]（REL-0157，證據 2 條）
- [人工升級](../service/manual-escalation.md) 協同支持本知識（REL-0158，證據 2 條）
- 協同支持 [[service/first-response-time|首次響應時限]]（REL-0306，證據 4 條）

## 來源

- SRC-CS-006：SV-SRC-CS-006-1
- SRC-CS-001：SV-SRC-CS-001-1
- SRC-CS-005：SV-SRC-CS-005-1、SV-SRC-CS-005-2
- SRC-CS-004：SV-SRC-CS-004-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
