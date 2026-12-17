---
knowledge_id: "K-QUALITY-DOCUMENT-SANITIZATION"
title: "文檔安全處理"
type: "process"
domain: "quality"
sources: ["SRC-SEC-002", "SRC-QA-001", "SRC-OPS-002", "SRC-CAT-007"]
source_versions: ["SV-SRC-SEC-002-1", "SV-SRC-QA-001-1", "SV-SRC-OPS-002-1", "SV-SRC-CAT-007-1"]
updated: "2026-08-03"
status: "accepted"
---

# 文檔安全處理

## 摘要

解析導入內容時移除腳本、危險 URL 和主動內容，同時保留可引用文本。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-QUALITY-DOCUMENT-SANITIZATION 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[quality/quality-security-operations|質量、安全與運營管理]]（REL-0244，證據 2 條）
- 協同支持 [[quality/prompt-injection|提示注入]]（REL-0260，證據 2 條）
- [操作記錄](../quality/audit-log.md) 協同支持本知識（REL-0261，證據 2 條）
- [商品信息糾錯](../catalog/product-correction.md) 受其約束本知識（REL-0395，證據 2 條）
- [工單](../service/ticket.md) 受其約束本知識（REL-0407，證據 2 條）
- [文件存儲](../system/object-storage.md) 受其約束本知識（REL-0420，證據 2 條）
- [知識編譯服務](../system/compile-service.md) 受其約束本知識（REL-0424，證據 2 條）

## 來源

- SRC-SEC-002：SV-SRC-SEC-002-1
- SRC-QA-001：SV-SRC-QA-001-1
- SRC-OPS-002：SV-SRC-OPS-002-1
- SRC-CAT-007：SV-SRC-CAT-007-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
