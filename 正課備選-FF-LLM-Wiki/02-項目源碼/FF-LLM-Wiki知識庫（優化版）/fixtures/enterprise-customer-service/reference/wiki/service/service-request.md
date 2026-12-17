---
knowledge_id: "K-SERVICE-SERVICE-REQUEST"
title: "服務請求"
type: "data_object"
domain: "service"
sources: ["SRC-CS-002", "SRC-CS-001"]
source_versions: ["SV-SRC-CS-002-1", "SV-SRC-CS-001-1"]
updated: "2026-08-03"
status: "accepted"
---

# 服務請求

## 摘要

記錄客戶提出的問題、渠道、相關業務對象、身份核驗和當前處理狀態。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-SERVICE-SERVICE-REQUEST 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[service/customer-service-management|客戶服務管理]]（REL-0133，證據 2 條）
- [問題分類](../service/issue-category.md) 協同支持本知識（REL-0150，證據 2 條）
- [服務意圖](../service/service-intent.md) 協同支持本知識（REL-0300，證據 2 條）

## 來源

- SRC-CS-002：SV-SRC-CS-002-1
- SRC-CS-001：SV-SRC-CS-001-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
