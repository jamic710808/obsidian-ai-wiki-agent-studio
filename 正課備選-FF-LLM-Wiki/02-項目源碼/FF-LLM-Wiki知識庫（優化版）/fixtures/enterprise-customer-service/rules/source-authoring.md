# 來源資料寫作約定

每份來源使用 YAML frontmatter，至少包含：

```yaml
source_id: SRC-ORD-001
source_version_id: SV-SRC-ORD-001-1
title: 訂單生命週期
document_type: specification
version: "1.0"
effective_date: 2026-06-01
owner: 訂單產品組
status: approved
```

正文采用專業業務文檔結構：文檔目的、適用範圍、核心定義、處理規則、異常與恢復、
驗收與記錄、相關資料。正文中的事實編號用於證據定位，但不預先聲明圖譜節點或寫入 JSON。

更新文件必須增加 `supersedes`，說明替代的 `sourceVersionId`，並保留舊文件。

