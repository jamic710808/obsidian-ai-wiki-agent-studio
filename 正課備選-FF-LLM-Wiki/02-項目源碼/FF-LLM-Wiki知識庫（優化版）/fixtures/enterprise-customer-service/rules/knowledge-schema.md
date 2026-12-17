# 演示知識編譯規則

## 知識類型

知識項類型採用直接、穩定的業務名稱：

- `domain`：領域總覽；
- `objective`：目標或驗收結果；
- `role`：參與角色；
- `concept`：業務或技術概念；
- `process`：有順序和狀態變化的流程；
- `rule`：可執行約束或判斷條件；
- `component`：系統組件或服務；
- `data_object`：穩定數據對象；
- `interface`：接口或事件契約；
- `metric`：可計算指標；
- `incident`：事故與修復事實；
- `release`：已發佈變更集合。

## 關係類型

| 類型 | 方向 | 含義 |
|---|:---:|---|
| `part_of` | 有向 | 來源知識屬於目標領域或更大對象 |
| `supports` | 有向 | 來源知識為目標提供業務或技術支撐 |
| `depends_on` | 有向 | 來源知識成立或執行依賴目標 |
| `implemented_by` | 有向 | 業務知識由目標組件實現 |
| `produces` | 有向 | 來源流程產生目標對象或狀態 |
| `triggers` | 有向 | 來源事件觸發目標流程或狀態 |
| `governed_by` | 有向 | 來源知識受目標規則或控制約束 |
| `measured_by` | 有向 | 來源知識由目標指標衡量 |
| `supersedes` | 有向 | 新知識版本替代舊版本事實 |
| `conflicts_with` | 無向 | 兩項候選事實存在待審核衝突 |

不得使用無明確含義的 `related_to` 來增加邊數。

## 頁面與鏈接

- 頁面路徑固定為 `reference/wiki/<domain>/<slug>.md`。
- `knowledgeId` 和 slug 在標題微調後保持不變。
- 所有互鏈寫成 `[[domain/slug]]`；禁止裸 `[[slug]]`。
- 每頁至少包含摘要、核心說明、關係和來源四部分。
- `index.md` 按領域列出全部頁面，併為每頁提供一行摘要。

## 來源與證據

- 來源正文只讀；編譯過程不能向 `raw/` 寫入任何文件。
- 證據使用 `sourceVersionId + path + charStart + charEnd` 定位。
- 每條已接受關係至少有一個證據片段。
- 更新來源創建新 `sourceVersionId`，不覆蓋歷史正文。
- 證據不足的候選關係不進入已接受預置快照。

## 預置快照

預置快照的 `compiledBy` 明確記錄 `Codex` 和編譯時間。它可以作為正式首個快照導入，
但它與後續 DeepSeek 編譯結果共用同一 schema。圖譜投影是快照派生物，不是新的知識來源。

