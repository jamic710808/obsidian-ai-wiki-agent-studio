---
knowledge_id: "K-QUALITY-CHANGE-RECORD"
title: "變更記錄"
type: "data_object"
domain: "quality"
sources: ["SRC-OPS-002", "SRC-QA-001", "SRC-OPS-001", "SRC-ORD-004"]
source_versions: ["SV-SRC-OPS-002-1", "SV-SRC-QA-001-1", "SV-SRC-OPS-001-1", "SV-SRC-ORD-004-1"]
updated: "2026-08-03"
status: "accepted"
---

# 變更記錄

## 摘要

記錄變更原因、範圍、負責人、驗證結果、發佈時間和回滾條件。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-QUALITY-CHANGE-RECORD 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[quality/quality-security-operations|質量、安全與運營管理]]（REL-0248，證據 2 條）
- 協同支持 [[quality/recovery-runbook|恢復手冊]]（REL-0264，證據 2 條）
- [支付](../order/payment.md) 受其約束本知識（REL-0398，證據 2 條）
- [訂單服務](../system/order-service.md) 受其約束本知識（REL-0428，證據 2 條）
- [版本 1.1](../project/release-1-1.md) 依賴本知識（REL-0449，證據 2 條）

## 來源

- SRC-OPS-002：SV-SRC-OPS-002-1
- SRC-QA-001：SV-SRC-QA-001-1
- SRC-OPS-001：SV-SRC-OPS-001-1
- SRC-ORD-004：SV-SRC-ORD-004-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
