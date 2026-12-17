---
knowledge_id: "K-QUALITY-GRAPH-CONSISTENCY"
title: "圖譜一致性"
type: "metric"
domain: "quality"
sources: ["SRC-QA-001", "SRC-PROJ-004", "SRC-FUL-001", "SRC-KM-006"]
source_versions: ["SV-SRC-QA-001-1", "SV-SRC-PROJ-004-1", "SV-SRC-FUL-001-1", "SV-SRC-KM-006-1"]
updated: "2026-08-03"
status: "accepted"
---

# 圖譜一致性

## 摘要

核對圖譜節點和邊與當前知識版本中的知識項和關係是否一致。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-QUALITY-GRAPH-CONSISTENCY 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[quality/quality-security-operations|質量、安全與運營管理]]（REL-0235，證據 2 條）
- 協同支持 [[quality/relation-coverage|關係證據覆蓋率]]（REL-0251，證據 2 條）
- [編譯成功率](../quality/compile-success-rate.md) 協同支持本知識（REL-0252，證據 2 條）
- 協同支持 [[quality/citation-accuracy|引用準確率]]（REL-0325，證據 2 條）
- [檢索響應時間](../quality/retrieval-latency.md) 協同支持本知識（REL-0327，證據 2 條）
- [項目術語](../project/project-glossary.md) 由其衡量本知識（REL-0389，證據 2 條）
- [履約與售後管理](../fulfillment/fulfillment-aftersales-management.md) 由其衡量本知識（REL-0401，證據 2 條）
- [知識檢索](../knowledge/retrieval.md) 由其衡量本知識（REL-0414，證據 2 條）
- [履約服務](../system/fulfillment-service.md) 由其衡量本知識（REL-0432，證據 2 條）

## 來源

- SRC-QA-001：SV-SRC-QA-001-1
- SRC-PROJ-004：SV-SRC-PROJ-004-1
- SRC-FUL-001：SV-SRC-FUL-001-1
- SRC-KM-006：SV-SRC-KM-006-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
