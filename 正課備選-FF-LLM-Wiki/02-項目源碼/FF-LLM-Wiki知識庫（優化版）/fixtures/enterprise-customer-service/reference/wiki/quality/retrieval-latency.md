---
knowledge_id: "K-QUALITY-RETRIEVAL-LATENCY"
title: "檢索響應時間"
type: "metric"
domain: "quality"
sources: ["SRC-QA-001", "SRC-SEC-002", "SRC-FUL-004"]
source_versions: ["SV-SRC-QA-001-1", "SV-SRC-SEC-002-1", "SV-SRC-FUL-004-1"]
updated: "2026-08-03"
status: "accepted"
---

# 檢索響應時間

## 摘要

衡量從提交檢索到獲得候選知識與證據的時間。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-QUALITY-RETRIEVAL-LATENCY 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[quality/quality-security-operations|質量、安全與運營管理]]（REL-0237，證據 2 條）
- 協同支持 [[quality/compile-success-rate|編譯成功率]]（REL-0253，證據 2 條）
- [模型可用性](../quality/model-availability.md) 協同支持本知識（REL-0254，證據 2 條）
- 協同支持 [[quality/graph-consistency|圖譜一致性]]（REL-0327，證據 2 條）
- [來源完整性](../quality/source-integrity.md) 協同支持本知識（REL-0329，證據 2 條）
- [物流狀態](../fulfillment/logistics-status.md) 由其衡量本知識（REL-0403，證據 2 條）

## 來源

- SRC-QA-001：SV-SRC-QA-001-1
- SRC-SEC-002：SV-SRC-SEC-002-1
- SRC-FUL-004：SV-SRC-FUL-004-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
