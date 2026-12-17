## v1.0.0 (2026-07-15) 首發：7 項能力 + 八模板畫廊

- 相對素材快照的唯一 assets 修復：05-canvas L105 與 06-research L140 的 placeholder 直引號截斷改為彎引號（方法論坑 2 實證，check_template_integrity.py 檢出）；其餘 8 個資產文件與快照 md5 一致。

八種 Chatbot 產品佈局基線模板 + 共享層契約 + 選型畫廊 + 隨包完整性校驗器，首發七項能力：

### 新增能力
- 八形態選型（決策）：按"這個產品的信任來自哪"一句判句選模板（溯源→02 / 過程透明→03 /
  少打字多點選→04 / 產出物是文檔→05 / 長任務→06 / 方案對比→07 / 分工協作→08 / 都不特殊→01）；
  用戶顯式點名時彈 index 畫廊讓用戶親挑，不替用戶定形態。
- 共享層契約（方法）：shared.css token（明暗兩套精確 hex）+ 骨架類名清單 + shared.js window.CT
  API（init/stream/demoReply/userMsg/aiMsg/toast）；共享層先立、每頁只寫差異區、單頁 200 行級。
- 建站工作流（方法）：三決策先鎖 → index 先行 → 共享層先立 → 逐頁建 + 專業密度 mock，防方向性返工。
- 接真後端（方法）：只改 CT.demoReply（假回覆鉤子）與 CT.stream（換 SSE 增量渲染）兩個點，
  消費端邏輯不變；token 不散 magic number。
- 產品紅線（約束）：基線模板≠演示館（首要教訓置頂）· 禁含糊詞/裸 hex · 按鈕地板 · craft 底線五條。
- 明暗雙主題驗收（驗收）：Playwright 閉環 navigate→等長模擬跑完→截圖→查 console→交互真點→
  明暗抽查，零 error + 交互真響應 + 雙主題都過三條硬標準；03/06/08 長模擬等跑完再截圖。
- 8 坑排查（診斷）：nth-child 錯位 / 彎引號截斷 / 主題按鈕目標態 / color-mix 透明色 /
  深拷貝 DOM 流式 / 按鈕地板 / 等跑完再截圖 / file://↔http 主題不互通，含表外症狀通用降級。

### 工具腳本
- scripts/check_template_integrity.py：零依賴 python3 頁面完整性四項機檢（裸 hex magic number /
  骨架類名存活 / 屬性直引號中文截斷 / 死按鈕啟發式），內置 `--selftest` 綠例（01 基線體）全過 +
  紅例（構造違規片段）雙向自證。

### 隨包資產
- assets/：八模板 HTML + index.html 選型畫廊 + shared.css + shared.js，共 11 個可改模板。
- references/：八模板速查表 + 8 坑對照表 + 視覺 token 表（明暗兩套精確 hex）。

### 追加計劃
- 新模板形態進 assets 即 minor 版本。
- 共享層契約隨真實後端接入反饋滾動。
