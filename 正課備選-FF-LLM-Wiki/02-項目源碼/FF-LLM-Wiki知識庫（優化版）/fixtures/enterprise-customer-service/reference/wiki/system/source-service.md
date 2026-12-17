---
knowledge_id: "K-SYSTEM-SOURCE-SERVICE"
title: "資料服務"
type: "component"
domain: "system"
sources: ["SRC-ARC-006", "SRC-ARC-001", "SRC-KM-001", "SRC-SEC-001"]
source_versions: ["SV-SRC-ARC-006-1", "SV-SRC-ARC-001-1", "SV-SRC-KM-001-1", "SV-SRC-SEC-001-1"]
updated: "2026-08-03"
status: "accepted"
---

# 資料服務

## 摘要

負責資料身份、來源版本、文件讀取狀態、只讀預覽和移除影響分析。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-SYSTEM-SOURCE-SERVICE 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[system/system-interface-architecture|系統與接口架構]]（REL-0200，證據 2 條）
- 協同支持 [[system/customer-service-ui|客戶服務界面]]（REL-0216，證據 2 條）
- [知識編譯服務](../system/compile-service.md) 協同支持本知識（REL-0217，證據 2 條）
- [知識服務](../system/knowledge-service.md) 協同支持本知識（REL-0317，證據 2 條）
- [資料版本](../knowledge/source-version.md) 由其實現本知識（REL-0378，證據 2 條）
- 受其約束 [[quality/masking-policy|脫敏規則]]（REL-0423，證據 2 條）

## 來源

- SRC-ARC-006：SV-SRC-ARC-006-1
- SRC-ARC-001：SV-SRC-ARC-001-1
- SRC-KM-001：SV-SRC-KM-001-1
- SRC-SEC-001：SV-SRC-SEC-001-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
