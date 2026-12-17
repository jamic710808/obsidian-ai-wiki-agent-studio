---
knowledge_id: "K-QUALITY-COMPILE-SUCCESS-RATE"
title: "編譯成功率"
type: "metric"
domain: "quality"
sources: ["SRC-QA-001", "SRC-PROJ-006", "SRC-FUL-002", "SRC-KM-007"]
source_versions: ["SV-SRC-QA-001-1", "SV-SRC-PROJ-006-1", "SV-SRC-FUL-002-1", "SV-SRC-KM-007-2"]
updated: "2026-08-03"
status: "accepted"
---

# 編譯成功率

## 摘要

衡量可處理來源中成功生成並通過一致性檢查的比例。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-QUALITY-COMPILE-SUCCESS-RATE 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[quality/quality-security-operations|質量、安全與運營管理]]（REL-0236，證據 2 條）
- 協同支持 [[quality/graph-consistency|圖譜一致性]]（REL-0252，證據 2 條）
- [檢索響應時間](../quality/retrieval-latency.md) 協同支持本知識（REL-0253，證據 2 條）
- 協同支持 [[quality/relation-coverage|關係證據覆蓋率]]（REL-0326，證據 2 條）
- [模型可用性](../quality/model-availability.md) 協同支持本知識（REL-0328，證據 2 條）
- [知識版本發佈](../project/snapshot-release.md) 由其衡量本知識（REL-0390，證據 2 條）
- [配送範圍](../fulfillment/delivery-area.md) 由其衡量本知識（REL-0402，證據 2 條）
- [連接測試](../knowledge/connection-test.md) 由其衡量本知識（REL-0415，證據 4 條）

## 來源

- SRC-QA-001：SV-SRC-QA-001-1
- SRC-PROJ-006：SV-SRC-PROJ-006-1
- SRC-FUL-002：SV-SRC-FUL-002-1
- SRC-KM-007：SV-SRC-KM-007-1、SV-SRC-KM-007-2

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
