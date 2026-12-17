---
knowledge_id: "K-QUALITY-QUALITY-SECURITY-OPERATIONS"
title: "質量、安全與運營管理"
type: "domain"
domain: "quality"
sources: ["SRC-QA-001", "SRC-SEC-002", "SRC-SEC-001", "SRC-OPS-002"]
source_versions: ["SV-SRC-QA-001-1", "SV-SRC-SEC-002-1", "SV-SRC-SEC-001-1", "SV-SRC-OPS-002-1"]
updated: "2026-08-03"
status: "accepted"
---

# 質量、安全與運營管理

## 摘要

統一定義知識質量、隱私安全、運行監控、事故處理和變更記錄。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-QUALITY-QUALITY-SECURITY-OPERATIONS 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- [回答有據性](../quality/answer-groundedness.md) 屬於本知識（REL-0232，證據 2 條）
- [引用準確率](../quality/citation-accuracy.md) 屬於本知識（REL-0233，證據 2 條）
- [關係證據覆蓋率](../quality/relation-coverage.md) 屬於本知識（REL-0234，證據 2 條）
- [圖譜一致性](../quality/graph-consistency.md) 屬於本知識（REL-0235，證據 2 條）
- [編譯成功率](../quality/compile-success-rate.md) 屬於本知識（REL-0236，證據 2 條）
- [檢索響應時間](../quality/retrieval-latency.md) 屬於本知識（REL-0237，證據 2 條）
- [模型可用性](../quality/model-availability.md) 屬於本知識（REL-0238，證據 2 條）
- [來源完整性](../quality/source-integrity.md) 屬於本知識（REL-0239，證據 2 條）
- [個人信息](../quality/personal-information.md) 屬於本知識（REL-0240，證據 2 條）
- [數據分類](../quality/data-classification.md) 屬於本知識（REL-0241，證據 2 條）
- [脫敏規則](../quality/masking-policy.md) 屬於本知識（REL-0242，證據 2 條）
- [提示注入](../quality/prompt-injection.md) 屬於本知識（REL-0243，證據 2 條）
- [文檔安全處理](../quality/document-sanitization.md) 屬於本知識（REL-0244，證據 2 條）
- [操作記錄](../quality/audit-log.md) 屬於本知識（REL-0245，證據 2 條）
- [監控告警](../quality/monitoring-alert.md) 屬於本知識（REL-0246，證據 2 條）
- [恢復手冊](../quality/recovery-runbook.md) 屬於本知識（REL-0247，證據 2 條）
- [變更記錄](../quality/change-record.md) 屬於本知識（REL-0248，證據 2 條）
- [支付回調積壓事故](../quality/payment-callback-backlog.md) 屬於本知識（REL-0439，證據 2 條）
- [引用定位偏差事故](../quality/citation-offset-incident.md) 屬於本知識（REL-0442，證據 2 條）
- [會員敏感信息](../quality/member-sensitive-data.md) 屬於本知識（REL-0445，證據 2 條）

## 來源

- SRC-QA-001：SV-SRC-QA-001-1
- SRC-SEC-002：SV-SRC-SEC-002-1
- SRC-SEC-001：SV-SRC-SEC-001-1
- SRC-OPS-002：SV-SRC-OPS-002-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
