---
knowledge_id: "K-QUALITY-AUDIT-LOG"
title: "操作記錄"
type: "data_object"
domain: "quality"
sources: ["SRC-OPS-002", "SRC-QA-001", "SRC-SEC-002", "SRC-OPS-001"]
source_versions: ["SV-SRC-OPS-002-1", "SV-SRC-QA-001-1", "SV-SRC-SEC-002-1", "SV-SRC-OPS-001-1"]
updated: "2026-08-03"
status: "accepted"
---

# 操作記錄

## 摘要

記錄關鍵配置、編譯、審核、發佈、恢復和數據控制動作，但不記錄明文密鑰。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-QUALITY-AUDIT-LOG 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[quality/quality-security-operations|質量、安全與運營管理]]（REL-0245，證據 2 條）
- 協同支持 [[quality/document-sanitization|文檔安全處理]]（REL-0261，證據 2 條）
- [監控告警](../quality/monitoring-alert.md) 協同支持本知識（REL-0262，證據 2 條）
- [解決時長](../service/resolution-time.md) 受其約束本知識（REL-0408，證據 2 條）
- [知識服務](../system/knowledge-service.md) 受其約束本知識（REL-0425，證據 2 條）

## 來源

- SRC-OPS-002：SV-SRC-OPS-002-1
- SRC-QA-001：SV-SRC-QA-001-1
- SRC-SEC-002：SV-SRC-SEC-002-1
- SRC-OPS-001：SV-SRC-OPS-001-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
