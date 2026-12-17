# Obsidian功能與插件速查

先按[完整課堂提示詞](01-公開課課堂提示詞.md)生成最小LLM Wiki，再打開同一目錄查看；擴展用於改善已有筆記的閱讀方式。本文參考課堂使用的Obsidian 1.15.1環境；不同版本的界面與插件要求以對應說明為準。

## 先走通同庫可視化查看

1. 記下Agent實際寫入的演練根目錄；裡面應有`Agent.md`、`raw/`、`wiki/`、`index.md`和`log.md`。
2. 在Obsidian的資料庫切換入口選擇“打開文件夾作為倉庫”（Open folder as vault），選擇這個根目錄。不要只選擇`wiki/`子目錄，也不要另建一份相同名字的庫。參見[官方打開已有文件夾說明](https://obsidian.md/help/vault)。
3. 打開`index.md`，沿實際鏈接進入一篇知識頁，閱讀正文。根據來源路徑或來源鏈接打開raw原文，核對它是否支持該條知識。
4. 打開一條相關知識鏈接，再查看反向鏈接和局部關係圖。圖譜線表達筆記之間的內部鏈接，不是Agent的推理軌跡。原生入口與含義見[反向鏈接](https://obsidian.md/help/plugins/backlinks)和[關係圖](https://obsidian.md/help/plugins/graph)。
5. Agent後續保存新筆記時，核對Obsidian中出現的文件名、路徑與正文。若看不到，先比較兩個工具的根目錄、確認文件實際落盤，再檢查界面狀態和篩選。

核對結果：文件找得到、關聯打得開、原文對得上。屬性搜索依賴筆記確實具有對應屬性；圖譜和閱讀架都不能代替正文與出處核對。

## 先用原生功能

| 想做什麼 | 從哪裡開始 | 看什麼結果 |
|---|---|---|
| 打開筆記、查找一段話 | 打開自己的演練目錄，查看Markdown正文與搜索結果 | 找到的正文與實際文件一致 |
| 從一篇筆記進入相關資料 | 使用內部鏈接、反向鏈接和局部關係圖 | 鏈接能打開真實目標；圖譜邊表示筆記鏈接 |
| 把資料、知識與任務放在一起看 | 使用原生Canvas排列文字、圖片或筆記卡片 | 連線能解釋組織關係；文件卡片可回到原筆記 |
| 把一組筆記排成資料卡片 | 啟用原生Bases，選擇Cards視圖並篩選筆記 | 卡片能打開對應筆記；有封面時檢查圖片真實存在 |

原生功能已足夠開始。圖譜和畫布有連線，不等於Agent已經讀取或執行過這些資料。

## 有明確需要，再選一個展示插件

| 可選插件 | 適合的需求 | 安裝時核對 |
|---|---|---|
| Notebook Navigator | 希望目錄、摘要和筆記切換更直觀 | 社區插件ID為`notebook-navigator`；[插件倉庫](https://github.com/johansan/notebook-navigator) |
| Bookshelf Base | 希望把AI專題筆記排成擬物閱讀架 | ID為`bookshelf-base`，作者dsebastien；[插件倉庫](https://github.com/dsebastien/obsidian-bookshelf) |
| Weread | 將微信讀書劃線和想法採集為本地筆記 | ID為`obsidian-weread-plugin`；[插件倉庫](https://github.com/zhaohongxuan/obsidian-weread-plugin)。單向同步可能重建正文，自己的整理另存關聯筆記 |
| Dataview | 按真實筆記屬性篩選、彙總資料清單 | ID為`dataview`；[插件倉庫](https://github.com/blacksmithgu/obsidian-dataview)。先有相應屬性，再配置查詢 |
| Excalidraw | 用可編輯圖解表達觀點、證據與關係 | ID為`obsidian-excalidraw-plugin`；[插件倉庫](https://github.com/zsviczian/obsidian-excalidraw-plugin)。圖解關聯不等於Agent已讀取正文 |
| Remotely Save | 通過已有云存儲在設備間同步文件 | ID為`remotely-save`；[插件倉庫](https://github.com/remotely-save/remotely-save)。同步不等於多人實時編輯，雲服務和收費功能另核 |

在“設置→第三方插件→瀏覽”搜索名稱，核對項目與版本後安裝、啟用，先在演練目錄試幾篇筆記。Bookshelf Base與另一個ID為`bookshelf`的插件是不同項目。

沒有對應的Base或筆記數據，單獨裝上插件不會自動產生課堂裡的閱讀架。先有內容，再配置視圖；按自己的需求先選一款，不要求全部安裝。

## 三個容易混淆的地方

- 文字保存在Markdown文件中，展示插件負責幫助你查看。重要成果應能獨立打開，不只存在於某個漂亮視圖。
- Canvas中的文字卡片保存在`.canvas`文件中；要作為獨立筆記複用時，另存為Markdown，再通過鏈接關聯。
- 多端同步、多人同時編輯與雲端Agent訪問，是不同能力。本次課堂小練習不要求購買同步服務，擴展方案等有實際需求時再評估。

2026-12-10按現行PPT與選擇指南同步以上插件的名稱、ID和倉庫映射，來源為[Obsidian官方社區插件清單](https://github.com/obsidianmd/obsidian-releases/blob/master/community-plugins.json)。安裝前以當前倉庫和兼容性說明為準。

原生說明：[Canvas](https://obsidian.md/help/plugins/canvas)、[Bases Cards](https://obsidian.md/help/bases/views/cards)。

飛書文檔用於交付確認後的成果，本地知識庫保留規則、來源和可複用知識；創建文檔不會自動建立兩端同步。已創建文檔的真實鏈接應記回本地任務記錄，後續從記錄接續。

這份速查與[課堂提示詞](01-公開課課堂提示詞.md)共同構成本次公開課的核心領取資料，不包含完整項目源碼、部署工程或全量工具調研。
