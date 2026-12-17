# FF - LLM Wiki知識庫源碼分析記錄

## 分析對象

- 項目名稱：FF - LLM Wiki知識庫
- 源碼指紋：`715bcd4d5e979c438aa4800adaa3f1eaf746514ebd4b7fd735cf87135513310a`
- 產品形態：本地優先的單用戶 Web 應用
- 當前知識基線：`KS-RETAIL-SERVICE-1.1`
- 核心數據規模：66 個邏輯來源、72 個來源版本、150 個知識節點、450 條關係、1112 條證據

## 前端入口與頁面職責

| 頁面 | 主要源碼 | 已確認職責 |
|---|---|---|
| 應用外殼 | `frontend/src/App.tsx` | 路由、側邊欄、全局搜索、品牌與五個一級模塊 |
| 知識問答 | `frontend/src/features/chat/ChatPage.tsx` | 推薦問題、會話、SSE 狀態、流式回答、引用面板和證據不足狀態 |
| 資料管理 | `frontend/src/features/sources/SourcesPage.tsx` | 文件導入、任務階段、輕量審核、發佈、失敗原因和重新處理 |
| 知識頁面 | `frontend/src/features/knowledge/KnowledgePage.tsx` | 知識目錄、Markdown 正文、關係、來源依據和完整資料閱讀 |
| 知識圖譜 | `frontend/src/features/graph/GraphPage.tsx` | 三維關係全景、搜索、領域篩選、鏡頭控制、節點詳情和跨頁動作 |
| 設置 | `frontend/src/features/settings/SettingsPage.tsx` | DeepSeek 在線配置、連接測試、本地模型範圍說明和外觀偏好 |
| 頁面聯動狀態 | `frontend/src/state/ui.ts` | 主題、側邊欄、減少動態效果、問題草稿和圖譜選中知識身份 |
| 接口客戶端 | `frontend/src/api/client.ts` | 版本化 REST、問答與編譯事件流的調用封裝 |

## 後端入口與業務職責

| 模塊 | 主要源碼 | 已確認職責 |
|---|---|---|
| 應用生命週期 | `backend/app/main.py` | 數據遷移、內置知識初始化、中斷任務標記、DeepSeek 狀態檢查和前端靜態資源託管 |
| 接口層 | `backend/app/api/router.py` | `/api/v1` 下的來源、編譯、知識、圖譜、會話、回答、設置與 SSE 接口 |
| 資料與知識生成 | `backend/app/services/compilation.py` | 文件校驗、來源版本、證據切分、DeepSeek 結構化生成、關係校驗、審核和快照發布 |
| 知識讀取與圖譜 | `backend/app/services/knowledge.py` | 當前快照查詢、來源追溯、圖譜投影、穩定佈局種子和設置視圖 |
| 帶引用問答 | `backend/app/services/qa.py` | 本地檢索、證據整理、DeepSeek 流式生成、引用綁定和證據不足邊界 |
| 模型設置 | `backend/app/services/settings.py` | DeepSeek 配置校驗、憑據引用、連接測試和主題偏好 |
| 任務執行 | `backend/app/workers/runner.py` | 進程內異步知識生成任務與中斷狀態恢復 |
| 數據模型 | `backend/app/db/models.py` | 來源、版本、證據、知識、關係、快照、任務、會話、回答和設置的持久化對象 |
| 初始化數據 | `backend/app/services/seed.py` | 通過正式對象模型寫入內置來源、預置知識快照、檢索索引與默認設置 |

## 數據一致性結論

資料、知識頁面、圖譜節點、圖譜關係和回答引用均從當前知識快照及其來源證據讀取。內置資料位於 `fixtures/enterprise-customer-service/`，首次啟動時由後端初始化服務寫入與用戶導入相同的數據模型；前端沒有另建一套圖譜數據或固定回答分支。

來源版本保留原始內容和內容摘要，知識及關係保存證據身份，證據保存來源版本與字符位置。知識頁面、圖譜詳情和回答引用可以沿同一組身份返回原文上下文。

## 狀態與恢復結論

知識生成任務先寫入 SQLite，再由進程內異步任務執行。階段、計數、候選結果、失敗原因與事件均由後端持久化，頁面刷新後可以重新讀取；服務意外停止時，未完成任務會被標記為中斷狀態。

問答先保存會話與問題，再使用當前知識快照檢索證據。回答過程通過持久化 SSE 事件返回；沒有足夠證據時保存 `insufficient` 結果，模型調用失敗時保存 `failed` 結果，並在頁面提供可理解的後續動作。

## 已實現邊界

- 支持 `.md`、`.markdown`、UTF-8 `.txt` 和可提取文本的 `.pdf`，單個文件不超過 10 MB。
- 掃描版 PDF 的 OCR 不在當前版本範圍內。
- DeepSeek 在線服務已接入知識生成和問答；配置必須通過連接測試後才能用於任務。
- 本地模型只提供明確未接入的界面說明，不創建運行配置，也不進入連接測試。
- 當前形態為本地單用戶應用，不包含賬號、權限、多租戶、雲端集群、圖數據庫、向量數據庫或分佈式任務隊列。

## 課程內容映射

課程介紹選取五項可獨立學習和驗收的核心功能：資料導入、知識生成與版本發佈；知識頁面與來源追溯；三維知識圖譜探索；帶引用知識問答；知識、圖譜與問答聯動。每項功能都對應當前源碼入口、運行狀態截圖和獨立流程圖。
