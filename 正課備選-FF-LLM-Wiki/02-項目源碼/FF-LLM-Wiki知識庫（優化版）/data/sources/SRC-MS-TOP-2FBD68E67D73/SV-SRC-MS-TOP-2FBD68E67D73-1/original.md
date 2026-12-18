---
title: "軟體工程基礎｜資料庫與 SQL"
category: "software"
topic: "資料庫與 SQL"
questionCount: 55
source: "https://github.com/didilili/mianstack"
---

# 軟體工程基礎｜資料庫與 SQL

本原件完整彙整面棧 MianStack「**軟體工程基礎 → 資料庫與 SQL**」專題下全部 **55 篇已作答精華題解**（繁體中文版）。

---

## [Q-3928] MySQL 索引為什麼能提升查詢效率，有無索引的時間複雜度如何比較？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：優先準備
- **原文連結**：https://mianstack.com/question/q-3928
- **考點聚焦**：有序定位與匹配結果讀取。無索引常掃描n行，B+樹先O(log n)定位再讀取匹配k行，範圍、回表和快取影響實際I/O；低選擇率不保證索引比全掃快。

## 核心回答

**索引能加快查詢，是因為資料庫可以先定位到一小段有序記錄，少檢查很多無關行。** 以 MySQL 的 InnoDB 為例，`WHERE shop_id = 49999` 沒有可用於此條件的索引時，通常要掃描整張表。加上 `shop_id` 的 B+ 樹索引後，引擎沿內部頁找到可能匹配的葉子頁，只需讀取相應的索引記錄和所需的資料行。

## 時間複雜度怎麼算？

設表有 `n` 行，索引定位後需要檢索連續的 `k` 條索引記錄。對於單表查詢，可以把成本拆成定位、掃描匹配區間和取行。

| 訪問方式          | 簡化成本                                                   |
| ----------------- | ---------------------------------------------------------- |
| 全表掃描          | 逐行檢查過濾條件，最壞為 `O(n)`                            |
| B+ 樹點查         | 若至多匹配一行，樹上定位為 `O(log n)`                      |
| B+ 樹覆蓋範圍掃描 | 先定位區間起點，再沿葉子頁讀取 `k` 條，約為 `O(log n + k)` |

按頁看，B+ 樹每個內部頁可指向很多子頁。有效扇出為 `B` 時，單次定位訪問的頁數隨 `log_B n` 增長，快取命中的頁可以在記憶體中讀取。範圍讀取還要看一頁能容納多少條記錄。

二級索引的記錄含索引鍵和主鍵。如果需要的列已被索引覆蓋，通常可以直接從索引取值。如果還要取訂單正文，就要用主鍵再查聚簇索引。命中大量記錄時，這些回表訪問可能比直接掃描聚簇索引的葉子頁更貴。實際耗時還取決於行寬、資料分佈和頁快取，因此不能由複雜度換算出統一的加速倍數。

## 怎麼用執行計劃驗證？

在 MySQL 8.0.46 的本地 InnoDB 表中寫入 50,000 行，只用 `EXPLAIN ANALYZE` 對照訪問路徑和實際行數。

- 查 `shop_id = 49999` 的訂單正文。建二級索引前，表掃描運算元產出 50,000 行供上層過濾，只返回 1 行。建索引後，執行計劃變成按 `idx_shop` 查詢，仍返回同一行。
- 查詢某個小範圍內的訂單主鍵，得到 100 行，執行計劃顯示 `Covering index range scan`。主鍵已在二級索引裡。
- 改查覆蓋整表的 `shop_id >= 1` 並讀取訂單正文，即使已有索引，最佳化器在這組資料裡仍選擇表掃描。

看計劃時要區分掃描運算元產出的行和最終結果行。即使查詢只返回一行，底層也可能檢查過整張表。

## 參考資料

- 國內：[小林 coding：從資料頁的角度看 B+ 樹](https://xiaolincoding.com/mysql/index/page.html)：參考索引頁內定位、葉子範圍掃描和回表路徑。
- 國內：[李國良 / 清華大學資料庫組：資料庫索引](https://dbgroup.cs.tsinghua.edu.cn/ligl/courses/slides09.pdf#page=12)：參考索引組織表、覆蓋查詢與回表，並核對頁和扇出的關係。
- 國內：[zayfEn：B+ 樹，從紙筆推演到 MySQL 索引調優](https://www.zayfen.com/posts/bplus-tree-mysql-index-tuning/)：參考用頁請求區分點查、覆蓋和非覆蓋路徑的觀察方法，正文另用本機 MySQL 驗證。
- 國內：[使用者6320865：使用 EXPLAIN 工具深度解讀 MySQL SQL 執行計劃](https://cloud.tencent.com/developer/article/2595070)：參考命中比例變化時的索引回表成本和掃描方式判讀。
- 國外：[MySQL 8.0：Clustered and Secondary Indexes](https://docs.oracle.com/cd/E17952_01/mysql-8.0-en/innodb-index-types.html)：核對聚簇索引存行、二級索引包含主鍵和按主鍵回表。
- 國外：[MySQL 8.0：Avoiding Full Table Scans](https://docs.oracle.com/cd/E17952_01/mysql-8.0-en/table-scan-avoidance.html)：核對有索引時依然可能選擇掃表的條件。
- 國外：[MySQL 8.0：EXPLAIN Statement](https://docs.oracle.com/cd/E17952_01/mysql-8.0-en/explain.html)：核對 EXPLAIN ANALYZE 確實執行查詢，以及節點實際產出行數和迴圈的含義。

---

## [Q-0250] 如何發現、定位並最佳化慢 SQL？

- **難度**：進階 ｜ **題型**：故障排查 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0250
- **考點聚焦**：慢查詢分類與最佳化驗證。從慢日誌取 SQL 與引數，區分鎖等待、掃描、回表和排序，再改索引或查詢並比較實際耗時與掃描量。
- **別名關鍵詞**：Q-2729

## 核心回答

慢 `SQL` 排查應結合介面表現與資料庫證據，按**發現問題、定位原因、針對性最佳化、驗證結果**四步進行：

1. **發現問題**：結合介面監控、慢查詢日誌和語句統計，記錄具體 `SQL`、引數、呼叫頻率及影響範圍。先區分單條查詢耗時高，還是一次請求中重複查詢過多。
2. **定位原因**：區分連線等待、鎖等待與執行成本。連線問題檢查連線池和釋放情況，鎖問題檢查阻塞事務；執行成本則透過執行計劃分析掃描、連線和排序等環節。
3. **針對性最佳化**：根據證據減少重複查詢、改寫條件或調整索引，而不是統一採用“加索引、加快取”。
4. **驗證結果**：先確認結果一致，再在可比的資料、快取和併發條件下對比掃描量與延遲；新增索引時同時評估寫入和儲存代價。

例如，已有 `(tenant_id, created_at)` 聯合索引時，查詢某租戶一天的訂單，若對時間列使用 `DATE()`，仍可能掃描該租戶的大量歷史記錄。可嘗試改為當天零點至次日零點的範圍條件，再核對執行計劃、掃描量和結果。

## 先判斷該查哪個環節

從介面慢進入排查時，先看同一次請求的分段耗時和資料庫呼叫記錄。下圖中的幾類原因可以同時存在，應該沿著實際耗時繼續查，不能只憑症狀選一個結論。

```mermaid
%%{init: {"themeVariables":{"fontSize":"16px","fontFamily":"sans-serif"},"flowchart":{"nodeSpacing":10,"rankSpacing":24,"padding":8,"diagramPadding":8,"curve":"linear"}}}%%
flowchart TD
    A["接口响应变慢"] --> B["查看分段耗时<br/>SQL 次数和参数"]
    B --> C{"耗时主要<br/>在哪里？"}
    C -->|检索、模型等| D["先检查<br/>对应步骤"]
    C -->|数据库相关| E["按数据库现象定位<br/>① 重复查询多<br/>查循环，考虑批量读取<br/>② 等待时间长<br/>查连接占用、锁<br/>以及阻塞事务<br/>③ 读取或计算成本高<br/>看执行计划<br/>扫描、连接、排序"]
    E --> I["根据证据<br/>调整实现"]
    I --> J["核对结果一致<br/>在可比条件下复测"]
```

慢查詢日誌有助於找出耗時較長的語句，但不會替你判斷介面的全部耗時。例如大量短查詢累積變慢，就還要看呼叫次數；下面先展開單條查詢掃描過多的情況。

## 用一條訂單查詢說明怎麼排查

下面以 `MySQL` 8.4 為例。假設問數介面要查“租戶 42 在 9 月 1 日的訂單”，`created_at` 是按約定業務時間儲存的 `DATETIME`，已有普通 `B-tree` 聯合索引 `(tenant_id, created_at)`，`SQL` 是：

```sql
SELECT id, created_at
FROM orders
WHERE tenant_id = 42
  AND DATE(created_at) = '2026-09-01';
```

### 先確認慢在資料庫的哪一段

問數請求還包含檢索、模型生成 `SQL`、校驗和返回結果。先看各段計時：如果模型生成佔了大部分時間，修改資料庫索引無法解決這個瓶頸。如果遲遲拿不到連線，要檢查連線池是否滿了、連線是否及時歸還，以及是否有長事務一直佔用連線。

確認資料庫執行相關耗時偏高後，按出問題的時間和引數找慢查詢記錄，同時檢查掃描行數、返回行數和呼叫頻次。單次耗時長會影響使用者等待；單次不算慢但呼叫極頻繁，也可能消耗大量資料庫資源。慢日誌受採集配置限制，因此還需要結合介面監控和語句統計，不能把“沒記進慢日誌”當成沒有問題。[1]

安排最佳化優先順序時，在同一統計時間範圍內按 `SQL` 模板聚合執行次數與耗時。例如一類查詢平均 20 毫秒、執行 10,000 次，累計執行耗時約 200 秒；另一類每次 2 秒、執行 2 次，累計約 4 秒。前者雖然單次快，也值得優先調查。這裡的累計耗時可能包含等待和併發重疊，不能當作 CPU 時間或某個使用者的等待時間；還要結合關鍵介面延遲和業務影響決定先改哪條。[7]

接下來把“可能慢在哪裡”變成可以核對的假設，而不是同時試一遍所有最佳化：

| 假設         | 要核對的證據                                                                   | 證據不支援時往哪裡查                                                       |
| ------------ | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| 連線池排隊   | 應用獲取連線的等待明顯變長，取到連線後的執行較快；檢查已借出連線與事務持有時間 | 若獲取連線很快，就繼續看資料庫執行，不能僅靠擴大連線池解釋                 |
| 鎖阻塞       | 現場存在等待者與持鎖者，能對應到事務、物件和等待時間                           | 沒有持續鎖證據時，再看掃描、連線和排序；事後無等待記錄不能證明現場從未阻塞 |
| 掃描範圍過大 | 相同引數下，訪問節點讀取很多記錄、過濾後只留下少量結果                         | 若讀取量已經很小，繼續檢查重複執行次數、等待和結果處理                     |

排查 `InnoDB` 資料鎖等待時，`MySQL` 8.4 中 `Performance Schema` 的 `data_lock_waits` 可以關聯請求鎖與阻塞鎖，幫助定位等待事務和持鎖事務；若是後設資料鎖等待，則要檢視對應的後設資料鎖資訊，不能僅憑這張表排除所有阻塞。即使持鎖會話當前沒有在跑慢查詢，也要看它是否還有未提交事務；結合事務開始時間與會話 ID，區分當前語句的耗時和整個事務持有資源的時間。查清是誰阻塞誰、為什麼沒有結束後，再決定縮短事務、統一訪問順序或處理異常連線。[8][9]

慢日誌的 `Lock_time` 不能作為所有鎖等待的總賬；官方文件還指出，獲取初始鎖的時間不計入其執行時間，日誌也要等語句完成、鎖釋放後才寫入。因此，現場一直卡住的語句可能還沒出現在慢日誌中；不能因為鎖時間很小或暫時沒有日誌，就排除阻塞。[8]

### 用執行計劃檢驗“掃描範圍太大”這個猜測

這個聯合索引先按租戶排列，同一個租戶內再按時間排列。`tenant_id = 42` 可以縮小租戶範圍，但普通索引存的是原始時間值；`DATE(created_at)` 對每條時間取日期，通常無法直接把第二列變成一天的索引查詢區間。因此，原查詢可能用到了這個索引，卻仍要讀取該租戶的大量記錄，再判斷日期是否滿足條件。[3][5]

檢查時，把原查詢放在 `EXPLAIN FORMAT=TREE` 後面，觀察訪問節點寫的是租戶條件，還是同時包含了日期起止範圍。如果習慣表格輸出，可以用 `EXPLAIN FORMAT=TRADITIONAL`，重點看實際選擇的索引 `key`、訪問方式 `type`、預計讀取行數 `rows`，以及是否還有額外過濾。關鍵是弄清哪些條件用於定位範圍、哪些條件是在讀到記錄後才判斷，不能只看索引名。[2][4]

普通 `EXPLAIN` 給的是估計。如果需要觀察各節點的真實耗時、輸出行數和迴圈次數，可以在有代表性資料的可控環境使用 `EXPLAIN ANALYZE FORMAT=TREE`。節點輸出行數不等於整條 `SQL` 的總掃描行數：過濾節點可能只輸出少量記錄，下層訪問節點卻讀了很多；應結合上下層節點、迴圈次數和語句統計中的掃描量判斷，不能把各節點的行數直接相加。它會真正執行查詢，也會佔用資料庫資源；不能當成只看計劃的無成本操作。[4]

例如，某節點顯示 `actual time=0.02..0.05 rows=3 loops=100`，這裡只是欄位含義示意：每輪平均約 0.02 毫秒產出首行、約 0.05 毫秒完成該節點，且執行了 100 輪。不能只看 0.05 毫秒就忽略重複執行成本；也不能把這個耗時再與包含它的父節點耗時相加。對本題訂單查詢，優先比較改寫前後的訪問範圍與讀取量；如果另一個查詢的問題是連線內層被反覆執行，就應結合 `loops` 繼續分析。[4]

### 改寫條件，讓現有索引能夠定位時間範圍

在上述時間含義不變的前提下，可以改成：

```sql
SELECT id, created_at
FROM orders
WHERE tenant_id = 42
  AND created_at >= '2026-09-01 00:00:00'
  AND created_at <  '2026-09-02 00:00:00';
```

這樣，第一列固定租戶，第二列直接給出時間上下界，具備了用聯合索引定位這一天記錄的條件。[5] 使用“包含當天零點、不包含次日零點”的區間，還能覆蓋 `23:59:59.999999` 這樣的值；如果列支援小數秒，寫成 `<= '23:59:59'` 就可能漏資料。

這裡已經有合適索引，所以先改寫條件，不重複建一個相同索引。如果沒有這個索引，再結合查詢頻率、時間範圍和資料分佈評估是否新增。索引需要空間，寫入和修改索引列時也要維護，不能只看讀取收益。[1]

### 先對結果，再比較效能

先在同一份資料上核對兩種寫法返回的記錄集合。沒有 `ORDER BY` 的查詢不保證返回順序，所以不能僅憑行的排列不同判斷結果變了。至少覆蓋以下邊界：

| 租戶與時間                                        | 兩種寫法應有的結果 |
| ------------------------------------------------- | ------------------ |
| 租戶 42，當天 `00:00:00`                          | 包含               |
| 租戶 42，當天 `23:59:59.999999`（列支援小數秒時） | 包含               |
| 租戶 42，次日 `00:00:00`                          | 排除               |
| 其他租戶，當天任意時刻                            | 排除               |
| 租戶 42，時間為 `NULL`（列允許時）                | 排除               |

再對比改寫前後的執行計劃、實際掃描量和延遲，覆蓋訂單量不同的租戶，並保持快取預熱、併發和測試資料儘量一致。否則第二次查詢恰好讀到了記憶體中的資料，也會看起來更快。

如果掃描量沒有減少，回看最佳化器是否採用了預期範圍，以及它為何選擇其他訪問方式；如果掃描量減少了但整體耗時仍高，就繼續檢查等待、返回資料量或其他執行步驟。估計行數與實際行數差得很大時，再檢查資料傾斜和統計資訊，評估是否更新統計後重看計劃，而不是預設 `ANALYZE TABLE` 能解決問題。[4]

## 常見追問

**單條 `SQL` 都很快，介面為什麼還會慢？**

可能是呼叫次數太多。例如，假設先查出 100 條訂單，再在迴圈裡為每條訂單單獨查一次客戶資訊，總共就會發起 101 次查詢。即使每次查詢都沒達到慢日誌閾值，序列累積起來也可能明顯拖慢介面。

先從同一次請求的呼叫記錄確認有沒有這種重複查詢，再考慮一次批次取出所需客戶資訊，或者用合適的關聯查詢，避免逐條訪問資料庫。改完還要核對每條訂單是否關聯到正確客戶、客戶缺失時怎樣處理，以及一次取出的資料量；不能把“合成一條 `SQL`”本身當成最佳化目標。[6]

**全表掃描一定比索引掃描差嗎？**

不一定。表很小，或者查詢本來就要返回大部分資料，全表掃描可能更划算。反過來，即使用了索引，如果需要讀取大量記錄、頻繁回表，整體仍可能很慢。訪問方式是線索，要結合讀取量和實際成本判斷。[1][2]

**已經用了索引，還能怎麼最佳化？**

先看它到底節省了哪部分工作。本例只按租戶定位，和同時按租戶、日期定位，雖然可能顯示同一個索引名，讀取量卻可能不同。其他查詢還可能把時間花在回表、大規模連線或排序上。此時應針對實際成本減少讀取的行和列、調整索引或查詢結構，再驗證收益，不能把“加索引”當作統一答案。

**`EXPLAIN ANALYZE` 的時間能直接相加嗎？**

不能。節點耗時包含子節點耗時，多次迴圈時顯示的是每輪平均時間。應結合實際行數和迴圈次數判斷重複處理的成本；把父子節點時間直接相加會重複計算。[4]

**欄位換成 `TIMESTAMP`，或者已有函式索引呢？**

要重新核對。`TIMESTAMP` 要考慮會話時區和業務所說的“一天”；上下界必須對應同一個時間口徑。已有與表示式匹配的函式索引時，函式條件也可能被索引利用。這裡的改寫分析建立在 `DATETIME` 和普通聯合索引的假設上，不能據此斷言所有日期函式都會導致全表掃描。[1][3]

## 對應教程

- [電商問數第 6 章 §2.4.2–2.4.4](https://didilili.github.io/ai-agents-from-zero/#/实战项目-电商问数/6-MySQL、Embedding与日志管理)：回看 Engine、Session 與連線池的分工，理解查詢執行前也可能存在連線等待。
- [電商問數第 14 章 §4–4.2](https://didilili.github.io/ai-agents-from-zero/#/实战项目-电商问数/14-SQL生成与执行闭环)：回看 SQL 生成與執行閉環。教程中的 `EXPLAIN` 用於 SQL 解析檢查；本文進一步展開執行計劃分析與慢 SQL 最佳化。

## 參考資料

1. 國內：[JavaGuide：常見 SQL 最佳化手段總結](https://javaguide.cn/high-performance/sql-optimization.html)：借鑑慢 SQL 的排查與最佳化思路，組織問題發現、優先順序判斷和複測，並補充索引的維護代價。
2. 國內：[JavaGuide：MySQL 執行計劃分析](https://javaguide.cn/database/mysql/mysql-query-execution-plan.html)：結合執行計劃示例，說明怎樣閱讀索引、訪問方式和估計行數，並區分估計資訊與實際執行表現。
3. 國內：[小林 coding：索引失效有哪些？](https://xiaolincoding.com/mysql/index/index_lose.html)：參考普通索引、函式條件和聯合索引的分析，解釋示例中的索引利用情況，並補充函式索引等適用條件。
4. 國外：[MySQL 8.4：EXPLAIN Statement](https://dev.mysql.com/doc/refman/8.4/en/explain.html)：依據實際執行、首行時間、每輪平均耗時與迴圈次數的定義，解釋示意節點為何不能只看單輪時間，也不能把父子節點耗時直接相加。
5. 國外：[MySQL 8.4：Range Optimization](https://dev.mysql.com/doc/refman/8.4/en/range-optimization.html)：依據範圍最佳化規則，解釋等值前導列與後續範圍條件如何共同限定聯合索引的掃描區間。
6. 國外：[SQLAlchemy 2.0：Relationship Loading Techniques](https://docs.sqlalchemy.org/en/20/orm/queryguide/relationships.html#preventing-unwanted-lazy-loads-using-raiseload)：透過 N+1 查詢與關聯預載入的說明，補充重複查詢的排查方向；正文用顯式迴圈作例子，具體 ORM 行為仍取決於載入策略。
7. 國內：[阿里雲 DAS：SQL 洞察](https://help.aliyun.com/zh/das/user-guide/sql-explorer)：參考 SQL 洞察中的統計項，說明如何結合執行次數、平均耗時和累計耗時，判斷同一時間區間內哪些 SQL 更值得優先最佳化。
8. 國外：[MySQL 8.4：The Slow Query Log](https://dev.mysql.com/doc/refman/8.4/en/slow-query-log.html)、[The data_lock_waits Table](https://dev.mysql.com/doc/refman/8.4/en/performance-schema-data-lock-waits-table.html)：根據慢日誌的記錄時點與計時範圍，以及請求鎖、阻塞鎖的關聯方式，解釋為什麼鎖等待要結合現場事務證據判斷。
9. 國內：[阿里雲：RDS MySQL 鎖分析](https://help.aliyun.com/zh/rds/apsaradb-rds-for-mysql/use-the-deadlock-analysis-feature-for-an-apsaradb-rds-for-mysql-instance)、[華為雲：RDS for MySQL 長事務排查和處理](https://support.huaweicloud.com/intl/zh-cn/bestpractice-rds-mysql/rds_02_0019.html)：參考事務阻塞關係、事務開始時間與會話 ID 的定位方式，說明語句已經結束但事務未提交時，為何仍可能阻塞其他請求。

---

## [Q-11071] 關係型資料庫與非關係型資料庫的核心區別是什麼？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-11071
- **考點聚焦**：資料模型與訪問約束。比較關係表、文件或鍵值組織及查詢方式，結合事務、結構變化和訪問模式說明選擇依據。

## 核心回答

核心區別是**資料按什麼模型組織、關係怎樣表達、完整性由誰保證**。關係型資料庫用表表示實體和關係，能用主鍵、外來鍵等約束維護完整性，再透過 SQL 把多張表組合起來。非關係型資料庫是一組模型。文件資料庫可以用一個巢狀文件儲存經常一起讀取的資訊，鍵值資料庫圍繞鍵讀寫，圖資料庫則以結點和邊支援關係遍歷。

以訂單為例，如果經常要按客戶、商品或狀態跨訂單查詢，還要保證訂單引用的客戶必須存在，關係型資料庫的表和約束很合適。如果通常按訂單號整單讀取，且明細數量可控，文件資料庫可以把明細嵌入訂單。事務、查詢和擴充套件能力要繼續看具體產品與部署，例如 MongoDB 支援特定部署上的多文件事務，OceanBase 也能分散式執行 SQL。

## 同一筆訂單怎樣建模？

|            | 關係型資料庫                                                                             | 以 MongoDB 為例的文件資料庫                                                                              |
| ---------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 訂單和明細 | 訂單頭、訂單明細分表，透過訂單號關聯。一個 JOIN 可以返回整份訂單，也便於按明細跨訂單查詢 | 訂單文件內嵌 `items` 陣列，按 `_id` 取文件就帶回整單。可以按巢狀欄位查詢，也可以按需求使用引用           |
| 訂單與客戶 | `customer_id` 外來鍵可以讓資料庫拒絕引用一個不存在的客戶                                   | `customer_id` 可以儲存客戶標識。集合校驗能要求欄位存在或型別正確，跨集合引用完整性需要應用或其他流程維護 |
| 寫入約束   | 可以在同一個事務裡插入訂單頭和多條明細，遇到錯誤一起回滾                                 | 一次更新可以原子修改同一文件的多個欄位。需要跨文件原子更新時，在符合條件的部署上使用多文件事務           |

兩種模型都應儲存成交價，檢視歷史訂單時讀取這筆交易自己的價格。選內嵌還是引用，重點是這些資料是否一起讀寫、子項數量會不會持續增長、同一份資料是否需要在許多地方同時重新整理。

## 在兩種資料庫裡驗證同一個約束

下面的例子用 Python 的記憶體 SQLite 和一臺本地 MongoDB 8.0 例項，MongoDB 客戶端需要 `pymongo`。讀同一筆訂單，兩個模型都能返回同樣的明細。再寫入一筆引用不存在的客戶的訂單，觀察兩邊的約束。指令碼為 MongoDB 試驗建立一個隨機命名的獨立資料庫，結束時刪除這次建立的資料庫。

```python
from contextlib import closing
from os import getenv
import sqlite3
from uuid import uuid4

from pymongo import MongoClient
from pymongo.errors import WriteError

with closing(sqlite3.connect(":memory:")) as sql:
    sql.executescript("""
        PRAGMA foreign_keys = ON;
        CREATE TABLE customers(id INTEGER PRIMARY KEY);
        CREATE TABLE orders(
            id INTEGER PRIMARY KEY,
            customer_id INTEGER NOT NULL REFERENCES customers(id)
        );
        CREATE TABLE lines(
            order_id INTEGER NOT NULL REFERENCES orders(id),
            sku TEXT NOT NULL,
            price_cents INTEGER NOT NULL
        );
        INSERT INTO customers VALUES (7);
        INSERT INTO orders VALUES (17, 7);
        INSERT INTO lines VALUES (17, 'cake', 1800), (17, 'tea', 1200);
    """)
    details = sql.execute("""
        SELECT l.sku, l.price_cents FROM orders AS o
        JOIN lines AS l ON l.order_id = o.id
        WHERE o.id = ? ORDER BY l.sku
    """, (17,)).fetchall()
    print("SQLite:", details)
    try:
        sql.execute("INSERT INTO orders VALUES (18, 99)")
    except sqlite3.IntegrityError as error:
        print("SQLite:", error)

uri = getenv("MONGO_URI", "mongodb://127.0.0.1:27017/")
with MongoClient(uri, serverSelectionTimeoutMS=3000) as client:
    db = client["order_example_" + uuid4().hex]
    try:
        db.customers.insert_one({"_id": 7})
        orders = db.create_collection("orders", validator={
            "$jsonSchema": {
                "required": ["customer_id", "items"],
                "properties": {"items": {"bsonType": "array"}},
            },
        })
        orders.insert_one({
            "_id": 17, "customer_id": 7,
            "items": [{"sku": sku, "price_cents": price} for sku, price in details],
        })
        document = orders.find_one({"_id": 17})
        print("MongoDB:", [(item["sku"], item["price_cents"])
                           for item in document["items"]])
        try:
            orders.insert_one({"_id": 18, "customer_id": 99})
        except WriteError as error:
            print("MongoDB: schema error", error.code)
        orders.insert_one({"_id": 18, "customer_id": 99, "items": []})
        print("MongoDB: missing customer accepted",
              db.customers.find_one({"_id": 99}) is None)
    finally:
        client.drop_database(db.name)
```

```text
SQLite: [('cake', 1800), ('tea', 1200)]
SQLite: FOREIGN KEY constraint failed
MongoDB: [('cake', 1800), ('tea', 1200)]
MongoDB: schema error 121
MongoDB: missing customer accepted True
```

本例的欄位校驗拒絕了缺少 `items` 的文件，但即使校驗了 `customer_id` 的型別，它也無法代替關係型外來鍵。若業務必須檢查客戶存在，模型裡要為這條規則安排一個明確的檢查和一致性邊界。在一個 MongoDB 單節點副本集的補充實驗裡，把寫訂單和扣庫存放在同一事務中後主動回滾，訂單和庫存都恢復到事務之前的狀態。

## 對應教程

- 《電商問數》第 1 章 `4.1–4.2 介紹拆表、規範化建模和 SQL 關聯查詢，適合回看本題的關係型一側。 [專案概述與數倉基礎](https://github.com/didilili/ai-agents-from-zero/blob/96e115d510c76cec7e22598fe6f0449e99b344fd/%E5%AE%9E%E6%88%98%E9%A1%B9%E7%9B%AE-%E7%94%B5%E5%95%86%E9%97%AE%E6%95%B0/1-%E9%A1%B9%E7%9B%AE%E6%A6%82%E8%BF%B0%E4%B8%8E%E6%95%B0%E4%BB%93%E5%9F%BA%E7%A1%80.md)

## 參考資料

- 國內：[阿里雲：如何選擇阿里雲資料庫服務](https://help.aliyun.com/zh/decision-guides/how-to-choose-database-service)：正文采用按業務訪問方式區分關係、鍵值和文件等模型的說明。
- 國內：[華為雲：文件資料庫服務產品介紹](https://support.huaweicloud.com/intl/zh-cn/productdesc-dds/dds-productdesc.pdf#page=6)：正文采用表、行與集合、BSON 文件的結構對照。
- 國內：[騰訊雲：資料建模與 Schema 設計規範](https://www.tencentcloud.com/zh/document/product/240/80771)：正文采用訂單內嵌明細並保留成交價，以及快照欄位與引用欄位的邊界。
- 國內：[OceanBase：資料庫整體架構](https://www.oceanbase.com/docs/common-oceanbase-database-cn-1000000000818607)：正文采用關係型資料庫也可以有分散式 SQL 執行能力的具體例子。
- 國外：[SQLite：Foreign Key Support](https://www.sqlite.org/foreignkeys.html)：核對連線開啟外來鍵校驗、父行存在性與立即檢查的行為。
- 國外：[MongoDB 8.0：Best Practices for Data Modeling](https://www.mongodb.com/docs/v8.0/data-modeling/best-practices/)：核對內嵌和引用的取捨、文件欄位校驗和巢狀查詢設計。
- 國外：[MongoDB 8.0：Atomicity and Transactions](https://www.mongodb.com/docs/v8.0/core/write-operations-atomicity/)：核對單文件寫入原子性以及副本集和分片叢集上的多文件事務。

---

## [Q-0915] 資料量很大時，如何解決深分頁問題？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0915
- **考點聚焦**：排序定位與深掃描成本。穩定排序用唯一鍵配遊標向後取，減少 OFFSET 跳過；必須跳頁可加錨點，索引覆蓋減少回表。

## 核心回答

`MySQL` 深分頁變慢，主要是 `LIMIT offset, size` 需要產生並跳過大量前置結果；如果還伴隨排序、非覆蓋索引回表或複雜過濾，開銷會進一步放大。有索引不等於能直接跳到“第十萬條符合條件的記錄”。

我會先看實際 `SQL`、過濾與排序、執行計劃及掃描行數，區分偏移掃描、回表、排序和關聯開銷，再按業務互動選擇方案：

- **連續翻頁或載入更多**：優先使用基於上一頁排序鍵的遊標分頁，配合匹配過濾與排序的索引。
- **必須保留頁碼跳轉**：可以用覆蓋索引先定位本頁 ID，再延遲關聯取完整行，但偏移掃描仍然存在。
- **任意深頁和大批次匯出**：結合篩選範圍、分頁錨點、受控結果集快取或非同步匯出設計，明確新鮮度與一致性要求。

最佳化後既要比較耗時和掃描開銷，也要驗證排序穩定、過濾一致、邊界不重不漏；不能只把 `SQL` 改短或看到命中索引就認定問題解決。

## 為什麼越往後翻越慢

例如：

```sql
SELECT id, created_at, total_amount
FROM orders
WHERE tenant_id = 7 AND status = 'PAID'
ORDER BY created_at DESC, id DESC
LIMIT 100000, 20;
```

資料庫需要先得到前面的匹配結果，丟棄 100000 條，再返回 20 條。在有足夠結果時，這是至少 100020 條邏輯結果的處理；實際掃描量還取決於過濾、訪問路徑和排序。

如果能夠沿索引順序讀取，可以減少額外排序，但仍須越過前面的結果。若取完整行必須回表，寬行讀取又會增加成本；如果索引無法滿足排序，則可能先處理更多候選再排序。具體執行方式應以當前版本、資料分佈和執行計劃為準。

接到線上最佳化任務時，先比較淺頁與深頁的同條件 `SQL`，觀察實際索引、預計及實際處理行數、排序、回表、耗時和等待。`EXPLAIN ANALYZE` 會真正執行查詢，應在可控負載和環境中使用，不能把它當作純粹檢視靜態計劃的命令。

## 連續翻頁：按上一頁的排序鍵繼續查

假設 `id` 是全表唯一主鍵，`created_at` 非空，列表按建立時間倒序，同一時間再按 ID 倒序。可以考慮以下索引：

```sql
CREATE INDEX idx_orders_page
ON orders (tenant_id, status, created_at DESC, id DESC);
```

前兩個欄位服務於等值過濾，後兩個欄位對應列表順序。是否採用此索引及訪問範圍，仍要結合附加條件、資料分佈和計劃驗證。

第一頁不帶遊標，按相同條件和排序取一頁。假設上一頁最後一條的 `(created_at, id)` 是 `('2026-10-15 12:00:00.000000', 801)`，下一頁可以寫成：

```sql
SELECT id, created_at, total_amount
FROM orders
WHERE tenant_id = 7
  AND status = 'PAID'
  AND (
    created_at < '2026-10-15 12:00:00.000000'
    OR (
      created_at = '2026-10-15 12:00:00.000000'
      AND id < 801
    )
  )
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

這些值是說明遊標語義的例子，應用應使用引數繫結。遊標儲存的是上一頁的排序邊界，不是“上一頁 ID 加上頁大小”，因此不依賴 ID 連續。

時間可能重複，所以必須同時儲存 ID；只寫 `created_at < last_time`，會漏掉與上一頁末尾同一時間、但尚未讀取的記錄。升序時比較方向相反，混合升降序時則要逐欄位匹配排序規則；可空欄位還需要額外定義空值順序與遊標條件。

在索引支援範圍與排序、過濾適配時，這種方式可以從邊界附近繼續讀取，避免每頁重新跳過越來越多的前置結果。它適合前後連續翻頁，不天然支援直接跳到任意頁碼。需要上一頁時，可以保留邊界歷史，或反向查詢後再恢復展示順序。

## 必須跳頁：先定位本頁 ID，再取完整行

對於需要相容頁碼的寬表，可以嘗試延遲關聯：

```sql
SELECT o.id, o.created_at, o.total_amount
FROM orders AS o
JOIN (
  SELECT id, created_at
  FROM orders
  WHERE tenant_id = 7 AND status = 'PAID'
  ORDER BY created_at DESC, id DESC
  LIMIT 100000, 20
) AS p ON p.id = o.id
ORDER BY p.created_at DESC, p.id DESC;
```

內層在能夠覆蓋過濾與排序欄位的索引上完成分頁，只輸出本頁的 ID 和排序鍵；外層再按主鍵取得完整欄位。**它主要減少無效回表和寬行讀取，不會把跳過 100000 條索引記錄的工作變成零。**

外層必須顯式保持排序，不能假定 `JOIN` 自動保留子查詢的順序。過濾也應在定位頁內完成，不能先取無過濾的一頁 ID，再在外層過濾，否則可能改變分頁語義或得到不足一頁的結果。

`MySQL` 對派生表有合併與物化策略，包含 `LIMIT` 會阻止相應的合併；這類寫法仍可能有臨時表和關聯成本。是否更快應看真實計劃，不能概括為“`INNER JOIN` 一定沒有臨時表”或“深分頁已經變成只掃描一頁”。若原查詢本身已是覆蓋索引且沒有明顯回表收益，增加關聯甚至可能不划算。

## 任意深頁和資料變化還要處理什麼

### 頁碼跳轉的代價不能憑空消失

如果使用者必須隨機訪問很深的頁，可以先讓業務縮小時間、狀態等範圍；反覆查詢相同大結果集時，也可以考慮儲存有序 ID 集合或分頁錨點，查詢時從較近的邊界繼續。

這些方案需要維護查詢條件、排序、許可權、版本和有效期，並承擔預計算與儲存成本。結果集快取還會帶來新鮮度取捨。部分資料倉儲提供專有分頁快取，例如 `AnalyticDB MySQL` 版的 `Paging Cache`；這不是標準 `MySQL` 自動具有的能力，不能直接套用其配置。

總數查詢也要單獨評估。若產品只需要“還有沒有下一頁”，可以多取一條判斷；不必每次深分頁都同時計算完整、精確的總數。

### 遊標穩定不等於資料快照

在排序鍵和過濾條件穩定的情況下，遊標不會因為前面一條記錄被刪除，就像 `OFFSET` 那樣發生位置平移。新插入到遊標之前的資料，通常留到重新整理列表時展示。

但如果排序欄位、過濾狀態或記錄本身持續變化，記錄仍可能跨過邊界，出現當前遍歷看不到或重複看到的情況。唯一排序鍵只保證同一資料檢視裡的順序，不保證多次請求天然共享快照。

需要全量匯出時，應明確固定快照或物化結果集等語義；跨很長時間維持資料庫事務也有資源和歷史版本保留成本。分頁遊標應繫結過濾與排序條件，必要時校驗完整性，不能修改遊標就改變租戶或訪問範圍。

## 如何驗證最佳化有效

在相同過濾、排序和可比較的資料條件下，對比淺頁與深頁的執行計劃、處理行數、回表、排序、耗時與資料庫資源。分別驗證：

- 多條記錄時間相同、ID 有間隙時，連續翻頁順序仍然正確。
- 租戶、狀態等過濾在每頁都一致，分頁結束返回空結果。
- 延遲關聯返回的 ID、順序和原查詢相同。
- 插入、刪除和排序欄位變化時，行為符合事先約定的實時或快照語義。

## 常見追問

**只加一個索引能解決嗎？**

索引可能減少排序、過濾和回表開銷，但 `OFFSET` 仍要跳過前置匹配記錄。連續翻頁時，改變訪問方式通常比只給深 `OFFSET` 增加索引更直接。

**遊標為什麼不能直接用 ID？**

只有實際按 ID 排序時，單個 ID 才是合適邊界。按時間、分數等欄位排序，需要對應排序鍵和唯一 ID 一起構造遊標；否則分頁順序可能改變。

**是不是該直接換 `Elasticsearch`？**

先判斷是列表查詢還是複雜搜尋，以及頁碼和一致性需求。搜尋引擎也有深分頁成本及其遊標機制，遷移不能自動消除問題，還會增加同步和運維工作。

## 參考資料

- 國內：[JavaGuide：深度分頁介紹及最佳化建議](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/high-performance/deep-pagination-optimization.md)：借鑑範圍查詢、覆蓋索引和延遲關聯的討論，區分正文中減少偏移掃描與減少寬行回表的最佳化目標；併發和物化行為仍按資料庫機制限定。
- 國內：[JavaGuide：MySQL 執行計劃分析](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/mysql-query-execution-plan.md)：參考索引、訪問路徑及估算和實際執行統計，解釋正文中怎樣定位深分頁的具體開銷，並驗證改寫後的執行計劃。
- 國內：[阿里雲：Paging Cache](https://help.aliyun.com/zh/analyticdb/analyticdb-for-mysql/user-guide/paging-cache)：借鑑儲存結果集複用分頁及快取有效期、清理的機制，說明正文中物化有序結果支援隨機深頁的思路及資源、新鮮度代價；所述功能屬於 AnalyticDB MySQL 版。
- 國外：[MySQL 8.4：LIMIT Query Optimization](https://dev.mysql.com/doc/refman/8.4/en/limit-optimization.html)：依據 LIMIT 的排序選擇和同值順序不確定的說明，解釋正文中分頁排序需要增加唯一 ID 的原因。
- 國外：[MySQL 8.4：ORDER BY Optimization](https://dev.mysql.com/doc/refman/8.4/en/order-by-optimization.html)：參考等值字首、聯合索引、升降序和額外排序的條件，說明正文中索引怎樣匹配過濾條件與遊標順序。

---

## [Q-7144] 什麼是 N+1 查詢，如何定位並最佳化？

- **難度**：進階 ｜ **題型**：故障排查 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-7144
- **考點聚焦**：列表讀取與逐項查詢放大。用一次取列表後對每項再查關聯資料說明 N+1，按 SQL 次數和鏈路日誌定位，比較批次讀取、聯表和預載入。

## 核心回答

一次查詢取回 N 條列表記錄，隨後每條再發一次查詢取關聯資料，一共執行 N+1 條 SQL。比如先查一頁訂單，再按訂單 ID 逐個查明細。手寫迴圈能產生 N+1，ORM 的懶載入也會在訪問明細屬性時悄悄發出這些查詢。

定位時我會按一次介面請求統計 SQL 數量，把查詢按語句形狀聚合。如果看到一條列表 SQL 後跟著一串只有 `order_id` 不同的查詢，並且頁大小越大、查詢數越多，就回到迴圈、ORM 關聯訪問或響應序列化的位置找觸發點。

## 批次查還是 JOIN？

- **多對一、只需要少量關聯欄位**，比如訂單列表需要顯示客戶名稱，可以按客戶主鍵 JOIN，針對介面選取所需列。
- **一對多分頁**，比如訂單和明細，通常先按穩定排序取這一頁訂單 ID，再用 `WHERE order_id IN (...)` 批次取明細，按訂單 ID 組裝。沒有明細的訂單也保留。命中資料庫引數上限或發現長 `IN` 明顯影響計劃時，按批次發查詢。ORM 的預載入也可能採用這種批次方式，例如 SQLAlchemy 的 `selectinload()`。以實際 SQL 為準。
- **需要一次查完一對多時**，可以先在子查詢或 CTE 中分頁選訂單，再將這一頁與明細做 `LEFT JOIN`。把 `LIMIT` 直接加到展開後的聯表結果上，會按結果行數截斷。同一訂單有多條明細時，第一頁可能少了訂單，甚至把一個訂單的明細切到下一頁。

關聯索引可以降低單次查詢的成本。要減少一條條 SQL 帶來的請求、連線等待和傳輸，還得改查詢方式。把逐條查詢改成併發發出，資料庫收到的查詢數仍會隨 N 增長。

## 怎樣驗證查詢數和分頁結果？

下面用 Python 標準庫連線記憶體 SQLite。第一頁有 3 個訂單，其中訂單 1 有 3 條明細，訂單 2 沒有明細，訂單 3 有 1 條。用資料庫語句跟蹤比較執行次數和結果。

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
    CREATE TABLE orders (id INTEGER PRIMARY KEY);
    CREATE TABLE items (id INTEGER PRIMARY KEY, order_id INTEGER, sku TEXT);
    CREATE INDEX items_order ON items(order_id);
    INSERT INTO orders VALUES (1), (2), (3), (4);
    INSERT INTO items VALUES (1, 1, 'A'), (2, 1, 'B'), (3, 1, 'C'), (4, 3, 'D');
""")


def page_ids(limit):
    return [row[0] for row in db.execute("SELECT id FROM orders ORDER BY id LIMIT ?", (limit,))]


def per_order(limit):
    return {
        order_id: [sku for (sku,) in db.execute(
            "SELECT sku FROM items WHERE order_id = ? ORDER BY id", (order_id,)
        )]
        for order_id in page_ids(limit)
    }


def batch(limit):
    ids = page_ids(limit)
    grouped = {order_id: [] for order_id in ids}
    if ids:
        placeholders = ", ".join("?" for _ in ids)
        for order_id, sku in db.execute(
            f"SELECT order_id, sku FROM items WHERE order_id IN ({placeholders}) ORDER BY id", ids
        ):
            grouped[order_id].append(sku)
    return grouped


def measure(label, query):
    statements = []
    db.set_trace_callback(statements.append)
    try:
        result = query()
    finally:
        db.set_trace_callback(None)
    print(f"{label}: {len(statements)} SQL, {result}")
    return result


for limit in (1, 3):
    assert measure(f"N+1, page={limit}", lambda: per_order(limit)) == measure(
        f"batch, page={limit}", lambda: batch(limit)
    )

measure("JOIN then LIMIT", lambda: [order_id for (order_id,) in db.execute("""
    SELECT o.id FROM orders AS o LEFT JOIN items AS i ON i.order_id = o.id
    ORDER BY o.id, i.id LIMIT 3
""")])
db.close()
```

```text
N+1, page=1: 2 SQL, {1: ['A', 'B', 'C']}
batch, page=1: 2 SQL, {1: ['A', 'B', 'C']}
N+1, page=3: 4 SQL, {1: ['A', 'B', 'C'], 2: [], 3: ['D']}
batch, page=3: 2 SQL, {1: ['A', 'B', 'C'], 2: [], 3: ['D']}
JOIN then LIMIT: 1 SQL, [1, 1, 1]
```

迴歸測試可以用不同頁大小斷言 SQL 次數在合理範圍內，並核對訂單數、關聯條數和順序。實際介面如果還有總數統計、許可權查詢或多組關聯，需要把這些固定開銷計入預算。一次 JOIN 返回了多少物理行，也要與查詢次數一起看。

## 參考資料

- 國內：[騰訊藍鯨《程式設計最佳實踐》BBP-2006](https://github.com/TencentBlueKing/best-practices#bbp-2006-避免-n--1-查询)：正文采用區分單值關係 JOIN 和集合關係批次預載入的策略。
- 國內：[程式設計師 Sunday《N+1 查詢是什麼？》](https://note.lgdsunday.club/backend/q379-orm-n-plus-one-query/)：正文采用按請求看語句次數、按關聯 ID 組裝，以及檢查 JOIN 行數放大的方法。
- 國內：[華為雲 TaurusDB《資源過載最佳實踐》](https://support.huaweicloud.com/bestpractice-taurusdb/TaurusDB%E6%9C%80%E4%BD%B3%E5%AE%9E%E8%B7%B5-pdf.pdf#page=68)：正文采用長 `IN` 列表按批查詢並在應用層合併的處理。
- 國內：[threetwoa《MyBatis 關聯查詢與延遲載入》](https://www.threetwoa.live/posts/mybatis-interview-guide/)：正文采用讀取關聯屬性可能觸發另一條 SQL，以及巢狀查詢和聯表對映的區別。
- 國外：[SQLAlchemy 2.0 Relationship Loading Techniques](https://docs.sqlalchemy.org/en/20/orm/queryguide/relationships.html#select-in-loading)：正文采用 `selectinload()` 根據一批父記錄主鍵發出關聯查詢。
- 國外：[Microsoft EF Core Efficient Querying](https://learn.microsoft.com/en-us/ef/core/performance/efficient-querying)：正文采用從具體 SQL 日誌核對懶載入的重複往返，以及 JOIN 與拆分讀取的代價。
- 國外：[SQLite SELECT](https://sqlite.org/lang_select.html#the_limit_clause)：正文采用 `LIMIT` 作用於最終結果行的語義，核對一對多直接 JOIN 後分頁的反例。

---

## [Q-0065] MVCC 如何工作？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0065
- **考點聚焦**：多版本可見性與併發控制。資料行保留多個版本，事務按快照可見性讀取適合的版本；寫入仍需衝突控制，舊版本待無人需要後回收。

## 核心回答

`MVCC`（多版本併發控制）讓不同事務根據自己的可見性規則，讀取同一行的不同版本，減少普通查詢與寫操作之間的阻塞。**以 `MySQL` 8.4 `InnoDB` 為例，關鍵是記錄中的事務資訊、`undo` 歷史版本，以及決定哪些版本可見的 `Read View`。**

事務修改記錄時，`InnoDB` 更新當前記錄，並儲存撤銷和構造舊版本所需的 `undo` 資訊。一致性讀先檢查當前版本是否對自己的 `Read View` 可見；不可見，就沿回滾指標利用 `undo` 構造更早版本，直到找到可見版本，或確認該行在這個檢視中不存在。`Read View` 是可見性資訊，不是給整個資料庫複製一份資料。

`READ COMMITTED` 下，每次一致性讀建立新檢視；`REPEATABLE READ` 下，通常由第一次一致性讀建立檢視，之後沿用，同時可以看到本事務自己的修改。`MVCC` 主要幫助非鎖定的一致性讀；寫操作和 `SELECT ... FOR UPDATE` 等鎖定讀仍需要相應的鎖，不能把它理解成資料庫完全無鎖。

## 三個組成部分怎樣配合

**記錄的事務資訊**告訴系統“這個版本由誰產生”。聚簇索引記錄中的 `DB_TRX_ID` 標識最近插入或更新它的事務，`DB_ROLL_PTR` 指向相關 `undo` 記錄；刪除也會先表現為相應的刪除標記，而不是立即抹掉所有歷史。

**`undo`**提供恢復舊內容所需的資訊。它既服務於事務回滾，也可以供一致性讀構造舊版本。這裡的“版本鏈”是便於理解的說法，並不表示每次更新都在表裡複製一整行，也不要求每條 `undo` 都儲存完整舊行。

**`Read View`**記錄建立檢視時的事務可見性邊界，例如哪些已分配 ID 的讀寫事務仍活躍、下一待分配事務 ID，以及當前事務自己的身份。系統據此判斷一條記錄版本能否被這次讀取使用，而不是隻比較記錄的更新時間。

## Read View 怎樣判斷可見性

可以把判斷簡化為四種情況，先單獨處理當前事務自己的版本：

1. **本事務產生的版本可見。** 即使不是檢視建立前就存在，也能讀到自己已經執行的修改。
2. **版本事務 ID 小於低水位 L，可見。** 產生該版本的事務已在檢視建立前完成提交。
3. **版本事務 ID 大於等於高水位 U，不可見。** 這個 ID 在建立檢視時尚未分配。
4. **ID 位於 L 與 U 之間，看活躍事務集合。** 在集合中，說明當時尚未提交，對該檢視不可見；不在集合中，則對該檢視可見。

L 是檢視中其他活躍讀寫事務 ID 的最小值；集合為空時可取 U。U 是當時下一待分配的事務 ID，**不是活躍集合中的最大 ID**。`MySQL` 原始碼中 `m_up_limit_id` 對應這裡的 L，`m_low_limit_id` 對應 U，名稱容易和數值大小混淆。

遇到不可見版本，繼續用 `undo` 尋找更早版本。事務 ID 反映分配順序，不等於提交順序；不能簡單斷言“比我的事務 ID 小的修改全部可見”。

## 一個併發修改的例子

假設餘額最早是 100，由已提交事務 99 寫入。事務 B（ID 103）將餘額改為 80，但尚未提交。事務 A 進行一致性讀時，`Read View` 記錄 B 仍然活躍。

當前的 80 屬於事務 103，對 A 不可見；沿 `undo` 構造出事務 99 寫入的 100，A 就讀到 100。B 隨後提交，情況取決於 A 的隔離級別和下一次讀取方式：

- A 在 **`REPEATABLE READ`** 下繼續普通一致性讀，仍使用原檢視，B 在該檢視裡仍不可見，所以讀到 100。
- A 在 **`READ COMMITTED`** 下再次一致性讀，新檢視已不把 B 視為活躍事務，可以讀到 80。
- A 自己隨後修改這條記錄，則可以讀到自己的修改；不能把“同一檢視”理解成自己的寫入也永遠看不到。

這些結論討論的是一致性讀，不直接套用於鎖定讀和更新語句。普通 `BEGIN` 本身通常不建立用於後續讀取的快照；在適用的 `REPEATABLE READ` 隔離級別下，`START TRANSACTION WITH CONSISTENT SNAPSHOT` 可以在啟動時建立一致性檢視。

## 常見追問

**`MVCC` 能解決所有併發問題嗎？**

不能。非鎖定讀取可以繞過其他事務的行修改鎖去讀舊版本，但寫寫衝突、鎖定讀和業務約束仍需處理。對範圍內新增記錄的限制，也要結合隔離級別、實際語句、索引與範圍鎖分析，不能僅憑“開了 `MVCC`”就斷言所有操作都看同一份資料。

**普通 `SELECT` 完全不需要鎖嗎？**

在這裡討論的 RC/RR 一致性讀中，不為讀取記錄設定鎖定讀那樣的行鎖；資料庫內部仍有後設資料鎖、短時同步等機制。帶鎖定子句或包含在特殊語句中的讀取，也要按相應規則判斷。

**為什麼長事務可能讓 `undo` 越來越多？**

舊檢視可能仍需要歷史資訊，即使產生修改的事務已經提交，相關 update `undo` 也不能立即清理。舊版本保留時間變長，會增加儲存和維護壓力；應結合活躍事務、歷史鏈和清理情況排查，而不是直接刪除仍有讀取者需要的歷史。

**同一事務混用快照讀和鎖定讀，會怎樣？**

兩者可能針對不同時間邊界的資料。鎖定讀和更新操作要處理當前可操作的記錄及鎖衝突，而普通一致性讀沿用自己的檢視。業務若依賴“檢查後再修改”的關係，應使用適當的事務、鎖或條件更新，讓約束在真正寫入時仍成立。

## 參考資料

- 國內：[JavaGuide：InnoDB 對 MVCC 的實現](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/innodb-implementation-of-mvcc.md)：隱藏欄位、undo、Read View 與 RC/RR 對照部分，把版本產生、可見性判斷和舊版本讀取連線起來。
- 國內：[小林 coding：事務隔離級別是怎麼實現的](https://xiaolincoding.com/mysql/transaction/mvcc.html)：借鑑餘額更新與事務交錯的例子，說明正文中未提交版本不可見、舊檢視不會因其他事務提交而自動更新的機制。
- 國內：[賁紹華／愛可生：MySQL 多版本併發控制](https://opensource.actionsky.com/20221221-mvcc/)：依據 undo 生命週期與檢視建立時機，區分正文中事務啟動、首次一致性讀和顯式快照；來源原始碼示例基於 MySQL 5.7，正文具體行為以所引 8.4 文件核對。
- 國外：[MySQL 8.4：Consistent Nonlocking Reads](https://dev.mysql.com/doc/refman/8.4/en/innodb-consistent-read.html)：依據一致性讀、RC/RR 快照邊界與本事務修改可見的約定，說明正文中檢視複用條件及鎖定讀不能直接套用的邊界。
- 國外：[MySQL 8.4：InnoDB Multi-Versioning](https://dev.mysql.com/doc/refman/8.4/en/innodb-multi-versioning.html)：依據隱藏事務資訊、undo 構造舊版本與清理條件，解釋正文中 MVCC 儲存方式和長事務保留歷史的代價。

---

## [Q-1319] redo log、undo log 與 binlog 各有什麼作用，如何協同完成事務？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1319
- **考點聚焦**：日誌職責與提交協調。undo 回滾/版本，redo 恢復，binlog 複製與邏輯恢復；兩階段提交協調 redo/binlog 的提交決定。
- **別名關鍵詞**：Q-2280

## 核心回答

以 **`MySQL` 8.4、`InnoDB` 普通持久表，並開啟 `binlog`** 為例，三類日誌各有分工：**`undo log` 支援回滾和歷史版本讀取，`redo log` 支援崩潰恢復，`binlog` 記錄可供複製與備份恢復的資料變更。** 提交時，`MySQL` 透過內部兩階段提交，讓 `InnoDB` 的提交結果與 `binlog` 中的事務記錄保持一致；`undo` 並不是其中獨立的第三個提交階段。

- **`undo log`** 儲存撤銷修改所需的資訊，例如更新前的列值。事務回滾時用它撤銷修改；一致性讀也可以沿版本鏈構造符合 `Read View` 的歷史記錄。它不是簡單儲存一條“反向 `SQL`”，提交後也不一定立即清理，其他事務可能仍需要舊版本。
- **`redo log`** 記錄 `InnoDB` 資料頁相關的修改，使資料庫能在崩潰後重做尚未完整寫入資料檔案的變化。它配合 `WAL`：髒頁寫入資料檔案前，相關 `redo` 必須先滿足持久化要求，因此提交不必等待所有修改過的資料頁都寫盤。
- **`binlog`** 位於 `MySQL Server` 層，以事件記錄資料變更，主要用於複製，以及恢復備份之後繼續重放增量。它可以採用 `ROW`、`STATEMENT` 等格式；`ROW` 記錄行變化，不能把所有 `binlog` 都說成原始 `SQL`。它也不能代替 `InnoDB` 的頁級崩潰恢復。

可以把三者理解為：`undo` 負責“需要撤銷或讀取舊版本時怎麼辦”，`redo` 負責“記憶體裡的頁修改還沒完全落到資料檔案時怎麼辦”，`binlog` 負責“怎樣把已記錄的資料變更用於其他例項或歷史恢復”。

## 一次事務怎樣使用這些日誌

假設事務把一條餘額記錄從 100 改為 80。執行期間，`InnoDB` 記錄撤銷所需的資訊，修改 `Buffer Pool` 中的資料頁，併產生相應 `redo`；持久表的 `undo` 頁修改本身也需要 `redo` 保護。Server 層則收集該事務對應的 `binlog` 事件，通常先放在事務快取中。

`redo` 可以在事務尚未提交時寫出，資料頁也可能在事務結束前被刷出。因此不能用“日誌或資料頁已寫盤”直接判斷事務已經提交。最終是否保留這些修改，還要結合事務提交狀態；未提交的修改可以藉助 `undo` 撤銷。

在常見的耐久配置下，提交的邏輯過程是：

1. **`InnoDB` 準備事務。** 記錄 `prepare` 狀態，保留後續提交或回滾所需的資訊，並保證在需要作出耐久提交決定前，相關 `redo` 已經可靠儲存。
2. **Server 寫入並同步完整 `binlog` 事務。** 事務事件及相應的 `XID` 提交記錄構成恢復時的提交依據。只有寫到檔案系統快取，還不等於已經耐久儲存。
3. **`InnoDB` 完成提交。** 根據協調結果提交事務，隨後向客戶端返回結果。資料頁可以再由後臺逐步刷盤，不要求在這個階段全部寫完。

這裡描述的是事務協調的先後關係。實際實現有組提交等機制，可以合併多個事務的日誌寫入或同步，不能據此推導每個事務必然獨佔固定次數的 `fsync`。

## 兩階段提交怎樣處理崩潰

如果分別完成 `redo` 提交和 `binlog` 寫入，中間宕機就可能出現“本地恢復保留了修改，但複製或備份恢復沒有這次修改”，或者相反的結果。內部兩階段提交保留 `prepare` 狀態，讓恢復過程能夠作出同一決定。

對於崩潰後仍處於 **`prepared`** 狀態的內部事務，關鍵看有效、完整且持久儲存的 `binlog` 中，是否存在對應 `XID` 的提交記錄：

- **沒有對應提交記錄**：不能把它當作已經提交的事務，應回滾其修改。
- **存在對應提交記錄**：即使 `InnoDB` 的最終 `commit` 記錄尚未完成，也可以繼續完成提交，使本地結果與 `binlog` 一致。

恢復時，`redo` 會先幫助恢復需要的資料頁狀態，再結合事務狀態與 `undo` 處理未完成事務。不能簡單地說“`redo` 中的內容全部算已提交”，也不能只看到一個孤立 `XID` 就忽略事務記錄是否完整有效。

## 持久化配置影響什麼

通常所說的“雙 1”是 `innodb_flush_log_at_trx_commit=1` 和 `sync_binlog=1`：前者要求提交相關的 `redo` 寫入並同步，後者要求同步 `binlog` 提交組。它們是保證本地崩潰恢復與日誌一致性的重要條件，但仍依賴作業系統和儲存裝置正確兌現同步請求。

放寬這些配置，可以減少同步開銷，也可能丟失已經向客戶端確認的事務或相應日誌。兩階段提交解決的是提交協調，不能把尚在易失快取中的資料自動變成耐久資料，更不能保證副本已經執行完成。

## 常見追問

**為什麼有 `binlog` 還需要 `redo`？**

`binlog` 面向資料變更的複製和重放，不負責直接修復 `InnoDB` 資料檔案裡哪些頁更新到了一半。`redo` 與檢查點、資料頁和引擎恢復過程配合，解決的是本地儲存恢復問題；備份加 `binlog` 的歷史恢復是另一條路徑。

**`undo` 在提交後為什麼還會佔空間？**

回滾不再需要，不代表歷史讀取也不再需要。部分 `undo` 仍可能被活躍事務的一致性讀使用，要等不再需要後才能清理。長事務可能延長歷史版本保留時間。

**客戶端提交超時，能認定事務失敗嗎？**

不能。事務可能已經完成耐久提交，只是響應沒到客戶端。應透過穩定的業務標識查詢結果，必要時冪等重試，不能根據網路超時直接重複執行扣款等動作。資料庫內部兩階段提交也不等於已經解決跨服務的分散式事務。

## 參考資料

- 國內：[程式猿阿星／JavaGuide：MySQL 日誌詳解](https://javaguide.cn/database/mysql/mysql-logs.html)：redo、binlog、兩階段提交與 undo 部分說明三類日誌怎樣分工，以及 prepare 狀態為什麼能幫助處理提交中途的崩潰。
- 國內：[小林 coding：細聊 MySQL undo log、redo log、binlog](https://www.cnblogs.com/xiaolincoding/p/16396502.html)：借鑑記錄更新、內部 XA、崩潰視窗與組提交的說明，解釋正文中執行階段日誌如何銜接最終提交決定。
- 國內：[美團技術團隊：DB 資料同步到資料倉儲的架構與實踐](https://tech.meituan.com/2018/12/06/binlog-dw.html)：Binlog 採集、存量快照和增量合併部分，展示 binlog 在資料同步中的實際用途，區別於本地資料頁恢復。
- 國外：[MySQL 8.4：The Binary Log](https://dev.mysql.com/doc/refman/8.4/en/binary-log.html)：事務快取、日誌格式、同步配置和崩潰恢復時的 XID 協調，說明完整 binlog 事務怎樣成為 prepared 事務的提交依據。
- 國外：[MySQL 8.4：Undo Logs](https://dev.mysql.com/doc/refman/8.4/en/innodb-undo-logs.html)：undo 記錄與一致性讀的定義，解釋撤銷資訊和歷史版本讀取的關係，以及持久表與臨時表 undo 的恢復區別。

---

## [Q-24553] SQL 的左連線、右連線、內連線和全外連線有什麼區別？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-24553
- **考點聚焦**：比較各連線未匹配資料的保留方式。

## 核心回答

四種連線的區別是 **`ON` 沒有找出匹配時，還保留哪一側的行**。`INNER JOIN` 只返回所有匹配行對。`LEFT JOIN` 額外保留左側未匹配的行，右側列補 `NULL`。`RIGHT JOIN` 對稱，額外保留右側未匹配的行。`FULL OUTER JOIN` 把兩側未匹配的行都保留下來，各自在缺失側補 `NULL`。

假設左表有鍵 1、2，右表有兩條鍵為 2 的行和一條鍵為 3 的行。四種連線都返回鍵 2 對應的兩組匹配。左連線額外返回左表的鍵 1，右連線額外返回右表的鍵 3，全外連線同時保留鍵 1 和鍵 3。連線按行匹配，同一鍵在左表有 2 行、右表有 3 行時，只要這組行都滿足 `ON`，就會得到 6 個行對。

## 用一組資料看行從哪裡來

下面可在 SQLite 3.39 或更新版本執行。第三列用來區分同一個鍵的兩條右表記錄。

```sql
CREATE TABLE a(id INTEGER PRIMARY KEY);
CREATE TABLE b(id INTEGER NOT NULL, tag TEXT NOT NULL);
INSERT INTO a VALUES (1), (2);
INSERT INTO b VALUES (2, 'ok'), (2, 'hold'), (3, 'ok');

SELECT a.id AS a_id, b.id AS b_id, b.tag
FROM a INNER JOIN b ON a.id = b.id
ORDER BY COALESCE(a.id, b.id), b.tag;

SELECT a.id AS a_id, b.id AS b_id, b.tag
FROM a LEFT JOIN b ON a.id = b.id
ORDER BY COALESCE(a.id, b.id), b.tag;

SELECT a.id AS a_id, b.id AS b_id, b.tag
FROM a RIGHT JOIN b ON a.id = b.id
ORDER BY COALESCE(a.id, b.id), b.tag;

SELECT a.id AS a_id, b.id AS b_id, b.tag
FROM a FULL OUTER JOIN b ON a.id = b.id
ORDER BY COALESCE(a.id, b.id), b.tag;
```

| 連線              | 結果 `(a_id, b_id, tag)`                                         |
| ----------------- | ---------------------------------------------------------------- |
| `INNER JOIN`      | `(2, 2, hold)`、`(2, 2, ok)`                                     |
| `LEFT JOIN`       | `(1, NULL, NULL)`、`(2, 2, hold)`、`(2, 2, ok)`                  |
| `RIGHT JOIN`      | `(2, 2, hold)`、`(2, 2, ok)`、`(NULL, 3, ok)`                    |
| `FULL OUTER JOIN` | `(1, NULL, NULL)`、`(2, 2, hold)`、`(2, 2, ok)`、`(NULL, 3, ok)` |

## 右表的篩選條件放在 ON 還是 WHERE？

如果要求“保留每條左表記錄，右邊只關聯 `ok` 記錄”，就把篩選寫進 `ON`。如果要求“結果只留有 `ok` 記錄的行”，可以用 `INNER JOIN` 並帶上這個條件，也可以像下面第二條語句用 `WHERE` 過濾連線結果。

```sql
SELECT a.id, b.tag
FROM a LEFT JOIN b ON a.id = b.id AND b.tag = 'ok'
ORDER BY a.id;

SELECT a.id, b.tag
FROM a LEFT JOIN b ON a.id = b.id
WHERE b.tag = 'ok'
ORDER BY a.id;
```

第一條返回 `(1, NULL)` 和 `(2, ok)`。第二條只返回 `(2, ok)`，因為補出來的 `NULL` 與 `'ok'` 比較是未知，`WHERE` 僅保留條件為真的行。

## 對應教程

- 《電商問數》第 1 章 §4.3–4.4 可以對照訂單事實表與客戶、商品維度如何透過連線鍵關聯。 [專案概述與數倉基礎](https://github.com/didilili/ai-agents-from-zero/blob/96e115d510c76cec7e22598fe6f0449e99b344fd/%E5%AE%9E%E6%88%98%E9%A1%B9%E7%9B%AE-%E7%94%B5%E5%95%86%E9%97%AE%E6%95%B0/1-%E9%A1%B9%E7%9B%AE%E6%A6%82%E8%BF%B0%E4%B8%8E%E6%95%B0%E4%BB%93%E5%9F%BA%E7%A1%80.md)

## 參考資料

- 國內：[阿里雲：高階搜尋中查詢資源的 SQL 語法](https://help.aliyun.com/zh/resource-management/resource-center/user-guide/basic-sql-syntax)：採用 JOIN 小節對四種連線保留範圍的概括。
- 國內：[華為雲：多表連線查詢](https://support.huaweicloud.com/intl/zh-cn/sqlref-aura-aidatalake/aidatalake_061_0006.html)：採用內連線和外連線示例對照補齊空值。
- 國內：[OceanBase：外聯接查詢](https://www.oceanbase.com/docs/enterprise-oceanbase-database-cn-10000000000946890)：採用左連線後對右側列使用 `WHERE` 謂詞會篩除補空行的例子。
- 國內：[PingCAP：Multi-table Join Queries](https://docs.pingcap.com/developer/dev-guide-join-tables/)：採用書籍與評分的左連線示例核對為什麼要保留沒有匹配項的左錶行。
- 國外：[SQLite：SELECT](https://www.sqlite.org/lang_select.html)：核對本例實際引擎支援的四種 JOIN 和生成補空行的條件。
- 國外：[PostgreSQL：Table Expressions](https://www.postgresql.org/docs/current/queries-table-expressions.html#QUERIES-JOIN)：採用 Joined Tables 小節對同一謂詞在 `ON` 與 `WHERE` 中執行結果的對照。

---

## [Q-2752] InnoDB 為什麼使用 B+ 樹索引？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2752
- **考點聚焦**：樹高、頁訪問與範圍掃描。B+樹非葉頁分支多使樹較矮，葉頁有序連線便於範圍掃描；同時支援點查與增刪改，但仍有頁分裂與維護成本。

## 核心回答

`InnoDB` 使用 `B+ 树`組織普通索引，主要是為了兼顧**少量頁訪問完成定位、有序範圍掃描，以及資料持續增刪改**這幾類需求。

1. **多路分支讓樹比較矮。** 索引以頁組織，非葉子頁主要儲存索引鍵和子頁定位資訊，單頁能指向許多子頁。相比逐層只有兩個分支的樹，定位同樣多的資料通常需要經過更少的層級，減少潛在的磁碟讀取。
2. **葉子頁按鍵有序，適合範圍查詢。** 找到範圍起點後，可以沿葉子頁連結繼續掃描，不必為範圍裡的每條記錄重新從根查詢；索引順序滿足查詢條件時，也有利於排序和分組。
3. **同一種結構能支撐點查與範圍查。** 聚簇索引的葉子頁儲存行記錄，二級索引的葉子記錄儲存索引列與對應主鍵；需要完整行時，再按主鍵訪問聚簇索引。

它的優勢來自頁組織和訪問模式的配合，不能簡單概括成“時間複雜度最低”。插入、刪除仍有維護頁、分裂或合併的成本；樹高也不等於實際磁碟讀取次數，因為索引頁可能已經在 `Buffer Pool` 中。

## 展開說明

### 為什麼資料庫更關心訪問多少頁

資料庫不會為了比較一個索引鍵就單獨從磁碟取幾個位元組，而是以頁為單位管理資料。`InnoDB` 預設索引頁大小為 16 KB，例項初始化時可以採用其他受支援的頁大小。因此，一個頁裡能容納多少索引項、一次讀取後能排除多大的搜尋範圍，直接影響定位成本。

`B+ 树`把行記錄或二級索引記錄集中在葉子層。非葉子頁不裝入完整行，能把空間用於更多索引鍵和子頁定位資訊，形成較大的扇出。這裡的比較條件是相近的頁大小與鍵寬；不能脫離記錄大小、填充程度，斷言所有表都只有三層。

根頁和常用內部頁通常更容易被快取。一次查詢即使經過三層，也可能只有最後的葉子頁需要從磁碟載入，甚至全部命中快取。樹高描述結構上的搜尋路徑，物理 I/O 還要結合快取命中和實際訪問的頁判斷。

### 範圍查詢為什麼方便

範圍掃描可以分成兩段：先沿索引樹定位第一條符合條件的記錄，再沿葉子層繼續讀取。圖中箭頭表示這兩段的訪問順序。

```mermaid
flowchart TD
    T[沿索引树定位范围起点] --> A[起始叶页 A：10、20]
    A -->|沿有序叶页链接扫描| B[下一叶页 B：30、40]
```

查 `id = 20`，從根定位到葉頁 A，再在頁內找到記錄。查 `15 <= id <= 40`，先定位到第一條符合條件的記錄 20，再沿葉頁連結讀取 30、40，直到超過上界或讀完範圍。這種順序掃描避免了每條記錄都重新走一次根到葉的路徑。

葉頁按索引鍵有序連線，指的是**邏輯順序**，不保證這些頁在磁碟上物理連續。聯合索引還要按完整的鍵順序理解；是否能利用索引完成排序，要看過濾條件、排序列和索引定義，不能只憑“用了 `B+ 树`”判斷。

### 為什麼不直接用雜湊表、紅黑樹或 B 樹

- **雜湊表**適合等值定位，但雜湊值不保留原鍵的大小順序，難以直接支援有序範圍掃描。範圍條件可以透過掃描等其他方式處理，只是無法利用雜湊定位獲得同樣的範圍檢索優勢。
- **紅黑樹、`AVL` 樹**解決了普通二叉搜尋樹可能退化的問題，但二叉分支限制了扇出。把這類結構直接用於大規模頁儲存，通常需要更多層級；它們在記憶體容器中的價值，與資料庫普通索引的選擇並不矛盾。
- **`B 树`**也是多路平衡樹，也能做範圍查詢；區別在於它的內部節點也可儲存資料，點查可能提前命中。`B+ 树`讓內部頁集中承擔導航，把記錄放在有序葉子層，更便於組織頁式範圍掃描。不能據此斷言每次 `B+ 树`點查都比 `B 树`快。

選擇 `B+ 树`是在常見資料庫負載下取得綜合收益，不是說其他結構沒有用途。

### 聚簇索引與二級索引的葉子裡分別是什麼

聚簇索引的葉子記錄儲存行資料，通常以主鍵組織。二級索引還需要儲存自己的索引列，例如 `idx_status_time(status, created_at)` 的葉子記錄包含 `status`、`created_at` 和主鍵值，並非只有一個主鍵地址。

查詢所需列被二級索引覆蓋時，可以利用覆蓋索引減少回表；需要其他列時，再用取得的主鍵到聚簇索引查詢。因此，主鍵過寬也會增大二級索引佔用，影響單頁能容納的記錄數與快取利用。

## 常見追問

### 不建主鍵，還會有聚簇索引嗎？

會。沒有顯式主鍵時，`InnoDB` 會選擇第一個所有鍵列均為 `NOT NULL` 的唯一索引；沒有合適索引時，再生成隱藏的行標識組織聚簇索引。不能把“不宣告主鍵”等同於“表沒有聚簇組織”。

### B+ 樹是不是寫入也沒有代價？

不是。寫入需要找到相應頁並維護索引項，頁空間不足時可能分裂，刪除後也可能觸發頁合併；二級索引越多，需要維護的結構通常也越多。是否值得增加索引，要結合查詢收益、寫入負載和儲存成本判斷。

## 參考資料

- 國內：[JavaGuide：MySQL 索引詳解](https://javaguide.cn/database/mysql/mysql-index.html)：借鑑雜湊、二叉樹、B 樹與 B+ 樹的比較，解釋正文中按訪問模式選擇索引，並採用聚簇、二級索引說明葉子記錄與回表。
- 國內：[JavaGuide：樹結構詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/cs-basics/data-structure/tree.md)：參考面試覆盤中二叉搜尋樹、平衡樹與多路樹的對照，區分正文中保持平衡與提高頁內扇出的作用。
- 國內：[小林 coding：為什麼 MySQL 採用 B+ 樹作為索引？](https://xiaolincoding.com/mysql/index/why_index_chose_bpuls_tree.html)：採用 B+ 樹先定位起點再沿葉子掃描的過程，解釋正文中點查與範圍查詢的數例。
- 國內：[小林 coding：揭開 Buffer Pool 的面紗](https://xiaolincoding.com/mysql/buffer_pool/buffer_pool.html)：借鑑資料讀取與快取頁的說明，解釋正文中樹層級為何不能直接換算成磁碟讀取次數。
- 國外：[MySQL 8.4：The Physical Structure of an InnoDB Index](https://dev.mysql.com/doc/refman/8.4/en/innodb-physical-structure.html)：依據索引頁、預設頁大小及頁空間維護，解釋正文中扇出、頁分裂與合併的儲存基礎。
- 國外：[MySQL 8.4：Clustered and Secondary Indexes](https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html)：依據聚簇索引選擇及二級索引攜帶主鍵的規則，說明正文中葉子儲存、回表和主鍵寬度的影響。
- 國外：[MySQL 8.4：Buffer Pool](https://dev.mysql.com/doc/refman/8.4/en/innodb-buffer-pool.html)：關於表與索引資料在記憶體中快取的說明，為區分結構上的頁訪問與實際磁碟 I/O 提供依據。

---

## [Q-0246] 哪些場景會導致索引失效？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0246
- **考點聚焦**：索引可用性與最佳化器選擇。檢查索引列函式/轉換、缺聯合字首和前導模糊查詢，再看最佳化器是否因低選擇性放棄索引；用 EXPLAIN 驗證。

## 核心回答

以 `MySQL` 常見的 B+ 樹索引為例，“索引失效”通常指查詢**不能利用某個索引有效縮小掃描範圍**，或者最佳化器判斷走它成本更高，選擇了其他訪問方式。

常見需要檢查的情況有：

- **索引列參與函式、運算或不合適的型別轉換**：查詢比較的是處理後的值，而普通索引按原值排序，通常不能直接定位。
- **聯合索引缺少前導列條件**：例如索引是 `(a, b, c)`，只按 `b` 查詢，通常不能按普通的最左字首方式定位；部分版本和查詢滿足條件時有跳躍掃描等例外。
- **字串匹配以萬用字元開頭**：例如 `LIKE '%abc%'`，普通 B+ 樹難以確定可查詢的字首範圍。
- **匹配資料過多或條件組合代價較高**：大量二級索引掃描加回表，可能不如直接掃描表；`OR` 的各個分支是否有合適訪問路徑，也會影響選擇。

還要區分：**不能按條件快速定位，不代表完全沒掃描索引；掃描索引，也不代表掃描得少。** `!=`、`OR`、`IS NULL` 都不是天然的“索引失效關鍵字”，應結合索引定義、資料分佈和執行計劃判斷。

## 函式和型別轉換為什麼會影響定位？

普通索引儲存並排序的是列值。對列做 `DATE(created_at)`、`price + 1` 等處理後，查詢需要匹配表示式結果，通常無法直接沿原值的有序關係查詢。可優先考慮把條件改成原列上的等價範圍，例如按某一天查詢時間列時，使用該天起點到次日起點的半開區間，同時保持時區和業務語義一致。

函式位於哪裡也很重要。`A = CONCAT(s1, s2)` 中，如果 `s1`、`s2` 都是常量或可作為常量處理的引數，右側可能先計算成一個值，再對 `A` 定位；如果它們是逐行變化的列，就不能直接作同樣判斷。不能只看到 `SQL` 中出現函式，就認定整個查詢不用索引。

`MySQL` 也支援函式索引：查詢表示式與索引表示式、結果型別和排序規則等匹配時，可以利用相應索引。因此，“對列使用函式通常影響普通索引定位”需要和“建了匹配的函式索引”分開討論。

隱式轉換同樣有方向差異。**帶索引的字串列與數字比較**時，字串需要按數值參與比較，多個不同字串可能轉換成同一個數字，通常不能按原字串索引快速查詢。反過來，整數列與可轉換的字串常量比較，不必然有同樣結果。實際應讓引數型別與列型別匹配，並檢查字符集、排序規則及轉換髮生在哪一側。

## 聯合索引和模糊匹配有哪些邊界？

聯合索引先按第一列排序，相同後再按下一列排序，所以前導列決定了常見的定位方式。索引 `(a, b, c)` 可以先用 `a` 的等值條件縮小範圍，再利用 `b`；若 `b` 使用範圍比較，後續 `c` 通常不能繼續收緊該索引區間，但仍可能用於索引內過濾或覆蓋查詢。`WHERE` 中條件的書寫順序，不等於索引列的匹配順序。

缺少前導列時，仍可能掃描整個索引；滿足覆蓋查詢等限制且成本合適時，`MySQL` 還可能採用跳躍掃描，列舉不同前導值後查詢後續列。這些都不能簡單歸為“索引完全沒用”，也不能據此忽略聯合索引順序的設計。

`LIKE 'abc%'` 有固定字首，普通字串索引可能構造範圍；`LIKE '%abc%'` 沒有這種字首，通常無法這樣定位。但若所需資料全部在索引內，最佳化器仍可能選擇覆蓋索引掃描。包含匹配是否需要專門的檢索方案，要看業務搜尋語義和資料規模。

## 怎樣判斷實際發生了什麼？

先核對表結構、索引列順序、引數型別、`MySQL` 版本和資料分佈，再看 `EXPLAIN`：

- `possible_keys` 是可能相關的索引，`key` 是實際選擇的索引，不能只看前者。
- `type=range` 表示範圍訪問；`type=index` 通常是全索引掃描；`type=ALL` 是全表掃描，三者含義不同。
- 結合預估掃描行數、過濾比例和 `Extra` 判斷工作量。`Using index` 說明覆蓋訪問，並不保證只讀少量記錄；`Using index condition` 表示索引條件下推。

即使條件支援索引範圍，最佳化器也可能因表很小、匹配比例高或回表成本大而選擇全表掃描，沒有固定的“超過某個百分比就不用索引”規則。需要實際執行資訊時，可在評估執行影響後使用 `EXPLAIN ANALYZE`；它會真正執行查詢，普通 `EXPLAIN` 主要給出估算。

## 常見追問

**`!=` 和 `OR` 一定導致全表掃描嗎？** 不一定。B+ 樹支援 `!=` 形成範圍，多個針對同一索引列的 `OR` 條件也可能組成多個範圍。問題在於能否構造合適的訪問路徑，以及讀出大量資料是否划算。包含無法有效定位的分支時，更容易選掃描，但不能只憑關鍵字下結論。

**強制使用索引能解決嗎？** 先確認最佳化器為什麼沒選它。如果估算偏差來自統計資訊，應檢查統計資訊；如果查詢本身命中大量行，強制走二級索引反而可能增加回表。通常先調整查詢、索引和返回列，再比較實際掃描量與耗時。

## 參考資料

- 國內：[JavaGuide：MySQL 索引失效常見場景](https://javaguide.cn/database/mysql/mysql-index-invalidation.html)：參考函式、聯合索引、模糊匹配和條件組合的分析，組織正文中常見的索引排查情形，並區分範圍定位與覆蓋掃描。
- 國內：[JavaGuide：MySQL 執行計劃分析](https://javaguide.cn/database/mysql/mysql-query-execution-plan.html)：訪問型別和 `Extra` 欄位部分說明如何區分範圍訪問、全索引掃描、全表掃描及索引條件下推。
- 國內：[小林 coding：索引失效有哪些？](https://xiaolincoding.com/mysql/index/index_lose.html)：借鑑字串列與數字比較、聯合索引順序的例子，解釋正文中轉換方向與索引排序如何影響定位。
- 國內：[美團技術團隊：MySQL 索引原理及慢查詢最佳化](https://tech.meituan.com/2014/06/30/mysql-index.html)：慢查詢最佳化步驟和業務案例說明如何結合執行計劃、資料分佈與查詢目的逐步調整，而不是僅檢查 SQL 關鍵字。
- 國外：[MySQL 8.4：Range Optimization](https://dev.mysql.com/doc/refman/8.4/en/range-optimization.html)：單列、多列範圍與跳躍掃描部分給出 `!=`、`OR`、最左字首及跳躍掃描的適用條件。
- 國外：[MySQL 8.4：CREATE INDEX](https://dev.mysql.com/doc/refman/8.4/en/create-index.html)：函式索引部分說明表示式索引怎樣參與查詢，以及表示式、型別和排序規則匹配的限制。
- 國外：[MySQL 8.4：Type Conversion in Expression Evaluation](https://dev.mysql.com/doc/refman/8.4/en/type-conversion.html)：字串與數字比較規則說明為什麼帶索引的字串列與數值比較，通常無法按原字串值快速定位。

---

## [Q-1145] LEFT JOIN、RIGHT JOIN 和 INNER JOIN 有何區別？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1145
- **考點聚焦**：匹配保留與過濾位置。INNER 只保匹配，LEFT 保左表全行缺右補 NULL，RIGHT 對稱；條件放 WHERE 可能把外連線變內連線。

## 核心回答

**先看沒有匹配的行要不要保留。** `INNER JOIN` 只返回滿足連線條件的行對。左連線 `LEFT JOIN` 保留左表的每一行，右表沒有匹配時，右側列補 `NULL`。右連線 `RIGHT JOIN` 對稱地保留右表。一個輸入行匹配到多行時，結果會返回多條匹配行。

外連線還要看過濾位置。**`ON` 決定哪些行可以匹配，`WHERE` 從連線後的結果中篩行。** 把右表的等值過濾寫進左連線之後的 `WHERE`，補空行無法透過過濾，可能把原本要保留的左表記錄去掉。

## 同一批資料，三個連線各保留誰？

假設使用者表 `users(id)` 中有 1、2、3。待核對的訂單表 `orders(id, user_id)` 中有 `(10, 1)`、`(11, 1)`、`(20, 2)`、`(90, 9)`。使用者 3 沒有訂單，訂單 90 的使用者編號在這批使用者中不存在。

```sql
SELECT u.id AS user_id, o.id AS order_id
FROM users AS u INNER JOIN orders AS o ON u.id = o.user_id;

SELECT u.id AS user_id, o.id AS order_id
FROM users AS u LEFT JOIN orders AS o ON u.id = o.user_id;

SELECT u.id AS user_id, o.id AS order_id
FROM users AS u RIGHT JOIN orders AS o ON u.id = o.user_id;
```

| 連線         | 返回的 `(user_id, order_id)`    |
| ------------ | ------------------------------- |
| `INNER JOIN` | `(1, 10)`、`(1, 11)`、`(2, 20)` |
| `LEFT JOIN`  | 三條匹配行，加 `(3, NULL)`      |
| `RIGHT JOIN` | 三條匹配行，加 `(NULL, 90)`     |

要以訂單為主，也可以交換表順序，寫成 `orders AS o LEFT JOIN users AS u ON u.id = o.user_id`，再按需要指定返回列。

## 接上付款表時，過濾為什麼會改變結果？

再加入 `payments(id, order_id, status)`。訂單 10 有一筆成功付款 `(100, 10, 'SUCCESS')`，訂單 11 有一筆失敗付款 `(110, 11, 'FAILED')`，訂單 20 沒有付款記錄。現在想保留所有使用者及其訂單，同時只顯示成功的付款。

```sql
SELECT u.id AS user_id, o.id AS order_id, p.id AS payment_id
FROM users AS u
LEFT JOIN orders AS o ON u.id = o.user_id
LEFT JOIN payments AS p ON o.id = p.order_id AND p.status = 'SUCCESS';

SELECT u.id AS user_id, o.id AS order_id, p.id AS payment_id
FROM users AS u
LEFT JOIN orders AS o ON u.id = o.user_id
LEFT JOIN payments AS p ON o.id = p.order_id
WHERE p.status = 'SUCCESS';
```

第一條查詢返回 `(1, 10, 100)`、`(1, 11, NULL)`、`(2, 20, NULL)`、`(3, NULL, NULL)`。付款失敗和沒有付款的訂單都保留，只是沒有匹配的成功付款。第二條查詢只剩 `(1, 10, 100)`，失敗付款不滿足等值條件，補出來的 `NULL` 與 `'SUCCESS'` 比較也不會得到真。若需求就是隻查有成功付款的訂單，直接用內連線能表達這個意圖。

示例查詢採用 MySQL 8.4 文件中的連線語法，結果已用 SQLite 3.51.0 復算。SQLite 從 3.39.0 開始支援 `RIGHT JOIN`。

## 參考資料

- 國內：[阿里雲表格儲存：DQL 語句](https://help.aliyun.com/zh/tablestore/table-store-service/dql-statements)：核對三種連線保留的行與未匹配側的補空規則。
- 國內：[華為雲 GaussDB：連線查詢](https://support.huaweicloud.com/centralized-ref-v10-gaussdb/gaussdb-38-0403.html)：參考三類連線並排的執行示例，用同一組輸入展示兩側各自未匹配的行。
- 國內：[騰訊雲日誌服務：JOIN 語法](https://cloud.tencent.com/document/product/614/94565)：參考日誌與使用者名稱單按使用者編號連線的例子，核對關聯兩側的欄位如何對應。
- 國內：[shockerli / JavaGuide 收錄：一千行 MySQL 學習筆記](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/a-thousand-lines-of-mysql-study-notes.md)：參考連線查詢一節的條件與外連線寫法，核對別名和交換表順序後的列引用。
- 國外：[MySQL 8.4 Reference Manual：JOIN Clause](https://dev.mysql.com/doc/refman/8.4/en/join.html)：核對 MySQL 支援的寫法和無匹配時生成補空行的規則。
- 國外：[PostgreSQL 文件：Table Expressions](https://www.postgresql.org/docs/current/queries-table-expressions.html)：根據同一限制放在 `ON` 或 `WHERE` 的對照，核對三表案例中對補空行的影響。
- 國外：[SQLite 3.39.0 釋出記錄](https://www.sqlite.org/releaselog/3_39_0.html)：核對 SQLite 的 `RIGHT JOIN` 支援起點，說明示例的復算環境。

---

## [Q-0194] MySQL B+ 樹索引高度受哪些因素影響？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0194
- **考點聚焦**：頁扇出與樹高增長。頁大小固定時，鍵和指標越小單頁扇出越大；記錄數增長或葉記錄變寬會增加頁數，樹高按扇出逐層增長。

## 核心回答

**InnoDB 的一棵 B+ 樹有多高，取決於有多少條索引記錄、一個葉子頁能裝多少條記錄，以及一個非葉子頁能指向多少個子頁。** 記錄增加或葉記錄變寬，都會增加葉子頁的數量。非葉子記錄變寬會降低扇出，也就是每頁能指向的子頁數。當根頁裝不下下一層所需的子頁指標時，樹就要增加一層。空表剛建好的索引也可以只有一個根頁，這時根頁同時是葉子頁，樹高為 1。

InnoDB 的預設索引頁大小是 16 KiB。在頁大小不變時，聚簇索引的非葉子頁存主鍵等導航資訊和子頁號，葉子頁存整行記錄，過長列的一部分可以放到頁外。普通二級索引的葉子記錄由二級索引列和尚未包含的主鍵列組成，內部頁也需要用於導航的鍵。主鍵更寬可能同時影響聚簇索引和多棵二級索引，單行其他列變寬則首先影響聚簇索引的葉子頁。頁頭、頁目錄和保留空間都會佔用容量。插入順序、頁分裂和刪除後的頁利用率也會改變實際頁數。

## 按頁數估算

估算時，先用**可用於記錄的位元組數**除以平均葉記錄位元組數並向下取整，得到每頁記錄數 `C`。同樣用非葉子頁的可用空間除以每條導航記錄的平均大小，得到扇出 `F`。再算 `ceil(记录数 / C)` 個葉子頁，從葉子往上每一層都把下層頁數除以 `F` 並向上取整，直到只剩一個根頁。假定各層都達到給定容量，高為 `h` 時大約能容納 `C × F^(h−1)` 條記錄。

例如，兩種索引都假設每頁有效容量為 12,000 位元組、葉記錄平均 200 位元組，因而每個葉子頁容納 60 條記錄。假設每條導航記錄換算成含鍵、子頁號和本條記錄自身開銷的平均位元組數，同為 1,000 萬條記錄時：

| 每條非葉子記錄 | 單頁扇出 | 葉子到根各層頁數      | 估算樹高 |
| -------------- | -------: | --------------------- | -------: |
| 16 位元組        |      750 | 166,667 → 223 → 1     |        3 |
| 48 位元組        |      250 | 166,667 → 667 → 3 → 1 |        4 |

12,000 位元組和平均記錄長度是模型的輸入。真實頁的資料分佈會變，根頁也可以遠未填滿。若只是聚簇索引的葉記錄從 200 變為 400 位元組，單頁記錄數會在模型中從 60 降到 30，葉子頁約翻倍。因此，“三層能裝多少資料”得先給出記錄寬度和填充假設。估算出的高度表示單次從根到葉經過的索引頁層數。Buffer Pool 命中時，訪問某層頁無需從磁碟重新讀入。

## 用真實頁頭核對高度

對一份離線的 [MySQL 8.4 Sakila 樣本 film.ibd](https://raw.githubusercontent.com/jeremycole/innodb_ruby/7ad09f95f69e3b1256ffdda8ab3137ba6dd1bd9f/spec/data/sakila/8.4/sakila/film.ibd)，可以按索引編號讀取頁頭。檔案裡的資料字典後設資料給出索引編號和根頁號。葉頁的 `PAGE_LEVEL` 是 0，所以**樹高等於根頁的 `PAGE_LEVEL + 1`**。

| `film` 表索引        | 根頁號 | 根頁 `PAGE_LEVEL` | 葉子頁數 | 葉子記錄數 | 樹高 |
| -------------------- | -----: | ----------------: | -------: | ---------: | ---: |
| `PRIMARY`            |      4 |                 1 |       11 |      1,000 |    2 |
| `idx_title`          |      5 |                 1 |        2 |      1,000 |    2 |
| `idx_fk_language_id` |      6 |                 0 |        1 |      1,000 |    1 |

同一張表、同樣的記錄數，三個索引已經需要不同的葉子頁數。前兩個的根頁都能直接指向各自的全部葉子頁，所以樹高相同。第三個索引可以直接在根頁內裝下所有葉記錄。

## 參考資料

- 國內：[得物技術：MySQL B+ 樹容量估算](https://developer.cloud.tencent.com/article/2568451)：正文采用扇出、樹高和葉子頁記錄數的關係，重新代入包含有效頁空間的假設。
- 國內：[小林 coding：為什麼 MySQL 採用 B+ 樹作為索引？](https://xiaolincoding.com/mysql/index/why_index_chose_bpuls_tree.html)：正文采用聚簇索引與聯合二級索引葉子記錄的列組成，解釋主鍵寬度的影響。
- 國內：[JavaGuide：MySQL 索引詳解](https://javaguide.cn/database/mysql/mysql-index.html)：正文采用聚簇索引的資料與二級索引的定位資訊分別組織的解釋，按索引計算高度。
- 國內：[得失樂與悲與夢兒：動手實驗檢視 MySQL 索引的 B+ 樹高度](https://www.cnblogs.com/BetterCallSaul/p/MySQL.html)：正文采用從資料字典確認根頁，再讀取根頁層數字段的方法。
- 國外：[MySQL 8.4 手冊：InnoDB 索引的物理結構](https://dev.mysql.com/doc/refman/8.4/en/innodb-physical-structure.html)：正文采用預設頁大小及順序、隨機插入引起頁填充差異的依據。
- 國外：[MySQL 8.4 原始碼：InnoDB 頁頭欄位](https://raw.githubusercontent.com/mysql/mysql-server/mysql-8.4.9/storage/innobase/include/page0types.h)：正文采用頁頭的記錄數、級別及索引編號欄位來讀取樣本。
- 國外：[Jeremy Cole：InnoDB 的 B+ 樹索引結構](https://blog.jcole.us/2013/01/10/btree-index-structures-in-innodb/)：正文采用葉頁記為第 0 層、根升層與每條非葉記錄指向子頁的解釋。

---

## [Q-0229] 資料庫事務隔離級別。

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0229
- **考點聚焦**：讀取可見性與併發異常。讀未提交可髒讀，讀已提交按語句讀已提交版本，可重複讀穩定快照，可序列化提供更強隔離；實現異常需看產品。

## 核心回答

事務隔離級別規定：**併發事務的修改能在什麼時候被其他事務看見，以及哪些併發異常不允許發生。** `SQL` 標準定義了四級：

- **讀未提交（`Read Uncommitted`）**：允許看到其他事務尚未提交的修改，可能出現髒讀、不可重複讀和幻讀。
- **讀已提交（`Read Committed`，`RC`）**：不允許髒讀，但同一事務前後兩次讀取之間，可能看到其他事務新提交的修改，仍允許不可重複讀和幻讀。
- **可重複讀（`Repeatable Read`，`RR`）**：不允許髒讀和不可重複讀；按標準的最低保證，仍允許幻讀。資料庫實現可以提供比標準更強的保證。
- **可序列化（`Serializable`）**：併發事務的執行效果等價於按某種順序逐個執行，防止上述異常及其他不可序列化的結果；實現通常需要更多衝突控制。

以 **`MySQL` 8.4 `InnoDB`** 為例，文件預設級別是 `RR`。`RC` 和 `RR` 的普通一致性讀主要藉助 `MVCC`：`RC` 每次讀取建立新快照，`RR` 在同一事務中複用快照；鎖定讀和更新則使用當前記錄及鎖機制，不能把它們當成一直讀取舊快照。

## 三種常見異常分別是什麼？

**髒讀**是讀到了其他事務未提交的資料。例如 A 改了餘額但還沒提交，B 就讀到新餘額；如果 A 回滾，B 使用過的值從未成為有效的已提交結果。

**不可重複讀**是同一事務重新讀取原來讀過的資料時，發現它被其他已提交事務修改。比如 B 先讀餘額 100，A 改成 80 並提交，B 再讀變成 80。

**幻讀**關注相同查詢條件下的行集合。例如 B 兩次查詢“待處理訂單”，期間 A 插入一條符合條件的訂單並提交，B 第二次看到新的成員。關鍵是集合變化，不僅是行數增加，也不等於一條記錄的某個欄位變了。

標準中“允許某種異常”表示該級別沒有承諾阻止它，不表示每次執行都會發生；也不能直接據此斷言所有資料庫的同名級別具有完全一樣的行為。

## InnoDB 的 RC 和 RR 怎樣工作？

`MVCC` 透過記錄版本、`undo` 歷史和 `Read View` 判斷哪些版本對當前讀取可見，讓普通查詢可以讀取合適的已提交版本，而不必總是等待併發寫入結束。

- **`RC`**：每次一致性讀獲取新的快照。兩個查詢之間有其他事務提交，後一次可能看見它的修改。
- **`RR`**：通常在第一次一致性讀時建立快照，後續一致性讀複用。普通 `BEGIN` 並不意味著快照已經固定在執行 `BEGIN` 的時刻；也可以顯式要求開始時建立一致性快照。

假設餘額最初是 100，B 第一次普通查詢後，A 將它改成 80 並提交；B 在同一事務中再次進行普通一致性讀，`RC` 可以看到 80，`RR` 仍按原快照看到 100。這個例子討論的是普通一致性讀，且 B 沒有自己修改這條記錄。

## RR 已經徹底解決所有併發問題了嗎？

需要區分讀取方式。`RR` 下，重複的普通一致性讀不會因為其他事務後來插入資料，就在原快照裡突然看到新行；它沒有阻止其他事務插入，只是按快照控制可見性。

`SELECT ... FOR UPDATE`、`FOR SHARE` 等鎖定讀，以及更新、刪除操作，會面向當前記錄處理併發衝突。`RR` 中，對範圍的鎖定訪問通常使用間隙鎖或 `next-key lock`，阻止其他事務向受保護間隙插入；已有記錄上的唯一索引等值查詢可以只鎖記錄，不能說所有查詢都會鎖整個範圍。`RC` 通常減少間隙鎖，但寫入仍會加鎖，外來鍵和唯一性檢查等也有例外。

因此，先快照讀、再鎖定讀，兩次結果可能不同：它們本來就在使用不同的讀取語義。事務自己的修改也可影響後續可見結果，不能把 `RR` 理解為“所有語句永遠看到完全凍結的資料”。需要先查詢再修改的業務，應明確鎖定範圍或使用條件更新、版本校驗，並由資料庫約束保護關鍵規則。

`RR` 也不等價於可序列化。例如兩個事務分別讀取同一組值，再根據舊狀態修改不同記錄，仍可能共同破壞跨記錄約束。只核對髒讀、不可重複讀和幻讀三項，不能證明所有業務執行結果都可序列化。

## 常見追問

**可序列化是不是整庫一次只執行一個事務？** 不是。它要求結果等價於某個序列順序，不要求物理上完全序列。`InnoDB` 在非自動提交的事務中，會將普通查詢隱式轉為共享鎖定讀以加強衝突控制；仍可能發生等待或死鎖，應用需要處理失敗和重試。

**隔離級別是不是越高越好？** 應看業務需要哪些保證、查詢與更新方式、衝突範圍和併發成本。`RC` 的讀取更新鮮，卻可能前後不一致；`RR` 提供穩定快照，範圍鎖也可能增加等待。預設級別和會話配置還可能被部署修改，應以實際配置和併發行為為準。

## 參考資料

- 國內：[JavaGuide：MySQL 事務隔離級別詳解](https://javaguide.cn/database/mysql/transaction-isolation-level.html)：參考四級隔離與併發異常的對照，組織正文對標準最低保證的說明，並區分 InnoDB 的快照讀和當前讀。
- 國內：[小林 coding：事務隔離級別是怎麼實現的？](https://xiaolincoding.com/mysql/transaction/mvcc.html)：Read View 和版本鏈部分說明 RC、RR 為什麼有不同的可見性，以及舊版本怎樣支援一致性讀。
- 國內：[小林 coding：MySQL 可重複讀隔離級別，完全解決幻讀了嗎？](https://xiaolincoding.com/mysql/transaction/phantom.html)：借鑑普通查詢、鎖定讀取和事務自身更新的例子，解釋正文中穩定快照不等於所有語句永遠返回相同結果。
- 國外：[MySQL 8.4：Transaction Isolation Levels](https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html)：InnoDB 四級實現、首次快照、範圍鎖與唯一查詢、RC 鎖行為和 Serializable 條件，說明實際機制的適用邊界。
- 國外：[PostgreSQL 18：Transaction Isolation](https://www.postgresql.org/docs/18/transaction-iso.html)：開頭對 SQL 標準異常及隔離級別的定義，說明標準是最低保證，以及可重複讀與可序列化為什麼仍有差別。

---

## [Q-6044] 常見資料庫型別如何按資料模型與查詢負載區分和選型？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6044
- **考點聚焦**：資料模型與查詢需求。強事務與關聯查詢可用關係庫，按鍵快取用鍵值，靈活物件用文件，多跳關係用圖，相似召回用向量索引；從真實讀寫模式和一致性要求選組合，不按產品名決定。

## 核心回答

我會先問**資料怎麼讀寫，哪些更新必須一起成功，讀到舊資料能容忍多久**。訂單和庫存要在同一事務裡更新，還經常按多個條件關聯查詢，我會先用關係型資料庫。已知鍵的熱點資料適合鍵值儲存，結構差異大且經常整份讀取的物件適合文件庫，多跳關係查詢可以考慮相簿，按語義找相似內容可以用向量索引。大範圍掃描和聚合如果擠佔了交易資源，再考慮專門承接分析負載的列式系統。

## 按實際查詢比較

| 主要訪問方式                                             | 可考慮的模型或系統                       | 選型時要確認的條件                                                                       |
| -------------------------------------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------------------- |
| 訂單、明細和庫存之間有約束，需要聯表和原子更新           | 關係型，如 `MySQL`、`PostgreSQL`         | 找出必須原子提交的資料，確認它們能落在事務邊界內。按真實查詢設計索引並檢查寫入代價。     |
| 透過商品 ID 反覆讀取可重建的熱點詳情                     | 鍵值儲存，如用 `Redis` 做快取            | 觀察命中率、熱點集中度以及快取失效時的回源壓力。                                         |
| 每類商品屬性不同，詳情通常整份讀取，也需要查文件裡的欄位 | 文件型，如 `MongoDB`                     | 先決定哪些欄位經常一起讀取、哪些內容需要獨立更新，再選擇嵌入或引用和索引。               |
| 從一個實體出發，按邊的型別查兩三跳關係                   | 圖資料庫，如 `NebulaGraph`               | 檢視主查詢是否常做多跳遍歷，以及高連線度節點會產生多少候選。固定的簡單關聯可先用關係庫。 |
| 在指定類目內，按描述相似度找最接近的商品                 | 向量索引，如 `pgvector` 或獨立向量資料庫 | 用實際過濾條件測延遲和結果質量。若引入近似索引，比較它相對精確搜尋的召回率。             |
| 跨數月訂單，按天和類目彙總銷售額                         | 面向分析的列式系統                       | 大掃描只需讀所用列，適合批次聚合。拆開後要核對同步延遲和報表口徑。                       |

## 同一個電商系統怎樣落地？

假設初期流量不大，我會先把訂單、庫存和商品放在關係庫。下單時在一個事務中寫訂單並扣庫存。商品的名稱、價格、類目用普通列，需要聯表或篩選時可以直接查詢。少量品類專屬屬性可以放在 `PostgreSQL` 的 `jsonb` 列中，按常用過濾條件選索引。這樣一種資料庫就能同時接住交易和一部分靈活屬性查詢。

接著用實際流量和資料量測主鍵點查、聯表、寫入和報表的延遲及吞吐。如果已有索引的商品點查仍因流量過大而影響下單，且允許短暫讀到舊詳情，就快取可重建的詳情。若跨月報表總在交易高峰搶資源，就把分析查詢放到透過非同步同步更新的分析庫，並給報表約定可接受的資料延遲。訂單狀態以交易庫為準。快取和分析庫都要約定怎樣失效或補數，以及怎樣從權威資料來源重建。

## 對應教程

- [RAG 檢索增強生成](https://didilili.github.io/ai-agents-from-zero/#/19-RAG检索增强生成) §3.3.2 用 `Redis` 作案例的向量儲存後端，也列出其他可選實現。可對照同一類相似召回怎樣由不同系統承接。

## 參考資料

- 國內：[阿里雲：如何選擇阿里雲資料庫服務](https://help.aliyun.com/zh/decision-guides/how-to-choose-database-service)：參考其中關係型、鍵值和文件的分類，以及 OLTP 與分析負載共享或分開的取捨。
- 國內：[華為雲：資料庫服務決策指南](https://support.huaweicloud.com/how-to-choose-databases/db_0001.html)：參考從資料模型、負載、可靠性和擴充套件方式約束選型的辦法，補足例子中的驗收條件。
- 國內：[NebulaGraph：GO](https://docs.nebula-graph.com.cn/3.8.0/3.ngql-guide/7.general-query-statements/3.go/)：用給定起點、邊型別和跳數的遍歷說明圖資料庫可以承接怎樣的查詢。
- 國內：[阿里雲 Hologres：設定表儲存格式](https://help.aliyun.com/zh/hologres/user-guide/storage-models-of-tables)：根據行存的點查和列存的掃描聚合場景，區分商品點查與跨月報表的訪問負載。
- 國外：[MongoDB：Data Modeling in MongoDB](https://www.mongodb.com/docs/manual/data-modeling/)：用訪問模式決定嵌入還是引用，解釋文件結構怎樣影響整份讀取和獨立更新。
- 國外：[PostgreSQL：JSON Types](https://www.postgresql.org/docs/current/datatype-json.html#JSON-INDEXING)：核對關係庫可以用 jsonb 表示品類屬性，以及索引需要匹配查詢用到的操作。
- 國外：[pgvector：Indexing and Filtering](https://github.com/pgvector/pgvector#indexing)：依據精確搜尋、近似索引和條件過濾的行為，說明要並測過濾後的召回率和延遲。

---

## [Q-0248] 如何用 EXPLAIN 定位慢 SQL，type、rows、Extra 如何解讀？

- **難度**：進階 ｜ **題型**：故障排查 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0248
- **考點聚焦**：執行計劃與實際掃描。type 看訪問方式、rows 看估算掃描量，Extra 查回表過濾、排序等；結合真實引數和執行統計驗證瓶頸。

## 核心回答

`EXPLAIN` 用於看最佳化器準備怎樣執行 `SQL`。排查慢查詢時，我會先找到具體 `SQL` 和引數，再結合計劃判斷：**從哪張表開始、怎樣訪問、預計處理多少行、是否需要大量回表、排序或中間結果**，而不是隻確認“用了索引”。

以 `MySQL` 8.4 的傳統表格格式為例，重點看：

- **`type`**：表的訪問方式，例如精確查詢、範圍訪問、全索引掃描或全表掃描。
- **`possible_keys`、`key`、`key_len`**：候選索引、實際選擇的索引，以及所用鍵長度；結合索引列定義判斷是否符合預期。
- **`rows`、`filtered`**：預計檢查的行數和表條件過濾後的保留比例，用於判斷掃描量與後續連線的規模。
- **`Extra`**：覆蓋、索引下推、額外排序、臨時表等資訊，用來解釋訪問之後還在做哪些工作。

普通計劃主要給出最佳化器估算。需要驗證真實執行情況時，可使用 `EXPLAIN ANALYZE` 檢視實際耗時、行數和迴圈次數；它會執行語句，使用時需要考慮資料規模與負載。

## type 怎樣解讀？

常見型別可以這樣理解：

- **`const`**：透過常量條件匹配完整主鍵或唯一鍵等，最多定位一行。
- **`eq_ref`**：連線時，對前面表的每個行組合，透過完整主鍵或唯一非空鍵，最多匹配當前表一行。
- **`ref`**：按非唯一索引或鍵的部分字首等值查詢，一個查詢值可能對應多行。
- **`range`**：按一個或多個索引範圍讀取，範圍也可能很大。
- **`index`**：全索引掃描。若索引覆蓋且較窄，可能比掃描整行划算，但仍可能檢查大量索引項。
- **`ALL`**：全表掃描。大表高頻請求通常需要重點檢查，小表或需要讀取大部分行時也可能是合理選擇。

這些型別能提示訪問特徵，不能當作整條 `SQL` 的固定效能排名。`ref` 若匹配大量行並反覆回表，也可能比一次覆蓋索引掃描更貴。

## rows、filtered 和 key 怎樣一起看？

`InnoDB` 的 `rows` 是估計值，不是本次真實掃描量。`rows × filtered / 100` 可幫助理解當前表過濾後向後續連線傳遞的預計行數，但還要結合連線順序與演算法。

例如在巢狀迴圈中，內側一次只查少量記錄，如果外側產生很多行，內側就可能被重複執行很多次。不能看到某一行 `rows` 小，就忽略整體迴圈次數。估計與實際相差很大時，還要檢查資料傾斜、統計資訊和謂詞之間的相關性。

`key` 非空也不代表索引一定用於高效定位，它可能只是用於覆蓋掃描；`possible_keys` 中沒有列出的索引，也可能因為覆蓋所需列而被掃描。`key_len` 需結合型別、字符集、可空性和具體範圍分析，不能只數長度就斷言所有條件都充分用於定位。

## Extra 常見值說明什麼？

- **`Using index`**：所需列可由索引提供，具備覆蓋訪問的條件；仍要看掃描量。
- **`Using index condition`**：使用索引條件下推，先檢查索引項，再決定是否讀取行；它不等於完全不用回表。
- **`Using where`**：仍有條件判斷，不能據此斷定沒有使用索引。
- **`Using filesort`**：需要額外排序，名字不代表一定寫磁碟。
- **`Using temporary`**：需要臨時表儲存中間結果，不代表必然使用磁碟，也不自動等於瓶頸。

排序或臨時表是否值得最佳化，要結合實際處理量和耗時；少量結果的排序可能很便宜。

## 怎樣形成排查閉環？

先用慢查詢記錄、呼叫鏈或資料庫監控確認主要成本，再根據計劃提出假設，例如過濾太晚、連線放大、回表多或排序多。然後調整查詢、索引或批次呼叫方式，在代表性資料和相近負載下比較結果正確性、執行耗時與處理量。

`EXPLAIN ANALYZE` 的多迴圈耗時按每次迴圈平均報告，父節點耗時也可能包含子節點，不能簡單把整棵樹的時間全部相加。計劃仍解釋不了所有端到端等待；資料庫鎖等待、連線池排隊、網路和呼叫頻次還需要其他觀測配合。

例如批次日期查詢把 `SQL` 寫在迴圈裡，即使每次都是較好的索引查詢，重複往返的總成本仍可能很高。此時應一起評估批次查詢與結果組裝，而不是隻把 `type` 調到更好看的名字。

## 對應教程

- [電商問數：SQL生成與執行閉環](https://didilili.github.io/ai-agents-from-zero/#/实战项目-电商问数/14-SQL生成与执行闭环)：校驗節點用 `EXPLAIN` 檢查生成 SQL 能否解析；本文進一步解釋返回計劃怎樣用於效能分析，解析成功本身不代表執行高效。

## 參考資料

- 國內：[JavaGuide：MySQL執行計劃分析](https://javaguide.cn/database/mysql/mysql-query-execution-plan.html)：欄位、訪問方式和 `Extra` 的專題說明，用於建立讀計劃的順序，並區分覆蓋與索引下推。
- 國內：[JavaGuide：常見SQL最佳化手段總結](https://javaguide.cn/high-performance/sql-optimization.html)：慢 SQL 定位、批次操作和同條件複測部分，用於把計劃分析連線到實際修改與效果驗證。
- 國內：[小林coding：索引常見面試題](https://xiaolincoding.com/mysql/index/index_interview.html)：執行計劃中掃描方式、實際索引和附加資訊的討論，用於識別索引掃描、範圍訪問與回表成本。
- 國外：[MySQL 8.4：EXPLAIN Output Format](https://dev.mysql.com/doc/refman/8.4/en/explain-output.html)：各列及 `Extra` 的官方定義，用於核對估算行數、連線訪問型別、覆蓋索引和過濾的具體含義。
- 國外：[MySQL 8.4：EXPLAIN Statement](https://dev.mysql.com/doc/refman/8.4/en/explain.html)：計劃格式與 `EXPLAIN ANALYZE` 部分，用於說明最佳化器估算和實際執行資訊的區別，以及迴圈耗時的讀取方式。

---

## [Q-4319] 分庫分表後的跨庫查詢有哪些方案，如何比較效能？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-4319
- **考點聚焦**：路由、並行歸併與讀模型。點查按鍵直接路由，多片聚合並行查後歸併，頻繁跨庫關聯考慮反規範化或分析讀模型；比較掃描量、網路傳輸、尾延遲和資料新鮮度。

## 核心回答

**先看查詢條件能不能縮小要訪問的分片，再決定在哪裡做計算。** 按訂單 ID 分片時，帶完整訂單 ID 的點查可以直達一個分片。後臺如果只按時間、狀態、店鋪篩選，就在可定位的分片上並行查，定位不了時才訪問全部分片。將過濾、投影、區域性排序和可拆分的聚合交給各片，協調層只合並需要的結果。這套方式適合低頻、查詢範圍可約束的後臺檢索。

| 查詢場景                 | 做法                                                                                         | 主要代價                                                   |
| ------------------------ | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| 給定訂單 ID 查詳情       | 用分片鍵和路由規則定位，直接查分片內索引。                                                   | 只佔用一個分片的查詢資源，熱點仍可能集中在單片。           |
| 跨店鋪查最近已支付的訂單 | 限時間窗，各片按索引過濾並返回有序候選，協調層歸併。                                         | 每個請求佔用多個連線和分片資源，完整結果可能要等最慢分片。 |
| 查訂單及其明細           | 訂單與明細按同一訂單 ID 使用相同路由，可在對應分片內關聯。小且少變的字典表也可以複製到各片。 | 共址約束資料分佈。複製字典表增加寫入和同步成本。           |
| 高頻多維檢索或大範圍報表 | 透過變更同步維護檢索索引、查詢寬表或分析庫，按讀取條件建模。                                 | 會有額外儲存和寫入，需監控同步延遲並支援補數、對賬。       |

兩邊的大表已經按不同鍵分片時，先看能否把一側過濾到足夠小。可以先查出一批關聯鍵，再按另一側的路由分組批次查詢。若每次都要跨節點搬大量資料，就要考慮改資料分佈或給該查詢維護專用讀模型。

## 各分片返回什麼

查全域性最近 20 單時，各片按同一規則 `created_at DESC, order_id DESC` 取前 20 條，再做多路歸併取前 20 條。全域性唯一的訂單 ID 可以打破時間相同時的並列。查詢下一頁時，各片都可以用上一頁最後一條的時間和訂單 ID 當遊標。常見的 `OFFSET` 歸併則要各片準備至多 `offset + limit` 條候選，頁越深，掃描和回傳的成本可能越高。結果必須完整時，某片超時要按失敗處理或明確標記結果不完整。

按條件統計訂單總數，各片返回 `COUNT(*)` 後相加即可，前提是每筆訂單隻在統計的分片集合中計一次。計算全域性平均金額，要把各片的 `SUM(amount)` 和 `COUNT(amount)` 分別相加再相除，並保留全為空時的語義。客戶可能在各片都下過單時，各片 `COUNT(DISTINCT customer_id)` 相加會重複計數。

## 怎樣比較效能

先用同樣的引數分佈、資料規模和請求併發跑對照，確認各方案返回相同結果。看實際命中的分片數、每片掃描行數、回傳的行數和位元組數，再對照協調層歸併耗時、最慢分片耗時和端到端 P95/P99。若選了非同步讀模型，還要對照從寫入到查詢可見的時間。以訂單後臺為例，低頻且限定時間的篩選可以先驗證並行歸併能否達標，頻繁查歷史或按多維度排序的場景再考慮建立讀模型。

## 參考資料

- 國內：[美團技術團隊 / 何軾：美團外賣訂單中心的演進](https://tech.meituan.com/2016/09/09/mt-waimai-order-evolution.html)：參考訂單主查詢維度的讀路徑，以及同步到搜尋引擎支援其他維度的實踐。
- 國內：[JavaGuide：讀寫分離和分庫分表詳解](https://javaguide.cn/high-performance/read-and-write-separation-and-library-subtable.html)：參考非分片鍵查詢的讀擴散、跨片分頁和寬表方案。
- 國內：[阿里雲 PolarDB-X：SQL 調優方法與實戰](https://help.aliyun.com/zh/polardb/polardb-for-xscale/sql-tuning-methods-and-practices)：對照分散式過濾、聚合、批次鍵值關聯和廣播小表的執行計劃。
- 國內：[騰訊雲 TDSQL Boundless：EVENTS_STATEMENTS_SUMMARY_BY_DIGEST](https://cloud.tencent.com/document/product/1376/133353)：參考對照時的 SQL 模板層面掃描行數、跨節點執行次數和尾延遲指標。
- 國外：[Apache ShardingSphere：Merger Engine](https://shardingsphere.apache.org/document/current/en/reference/sharding/merge/)：核對有序結果歸併、聚合拆解和深分頁改寫的代價。
- 國外：[Vitess：Execution Plans](https://vitess.io/docs/25.0/concepts/execution-plans/)：核對路由運算元如何縮小執行目的地，以及何時要向所有分片發請求。
- 國外：[MongoDB：Routing with mongos](https://www.mongodb.com/docs/manual/core/sharded-cluster-query-router/)：對照定向查詢與分散聚合的等待開銷，以及全域性跳過行數如何影響片內候選上限。

---

## [Q-0551] B+ 樹適合什麼場景，還有哪些索引實現方案？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0551
- **考點聚焦**：索引組織與訪問模式。B+樹適合按頁持久化、點查與範圍掃描；雜湊偏等值，LSM 偏寫吞吐，倒排適合詞項檢索，按訪問模式取捨。

## 核心回答

**B+ 樹適合既要按鍵定位，又要按鍵的順序進行範圍查詢、排序遍歷的場景，尤其常見於按頁組織、需要持久化的大資料集。** 關聯式資料庫中的普通索引是典型用途。

它的內部節點主要存導航鍵和子節點引用，一個頁可以容納較多分支，讓搜尋路徑通常較短；葉子儲存索引條目，並透過相鄰連結支援有序遍歷。點查可以沿樹定位，範圍查詢則先找到起點，再沿葉子繼續掃描，不需要為每個後續鍵重新從根查起。

其他方案要按需求選：**Hash 更適合等值定位，`LSM` 更側重批次組織寫入與後臺合併，倒排索引適合按詞項找到匹配文件。** 沒有一種結構在所有工作負載下都最好。

## B+ 樹為什麼適合資料庫？

資料庫讀寫通常以頁為單位，索引不能只比較記憶體中一次比較的複雜度。相較於二叉樹，B+ 樹每個內部頁可以導航到更多子頁，同樣規模下通常需要經過更少層級。

不過，**樹高不等於每次查詢實際發生的磁碟 I/O 次數**：根頁、內部頁或葉子頁可能已在快取中，回表、預讀和結果規模也會影響成本。葉子有序相鄰也不等於物理檔案中必然連續存放。

以 `InnoDB` 為例，聚簇索引的葉子儲存行記錄，二級索引的葉子儲存二級鍵和主鍵等資訊；未覆蓋的查詢還可能需要回表。因此“用了 B+ 樹索引”不代表一定快。範圍很大、回表很多或要跳過大量深分頁記錄時，仍可能開銷很高。

寫入也不是免費的：維護有序頁可能涉及頁分裂、合併和日誌等成本。索引越多、鍵越寬，通常越需要關注寫入與儲存代價。

## 其他結構各適合什麼？

- **Hash 索引**：透過雜湊值定位桶，再判斷鍵是否匹配，適合大量等值查詢。它不保留鍵的順序，不能僅靠這套結構高效完成“價格從低到高”或“某個時間區間”的遍歷；還要處理衝突、容量與空間開銷。不能把平均查詢較快理解成任何場景都比 B+ 樹快。
- **`B 树`、平衡二叉樹等有序結構**：同樣可以支援有序訪問。`B 树`可以在內部節點儲存記錄或記錄引用，B+ 樹則把相應資料條目集中在葉子，便於統一的葉子掃描。平衡二叉樹適合不少記憶體有序集合，不能只因為高度更大就說它沒有用途；是否合適取決於記憶體佈局、頁結構和負載。
- **`LSM` 類儲存組織**：以 `RocksDB` 為例，寫入先緩衝到記憶體，並可透過 `WAL` 記錄，再刷成有序 `SST` 檔案，後臺持續合併。它把較多寫入組織為批次輸出，但需要承擔合併引起的寫放大、多個資料來源的讀取與空間取捨，合併跟不上時還可能阻塞寫入。**`LSM` 也支援範圍掃描**，只是需要合併多個有序來源，不能說它只能點查或寫入必然更快。
- **倒排索引**：組織“詞項→包含該詞項的文件列表”，例如搜尋“藍芽耳機”時先取得相關詞項的候選，再進行交併、過濾和排序。適合全文檢索或按標籤找物件；分詞、詞項匹配和相關性語義，與數值區間、原字串完全相等並不是同一問題。

這些概念不完全在同一層：`LSM` 涉及整體儲存組織，倒排描述詞項到文件的對映，內部還可以使用雜湊、有序結構等。不能認為選了倒排就一定排除了樹結構，也不能據此認為 `InnoDB` 普通索引可以直接配置成 `RocksDB` 的 `LSM`。

## 用業務需求說明取捨

查某使用者最近一段時間的訂單，並按建立時間返回，可以優先考慮與過濾、排序匹配的 B+ 樹聯合索引；它能否減少掃描，還要看索引列順序、查詢條件與需要返回的欄位。

按商品描述搜尋“降噪耳機”，則更適合評估倒排檢索；大規模鍵值寫入場景可以進一步評估 `LSM` 引擎的讀寫比例、合併資源和延遲要求。它們是參考選型場景，最終仍應結合真實資料分佈和執行結果驗證。

## 對應教程

- [電商問數第 5 章：Qdrant 與 ES 快速入門與接入](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/%E5%AE%9E%E6%88%98%E9%A1%B9%E7%9B%AE-%E7%94%B5%E5%95%86%E9%97%AE%E6%95%B0/5-Qdrant%E4%B8%8EES%E5%BF%AB%E9%80%9F%E5%85%A5%E9%97%A8%E4%B8%8E%E6%8E%A5%E5%85%A5.md)：§2.4 用 text 與 keyword 的差異說明分詞檢索和整體值匹配，適合對照理解“按什麼方式訪問資料”為什麼決定索引設計；本題另外展開 B+ 樹、Hash 與 LSM 的取捨。

## 參考資料

- 國內：[JavaGuide：MySQL 索引詳解](https://javaguide.cn/database/mysql/mysql-index.html)：採用 B+ 樹、聚簇/二級索引與覆蓋索引部分，說明樹結構怎樣服務點查與範圍訪問，以及二級索引為什麼可能額外回表。
- 國內：[小林coding：為什麼 MySQL 採用 B+ 樹作為索引](https://xiaolincoding.com/mysql/index/why_index_chose_bpuls_tree.html)：採用內部節點分支與葉子範圍遍歷的解釋，說明 B+ 樹適合頁式儲存的原因，並用時間區間訪問理解其有序性。
- 國內：[美團技術團隊：廣告實時索引的設計與實現](https://tech.meituan.com/2018/05/11/adp-rtidx-ls.html)：採用詞項、文件列表與布林檢索部分，解釋倒排索引解決的訪問需求，以及倒排對映內部也能組合雜湊等結構。
- 國外：[MySQL 8.4：Comparison of B-Tree and Hash Indexes](https://dev.mysql.com/doc/refman/8.4/en/index-btree-hash.html)：採用等值、範圍、排序和完整鍵匹配的比較，說明有序索引與 Hash 索引在查詢能力上的差別。
- 國外：[RocksDB：RocksDB Overview](https://github.com/facebook/rocksdb/wiki/RocksDB-Overview)：採用 Memtable、SST、迭代器和 Compaction 部分，解釋 LSM 的寫入組織、範圍掃描能力，以及合併對讀寫和空間的影響。

---

## [Q-2541] MySQL 有哪些儲存引擎？

- **難度**：基礎 ｜ **題型**：概念解釋 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2541
- **考點聚焦**：事務、鎖與儲存引擎適配。InnoDB支援事務、行鎖與崩潰恢復，MyISAM不支援事務且以表鎖為主；結合專案版本與讀寫需求解釋為何選引擎。

## 核心回答

**MySQL 可以按表選擇儲存引擎。通常用 `InnoDB` 做業務表，因為它支援事務、併發更新和崩潰恢復。** `MyISAM` 多見於遺留系統，主要使用表級鎖且不支援事務回滾。其他引擎解決更具體的問題，例如 `MEMORY` 儲存可重建的記憶體資料，`CSV` 把行儲存成文字，`ARCHIVE` 用來壓縮儲存少查詢的歷史記錄。

面試選型時，我會先問資料能否丟失、要不要把幾步寫入一起回滾、讀寫併發如何，再看引擎是否對當前例項可用。MySQL 8.4 的通用預設是 `InnoDB`，已有表的引擎要以表定義為準。

## 按用途瞭解幾種引擎

| 引擎      | 典型用途                                         | 主要約束                                                                                         |
| --------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| `InnoDB`  | 訂單、庫存、賬戶等需要可靠事務和併發讀寫的業務表 | 佔用緩衝池和日誌空間，仍需設計索引與事務邊界                                                     |
| `MyISAM`  | 遺留表相容或有專門要求的老系統                   | 缺少事務回滾和 InnoDB 式崩潰恢復，併發寫容易受表鎖影響                                           |
| `MEMORY`  | 少量可重建的中間結果和臨時查詢表                 | 伺服器重啟後表定義仍在，行資料會丟失。用存放在記憶體中的雜湊索引適合等值查詢，但還要考慮表鎖和容量 |
| `CSV`     | 與讀取分隔文字的外部工具交換少量資料             | 不支援索引，頻繁查詢或更新的業務表通常不選                                                       |
| `ARCHIVE` | 儲存追加寫入、較少讀取的歷史資料                 | 適合壓縮儲存，更新、刪除和索引能力受限，按條件頻繁定位的業務通常不選                             |
| `NDB`     | 執行在 MySQL NDB Cluster 中的分散式場景          | 需要相應叢集發行版和部署配置，普通例項未必提供                                                   |

`MEMORY` 是顯式選擇的一種表引擎。執行計劃中出現內部臨時表時，內部表的實際引擎由伺服器版本和配置決定。

## 怎麼知道當前例項和表實際使用什麼？

```sql
SHOW ENGINES;
SHOW CREATE TABLE orders;
```

第一條看當前例項支援哪些引擎及哪個是預設，第二條看 `orders` 實際的 `ENGINE`。例如建立時省略 `ENGINE` 的新訂單表一般會使用預設引擎，舊系統遷移過來的訂單表則應先核對表定義。雲託管服務也可能禁用一些引擎或提供專用擴充套件，最終按例項的實際支援能力判斷。

## 常見追問

**同一個事務裡同時寫 InnoDB 和 MyISAM，會一起回滾嗎？** MyISAM 表上的修改不會因事務回滾而撤銷。像扣庫存和寫訂單這樣的組合操作，必須確認兩張表的實際引擎都提供所需事務能力，並把相關修改放在同一事務邊界內。

## 參考資料

- 國內：[小林 coding：MySQL 面試題](https://xiaolincoding.com/interview/mysql.html)：參考儲存引擎小節對 InnoDB、MyISAM 和 MEMORY 的用途比較，說明核心選型條件。
- 國內：[JavaGuide：MySQL 常見面試題總結（上）](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/mysql-questions-01.md)：使用可插拔架構和預設引擎的說明，解釋伺服器預設與具體表定義的區別。
- 國內：[Coding 101：InnoDB](https://coding101.linsama.com/docs/basic-knowledge/database/storage/innodb/)：借鑑 MyISAM 無法回滾的對照，用於解釋混用引擎時的事務邊界。
- 國內：[騰訊雲：資料庫儲存引擎](https://www.tencentcloud.com/zh/document/product/236/9535)：參考託管服務對引擎的支援區別，用來說明必須檢視例項能力。
- 國外：[MySQL 8.4：Alternative Storage Engines](https://dev.mysql.com/doc/refman/8.4/en/storage-engines.html)：核對按表選引擎及 CSV、ARCHIVE、NDB 的用途。
- 國外：[MySQL 8.4：The MEMORY Storage Engine](https://dev.mysql.com/doc/refman/8.4/en/memory-storage-engine.html)：核對 MEMORY 的行資料隨重啟丟失、表定義保留、索引和鎖特性。
- 國外：[MySQL 8.4：SHOW ENGINES Statement](https://dev.mysql.com/doc/refman/8.4/en/show-engines.html)：核對檢查引擎支援狀態和預設項的命令。

---

## [Q-0643] MySQL 事務如何工作，ACID 特性如何保證？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0643
- **考點聚焦**：回滾、恢復與併發隔離。undo 支援回滾和版本，redo 支援持久恢復，鎖與 MVCC 管併發，約束守業務合法性；保證還受日誌配置影響。
- **別名關鍵詞**：Q-1003

## 核心回答

以 `MySQL` 8.4 的 `InnoDB` 普通持久表為例，事務把一組操作放進同一個提交或回滾邊界，再由 **`undo`、`redo`、`MVCC`、鎖和約束共同支撐 `ACID`**。

預設 `autocommit=1`，普通 `SQL` 語句各自構成一個事務。需要“扣庫存和寫訂單一起成功”時，應顯式開啟事務，全部成功後 `COMMIT`，失敗則 `ROLLBACK`。

- **原子性 A**：事務內的修改作為一個整體提交，回滾時撤銷未提交的修改。`InnoDB` 透過 `undo` 記錄回滾所需的資訊；崩潰恢復時也要處理未完成事務，避免留下半個事務的結果。
- **一致性 C**：事務應讓資料從滿足約束和業務規則的狀態，變成另一個滿足規則的狀態。唯一鍵、外來鍵等約束由資料庫檢查，“庫存不能超賣”等規則還需要應用寫對 `SQL`、判斷執行結果，並選擇合適的併發控制。
- **隔離性 I**：控制併發事務之間能看到什麼、哪些操作需要互相等待。`InnoDB` 透過 `MVCC` 提供一致性讀，透過鎖協調加鎖讀和寫操作，具體行為取決於隔離級別。
- **永續性 D**：事務成功提交後，即使程序崩潰，也應能恢復其結果。核心是 `redo` 與預寫日誌原則：相關日誌先持久化，資料頁可以稍後刷盤，重啟時根據日誌恢復。

所以不能把 `ACID` 全歸給 `redo`，也不能說“開了事務就天然滿足所有業務規則”。事務邊界、`SQL` 邏輯、隔離方式和持久化配置都要配合。

## 進一步解釋

### 一次更新中，日誌和資料頁怎樣配合？

更新通常先作用於 `Buffer Pool` 中的資料頁，形成髒頁，同時生成相應的 `undo` 和 `redo` 資訊。`undo` 支援撤銷，也為 `MVCC` 提供歷史版本；`redo` 支援崩潰後的重做。它們的職責不同，`undo` 也不是把原 `SQL` 換個方向再執行一遍。

提交不需要把本事務涉及的所有髒頁立刻寫回資料檔案。採用持久化提交策略時，先保證恢復所需的日誌落盤，再向客戶端確認；之後後臺逐步刷髒頁。崩潰恢復既要恢復尚未寫入資料檔案的修改，也要處理未提交事務，不能簡單理解成“`redo` 中只會有已提交事務”。

開啟 `binlog` 時，還要協調 `InnoDB` 事務與 `binlog` 的提交結果，供崩潰恢復和複製使用。`MySQL` 的內部兩階段提交處理的是這兩者的協同，並不會自動把 `Redis`、`HTTP` 呼叫或其他資料庫也納入同一個本地事務。

### 隔離為什麼同時需要 MVCC 和鎖？

在 `READ COMMITTED` 下，普通一致性讀每次使用新的快照；在預設的 `REPEATABLE READ` 下，同一事務的普通一致性讀通常沿用第一次這類讀取建立的快照。不能把快照建立時間一概說成執行 `BEGIN` 的那一刻。

`SELECT ... FOR UPDATE` 和更新語句採用加鎖規則，不能套用普通快照讀的全部結論。它們可能等待衝突事務結束；鎖的範圍還受索引、查詢條件和隔離級別影響。`MVCC` 減少了普通讀與寫之間的阻塞，並沒有消除所有併發衝突。

### 用下單說明事務邊界

一個參考流程是：開啟事務，按“庫存足夠”的條件扣減庫存，檢查影響行數，成功後寫入訂單，最後提交。扣減失敗則結束流程；訂單寫入失敗則回滾前面的扣減。條件更新及結果判斷負責業務正確性，事務負責這組資料庫修改一起提交或撤銷。

資料庫報錯時，要區分“當前語句失敗”和“整個事務已經回滾”。不同錯誤的處理方式不同，應用不能捕獲異常後不作判斷就繼續提交。部分 `DDL` 還會隱式提交，也不能隨意夾進上述業務事務。

## 常見追問

**怎樣配置才能儘量保住已確認提交的資料？**

對需要持久化提交的 `InnoDB` 業務，通常使用 `innodb_flush_log_at_trx_commit=1`；啟用 `binlog` 時配合 `sync_binlog=1`。放寬刷盤策略可能丟失已確認提交的近期事務，損失視窗也不應機械寫成“最多一秒”。這些保證仍以作業系統和儲存正確兌現刷盤為前提，不能替代備份及容災。

**為什麼事務都成功了，庫存仍可能不對？**

事務可以原子地提交一段寫錯的業務邏輯。例如先普通查詢庫存，再無條件按舊值覆蓋，即使兩步都在事務中，也可能產生併發問題。應把業務條件放進更新語句，或採用合適的鎖、版本校驗等方式，而不是隻依賴 `BEGIN` 和 `COMMIT`。

## 參考資料

- 國內：[JavaGuide：MySQL 常見面試題](https://javaguide.cn/database/mysql/mysql-questions-01.html)：事務與轉賬部分用於說明多條操作的提交邊界，以及 ACID 四項性質分別約束什麼。
- 國內：[JavaGuide：MySQL 日誌詳解](https://javaguide.cn/database/mysql/mysql-logs.html)：採用 redo、undo、binlog 和兩階段提交各節，串起回滾、崩潰恢復與提交協同；刷盤條件以 MySQL 8.4 官方說明為準。
- 國內：[小林 coding：事務隔離級別是怎麼實現的？](https://xiaolincoding.com/mysql/transaction/mvcc.html)：採用 ACID、併發讀寫問題及多版本讀取的解釋，說明隔離與業務一致性各自解決的問題。
- 國外：[MySQL 8.4：InnoDB and the ACID Model](https://dev.mysql.com/doc/refman/8.4/en/mysql-acid.html)：核對事務、隔離、崩潰恢復與持久化配置共同參與 ACID，以及可靠性取決於軟硬體條件。
- 國外：[MySQL 8.4：autocommit, Commit, and Rollback](https://dev.mysql.com/doc/refman/8.4/en/innodb-autocommit-commit-rollback.html)：依據預設自動提交、顯式多語句事務、錯誤處理和隱式提交規則，解釋正文中事務的開始、結束及異常後的處理邊界。

---

## [Q-2003] 你瞭解哪些資料庫索引？

- **難度**：進階 ｜ **題型**：概念解釋 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2003
- **考點聚焦**：索引訪問模式與維護成本。索引按約束、組合和結構分類，B+樹範圍、雜湊等值、倒排詞項；收益是少掃描，代價是空間和寫維護。

## 核心回答

索引是資料庫為定位資料、縮小候選範圍而維護的檢索結構。它可以加快過濾、連線、排序等操作，也可以承載唯一性約束，但需要額外空間和寫入維護成本。

我會按不同維度介紹，而不是把所有名字當成互斥的型別。以 `MySQL` 8.4/`InnoDB` 為主：

- **按約束和用途**：主鍵索引用於唯一、非空地標識記錄；唯一索引約束某個鍵或組合鍵不能重複；普通索引不附加唯一性要求。主鍵和唯一索引都可以由多列組成。
- **按鍵包含的列數**：單列索引、聯合索引。聯合索引按定義的列順序組織組合鍵，不等於給每一列分別建索引。
- **按行資料的組織方式**：聚簇索引、二級索引。`InnoDB` 的聚簇索引葉子儲存行資料，二級索引記錄包含索引列和主鍵值，必要時再根據主鍵回表。這個關係不能直接套給所有資料庫。
- **按檢索結構或訪問需求**：`B-tree`/`B+ 树`適合有序資料的等值、範圍與排序訪問；`Hash` 主要支援等值查詢；全文索引服務文字檢索，常採用倒排結構；空間索引服務幾何物件等空間查詢。支援哪些結構，需要看資料庫和儲存引擎。

這些維度可以疊加：一個索引可以同時是“聯合、唯一、`B+ 树`、二級索引”。**覆蓋索引**則是相對於具體查詢而言：查詢需要的資料都能由索引提供，並不是又一種獨立的樹結構。

## 進一步解釋

### 用一個表說明分類如何組合

以 K 線表為參考例子：假設每個品種、週期和開盤時間的組合只能有一條記錄，這三列均非空；表另有 `id` 主鍵。可以考慮在 `(symbol, period, open_time)` 上建立聯合唯一索引。

它同時具備幾種身份：三列組成，所以是聯合索引；用於限制重複，所以是唯一索引；在 `InnoDB` 中採用 `B+ 树`組織；由於聚簇索引已由 `id` 主鍵承擔，它又是二級索引。

對於“某個品種、某個週期，在一個時間範圍內的記錄”，這個列順序有利於先縮小品種和週期，再定位時間範圍。如果查詢只需要這些鍵列和 `id`，也具備由該索引覆蓋的條件；如果還讀取未包含的價格欄位，則通常需要回表。實際是否採用該索引，還要看資料分佈與執行計劃。

這只是解釋索引設計的假設例子，業務上是否允許多來源、修訂版本等，還會影響唯一鍵的組成。

### 其他資料庫也只有這幾種嗎？

不是。例如 `PostgreSQL` 18 提供 `B-tree`、`Hash`、`GiST`、`SP-GiST`、`GIN`、`BRIN` 等訪問方法。`GIN` 是倒排索引，可用於陣列等包含多個成員的值；`BRIN` 儲存連續資料塊範圍的摘要，適合欄位值與物理儲存順序有較強相關性的場景。

這說明“我知道哪些索引”還應能回答它適合什麼條件，而不只是報名稱。`MySQL` `InnoDB` 的普通索引不能直接按使用者定義成 `HASH`；其內部的自適應雜湊機制也不是另建一種業務表索引的等價選項。

## 常見追問

**字首索引、函式索引和覆蓋索引有什麼不同？**

字首索引只取字串的一部分作為鍵；函式或表示式索引按計算結果建立鍵；覆蓋索引描述現有索引與某條查詢所需資料之間的關係。它們回答的是不同問題，是否支援及具體限制也取決於資料庫版本。

**索引是不是越多越好？**

不是。每個索引都佔空間，相關插入、刪除和更新還要維護索引。設計時應從高頻查詢的過濾、連線、排序和唯一性要求出發，再檢查執行計劃與實際開銷。即使使用了索引，也可能掃描大量索引項或頻繁回表。

**聯合索引是否要求 `WHERE` 中也按相同順序寫條件？**

不要求普通等值條件在 `SQL` 文字中照抄索引列順序。重要的是索引鍵的排列、查詢條件能構成怎樣的定位範圍，以及最佳化器選擇什麼訪問路徑。

## 對應教程

- [電商問數：Qdrant 與 ES 快速入門與接入，§2.4 text 和 keyword 區別](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/%E5%AE%9E%E6%88%98%E9%A1%B9%E7%9B%AE-%E7%94%B5%E5%95%86%E9%97%AE%E6%95%B0/5-Qdrant%E4%B8%8EES%E5%BF%AB%E9%80%9F%E5%85%A5%E9%97%A8%E4%B8%8E%E6%8E%A5%E5%85%A5.md)：用欄位真實值與結構化標識的例子，說明全文檢索與精確匹配為何需要不同的索引處理方式，適合補充理解檢索需求與結構的關係。

## 參考資料

- 國內：[JavaGuide：MySQL 索引詳解](https://javaguide.cn/database/mysql/mysql-index.html)：採用索引作用、分類、聚簇與二級索引以及覆蓋查詢部分，把約束、列數、儲存組織和查詢覆蓋關係分開解釋。
- 國內：[三分惡、沉默王二：面渣逆襲 MySQL 篇](https://javabetter.cn/sidebar/sanfene/mysql.html)：採用索引分類、主鍵與唯一鍵、複合唯一鍵部分，說明一個索引怎樣同時具有多種屬性。
- 國內：[美團技術團隊：MySQL 索引原理及慢查詢最佳化](https://tech.meituan.com/2014/06/30/mysql-index.html)：採用聯合索引和綜合查詢負載的案例，解釋為什麼不能為每個條件機械地各建一個索引，以及列順序為何應由查詢需求決定。
- 國外：[MySQL 8.4：CREATE INDEX](https://dev.mysql.com/doc/refman/8.4/en/create-index.html)：核對不同引擎允許的索引結構，以及普通、唯一、全文與空間索引的區別，避免把所有結構都套給 InnoDB。
- 國外：[PostgreSQL 18：Index Types](https://www.postgresql.org/docs/18/indexes-types.html)：採用 B-tree、Hash、GIN 和 BRIN 的適用條件，補充 MySQL 以外資料庫訪問方法的實際差異。

---

## [Q-3245] 有哪些資料庫最佳化方法？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3245
- **考點聚焦**：資料訪問、資源與容量瓶頸。先區分SQL、連線、鎖、磁碟或容量瓶頸，再改查詢與索引、資源和配置；複製、快取或分片用於確有規模需求時，同時評估一致性成本。

## 核心回答

先選明確的業務指標，比如峰值下的寫入 p99、讀吞吐或磁碟容量，再找對應瓶頸。慢在掃描和排序就改查詢和索引，慢在連線或鎖等待就處理併發與事務。若 CPU、緩衝池或磁碟持續飽和，應降低單次操作消耗或增加相應資源。在單庫資源到達邊界後，再考慮讀副本、快取或分片，並驗證讀到舊資料、遷移和恢復的代價。

## 從證據怎樣選措施？

| 看到的訊號                                       | 最佳化方向                                                                           | 複測要點                                       |
| ------------------------------------------------ | ---------------------------------------------------------------------------------- | ---------------------------------------------- |
| 掃描行數高，返回行少，範圍和排序不能高效利用索引 | 收緊讀取範圍，檢查聯合索引列序和統計資訊，減少大分頁的掃描                         | 結果一致，實際掃描和 p99 下降，同時看寫開銷    |
| 取連線慢，拿到連線後執行快                       | 排查連線洩漏、慢事務和池配置，限制應用在資料庫中的總併發                           | 池等待下降，資料庫負載與超時沒有繼續上升       |
| 掃描量穩定，阻塞事務時間增長                     | 縮短事務、讓資源訪問順序一致，避免持鎖時等待遠端操作                               | 驅動真實併發複測鎖等待、失敗率和寫入正確性     |
| I/O 等待上升，物理讀取或日誌寫入明顯增加         | 區分讀資料頁、日誌刷盤、臨時檔案或備份競爭。調整批次大小、併發、快取容量或磁碟規格 | 同時測 IOPS、寫入延遲和永續性指標              |
| 請求本身已合理，容量隨整體負載到頂               | 讀多時評估副本或熱點快取。寫容量長期不足時評估分片鍵、熱點及跨分片訪問             | 測讀寫路由、複製延遲、舊值可接受範圍和遷移恢復 |

用 MySQL 8.4 舉例，可以結合代表性引數和執行計劃分析語句；鎖問題則從 `Performance Schema` 的 `data_lock_waits` 找等待者與阻塞者。先分清應用連線池等待與資料庫內的等待，避免把兩段時間都算成 SQL 執行成本。

## 為什麼縮短事務有時比加索引有效？

假設一條按主鍵更新訂單狀態的操作總耗時 190 毫秒。取連線用了 5 毫秒，資料庫語句用了 180 毫秒，剩下 5 毫秒是應用其他處理。資料庫這次語句耗時中約 165 毫秒在等待資料鎖。此時新增查詢索引很難縮短已經發生的鎖等待。

找到持鎖事務後，若其中有不需要在資料庫鎖內執行的通知呼叫，可以先在事務內可靠記錄待傳送事件，提交後再由非同步消費者傳送，仍保留業務一致性需求。按同一負載回放，驗證等待時間、事務結果和通知是否重複。若只把等待壓到 30 毫秒、其他耗時保持不變，示例中的總耗時估算為 55 毫秒。這個數字是拆分演示，整組尾延遲要在端到端重新測量。

## 怎樣確認方案值得上線？

固定資料規模、讀寫比例、熱點分佈和測試版本，再對比業務吞吐、延遲和失敗率。結構調整還要將寫入開銷、索引體積、複製延遲和恢復成本放進對照。允許非同步讀副本時要定義能容忍的陳舊時間，關鍵寫後讀可按業務要求走主庫。若分片後常見查詢會跨多個分片，還要把路由、聚合和再平衡算到收益裡。

## 參考資料

- 國內：[美團技術團隊：MySQL 自治平臺建設的核心原理及實踐（下）](https://tech.meituan.com/2023/07/06/meituan-MySQL-Autonomous-Platform-02.html)：參考按執行和等待拆分耗時，再區分鎖、I/O 等成因。
- 國內：[阿里雲 RDS：解決 MySQL SQL 執行變慢](https://help.aliyun.com/zh/rds/apsaradb-rds-for-mysql/handle-the-issue-that-sql-statements-are-executed-on-an-apsaradb-rds-for-mysql-instance-at-low-speeds)：參考掃描量有變化與基本不變時的不同排查路徑。
- 國內：[美團技術團隊：資料庫容量評估系統](https://tech.meituan.com/2025/10/17/Database-Capacity-Evaluation-System.html)：參考保持事務結構和貼近實際負載的隔離回放。
- 國內：[青雲：資料庫效能](https://docsv4.qingcloud.com/user_guide/database/mysql/faq/performance/)：參考區分活躍連線、慢查詢和讀寫負載，配置引數按具體資料庫版本確認。
- 國外：[MySQL 8.4：Optimization](https://docs.oracle.com/cd/E17952_01/mysql-8.4-en/optimization.html)：依據語句、索引、記憶體和磁碟的不同最佳化層次組織措施。
- 國外：[MySQL 8.4：The data_lock_waits Table](https://docs.oracle.com/cd/E17952_01/mysql-8.4-en/performance-schema-data-lock-waits-table.html)：核對資料鎖等待與實際持鎖者的對應證據。

---

## [Q-3355] 介紹 MySQL 的架構。

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3355
- **考點聚焦**：SQL 服務層與儲存引擎。MySQL服務層處理連線、解析、最佳化與執行，儲存引擎負責資料頁、索引和事務等；用SELECT及一次更新串起快取、日誌和儲存互動。

## 核心回答

MySQL 可以分成 **Server 層和可插拔的儲存引擎層**。Server 層負責管理連線和許可權，解析 SQL、選擇執行計劃、執行計劃並返回結果。執行過程中需要訪問表時，Server 層透過引擎介面讀寫。儲存引擎處理具體的索引和資料頁，各引擎可提供不同的事務、鎖和恢復能力。MySQL 8.4 預設使用 InnoDB。

## 一次 SELECT 和一次 UPDATE 怎樣經過這兩層？

用 `SELECT balance FROM account WHERE id = 7` 舉例。Server 層解析 SQL、解析表名與列名，最佳化器決定如何訪問 `account`，比如選擇主鍵索引。執行器透過引擎介面讀取記錄。對 InnoDB 來說，索引頁在 Buffer Pool 中時可以直接訪問，需要的頁不在記憶體時，才載入到 Buffer Pool。MySQL 8.0 移除的是儲存 SQL 查詢結果的查詢快取，InnoDB 仍然使用 Buffer Pool 快取資料頁和索引頁。

如果改為 `UPDATE account SET balance = 120 WHERE id = 7`，Server 層同樣負責解析、計劃和呼叫引擎。InnoDB 找到記錄，加上所需的鎖，修改記憶體頁，並記錄 undo 和 redo。undo 支援回滾及多版本讀取，redo 支援崩潰後恢復頁的變更。變更後的頁可以稍後刷盤。啟用 binlog 時，Server 層也會記錄用於複製和恢復的變更事件，提交時協調 binlog 和 InnoDB 的事務狀態。

## 用同一 Server 驗證兩種引擎的差別

在 MySQL 8.4 的測試庫中，用同一個連線執行下面的語句。兩張臨時表結構相同，連線關閉後自動刪除。

```sql
CREATE TEMPORARY TABLE account_innodb (
    id INT PRIMARY KEY, balance INT NOT NULL
) ENGINE = InnoDB;

CREATE TEMPORARY TABLE account_myisam (
    id INT PRIMARY KEY, balance INT NOT NULL
) ENGINE = MyISAM;

INSERT INTO account_innodb VALUES (7, 100);
INSERT INTO account_myisam VALUES (7, 100);

EXPLAIN FORMAT=TRADITIONAL
SELECT balance FROM account_innodb WHERE id = 7;

START TRANSACTION;
UPDATE account_innodb SET balance = 120 WHERE id = 7;
UPDATE account_myisam SET balance = 120 WHERE id = 7;
ROLLBACK;
SHOW WARNINGS;

SELECT i.balance AS innodb_balance, m.balance AS myisam_balance
FROM account_innodb AS i
JOIN account_myisam AS m ON i.id = m.id;
```

`EXPLAIN` 中 `key` 為 `PRIMARY`。`ROLLBACK` 發出警告 1196，說明有非事務表無法回滾。最後 InnoDB 表裡的餘額是 `100`，MyISAM 表裡仍是 `120`。同一個 Server 能執行兩張表的 SQL，事務回滾的能力由對應儲存引擎提供。

## 參考資料

- 國內：[小林 coding：執行一條 SELECT 語句期間發生了什麼](https://www.xiaolincoding.com/mysql/base/how_select.html)：採用 Server 各元件的分工、主鍵查詢與 MySQL 8.0 刪除查詢快取的說明。
- 國內：[騰訊雲開發者社群：聊聊 MySQL 五大核心模組](https://developer.cloud.tencent.com/article/2608467?from=15425&frompage=seopage)：採用 InnoDB 資料頁、Buffer Pool 和髒頁的關係。
- 國內：[LumaDB：MySQL 內部兩階段提交機制深度解析](https://zihua.cloud/posts/mysql-internal-2pc-unified/)：採用更新路徑、undo 和 redo 的用途以及 Server binlog 參與協調的說明。
- 國內：[阿里雲開發者社群：MySQL Group Commit](https://developer.aliyun.com/article/618471)：採用開啟 binlog 時引擎和 Server 協調事務提交的解釋。
- 國外：[MySQL 8.4 Reference Manual：Overview of MySQL Storage Engine Architecture](https://dev.mysql.com/doc/refman/8.4/en/pluggable-storage-overview.html)：核對 Server 公用功能與可插拔儲存引擎的分層。
- 國外：[MySQL 8.4 Reference Manual：Buffer Pool](https://dev.mysql.com/doc/refman/8.4/en/innodb-buffer-pool.html)：核對 InnoDB 快取資料頁、索引頁的職責。
- 國外：[MySQL 8.4 Reference Manual：Alternative Storage Engines](https://dev.mysql.com/doc/refman/8.4/en/storage-engines.html)：核對預設 InnoDB、兩種引擎事務能力與同一例項多引擎支援。

---

## [Q-16546] MySQL 不同隔離級別下何時使用記錄鎖、間隙鎖或 Next-Key Lock？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-16546
- **考點聚焦**：隔離級別與實際鎖範圍。結合 InnoDB 的訪問索引、等值或範圍條件解釋鎖定記錄和間隙，區分快照讀與鎖定讀，透過併發語句驗證行為。

## 核心回答

以 `MySQL InnoDB` 為例，要先看語句是否需要鎖，再看它實際掃描哪個索引。**記錄鎖鎖住已有索引項，間隙鎖限制向索引項之間插入，`Next-Key Lock` 同時保護一條索引記錄和它前面的間隙。** `RR` 下，鎖定讀使用完整唯一鍵等值命中已有記錄時，通常只鎖記錄。沒有命中時，可以鎖住該值所在的間隙。非唯一索引等值查詢和範圍掃描通常需要保護掃描到的區間。`RC` 的普通搜尋和索引掃描通常只用記錄鎖，外來鍵約束和重複鍵檢查仍可能使用間隙鎖。

## 同一個主鍵索引在 RR 和 RC 下的實際表現

在 `MySQL 8.4.11` 本地例項中，準備一張 `InnoDB` 表，主鍵為 `id`，初始資料只有 `10、20、30`。每一輪事務 A 都先在指定隔離級別執行 `SELECT id FROM items WHERE 条件 FOR UPDATE`，暫不提交。事務 B 再嘗試插入 `id=15`。下表列出 A 在主鍵上的實際資料鎖。

| 事務 A                       | A 持有的資料鎖                                     | B 插入 15 |
| ---------------------------- | -------------------------------------------------- | --------- |
| `RR`，`id = 20`              | 20 的記錄鎖                                        | 成功      |
| `RR`，`id = 15`              | 以 20 為右邊界的間隙鎖，保護區間 `(10, 20)`        | 等待      |
| `RC`，`id = 15`              | 無記錄或間隙資料鎖                                 | 成功      |
| `RR`，`id BETWEEN 10 AND 20` | 10 的記錄鎖，20 的 `Next-Key Lock` 覆蓋 `(10, 20]` | 等待      |
| `RC`，`id BETWEEN 10 AND 20` | 10 和 20 各一把記錄鎖                              | 成功      |

精確查詢一個不存在的鍵，可以返回零行，同時禁止別的事務在這段間隙插入。範圍查詢拿到 10 和 20 兩條記錄時，`RR` 同時保護兩條記錄之間的插入位置，`RC` 則只鎖住這兩個已有值。普通 `SELECT` 在 `RC` 和 `RR` 下通常是基於 `MVCC` 的一致性讀，這些鎖定讀例子裡的行級鎖來自 `FOR UPDATE`。

## 遇到線上鎖等待，怎樣判斷到底鎖住了什麼？

先用 `EXPLAIN` 確認實際使用的索引和掃描路徑，再查 `performance_schema.data_locks` 的 `INDEX_NAME`、`LOCK_MODE` 和 `LOCK_DATA`，必要時用 `data_lock_waits` 找阻塞方。上面的實驗中，同樣是 `LOCK_DATA=20`，`X,REC_NOT_GAP` 只鎖這個索引項，`X,GAP` 鎖其前方的間隙，範圍掃描得到的 `X` 同時保護該記錄和前方間隙。

多列唯一索引只匹配字首時，仍可能命中多條記錄並擴大鎖範圍。若走二級索引做排他鎖定讀，`InnoDB` 還可能鎖住對應的聚簇索引記錄。實際鎖邊界由索引順序和掃描路徑決定，遇到插入等待時要把這兩者與具體鎖記錄對上。

## 參考資料

- 國內：[小林 coding：MySQL 是怎麼加鎖的？](https://www.xiaolincoding.com/mysql/lock/how_to_lock.html)：參考唯一鍵命中、未命中及範圍掃描實驗，分別驗證三種鎖的實際區間。
- 國內：[JavaGuide：MySQL 事務隔離級別詳解](https://javaguide.cn/database/mysql/transaction-isolation-level.html)：參考一致性讀與鎖定訪問的區分，以及兩會話復現的方式。
- 國內：[騰訊雲開發者社群：MySQL 死鎖系列之常見加鎖場景分析](https://cloud.tencent.com/developer/article/1634639)：參考二級索引掃描同時涉及對應主鍵記錄的例子。
- 國內：[wgrape：MySQL 鎖全景速查手冊](https://wgrape.github.io/visuals/database-system/mysql/locks/mysql-locks-cheatsheet.html)：參考執行計劃、當前持鎖和等待關係的對照，組織線上排查步驟。
- 國外：[Oracle：MySQL 8.4 InnoDB Locking](https://docs.oracle.com/cd/E17952_01/mysql-8.4-en/innodb-locking.html)：核對索引記錄、前置間隙、臨鍵區間和 `RC` 的外來鍵及重複鍵例外。
- 國外：[Oracle：MySQL 8.4 Transaction Isolation Levels](https://docs.oracle.com/cd/E17952_01/mysql-8.4-en/innodb-transaction-isolation-levels.html)：核對同一查詢在 `RR` 和 `RC` 下如何保護掃描範圍。
- 國外：[Oracle：MySQL 8.4 的 data_locks 表](https://docs.oracle.com/cd/E17952_01/mysql-8.4-en/performance-schema-data-locks-table.html)：核對索引、鎖模式和鎖資料列的含義，輔助讀取本地實驗記錄。

---

## [Q-3244] 有哪些 SQL 最佳化方法？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3244
- **考點聚焦**：掃描、排序、回表與鎖等待。以執行計劃和耗時定位掃描、回表、排序或鎖等待，按瓶頸調整索引、列數、批次與事務；在結果不變條件下同資料複測。

## 核心回答

`SQL` 最佳化的核心是：**在結果語義不變的前提下，減少掃描、傳輸、計算和等待的成本。** 我會先結合執行計劃與實際耗時找到主要開銷，再選擇對應的方法。以 `MySQL` 8.4 的常見業務查詢為例：

- **減少掃描和回表**：圍繞過濾、連線和排序需求設計索引，聯合索引的列順序要匹配查詢；讓條件儘量能在索引上形成有效定位範圍，並評估覆蓋查詢的收益。
- **減少讀取和返回的資料**：只查需要的列，限制合理的時間、業務範圍和返回行數，避免為了幾條結果讀出大量明細後在應用裡過濾。
- **減少排序、聚合和連線的中間結果**：儘早過濾無關資料，檢查連線條件、結果放大和排序開銷；業務不需要去重時才考慮 `UNION ALL`，不能為了快而改變結果。
- **減少重複呼叫**：把迴圈中的逐條查詢改為合適的批次讀取或關聯查詢；批次寫入也要控制批次，避免把很多小往返換成一個不可控的大事務。
- **減少等待**：如果主要耗時來自鎖等待、長事務或資源爭用，應縮短事務、改進訪問方式或處理競爭源，單改查詢文字未必有效。

最佳化後還要驗證結果與效能。**命中了索引、消除了 `filesort`，或 `SQL` 寫得更短，都不能單獨證明它更快。**

## 進一步解釋

### 從查詢方式出發設計索引和分頁

以“檢視某使用者按建立時間排序的訂單”為參考例子，可以評估 `(user_id, created_at, id)` 這樣的索引，讓使用者過濾與時間順序結合起來。是否需要再包含其他列，要權衡查詢覆蓋收益、索引體積和寫入維護成本。

如果深分頁主要消耗在跳過前面大量記錄，可以在業務允許時改成遊標分頁：保留上一頁最後的建立時間和唯一 ID，按相同排序繼續查。時間可能重複，因此不能只用時間作為遊標。它也不等價於任意跳到第幾頁，分頁互動和一致性要求都要一起考慮。

若必須保留偏移分頁，可以評估先定位窄索引中的主鍵，再獲取所需明細，減少不必要的回表；但跳過大量索引項的工作並沒有因此憑空消失。

### 查詢改寫首先要保持語義

按自然日篩選時間欄位時，可以考慮直接表達清楚起止邊界，避免為每一行重複計算日期；邊界要與時區和欄位含義一致。已有合適的函式索引時，也不能一概說“出現函式就不能使用索引”。

改寫連線、子查詢和聚合時，則要關注重複行、`NULL`、外連線及聚合前後的過濾含義。例如把外連線的條件從 `ON` 移到 `WHERE`，可能使原本要保留的行消失；`COUNT(*)` 與 `COUNT(某列)` 對空值的處理也不同。最佳化器本身還會做等價轉換，因此 `JOIN`、`IN`、`EXISTS` 哪個更快，需要結合具體計劃判斷。

### 怎樣判斷改到了真正的瓶頸？

先定位值得最佳化的 `SQL`，結合呼叫頻率與總資源消耗排序，而不只找單次最慢的一條。然後用普通 `EXPLAIN` 看估算的訪問路徑、掃描量、連線方式，以及排序、臨時結果等資訊。

如果估算與實際表現不一致，再看統計資訊、引數取值和資料傾斜。`MySQL` 8.4 的 `EXPLAIN ANALYZE` 會實際執行語句，並給出執行行數、迴圈次數和耗時，需要按相應執行開銷使用，不能當成只解析 `SQL`。

比較改動前後時，應保持資料規模、引數、併發和快取條件儘量可比；既看響應時間，也看掃描量、CPU、I/O，以及新增索引對寫入的影響。

## 常見追問

**分析型大查詢，加了索引仍然慢怎麼辦？**

先看最終需要處理的資料量。如果過濾後仍有海量結果，繼續加索引未必能消除讀取、聚合、排序和傳輸這些結果的成本。

對於 `Doris` 這類分析引擎，可以從執行計劃檢查分割槽裁剪、連線順序和資料分佈，再用 Profile 看掃描、跨節點交換及各執行階段的耗時。高頻、口徑穩定的分析可以評估預聚合或物化檢視；海量明細出數也可能需要限定查詢範圍、分批或非同步處理。預計算會帶來儲存、更新和資料新鮮度的取捨，不能直接套用 `MySQL` 點查索引的經驗。

**是不是應該儘量不用 `JOIN`、子查詢、`NULL` 或 `OR`？**

沒有這樣的通用規則。需要判斷它們在當前引擎、資料和查詢條件下產生了什麼訪問路徑與中間結果。把一次合理的關聯拆成大量應用層查詢，反而可能增加往返和一致性問題。

## 參考資料

- 國內：[JavaGuide：常見 SQL 最佳化手段總結](https://javaguide.cn/high-performance/sql-optimization.html)：採用必要列、連線、分頁、批次處理及慢 SQL 定位部分，說明各方法減少哪類成本，以及不能改變查詢語義的條件。
- 國內：[JavaGuide：MySQL 執行計劃分析](https://javaguide.cn/database/mysql/mysql-query-execution-plan.html)：採用訪問路徑、掃描估算和附加資訊的說明，把索引、回表、排序等方法與具體瓶頸聯絡起來。
- 國內：[美團技術團隊：MySQL 索引原理及慢查詢最佳化](https://tech.meituan.com/2014/06/30/mysql-index.html)：採用開篇聯合索引案例及綜合相關查詢的思路，解釋索引為什麼要服務實際負載，不能逐欄位機械新增。
- 國外：[MySQL 8.4：EXPLAIN Statement](https://dev.mysql.com/doc/refman/8.4/en/explain.html)：核對普通計劃分析與實際執行分析的區別，用執行行數、迴圈次數和耗時檢驗最佳化判斷。
- 國外：[Apache Doris 4.x：Performance Tuning Process Guide](https://doris.apache.org/docs/4.x/query-acceleration/performance-tuning-overview/tuning-process/)：採用分割槽、連線計劃、物化檢視及 Profile 部分，補充分析型大查詢應如何定位掃描和跨節點執行成本。

---

## [Q-1651] MySQL 有哪些資料型別，CHAR 與 VARCHAR 如何選擇？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1651
- **考點聚焦**：取值範圍、字元長度與空間。數值日期文字按範圍/精度選，CHAR適合相對定長值、VARCHAR變長，核字符集長度和索引空間。

## 核心回答

MySQL 常用型別有整數、定點或浮點數、日期時間、字元、二進位制和 `JSON`。**先按業務含義選型別，再按範圍、精度或長度確定列定義。** 字串長度固定且含義明確的欄位可以用 `CHAR`，長度經常變化的欄位通常用 `VARCHAR`。

## 常見型別怎麼選

| 資料         | 常用型別和場景                                                                                                         |
| ------------ | ---------------------------------------------------------------------------------------------------------------------- |
| 整數         | `TINYINT`、`INT`、`BIGINT` 等，按取值範圍選。比如庫存數量用 `INT`，預計超過其範圍的序列號可用 `BIGINT`。               |
| 小數         | 金額需要明確精度和小數位，可用 `DECIMAL(12,2)`。允許數值近似的科學測量可以用 `FLOAT` 或 `DOUBLE`。                     |
| 日期時間     | 生日可用 `DATE`，需要保留錄入的年月日時分秒可用 `DATETIME`。`TIMESTAMP` 按會話時區換算，選型時還要確認支援的時間範圍。 |
| 文字         | 雙字母國家程式碼可用 `CHAR(2)`，名稱可用 `VARCHAR` 並按業務限制宣告長度，長篇正文可用 `TEXT` 系列。                      |
| 二進位制和文件 | 原始位元組可用 `BINARY`、`VARBINARY` 或 `BLOB`。結構靈活且需要校驗、查詢內部欄位的文件，可以用 `JSON`。                  |

## CHAR 與 VARCHAR 的三個差別

1. **長度和空格。** `CHAR(M)` 具有定長語義，短值按長度補空格，預設讀取時會移除尾部空格。`VARCHAR(M)` 記錄實際長度，保留寫入的尾部空格。
2. **字元和位元組。** 兩者的 `M` 都以字元為單位。使用 `utf8mb4` 時，每個字元最多佔 4 位元組。`VARCHAR` 的資料前有 1 或 2 位元組的長度資訊，按這個列可能達到的最大位元組長度是否超過 255 決定。定義長度時也要考慮行大小和索引鍵的位元組限制。實際佔用還取決於字符集和 InnoDB 行格式。
3. **讀回和比較。** 讀回的字串可以保留尾部空格，等值比較是否區分這些空格由排序規則決定。`PAD SPACE` 會忽略尾部空格，`NO PAD` 會將它們納入比較。

例如在 `utf8mb4` 下，把末尾帶一個空格的 `'A中🙂 '` 寫入 `CHAR(6)` 和 `VARCHAR(6)`。查詢時用 `CHAR_LENGTH()` 和 `OCTET_LENGTH()`，預設讀回的 `CHAR` 值是 3 字元、8 位元組，`VARCHAR` 值是 4 字元、9 位元組。將這個 `VARCHAR` 值與 `'A中🙂'` 比較，使用 `utf8mb4_unicode_ci` 時相等，使用 `utf8mb4_0900_ai_ci` 時不相等。如果業務拿字串當唯一標識，建表時需要同時確認長度和比較規則。

## 參考資料

- 國內：[華為雲 RDS for MySQL：資料庫使用規範](https://support.huaweicloud.com/usermanual-rds-mysql/rds_mysql_02_0001.html)：採用按範圍和精度選欄位，以及檢查索引空間的建表原則。
- 國內：[阿里巴巴：Java 開發手冊 · MySQL 建表規約](https://techforum-img.cn-hangzhou.oss-pub.aliyun-inc.com/1528269849853/Java_manual.pdf#page=28)：採用定長編碼、變長文字與精確金額的選型例子。
- 國內：[aotian：MySQL Varchar 型別尾部空格詳解](https://developer.aliyun.com/article/882427)：採用切換排序規則檢驗尾部空格是否參與比較的思路。
- 國內：[csch：MySQL 簡單查詢語句執行過程分析（五）傳送資料給客戶端](https://cloud.tencent.com/developer/article/2093850)：對照長度字首和預設 CHAR 返回值的例子。
- 國外：[MySQL 8.4 參考手冊：The CHAR and VARCHAR Types](https://docs.oracle.com/cd/E17952_01/mysql-8.4-en/char.html)：核對定長和變長的語義、尾部空格及排序規則。
- 國外：[MySQL 8.4 參考手冊：Data Type Storage Requirements](https://docs.oracle.com/cd/E17952_01/mysql-8.4-en/storage-requirements.html)：核對長度單位、字符集、長度字首及行格式對儲存的影響。
- 國外：[MySQL 8.4 參考手冊：The DATE, DATETIME, and TIMESTAMP Types](https://docs.oracle.com/cd/E17952_01/mysql-8.4-en/datetime.html)：核對日期時間型別的可表示範圍和會話時區換算。

---

## [Q-32025] MySQL 常見索引用哪些資料結構？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-32025
- **考點聚焦**：結合儲存引擎與具體索引能力。

## 核心回答

MySQL 中，**索引用什麼結構，取決於儲存引擎和查詢要解決的問題**。InnoDB 的主鍵和普通二級索引使用 B+ 樹。需要按詞查文件時，可以用全文倒排索引。查詢幾何物件在什麼區域內，可以用 R 樹空間索引。`MEMORY` 等引擎還能顯式建立雜湊索引，用於等值查詢。

## 結構怎樣支援查詢

| 結構     | 適用的查詢                                                                                                                                                                                          |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B+ 樹    | 內部節點用鍵引導搜尋，記錄集中在葉子層。找到區間起點後，可以沿按鍵排序的葉子頁繼續讀。InnoDB 普通索引在 `SHOW INDEX` 裡顯示為 `BTREE`。聚簇索引的葉子儲存整行，普通二級索引的葉子儲存索引列和主鍵。 |
| 雜湊表   | 對完整鍵計算雜湊值再定位，適合等值查詢。桶中的鍵沒有全域性順序，範圍查詢要靠其他結構或掃描。`MEMORY` 支援顯式建 `HASH`，也支援 `BTREE`。                                                              |
| 倒排索引 | InnoDB 的 `FULLTEXT` 把文字分詞，建立詞到文件及位置的對映。`MATCH … AGAINST` 按分詞和搜尋模式找文件。例如查出現 `blossoms` 的所有文章。                                                             |
| R 樹     | `SPATIAL` 索引按幾何物件的最小外包矩形組織分支，可以在查詢時跳過與區域不相交的分支。以 InnoDB 為例，建索引的空間列必須宣告 `NOT NULL`。要讓最佳化器考慮空間索引，還應為列限定 `SRID`。                |

常見的 B 樹可以在內部節點儲存記錄資料，B+ 樹把記錄集中到葉子層。InnoDB 的自適應雜湊屬於引擎內部最佳化。討論能在建表時選哪類索引，要看該儲存引擎對索引型別的支援。

## 怎麼驗證選擇

例如在一張只有 `id` 雜湊索引的 `MEMORY` 表上，`WHERE id = 2` 的 `EXPLAIN` 可以看到雜湊索引被選中。把條件換成 `WHERE id BETWEEN 2 AND 3` 後，執行計劃顯示全表掃描，即使候選索引列裡還顯示它的名字。在有普通索引的 InnoDB 表上，同類範圍條件可以出現 `type = range`。實際看執行計劃時，`key` 表示選中的索引，`possible_keys` 用來看候選。

## 參考資料

- 國內：[小林 coding：從資料頁的角度看 B+ 樹](https://www.xiaolincoding.com/mysql/index/page.html)：採用索引頁與葉子頁的查詢過程，解釋有序範圍掃描及兩類葉子記錄的差別。
- 國內：[wgrape：MySQL 索引實現結構詳解](https://wgrape.github.io/visuals/database-system/mysql/indexes/mysql_index_visualization.html)：採用 R 樹的外包矩形示例，以及 `EXPLAIN` 中的候選和實際索引。
- 國內：[十里桃花舞丶：MySQL 一些特殊功能的索引](https://developer.cloud.tencent.com.cn/article/2407993)：參考單鍵點查和顯式雜湊與儲存引擎的關係。
- 國內：[華為雲 RDS for MySQL：RDS for MySQL 8.0 是否支援全文檢索](https://support.huaweicloud.com/rds-mysql_faq/rds_faq_1001.html)：對照 InnoDB 中 `FULLTEXT` 的建立與索引後設資料。
- 國外：[MySQL 8.4 參考手冊：The MEMORY Storage Engine](https://docs.oracle.com/cd/E17952_01/mysql-8.4-en/memory-storage-engine.html)：核對 `HASH` 與 `BTREE` 的可選性及等值和範圍訪問。
- 國外：[MySQL 8.4 參考手冊：InnoDB Full-Text Indexes](https://docs.oracle.com/cd/E17952_01/mysql-8.4-en/innodb-fulltext-index.html)：核對詞項、文件與位置資訊的倒排設計。
- 國外：[MySQL 8.4 參考手冊：Creating Spatial Indexes](https://docs.oracle.com/cd/E17952_01/mysql-8.4-en/creating-spatial-indexes.html)：核對 R 樹、非空列要求及 `SRID` 條件。

---

## [Q-1144] SQL 有哪些視窗和排名函式，如何使用？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1144
- **考點聚焦**：分割槽排序與並列排名。OVER 定分割槽/排序，ROW_NUMBER逐行、RANK並列留空、DENSE_RANK不留空；視窗聚合保行而非 GROUP BY壓行。

## 核心回答

**視窗函式為參與計算的每一行附上一個結果。** 例如，`GROUP BY team` 加 `SUM(score)` 給每隊返回一行，`SUM(score) OVER (PARTITION BY team)` 則保留每位隊員，同時顯示全隊總分。`PARTITION BY` 決定在哪一組裡算，視窗裡的 `ORDER BY` 決定組內計算順序。對每行參與計算的範圍有要求時，還可以設定視窗框架。

## 三種排名有什麼區別

假設一隊的成績按降序是 `100, 100, 90, 80`。

| 函式           | 排名結果   | 什麼時候用                                                              |
| -------------- | ---------- | ----------------------------------------------------------------------- |
| `ROW_NUMBER()` | 1, 2, 3, 4 | 每行有唯一序號。用於每組最多取 N 條，同分時可加唯一的隊員欄位確定先後。 |
| `RANK()`       | 1, 1, 3, 4 | 相同分數佔用同一名次，後續名次跳號。例如按競賽名次取人。                |
| `DENSE_RANK()` | 1, 1, 2, 3 | 同分同名次，下一檔名次連續。例如取最高的 N 個不同分數及其所有隊員。     |

需要保留同分並列時，`RANK()` 和 `DENSE_RANK()` 的視窗排序只寫用於分檔的列。最終結果可以另用外層 `ORDER BY` 排好同分隊員的顯示順序。

## 用法示例

例如從 `scores(team, player, score)` 中取每隊最高兩個分數檔的所有隊員。MySQL 在同層的 `WHERE` 之後計算視窗函式，可以先用 CTE 算出排名，再在外層篩選。

```sql
WITH ranked AS (
  SELECT team, player, score,
         DENSE_RANK() OVER (PARTITION BY team ORDER BY score DESC) AS pos
  FROM scores
)
SELECT team, player, score
FROM ranked
WHERE pos <= 2
ORDER BY team, score DESC, player;
```

這裡 A 隊會返回兩位 100 分和一位 90 分的隊員。如果需求改成每隊最多返回兩條，用帶穩定次序的 `ROW_NUMBER()` 再過濾。

其他常用視窗函式有 `LAG()`、`LEAD()`，用於取上一行、下一行的值，比如按日期排序，對比相鄰兩條銷售日報。聚合函式如 `SUM()` 可以做累計。以 MySQL 8.0 的有序視窗為例，預設 `RANGE` 框架會包含與當前排序值相同的行，按分數排序時兩個 100 分的累計值都是 200。逐行累計時可用 `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`，並在視窗排序中加穩定的次序，讓這兩行的累計值依次為 100、200。

## 參考資料

- 國內：[江博：CTE & Window Function: MySQL 8.0 的新特性](https://bopjiang.github.io/post/2026/04/26/cte-window-function-mysql-8.0%E7%9A%84%E6%96%B0%E7%89%B9%E6%80%A7/)：參考分割槽內同分並列、穩定排序和 CTE 外層過濾的例子。
- 國內：[騰訊雲資料庫 MySQL：視窗函式使用說明](https://cloud.tencent.com/document/product/236/115798)：對照排名結果和 `ROWS`、`RANGE` 的邊界示例。
- 國內：[清華大學出版社：MySQL 8 從入門到精通 · §6.9 視窗函式](https://www.tup.tsinghua.edu.cn/upload/books/yz/081470-01.pdf#page=43)：採用對明細行保留組內計算結果和排名的例子。
- 國內：[真不如爛筆頭：MySQL 8.0 支援的視窗函式](https://www.cnblogs.com/coding-memory/p/21889482)：採用 `LAG()`、`LEAD()` 按組內順序取鄰近行的例子。
- 國外：[MySQL 8.4 參考手冊：Window Function Descriptions](https://docs.oracle.com/cd/E17952_01/mysql-8.4-en/window-function-descriptions.html)：核對三種排名函式的並列與跳號語義。
- 國外：[MySQL 8.4 參考手冊：Window Function Concepts and Syntax](https://docs.oracle.com/cd/E17952_01/mysql-8.4-en/window-functions-usage.html)：核對保留行與同層 `WHERE` 的計算順序。
- 國外：[MySQL 8.4 參考手冊：Window Function Frame Specification](https://docs.oracle.com/cd/E17952_01/mysql-8.4-en/window-functions-frames.html)：核對視窗框架、預設 `RANGE` 和逐行累計的邊界。

---

## [Q-1143] MySQL 有哪些索引，專案如何設計索引？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1143
- **考點聚焦**：查詢模式與聯合索引順序。按約束、列組合和結構分索引，圍繞高頻 WHERE/JOIN/ORDER BY 設計聯合順序，用計劃核掃描與寫代價。

## 核心回答

`MySQL` 的索引要**按不同維度分類，再結合實際查詢設計**。以 `MySQL` 8.4 的 `InnoDB` 為例：

- **按約束**：主鍵索引、唯一索引、普通索引。主鍵唯一且非空，一張表只有一個主鍵；唯一索引約束鍵值唯一，普通索引允許重複。可空列上的唯一索引允許多個 `NULL`，業務要求必填時還要配合 `NOT NULL`。
- **按列數**：單列索引和聯合索引。聯合索引按定義的列順序組織，通常從連續的最左字首構造查詢範圍。
- **按資料組織**：`InnoDB` 的聚簇索引儲存行記錄，通常由主鍵承擔；普通二級索引的記錄包含索引列和主鍵值，需要其他列時可再透過主鍵查詢，也就是回表。
- **按結構與用途**：`InnoDB` 常規索引採用 `B+ 树`；另外有文字檢索用的 `FULLTEXT`、空間資料用的 `SPATIAL`。其他引擎還可能支援 `Hash` 索引，不能把它們都當作 `InnoDB` 常規索引的可選結構。

這些維度可以疊加：一個索引可以同時是“唯一、聯合、二級索引”。**覆蓋索引描述的是某條查詢所需資料能否由索引提供**，也不是和主鍵、普通索引互斥的一種建索引型別。

專案設計時，我會按“查詢模式與業務約束 → 候選索引 → 執行計劃和實際負載驗證 → 讀寫成本取捨”來說明。

## 以訂單查詢為例，怎樣設計？

下面是一個設計示例：訂單表中有 `id`、`order_no`、`user_id`、`status`、`created_at` 和金額等欄位。主要請求包括按訂單號查詳情，以及查詢某個使用者、某種狀態下最近的20筆訂單。

1. **主鍵與業務唯一鍵分工**：用較短、穩定的 `id` 作主鍵；訂單號另建唯一索引，並按業務要求設為非空。訂單號索引既用於查詳情，也讓資料庫約束重複訂單號，不能只靠應用先查再插。
2. **讓聯合索引對應主要列表請求**：可考慮 `(user_id,status,created_at,id)`。前兩列用於等值過濾，再按建立時間和 id 的同向順序訪問；id 用來區分相同時間的記錄，使分頁順序明確。是否能按預期少掃描、減少排序，要看實際執行計劃。
3. **檢查查詢變體**：如果另一個高頻請求不限制狀態，只按使用者和時間取訂單，中間的 `status` 會影響後續排序利用。此時應評估增加或改用 `(user_id,created_at,id)`，而不是認為一個更長的索引天然覆蓋所有查詢。
4. **控制返回列與覆蓋成本**：列表只取必要欄位；若需要金額等索引外欄位，可能回表。是否增加欄位來覆蓋，要比較減少回表的收益與索引體積、更新頻率，不能為了覆蓋一個 `SELECT *` 把整張表塞進索引。

上面的索引列清單表達訪問順序。`InnoDB` 的二級索引本身也會攜帶主鍵列，實際定義時應結合已有索引和主鍵擴充套件情況，避免重複設計。

## 怎樣確認索引設計有收益？

先收集主要 `SQL`、呼叫頻率、表規模、資料分佈、過濾條件、排序和返回列，再看 `EXPLAIN` 中選中的索引、訪問方式、掃描行數估算及排序、過濾資訊。需要實際執行資訊時，再用代表性資料比較執行耗時、掃描量、返回結果和整體介面表現。

驗證不能只看單條查詢：增加索引後，還應觀察寫入耗時、索引空間、快取佔用和其他常用查詢是否變差。對冗餘索引的調整，也要保留唯一約束等業務語義。

不存在“每個條件列各建一個索引”或“區分度最高的一律放第一列”的通用答案。列順序要服務常用查詢字首；低基數字段在合適的聯合索引中仍可能有價值，最佳化器也可能因為返回行數多而選擇掃描。

## 常見追問

**沒有顯式主鍵，`InnoDB` 怎麼組織資料？** 會選擇第一個所有鍵列均為非空的唯一索引作聚簇索引；沒有合適索引時，再生成隱藏的聚簇行標識。它不是自動給業務增加一個可直接使用的主鍵約束。

**字串字首索引和最左字首一樣嗎？** 含義不同。前者只索引字串值的一部分，節省空間但會損失完整值資訊；後者討論聯合索引從哪幾列開始形成訪問字首。

## 參考資料

- 國內：[JavaGuide：MySQL索引詳解](https://javaguide.cn/database/mysql/mysql-index.html)：索引分類、回表、覆蓋與維護成本部分，用於區分分類維度，並說明為什麼索引數量和覆蓋欄位不能無限增加。
- 國內：[小林coding：索引常見面試題](https://xiaolincoding.com/mysql/index/index_interview.html)：採用聚簇與二級索引、適用查詢和覆蓋最佳化的說明，解釋正文中訂單詳情和列表查詢的訪問路徑。
- 國內：[美團技術團隊：MySQL索引原理及慢查詢最佳化](https://tech.meituan.com/2014/06/30/mysql-index.html)：圍繞多條相關 SQL 選擇聯合索引字首，以及結合執行計劃反覆驗證的分析，用於說明專案設計應覆蓋真實查詢組合。
- 國外：[MySQL 8.4：CREATE INDEX](https://dev.mysql.com/doc/refman/8.4/en/create-index.html)：唯一索引、字串字首和各引擎索引型別的說明，用於核對 `NULL`、欄位字首與引擎能力的邊界。
- 國外：[MySQL 8.4：Clustered and Secondary Indexes](https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html)：聚簇索引選擇、二級記錄攜帶主鍵和主鍵長度的說明，用於解釋主鍵設計與回表、二級索引空間的關係。

---

## [Q-0814] MyBatis 的 #{} 與 ${} 有什麼區別？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0814
- **考點聚焦**：引數繫結與文字替換。預編譯繫結值與直接文字替換不同，後者有注入風險；識別符號用白名單。

## 核心回答

**`#{...}` 繫結資料值，`${...}` 替換 SQL 文字。** 預設使用 `PreparedStatement` 時，MyBatis 將 `#{name}` 生成 JDBC 佔位符 `?`，再由對應的型別處理器繫結實際值。引數是字串、整數還是日期，按其型別處理，不需要給佔位符手工加引號。`${...}` 先將表示式結果替換到 SQL 字串裡，這段內容會參與 SQL 解析，框架不會自動轉義。能作為資料值的引數預設使用 `#{...}`。

| 輸入                                 | 處理方式                               | 原因                                                                |
| ------------------------------------ | -------------------------------------- | ------------------------------------------------------------------- |
| 要查詢的買家名稱、訂單編號、金額下限 | 用 `#{...}` 繫結                       | 這些是語句的資料值。                                                |
| 要改變排序列、排序方向               | 用固定分支或將有限列舉對映到預定義片段 | 列名和方向是 SQL 語法的一部分。把列名當引數繫結，無法按指定列排序。 |
| 分表場景中的表名                     | 在服務端選已知的物理表或使用既有路由層 | 如果必須替換 SQL 識別符號，只交給框架服務端已經選定的值。             |

## 一個訂單列表怎樣允許切換排序？

查詢按買家名稱過濾，排序支援按金額降序或按訂單 ID。讓客戶端傳一個業務列舉值，Mapper 只選擇寫在模板裡的分支。

```xml
<select id="findPurchaseIds" resultType="int">
  SELECT id
  FROM purchase
  WHERE customer_name = #{name}
  <choose>
    <when test="sort == 'amount'">ORDER BY amount DESC, id ASC</when>
    <otherwise>ORDER BY id ASC</otherwise>
  </choose>
</select>
```

假設同一買家的訂單 1 金額為 50，訂單 2 金額為 120。傳 `amount` 時得到 `[2, 1]`，傳其他值時走預設分支得到 `[1, 2]`。姓名值中有單引號仍可正常匹配，因為 JDBC 把它作為值傳入。實際專案也可以在入口拒絕未知排序值。

如果排查 SQL 拼接風險，要檢查所有替換路徑的來源。即使語句最終由 JDBC 的 `PreparedStatement` 執行，模板先做的文字替換已經改變了 SQL 字串，後面的引數繫結只保護它實際繫結的那些值。

## 參考資料

- 國內：[JavaGuide：MyBatis 常見面試題總結](https://javaguide.cn/system-design/framework/mybatis/mybatis-interview.html)：參考 JDBC 繫結值與動態 SQL 片段的職責區分。
- 國內：[MyBatis 中文網：#{} 和 ${} 的區別](https://www.mybatis.cn/archives/70.html)：參考欄位值使用 JDBC 佔位符及拼接文字的不同處理時機。
- 國內：[騰訊雲開發者社群：面渣逆襲之 MyBatis](https://developer.cloud.tencent.com/article/1961521)：參考型別處理器如何設定 JDBC 引數。
- 國內：[人大金倉：MyBatis 控制 Bind 引數](https://help.kingbase.com.cn/v8/PDF/KingbaseES%E5%B8%B8%E8%A7%81%E9%97%AE%E9%A2%98%E6%89%8B%E5%86%8C.pdf#page=101)：參考從資料庫端區分繫結值和 SQL 文字替換。
- 國外：[MyBatis：Mapper XML Files](https://mybatis.org/mybatis-3/sqlmap-xml.html#String_Substitution)：核對引數繫結和字串替換對最終 SQL 的影響。
- 國外：[MyBatis：Dynamic SQL](https://mybatis.org/mybatis-3/dynamic-sql.html#choose-when-otherwise)：核對 choose、when 和 otherwise 的分支語義。
- 國外：[OWASP：SQL Injection Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)：參考排序和識別符號透過固定允許值處理的做法。

---

## [Q-1318] InnoDB 與 MyISAM 有何區別？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1318
- **考點聚焦**：事務、鎖粒度與索引組織。InnoDB 支援事務/MVCC、行鎖與恢復，MyISAM缺事務且多表鎖；索引組織和維護適用性一起比較。

## 核心回答

以 **`MySQL` 8.4** 為例，`InnoDB` 是預設的通用儲存引擎。它與 `MyISAM` 最重要的差別是：**`InnoDB` 支援事務、`MVCC` 和行級鎖，並提供事務崩潰恢復；`MyISAM` 不支援事務和 `MVCC`，主要採用表級鎖。** 普通業務系統通常優先選擇 `InnoDB`。

具體可以從五個方面比較：

- **事務與恢復**：`InnoDB` 支援提交和回滾，透過日誌與恢復機制處理已提交和未提交的修改。`MyISAM` 表的修改不能靠事務回滾；它有檢查、修復工具，但這不同於事務崩潰恢復保證。
- **併發控制**：`InnoDB` 用索引記錄鎖、必要的間隙鎖等協調寫入，並透過 `MVCC` 支援普通一致性讀。`MyISAM` 的表級鎖粒度較粗，併發更新容易爭用。`InnoDB` 也可能因熱點行、訪問範圍或長事務發生嚴重鎖等待。
- **資料與索引組織**：`InnoDB` 的聚簇索引葉子儲存行資料，二級索引記錄包含索引列與主鍵值，必要時根據主鍵回表。`MyISAM` 的資料和索引分開，索引項透過記錄位置找到資料，主鍵也不承擔 `InnoDB` 那樣的聚簇組織作用。
- **外來鍵**：`InnoDB` 支援外來鍵約束，`MyISAM` 不支援。是否在專案中使用外來鍵，是另一層設計取捨。
- **快取**：`InnoDB` 的 `Buffer Pool` 快取資料頁和索引頁；`MyISAM` 的 `Key Cache` 主要快取索引塊，資料塊依賴作業系統檔案快取，不能說它“完全沒有資料快取”。

選型時，我會先看是否需要多步操作一起提交、併發更新和故障恢復，再看具體查詢、資料量及維護成本，不直接套用“`MyISAM` 查詢一定更快”。

## 進一步解釋

### 為什麼訂單、庫存這類表通常選擇 InnoDB？

以參考業務為例，“扣減庫存、寫入訂單”需要作為一個整體提交。如果後一步失敗，前一步應能回滾；多人同時下單時，還需要條件更新或鎖來協調庫存爭用。這些需求與 `InnoDB` 的事務及併發控制能力直接相關。

如果其中一張表使用 `MyISAM`，即使外層開啟了事務，也不能把對這張表已經發生的修改一併回滾。因此，“使用了事務語句”不等於所有參與的表都獲得事務保證。

### 行級鎖是不是每次只鎖一行？

不是。`InnoDB` 的鎖與訪問的索引記錄、查詢範圍和隔離級別有關。查詢條件不合適，可能掃描並鎖住大量記錄；範圍訪問還可能涉及間隙。不能把“支援行級鎖”理解成任何 `SQL` 都隻影響一行，也不應機械解釋成“沒有索引就自動升級成表鎖”。

`MyISAM` 也不是任何情況下讀寫都絕對不能並行，它在滿足條件時支援併發插入；但這種能力不能替代事務和細粒度併發控制。

### 版本與選型還要注意什麼？

`MyISAM` 並未在 `MySQL` 8.4 中消失。已有系統或經過驗證的特殊用途，仍可能使用它的特性，但應明確非事務、鎖競爭和修復成本。只因為“讀多寫少”就切換引擎，依據並不充分。

也不要沿用“`InnoDB` 不支援全文索引”的舊結論；8.4 中兩者都支援全文索引。檔案佈局同樣要看版本：8.4 的 `MyISAM` 資料、索引檔案分別為 `.MYD`、`.MYI`，表定義由 `MySQL` 資料字典管理，不能再套舊版 `.frm` 的說法。

## 常見追問

**`InnoDB` 表必須手工宣告主鍵嗎？**

強烈建議明確設計合適的主鍵，但不是不寫就不能建表。沒有顯式主鍵時，`InnoDB` 會選擇合適的非空唯一索引作為聚簇索引；再沒有，就生成隱藏的行 ID 和聚簇索引。

**事務支援是不是意味著宕機後絕不會丟資料？**

仍要看持久化配置和儲存是否正確兌現刷盤。事務崩潰恢復、複製、備份分別解決不同問題，不能僅憑使用 `InnoDB` 就忽略這些條件。

## 參考資料

- 國內：[JavaGuide：MySQL 常見面試題](https://javaguide.cn/database/mysql/mysql-questions-01.html)：採用儲存引擎比較與選型部分，圍繞事務、鎖、外來鍵、快取解釋業務系統為什麼通常選擇 InnoDB。
- 國內：[JavaGuide：MySQL 索引詳解](https://javaguide.cn/database/mysql/mysql-index.html)：採用聚簇與非聚簇索引部分，說明兩種引擎儲存行資料、索引與記錄位置的方式為何不同。
- 國內：[三分惡、沉默王二：面渣逆襲 MySQL 篇](https://javabetter.cn/sidebar/sanfene/mysql.html)：採用第 24–26 節的引擎能力及比較思路，聯絡業務需求解釋選型；檔案格式、恢復和效能結論按 8.4 官方資料校正。
- 國外：[MySQL 8.4：Benefits of Using InnoDB Tables](https://dev.mysql.com/doc/refman/8.4/en/innodb-benefits.html)：核對事務崩潰恢復、Buffer Pool、外來鍵與聚簇索引的實際作用。
- 國外：[MySQL 8.4：The MyISAM Storage Engine](https://dev.mysql.com/doc/refman/8.4/en/myisam-storage-engine.html)：核對非事務、表級鎖、無 MVCC、全文索引、檔案佈局，以及修復工具和併發插入的條件。

---

## [Q-1373] B+ 樹索引能存多少行，如何估算容量？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1373
- **考點聚焦**：頁扇出與索引容量。先算單頁可容鍵/指標與葉記錄數，再以扇出逐層乘到樹高，容量估計要扣頁頭、填充率並區分索引型別。

## 核心回答

估算先回答三個問題 **頁有多大、內部頁平均能指向多少子頁、葉子頁平均能放多少條記錄**。把根和葉都計入樹高。假設內部頁平均扇出為 F，葉子頁平均能容納 L 條記錄，高度為 H，則記錄數約為 **F 的 H−1 次方乘 L**。根頁扇出如果單獨掌握，就用它替換第一層的 F。

以 InnoDB 為例，內部頁按分隔鍵、子頁號和記錄開銷估算。聚簇索引的葉子按完整的頁內行記錄估算，二級索引的葉子按索引列和定位該行的主鍵列估算。頁頭頁尾、頁目錄、記錄級開銷和填充率都會影響數值。三層樹的行數隨鍵寬、行寬和佔用率變化，應用效能還要看查詢訪問了哪些頁、快取命中和回表次數。

## 怎樣從頁大小算到總行數？

先從頁的位元組數扣掉固定開銷，再用預計佔用率扣去預留與未利用空間。頁目錄可以按每條記錄分攤，或者從頁空間中扣除一次。內部頁和葉子頁可以採用各自的填充率。行格式、變長欄位和頁外列也會改變葉子記錄實際留在頁內的大小。

做一組便於心算的假設。16 KiB 頁扣完固定開銷後按 16,000 位元組算，預計佔用 80%，因此有 12,800 位元組用於條目。假設內頁每個目錄條目連同分攤開銷約 20 位元組，扇出約為 640。兩種表使用相同的主鍵，只有非索引列的寬度不同。

| 頁內平均每行佔用 | 葉頁約可放記錄 | 兩層樹估算 | 三層樹估算 |
| ---------------- | -------------: | ---------: | ---------: |
| 1,024 位元組       |             12 |      7,680 |  4,915,200 |
| 256 位元組         |             50 |     32,000 | 20,480,000 |

三層是根頁指向一層內部頁，內部頁再指向葉頁，所以乘兩次扇出。表中的佔用率與條目大小都是示例假設。實際根頁可能只用了少數入口，樹增高發生在分裂向上傳到根時。

## 怎樣檢查實際索引？

在本地 MySQL 8.0.46 的同一個 InnoDB 例項裡各插入 40,000 行。兩張表都是 `BIGINT` 主鍵、同樣的 `bucket` 二級索引，區別是一個未建索引的二進位制欄位分別有 64 和 900 位元組。在 `ANALYZE TABLE` 後讀取 `mysql.innodb_index_stats` 的 `n_leaf_pages`，並在例項乾淨停機後從各索引根頁讀取層級。

| 表中的二進位制欄位 | 聚簇索引的 `n_leaf_pages` | 聚簇索引層數 | `bucket` 索引的 `n_leaf_pages` |
| ---------------- | ------------------------: | -----------: | -----------------------------: |
| 64 位元組          |                       253 |            2 |                             64 |
| 900 位元組         |                     2,501 |            3 |                             64 |

本例中寬欄位佔了更多聚簇葉頁，二級索引仍存相同的 `bucket` 和主鍵。持久統計用來了解頁規模和趨勢。需要精確知道層數時，可以在相容版本的離線副本使用根頁後設資料或頁解析工具核實。容量估算可提供增長量級，決定分表還要測真實的讀寫分佈、快取命中和延遲。

## 參考資料

- 國內：[得物技術：MySQL 單表為何別超 2000 萬行？](https://developer.cloud.tencent.com/article/2568451)：參考把問題拆成內部頁扇出和葉頁行數的估算方式。
- 國內：[得失樂與悲與夢兒：動手實驗檢視 MySQL 索引的 B+ 樹的高度](https://www.cnblogs.com/BetterCallSaul/p/MySQL.html)：參考用根頁的層級驗證樹高。
- 國內：[zayfEn：B+ 樹從紙筆推演到 MySQL 索引調優](https://www.zayfen.com/posts/bplus-tree-mysql-index-tuning/)：參考固定頁開銷、記錄頭、填充率與頁快取。
- 國內：[資料庫小學妹：MySQL 索引底層原理](https://developer.aliyun.com/article/1736782)：參考聚簇索引與二級索引葉節點載荷的差異。
- 國外：[MySQL 8.0：The Physical Structure of an InnoDB Index](https://docs.oracle.com/cd/E17952_01/mysql-8.0-en/innodb-physical-structure.html)：核對預設頁大小及插入順序與頁佔用的關係。
- 國外：[MySQL 8.0：Configuring Persistent Optimizer Statistics Parameters](https://docs.oracle.com/cd/E17952_01/mysql-8.0-en/innodb-persistent-stats.html)：核對索引持久統計裡的葉頁和總頁數口徑。

---

## [Q-1316] 聯合索引 (A,B,C) 對 C,B,A 條件是否生效，最左字首如何理解？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1316
- **考點聚焦**：條件書寫順序與索引字首。最左字首看索引定義順序，AND條件寫C/B/A仍可重排用ABC；缺A或範圍後的定位能力才需具體分析。

## 核心回答

如果條件只是寫成 `C=3 AND B=2 AND A=1`，**通常仍然可以利用 `(A,B,C)` 的三列等值字首**。最左字首指的是索引定義中的列順序，和這些 `AND` 條件在 `WHERE` 中的書寫順序沒有直接關係。這裡假設使用 `MySQL` 的普通 `B-tree` 聯合索引，列和值型別適配，也沒有給索引列額外套表示式。

`(A,B,C)` 按照 **先 A、相同 A 內再按 B、相同 A 和 B 內再按 C** 的順序組織。因此，常規範圍定位可以利用 `(A)`、`(A,B)`、`(A,B,C)` 這些連續的左字首。缺少前面的列，後面的列就未必能直接確定一段連續的索引範圍。

不過，“可以形成查詢條件”和“最佳化器最終選擇這個索引”還要分開：後者也取決於資料分佈、返回行數、是否回表和其他可用索引的成本。

## 為什麼最左字首看索引列順序？

把索引項簡化成三元組，可能依次是 `(1,1,9)`、`(1,2,1)`、`(2,1,1)`。A 整體有序，但 B 單獨看是 `1、2、1`，並沒有全域性排序。

知道 A 和 B，就容易找到它們對應的連續區間；只知道 B，則可能要到多個 A 分組中尋找。這也是 `(A,B,C)` 與 `(B,A,C)` 的訪問能力不同的原因。一個聯合索引支援多個左字首，並不意味著它在儲存、成本和訪問能力上等同於三個獨立索引。

## 幾種條件分別怎樣利用索引？

以下討論 `MySQL` 8.4 中常規的聯合索引範圍定位；最終訪問路徑仍需結合執行計劃。

- **`A=1`**：可以利用第一列定位。
- **`B=2 AND A=1`**：可以利用 `(A,B)`，交換等值條件的書寫位置不會讓字首斷開。
- **`C=3 AND B=2 AND A=1`**：可以利用完整的 `(A,B,C)` 等值字首。
- **`A=1 AND C=3`**：常規定位先確定 A 的範圍。缺少 B 時，C 通常不能繼續縮小這一連續查詢範圍，但仍可能在索引內過濾；適用時可透過索引下推減少回表，或由覆蓋索引直接提供所需列。
- **`B=2 AND C=3`**：缺少 A，不能直接按普通左字首構造查詢範圍。不過，最佳化器仍可能選擇全索引掃描；滿足條件時，也可能採用跳躍掃描。不能只憑缺少 A 就斷定一定全表掃描。
- **`A=1 AND B>2 AND C=3`**：常規範圍定位通常使用 A 和 B，到 B 的範圍條件為止；C 仍可能參與後續過濾。`>=`、`<=`、`BETWEEN` 等也需要按範圍構造規則分析，不能一概認為它們之後的列都能繼續用於定位。

這裡有三種不同作用：**縮小訪問範圍、掃描時過濾、覆蓋查詢提供列值**。看到執行計劃用了某個索引，不能直接推斷每一列都參與了範圍定位，也不能據此斷言掃描量很小。

## 常見追問

**跳躍掃描為什麼能處理缺少前導列的情況？** 它可以列舉前導列的不同取值，在各分組中分別尋找後面的範圍，避免直接掃描全部索引項。`MySQL` 8.4 對這種路徑有具體限制，例如單表查詢、索引覆蓋所需列、謂詞形式等；是否划算還取決於前導列不同值的數量和成本估算，因此它不能替代合理的索引設計。

**建聯合索引時，列順序怎樣選？** 從實際查詢最常使用的字首出發，同時考慮等值過濾、範圍查詢、排序和覆蓋需求。區分度是因素之一，但不能脫離查詢模式，機械地把區分度最高的列放在最左邊。

**怎樣確認某條 `SQL` 的實際情況？** 在目標版本、表結構和資料分佈下檢視 `EXPLAIN`，結合選中的索引、訪問方式、掃描行數估算和附加過濾資訊判斷。`key_len` 可以輔助分析，不能單憑它或“用了索引”就證明查詢高效。

## 參考資料

- 國內：[JavaGuide：MySQL索引詳解](https://javaguide.cn/database/mysql/mysql-index.html)：採用聯合索引與條件順序的例子，區分正文中索引定義順序和 WHERE 書寫順序，並借鑑 ICP 說明定位後的過濾。
- 國內：[小林coding：索引失效有哪些？](https://xiaolincoding.com/mysql/index/index_lose.html)：借鑑聯合索引排序與 A、C 條件的分析，解釋正文中跳過中間列後後續列仍能過濾但未必收緊定位區間的原因。
- 國內：[美團技術團隊：MySQL索引原理及慢查詢最佳化](https://tech.meituan.com/2014/06/30/mysql-index.html)：建索引原則中關於等值條件順序、範圍條件和業務查詢模式的討論，用於回答最左字首與索引列順序設計。
- 國外：[MySQL 8.4：Multiple-Column Indexes](https://dev.mysql.com/doc/refman/8.4/en/multiple-column-indexes.html)：官方的連續左字首定義與組合排序說明，用於解釋聯合索引為什麼不能任意交換列順序。
- 國外：[MySQL 8.4：Range Optimization](https://dev.mysql.com/doc/refman/8.4/en/range-optimization.html)：多列索引區間構造與 Skip Scan 章節，用於核對範圍條件的邊界，以及缺少前導列時跳躍掃描的適用條件。

---

## [Q-37258] B+ 樹、紅黑樹和跳錶用於資料庫索引時各有哪些優缺點？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-37258
- **考點聚焦**：比較磁碟 I/O、訪問代價和有序檢索。

## 核心回答

**面向磁碟頁的有序索引通常選 B+ 樹，記憶體中的有序結構可以根據延遲上界和遍歷需求選紅黑樹或跳錶。** 三種結構都能查單個鍵，也能查一個區間。區別在於查詢主要跨多少頁或節點、更新怎樣維持有序，以及能否保證最壞情況下的查詢開銷。

| 結構   | 優點                                                                                       | 代價                                                                                             |
| ------ | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| B+ 樹  | 內部頁有較大的扇出，一次頁訪問可把範圍縮小很多。記錄集中在葉層，定位起點後可沿有序葉頁掃描 | 插入滿頁可能觸發分裂，刪除或更新也可能涉及合併、調整父頁等維護                                   |
| 紅黑樹 | 查詢、插入、刪除的最壞時間為 `O(log n)`。可以定位範圍起點，再按中序後繼遍歷                | 每個節點最多兩個子節點，常見的逐節點指標佈局在按頁儲存時容易產生離散訪問。更新可能需要旋轉和變色 |
| 跳錶   | 查詢用高層指標跨過一段節點，範圍讀取沿底層連結串列前進。插入、刪除主要修補相鄰指標             | 標準隨機跳錶在固定晉升機率下查詢期望為 `O(log n)`，最壞可退化至 `O(n)`。多層前向指標也要佔記憶體   |

## MySQL 和 Redis 的取捨

MySQL 的 InnoDB 用 B+ 樹組織聚簇索引和普通二級索引。查某一天的訂單時，前提是能按查詢條件定位相應的鍵區間，引擎找到區間起點後可沿葉頁讀取。頁內佈局和較高扇出是減少頁訪問的主要原因，實際物理讀還受快取命中與是否回表影響。

Redis 的有序集合面向記憶體讀寫。採用 `skiplist` 編碼時，跳錶負責按分數維護順序，字典輔助按成員訪問。查詢分數落在某個區間的成員時，跳錶只需定位區間起點，再向後遍歷。小有序集合在 Redis 7.0 及以上版本也可以採用緊湊的 `listpack` 編碼。需要記憶體有序對映且關注最壞情況上界時，Java 的 `TreeMap` 是使用紅黑樹的例子。

本地用同一組 211 個唯一分數查詢閉區間 `[33, 37]`。MySQL 8.0.46 用主鍵範圍掃描，Redis 8.0.2 確認為 `skiplist` 編碼後用 `ZRANGE … BYSCORE`，OpenJDK 21 的 `TreeMap` 用兩端都包含的 `subMap`，三者都按序返回 5 個成員。這個例子驗證有序範圍查詢，比較效能還要把頁佈局、資料量、快取和讀寫比例放到同一負載下考察。

## 參考資料

- 國內：[李國良 / 清華大學資料庫組：資料庫索引](https://dbgroup.cs.tsinghua.edu.cn/ligl/courses/slides09.pdf#page=17)：參考 B+ 樹的頁組織、扇出和多層定位，以及按範圍讀取葉頁。
- 國內：[美團技術團隊：紅黑樹深入剖析及 Java 實現](https://tech.meituan.com/2016/12/02/redblack-tree.html)：參考變色、旋轉和更新後保持樹高的過程。
- 國內：[OI Wiki：跳錶](https://oi-wiki.org/ds/skiplist/)：參考查詢起點、插入時記錄各層前驅，以及期望與最壞複雜度。
- 國內：[小林 coding：Redis 面試題](https://xiaolincoding.com/interview/redis.html)：參考有序集合按分數做範圍查詢，以及磁碟頁與記憶體訪問的設計差異。
- 國外：[William Pugh：Skip Lists · A Probabilistic Alternative to Balanced Trees](https://g-trees.github.io/g_trees/assets/references/pugh1990skip.pdf)：核對隨機層級及期望查詢路徑的推導。
- 國外：[Java SE 21：TreeMap](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/TreeMap.html)：核對紅黑樹實現、對數時間保證和範圍端點引數。
- 國外：[Redis：OBJECT ENCODING](https://redis.io/docs/latest/commands/object-encoding/)：核對有序集合的 skiplist 與 listpack 編碼及版本條件。

---

## [Q-18524] InnoDB 的間隙鎖為什麼存在，怎樣限制併發插入？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-18524
- **考點聚焦**：索引區間與範圍保護。結合隔離級別和查詢條件確定受保護間隙，說明它怎樣影響插入及與記錄鎖的關係，透過事務交錯驗證行為。

## 核心回答

**記錄鎖保護已經存在的索引項，間隙鎖保護相鄰索引項之間可以插入的位置。** 例如一個事務在可重複讀（RR）下鎖定讀取某個條件，結果為空。如果只給已有記錄加鎖，另一個事務仍能在條件內插入新行。InnoDB 可以鎖住這段索引間隙，等持鎖事務結束後才允許其他事務插入。普通間隙鎖之間可以共存，因為它們都只阻止插入。執行 `INSERT` 時，插入意向鎖如果遇到其他事務保護的間隙，則需要等待。

## 為什麼兩個事務能同時鎖住同一間隙，第三個卻要等待？

以 MySQL 8.0 的 InnoDB 表為例，主鍵只有 `10,20,30`。A、B 使用 RR，各自開啟事務，執行語句後保持未提交。

| 時序     | 操作                                          | 結果                                      |
| -------- | --------------------------------------------- | ----------------------------------------- |
| A 鎖定讀 | `SELECT id FROM items WHERE id=12 FOR UPDATE` | 返回空，取得邊界記錄為 20 的 `X,GAP`      |
| B 鎖定讀 | `SELECT id FROM items WHERE id=18 FOR SHARE`  | 也返回空，取得同一個 `(10,20)` 的 `S,GAP` |
| C 插入   | `INSERT INTO items VALUES (15)`               | `X,GAP,INSERT_INTENTION` 等待             |
| A 提交   | 釋放 A 的鎖                                   | C 仍要等 B 的 `S,GAP`                     |
| B 提交   | 釋放 B 的鎖                                   | C 的插入完成                              |

兩次查詢的字面值不同，但都落入同一對主鍵之間。C 等待的是這個區間內插入的許可。拿掉 A、B 的間隙保護後，兩個事務在同一空隙分別插入 12 和 18 可以成功，無需等對方先提交。若兩者爭用同一個唯一鍵，則仍有唯一性檢查和記錄鎖約束。

## 怎樣判斷哪一段範圍被保護？

先看執行計劃選了哪個索引，再按索引實際順序解讀 `performance_schema.data_locks`。例子中 `LOCK_DATA=20` 配上 `GAP` 標識的是記錄 20 前面的開區間。臨鍵鎖（Next-Key Lock）還包括右邊界那條記錄。用 `data_lock_waits` 可以把插入意向請求與阻塞它的事務對起來。若線上查的是二級索引，也要按二級索引的鍵順序看邊界。RR 下普通快照讀通常透過 MVCC 讀取一致版本，示例之所以獲得了間隙鎖是因為執行了鎖定讀。讀已提交（RC）的常規搜尋和索引掃描通常不加間隙鎖，外來鍵及重複鍵檢查有例外。

## 參考資料

- 國內：[小林 coding：MySQL 面試題](https://www.xiaolincoding.com/interview/mysql.html)：核對範圍重疊、間隙鎖共存與插入等待的區別。
- 國內：[阿里雲開發者社群：MySQL InnoDB 插入意向鎖的機制](https://developer.aliyun.com/article/873307)：核對不同插入值共享同一間隙時的併發行為。
- 國內：[wgrape：MySQL 鎖全景速查手冊](https://wgrape.github.io/visuals/database-system/mysql/locks/mysql-locks-cheatsheet.html)：參考連查 `data_locks`、`data_lock_waits` 的診斷方法。
- 國內：[清華大學資料庫組：資料庫系統·併發控制](https://dbgroup.cs.tsinghua.edu.cn/ligl/courses/slides08.pdf#page=56)：參考用併發插入解釋幻讀及索引區間保護的動機。
- 國外：[Oracle：MySQL 8.4 InnoDB Locking](https://docs.oracle.com/cd/E17952_01/mysql-8.4-en/innodb-locking.html)：核對普通間隙鎖的共存、插入意向鎖及 RC 例外。
- 國外：[Percona：InnoDB Gap Locks](https://www.percona.com/blog/innodbs-gap-locks/)：參考用兩個會話觀測範圍已受保護後插入等待的過程。

---

## [Q-2653] InnoDB 的 B+ 樹、聚簇與非聚簇索引、回表如何工作？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2653
- **考點聚焦**：索引葉子內容與回表路徑。B+樹按鍵定位，InnoDB聚簇葉子存行，二級葉子存索引列和主鍵；查詢缺少所需列時憑主鍵回聚簇索引取行。

## 核心回答

以 `MySQL` 8.4 的 `InnoDB` 常規索引為例，可以把它理解為：**`B+ 树`負責有序定位，聚簇索引儲存行記錄，二級索引透過主鍵關聯到行記錄，需要其他列時再回表。**

- **`B+ 树`**：非葉子節點主要儲存用於導航的鍵和子頁指標，索引記錄放在葉子頁，葉子頁按鍵順序連線。等值查詢沿樹向下定位；範圍查詢先找到起點，再沿葉子頁訪問。
- **聚簇索引**：葉子層儲存行記錄。有顯式主鍵時，`InnoDB` 用主鍵組織聚簇索引；一張表的資料圍繞這一棵聚簇索引組織。
- **普通二級索引**：葉子記錄包含二級索引列和對應主鍵值。根據二級條件找到主鍵後，如果還需要索引中沒有的列，就用主鍵再查聚簇索引，這一步稱為回表。

因此，二級索引葉子不只是儲存主鍵，也不是直接儲存行所在的磁碟地址。**二級索引與聚簇索引的區別，在於葉子記錄承載什麼，以及後續怎樣找到行。**

## 用一次查詢說明過程

假設使用者表以 `id` 為主鍵，另有二級索引 `(name,age)`，一條二級記錄可以包含 `name、age、id`。

查詢某個 `name` 對應使用者的地址時，通常先在二級樹中定位 `name`，拿到匹配記錄的 `id`，再逐個透過聚簇樹取出地址。`name` 不唯一時，可能找到多條記錄併產生多次回表。

如果查詢只需要 `name、age、id`，這些值已經能從二級索引獲得，就具備覆蓋查詢的條件，從取列需求上可以避免回表。覆蓋是針對具體查詢而言的：同一個索引，對查 `id` 的請求可能覆蓋，對查地址的請求就未必覆蓋；實際執行還要看最佳化器選擇和事務讀取條件。

索引下推解決的是另一個環節：如果某些條件能在二級記錄上判斷，可以先過濾掉不符合的項，減少需要回表的記錄數。它與覆蓋查詢不是同一件事。

## 為什麼使用 B+ 樹？

資料庫按頁管理索引。一個內部頁可以放很多導航項，形成較大的分支數，讓大量記錄仍能透過較少層級定位。把業務記錄集中在葉子層，也讓內部頁更緊湊，並方便沿葉子順序處理範圍掃描。

不過，**樹高不等於每次查詢必然發生的磁碟 I/O 次數**。部分頁可能已在 `Buffer Pool` 中，範圍掃描會涉及多少葉子頁、需要多少回表，也會改變成本。不能把“通常樹不高”簡化成任何查詢固定兩三次磁碟讀取。

葉子頁的邏輯相鄰也不保證它們在磁碟檔案中物理連續，更不能由索引有序推出不寫 `ORDER BY` 的結果順序承諾。

## 常見追問

**沒有顯式主鍵呢？** `InnoDB` 先找第一個所有鍵列均非空的唯一索引作為聚簇索引；仍沒有合適索引時，再生成隱藏行標識來組織聚簇索引。這個內部標識不能直接當作業務表裡新增了一個可用主鍵欄位。

**唯一二級索引就不用回表嗎？** 不由“唯一”決定。唯一約束描述鍵值是否可重複，回表取決於還需要哪些資料，以及具體讀取路徑。

**主鍵設計為什麼影響二級索引？** 普通二級記錄會攜帶主鍵。主鍵越長，通常會讓這些索引項更大，影響頁容量、快取與維護成本；修改主鍵也會牽連其他索引。

**回表是不是一定慢？** 少量精確定位的回表可能很合理；若二級條件篩出大量記錄，卻要取很多索引外欄位，成本就可能高。需要結合掃描量、返回量、快取和實際計劃判斷，而不是隻看用了哪個索引。

## 參考資料

- 國內：[JavaGuide：MySQL索引詳解](https://javaguide.cn/database/mysql/mysql-index.html)：聚簇、二級、回表和覆蓋部分用於解釋兩棵樹怎樣配合，以及“需要什麼列”為什麼影響回表。
- 國內：[小林coding：索引常見面試題](https://xiaolincoding.com/mysql/index/index_interview.html)：B+ 樹查詢、主鍵與二級葉子記錄的例子，用於把結構對應到一次按條件找行的過程。
- 國內：[美團技術團隊：MySQL索引原理及慢查詢最佳化](https://tech.meituan.com/2014/06/30/mysql-index.html)：借鑑多路頁導航與複合鍵順序，解釋正文中低樹高和有序訪問的關係，實際成本仍按快取和掃描範圍限定。
- 國外：[MySQL 8.4：Clustered and Secondary Indexes](https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html)：聚簇索引選擇、二級記錄攜帶主鍵及主鍵長度的原文，是回表路徑和主鍵設計影響的依據。
- 國外：[MySQL 8.4：The Physical Structure of an InnoDB Index](https://dev.mysql.com/doc/refman/8.4/en/innodb-physical-structure.html)：索引記錄位於葉子頁、頁大小和頁填充的說明，用於區分邏輯樹結構與實際頁面儲存，避免把所有索引或頁面成本一概而論。

---

## [Q-3205] 專案的資料庫表和索引如何設計？

- **難度**：進階 ｜ **題型**：專案深挖 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3205
- **考點聚焦**：實體關係、唯一性與查詢索引。從實體關係、唯一性與主要查詢設計主外來鍵和欄位，聯合索引圍繞過濾與排序順序；用執行計劃和資料分佈驗證，避免每欄位都建索引。

## 核心回答

我會先講清楚**一行記錄代表什麼、哪些業務規則要由資料庫保證、哪些查詢走得最多**。先按實體和關係設計核心表，給每條記錄一個穩定的主鍵，再用唯一約束、非空約束或外來鍵落實業務規則。索引從真實的查詢條件、排序和分頁方式推導，最後用代表性資料核對執行計劃和寫入成本。

下面用訂單系統舉例。開源 mall 的訂單和訂單明細分表，明細記錄購買時的商品名、價格與數量。以下的唯一約束和索引是針對示例查詢提出的設計，可以結合自己的專案調整。

## 先設計資料和約束

- **訂單表**一行是一筆訂單，儲存訂單 ID、訂單號、買家 ID、下單時間、訂單狀態、實付金額。訂單 ID 做主鍵，若業務約定訂單號全域性唯一，訂單號同時設為 `NOT NULL` 和 `UNIQUE`。金額按精度和取值範圍選擇 `DECIMAL`，或以最小貨幣單位儲存整數。
- **訂單明細表**一行是一條購買明細，用 `order_id` 關聯訂單，儲存商品標識、成交單價、名稱快照和數量。商品後續改名或調價時，歷史訂單仍顯示當時的成交資訊。實時商品描述繼續維護在商品表。
- **訂單和明細在同一個資料庫裡**時，可以用外來鍵維護引用，並明確父記錄的刪除策略。建立訂單和明細在同一事務中提交。若跨庫由應用維護關係，要能說明如何避免孤立明細、修復部分成功和核對資料。

## 按查詢形狀設計索引

假設兩條高頻路徑是“按訂單號查一筆訂單”和“查某使用者最近 20 筆訂單”。第一條可使用上述訂單號唯一索引。第二條先等值匹配使用者，再按下單時間倒序，最後用 ID 打破時間相同的並列，分頁順序更穩定。

```sql
CREATE INDEX idx_order_member_recent
    ON oms_order (member_id, create_time, id);

EXPLAIN
SELECT id, order_sn, create_time, status
FROM oms_order
WHERE member_id = 42
ORDER BY create_time DESC, id DESC
LIMIT 20;
```

索引先按 `member_id` 分組，組內再按 `create_time`、`id` 排列，這個查詢有機會逆向掃描來滿足排序。若後臺另外需要跨使用者按時間查訂單，原索引的字首和排序不能直接滿足那個訪問模式，需要按後臺查詢頻率和過濾條件單獨評估。

## 怎麼證明選擇合適？

檢查實際選擇的索引、估算訪問行數和額外排序，再在測試資料中用 `EXPLAIN ANALYZE` 對照實際行數、迴圈次數與耗時。樣本應包含只有幾筆訂單的使用者、積累大量歷史訂單的使用者，以及相同下單時間的記錄。確認結果順序正確，再對比讀取延遲和批次寫入的變化。索引空間和寫入維護都有成本，發現相似索引時先確認它們服務的約束和查詢，再決定能否合併。

## 參考資料

- 國內：[macrozheng：mall 訂單模組資料庫表解析](https://segmentfault.com/a/1190000020399715)：核對訂單、明細和歷史表的業務分工及成交欄位；表結構同時對照 [mall 初始化 SQL](https://github.com/macrozheng/mall/blob/master/document/sql/mall.sql)。
- 國內：[小林 coding：索引常見面試題](https://xiaolincoding.com/mysql/index/index_interview.html)：參考主鍵、唯一索引與普通索引的用途，以及索引寫入維護成本。
- 國內：[騰訊雲 TDSQL-C：資料庫索引設計規範](https://staticintl.cloudcachetci.com/doc/pdf/product/pdf/1098_40614_zh.pdf#page=51)：核對代表性查詢的索引、掃描行數和額外排序的檢查方法。
- 國內：[阿里雲開發者社群：MySQL 規約和實踐](https://developer.aliyun.com/article/73861)：參考訂單號唯一約束和金額精度的欄位設計取捨。
- 國外：[MySQL 8.4 Reference Manual：ORDER BY Optimization](https://dev.mysql.com/doc/refman/8.4/en/order-by-optimization.html)：核對等值字首及同向倒序使用索引的條件。
- 國外：[MySQL 8.4 Reference Manual：EXPLAIN Statement](https://dev.mysql.com/doc/refman/8.4/en/explain.html)：核對 `EXPLAIN ANALYZE` 實際執行查詢並輸出迭代器統計的行為。

---

## [Q-18584] SQL 查詢各子句的邏輯執行順序是什麼，與實際執行計劃有什麼關係？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-18584
- **考點聚焦**：查詢語義與最佳化執行。按資料來源、過濾、分組和結果投影說明邏輯順序，解釋別名與聚合可用位置，再區分最佳化器選擇的物理訪問過程。

## 核心回答

對一條普通的 `SELECT`，可以按 **`FROM`（含 `JOIN … ON`） → `WHERE` → `GROUP BY` 和聚合 → `HAVING` → `SELECT` → `DISTINCT` → `ORDER BY` → `LIMIT`** 來理解結果。這個順序說明每個子句處理什麼。最佳化器則會根據表結構、索引和統計資訊選擇底層怎樣掃描、關聯、聚合和輸出，只要保持查詢語義即可。

## 為什麼訂單狀態放 WHERE，總金額放 HAVING？

```sql
SELECT shop_id, SUM(amount) AS total
FROM orders
WHERE status = 'paid'
GROUP BY shop_id
HAVING SUM(amount) >= 100
ORDER BY total DESC, shop_id
LIMIT 2;
```

先透過 `WHERE` 選出已支付的訂單，再按店鋪求和。`HAVING` 保留合計達標的店鋪，最終按總額和店鋪編號排序後取兩組。把條件改成 `WHERE amount >= 100`，篩的是單筆金額，店鋪兩筆 70 和 45 的訂單會一起被剔除。

在同一查詢層，`WHERE` 不能引用這裡定義的 `total`。MySQL 允許在 `HAVING` 裡用這個別名，`ORDER BY` 裡也可以。要在外層用 `WHERE` 篩選彙總值，可以先在子查詢中完成分組，讓 `total` 成為外層查詢的輸入列。

## 同一個邏輯順序，實際可以怎麼執行？

以 `SELECT id FROM orders WHERE buyer_id = 7 ORDER BY created_at DESC, id DESC LIMIT 2` 為例。沒有合適索引時，一種計劃是掃描訂單表、過濾買家，對候選行排序，再返回前兩條。若選擇了適合的 `(buyer_id, created_at DESC, id DESC)` 索引，掃描範圍可直接定位到買家 7，在這個範圍中按索引順序取到兩條就結束。

在 MySQL 8.0.46 的同一批測試資料上，建索引前的 `EXPLAIN ANALYZE` 顯示全表掃描、過濾和排序，建索引後顯示按買家做覆蓋索引查詢並直接取兩條。結果都是訂單 6、5。實際排查時用 `EXPLAIN` 看計劃選擇，用 `EXPLAIN ANALYZE` 看實際行數和耗時，後者會執行查詢。

## 參考資料

- 國內：[資料實踐筆記：SQL 效能最佳化](https://developer.cloud.tencent.com/news/268727?from=15431)：參考行過濾、分組過濾、投影、去重和分頁的分工。
- 國內：[俊才 / 資料庫乾貨鋪：一條 SQL 背後的秘密 · MySQL 執行順序解析](https://developer.cloud.tencent.com/article/2624421?from=15425&frompage=seopage)：參考在聚合查詢中對比 WHERE、HAVING 和別名的口述場景。
- 國內：[小林 coding：執行一條 SELECT 語句，期間發生了什麼？](https://xiaolincoding.com/mysql/base/how_select.html)：參考最佳化器根據代價選訪問路徑及如何觀察執行計劃。
- 國內：[騰訊雲 MySQL 只讀分析引擎：執行 SQL 並檢視執行計劃](https://cloud.tencent.com/document/product/236/115799)：參考執行計劃中獨立的過濾、投影、排序、分組和 Top-N 運算元。
- 國外：[PostgreSQL：SELECT](https://www.postgresql.org/docs/current/sql-select.html)：核對常見子句的邏輯處理順序與結果語義。
- 國外：[MySQL 8.0 Reference Manual：Problems with Column Aliases](https://docs.oracle.com/cd/E17952_01/mysql-8.0-en/problems-with-alias.html)：核對 WHERE、HAVING 和 ORDER BY 對輸出列別名的可見性。
- 國外：[MySQL 8.0 Reference Manual：LIMIT Query Optimization](https://docs.oracle.com/cd/E17952_01/mysql-8.0-en/limit-optimization.html)：核對有序索引可提前停讀，以及必須排序時的執行差異。

---

## [Q-0193] B 樹和 B+ 樹有什麼區別？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0193
- **考點聚焦**：節點儲存與範圍掃描。B 樹內部節點可存記錄，B+ 樹記錄集中葉層並用葉鏈串聯；後者內部扇出高，範圍掃描更順暢。

## 核心回答

**`B 树`和 `B+ 树`都是多路平衡搜尋樹，主要區別是記錄的存放位置，以及葉子層的組織方式。** 多路意味著一個節點可以包含多個有序鍵和多個子節點，適合按頁儲存；平衡則讓葉子保持在同一層，避免普通二叉搜尋樹退化成長鏈。

按常見的結構定義比較：

- **`B 树`**：內部節點和葉子節點都可以儲存鍵對應的記錄或記錄位置。查詢時若在內部節點命中，就可能提前結束。
- **`B+ 树`**：內部節點主要儲存分隔鍵和子節點指標，記錄或記錄位置集中在葉子層；查詢目標記錄通常要到葉子。葉子之間按鍵順序連線，方便繼續順序訪問。
- **頁容量的取捨**：在頁大小相同、記錄負載較大的情況下，`B+ 树`內部頁不放這些記錄負載，通常能放更多導航項，形成更大的分支數，有利於降低樹高和內部頁快取成本。

因此，`B+ 树`很適合資料庫中常見的等值查詢加範圍掃描組合；這不表示 `B 树`不能範圍查詢，也不表示 `B+ 树`在任何單點查詢或更新場景都一定更快。

## 範圍查詢為什麼更適合 B+ 樹？

假設要讀取鍵在20到40之間的記錄。

`B+ 树`可以先沿內部節點找到第一個滿足範圍的葉子位置，再沿葉子連結依次訪問，直到超過40。通常不必為範圍中的每個鍵都從根重新查詢。

`B 树`的記錄可能分佈在內部節點和葉子節點，範圍查詢需要按樹的有序遍歷規則，把這些位置中的記錄都納入結果。`B 树`同樣能夠做範圍查詢，只是沒有相同的純葉子掃描路徑。

連續葉子訪問還便於批次讀取和預讀，但葉子在邏輯上相鄰，不保證對應磁碟頁物理連續。真正的讀取成本仍取決於快取命中、頁佈局、範圍大小等因素。

## 查詢和更新各有什麼特點？

`B 树`有機會在內部節點命中，某次單點查詢可能訪問更少層級；`B+ 树`查詢記錄通常到葉子，同一棵樹的這類路徑深度更一致。不過，快取狀態、節點內搜尋和記錄寬度都會影響耗時，不能僅憑“到葉子”或“提前命中”判斷實際快慢。

插入和刪除時，兩者都要維護排序與平衡，可能發生頁分裂、重分配、合併以及父節點更新；變化也可能沿路徑向上傳播。`B+ 树`把記錄集中在葉子層，能讓導航與資料訪問的分工更清楚，但並沒有免除這些維護成本。

## 常見追問

**`B+ 树`葉子一定存整行資料嗎？** 不一定，取決於索引實現。`InnoDB` 聚簇索引的葉子儲存行記錄，普通二級索引儲存索引列和主鍵；其他實現也可以儲存記錄定位符。`B+ 树`這個名字本身不能決定葉子存的是哪一種值。

**內部和葉子上出現相同鍵，是把業務資料存了兩份嗎？** 通常是內部用於導航的分隔鍵與葉子記錄鍵有所重複，不代表整行記錄也複製到內部。具體分隔規則和鍵壓縮方式可以因實現不同而變化。

**三層樹是不是固定三次磁碟 I/O？** 不是。樹高描述邏輯訪問層級，快取中的頁可以直接在記憶體訪問；範圍掃描、回表和其他頁面訪問又會增加工作量，不能據此給出固定物理 I/O 次數。

## 參考資料

- 國內：[JavaGuide：MySQL索引詳解](https://javaguide.cn/database/mysql/mysql-index.html)：B 樹與 B+ 樹的節點內容、範圍訪問及聚簇/二級索引討論，用於連線通用結構與資料庫裡的葉子記錄。
- 國內：[小林coding：為什麼MySQL採用B+樹作為索引？](https://xiaolincoding.com/mysql/index/why_index_chose_bpuls_tree.html)：B 樹、B+ 樹和範圍查詢部分，用於解釋記錄集中在葉子後，導航頁與連續掃描各自獲得什麼便利。
- 國內：[美團技術團隊：MySQL索引原理及慢查詢最佳化](https://tech.meituan.com/2014/06/30/mysql-index.html)：借鑑多路頁導航與鍵寬的分析，解釋正文中內部頁容量如何影響分支數、樹高和快取成本。
- 國外：[CMU 15-445/645：B+Tree專案規格（2025）](https://15445.courses.cs.cmu.edu/fall2025/project2/)：參考 Internal Page、Leaf Page 與迭代器的實現說明，解釋正文中內部頁導航、葉子記錄定位與有序遍歷的分工，以及分裂、合併和重分配的維護成本。
- 國外：[MySQL 8.4：The Physical Structure of an InnoDB Index](https://dev.mysql.com/doc/refman/8.4/en/innodb-physical-structure.html)：借鑑葉子頁記錄、頁容量和填充管理的說明，補充正文對按頁組織的解釋，並交代實際訪問成本不能只由抽象樹高推斷。

---

## [Q-0647] 事務的 ACID 特性是什麼？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0647
- **考點聚焦**：事務原子性、約束與持久恢復。原子性整組提交/撤銷，一致性維持約束，隔離性約束併發可見，永續性保證已提交修改可恢復。

## 核心回答

`ACID` 是資料庫事務的四項性質，用來處理一組操作執行到一半失敗、多個事務同時修改資料，以及提交後發生故障的問題。

- **原子性（Atomicity）**：事務中的修改作為一個整體提交或撤銷，不能留下只提交一部分的結果。它強調的是這組操作的整體效果，不是說事務內部只有一條指令。
- **一致性（Consistency）**：事務執行前後，資料都應滿足既定約束和業務規則。例如唯一編號不能重複、無手續費轉賬前後資金總額不變。資料庫約束和正確的業務邏輯需要共同保證這一點。
- **隔離性（Isolation）**：控制併發事務之間的相互影響，規定可以看到其他事務的哪些修改，以及如何協調衝突。實際保證與隔離級別有關，不能籠統理解成“所有事務永遠互不影響”。
- **永續性（Durability）**：事務一旦成功提交，其結果應在資料庫所承諾的故障條件下保留下來，可以在崩潰後恢復。它關注已經提交的結果，而原子性關注是否留下半個事務。

可以用一句話記憶：**A 管整筆成功或撤銷，C 管結果符合規則，I 管併發影響，D 管提交後能恢復。**

## 用轉賬串起四項性質

假設 A 有 1000 元、B 有 500 元，現在 A 向 B 轉賬 100 元，不計手續費。

1. 把“A 扣 100”和“B 加 100”放在一個事務中。如果第二步失敗並回滾，A 的扣款也要撤銷；這體現原子性。
2. 成功後 A 為 900、B 為 600，總額仍是 1500，並且滿足約定的餘額限制；這體現一致性。如果程式給 B 加成了 90，資料庫也未定義相應約束，事務仍可能成功提交，說明事務不能替應用識別所有業務錯誤。
3. 如果此時還有其他轉賬同時扣 A 的餘額，就需要合適的隔離和併發控制，避免基於舊餘額相互覆蓋。在至少讀已提交的隔離級別下，其他事務也不能讀取這筆轉賬尚未提交的修改；這體現隔離性解決的問題。
4. 資料庫按持久化提交策略確認成功後，隨即發生程序崩潰，重啟仍能恢復這筆轉賬；這體現永續性。

這裡的“整體”指同一個事務覆蓋的操作。如果兩個更新各自自動提交，或者其中一步是外部支付介面呼叫，不能直接用一個本地資料庫事務承諾整個業務的 `ACID`。

## 常見追問

**一致性是不是“所有人立即讀到最新資料”？**

這裡的一致性指資料滿足約束和業務不變數。查詢是否能讀到其他事務剛提交的修改，主要取決於隔離與讀取規則；它也不等於分散式系統裡各副本始終具有相同資料。

**有 `ACID`，為什麼還要選擇隔離級別？**

資料庫提供的併發保證有強弱之分。讀已提交禁止髒讀，但同一事務的兩次查詢仍可能讀到不同的已提交值；可序列化要求併發執行的效果等價於某個序列順序，也不意味著實現上必須讓所有事務逐個執行。業務要根據不變數選擇隔離、鎖或條件更新等手段。

**永續性是否意味著資料永遠不會丟？**

永續性需要明確故障模型和配置。例如 `MySQL`/`InnoDB` 放寬日誌刷盤策略，可能在故障時丟失已經確認提交的近期事務。磁碟徹底損壞、誤刪除等問題還需要備份和容災，不能只靠事務處理。

## 參考資料

- 國內：[JavaGuide：MySQL 常見面試題](https://javaguide.cn/database/mysql/mysql-questions-01.html)：採用事務與轉賬部分，建立“一組修改作為整體”和 ACID 四項性質的基本含義。
- 國內：[JavaGuide：事務隔離級別詳解](https://javaguide.cn/database/mysql/transaction-isolation-level.html)：採用隔離級別和髒讀的討論，解釋為什麼“支援事務”仍需要選擇併發保證，不能把隔離說成完全沒有相互影響。
- 國內：[小林 coding：事務隔離級別是怎麼實現的？](https://xiaolincoding.com/mysql/transaction/mvcc.html)：採用 ACID 與併發問題的引入，把轉賬例子中的整體性、業務規則和併發影響分別對應起來。
- 國外：[MySQL 8.4：InnoDB and the ACID Model](https://dev.mysql.com/doc/refman/8.4/en/mysql-acid.html)：用於核對四項性質涉及的資料庫機制，以及永續性與配置、作業系統和儲存條件的關係。
- 國外：[PostgreSQL：Transactions](https://www.postgresql.org/docs/current/tutorial-transactions.html)：採用銀行轉賬、提交和回滾的解釋，說明原子性的整體效果與提交後可恢復的永續性為何是兩種保證。

---

## [Q-0244] 索引下推與覆蓋索引是什麼？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0244
- **考點聚焦**：回表消除與索引層過濾。覆蓋索引讓所需列都在索引中而免回表；ICP 在回表前用索引已有列過濾，減少回表次數。

## 核心回答

**覆蓋索引解決“是否需要回表取資料”**：若查詢需要的列都能從所用索引獲得，就可以直接從索引返回，減少訪問完整行。**索引下推（`ICP`）解決“回表前能否先過濾”**：儲存引擎用索引裡已有的列先判斷可下推條件，只為透過篩選的記錄讀取完整行。

所以覆蓋索引爭取不回表，`ICP`爭取少回表；它們不是同一個概念，也不是僅僅給索引換一個名字。

## 用同一索引理解區別

假設二級索引包含郵編和姓名。查詢某郵編下、姓名中含某片段的使用者，郵編可定位索引範圍；姓名條件可能無法進一步縮小連續定位範圍，但可在索引記錄上篩選。若還要讀取地址詳情，`ICP`能先排除不匹配姓名的項，再對剩餘項回表。

如果只返回索引中已有的郵編、姓名和主鍵ID，可能形成覆蓋查詢，通常無需為取得這些列再去聚簇索引讀取完整記錄。`InnoDB`二級索引包含主鍵，因此“返回列沒有顯式出現在索引定義裡”也不一定需要回表。

沿著索引項到完整記錄的訪問路徑，對照兩種最佳化發生的位置：

> 📎 圖解說明：覆蓋查詢直接從索引返回列，ICP先在索引篩選透過項再回表，未使用ICP則候選項先回表再判斷（原圖見 GitHub：`assets/questions/Q-0244/covering-index-icp-57e8a53118.svg`）

這裡沿用正文的郵編、姓名二級索引和地址欄位。覆蓋取決於本次查詢所需列，`ICP`取決於可下推條件；圖不表示固定效能倍率。

## 怎樣檢查

執行計劃中的`Using index`通常提示覆蓋讀取，`Using index condition`提示`ICP`。二者應結合所選索引、訪問方式和返回列理解，不能看到`Extra`裡出現`index`就認定整條查詢高效。

`MySQL8.4`的`ICP`對`InnoDB`主要用於需要讀取完整行的二級索引訪問，並非所有表示式都能下推。若條件涉及索引沒有的列，就不能僅靠該索引項判斷；覆蓋查詢本身已避免相應的完整行讀取，也不是再疊加一次`ICP`才更好。

## 追問

範圍條件後的聯合索引列不一定“完全失效”：它們可能不再幫助縮小定位範圍，卻仍可能用於`ICP`篩選或覆蓋返回。應區分索引定位、索引過濾和結果覆蓋這三種用途。

## 參考資料

- 國內：[JavaGuide / Snailclimb：MySQL 索引詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/mysql-index.md)：覆蓋索引與索引下推兩個章節分別解釋直接從索引返回所需列，以及先在索引中篩選再回表的不同路徑。
- 國內：[JavaGuide / Snailclimb：MySQL 執行計劃分析](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/mysql-query-execution-plan.md)：參考 Extra 中 Using index 與 Using index condition 的含義，解釋正文中如何從執行計劃區分覆蓋讀取和 ICP。
- 國內：[聽風 / JavaGuide收錄：MySQL 高效能最佳化規範建議](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/mysql-high-performance-optimization-specification-recommendations.md)：借鑑覆蓋索引與顯式列清單的說明，解釋正文中所需列如何決定能否覆蓋，以及覆蓋為何取決於本次查詢。
- 國外：[MySQL / Oracle：Index Condition Pushdown Optimization](https://dev.mysql.com/doc/refman/8.4/en/index-condition-pushdown-optimization.html)：儲存引擎先判斷索引條件再讀完整行的過程說明ICP減少的是哪些訪問。
- 國外：[MySQL / Oracle：How MySQL Uses Indexes](https://dev.mysql.com/doc/refman/8.4/en/mysql-indexes.html)：官方列出的索引用途說明為何索引是否有效取決於具體訪問方式和成本。

---

## [Q-0813] 聚簇索引與非聚簇索引有什麼區別？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0813
- **考點聚焦**：葉節點內容與回表路徑。以 InnoDB 為例，聚簇索引葉節點存整行，二級索引葉節點存主鍵；查詢列不在二級索引中時，再按主鍵回表讀取。

## 核心回答

聚簇索引與非聚簇索引的主要區別是**索引如何組織行資料，以及找到索引記錄後怎樣定位完整行**。以 `MySQL` 8.4 `InnoDB` 的普通 `B-tree` 索引為例：

- **聚簇索引的葉子記錄儲存行資料。** 通常按主鍵組織，沿主鍵查到葉子記錄，就定位到了這一行。每張 `InnoDB` 表只有一種聚簇組織。
- **二級索引的葉子記錄儲存索引列和定位行用的主鍵值。** 用二級索引查完整行時，通常先找到主鍵，再訪問聚簇索引，這一步叫回表。一張表可以有多個二級索引。
- **二級索引不一定需要回表取列。** 如果查詢所需列都在該索引中，可以使用覆蓋索引；但實際訪問還可能受事務可見性檢查影響。

這是資料組織維度的劃分，與唯一、普通、單列、聯合等分類可以重疊。也不能把所有資料庫的非聚簇索引都理解為“存主鍵”：例如 `MyISAM` 的索引使用資料記錄地址定位行，與 `InnoDB` 二級索引不同。

## 用同一張商品表說明查詢路徑

假設商品有 id、商品編碼和價格，id 是主鍵，商品編碼上另建二級索引：

1. **按 id 查詢價格：** 查聚簇索引，找到行記錄後讀取價格。
2. **按商品編碼查詢價格：** 二級索引找到商品編碼和對應 id，再用 id 查詢聚簇記錄取得價格。
3. **按商品編碼只查詢 id：** 二級索引本來就包含 id，滿足取列需要，具備覆蓋查詢的條件。

因此，二級索引葉子並非“只儲存主鍵”，索引列自身也在其中。覆蓋與否取決於具體查詢；同一個索引對“只取 id”和“還取價格”可以有不同的作用。

覆蓋也不是任何事務場景下都絕不訪問聚簇記錄。`InnoDB` 對某些刪除標記或被較新事務更新的二級索引頁，需要訪問聚簇記錄並判斷可見版本。索引條件下推則是儘早用索引列過濾，和“取列已被覆蓋”是不同的最佳化。

## 沒有主鍵，是否就沒有聚簇索引

不是。`InnoDB` 優先使用顯式主鍵；沒有主鍵時，選擇第一個所有鍵列均為 `NOT NULL` 的唯一索引；仍沒有合適索引時，生成隱藏行 ID 和聚簇索引。

隱藏行 ID 是引擎內部的組織方式，不等於給應用自動增加了可見的業務主鍵。表仍應根據業務和訪問需求設計明確的主鍵。

## 這些差異怎樣影響設計

較短、穩定的主鍵通常能減小二級索引，因為二級記錄還需要攜帶主鍵。頻繁修改主鍵會影響行組織及相應二級索引維護；隨機插入可能增加頁分裂等成本，但不應概括為 `UUID` 一定不可用、自增一定不分裂。

聚簇結構按鍵組織記錄與葉子頁的訪問順序，並不保證相關頁在磁碟上始終連續，也不保證沒有 `ORDER BY` 的 `SQL` 返回有序結果。主鍵範圍讀取通常有利於連續遍歷記錄；二級索引範圍查詢若需要大量回表，仍可能成本較高。

回表表示額外的邏輯查詢路徑，不能固定說成“多一次磁碟 I/O”。相關頁可能已在 `Buffer Pool` 中，實際成本還取決於命中記錄數、快取命中情況和所需列。設計覆蓋索引也要權衡索引寬度、儲存與寫入維護，不能把所有列都塞進去。

## 參考資料

- 國內：[JavaGuide：MySQL 索引詳解](https://javaguide.cn/database/mysql/mysql-index.html)：用於比較 InnoDB 與 MyISAM 的行定位方式，以及聚簇、二級和覆蓋索引的關係。
- 國內：[小林 coding：索引常見面試題](https://xiaolincoding.com/mysql/index/index_interview.html)：採用主鍵、二級索引回表與覆蓋查詢的講解，解釋正文中商品表的三條訪問路徑及其行定位方式。
- 國內：[美團技術團隊：MySQL 索引原理及慢查詢最佳化](https://tech.meituan.com/2014/06/30/mysql-index.html)：借鑑頁式多路搜尋和有序訪問的成本分析，解釋正文中索引寬度、回表與查詢需求的取捨。
- 國外：[MySQL 8.4：Clustered and Secondary Indexes](https://dev.mysql.com/doc/refman/8.4/en/innodb-index-types.html)：用於核對聚簇鍵選擇順序、二級記錄包含的列，以及短主鍵對二級索引空間的影響。
- 國外：[MySQL 8.4：The Physical Structure of an InnoDB Index](https://dev.mysql.com/doc/refman/8.4/en/innodb-physical-structure.html)：用於核對索引的頁式儲存和葉子記錄組織，以及插入、頁填充與結構維護的條件。

---

## [Q-10670] 資料庫索引是否越多越好，增加索引會帶來哪些代價？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-10670
- **考點聚焦**：查詢收益與維護開銷。結合過濾和排序收益說明索引適用條件，分析額外儲存、寫入維護與執行計劃選擇，並用實際負載驗證是否值得保留。

## 核心回答

索引要按**查詢得到的收益、寫入支付的成本和必須滿足的約束**來設計。合適的索引能減少讀掃描、減少排序，有時還能覆蓋查詢。每多一個二級索引，就多一份需要儲存和維護的資料結構。應優先保留能支撐關鍵查詢或資料約束的索引，再用實際資料和讀寫比例判斷其他索引值不值得。

## 加索引會花在哪裡？

- **寫入維護。** 插入、刪除行需要維護相關索引條目。更新被索引的值，往往要移除舊鍵並寫入新鍵。以 InnoDB 為例，這會帶來更多頁修改和日誌記錄，頁面空間不足時還可能觸發頁分裂。只改一個非索引欄位且主鍵沒變時，普通二級索引的鍵通常不變。
- **儲存與快取。** 每個索引佔用自己的頁，鍵越寬、行越多，成本通常越高。InnoDB 的普通二級記錄還攜帶主鍵，寬主鍵的成本會重複出現在多棵樹裡。額外的索引頁也可能和熱點資料競爭 Buffer Pool。
- **查詢計劃與變更。** 多個相近的索引會增加最佳化器的選擇。統計資訊估得不準時，可能選中掃描較多、還要頻繁回表的路徑。給大表新增索引本身也佔用時間、I/O 和額外空間，執行時要觀察對線上業務和複製延遲的影響。

## 用訂單表判斷兩個索引

假設訂單表按 `id` 做主鍵。最常見的讀是按使用者取最近 20 條訂單，後臺偶爾用 `status` 掃描全表的一大部分訂單。可以先驗證聯合索引 `(user_id, created_at, id)` 能否同時支撐按使用者定位和時間排序，並用 `id` 在時間相同時確定順序。為常見狀態單獨建 `(status)` 的收益可能很小。若有少數失敗訂單的定時修復任務，篩選範圍和處理時限不同，同一個欄位參與聯合索引仍可能有價值。

如果表上還存在 `(user_id)`，聯合索引也能按其左字首定位。先把單列索引列為冗餘候選，再核對唯一約束、外來鍵、排序、使用的 SQL 與資料分佈。較短的索引對只讀少量列的高頻查詢有時更省頁，也值得測量。

## 怎樣驗證能否刪掉？

以 MySQL 8.4 為例，先記錄關鍵 SQL 的頻率、P95/P99、掃描行數、讀寫吞吐和索引大小。可用 `EXPLAIN ANALYZE` 對照實際的行數、迴圈和時間。觀察週期要覆蓋月結、定時任務和只讀副本，索引使用統計的零值可能只是取樣視窗內沒觸發。

對合適的普通二級索引，可以先切成不可見，觀察最佳化器不使用它時有沒有慢查詢或計劃回退。**不可見索引仍隨資料寫入而維護，也仍佔用空間。** 因此這一階段能驗證讀計劃影響，要測刪除後的寫入收益，需要在對應副本或代表性環境裡對照真正少一棵索引時的讀寫表現。最後確認約束和回滾步驟再決定是否刪除。

## 參考資料

- 國內：[美團技術團隊：MySQL 自治平臺建設的核心原理及實踐（下）](https://tech.meituan.com/2023/07/06/meituan-MySQL-Autonomous-Platform-02.html)：參考用過濾、關聯、排序欄位組成候選，並在代表性統計資訊下比較執行計劃。
- 國內：[PingCAP：管理索引和識別未使用索引](https://docs.pingcap.com/zh/best-practices/index-management-best-practices/)：參考按業務週期觀察、區分無使用和高掃描範圍，以及審查冗餘索引的順序。
- 國內：[小林 coding：索引常見面試題](https://xiaolincoding.com/mysql/index/index_interview.html)：對照索引列分佈、寬主鍵與寫入成本，避免把區分度當成唯一條件。
- 國內：[阿里雲 RDS：為應用選擇和建立最佳索引](https://www.alibabacloud.com/help/zh/rds/apsaradb-rds-for-mysql/select-or-create-an-optimal-index-for-faster-data-access)：參考以執行計劃比對實際查詢所用索引和掃描量的示例。
- 國外：[MySQL 8.4 Reference Manual：Invisible Indexes](https://docs.oracle.com/cd/E17952_01/mysql-8.4-en/invisible-indexes.html)：核對不可見索引的最佳化器行為、持續維護和唯一約束。
- 國外：[Percona：如何查詢 MySQL 的重複、未使用與不可見索引](https://www.percona.com/blog/duplicate-redundant-and-invisible-indexes/)：對照索引字首重複的檢查例項及寫入和儲存成本。

---

## [Q-1026] 是否按業務領域做過庫表建模？

- **難度**：進階 ｜ **題型**：專案深挖 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1026
- **考點聚焦**：領域實體與事務約束。從業務概念與狀態規則推實體關係，給一條事務說明為什麼這些表/約束必須一起保持正確。

## 核心回答

按業務領域建模，應先識別業務概念、規則和狀態變化，再決定實體關係及庫表結構。回答專案經歷時，可以用自己真實負責的一個業務流程，說明為什麼拆這些表、哪些約束必須一起保持、查詢和併發如何支援；僅列出“使用者表、訂單表、商品表”還不足以體現建模過程。

例如以訂單為說明案例，應先定義訂單、訂單項、支付、退款和庫存各自的職責，而不是因為頁面裡一起展示，就把它們全部堆進一張大表。

## 從業務規則到模型

先與業務統一術語和邊界：訂單的“完成”是支付完成、發貨完成還是履約完成？支付與結算中的“金額”含義是否一致？這些定義決定哪些狀態和欄位應由哪個業務模組維護。

再識別實體、值物件和聚合。訂單有穩定身份，訂單項、金額和地址等承載不同規則；聚合圍繞必須一起維護的不變數組織，例如訂單項金額與訂單應付金額如何保持一致。支付流水和庫存有各自生命週期，不能因為有關聯就認定必須屬於同一聚合。

## 如何對映到庫表

領域物件與表不必一一對應。關係型儲存可以使用訂單主表、訂單項表及必要的狀態/版本欄位，將關係和約束落實為主鍵、唯一鍵、非空及合理的資料型別；業務邏輯仍需表達合法狀態遷移，不能只靠任意更新狀態字串。

下單時需要保留當時的商品名稱、單價等快照，避免商品後續變化改寫歷史；金額使用合適精度，時間明確時區和業務口徑。併發修改可結合版本條件更新或資料庫鎖，關鍵業務請求設定唯一標識以防重複。

索引圍繞實際查詢設計，例如按使用者、商家、時間和狀態查詢。高頻讀模型可適當冗餘，但需要明確資料來源與同步策略，不能讓多張表都成為同一事實的獨立權威。

## 事務和演進如何取捨

同一事務邊界內優先保證業務不變數；跨領域協作透過明確介面或事件，並處理失敗、重複和最終一致視窗。領域邊界可以先落在一個模組化單體中，不必一開始就拆成多個服務和資料庫。

設計評審可以用具體用例驗證：建立、支付、取消、退款、重複請求、併發修改和歷史查詢各怎樣走，資料是否能追溯。再考慮欄位遷移、回填、相容和索引成本。

## 常見追問

**領域建模和數倉維度建模一樣嗎？** 不一樣。前者主要組織業務行為和一致性邊界，後者主要支援統計分析。[對應教程電商問數第1章](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/实战项目-电商问数/1-项目概述与数仓基础.md)可用於對照業務庫與分析數倉的目標差異。

## 參考資料

- 國內：[美團技術團隊：領域驅動設計在網際網路業務開發中的實踐](https://tech.meituan.com/2017/12/22/ddd-in-practice.html)：借鑑從需求到聚合和倉儲的步驟，組織正文中先表達業務規則、再落到工程實現的建模順序。
- 國內：[美團技術團隊：DDD 在大眾點評交易系統演進中的應用](https://tech.meituan.com/2024/05/09/DDD-Practice-Trading-System.html)：交易退款等場景說明資料表先行為何可能分散業務規則，以及統一模型怎樣管理變化。
- 國內：[聽風（JavaGuide 授權收錄並完善）：MySQL 高效能最佳化規範建議](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/mysql-high-performance-optimization-specification-recommendations.md)：參考欄位與索引設計，解釋正文中概念關係如何落到物理表，並權衡型別、冗餘及查詢維護成本。
- 國外：[Martin Fowler：Domain Model](https://martinfowler.com/eaaCatalog/domainModel.html)：依據領域模型同時包含行為與資料的定義，區分正文中的業務建模與只列欄位的表設計。
- 國外：[Microsoft：Design the infrastructure persistence layer](https://learn.microsoft.com/en-us/dotnet/architecture/microservices/microservice-ddd-cqrs-patterns/infrastructure-persistence-layer-design)：借鑑聚合與倉儲邊界的討論，解釋正文中業務不變數、持久化與獨立查詢模型的關係。

---

## [Q-1264] 分庫分表有哪些策略，水平切分如何保證資料均衡？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1264
- **考點聚焦**：路由分佈與熱點遷移。按業務鍵雜湊較均衡，範圍便時間裁剪但可能熱點；虛擬分片、熱點拆分與遷移要保路由一致。

## 核心回答

**垂直切分按業務或欄位拆，水平切分按資料行拆。** 垂直分庫可以把訂單和商品分開，垂直分表可以把主表高頻欄位與大欄位分開。水平切分讓結構相同的一組表承擔不同資料，例如按照買家 ID 路由訂單。

設計水平切分時，我會先看主要查詢能否帶上分片鍵，再看**不同分片的行數、資料大小和讀寫量是否都在可承受範圍**。雜湊能分散多個不同的鍵，但同一大客戶的操作仍會集中在一個鍵上。擴容也要先算清楚哪些資料需要遷移，確認遷移和路由切換能對賬。

## 水平切分有哪些常見方案？

| 方案           | 適用訪問                                     | 難點                                                       |
| -------------- | -------------------------------------------- | ---------------------------------------------------------- |
| 按範圍切分     | 按月份查賬或歸檔，查詢區間可直接裁剪         | 新寫入可能集中在當期分片                                   |
| 按鍵雜湊切分   | 帶使用者 ID 的隨機點查或聚合到單個使用者的查詢   | 不帶分片鍵的查詢可能到多個分片，修改取模數量會改變大量路由 |
| 邏輯分片加對映 | 先算邏輯桶，再查桶所在物理節點，適合逐批遷移 | 需要管理路由更新並保障遷移過程中新舊節點的一致訪問         |

比如有四個訂單分片，90% 的線上請求都是按買家檢視訂單。可以把訂單和訂單明細按同一個買家鍵路由，將同一買家的列表讀取和多數訂單事務留在一個分片。商品商家要跨買家彙總時，可以透過非同步維護的查詢檢視讀取，按業務約定它的資料延遲。

## 怎樣發現和處理不均衡？

先用有代表性的使用者資料模擬路由，比較每個分片的行數、容量、讀寫量和峰值。如果某個買家單獨佔 35% 的寫流量，那麼該買家所在分片至少承接 35%，即使其他鍵分得很均勻也不會變成四等份。可以將大租戶單獨分配例項，或者業務允許時再按訂單時間或其他欄位細分。二次切分會犧牲原先按買家單點查詢的優勢，查詢層需知道如何合併。

擴容時如果直接把 `hash(key) % 4` 改為 `% 8`，在雜湊均勻且舊節點編號不變時，約一半鍵的路由會改變。預設更多邏輯桶時可以只遷移指定桶，再更新對映。切換要驗證舊寫入已追平、路由版本在客戶端可識別，並核對關鍵記錄數、金額和抽樣主鍵。上線後監控最忙分片，平均負載可能掩蓋尾延遲和傾斜。

## 參考資料

- 國內：[JavaGuide：讀寫分離和分庫分表詳解](https://javaguide.cn/high-performance/read-and-write-separation-and-library-subtable.html)：參考垂直、水平切分與分片演算法的職責劃分。
- 國內：[美團技術團隊：大眾點評訂單系統分庫分表實踐](https://tech.meituan.com/2016/11/18/dianping-order-db-sharding.html)：參考訂單路由規則、不同查詢維度以及擴充套件策略。
- 國內：[美團技術團隊：美團外賣訂單中心的演進](https://tech.meituan.com/2016/09/09/mt-waimai-order-evolution.html)：參考訂單查詢維度需要與分片鍵及查詢副本一起考慮。
- 國內：[阿里雲 DRDS 最佳實踐：拆分鍵](https://docs-aliyun.cn-hangzhou.oss.aliyun-inc.com/pdf/drds-Best-Practice-cn-zh-2018-11-28.pdf#page=4)：參考分別評估資料與訪問的均衡程度。
- 國外：[Azure Architecture Center：Sharding Pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/sharding)：核對範圍、雜湊、目錄對映和邏輯分片遷移的條件。
- 國外：[MongoDB：Choose a Shard Key](https://www.mongodb.com/docs/manual/core/sharding-choose-a-shard-key/)：核對基數、訪問模式、頻率與單調性怎樣共同影響傾斜。

---

## [Q-12107] MySQL 主從複製的基本原理是什麼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-12107
- **考點聚焦**：變更日誌與副本應用。沿主庫提交、日誌傳輸和副本執行說明覆制鏈路，區分複製延遲、故障恢復和一致性保證。

## 核心回答

**MySQL 的傳統主從複製由主庫記錄變更，從庫接收並應用這些變更。** 主庫把可複製的變更寫到二進位制日誌 `binlog`。從庫的接收執行緒連線主庫後，主庫的 `Binlog Dump` 執行緒傳送相應的日誌事件，從庫接收執行緒將其寫到本地中繼日誌 `relay log`。應用執行緒再按複製規則執行這些事件，把變化反映到從庫的資料中。

接收日誌與應用日誌是兩個階段。預設非同步複製下，主庫的事務提交成功可以先返回客戶端，隨後從庫才收到甚至才執行這筆事務。因此寫入成功後立即讀從庫，可能還看到舊資料。

## 一筆更新到達從庫要經過什麼？

1. **準備起點。** 有存量資料時，通常先從一致的備份建立副本，記錄備份對應的日誌座標或 GTID 集合。從這個起點續接，因為日誌僅記錄其可用時間範圍內的變更。
2. **傳輸變更。** 主庫把變更以事件形式留在 binlog。副本按配置的檔案與位置，或透過 GTID 自動定位，請求缺少的日誌。
3. **寫入中繼日誌。** 副本接收執行緒寫本地 relay log。這一步進度可以領先應用進度。
4. **應用變更。** 單執行緒應用模式由 SQL 執行緒執行日誌中的事務。MySQL 8.4 配置並行應用時，協調執行緒從中繼日誌取出事務，分派給工作執行緒。資料能被後續讀取，還取決於事務是否已提交及讀取所用快照。

## 怎樣區分還沒收到和收到但沒應用？

在 MySQL 8.4 的從庫檢視 `SHOW REPLICA STATUS`，分別關注 `Replica_IO_Running` 與 `Replica_SQL_Running`。接收執行緒沒連上先查其錯誤與網路連線，應用執行緒停止則檢查應用錯誤。使用 GTID 時，還可以比較 `Retrieved_Gtid_Set` 與 `Executed_Gtid_Set`。

例如只看同一主庫的事務序號，已接收 1–125，已執行 1–120，則 121–125 已到從庫但尚未執行。若這時主庫已經提交到 130，後面的 126–130 仍在接收進度之外。這兩個數字差描述的環節不同。即使執行緒都在執行，也可能存在積壓。

半同步複製開啟並在等待期限內收到確認時，主庫會等待要求數量的副本接收並記錄事件。確認點仍是日誌接收階段。一次關鍵操作需要讀到自己剛寫入的資料時，可以走主庫，或者確認目標副本已應用該事務後再讀取。

## 參考資料

- 國內：[清華大學出版社：MySQL 非同步複製試讀章節](https://www.tup.tsinghua.edu.cn/upload/books/yz/086804-01.pdf#page=1)：參考 binlog 傳送和中繼日誌應用的兩層非同步關係。
- 國內：[中國信通院：金融級資料庫容災技術報告](https://www.caict.ac.cn/kxyj/qwfb/ztbg/202107/P020210709553285187289.pdf#page=23)：參考非同步複製執行緒分工及半同步確認點。
- 國內：[華為雲：RDS for MySQL 主備複製原理](https://support.huaweicloud.com/trouble-rds-mysql/rds-mysql-trouble-pdf.pdf#page=17)：參考接收、寫入中繼日誌、應用事件及延遲分析。
- 國內：[阿里雲開發者社群：使用 GTID 解決 relay log 損壞的 MySQL 主從同步異常](https://developer.aliyun.com/article/1515110)：參考分別讀取已接收及已執行 GTID 集合的診斷思路。
- 國外：[MySQL 8.4：Replication Threads](https://dev.mysql.com/doc/refman/8.4/en/replication-threads.html)：核對源日誌執行緒、接收執行緒和並行協調器的職責。
- 國外：[MySQL 8.4：SHOW REPLICA STATUS](https://dev.mysql.com/doc/refman/8.4/en/show-replica-status.html)：核對執行緒狀態和兩組 GTID 欄位的名稱及含義。
- 國外：[MySQL 8.4：Semisynchronous Replication](https://dev.mysql.com/doc/refman/8.4/en/replication-semisync.html)：核對半同步確認只要求副本接收並持久記錄日誌，超時後可退回非同步。

---

## [Q-0834] 訂單按買家分片時，如何支援賣家近三或六個月多條件賬單查詢？

- **難度**：深入 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0834
- **考點聚焦**：分片主鍵與異向查詢模型。主表按買家分片時，增量投影一份按賣家組織的賬單讀模型；按時間範圍和遊標查詢，明確同步延遲並定期對賬。

## 核心回答

按買家分片的訂單表適合買家查詢，賣家條件不能直接定位單個分片。對於近三或六個月的高頻、多條件賬單查詢，可以建設按賣家組織的查詢模型，把常用篩選、排序和展示欄位投影到賣家側，再處理深分頁與資料同步。查詢模型只存標識還是保留完整查詢欄位，應由訪問代價和一致性要求決定。

## 賣家查詢模型怎樣設計

以賣家 ID 作為路由依據，並結合賬單時間管理近月資料；常見索引圍繞賣家、時間及主要過濾條件設計，不能為任意組合都建立一套索引。金額、狀態等業務口徑要先定義清楚，例如使用下單時間還是結算時間，取消和退款如何反映。

只建“賣家—訂單 ID”索引表，儲存與同步成本較低，但每頁還需去買家分片讀取明細。讀取時應按路由分組批次獲取並控制併發，再恢復原排序，不能每個 ID 都單獨發一次網路查詢。高頻展示欄位可以適量冗餘到查詢表，減少每頁回查；這也不意味著必須複製訂單表所有欄位。

## 任意跳頁不能只靠遊標

遊標分頁適合沿穩定排序連續翻頁，但無法免費從第一頁跳到任意第 N 頁。可以使用確定性排序，例如時間加唯一 ID，並按需求選擇：限制可跳頁深度、快取查詢快照的結果 ID 或頁錨點、對中等深度使用覆蓋索引延遲迴表、將大範圍賬單改為非同步匯出。

頁錨點必須繫結篩選條件、排序和快照版本，不能把另一組條件的遊標拿來跳頁。精確總條數和任意條件深跳本身有成本，產品互動和查詢 SLA 應一起設計；搜尋或分析引擎也不是無成本的通用解法。

## 如何避免雙寫不一致

買家訂單與賣家投影分屬不同儲存時，普通先後兩次寫入會出現一邊成功、一邊失敗。可由主訂單事務寫入 `outbox`，再可靠釋出變更，或從變更日誌構建投影。消費者按事件標識去重、按訂單版本防止舊事件覆蓋新狀態，並保留失敗重試、補償和對賬能力。

這通常提供最終一致的查詢結果，應說明延遲視窗；剛完成操作需要立即可見時，可讀主模型或按業務設計讀己之寫路徑。財務出賬還應基於確定的結算口徑、截止時間和可追溯快照，不能直接把非同步查詢表當成永遠準確的資金事實。

## 常見追問

**每次廣播所有買家分片行不行？** 可以作為低頻受控查詢的過渡方案，但分片越多，扇出、合併、超時及故障放大越明顯，不適合直接承擔核心高頻賬單入口。

## 參考資料

- 國內：[JavaGuide / Snailclimb：讀寫分離與分庫分表](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/high-performance/read-and-write-separation-and-library-subtable.md)：分片鍵和冗餘索引表部分解釋買家路由為何不適合賣家查詢，以及廣播合併帶來的成本。
- 國內：[JavaGuide / Snailclimb：深分頁最佳化](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/high-performance/deep-pagination-optimization.md)：借鑑遊標限制與延遲迴表的機制，比較正文中連續翻頁和任意跳頁的代價，並說明延遲迴表仍保留偏移掃描。
- 國內：[JavaGuide / Snailclimb：資料冷熱分離](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/high-performance/data-cold-hot-separation.md)：參考按時間分層與查詢路由的討論，組織正文中的近月賬單與歷史資料方案，並說明跨時間範圍查詢的成本。
- 國外：[Martin Fowler：CQRS](https://martinfowler.com/bliki/CQRS.html)：借鑑讀寫模型分離的定義，解釋正文中賣家側查詢投影的職責及額外同步維護成本。
- 國外：[AWS：Transactional outbox pattern](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html)：參考資料庫寫入與事件釋出的故障分析，說明正文中用 Outbox 或變更日誌更新賣家投影及冪等消費的要求。

---

## [Q-12487] MySQL Redo Log 的底層機制是什麼，怎樣支援崩潰恢復？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-12487
- **考點聚焦**：頁修改日誌與恢復順序。沿日誌緩衝、持久化、刷髒頁和檢查點解釋寫前日誌，區分已提交修改恢復及未提交事務處理。

## 核心回答

InnoDB 的 redo log 記錄**資料頁的重做資訊**。修改發生時，執行緒可以先在 Buffer Pool 改頁，生成重做記錄。當髒頁要寫入表空間時，相關 redo 必須先達到所需的持久化位置。這是 WAL 的順序約束。常用耐久配置下，提交可以等待 redo 持久化，資料頁由後臺逐步重新整理。

崩潰重啟時，InnoDB 找到最近有效檢查點，從包含它的日誌範圍掃描後續記錄，把資料頁缺少的修改重做。**日誌裡能包含未提交事務的頁修改。** 前滾把儲存狀態恢復到可繼續處理的程度，未完成事務還要根據事務狀態用 undo 回滾。

## 為什麼要同時看三個 LSN？

LSN（Log Sequence Number）表示日誌流中的位置。**當前 LSN** 表示已生成的進度，**已刷盤 LSN** 表示引擎知道已經持久化的進度，**檢查點 LSN** 表示正常恢復仍需保留 redo 的起點。檢查點之前已具有資料頁持久化保障，舊日誌空間可以複用。三個位置在例項正常執行時可以不同。

寫入集中時，當前 LSN 與檢查點之間的距離會增長。接近 redo 空間限制時，需要更積極地重新整理髒頁。空間仍然不夠，業務寫入可能等待。擴大日誌容量可以吸收更大的短時波動，持續吞吐仍取決於裝置與刷頁速度。從 MySQL 8.0.30 起可以透過 `innodb_redo_log_capacity` 調整容量，早期 8.0 版本的檔案配置方式不同。

## 重啟時會重新執行 UPDATE 嗎？

恢復處理的是日誌組和頁變更。InnoDB 根據表空間、頁標識和頁自身的 LSN 判斷是否需要應用某條修改，已反映在資料頁中的修改可以跳過。記錄可以按內部的小事務分組，恢復只應用完整的日誌組，避免只重做跨頁結構變化的一部分。最後根據事務狀態清理未完成事務，使用者事務是否提交是另一層判斷。

本地用 MySQL 8.0.46 啟動獨立例項，關閉 binlog，並設定 `innodb_flush_log_at_trx_commit=1`。先正常停機再啟動，建立兩行資料的基線。連線 A 修改第 2 行後保持未提交，連線 B 修改第 1 行並收到提交成功。終止該程序前，在表空間檔案內還找不到第 1 行的新標記。重新啟動後，日誌顯示按檢查點掃描 redo 並回滾未提交事務。查詢第 1 行能看到新值，第 2 行仍是基線值。這說明兩行走過不同的恢復路徑。實驗模擬的是資料庫程序中斷，斷電時的耐久性還依賴作業系統和儲存正確完成同步。

## 參考資料

- 國內：[小林 coding：MySQL 面試題](https://xiaolincoding.com/interview/mysql.html)：參考 redo buffer、刷盤設定和日誌空間不足時的表現。
- 國內：[阿里雲開發者社群：MySQL InnoDB Checkpoint 機制](https://developer.aliyun.com/article/1297318)：參考檢查點、髒頁與舊日誌空間複用的關係。
- 國內：[騰訊雲開發者社群：MySQL 崩潰恢復過程分析](https://developer.cloud.tencent.com/article/2196327?from=15425&frompage=seopage)：參考掃描後按資料頁組織 redo 以及頁 LSN 的判斷。
- 國內：[阿里雲開發者社群：MySQL 崩潰恢復最佳實踐](https://developer.aliyun.com/article/1747558)：參考把前滾和未提交事務回滾分開的驗證思路。
- 國外：[MySQL 8.0：Redo Log](https://docs.oracle.com/cd/E17952_01/mysql-8.0-en/innodb-redo-log.html)：核對 LSN、檢查點位置與版本對應的日誌容量配置。
- 國外：[MySQL 8.0：InnoDB Recovery](https://docs.oracle.com/cd/E17952_01/mysql-8.0-en/innodb-recovery.html)：核對恢復階段、前滾以及未提交事務的回滾。
- 國外：[MySQL 原始碼文件：InnoDB Redo Log](https://dev.mysql.com/doc/dev/mysql-server/8.0.45/PAGE_INNODB_REDO_LOG.html)：核對日誌組完整性和髒頁重新整理前對 redo 的要求。

---

## [Q-0458] 聯表、分頁、聚合函式與索引的基礎用法。

- **難度**：基礎 ｜ **題型**：操作實踐 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0458
- **考點聚焦**：結果粒度與連線、聚合、分頁。先確定結果一行代表什麼，再用 JOIN 關聯、GROUP BY 彙總、穩定 ORDER BY 分頁；檢查連線放大是否重複計數。

## 核心回答

聯表按關聯鍵組合資料，分頁限制一次返回的記錄，聚合函式按分組彙總，索引則幫助減少過濾、連線和排序的訪問成本。寫`SQL`先明確結果的一行代表什麼，再選擇`JOIN`、`GROUP BY`和穩定排序，避免聯表放大行數後把統計或分頁算錯。

## 聯表與聚合例子

假設使用者表`users`含`id`和`name`，訂單表`orders`含`id`、`user_id`和`amount`。下列查詢保留沒有訂單的使用者，統計訂單數和總額：

```sql
SELECT u.id, u.name, COUNT(o.id) AS order_count,
       COALESCE(SUM(o.amount), 0) AS total_amount
FROM users AS u
LEFT JOIN orders AS o ON o.user_id = u.id
GROUP BY u.id, u.name
ORDER BY u.id;
```

`LEFT JOIN`保留左表，未匹配右表列為`NULL`；因此統計訂單用`COUNT(o.id)`，不能用`COUNT(*)`把無訂單使用者也計作一單。`WHERE`在分組前過濾行，`HAVING`過濾聚合後的組；給右表條件放到`WHERE`時，還要檢查是否意外排除了未匹配使用者。

## 分頁與索引

分頁要有確定順序。若建立時間可能相同，增加唯一ID作為第二排序鍵：

```sql
SELECT id, user_id, amount
FROM orders
ORDER BY created_at DESC, id DESC
LIMIT 2;
```

深`OFFSET`仍需跳過很多記錄，連續瀏覽更適合基於上一頁排序鍵的遊標。聯表前後的分頁粒度要一致，例如按訂單分頁時，不應先與訂單明細展開後直接限制明細行數。

`orders.user_id`上的合適索引可幫助按使用者關聯，過濾和排序的聯合索引要按實際查詢設計。最終用執行計劃核對訪問順序、掃描與排序；`GROUP BY`並不保證輸出順序，想排序應明確`ORDER BY`。

## 參考資料

- 國內：[shockerli / JavaGuide收錄：一千行MySQL學習筆記](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/a-thousand-lines-of-mysql-study-notes.md)：借鑑 SELECT、連線與分組子句的整理，解釋正文查詢中 WHERE、GROUP BY 與 HAVING 的分工。
- 國內：[JavaGuide / Snailclimb：MySQL 索引詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/mysql-index.md)：參考索引減少掃描與寫入、空間成本的比較，說明正文圍繞實際關聯、過濾和排序需求設計索引的依據。
- 國內：[JavaGuide / Snailclimb：MySQL 執行計劃分析](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/mysql-query-execution-plan.md)：執行計劃的估算與實際行數、耗時說明如何驗證索引是否服務目標查詢。
- 國外：[MySQL / Oracle：JOIN Clause](https://dev.mysql.com/doc/refman/8.4/en/join.html)：左連線補NULL和ON/WHERE的區別說明保留無訂單使用者時應如何組織條件。
- 國外：[MySQL / Oracle：Aggregate Function Descriptions](https://dev.mysql.com/doc/refman/8.4/en/aggregate-functions.html)：COUNT表示式跳過NULL以及SUM空結果的行為說明統計訂單數和預設金額的寫法。

---

## [Q-15995] B+ 樹的資料結構與基本操作原理是什麼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-15995
- **考點聚焦**：內部索引與有序葉節點。說明節點、分支和葉鏈的關係，追蹤查詢、插入、分裂與刪除時如何維護平衡。

## 核心回答

B+ 樹是多路平衡搜尋樹。內部節點儲存按序排列的分隔鍵和子節點指標，葉子儲存鍵和記錄或記錄位置，所有葉子在同一層並按鍵順序相連。點查從根逐層定位葉子，範圍查詢找到下界後沿葉鏈繼續。插入讓節點超出容量時分裂，刪除導致節點低於最低容量時，可以向兄弟借記錄或合併。分裂和合並可能影響父節點，根節點的更新會改變樹高。

## 查詢與插入怎樣走？

假設鍵唯一，分隔鍵表示右子樹的最小鍵。對內部節點中的分隔鍵 `30`，小於 `30` 的鍵走左子樹，等於或大於 `30` 的鍵走右子樹。多個分隔鍵時按同樣規則選擇區間。到葉子後再定位實際記錄。

假設葉節點最多放 4 條記錄。最初根也是葉子，內容是 `[12, 24, 36, 48]`。插入 `30` 後共有 5 條，拆成兩個葉子，生成新的根，並把右葉的首鍵 `30` 複製到根。

分裂後，樹邊負責定位範圍的起點，葉子之間的虛線指標負責繼續向右掃描。

```mermaid
flowchart TB
    accTitle: B+ 树分裂后的查找路径和叶链
    Root["根：分隔键 30"]
    Left["左叶：12、24"]
    Right["右叶：30、36、48"]
    Root -->|"键小于 30"| Left
    Root -->|"键大于或等于 30"| Right
    Left -.->|"下一叶"| Right
```

找 `30` 沿右指標進葉子。查詢閉區間 `[24, 36]` 時，先從左葉找到 `24`，再順著葉鏈讀 `30、36`，遇到 `48` 就停止。內部頁若也溢位，可以拆開它的分隔鍵與子指標，把中間的分隔鍵提升到父節點。葉子分裂時，複製上去的鍵仍保留在葉子裡，因為葉子儲存實際記錄。

## 刪除時怎樣借位和合並？

沿用上面的樹，假設非根葉至少儲存 2 條。刪除 `12` 後左葉只剩 `24`，可以從同一父節點下的右兄弟借最小的 `30`。葉子變為 `[24, 30]` 和 `[36, 48]`，根分隔鍵改成 `36`。再刪 `48`，右葉只有 `36`，左葉只有規定的最低條數，不能借。合成一個葉子 `[24, 30, 36]`，刪去父節點裡多餘的分隔鍵和指標。原根只剩一個子節點，合併後的葉子成為根。

維護最小佔用是一種教學實現。資料庫引擎可以按頁位元組數管理容量，也可以延遲清理或按填充閾值判斷是否合頁。解釋某個引擎時還要單獨確認它的頁結構和維護策略。

## 一次查詢的成本是什麼？

設有效分支數為 `b`、記錄數為 `n`，從根到葉約訪問 `O(log_b n)` 個節點。範圍查詢另計輸出記錄和掃描經過的葉頁；如果葉子只儲存行定位資訊，讀取完整行還可能訪問資料頁。樹高描述邏輯頁路徑，實際物理讀盤量受快取和頁佈局影響。

## 參考資料

- 國內：[清華大學資料庫課程：資料庫索引](https://dbgroup.cs.tsinghua.edu.cn/ligl/courses/slides09.pdf#page=20)：參考點查、葉鏈範圍掃描和分裂後不同層的分隔鍵維護。
- 國內：[之一Yo：B+ Tree 插入與刪除詳解](https://www.cnblogs.com/zhiyiYo/p/17472784.html)：參考葉頁已滿時的鄰接關係和刪除後借位或合併。
- 國內：[NoughtQ：資料庫索引](https://noughtq.github.io/notebook/sys/db/10.html)：參考葉分裂、兄弟節點重分配和根只剩一個孩子時的收縮條件。
- 國內：[美團技術團隊：MySQL 索引原理及慢查詢最佳化](https://tech.meituan.com/2014/06/30/mysql-index.html)：參考頁大小和分支數如何影響訪問層數。
- 國外：[UC Berkeley CS186：B+ Trees](https://cs186berkeley.net/notes/note4/)：核對導航區間、葉分裂複製分隔鍵、內部節點分裂提升分隔鍵。
- 國外：[CMU 15-445/645：B+Tree 專案](https://15445.courses.cs.cmu.edu/fall2025/project2/)：參考內部頁、葉頁、迭代器與合併重分配的實現邊界。

---

## [Q-0835] 深分頁使用遊標後如何支援任意頁跳轉？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0835
- **考點聚焦**：連續翻頁與任意定位。遊標適合連續翻，任意跳頁用錨點/範圍定位，精確頁碼需額外成本。

## 核心回答

普通遊標只知道“從上一條記錄繼續”，不能直接知道第十萬頁從哪裡開始。任意跳頁需要額外的位置索引、預計算頁錨點或結果快照；若沒有這些資訊，只能付出跳過前面記錄的代價。把 `OFFSET` 換成 `WHERE id > ...`，卻不知道對應的 `id`，並沒有解決任意跳頁。

先根據產品需要選方案：連續瀏覽用遊標；淺層精確跳頁可以保留偏移分頁；高頻深層跳頁則用帶成本的錨點或物化結果。不能承諾既任意跳頁、結果實時不變，又始終是固定低成本。

## 遊標本身怎樣保持穩定

例如按 `created_at DESC, id DESC` 排序，下一頁使用上一頁末條的兩個值：

```sql
SELECT id, created_at, amount
FROM seller_bill
WHERE seller_id = :seller
  AND (created_at < :last_time
       OR (created_at = :last_time AND id < :last_id))
ORDER BY created_at DESC, id DESC
LIMIT :page_size;
```

需要匹配的索引如 `(seller_id, created_at, id)`。唯一的 `id` 打破相同時間的並列關係；不能把頁碼乘以頁大小得到的行序號，直接當作存在且連續的業務 `ID`。

## 支援任意定位的幾種方式

- **稀疏錨點**：快取某些頁起始位置，跳頁時找最近錨點，再掃描剩餘距離。錨點必須繫結篩選條件、排序和結果版本；資料變化後需要失效或重建。
- **結果快照**：先物化符合條件的有序 `ID` 列表或分段位置，再按頁讀取。適合賬單、報表等需要穩定結果的場景，代價是生成、儲存與有效期管理。
- **淺分頁或受控偏移**：限定時間範圍和最大頁碼，必要時先從覆蓋索引取出當頁 `ID` 再讀取詳情。這可減少寬行回表，但掃描大量偏移記錄的成本仍存在。

只記錄建立時間上界，未必凍結狀態變化、刪除和排序欄位更新。要求翻頁期間完全一致時，需要明確的快照或版本語義，而不是僅把時間戳編碼進遊標。

## 參考資料

- 國內：[PingCAP：分頁查詢](https://docs.pingcap.com/zh/developer/dev-guide-paginate-results/)：借鑑按排序鍵劃分分頁區間和預計算位置的做法，解釋頁錨點有額外生成成本。
- 國內：[阿里郵箱：遊標與偏移量分頁](https://mailhelp.aliyun.com/docs/guides/examples/pagination)：採用遊標必須繼承上次響應的位置這一契約，不能把頁碼自行換算成遊標。
- 國內：[JavaGuide：MySQL效能最佳化規範](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/mysql-high-performance-optimization-specification-recommendations.md)：採用覆蓋索引減少回表、只取所需欄位減少讀取與傳輸的機制，解釋先取當頁標識再讀詳情能節省什麼成本。
- 國內：[PingCAP：索引選擇](https://docs.pingcap.com/zh/tidb/stable/choose-index/)：借鑑索引讀取與回表的成本區分，解釋最佳化不能只看是否命中索引。
- 國外：[MySQL 8.4：LIMIT Query Optimization](https://dev.mysql.com/doc/refman/8.4/en/limit-optimization.html)：核對LIMIT與排序、索引讀取之間的關係，區分減少回表和消除偏移掃描。
- 國外：[PostgreSQL：LIMIT and OFFSET](https://www.postgresql.org/docs/current/queries-limit.html)：採用穩定排序與大偏移仍需計算跳過記錄的說明，解釋任意跳頁並非遊標自帶能力。

---

## [Q-2811] 索引有什麼優缺點，專案中為何建立這些索引？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2811
- **考點聚焦**：查詢收益與寫入維護成本。索引減少掃描並支援有序訪問，代價是空間與寫維護；按專案實際過濾、連線和排序設計列順序，用執行計劃與代表性資料驗證。

## 核心回答

索引以額外的資料結構換取更少的掃描，可加快過濾、連線及部分排序分組，也可用唯一索引約束重複資料。代價是佔用空間和快取，插入、刪除及相關欄位更新時還要維護索引，增加寫入與建索引成本。

專案中應該圍繞**高頻且重要的實際查詢**設計索引：先看過濾條件、排序、返回列和資料分佈，再確定列順序，用執行計劃與代表性資料驗證收益。索引不是越多越好，最佳化器也可能判斷全表掃描更便宜。

## 怎樣說明一個索引為什麼存在

例如聊天列表經常按會話查最近訊息，可以考慮以會話ID作為等值過濾字首，再安排建立時間和訊息ID以支援穩定排序。訊息ID用於同一時間戳下確定順序，避免分頁遺漏或重複。這個例子解釋的是查詢模式與索引的對應關係，並不預設每個專案都有同一張表。

若讀取列都能從索引取得，可以減少回表；但把大文字全部塞進索引通常會增大空間和維護成本。聯合索引列順序需同時考慮等值過濾、範圍和排序，選擇性只是因素之一，不能機械按“區分度最高列永遠最前”決定。

## 怎樣驗證取捨

先用`EXPLAIN`看選擇的索引、訪問方式、估算行數與額外排序；允許實際執行時，再用`EXPLAIN` `ANALYZE`核對真實行數、迴圈和耗時。對比時保持資料量、資料分佈與併發相近，並檢查寫入延遲、索引大小和冗餘索引。

## 追問

- **低區分度欄位一定不建索引嗎？** 不一定。與其他條件組合、覆蓋讀取或只查少數特殊值時仍可能有收益，應看實際成本。
- **為何建了不用？** 可能查詢返回比例很高、表很小、條件不匹配索引順序、存在型別轉換，或統計估算不同；先檢查計劃再定位原因。
- **唯一索引只為效能嗎？** 它還承擔資料約束，例如業務請求號防重，不能只按查詢次數判斷是否刪除。

## 參考資料

- 國內：[JavaGuide / Snailclimb：MySQL 索引詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/mysql-index.md)：參考索引減少掃描與寫放大、空間成本的比較，解釋正文中建立索引的收益與維護代價。
- 國內：[JavaGuide / Snailclimb：MySQL 執行計劃分析](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/mysql-query-execution-plan.md)：執行計劃的估算與實際行數、耗時說明如何驗證索引是否服務目標查詢。
- 國內：[聽風 / JavaGuide收錄：MySQL 高效能最佳化規範建議](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/mysql-high-performance-optimization-specification-recommendations.md)：借鑑索引維護和冗餘索引的討論，說明正文中如何評估寫入延遲、索引大小與冗餘；未把文中數量建議當作通用閾值。
- 國外：[MySQL / Oracle：How MySQL Uses Indexes](https://dev.mysql.com/doc/refman/8.4/en/mysql-indexes.html)：官方列出的索引用途說明為何索引是否有效取決於具體訪問方式和成本。
- 國外：[MySQL / Oracle：Multiple-Column Indexes](https://dev.mysql.com/doc/refman/8.4/en/multiple-column-indexes.html)：聯合索引示例解釋複合查詢為什麼要考慮列順序，而不是給每列各建一個索引。

---

## [Q-0245] 聯合索引 ABC 遇到 A=1、B>10、C=5 時如何生效，為什麼範圍條件會影響索引？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0245
- **考點聚焦**：範圍定位與後續列過濾。A 等值後 B 範圍可縮小掃描；C 通常不能繼續形成單一連續定位範圍，但可在索引層過濾，不能說完全失效。

## 核心回答

對按 `(A, B, C)` 排序的聯合 `B+` 樹索引，`A=1` 先鎖定相同 `A` 的區域，`B>10` 再限定掃描範圍；`C=5` 通常不能繼續把這個範圍縮成一個連續區間，因為不同 `B` 值下面的 `C=5` 分散在多個位置。但 `C` 並不是完全沒用：掃描索引時仍可檢查 `C`，符合條件才回表，或者在覆蓋索引中直接完成過濾。

因此要分清三件事：哪些列構造索引掃描邊界，哪些條件能在索引層過濾，以及查詢是否需要回表。不能一句“遇到範圍後面的列失效”把它們混在一起。

## 用具體排列理解

假設索引中依次有 `(1,11,2)`、`(1,11,5)`、`(1,12,1)`、`(1,12,5)`。`B>10` 的記錄連續，但滿足 `C=5` 的兩條記錄之間夾著不滿足條件的記錄。掃描仍要跨過這些位置，再檢查 `C`。

在 `InnoDB` 二級索引的適用條件下，`ICP`（索引條件下推）可先檢查索引上的 `C`，減少讀取完整行的次數。若查詢所需列已被索引覆蓋，可能根本不需要按主鍵回表，這與 `ICP` 又是不同的最佳化點。

## 如何檢查、怎樣調整索引

用 `EXPLAIN` 或適當環境下的 `EXPLAIN ANALYZE` 檢視實際訪問路徑、掃描與返回行數，結合 `Using index condition`、`Using index` 等資訊解釋，不能只看 `key_len` 就斷言每一列都用於同一種過濾。

若這類查詢很重要，可以評估 `(A,C,B)`：先處理兩個等值條件，再掃描 `B` 的範圍，通常能形成更窄的區間。但還要考慮其他查詢、排序和寫入成本，不能因為一道題就無條件調整索引。

這裡討論的是題幹明確的 `B>10`。其他比較符、組合條件、索引型別與最佳化器選擇需要單獨分析，不應把這個結論機械推廣到每一種範圍查詢。

## 參考資料

- 國內：[JavaGuide：MySQL索引](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/mysql-index.md)：採用聯合排序與回表成本的解釋，區分掃描、過濾和覆蓋索引。
- 國內：[JavaGuide：MySQL索引失效](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/mysql-index-invalidation.md)：採用範圍條件之後仍可過濾的分析；具體`MySQL`行為另按官方文件核對。
- 國內：[PingCAP：索引選擇](https://docs.pingcap.com/zh/tidb/stable/choose-index/)：借鑑索引讀取與回表的成本區分，解釋最佳化不能只看是否命中索引。
- 國內：[PingCAP：謂詞下推](https://docs.pingcap.com/zh/tidb/stable/predicate-push-down/)：採用儘早過濾降低後續讀取與處理成本的機制；不將`TiDB`運算元等同`MySQL` `ICP`。
- 國外：[MySQL 8.4：Range Optimization](https://dev.mysql.com/doc/refman/8.4/en/range-optimization.html)：核對複合索引如何構造範圍，以及遇到大於條件後的後續列範圍提取邊界。
- 國外：[MySQL 8.4：Index Condition Pushdown](https://dev.mysql.com/doc/refman/8.4/en/index-condition-pushdown-optimization.html)：核對`InnoDB`二級索引下推與減少完整行讀取的適用條件。

---

## [Q-0239] 長期聊天記錄深分頁為什麼慢，按月分頁如何改善？

- **難度**：進階 ｜ **題型**：專案深挖 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0239
- **考點聚焦**：深分頁掃描與遊標定位。OFFSET 越深需跳過越多記錄；按月縮小候選範圍，連續翻頁再用時間加唯一 ID 的遊標，避免月內仍深 OFFSET。

## 核心回答

深分頁慢的關鍵是**`OFFSET`前面的記錄仍需掃描並丟棄**，並不是資料庫能直接跳到任意第N行。頁碼越深，需要經過的索引項越多；如果還伴隨大量回表或排序，成本會進一步增加。

按月查詢把候選記錄限制在一個時間區間，可減少掃描和排序範圍；如果實際按月分割槽或分表且查詢能正確路由，還可減少訪問的資料集合。但月內繼續使用很深的`OFFSET`仍會慢，按月本身不是通用解法。

## 更適合聊天記錄的遊標

聊天通常按“繼續向前載入”瀏覽，可用上一頁末尾的建立時間和訊息ID作為遊標，在同一會話中查詢更早的一批。聯合索引圍繞會話過濾和時間、ID排序設計，避免每頁從最開始跳過大量記錄。

時間戳可能相同，因此需要唯一ID打破並列排序。跨月時保留同一套排序和遊標，正確處理空月份、月末邊界及時區；不要用客戶端頁碼推斷某月一定有固定數量的訊息。

## 按月方案怎樣驗證

同一張表加時間條件，需要索引支援範圍定位；若條件仍掃描大部分資料，收益可能有限。物理分割槽需要實際出現分割槽裁剪，分表則需要應用路由，兩者不能混稱為只要`WHERE`裡出現月份就生效。

對比時看掃描行數、回表、排序和尾部延遲，使用有長曆史、熱點會話和同時間戳訊息的資料。只報告淺頁耗時不能證明深分頁最佳化。覆蓋索引或延遲迴表可降低單次掃描代價，但不能消除`OFFSET`跳過數量增長。

## 追問

遊標分頁通常不能直接跳任意頁；如業務必須隨機跳頁或匯出完整歷史，可考慮搜尋定位、預計算邊界或後臺匯出，並明確一致性要求。瀏覽期間新訊息到達時，穩定排序與必要的查詢快照邊界可降低漏讀和重讀。

## 參考資料

- 國內：[JavaGuide / Snailclimb：MySQL 索引詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/mysql-index.md)：聯合索引與覆蓋索引部分解釋聊天記錄按會話和時間定位、先取少量標識再讀完整訊息的訪問路徑。
- 國內：[JavaGuide / Snailclimb：MySQL 執行計劃分析](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/mysql-query-execution-plan.md)：參考 rows、key 與 Extra 的解釋，說明正文中怎樣用執行計劃檢查深分頁的掃描量、排序和回表開銷。
- 國內：[聽風 / JavaGuide收錄：MySQL 高效能最佳化規範建議](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/mysql-high-performance-optimization-specification-recommendations.md)：借鑑覆蓋索引、顯式列清單與歷史資料歸檔的討論，解釋正文中減少訊息讀取成本和按月縮小候選範圍的思路。
- 國外：[MySQL / Oracle：LIMIT Query Optimization](https://dev.mysql.com/doc/refman/8.4/en/limit-optimization.html)：相同排序值的返回順序說明遊標為什麼需要附加唯一排序鍵。
- 國外：[MySQL / Oracle：Partition Pruning](https://dev.mysql.com/doc/refman/8.4/en/partitioning-pruning.html)：只訪問可能命中分割槽的解釋說明按月物理分割槽怎樣減少讀取，以及查詢條件為何必須支援裁剪。

---

## [Q-2543] 如何評估單表效能並決定分庫分表？

- **難度**：進階 ｜ **題型**：系統設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2543
- **考點聚焦**：單表瓶頸與分片成本。先用慢查詢與執行計劃找掃描、索引和鎖瓶頸，單表最佳化不足再按容量和吞吐評估分片；同時計算跨片查詢與事務的代價。

## 核心回答

**以核心查詢的延遲、吞吐和資料庫資源餘量判斷，不能只看表裡有多少行。** 我會按引數和讀寫型別找出高頻慢請求，核對執行計劃、實際掃描行數、回表與排序，並把鎖等待、連線池等待和磁碟 I/O 一起看。先判斷問題屬於一條查詢、一類訪問，還是整個例項已經達到資源上限。

單條查詢掃描範圍過大，優先最佳化索引、分頁和返回欄位。歷史資料拖累維護或熱點查詢時，先評估歸檔和分割槽。讀量明顯偏多可以評估讀副本和快取。核心查詢最佳化後，峰值寫入、儲存或維護視窗仍逼近單例項上限，並且訪問有穩定的分片鍵時，再比較分庫分表的成本。

## 用同一組負載做對照

1. **建立基線。** 按業務入口收集讀寫比例、峰值和常見引數。用具備相同資料分佈的環境壓測，記錄介面 P95/P99，並觀察 CPU、I/O、鎖等待、主從延遲和連線池排隊。單表資料量、索引體積、單行大小以及增長速度也要一起看。
2. **確認瓶頸在哪裡。** 例如訂單列表的高延遲來自查詢近期資料時掃描大量歷史行，可以先核對聯合索引和歸檔策略。若查詢已經能穩定走小範圍索引，峰值仍出現磁碟寫滿或大量更新排隊，應再確認資源競爭能否透過資料拆到獨立例項減輕。單個庫存行爭用高時，按使用者分庫可能仍保留同一個熱點庫存行。
3. **用同負載比較備選。** 在相同資料、引數和吞吐下比較最佳化前後尾延遲，繼續提高併發找到服務目標被突破的點。對水平拆分原型，還要測最忙分片、跨分片查詢和寫入失敗後的恢復，估算遷移、對賬和回滾的執行成本。

## 兩種結果對應不同決策

假設 3,000 萬行的訂單表在當前高峰只是“按買家取最近訂單”偶發慢。補齊相應索引後，如果訪問行數和 P99 回到目標內，寫入也還有餘量，這個規模仍可繼續監控增長。反過來，另一張只有幾百萬行的表可能主要寫入，並已因為磁碟、複製或長事務限制無法達到目標。如果寫入可由商戶等穩定業務鍵拆到不同節點，這才有理由透過分庫攤開寫入。

同庫分表可以縮小單個物理表或方便管理，但多個表仍共享例項的 CPU、磁碟和連線資源。如果目標是擴充套件一個例項承擔的寫吞吐，要檢查設計是否確實把負載路由到多個獨立例項。

## 參考資料

- 國內：[JavaGuide：讀寫分離和分庫分表詳解](https://javaguide.cn/high-performance/read-and-write-separation-and-library-subtable.html)：採用分片前排查 SQL、索引和例項資源的判斷條件。
- 國內：[美團技術團隊：美團配送系統架構演進實踐](https://tech.meituan.com/2018/07/26/peisong-sys-arch-evolution.html)：參考容量評估與場景壓測，以及分階段擴充套件和歸檔經驗。
- 國內：[美團技術團隊：大眾點評訂單系統分庫分表實踐](https://tech.meituan.com/2016/11/18/dianping-order-db-sharding.html)：參考單表容量、單叢集負載和實際擴充套件方案的不同觸發點。
- 國內：[小林 coding：索引常見面試題](https://xiaolincoding.com/mysql/index/index_interview.html)：參考查詢走索引後的寫入維護成本和適用邊界。
- 國外：[MySQL 8.4 Reference Manual：EXPLAIN](https://dev.mysql.com/doc/refman/8.4/en/explain.html)：核對計劃估算與實際執行行數、用時及迴圈次數分別提供的證據。
- 國外：[Azure Architecture Center：Sharding Pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/sharding)：參考容量、查詢模式、重分片和運營複雜度的取捨。

---

## [Q-0230] 資料庫鎖與死鎖。

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0230
- **考點聚焦**：鎖衝突與迴圈等待。鎖讓衝突操作等待；事務按相反順序拿鎖可形成等待環，統一加鎖順序、縮短事務並對死鎖回滾重試。

## 核心回答

資料庫鎖用於協調併發訪問，避免不相容的操作同時破壞資料約束。以`MySQL` `InnoDB`為例，既有記錄和範圍相關的鎖，也有表級意向鎖、後設資料鎖等；鎖的實際範圍受語句、索引和隔離級別影響。

**死鎖是多個事務互相等待對方持有的鎖，形成等待環**。例如事務A先鎖賬戶1、再等賬戶2，事務B先鎖賬戶2、再等賬戶1，雙方都不能繼續。它不同於單純等待一個最終會結束的長事務。

## 先區分幾類機制

記錄鎖保護索引記錄；間隙鎖保護索引記錄之間的間隙，主要限制插入；`Next-Key Lock`結合記錄和前方間隙。不是每次查詢都加這三類鎖，唯一鍵等值查詢、範圍查詢以及`RC/RR`隔離級別的行為不同。

共享鎖與排他鎖表達相容關係：排他鎖會阻止其他不相容加鎖，但普通`MVCC`快照讀通常無需因這把記錄鎖等待。鎖定讀則讀取當前可用資料並獲取相應鎖，事務提交或回滾後釋放相關事務鎖。

意向鎖表明事務準備在表內獲取某類行鎖，便於協調錶鎖；後設資料鎖保護表結構訪問，`DDL`等待也可能來自長事務，不能把所有“資料庫卡住”都當行鎖死鎖。

## 死鎖怎樣處理

統一多資源加鎖順序，縮短事務，減少掃描和持鎖範圍，不在事務中等待外部服務。`InnoDB`通常會檢測死鎖並回滾一個受害者，應用仍需識別錯誤、清理當前事務，必要時在冪等基礎上有限重試。

排查時檢視死鎖記錄、持鎖與等待語句、事務持續時間及實際索引掃描範圍。單純增大鎖等待超時不能消除等待環；降低隔離級別也不能保證不再死鎖。

## 追問

應用使用版本號樂觀更新，資料庫底層執行更新仍可能用鎖。樂觀策略解決的是併發衝突的檢測方式，並不意味著多語句事務絕無死鎖。

## 參考資料

- 國內：[JavaGuide / Snailclimb：介面冪等性設計詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/high-availability/idempotency.md)：借鑑版本號條件更新與鎖定讀的對比，解釋正文中樂觀併發控制和悲觀鎖如何落實到業務更新。
- 國內：[JavaGuide / Snailclimb：MySQL 事務隔離級別詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/transaction-isolation-level.md)：快照讀和當前讀的區別說明普通查詢為何不能代替需要保護後續修改的鎖定讀。
- 國內：[小林 coding：MySQL 有哪些鎖？](https://xiaolincoding.com/mysql/lock/mysql_lock.html)：參考行鎖與事務的說明，解釋正文中鎖範圍的判斷依據及縮短持鎖時間的原因。
- 國外：[MySQL / Oracle：Locking Reads](https://dev.mysql.com/doc/refman/8.4/en/innodb-locking-reads.html)：鎖定讀與計數器示例說明悲觀併發控制如何保護先讀後改，以及事務結束時如何釋放鎖。
- 國外：[MySQL / Oracle：Deadlocks in InnoDB](https://dev.mysql.com/doc/refman/8.4/en/innodb-deadlocks.html)：依據加鎖順序與死鎖受害者回滾的說明，補充正文中統一加鎖順序、回滾與有限重試的處理。

