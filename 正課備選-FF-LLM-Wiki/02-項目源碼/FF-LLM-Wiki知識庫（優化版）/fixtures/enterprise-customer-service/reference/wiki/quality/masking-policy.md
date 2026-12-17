---
knowledge_id: "K-QUALITY-MASKING-POLICY"
title: "脫敏規則"
type: "rule"
domain: "quality"
sources: ["SRC-SEC-001", "SRC-QA-001", "SRC-SEC-002", "SRC-CAT-005"]
source_versions: ["SV-SRC-SEC-001-1", "SV-SRC-QA-001-1", "SV-SRC-SEC-002-1", "SV-SRC-CAT-005-1"]
updated: "2026-08-03"
status: "accepted"
---

# 脫敏規則

## 摘要

在界面、日誌和模型上下文中按最小必要原則隱藏敏感字段。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-QUALITY-MASKING-POLICY 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[quality/quality-security-operations|質量、安全與運營管理]]（REL-0242，證據 2 條）
- 協同支持 [[quality/data-classification|數據分類]]（REL-0258，證據 2 條）
- [提示注入](../quality/prompt-injection.md) 協同支持本知識（REL-0259，證據 2 條）
- [缺貨](../catalog/stockout.md) 受其約束本知識（REL-0394，證據 2 條）
- [客戶服務管理](../service/customer-service-management.md) 受其約束本知識（REL-0406，證據 2 條）
- [接口網關](../system/api-gateway.md) 受其約束本知識（REL-0419，證據 2 條）
- [資料服務](../system/source-service.md) 受其約束本知識（REL-0423，證據 2 條）
- [會員敏感信息](../quality/member-sensitive-data.md) 受其約束本知識（REL-0446，證據 2 條）

## 來源

- SRC-SEC-001：SV-SRC-SEC-001-1
- SRC-QA-001：SV-SRC-QA-001-1
- SRC-SEC-002：SV-SRC-SEC-002-1
- SRC-CAT-005：SV-SRC-CAT-005-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
