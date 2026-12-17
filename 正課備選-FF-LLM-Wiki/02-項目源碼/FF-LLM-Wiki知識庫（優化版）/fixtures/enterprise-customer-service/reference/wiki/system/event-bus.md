---
knowledge_id: "K-SYSTEM-EVENT-BUS"
title: "事件總線"
type: "component"
domain: "system"
sources: ["SRC-ARC-007", "SRC-ARC-001", "SRC-CAT-005", "SRC-OPS-003"]
source_versions: ["SV-SRC-ARC-007-1", "SV-SRC-ARC-001-1", "SV-SRC-CAT-005-1", "SV-SRC-OPS-003-1"]
updated: "2026-08-03"
status: "accepted"
---

# 事件總線

## 摘要

傳遞訂單、庫存、支付、履約和知識發佈等異步事件。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-SYSTEM-EVENT-BUS 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[system/system-interface-architecture|系統與接口架構]]（REL-0211，證據 2 條）
- 協同支持 [[system/api-gateway|接口網關]]（REL-0227，證據 2 條）
- [重試策略](../system/retry-policy.md) 協同支持本知識（REL-0228，證據 2 條）
- [缺貨](../catalog/stockout.md) 由其實現本知識（REL-0347，證據 2 條）
- [支付回調積壓事故](../quality/payment-callback-backlog.md) 依賴本知識（REL-0441，證據 2 條）

## 來源

- SRC-ARC-007：SV-SRC-ARC-007-1
- SRC-ARC-001：SV-SRC-ARC-001-1
- SRC-CAT-005：SV-SRC-CAT-005-1
- SRC-OPS-003：SV-SRC-OPS-003-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
