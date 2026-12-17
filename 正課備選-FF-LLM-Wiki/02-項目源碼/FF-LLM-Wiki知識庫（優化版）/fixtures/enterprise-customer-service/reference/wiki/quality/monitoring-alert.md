---
knowledge_id: "K-QUALITY-MONITORING-ALERT"
title: "監控告警"
type: "process"
domain: "quality"
sources: ["SRC-OPS-001", "SRC-QA-001", "SRC-OPS-002", "SRC-ORD-001"]
source_versions: ["SV-SRC-OPS-001-1", "SV-SRC-QA-001-1", "SV-SRC-OPS-002-1", "SV-SRC-ORD-001-1"]
updated: "2026-08-03"
status: "accepted"
---

# 監控告警

## 摘要

對模型不可用、編譯失敗、接口錯誤、檢索延遲和事件積壓產生可恢復告警。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-QUALITY-MONITORING-ALERT 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[quality/quality-security-operations|質量、安全與運營管理]]（REL-0246，證據 2 條）
- 協同支持 [[quality/audit-log|操作記錄]]（REL-0262，證據 2 條）
- [恢復手冊](../quality/recovery-runbook.md) 協同支持本知識（REL-0263，證據 2 條）
- [訂單與支付管理](../order/order-payment-management.md) 受其約束本知識（REL-0396，證據 2 條）
- [回答草稿](../service/answer-draft.md) 受其約束本知識（REL-0409，證據 2 條）
- [圖譜服務](../system/graph-service.md) 受其約束本知識（REL-0426，證據 2 條）
- [支付回調積壓事故](../quality/payment-callback-backlog.md) 觸發本知識（REL-0440，證據 2 條）

## 來源

- SRC-OPS-001：SV-SRC-OPS-001-1
- SRC-QA-001：SV-SRC-QA-001-1
- SRC-OPS-002：SV-SRC-OPS-002-1
- SRC-ORD-001：SV-SRC-ORD-001-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
