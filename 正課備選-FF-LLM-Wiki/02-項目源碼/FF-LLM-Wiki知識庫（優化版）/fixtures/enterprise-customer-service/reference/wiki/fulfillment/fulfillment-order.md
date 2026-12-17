---
knowledge_id: "K-FULFILLMENT-FULFILLMENT-ORDER"
title: "履約單"
type: "data_object"
domain: "fulfillment"
sources: ["SRC-FUL-001", "SRC-FUL-002"]
source_versions: ["SV-SRC-FUL-001-1", "SV-SRC-FUL-002-1"]
updated: "2026-08-03"
status: "accepted"
---

# 履約單

## 摘要

從訂單拆分出的履約執行對象，記錄門店或倉庫、方式、狀態和承諾時間。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-FULFILLMENT-FULFILLMENT-ORDER 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[fulfillment/fulfillment-aftersales-management|履約與售後管理]]（REL-0100，證據 2 條）
- [履約方式](../fulfillment/fulfillment-method.md) 協同支持本知識（REL-0117，證據 2 條）
- [配送](../fulfillment/delivery.md) 協同支持本知識（REL-0292，證據 2 條）

## 來源

- SRC-FUL-001：SV-SRC-FUL-001-1
- SRC-FUL-002：SV-SRC-FUL-002-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
