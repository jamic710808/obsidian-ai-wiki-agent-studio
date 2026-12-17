---
knowledge_id: "K-QUALITY-SOURCE-INTEGRITY"
title: "來源完整性"
type: "rule"
domain: "quality"
sources: ["SRC-SEC-002", "SRC-QA-001", "SRC-SEC-001", "SRC-CAT-002"]
source_versions: ["SV-SRC-SEC-002-1", "SV-SRC-QA-001-1", "SV-SRC-SEC-001-1", "SV-SRC-CAT-002-1"]
updated: "2026-08-03"
status: "accepted"
---

# 來源完整性

## 摘要

通過內容摘要、版本身份和只讀存儲證明來源沒有被編譯過程改寫。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-QUALITY-SOURCE-INTEGRITY 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[quality/quality-security-operations|質量、安全與運營管理]]（REL-0239，證據 2 條）
- 協同支持 [[quality/model-availability|模型可用性]]（REL-0255，證據 2 條）
- [個人信息](../quality/personal-information.md) 協同支持本知識（REL-0256，證據 2 條）
- 協同支持 [[quality/retrieval-latency|檢索響應時間]]（REL-0329，證據 2 條）
- [數據分類](../quality/data-classification.md) 協同支持本知識（REL-0331，證據 2 條）
- [可售規則](../catalog/sellable-rule.md) 受其約束本知識（REL-0392，證據 2 條）
- [退貨質檢](../fulfillment/return-inspection.md) 受其約束本知識（REL-0405，證據 2 條）
- [知識服務](../system/knowledge-service.md) 受其約束本知識（REL-0417，證據 2 條）
- [系統與接口架構](../system/system-interface-architecture.md) 受其約束本知識（REL-0421，證據 2 條）

## 來源

- SRC-SEC-002：SV-SRC-SEC-002-1
- SRC-QA-001：SV-SRC-QA-001-1
- SRC-SEC-001：SV-SRC-SEC-001-1
- SRC-CAT-002：SV-SRC-CAT-002-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
