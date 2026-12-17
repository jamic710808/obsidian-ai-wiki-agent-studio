---
knowledge_id: "K-SYSTEM-KNOWLEDGE-SERVICE"
title: "知識服務"
type: "component"
domain: "system"
sources: ["SRC-ARC-006", "SRC-ARC-001", "SRC-PROJ-002", "SRC-PROJ-003"]
source_versions: ["SV-SRC-ARC-006-1", "SV-SRC-ARC-001-1", "SV-SRC-PROJ-002-1", "SV-SRC-PROJ-003-1"]
updated: "2026-08-03"
status: "accepted"
---

# 知識服務

## 摘要

提供知識詳情、來源、關係和當前知識版本讀取能力。

## 核心說明

本頁由多個來源中的定義、處理規則和可核驗關係重組而成。它以 K-SYSTEM-KNOWLEDGE-SERVICE 作為穩定身份，標題微調或圖譜重新佈局不會改變該身份。當前內容屬於知識版本 KS-RETAIL-SERVICE-1.1。

## 關係

- 屬於 [[system/system-interface-architecture|系統與接口架構]]（REL-0202，證據 2 條）
- 協同支持 [[system/compile-service|知識編譯服務]]（REL-0218，證據 2 條）
- [圖譜服務](../system/graph-service.md) 協同支持本知識（REL-0219，證據 2 條）
- 協同支持 [[system/source-service|資料服務]]（REL-0317，證據 2 條）
- [問答服務](../system/qa-service.md) 協同支持本知識（REL-0319，證據 2 條）
- [交付範圍](../project/delivery-scope.md) 由其實現本知識（REL-0333，證據 2 條）
- [知識審核人員](../project/knowledge-reviewer-role.md) 由其實現本知識（REL-0335，證據 2 條）
- [項目術語](../project/project-glossary.md) 由其實現本知識（REL-0338，證據 2 條）
- [知識版本發佈](../project/snapshot-release.md) 由其實現本知識（REL-0340，證據 2 條）
- [商品價格](../catalog/price.md) 由其實現本知識（REL-0348，證據 2 條）
- [引用](../service/citation.md) 由其實現本知識（REL-0375，證據 2 條）
- [知識處理與模型使用](../knowledge/knowledge-model-management.md) 由其實現本知識（REL-0377，證據 2 條）
- [來源證據](../knowledge/evidence-fragment.md) 由其實現本知識（REL-0379，證據 2 條）
- [知識項](../knowledge/knowledge-item.md) 由其實現本知識（REL-0380，證據 2 條）
- [知識關係](../knowledge/relation.md) 由其實現本知識（REL-0381，證據 2 條）
- 受其約束 [[quality/source-integrity|來源完整性]]（REL-0417，證據 2 條）
- 受其約束 [[quality/audit-log|操作記錄]]（REL-0425，證據 2 條）

## 來源

- SRC-ARC-006：SV-SRC-ARC-006-1
- SRC-ARC-001：SV-SRC-ARC-001-1
- SRC-PROJ-002：SV-SRC-PROJ-002-1
- SRC-PROJ-003：SV-SRC-PROJ-003-1

## 使用說明

知識頁面、圖譜節點和問答相關知識都使用同一 knowledgeId。需要核對結論時，應通過關係或回答中的 evidenceId 打開對應資料版本和原文位置。
