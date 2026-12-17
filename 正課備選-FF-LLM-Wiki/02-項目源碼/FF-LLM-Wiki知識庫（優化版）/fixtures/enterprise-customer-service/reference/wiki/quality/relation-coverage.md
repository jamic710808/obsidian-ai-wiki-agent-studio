---
knowledge_id: "K-QUALITY-RELATION-COVERAGE"
title: "關係證據覆蓋率"
type: "metric"
domain: "quality"
sources: ["SRC-QA-001", "SRC-PROJ-005", "SRC-KM-004", "SRC-ARC-005"]
source_versions: ["SV-SRC-QA-001-1", "SV-SRC-PROJ-005-1", "SV-SRC-KM-004-1", "SV-SRC-ARC-005-1"]
updated: "2026-08-03"
status: "accepted"
---

# 關係證據覆蓋率

## 摘要

衡量已接受關係中具備可訪問證據的比例。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-QUALITY-RELATION-COVERAGE 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[quality/quality-security-operations|質量、安全與運營管理]]（REL-0234，證據 2 條）
- 協同支持 [[quality/citation-accuracy|引用準確率]]（REL-0250，證據 2 條）
- [圖譜一致性](../quality/graph-consistency.md) 協同支持本知識（REL-0251，證據 2 條）
- 協同支持 [[quality/answer-groundedness|回答有據性]]（REL-0324，證據 2 條）
- [編譯成功率](../quality/compile-success-rate.md) 協同支持本知識（REL-0326，證據 2 條）
- [服務渠道](../project/service-channel.md) 由其衡量本知識（REL-0388，證據 2 條）
- [知識關係](../knowledge/relation.md) 由其衡量本知識（REL-0413，證據 2 條）
- [工單服務](../system/ticket-service.md) 由其衡量本知識（REL-0431，證據 2 條）

## 來源

- SRC-QA-001：SV-SRC-QA-001-1
- SRC-PROJ-005：SV-SRC-PROJ-005-1
- SRC-KM-004：SV-SRC-KM-004-1
- SRC-ARC-005：SV-SRC-ARC-005-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
