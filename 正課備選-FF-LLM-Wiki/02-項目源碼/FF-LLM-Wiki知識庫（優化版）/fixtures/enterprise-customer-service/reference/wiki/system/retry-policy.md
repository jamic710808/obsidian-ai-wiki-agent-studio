---
knowledge_id: "K-SYSTEM-RETRY-POLICY"
title: "重試策略"
type: "rule"
domain: "system"
sources: ["SRC-ARC-007", "SRC-ARC-001"]
source_versions: ["SV-SRC-ARC-007-1", "SV-SRC-ARC-001-1"]
updated: "2026-08-03"
status: "accepted"
---

# 重試策略

## 摘要

只對明確可重試錯誤執行有限次數和退避間隔的重試，並保持冪等。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-SYSTEM-RETRY-POLICY 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[system/system-interface-architecture|系統與接口架構]]（REL-0212，證據 2 條）
- 協同支持 [[system/event-bus|事件總線]]（REL-0228，證據 2 條）
- [失敗事件隊列](../system/dead-letter-queue.md) 協同支持本知識（REL-0229，證據 2 條）

## 來源

- SRC-ARC-007：SV-SRC-ARC-007-1
- SRC-ARC-001：SV-SRC-ARC-001-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
