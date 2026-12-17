---
knowledge_id: "K-QUALITY-CITATION-ACCURACY"
title: "引用準確率"
type: "metric"
domain: "quality"
sources: ["SRC-QA-001", "SRC-PROJ-003", "SRC-ORD-008", "SRC-KM-004"]
source_versions: ["SV-SRC-QA-001-1", "SV-SRC-PROJ-003-1", "SV-SRC-ORD-008-1", "SV-SRC-KM-004-1"]
updated: "2026-08-03"
status: "accepted"
---

# 引用準確率

## 摘要

衡量引用是否定位到真正支持對應結論的來源片段。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-QUALITY-CITATION-ACCURACY 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[quality/quality-security-operations|質量、安全與運營管理]]（REL-0233，證據 2 條）
- 協同支持 [[quality/answer-groundedness|回答有據性]]（REL-0249，證據 2 條）
- [關係證據覆蓋率](../quality/relation-coverage.md) 協同支持本知識（REL-0250，證據 2 條）
- [圖譜一致性](../quality/graph-consistency.md) 協同支持本知識（REL-0325，證據 2 條）
- [服務人員](../project/service-agent-role.md) 由其衡量本知識（REL-0387，證據 2 條）
- [發票](../order/invoice.md) 由其衡量本知識（REL-0400，證據 2 條）
- [來源證據](../knowledge/evidence-fragment.md) 由其衡量本知識（REL-0412，證據 2 條）
- [支付服務](../system/payment-service.md) 由其衡量本知識（REL-0430，證據 2 條）
- [引用定位偏差事故](../quality/citation-offset-incident.md) 由其衡量本知識（REL-0443，證據 2 條）

## 來源

- SRC-QA-001：SV-SRC-QA-001-1
- SRC-PROJ-003：SV-SRC-PROJ-003-1
- SRC-ORD-008：SV-SRC-ORD-008-1
- SRC-KM-004：SV-SRC-KM-004-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
