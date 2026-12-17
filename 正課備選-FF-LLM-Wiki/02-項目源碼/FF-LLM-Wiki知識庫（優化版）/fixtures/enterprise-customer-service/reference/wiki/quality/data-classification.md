---
knowledge_id: "K-QUALITY-DATA-CLASSIFICATION"
title: "數據分類"
type: "rule"
domain: "quality"
sources: ["SRC-SEC-001", "SRC-QA-001", "SRC-SEC-002", "SRC-CAT-004"]
source_versions: ["SV-SRC-SEC-001-1", "SV-SRC-QA-001-1", "SV-SRC-SEC-002-1", "SV-SRC-CAT-004-2"]
updated: "2026-08-03"
status: "accepted"
---

# 數據分類

## 摘要

把資料和字段劃分為公開、內部和敏感等級，並決定處理與展示邊界。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-QUALITY-DATA-CLASSIFICATION 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[quality/quality-security-operations|質量、安全與運營管理]]（REL-0241，證據 2 條）
- 協同支持 [[quality/personal-information|個人信息]]（REL-0257，證據 2 條）
- [脫敏規則](../quality/masking-policy.md) 協同支持本知識（REL-0258，證據 2 條）
- 協同支持 [[quality/source-integrity|來源完整性]]（REL-0331，證據 2 條）
- [鎖定庫存](../catalog/reserved-inventory.md) 受其約束本知識（REL-0393，證據 2 條）
- [庫存服務](../system/inventory-service.md) 受其約束本知識（REL-0418，證據 2 條）
- [客戶服務界面](../system/customer-service-ui.md) 受其約束本知識（REL-0422，證據 2 條）

## 來源

- SRC-SEC-001：SV-SRC-SEC-001-1
- SRC-QA-001：SV-SRC-QA-001-1
- SRC-SEC-002：SV-SRC-SEC-002-1
- SRC-CAT-004：SV-SRC-CAT-004-1、SV-SRC-CAT-004-2

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
