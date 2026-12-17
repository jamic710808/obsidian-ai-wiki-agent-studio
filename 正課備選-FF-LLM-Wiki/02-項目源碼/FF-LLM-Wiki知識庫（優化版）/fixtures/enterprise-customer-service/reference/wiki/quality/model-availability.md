---
knowledge_id: "K-QUALITY-MODEL-AVAILABILITY"
title: "模型可用性"
type: "metric"
domain: "quality"
sources: ["SRC-QA-001", "SRC-SEC-002", "SRC-SEC-001", "SRC-CAT-001"]
source_versions: ["SV-SRC-QA-001-1", "SV-SRC-SEC-002-1", "SV-SRC-SEC-001-1", "SV-SRC-CAT-001-1"]
updated: "2026-08-03"
status: "accepted"
---

# 模型可用性

## 摘要

衡量已配置默認模型連接測試和實際請求的成功情況。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-QUALITY-MODEL-AVAILABILITY 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[quality/quality-security-operations|質量、安全與運營管理]]（REL-0238，證據 2 條）
- 協同支持 [[quality/retrieval-latency|檢索響應時間]]（REL-0254，證據 2 條）
- [來源完整性](../quality/source-integrity.md) 協同支持本知識（REL-0255，證據 2 條）
- 協同支持 [[quality/compile-success-rate|編譯成功率]]（REL-0328，證據 2 條）
- [個人信息](../quality/personal-information.md) 協同支持本知識（REL-0330，證據 2 條）
- [商品與庫存管理](../catalog/catalog-inventory-management.md) 由其衡量本知識（REL-0391，證據 2 條）
- [退貨申請](../fulfillment/return-request.md) 由其衡量本知識（REL-0404，證據 2 條）
- [系統與接口架構](../system/system-interface-architecture.md) 由其衡量本知識（REL-0416，證據 2 條）

## 來源

- SRC-QA-001：SV-SRC-QA-001-1
- SRC-SEC-002：SV-SRC-SEC-002-1
- SRC-SEC-001：SV-SRC-SEC-001-1
- SRC-CAT-001：SV-SRC-CAT-001-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
