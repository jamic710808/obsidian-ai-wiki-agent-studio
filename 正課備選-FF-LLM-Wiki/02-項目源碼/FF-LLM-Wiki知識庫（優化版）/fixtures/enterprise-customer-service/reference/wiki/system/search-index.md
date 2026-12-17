---
knowledge_id: "K-SYSTEM-SEARCH-INDEX"
title: "檢索索引"
type: "component"
domain: "system"
sources: ["SRC-ARC-006", "SRC-ARC-001", "SRC-KM-006"]
source_versions: ["SV-SRC-ARC-006-1", "SV-SRC-ARC-001-1", "SV-SRC-KM-006-1"]
updated: "2026-08-03"
status: "accepted"
---

# 檢索索引

## 摘要

從已接受知識版本構建可重建的關鍵詞和語義檢索派生數據。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-SYSTEM-SEARCH-INDEX 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[system/system-interface-architecture|系統與接口架構]]（REL-0215，證據 2 條）
- 協同支持 [[system/object-storage|文件存儲]]（REL-0231，證據 2 條）
- [知識檢索](../knowledge/retrieval.md) 由其實現本知識（REL-0383，證據 2 條）

## 來源

- SRC-ARC-006：SV-SRC-ARC-006-1
- SRC-ARC-001：SV-SRC-ARC-001-1
- SRC-KM-006：SV-SRC-KM-006-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
