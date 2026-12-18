---
title: "軟體工程基礎｜開發工具與工程實踐"
category: "software"
topic: "開發工具與工程實踐"
questionCount: 11
source: "https://github.com/didilili/mianstack"
---

# 軟體工程基礎｜開發工具與工程實踐

本原件完整彙整面棧 MianStack「**軟體工程基礎 → 開發工具與工程實踐**」專題下全部 **11 篇已作答精華題解**（繁體中文版）。

---

## [Q-26623] Git 常用命令有哪些，各自在哪種開發場景使用？

- **難度**：進階 ｜ **題型**：操作實踐 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-26623
- **考點聚焦**：區分工作區、暫存區、分支和同步等常見操作。

## 核心回答

可以沿一次改動來記 `Git` 命令。**先檢查當前分支和修改，再決定哪些改動進本次提交，最後同步到遠端。** 工作區是正在編輯的檔案，暫存區是下一次提交的候選內容，提交則儲存在本地歷史裡。

| 開發場景           | 命令與作用                                                                                                                                                     |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 獲取倉庫和進入分支 | `git clone <仓库地址>` 獲取已有倉庫。`git switch <分支>` 切換分支，`git switch -c <新分支>` 建立並切換到新分支。                                               |
| 檢查當前改動       | `git status` 看當前分支和檔案狀態。`git diff` 對比工作區與暫存區，主要看已跟蹤檔案的未暫存改動。`git diff --staged` 對比暫存區與當前提交。                     |
| 整理和提交改動     | `git add -- <文件>` 把該檔案當前版本加入暫存區。`git restore --staged -- <文件>` 取消暫存，保留工作區內容。`git commit -m "<说明>"` 把暫存內容儲存為本地提交。 |
| 檢視歷史或定位變更 | `git log --oneline` 看提交歷史，`git show <提交>` 看某次提交的具體內容。                                                                                       |
| 獲取並整合更新     | `git fetch origin` 獲取遠端更新並更新對應的遠端跟蹤分支，便於檢查對方的新提交。`git pull` 將獲取和整合放在一起，整合方式取決於選項或配置。                     |
| 共享本地提交       | `git push -u origin <分支>` 將指定分支推向遠端並設定上游關係，便於後續同步。                                                                                   |

## 為什麼提交前要檢查暫存區

例如編輯已經跟蹤的 `options.txt`，用 `git add -- options.txt` 暫存後又修改了一遍。此時 `git diff` 顯示第二次改動，`git diff --staged` 顯示只有第一次改動將進入提交。想把兩次改動一起提交，可以再次執行 `git add -- options.txt`，核對暫存區再提交。

同事更新主分支後，可以先執行 `git fetch origin`。這會更新本地看到的 `origin/main`，當前功能分支仍停在自己的提交上。確認差異後，再按團隊規則合入更新。自己執行 `git commit` 後，如果還沒有推送，提交仍只在本地。推送功能分支後，再發起合併請求讓同事評審。

## 參考資料

- 國內：[阮一峰：常用 Git 命令清單](https://www.ruanyifeng.com/blog/2015/12/git-cheat-sheet.html)：參考檢視差異、歷史和同步的命令，組織日常操作對照。
- 國內：[JavaGuide：Git 核心概念總結](https://javaguide.cn/tools/git/git-intro.html)：借鑑工作區、暫存區、本地倉庫和遠端的分工。
- 國內：[Bo2SS：獨自使用 Git 時的常見場景](https://doublelll3.github.io/git3_2_%E7%8B%AC%E8%87%AA%E4%BD%BF%E7%94%A8Git%E6%97%B6%E7%9A%84%E5%B8%B8%E8%A7%81%E5%9C%BA%E6%99%AF/)：參考對比暫存檔案與工作區檔案的示例，說明為什麼提交前要分別檢查。
- 國內：[Gitee：Git 的基本概念、常用命令及例項](https://help.gitee.com/Git%20%E7%9F%A5%E8%AF%86%E5%A4%A7%E5%85%A8/Git%E7%9A%84%E5%9F%BA%E6%9C%AC%E6%A6%82%E5%BF%B5%E3%80%81%E5%B8%B8%E7%94%A8%E5%91%BD%E4%BB%A4%E5%8F%8A%E5%AE%9E%E4%BE%8B)：參考向託管倉庫推送的例項，說明遠端共享與本地提交是兩個步驟。
- 國外：[Pro Git：Recording Changes to the Repository](https://git-scm.com/book/en/v2/Git-Basics-Recording-Changes-to-the-Repository)：核對狀態、兩種差異以及暫存後再次編輯的行為。
- 國外：[Pro Git：Working with Remotes](https://git-scm.com/book/en/v2/Git-Basics-Working-with-Remotes)：核對遠端跟蹤分支、獲取和推送。
- 國外：[Git：git-restore](https://git-scm.com/docs/git-restore)：核對只恢復暫存區時工作區檔案的行為。

---

## [Q-7943] 工作中遇到程式碼問題時，你如何排查並驗證修復？

- **難度**：進階 ｜ **題型**：故障排查 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-7943
- **考點聚焦**：復現條件與因果定位。收集輸入、日誌和預期行為，縮小到最小可復現路徑，透過除錯或對照驗證根因，再用相應場景確認修復。

## 核心回答

**先把現象變成能重放的失敗，再用對照確認是哪一段程式碼造成的。** 我會記錄出問題的版本、輸入、環境、操作步驟，以及預期和實際結果。在可控環境逐步去掉無關步驟，把失敗縮小到一個介面或函式。用日誌、斷點或小範圍對照觀察中間值，確認正常和異常從哪一步開始分叉。修復後用同一條用例驗證舊版本會失敗、新版本能透過，再回歸受影響的分支和呼叫方。

## 例子｜庫存為 0 時顯示成了「未知」

假設需求規定，庫存為 0 應顯示 `0`，庫存資訊確實缺失才顯示「未知」。復現時固定版本和環境，在測試商品上分別用庫存 0、正數、缺失三條輸入，對照介面返回和顯示結果。

| 觀察位置             | 實際證據                                                         | 值得檢查的下一步                       |
| -------------------- | ---------------------------------------------------------------- | -------------------------------------- |
| 庫存介面返回         | 三條記錄分別是 `0`、`6`、`null`                                  | 確認庫存數值已正確到達展示服務         |
| 格式化函式入口和出口 | 輸入仍為 `0`，出口變為「未知」                                   | 把這條輸入單獨傳給格式化函式           |
| 最小復現             | 舊寫法 `str(stock or "未知")`，傳入 `0` 和 `None` 都輸出「未知」 | 核對業務契約，確認該分支應只識別缺失值 |

本例中，Python 將數字 `0` 視為假值，因此使用通用真假判斷會把有意義的數值交給預設值分支。把這個條件改成明確判斷 `None`，測試預期從庫存展示規則推出來。

```python
def format_stock(stock):
    return "未知" if stock is None else str(stock)


assert format_stock(0) == "0"
assert format_stock(None) == "未知"
assert format_stock(6) == "6"
```

把第一條斷言放在舊實現上應失敗，應用補丁後應透過。其餘兩條分別檢查缺失和正常庫存保持原樣。再在實際呼叫入口用三條資料驗證一次，確認序列化和頁面沒有把 0 再次轉成空值。若同一個格式化函式被多個地方呼叫，按呼叫關係選擇迴歸範圍。

## 偶發或本地暫時復現不了怎麼辦？

先保留請求標識、版本、環境差異和相關日誌，再用同版本配置與脫敏輸入嘗試重放。若懷疑併發，記錄觸發時兩個操作的先後關係，在測試環境嘗試控制該順序。排查時寫下每個假設應該出現的證據，逐個對照。只能看到故障後來未再次出現時，記錄已排除的因素和觀測範圍，繼續用能夠區分原因的用例或監控驗證。

## 對應教程

- [電商問數第 17 章：前後端聯調與日誌追蹤](https://github.com/didilili/ai-agents-from-zero/blob/96e115d510c76cec7e22598fe6f0449e99b344fd/实战项目-电商问数/17-前后端联调与日志追踪.md)：第 4 節和第 5 節演示先驗證介面、再聯調頁面，以及用 `request_id` 串聯同一次請求。本文進一步把異常縮小到一條輸入和一個函式。

## 參考資料

- 國內：[美團技術團隊：分散式會話跟蹤系統架構設計與實踐](https://tech.meituan.com/2016/10/14/mt-mtrace.html)：參考同一請求的關聯標識和上下游狀態，支援先找到資料在哪一段開始不符合預期。
- 國內：[Python 與 Go Web 開發指南：Debug 除錯神技](https://python-web-guide.readthedocs.io/zh/latest/debug/index.html)：參考按實際引數和協議約定檢查出錯路徑，採用從函式入參和結果逐段核對的方法。
- 國內：[JavaGuide：單元測試到底是什麼，應該怎麼做](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/system-design/basis/unit-test.md)：參考隔離外部依賴和重跑對應單測，補上真實呼叫入口的迴歸範圍。
- 國內：[禪道使用手冊：驗證和關閉 BUG](https://www.zentao.net/book/zentaopms/898.html?fullScreen=zentaoml)：參考修復後重跑原始場景，以及問題再次出現時重新處理的做法。
- 國外：[Google SRE：Effective Troubleshooting](https://sre.google/sre-book/effective-troubleshooting/)：依據觀察、提出假設和受控對照的過程，避免把同時出現的現象直接當作根因。
- 國外：[Stack Overflow：How to create a Minimal, Reproducible Example](https://stackoverflow.com/help/minimal-reproducible-example)：參考逐步去除無關程式碼並檢查失敗仍能重現的辦法，組織只有庫存格式化規則的最小樣例。

---

## [Q-1160] 多人開發出現 Git 衝突時如何處理？

- **難度**：基礎 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1160
- **考點聚焦**：雙方意圖與衝突後驗證。確認 merge/rebase 狀態，讀雙方業務意圖編輯最終檔案，檢查 diff 和相關測試後繼續；衝突多不等於選一側覆蓋。

## 核心回答

多人開發出現 `Git` 衝突時，先用 `git status` 確認正在進行 `merge` 還是 `rebase`，以及哪些檔案未合併；再對照雙方修改和業務意圖，把衝突檔案編輯成正確的最終結果。處理後檢查差異、執行相關測試，用 `git add` 標記已解決，再繼續當前操作。

衝突表示 `Git` 無法自動決定怎樣合併，不代表哪一方寫錯了。解決的目標也不是機械地選“我的”或“對方的”，而是保留仍然需要的行為，並處理兩邊改動之間的不相容。

## 具體處理步驟

1. **確認狀態和範圍。** `git status` 會說明當前操作和衝突型別，`git diff --name-only --diff-filter=U` 可以列出未解決的檔案。若合併尚未開始，先處理好已有未提交改動，再獲取目標分支最新狀態，按團隊約定選擇 `merge` 或 `rebase`。
2. **理解雙方為什麼改。** 檢視 `git diff`、衝突檔案周邊程式碼和相關提交，必要時與修改者對齊介面或業務規則。普通文字衝突中的 `<<<<<<<`、`=======`、`>>>>>>>` 分隔雙方內容；三方合併工具還可以顯示共同祖先，幫助判斷各自改了什麼。
3. **編輯最終結果。** 保留、組合或重寫所需邏輯，並刪除衝突標記。檔案刪除與修改衝突、重新命名衝突、二進位制檔案衝突不一定都有這種文字標記，需要根據最終應保留的檔案結構處理。
4. **檢查並暫存。** 用 `git diff --check` 檢查遺留衝突標記和空白問題，執行受影響模組的測試或構建。對解決好的檔案執行如 `git add -- config.json`，再看 `git diff --cached -- config.json` 和狀態，確認暫存的正是預期結果。`git add` 表示接受這個檔案版本，並不證明業務邏輯已經正確。
5. **繼續當前操作。** `merge` 衝突解決後執行 `git merge --continue`，也可以用 `git commit` 完成合並提交；`rebase` 則執行 `git rebase --continue`，它會繼續重放剩餘提交，後續還可能再次停在衝突處，重複處理即可。

例如，兩個人分別在同一份配置中開啟審計功能和鏈路追蹤。若最終兩個功能都需要，就應將配置合併為同時包含 `audit` 和 `trace`，而不是選一邊覆蓋另一邊；之後還要確認配置格式合法，以及兩個功能能否一起工作。如果改的是同一個超時引數，則需要根據呼叫鏈要求確定一個合適值，不能靠把兩行都留下來解決。

## merge 與 rebase 哪些地方不同

`merge` 合併雙方分支的結果，通常透過合併提交保留分叉歷史；`rebase` 則把當前分支的提交逐個重放到新基線上，產生新的提交，因此可能需要逐個解決衝突。

在普通 `merge` 中，`ours` 通常是當前分支，`theirs` 是待合入分支；`rebase` 的合併後端中，`ours` 是“新基線加上已經重放的結果”，`theirs` 是“當前正在重放的原分支提交”。所以不能把介面裡的 `ours/theirs` 永遠理解成自己的程式碼和同事的程式碼，使用整檔案接受按鈕前要看清內容。

如果需要放棄本次操作，`merge` 對應 `git merge --abort`，`rebase` 對應 `git rebase --abort`。它們不是繼續處理的步驟，也不能在混有複雜未提交改動時承諾恢復所有現場。`git rebase --skip` 會跳過當前提交，不能把它當作“忽略衝突並保留全部修改”。

## 常見追問

**沒有衝突標記，就說明合併正確嗎？**

不一定。兩個人修改不同位置時 `Git` 可能自動合併，但一方修改了介面引數，另一方仍按舊介面呼叫，仍會產生語義衝突。所以還需要檢視最終差異，執行相關測試，並對齊介面變更。

**推送時遠端又更新了怎麼辦？**

重新獲取遠端狀態，再按團隊約定整合新增提交、解決衝突並驗證。強制推送不會替你合併程式碼，不能用它代替衝突處理；共享分支的歷史改寫尤其需要與協作者採用一致的流程。

**怎樣減少衝突？**

保持提交和分支範圍清晰，及時整合目標分支，提前溝通介面、公共配置等交叉修改。批次格式化、檔案移動與業務變更分開，會更容易識別真正需要人工判斷的衝突。

## 參考資料

- 國內：[JavaGuide：Git 核心概念總結](https://javaguide.cn/tools/git/git-intro.html)：借鑑工作區、暫存區、提交和分支整合的說明，解釋正文中解決衝突後仍需定向暫存、核對並提交的過程。
- 國內：[廖雪峰：解決衝突](https://liaoxuefeng.com/books/git/branch/merge/index.html)：採用兩個分支修改同一行的例子，說明正文中衝突標記、按雙方意圖編輯最終結果與提交的步驟。
- 國內：[阮一峰：常用 Git 命令清單](https://www.ruanyifeng.com/blog/2015/12/git-cheat-sheet.html)：參考狀態、工作區差異、暫存差異和按檔案暫存的說明，區分正文各條命令檢查和修改的 Git 狀態。
- 國外：[Git：git-merge](https://git-scm.com/docs/git-merge)：衝突呈現、三方版本、繼續和中止章節，說明怎樣完成合並，以及已有未提交改動對中止恢復的影響。
- 國外：[Git：git-rebase](https://git-scm.com/docs/git-rebase)：依據衝突暫停、continue/abort/skip 與合併後端的 ours/theirs 定義，解釋正文中 rebase 處理路徑及雙方語義的差別。

---

## [Q-4266] Vite 與 Webpack 有什麼區別，為什麼 Vite 生產構建通常使用 Rollup？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-4266
- **考點聚焦**：開發服務與構建工具版本演進。區分版本：傳統Vite開發期按需提供ESM，早期生產構建用Rollup打包最佳化；當前官方文件已說明Rolldown統一鏈路。與Webpack比較繫結專案版本，不把Rollup寫成所有版本的現行預設。

## 核心回答

`Vite` 的經典開發模式利用瀏覽器原生 `ESM`，瀏覽器請求哪個業務模組，開發伺服器就轉換並返回哪個模組。`Webpack` 的常規開發流程從入口構建模組圖，編譯相關依賴並把生成的產物提供給瀏覽器。兩者都支援熱模組替換（`HMR`），差異主要在啟動時需要準備多少程式碼、某個模組改動後怎樣把更新交給瀏覽器。

題裡的 `Rollup` 對應傳統版本，例如 `Vite 6`、`Vite 7` 的預設工具鏈。開發期用 `esbuild` 預構建部分第三方依賴，生產期由 `Rollup` 打包。**`Vite 8` 起，`Rolldown` 接手依賴預構建和生產打包。** 當前 `Vite 8.4` 系列延續這套工具鏈，`Vite` 同時使用基於 `Oxc` 的轉換工具。

## Vite 如何減少開發期等待

例如應用有首頁和懶載入的報表頁。`Vite` 啟動後，瀏覽器先請求首頁用到的模組。只要使用者還沒有開啟報表頁，伺服器通常可以暫緩轉換該頁的業務程式碼。第三方依賴則可以先做預構建，將 `CommonJS` 等依賴整理為瀏覽器可用的 `ESM`，也能把拆成許多小模組的依賴合併，減少請求數。編輯首頁元件時，`Vite` 根據模組圖把更新傳播到能接受熱更新的邊界，找不到合適邊界時會回退到頁面重新整理。

`Webpack` 開發時走打包管線，`loader` 轉換模組，`plugin` 可以參與整個構建過程。它也可以透過增量編譯、快取、按需載入和 `HMR` 改善開發體驗。如果專案依賴自定義 `loader` 或 `plugin`，先確認遷移後能否保留這些功能，再在同一專案上比較冷啟動、熱更新和生產構建。

## 舊版 Vite 為什麼用 Rollup 構建

開發時按原始碼模組請求，改動反饋快。生產環境中，如果深層依賴仍按原始碼層級逐個請求，瀏覽器要順著多層 `import` 才發現後續資源。打包器掌握模組圖後，可以刪除符合條件的未使用程式碼，將報表頁這樣按需載入的功能拆成獨立檔案，並提取適合複用的共享程式碼。產物可以用更少的請求載入，還能配合快取。

舊版 `Vite` 採用 `Rollup`，是因為它能處理這些產物最佳化，並提供 `Vite` 當時採用的靈活外掛介面。`esbuild` 在舊工具鏈中主要用來快速處理開發依賴，`Webpack` 則同樣有 `tree shaking`、拆包等生產最佳化能力。遷到 `Vite 8` 時，可以用 `build.rolldownOptions` 調整生產打包，已有的 `Rollup` 外掛和自定義配置需要按遷移文件核對相容性。

## 對應教程

- [電商問數：前後端聯調與日誌追蹤](https://didilili.github.io/ai-agents-from-zero/#/实战项目-电商问数/17-前后端联调与日志追踪) §4.2 演示用 Vite 啟動前端開發服務，並把開發期 API 請求代理給後端。

## 參考資料

- 國內：[清華大學出版社：《大前端三劍客》樣章](https://www.tup.tsinghua.edu.cn/upload/books/yz/097478-01.pdf#page=55)：參考第 3.5.3 節關於舊版 Vite 按請求轉換 ESM 和 Webpack 打包服務的說明。
- 國內：[碼上自由：重溫前端打包工具 Webpack](https://paxton-miller.github.io/2026/06/05/%E9%87%8D%E6%B8%A9%E5%89%8D%E7%AB%AF%E6%89%93%E5%8C%85%E5%B7%A5%E5%85%B7-Webpack/)：參考入口、loader 和 plugin 的職責，整理 Webpack 的模組構建流程。
- 國內：[青見春山：構建工具](https://www.gljworld.live/docs/front-end/interview/theory/engineering/01-%E6%9E%84%E5%BB%BA%E5%B7%A5%E5%85%B7)：參考依賴預構建一節，解釋傳統 Vite 如何轉換 CommonJS 及減少模組請求。
- 國內：[Front Frontier：現代構建工具、打包器與編譯器](https://minsecrus.github.io/FrontFrontier/guide/tooling/build-tools)：參考 Vite 8 統一打包後端及 Oxc 的角色。
- 國內：[觀測雲編輯部：Vite 和 Webpack 對比](https://www.guance.com/learn/articles/vite-vs-webpack)：採用版本劃分和外掛配置遷移的提醒。
- 國外：[Vite：Why Vite（Vite 7）](https://v7.vite.dev/guide/why)：核對舊版依賴預構建、原始碼按需編譯和生產採用 Rollup 的理由。
- 國外：[Vite：Migration from v7](https://vite.dev/guide/migration)：核對 Vite 8 的依賴最佳化、生產打包和新版配置名。
- 國外：[Vite：Releases](https://v8.vite.dev/releases)：核對當前常規維護的 8.4 版本系列。
- 國外：[Webpack：Concepts](https://webpack.js.org/concepts/)：核對模組圖、入口、loader 和 plugin 的職責。

---

## [Q-2026] 專案為什麼選擇這些技術，是為了學習還是有其他考量？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2026
- **考點聚焦**：業務選型與學習目標。每元件對應實際需求與替代方案，給收益和運維成本，學習目標可說但與業務必要性分開。

## 核心回答

技術選型要從專案目標和約束解釋：每個元件解決哪個問題，有哪些更簡單的替代方案，選擇它帶來什麼收益，又增加什麼成本。學習新技術也可以是個人專案的目標，但應與業務需要分開說明。

例如，一個知識問答專案可以用關聯式資料庫儲存使用者、許可權和文件元資訊，用檢索元件查詢相關資料，用工作流或 Agent 組織工具呼叫。選擇依據應落到資料規模、查詢方式、一致性、延遲、部署資源及團隊熟悉度，再用同一批任務驗證方案是否達標。熱門和簡歷上好看都不足以解釋為什麼需要某個元件。

## 怎樣把理由講具體

以下是可結合實際專案調整的表達示例：

“專案首先要讓使用者查到持續更新的內部資料，並看到答案來源，所以採用檢索增強生成。最初可以先用關聯式資料庫和簡單檢索建立基線；當語義查詢、篩選或容量需要超過基線能力時，再引入專門的檢索元件。流程固定的部分用普通程式碼或工作流，只有需要根據工具返回動態決策的部分才引入 Agent。框架能提供狀態流轉和恢復能力，但也要承擔依賴升級、除錯和部署成本。”

這裡最重要的是**需求、機制、驗證之間有對應關係**：說選擇快取降低重複查詢壓力，就要講清快取什麼、過期多久、資料更新後如何處理；說選擇佇列解耦長任務，就要說明請求如何返回、任務怎樣查詢、失敗如何恢復，而不只說“支援高併發”。

## 怎樣比較替代方案

先固定任務和限制，再比較方案。檢索場景可以對比簡單關鍵詞查詢、向量檢索或混合檢索的召回效果和延遲；執行框架可以比較普通函式、固定工作流和動態 Agent 的完成率、可控性及恢復成本。沒有測過時講清當前選擇的判斷依據與待驗證項，不把架構圖當成效能結果。

個人專案可以主動說明某一部分為了理解機制而自行實現，同時解釋若用於正式業務，會優先採用怎樣的成熟方案。團隊專案則還要考慮現有技術棧、可維護人員、監控備份、遷移回退和供應商依賴。

## 常見追問

- **為什麼不直接用一個資料庫完成全部功能？** 先看它是否已滿足事務、檢索與容量要求；額外元件只有在獨立需求明確、收益超過同步和運維成本時才值得引入。
- **什麼時候會推翻當前選擇？** 達不到質量或延遲目標、容量增長導致成本不可接受、維護負擔失控，或更簡單方案已能穩定覆蓋需求。預先定義這些條件，比承諾某種技術永遠最優更有說服力。

## 對應教程

- [AI Agents From Zero](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/1-3-RAG%E3%80%81%E5%BE%AE%E8%B0%83%E3%80%81%E7%BB%AD%E8%AE%AD%E4%B8%8E%E6%99%BA%E8%83%BD%E4%BD%93%E9%80%89%E5%9E%8B.md) 的“RAG、微調、續訓與智慧體選型”從知識、行為和執行流程區分方案；可以回看這種先定位問題再選擇技術的順序。

## 參考資料

- 國內：[JavaGuide / Snailclimb：分散式系統詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/distributed-system/distributed-system-intro.md)：從單體到分散式的演進案例說明容量、可用性收益與網路、一致性成本應一起比較。
- 國內：[JavaGuide / Snailclimb：高可用系統設計](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/high-availability/high-availability-system-design.md)：借鑑快取、非同步處理及故障恢復的設計要求，補充正文中技術選型需要說明元件作用、失敗恢復和運維成本的論證。
- 國內：[zero2Agent / ranxi2001：架構選型：ReAct、Plan-and-Execute 與 ToT 怎麼選](https://github.com/ranxi2001/zero2Agent/blob/0c0eb7693105d281b146bb98f3a7f30da6f1ceea/learn-agent-interview/01-architecture-design/index.md)：借鑑按任務不確定性比較執行正規化的思路，解釋正文中普通函式、工作流和動態 Agent 的選擇，並用同條件延遲、成功率和恢復成本驗證。
- 國外：[Martin Fowler：Monolith First](https://martinfowler.com/bliki/MonolithFirst.html)：單體優先的討論說明新系統應先驗證業務邊界，再為獨立擴充套件和部署承擔服務拆分成本。
- 國外：[Dan McKinley：Choose Boring Technology](https://boringtechnology.club/)：參考工具選擇與開發維護負擔的討論，說明正文中學習收益和業務交付收益需要分別交代。

---

## [Q-0559] Go 與 Java 有哪些區別？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0559
- **考點聚焦**：語言機制與服務開發取捨。Go 結構體/介面、顯式錯誤和 goroutine，Java 類體系/異常和 JVM 生態；用實際服務需求比較團隊與執行成本。

## 核心回答

`Go` 和 `Java` 都是靜態型別語言，都有自動垃圾回收，也都能做高併發服務。主要區別在型別組織方式、錯誤處理、執行時與併發生態；不能簡單歸納成“`Go` 有併發、`Java` 沒有”或“`Go` 一定更快”。選型要結合已有系統、庫、團隊能力與實測負載。

## 語言與執行時的主要差異

**型別與多型**：`Java` 以類和介面組織程式碼，類透過 `implements` 顯式宣告實現介面，也支援類繼承。`Go` 主要使用結構體組合和介面，型別只要具備介面要求的方法集，就可以隱式實現介面，無須宣告實現關係。`Go` 的值接收者和指標接收者會影響方法集，因此“有同名方法”還需要核對接收者與完整簽名。

**執行方式**：常見 `Java` 程式碼編譯成位元組碼，在 `JVM` 上解釋或經 `JIT` 編譯執行，獲得成熟的執行時診斷與最佳化能力。`Go` 通常提前編譯成本機程式，幷包含支援排程、`GC` 等功能的執行時；它並非“沒有虛擬機器，所以沒有執行時”。交叉編譯、依賴及本地呼叫仍需按實際專案評估。

**錯誤處理**：`Go` 常透過返回 `error` 顯式傳遞可預期錯誤，呼叫方選擇處理或繼續返回；`Java` 主要使用異常機制，也可透過結果物件表達業務失敗。二者都需要合理設計錯誤邊界，不能把 `Go` 的 `panic` 當作每個業務錯誤的預設處理方式。

## 併發模型如何比較

`Go` 把 `goroutine` 交給執行時排程，透過 G、M、P 等機制將大量任務複用到作業系統執行緒上；`channel` 常用於傳遞資料和協調，互斥鎖同樣適用。`goroutine` 並不會自動避免競態、死鎖或洩漏，無界建立也會消耗記憶體和外部資源。

`Java` 有執行緒、執行緒池、鎖、併發集合和非同步工具；`JDK` 21 還提供虛擬執行緒。因此應比較實際使用的 `Java` 版本和併發模型。無論 `goroutine` 還是虛擬執行緒，都不會讓資料庫連線、CPU、下游吞吐無限增長；仍需限流、超時、取消和資源上限。

## 面試中怎樣落到工程判斷

`Java` 在現有企業應用、成熟框架和 `JVM` 診斷工具方面可能更便於複用；`Go` 的工具鏈、部署形態和併發程式設計方式也適合許多服務與基礎設施場景。效能結論應以相同功能、資料規模和資源約束下的吞吐、尾延遲、記憶體及運維成本為依據。

如果追問從 `Go` 轉 `Java` 的難點，可以討論顯式介面、異常體系、泛型、框架生命週期和 `JVM` 排障的學習差異；已有專案經歷則按真實職責說明，不能用語言特點替代實際經驗。

## 參考資料

- 國內：[JavaGuide / Snailclimb：Java 基礎常見面試題（上）](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/basis/java-basic-questions-01.md)：參考 Java 的類、介面和 JVM 執行方式，建立正文比較 Java 與 Go 型別組織和執行方式的基線。
- 國內：[Draven / Go 語言設計與實現：排程器](https://draven.co/golang/docs/part3-runtime/ch06-concurrency/golang-goroutine/)：排程器結構部分解釋 goroutine 與作業系統執行緒之間的關係，避免把輕量併發誤解為沒有執行緒。
- 國內：[Draven / Go 語言設計與實現：介面](https://draven.co/golang/docs/part2-foundation/ch04-basic/golang-interface/)：借鑑介面與方法集的說明，解釋正文中 Go 隱式實現介面與 Java 顯式實現介面的區別。
- 國外：[Go 官方專案：Frequently Asked Questions](https://go.dev/doc/faq)：官方 FAQ 用於核對隱式介面和組合設計，並避免把 Go 描述成沒有執行時或沒有泛型的語言。
- 國外：[Oracle：Java Language Specification SE21 — Types, Values, and Variables](https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html)：JLS 型別章節用於核准 Java 的靜態型別基礎，支撐型別系統比較。

---

## [Q-1903] 專案為什麼使用 Lua 指令碼？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1903
- **考點聚焦**：多步讀判寫與指令碼原子性。需多個Redis讀判寫原子完成並減往返時用Lua，說明具體庫存/限流步驟，執行錯誤不自動回滾。

## 核心回答

以開源閘道器 Apache APISIX 的 Redis 限流為例，多個閘道器例項需要共享同一個請求計數和視窗過期時間。第一次請求要建立帶 TTL 的計數，之後的請求要在同一個視窗內累加並讀到更新後的計數。**把檢查 TTL、初始化或累加、返回計數放在 Redis 的一次 Lua 執行中**，同一節點上的其他請求就不會在這些步驟中插入，也能減少客戶端與 Redis 之間的往返。選擇 Lua 是因為幾個操作圍繞同一份狀態、需要作為整體執行。單條 Redis 命令已經足夠時，用單命令即可。

## 在這個專案裡，指令碼究竟做了什麼？

以 APISIX 3.18.0 的同步固定視窗模式為例，閘道器把計數鍵和本次呼叫的開銷交給 Redis。

1. 指令碼讀取該鍵的毫秒 TTL。如果還沒有有效視窗，寫入本次開銷作為初始計數，同時設過期時間。
2. 如果視窗已經存在，指令碼在原計數上加本次開銷，保留已有過期時間，並把更新後的計數與 TTL 返回。
3. 閘道器用配置的配額減去指令碼返回的計數。差值小於零時拒絕本次請求。該實現會先記錄這次計數，超限請求也會計入當前視窗。

用一個本地 Redis 節點執行這段真實指令碼，設視窗 30 秒、配額 3，每次開銷為 1。8 次提交得到從 1 到 8 的不同計數，閘道器的判斷式對應 3 次放行、5 次拒絕。原視窗 TTL 一直減少。Lua 保證每次讀寫前後其他請求不會夾進來，此例只測 Redis 的指令碼路徑。若改成各閘道器各自維護本地計數，只適合明確按例項限流的場景。

## 為什麼不用其他做法？

流水線能合併多條請求的網路往返，但讀出舊值、在客戶端判斷、再寫回，仍可能被其他請求插入。用事務和 `WATCH` 也能在修改前校驗版本，系統要自行處理競爭失敗和重試。Lua 可以把這個短分支就地處理。如果指令碼執行時間很長，同一節點上的其他操作就會被拖住。執行時錯誤也可能留下已經完成的寫入。上線時應在寫前校驗引數和鍵型別，指令碼只做短小的資料操作，業務方還要明確如何區分已超額、Redis 不可用及呼叫超時。

## 對應案例

- [Apache APISIX 3.18.0：固定視窗 Redis 指令碼與呼叫邏輯](https://github.com/apache/apisix/blob/3.18.0/apisix/plugins/limit-count/util.lua)：核對首請求如何寫入帶 TTL 的初值、後續怎樣累加、閘道器用什麼返回值決定拒絕。

## 參考資料

- 國內：[API7 閘道器：提升多閘道器例項下的限流精度](https://docs.apiseven.com/api7-gateway/how-to-guides/traffic-management/rate-limiting-accuracy/)：核對 Redis 共享計數及逐請求同步和批次同步之間的取捨。
- 國內：[阿里雲 Tair：Lua 指令碼的基本語法與使用規範](https://help.aliyun.com/zh/redis/support/usage-of-lua-scripts/)：核對單分片執行、指令碼快取和鍵引數的邊界。
- 國內：[騰訊雲開發者社群：限流演算法選型與 Redis 實現](https://developer.cloud.tencent.com/article/2741708)：參考多例項共享計數、視窗初始化及限流規則的應用場景。
- 國內：[youdozi：用 Redis 實現請求限流](https://youdozi.github.io/zh-CN/posts/2026-11-10-redis-lua-rate-limit/)：參考同時更新計數和過期時間，以及超限與依賴不可用的結果區分。
- 國外：[Redis：Scripting with Lua](https://redis.io/docs/latest/develop/programmability/eval-intro/)：核對服務端原子執行、條件更新與指令碼快取行為。
- 國外：[AWS ElastiCache：Persistent connection issues](https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/TroubleshootingConnections.html)：核對指令碼執行阻塞同一引擎的其他請求，說明指令碼保持短小的原因。

---

## [Q-1159] git revert 和 git reset 有何區別？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1159
- **考點聚焦**：反向提交與分支指標移動。revert 新建反向提交適合共享歷史，reset 移分支指標且按模式影響暫存/工作區，先核未儲存工作。

## 核心回答

`git revert` 透過**新增提交**抵消指定提交的改動，原來的提交仍保留在歷史中。`git reset <提交>` 把當前分支指標移到目標提交，再按選項決定是否改動暫存區和工作區。已經共享的提交通常用 `revert` 修正。個人分支的提交還未共享、想重新整理時，可以按要保留的本地狀態選擇 `reset` 模式。

## reset 的三種模式

下表說的是重置到某個提交的形式：

| 模式              | 當前分支     | 暫存區               | 工作區                         |
| ----------------- | ------------ | -------------------- | ------------------------------ |
| `--soft`          | 移到目標提交 | 保留現有內容         | 保留現有檔案                   |
| `--mixed`（預設） | 移到目標提交 | 更換為目標提交的內容 | 保留現有檔案                   |
| `--hard`          | 移到目標提交 | 更換為目標提交的內容 | 將跟蹤檔案恢復為目標提交的狀態 |

`--hard` 會丟棄因此被覆蓋的未提交改動，也可能移除擋在目標寫入路徑上的未跟蹤檔案。操作前應先用 `git status`、`git diff` 和 `git diff --staged` 看有哪些本地內容。

只想撤銷某個檔案的暫存，用 `git reset HEAD -- <文件>`。這個帶路徑的形式只把該檔案的暫存版本恢復到 `HEAD`，分支位置和正在編輯的內容都保留。

## 用同一段歷史看差別

假設歷史為 `A → B → C`。B 開啟了一個錯誤配置，C 又新增了與配置無關的報表。此時對 B 執行 `git revert <B 的提交号>`，會新增 D，把該配置改回去，同時保留 B、C 的提交和報表內容。如果後續提交改到了同一部分，生成反向改動時也可能出現衝突。

如果從 C 把分支重置到 A，當前分支就直接指向 A。想保留現在的檔案和暫存內容，用 `--soft`。想保留檔案內容並重新決定哪些改動要提交，用 `--mixed`。需要把跟蹤檔案一併恢復到 A 時，才涉及 `--hard`。

## 參考資料

- 國內：[廖雪峰：版本回退](https://liaoxuefeng.com/books/git/time-travel/reset/index.html)：參考目標版本與當前指標的變化，說明為什麼重置前要檢查工作區。
- 國內：[阮一峰：常用 Git 命令清單](https://www.ruanyifeng.com/blog/2015/12/git-cheat-sheet.html)：參考按檔案撤銷暫存、把分支移到提交以及生成反向提交的區別。
- 國內：[Bo2SS：獨自使用 Git 時的常見場景](https://doublelll3.github.io/git3_2_%E7%8B%AC%E8%87%AA%E4%BD%BF%E7%94%A8Git%E6%97%B6%E7%9A%84%E5%B8%B8%E8%A7%81%E5%9C%BA%E6%99%AF/)：借鑑分別檢查工作區、暫存區與當前提交的做法，說明按路徑重置的範圍。
- 國內：[阿里云云效：程式碼庫常用使用問題](https://help.aliyun.com/zh/yunxiao/user-guide/code-base-usage-issues/)：參考共享程式碼的回滾流程，解釋保留原提交的應用場景。
- 國外：[Git：git-revert](https://git-scm.com/docs/git-revert)：核對反向提交、應用時的衝突及其恢復行為。
- 國外：[Git：git-reset](https://git-scm.com/docs/git-reset)：核對三種模式、按路徑重置和對未跟蹤檔案的影響。
- 國外：[Pro Git：Reset Demystified](https://git-scm.com/book/en/v2/Git-Tools-Reset-Demystified)：參考當前提交、暫存區和工作區的對照，整理模式表。

---

## [Q-6668] Git merge 與 rebase 如何改變提交歷史，團隊中應怎樣選擇？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6668
- **考點聚焦**：提交拓撲與歷史重寫。merge保留兩條歷史並可能生成合並提交，rebase把提交重放到新基線而改變提交ID；共享歷史需按協作約定，個人分支可用重放整理。

## 核心回答

`git merge` 把兩條歷史整合到當前分支。分支已經分叉時，通常會建立一個有兩個父提交的合併提交，兩條分支原有的提交都保留下來。允許快進且當前提交是被合入提交的祖先時，`merge` 只移動當前分支指標。

`git rebase` 把當前分支上的提交重放到新基線上。**只要提交被重放到新的父提交上，提交 ID 就會變化。** 團隊選擇時先看協作者是否已經基於原提交開發，再決定要保留分叉與整合記錄，還是讓該功能的提交接在主線之後。

## 同一批改動會得到什麼歷史

例如兩條分支從 `A` 分開，`main` 加了 `B`，`feature` 加了 `C`、`D`。假設各次提交改動不同檔案。

- 在 `main` 上執行 `git merge feature`，會新建 `M`。它的父提交是 `B` 和 `D`，`C`、`D` 仍以原 ID 保留。
- 在 `feature` 上執行 `git rebase main`，會把 `C` 和 `D` 的改動分別重放成 `C′`、`D′`，歷史變為 `A → B → C′ → D′`。此時 `feature` 指向 `D′`，`main` 仍指向 `B`。隨後在 `main` 上執行 `git merge --ff-only feature`，就能把 `main` 移到 `D′`。

這個例子的最終檔案可以相同，提交歷史卻不同。複雜變更如果需要人工解決衝突，還要核對兩種路徑的最終檔案和執行結果。變基會逐個重放提交，衝突可能在不同提交上分別出現。

## 團隊中怎樣選擇

- **共享分支已有同事基於這些提交繼續開發。** 優先用 `merge` 保留大家引用的原提交。如果需要在主線清楚標出每個功能何時合入，團隊可以選擇保留一個合併提交。
- **個人功能分支還未共享。** 如果團隊希望主線保持線性，可以先把個人提交變基到最新主線，解決衝突並驗證，再按團隊約定合入。

合併請求裡的合入選項可以單獨約定。例如個人分支整理後，團隊仍可用帶合併提交的方式記錄整合。選哪種方式，主要取決於提交是否已經被他人使用，以及團隊希望在主線上保留什麼資訊。

## 參考資料

- 國內：[廖雪峰：Rebase](https://liaoxuefeng.com/books/git/branch/rebase/)：借鑑變基前後的提交圖，說明為什麼基線變化會得到新的提交。
- 國內：[阮一峰：Git 分支管理策略](https://www.ruanyifeng.com/blog/2012/07/git.html)：參考保留合併提交的分支策略，說明主線何時需要記錄整合。
- 國內：[美團技術團隊：改進合作 Git 工作流，自動提取、合併提交](https://tech.meituan.com/2014/03/28/improving-git-flow-squashing-commits.html)：參考多人協作與提交整理，說明分支組織要結合團隊的整合流程。
- 國內：[騰訊雲 CODING DevOps：發起合併請求](https://cloud.tencent.com/document/product/1726/97023)：參考合併請求的選項和快進條件，區分個人分支整理與最終合入方式。
- 國外：[Git：git-merge](https://git-scm.com/docs/git-merge)：核對快進、保留合併提交以及 `--ff-only` 的條件。
- 國外：[Git：git-rebase](https://git-scm.com/docs/git-rebase)：核對當前分支向目標基線重放和衝突暫停的語義。
- 國外：[Scott Chacon、Ben Straub：Pro Git，Rebasing](https://git-scm.com/book/en/v2/Git-Branching-Rebasing)：參考合併與變基可以得到相同快照的示例，以及共享提交改寫的代價。

---

## [Q-2287] Java 與 Python 各有什麼開發優勢，你更熟悉哪種？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2287
- **考點聚焦**：語言工程優勢與個人熟悉範圍。Java靜態契約和後端生態便長期維護，Python資料AI生態與簡潔便迭代，給實際專案說明更熟哪段。

## 核心回答

`Java` 的優勢主要是**靜態型別、成熟後端生態和完整的工程工具鏈**，適合需要長期維護、複雜領域模型及多團隊協作的服務。`Python` 的優勢主要是**表達簡潔、迭代快以及資料和 AI 生態豐富**，適合資料處理、模型接入、自動化和快速驗證。兩者都能構建生產服務，選擇還要看現有系統、團隊能力和實際瓶頸。

“更熟悉哪種”應接著給出一個明確選擇，並用具體模組、排障和測試經驗支撐。以下是可調整的表達框架：“我目前更熟悉某語言，主要用它完成了某類模組，能說明依賴管理、併發處理與異常定位；另一種語言目前主要用於某類任務。”

## 寫專案時的實際差異

`Java` 編譯期型別檢查能較早暴露一部分介面不匹配，IDE 對跨模組重構支援較好；代價是樣板和構建配置可能更多。`Python` 動態型別方便快速組合功能，也可用型別標註和靜態檢查提升可維護性，但型別標註本身不會自動變成執行時校驗。

併發要區分任務型別：I/O 等待可以用非同步呼叫或執行緒；CPU 密集計算應考慮多程序、原生擴充套件或專門計算服務。普通帶 `GIL` 的 `CPython` 對純 `Python` 多執行緒並行有限制，但不能因此說`Python`無法併發；`free-threaded` 構建也要單獨確認版本與擴充套件相容性。

## 追問

- **Agent 和語言繫結嗎？** 核心的狀態管理、工具呼叫和恢復設計不繫結語言；模型SDK、框架成熟度與團隊已有系統會影響落地成本。
- **`Java` 一定更快嗎？** 不能脫離負載下結論。呼叫模型時可能主要耗在網路和推理；數值計算也可能主要在原生庫執行，應拆分耗時再比較。
- **可以混合使用嗎？** 可以讓`Python`承擔模型或資料處理，`Java`承擔現有業務服務，透過明確協議連線；同時要承擔跨服務部署和排障成本。

## 參考資料

- 國內：[JavaGuide / Snailclimb：Java 基礎常見面試題（上）](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/basis/java-basic-questions-01.md)：參考 Java 生態與位元組碼執行方式，說明正文中大型後端專案的工具鏈和部署基礎。
- 國內：[廖雪峰：Python 教程：簡介](https://liaoxuefeng.com/books/python/introduction/index.html)：簡潔表達與應用場景的例子說明Python適合快速組織指令碼和業務實驗。
- 國內：[廖雪峰：資料型別和變數](https://liaoxuefeng.com/books/python/basic/data-types/)：變數型別約束的例子說明兩種語言在重構反饋和執行時校驗上的差異。
- 國外：[Python Software Foundation：Library and Extension FAQ — Python 3.13](https://docs.python.org/3.13/faq/library.html)：依據 GIL 與擴充套件模組的說明，區分正文中 Python 併發能力與具體 CPython 構建的並行限制。
- 國外：[Oracle：Java Language Specification SE21 — Types, Values, and Variables](https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html)：參考編譯期確定變數和表示式型別的規則，解釋正文中 Java 介面檢查和跨模組重構反饋的基礎。

---

## [Q-0436] 如何使用 Git、GitHub 或碼雲進行版本管理？

- **難度**：基礎 ｜ **題型**：操作實踐 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0436
- **考點聚焦**：提交、協作評審與衝突處理。一次改動形成清晰提交，推遠端發 PR 評審，合併後同步；衝突先核意圖再改，敏感檔案不入庫。

## 核心回答

`Git`負責在本地記錄提交、分支、合併和歷史；`GitHub`、碼雲等平臺提供遠端託管，以及PR/MR、評審、Issue、許可權與CI協作。通常圍繞一次明確改動整理提交，在團隊約定的分支上開發，驗證後推送併發起評審，合併後同步主分支。

回答“是否使用過”時，可接著說明實際參與的環節，例如是否解決過沖突、做過評審或維護過流水線；不需要把沒有參與的團隊流程說成個人經歷。

## 一次改動如何管理

修改前先確認當前倉庫、分支和已有工作，開發中用狀態與差異檢查區分工作區、暫存區和提交。提交前只納入本次改動，檢查測試、配置與敏感檔案，寫清改動目的。commit只儲存本地歷史，push才把提交傳送到指定遠端分支。

協作前先獲取遠端更新，理解目標分支已有變化，再按團隊習慣合併或變基。fetch更新遠端跟蹤資訊，不直接替當前分支完成合並；pull則包含獲取和後續整合，需要知道當前策略。

## 衝突與回退

衝突時對照共同基線及雙方意圖編輯結果，去掉衝突標記後檢查最終行為並完成合並；不能機械“全選自己”或“全選對方”。合併後沒有衝突也仍可能有語義問題，應驗證相關功能。

已共享歷史上的錯誤通常透過新的反向提交修復，保留協作記錄；本地尚未共享的歷史整理可以更靈活。重寫別人正在使用的歷史會影響其分支，團隊應提前約定。

## 追問

遠端倉庫是重要備份與協作入口，但本地未提交或未推送的內容不一定已被儲存到遠端。版本管理是否完成，應區分檔案已改、已提交、已推送、已合併與已釋出。

## 參考資料

- 國內：[廖雪峰：解決衝突](https://liaoxuefeng.com/books/git/branch/merge/index.html)：衝突場景說明合併不僅是保留某一邊，還要理解雙方修改的最終語義。
- 國內：[廖雪峰：多人協作](https://liaoxuefeng.com/books/git/branch/collaboration/index.html)：借鑑本地與遠端分支的協作流程，解釋正文中本地提交歷史和向遠端共享提交的區別。
- 國內：[廖雪峰：新增遠端庫](https://liaoxuefeng.com/books/git/remote/add-remote/index.html)：本地倉庫關聯遠端的例子說明Git與託管平臺分別承擔什麼職責。
- 國外：[Pro Git / Scott Chacon、Ben Straub：Basic Branching and Merging](https://git-scm.com/book/en/v2/Git-Branching-Basic-Branching-and-Merging)：提交圖上的分叉與合併解釋分支協作怎樣保留開發歷史。
- 國外：[Pro Git / Scott Chacon、Ben Straub：Working with Remotes](https://git-scm.com/book/en/v2/Git-Basics-Working-with-Remotes)：獲取遠端記錄和推送提交的區別說明本地儲存與遠端共享是不同階段。

