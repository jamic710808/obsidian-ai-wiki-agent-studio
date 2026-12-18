---
title: "演算法與程式設計題｜動態規劃、貪心與回溯"
category: "coding"
topic: "動態規劃、貪心與回溯"
questionCount: 14
source: "https://github.com/didilili/mianstack"
---

# 演算法與程式設計題｜動態規劃、貪心與回溯

本原件完整彙整面棧 MianStack「**演算法與程式設計題 → 動態規劃、貪心與回溯**」專題下全部 **14 篇已作答精華題解**（繁體中文版）。

---

## [Q-0983] 角色每秒先受傷後回血，可開啟一段連續無敵且不能回血的技能，判斷能否存活到戰鬥結束。

- **難度**：深入 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0983
- **考點聚焦**：時序生存約束與技能視窗。每秒先查受傷後是否仍活，再回血；列舉技能視窗，用字首和與最低血量資訊驗證技能前後，不能只看終值。

## 核心回答

這道題不能只檢查戰鬥結束時的血量，也不能只把每秒合併成“回血減傷害”：**角色在當秒受傷後若血量已經不大於 0，就沒有機會再接受回血。** 可以列舉技能開始時間，用淨變化字首和，以及受傷後最低血量的字首、字尾最小值，把每個方案的檢查降為 O(1)，總時間 O(n)。

下面按這些條件實現：初始血量為 `m`，傷害與回血均非負，沒有額外的血量上限；技能最多開一次，從某秒受傷前開始，連續 `k` 秒同時跳過傷害和回血，血量全程嚴格大於 0。技能持續到戰鬥結束之後的部分不影響結果。函式返回布林值，需要輸出時再對應成 `yes` 或 `no`。

## 把完整過程轉成兩個量

用從 0 開始的下標，定義淨變化字首和：

```text
P[0] = 0
P[i+1] = P[i] + b[i] - a[i]
```

不使用技能時，第 `i` 秒受傷後的血量為：

```text
low[i] = m + P[i] - a[i]
```

因為隨後回血 `b[i] >= 0`，只要所有受傷後的血量都大於 0，該段就能存活。即使不使用技能的過程會死亡，也可以把 `P[i]`、`low[i]` 當成代數基準預先計算；實際可行性由後面的條件檢查。

## 列舉無敵視窗如何檢查

假設跳過左閉右開區間 `[left, right)`，其中 `right = left + k`。這段原本的淨變化為 `skipped_delta = P[right] - P[left]`。跳過後：

- 視窗之前，血量與原過程相同，要求 `pre_min[left] > 0`。
- 視窗之內，傷害與回血都不發生，血量保持在進入視窗時的正值。
- 視窗之後，所有血量相對原過程統一減少 `skipped_delta`，要求 `suf_min[right] - skipped_delta > 0`。

預處理字首最小值、字尾最小值後，這兩項都能 O(1) 檢查。空字首或空字尾的最小值記為正無窮。

注意 `skipped_delta` 可以為正。跳過一段淨回血區間，會讓後續血量更低，所以不能一律把無敵看成增加血量。

當 `k >= n` 時，從戰鬥開始覆蓋全程即可。若 `k < n`，只列舉完整落在戰鬥中的長度 `k` 視窗也足夠：任何向戰鬥結束後延伸的可行視窗，都可以提前到 `[n-k, n)`，角色在更早的開始時刻仍活著，此後一直無敵直到結束。

## Python 實現

```python
def can_survive(m, damage, heal, k):
    n = len(damage)
    if len(heal) != n or k < 0:
        raise ValueError("invalid lengths or duration")
    if any(x < 0 for x in damage) or any(x < 0 for x in heal):
        raise ValueError("damage and heal must be nonnegative")
    if m <= 0:
        return False
    if n == 0 or k >= n:
        return True

    prefix = [0] * (n + 1)
    low = [0] * n
    for i in range(n):
        low[i] = m + prefix[i] - damage[i]
        prefix[i + 1] = prefix[i] + heal[i] - damage[i]

    inf = float("inf")
    pre_min = [inf] * (n + 1)
    suf_min = [inf] * (n + 1)
    for i in range(n):
        pre_min[i + 1] = min(pre_min[i], low[i])
    for i in range(n - 1, -1, -1):
        suf_min[i] = min(suf_min[i + 1], low[i])

    if pre_min[n] > 0:
        return True
    for left in range(n - k + 1):
        right = left + k
        skipped_delta = prefix[right] - prefix[left]
        if pre_min[left] > 0 and suf_min[right] - skipped_delta > 0:
            return True
    return False
```

字首和、兩側最小值和視窗列舉都只各遍歷常數次，時間複雜度 O(n)，額外空間 O(n)。`k=0` 等價於沒有技能；空戰鬥和非正初始血量也單獨處理。

## 用例子檢查先後順序

初始血量 3，傷害為 `[4, 1, 5]`，回血為 `[0, 10, 0]`，技能持續 1 秒。若在第一秒開啟技能，血量保持 3；第二秒先降為 2，再恢復到 12；第三秒降為 7，可以存活。若只盯著最大的傷害 5，把技能留到第三秒，第一秒已經死亡。

把上述三秒按“受傷、判生死、回血”的次序展開：

> 📎 圖解說明：第一秒開技能可活到最後，若把技能留給第三秒則第一秒已死亡（原圖見 GitHub：`assets/questions/Q-0983/survival-timeline-cb4ca9f730.svg`）

這裡只比較正文給出的兩個技能時機。受傷後不大於 0 就終止，後面的回血不能挽救本秒已死亡的角色；演算法仍需檢查所有候選視窗。

再看初始血量 5、當秒傷害 5、隨後回血 100，且沒有技能的情況：受傷後恰好為 0，應判定死亡，不能因為最終淨變化為正而透過。

本解法依賴血量變化可以線性相加。若增加最大血量、技能期間仍可回血、技能次數或觸發時機等條件，需要重新推導狀態，不能直接沿用“字尾統一平移”的公式。

## 參考資料

- 國內：[OI Wiki：字首和與差分](https://oi-wiki.org/basic/prefix-sum/)：依據字首和的區間差分公式，推導正文中被技能跳過視窗的淨變化。
- 國內：[labuladong：小而美的演算法技巧：字首和陣列](https://labuladong.online/zh/algo/data-structure/prefix-sum/)：依據 n+1 字首陣列與半開端點的定義，確定正文中視窗和及 low[i] 的下標關係。
- 國內：[WeThinkIn：和為K的連續子陣列：字首和與列舉](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/大厂高频面试题（实时更新）/百度高频面试题.md)：依據區間淨變化可正可負的性質，解釋正文中跳過淨回血視窗反而降低後續血量的情況。
- 國外：[USACO Guide：Introduction to Prefix Sums](https://usaco.guide/silver/prefix-sums)：借鑑線性預處理與常數查詢，說明正文中每個技能視窗只查兩側最小值、總計 O(n) 的最佳化。
- 國外：[cp-algorithms：Sparse Table](https://cp-algorithms.com/data_structures/sparse-table.html)：參考靜態區間最值的預處理思路，說明正文中僅查詢字首與字尾時使用掃描即可得到最小值的原因。

---

## [Q-0020] 求最長遞增子序列。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0020
- **考點聚焦**：子序列狀態與最小末尾最佳化。dp[i] 取所有更小前項的最優長度加一；要降到 O(n log n)，維護各長度的最小末尾並二分替換。

## 核心回答

最長遞增子序列要求保留原陣列中的相對順序，可以跳過元素，但相鄰選中元素必須**嚴格增大**。通常先求長度；例如 `[3, 5, 6, 2, 4, 7]` 的答案是 4，可以選 `[3, 5, 6, 7]`。

有兩種常用解法：

- **動態規劃，O(n²)：** `dp[i]` 表示以 `nums[i]` 結尾的最長遞增子序列長度。列舉前面的 `j`，若 `nums[j] < nums[i]`，就用 `dp[j] + 1` 更新。答案取整個 `dp` 的最大值。
- **最小結尾加二分，O(n log n)：** `tails[k]` 儲存已處理字首中，長度為 `k + 1` 的遞增子序列所能取得的最小結尾。依次處理每個值，用它替換第一個大於等於它的結尾；沒有這樣的結尾就追加。最後 `tails` 的長度就是答案。

兩種方法都使用 O(n) 額外空間。`tails` 是不同長度的最優結尾記錄，**不一定是一條真實子序列**。

## 先用動態規劃把狀態講清楚

以 `nums[i]` 結尾的子序列，前一個元素只能來自 `j < i` 且 `nums[j] < nums[i]` 的位置。因此初始化每項為 1，再對這些位置取最大值：

`dp[i] = max(1, 所有满足条件的 dp[j] + 1)`。

從左向右計算，才能使用已經求出的前置狀態。最終取 `max(dp)`，不能只返回最後一項。例如 `[1, 2, 3, 0]` 中，最後一個位置的長度是 1，整體答案卻是 3。

```python
def lis_length_dp(nums: list[int]) -> int:
    if not nums:
        return 0

    dp = [1] * len(nums)
    for i in range(len(nums)):
        for j in range(i):
            if nums[j] < nums[i]:
                dp[i] = max(dp[i], dp[j] + 1)
    return max(dp)
```

程式碼對空陣列返回 0；非空陣列至少可以選一個元素。它不修改輸入，雙層迴圈的時間複雜度是 O(n²)。

## 怎樣最佳化到 O(n log n)

同樣長度的遞增子序列，結尾越小，後續能接上的數越多。因此不必儲存所有候選，只需記錄每個長度對應的最小結尾。

`tails` 本身嚴格遞增，可以二分查詢第一個 `>= x` 的位置 `pos`：

- 若 `pos > 0`，前一個結尾小於 `x`，所以存在長度為 `pos` 的子序列能接上 `x`。
- 若找到了位置，就把該長度的結尾替換成 `x`。得到更小或相同的結尾，不會降低以後接續的機會。
- 若 `pos == len(tails)`，說明 `x` 大於所有已記錄結尾，可以把當前最長長度增加 1。

`Python` 的 `bisect_left` 正好返回這個位置。這裡是替換或末尾追加，不能用有序插入把陣列長度每次都增加。

```python
from bisect import bisect_left


def lis_length(nums: list[int]) -> int:
    tails = []
    for x in nums:
        pos = bisect_left(tails, x)
        if pos == len(tails):
            tails.append(x)
        else:
            tails[pos] = x
    return len(tails)
```

以 `[3, 5, 6, 2, 4, 7]` 為例，`tails` 依次變成：

`[3]`、`[3, 5]`、`[3, 5, 6]`、`[2, 5, 6]`、`[2, 4, 6]`、`[2, 4, 6, 7]`。

長度是 4，但最後的 `[2, 4, 6, 7]` 不是原陣列的子序列，因為 6 出現在 2 和 4 前面。演算法儲存的是各長度各自的候選結尾，不保證這些候選來自同一條鏈。

## 常見追問

**為什麼是第一個大於等於，而不是第一個嚴格大於？**

本題要求嚴格遞增，相同數字不能延長長度。處理 `[2, 2, 2]` 時，三個 2 都替換第一個位置，答案為 1。如果求最長非遞減子序列，才改為尋找第一個嚴格大於的位置，讓相等元素可以接續。

**如果要返回具體子序列呢？**

動態規劃中可以記錄每個位置的前驅，從最大 `dp` 對應位置倒推。二分法則額外維護各長度結尾的原陣列下標，以及每個元素接續時的前驅下標；最終沿最長結尾的前驅鏈回溯，不能直接返回 `tails`。

**能否先排序再求？**

不能直接排序原陣列，那會改變下標順序，把問題變成另一道題。例如 `[3, 2, 1]` 的答案是 1，排序後卻變成長度為 3 的遞增陣列。

## 參考資料

- 國內：[Doocs：最長遞增子序列](https://github.com/doocs/leetcode/blob/main/solution/0300-0399/0300.Longest%20Increasing%20Subsequence/README.md)：借鑑按結尾定義的 DP 狀態與轉移，解釋正文中比較更小前置元素並對所有結尾取最大值的原因。
- 國內：[程式碼隨想錄：300. 最長遞增子序列](https://programmercarl.com/algo/dynamic-programming/0300-longest-increasing-subsequence.html)：參考狀態初始化與遍歷方向，說明正文中不連續子序列的 O(n²) 動態規劃及不能只取最後一項的邊界。
- 國內：[labuladong：動態規劃設計——最長遞增子序列](https://labuladong.online/zh/algo/dynamic-programming/longest-increasing-subsequence/)：動態規劃與二分查詢兩種解法的推導，說明為什麼保留各長度的較小結尾能夠支援後續擴充套件。
- 國外：[LeetCode：Longest Increasing Subsequence](https://leetcode.com/problems/longest-increasing-subsequence/)：依據嚴格遞增和重複值的題意，說明正文中相等元素只能替換、不能延長長度的要求。
- 國外：[Python 文件：bisect](https://docs.python.org/3/library/bisect.html)：依據 bisect_left 與 bisect_right 的邊界，解釋正文中嚴格遞增使用左插入點並執行替換而非有序插入的原因。

---

## [Q-0092] 如何計算兩個字串的編輯距離？

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0092
- **考點聚焦**：編輯操作與二維狀態轉移。按插入、刪除、替換各成本1做二維 DP；末字元相同沿用左上，不同取三種操作最小值加1，空串初始化長度。

## 核心回答

通常按 `Levenshtein` 編輯距離回答：允許**插入、刪除、替換一個字元，每次成本為 1**，求把一個字串變成另一個的最少次數。它不包含“交換相鄰字元算一次”這種額外操作。

用動態規劃，定義 `dp[i][j]` 為把 `word1` 前 i 個字元變成 `word2` 前 j 個字元的最小成本。兩個末尾字元相同，就沿用左上角；不同，就從刪除、插入和替換三種選擇中取最小成本，再加 1。空串對應首行和首列，分別初始化為目標或源字首的長度。

完整表需要 O(mn) 時間和空間。只求距離時，每個狀態只依賴上一行和當前行前一項，可以滾動儲存兩行，把額外空間降到 O(min(m, n) + 1)。

## 狀態和三種轉移怎樣對應

先把問題固定為“將 `word1` 轉成 `word2`”，就不容易把操作方向說反。

- **末尾相同：** `dp[i][j] = dp[i - 1][j - 1]`，這兩個字元可以直接匹配。
- **刪除源串末尾：** 從 `dp[i - 1][j]` 轉移，成本加 1。
- **插入目標串末尾：** 先把源字首變成目標的前 j − 1 個字元，再補最後一個，即 `dp[i][j - 1] + 1`。
- **替換源串末尾：** 先匹配兩邊更短的字首，再替換當前字元，即 `dp[i - 1][j - 1] + 1`。

末尾不同時，取後三項的最小值。二維狀態按 i、j 遞增計算，確保左邊、上邊和左上邊都已求出。最後返回完整長度對應的 `dp[m][n]`，不是表中的全域性最小值。

邊界也來自狀態定義：`dp[0][j] = j` 表示空串需要插入 j 次；`dp[i][0] = i` 表示刪除 i 次；`dp[0][0] = 0`。

## Python 實現：保留兩行

下面把較短的字串放在列方向。三種操作成本相同，距離具有對稱性，因此交換兩串不會改變答案。

```python
def edit_distance(word1: str, word2: str) -> int:
    if len(word1) < len(word2):
        word1, word2 = word2, word1
    if not word2:
        return len(word1)

    previous = list(range(len(word2) + 1))
    for i, source_char in enumerate(word1, 1):
        current = [i]
        for j, target_char in enumerate(word2, 1):
            if source_char == target_char:
                current.append(previous[j - 1])
            else:
                current.append(
                    1 + min(previous[j], current[j - 1], previous[j - 1])
                )
        previous = current
    return previous[-1]
```

`previous[j]` 是上一行同列，`current[j - 1]` 是本行左側，`previous[j - 1]` 是左上角。每一行都重新把第 0 列設為 i，避免把空目標串的邊界丟掉。

每行完成後再替換 `previous`，仍然只同時保留兩行。空串分支直接返回長度；兩個非空字串的時間複雜度為 O(mn)，額外空間為 O(min(m, n) + 1)。

## 例子怎樣檢查

把 `cat` 變成 `cut`，保留 c 和 t，將 a 替換成 u，距離是 1。把 `cat` 變成 `at`，刪除 c，距離也是 1。

`ab` 變成 `ba` 的距離是 2，例如替換兩個位置；本題沒有一次交換操作。兩個相同字串距離為 0；空串變成 `abc` 的距離為 3。這些樣例分別檢查替換、刪除、操作定義、相同字元和邊界。

## 常見追問

**只用一行還能算嗎？**

可以，但從左向右更新時，舊的左上角會被覆蓋，需要額外變數儲存。兩行寫法更容易說明每個值的來源，空間階數相同。若改成倒序更新，又會缺少本行已經求出的左側狀態，不能直接照搬其他 DP 的倒序技巧。

**要返回具體修改步驟怎麼辦？**

可以保留完整 DP 表和轉移選擇，從右下角回溯。相同末尾走左上，刪除走上方，插入走左方，替換走左上方。多個轉移同樣最優時，可以任選一條或定義穩定的優先順序。當前滾動實現只返回距離，沒有保留這條路徑。

**插入、刪除、替換的代價不同呢？**

把各轉移的加 1 換成對應成本，首行首列也按各自成本累計。此時距離未必對稱，不能直接交換兩串來節省列空間；要同步調整方向和代價。若允許相鄰交換，還需要相應的新狀態轉移，不能僅修改一個成本值。

## 參考資料

- 國內：[Doocs：Edit Distance](https://github.com/doocs/leetcode/blob/main/solution/0000-0099/0072.Edit%20Distance/README.md)：參考字首狀態、三類編輯轉移與空串邊界，說明正文中字元下標和字首長度的對應。
- 國內：[程式碼隨想錄：編輯距離](https://github.com/youngyangyang04/leetcode-master/blob/master/problems/0072.编辑距离.md)：依據刪除、插入、替換對應的子問題，解釋正文中各轉移方向及取最小成本的原因。
- 國內：[Hello 演算法：編輯距離問題](https://www.hello-algo.com/chapter_dynamic_programming/edit_distance_problem/)：借鑑字首縮小與左、上、左上依賴，解釋正文中滾動陣列不能提前覆蓋舊左上角的原因。
- 國外：[LeetCode：Edit Distance](https://leetcode.com/problems/edit-distance/)：依據三類編輯操作與空串約束，說明正文中相鄰交換不算一次編輯的題意邊界。
- 國外：[NIST DADS：Levenshtein distance](https://xlinux.nist.gov/dads/HTML/Levenshtein.html)：依據插入、刪除、替換所定義的距離，確定正文采用 Levenshtein 距離而不包含交換操作。

---

## [Q-1646] 求全排列。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1646
- **考點聚焦**：選擇回溯與同層去重。回溯每位置選未用元素，結束儲存副本，返回撤標記；重複元素排序並跳過同層重複，按題設選擇是否去重。

## 核心回答

**從左到右填每個位置，用回溯嘗試所有選擇。** 維護當前排列和每個下標的使用標記。選一個沒用過的元素放進當前排列，遞迴填下一位，返回時移除該元素並撤銷標記。填滿後儲存當前排列的副本。如果元素可能重複，且要求按數值去重，就先排序。每次填一個位置時，對同一個值只從最靠左的未使用副本展開一次。

## 重複值怎麼跳過？

假設輸入是 `[2, 1, 1]`，排序後把兩個 `1` 暫時叫作 `1a` 和 `1b`。

- 在空路徑下，選 `1a` 或 `1b` 開頭，下一步能選的數值都只剩 `1` 和 `2`。保留 `1a` 開頭的分支即可。
- 在路徑 `[1a]` 下，`1b` 可以繼續用，得到 `[1, 1, 2]`。如果選擇 `2`，則得到 `[1, 2, 1]`。
- 在路徑 `[2]` 下，兩個 `1` 都還可用，先選 `1a`，再遞迴選 `1b`，得到 `[2, 1, 1]`。

因此，當相鄰的兩個值相等，且前一個下標還未使用，就跳過後一個。**這個判斷只限制相等元素的使用順序**，一條完整排列仍會包含輸入中同一值的全部副本。

## Python 實現

下面返回所有不同的數值排列，使用排序後的副本。元素互不相同時，可以省去排序和相鄰值的判定，直接按未使用下標列舉。

```python
def permute_unique(nums):
    values = sorted(nums)
    used = [False] * len(values)
    path = []
    result = []

    def backtrack():
        if len(path) == len(values):
            result.append(path.copy())
            return

        for i, value in enumerate(values):
            if used[i]:
                continue
            if i > 0 and value == values[i - 1] and not used[i - 1]:
                continue

            used[i] = True
            path.append(value)
            backtrack()
            path.pop()
            used[i] = False

    backtrack()
    return result


assert permute_unique([2, 1, 1]) == [[1, 1, 2], [1, 2, 1], [2, 1, 1]]
```

## 為什麼不漏也不重？

在任意遞迴呼叫中，`used` 恰好標記當前路徑已經選過的下標。每個合法的數值排列都可以按這個規則生成：第幾次遇到某個值，就取該值從左數第幾個副本。每一步都能找到可用的下標，遞迴會走到完整路徑。相等值的副本順序已經固定，同一個數值排列也就只有一條下標路徑。

空輸入的唯一排列是空序列，這段程式碼返回 `[[]]`。儲存結果時用 `path.copy()`，否則後續撤銷選擇會修改已儲存的列表。

## 複雜度

設長度為 `n`，實際有 `P` 個不同排列。每個完整排列要複製 `n` 個元素。所有元素互異時有 `n!` 個結果，且非葉節點總數為 `O(n!)`，每個非葉節點掃 `n` 個下標，所以最壞時間為 `O(n × n!)`。出現重複會減少展開分支，仍需掃描候選下標。比如所有值相同時，雖然只有一個結果，這段程式碼仍會在 `n` 層分別掃描 `n` 個下標。

返回結果佔 `O(n × P)` 空間。排序副本、使用標記、路徑和遞迴棧合計佔 `O(n)` 額外空間。各值出現次數為 `c₁、c₂、…` 時，`P` 等於 `n!` 除以各出現次數的階乘之積。

## 參考資料

- 國內：[程式碼隨想錄：全排列 II](https://programmercarl.com/algo/backtracking/0047-permutations-ii.html)：參考已用下標與同層重複分支的區分，以及最壞時間要計入複製結果。
- 國內：[Hello 演算法：全排列問題](https://github.com/krahets/hello-algo/blob/main/docs/chapter_backtracking/permutations_problem.md)：參考普通排列的選擇、儲存副本與恢復狀態，以及重複值的等價分支如何產生。
- 國內：[Doocs：全排列 II](https://github.com/doocs/leetcode/blob/main/solution/0000-0099/0047.Permutations%20II/README.md)：參考每次遞迴填一個位置，核對使用標記、終止條件和掃描所有下標的實現。
- 國內：[liweiwei1419：全排列 II 題解](https://liweiwei1419.github.io/leetcode-solution-blog/leetcode-problemset/backtracking/0047-permutations-ii.html)：參考排序後跳過「前一個相等且未選」的條件，解釋為何剪掉重複分支仍可在後續位置用完所有副本。
- 國外：[Stanford CS106B：Lecture Notes Mon 4/22](https://web.stanford.edu/class/archive/cs/cs106b/cs106b.1196/notes/lecture10.html)：參考用遞迴決策樹組織全排列，並說明選擇、深入和撤銷各自的作用。
- 國外：[University of Illinois Math 413：Permutations and Combinations of Multisets](https://ayong.web.illinois.edu/Fall2026Math413/lecture5.html)：核對有重複值時的排列計數，說明區分副本下標為何會重複計數。

---

## [Q-0617] 求兩個序列的最長公共子序列。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0617
- **考點聚焦**：字首狀態與非連續匹配。dp[i][j] 表字首 LCS 長度，相同取左上+1，不同取上/左最大；不要求連續，空字首為0。

## 核心回答

**用二維動態規劃求最大長度，再沿著表還原任意一個最長公共子序列。** 設 `dp[i][j]` 為第一個序列前 `i` 項和第二個序列前 `j` 項的最長公共子序列長度。任一字首為空時長度為 0。末項相等時取左上格加 1，末項不等時取上方和左方的較大值。右下格給出最長長度，從那裡沿轉移方向往回走就能找出具體元素。

子序列可以跳過元素，保留的元素要維持原來的相對順序。先確認輸出要求。下面返回具體序列，若題目只要長度，填完表直接讀右下格即可。

## 為什麼遞推成立？

- **末項相等。** 可以在兩個更短字首的最優解後接上這個元素，所以能達到左上格加 1。反過來，任意公共子序列去掉最後一項後，都可以放進這兩個更短的字首。因為只要用到了某個字首的末項，它就是最後匹配的元素。因此長度最多也是左上格加 1。
- **末項不等。** 如果公共子序列同時用了兩邊的末項，它們就得匹配到最後一個位置。兩者不同，所以至少有一邊的末項要跳過。分別跳過一邊取最優，再比較長度。

## Python 實現

```python
def longest_common_subsequence(first, second):
    rows, cols = len(first), len(second)
    if rows == 0 or cols == 0:
        return []

    dp = [[0] * (cols + 1) for _ in range(rows + 1)]
    for i in range(1, rows + 1):
        for j in range(1, cols + 1):
            if first[i - 1] == second[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])

    result = []
    i, j = rows, cols
    while i > 0 and j > 0:
        if first[i - 1] == second[j - 1]:
            result.append(first[i - 1])
            i -= 1
            j -= 1
        elif dp[i - 1][j] >= dp[i][j - 1]:
            i -= 1
        else:
            j -= 1

    result.reverse()
    return result


assert longest_common_subsequence("cabac", "abc") == ["a", "b", "c"]
assert longest_common_subsequence([4, 1, 2, 1], [1, 4, 1, 1]) == [4, 1, 1]
assert longest_common_subsequence([], [1]) == []
```

長度表按行從左到右填，此時左、上、左上三格都已算好。回溯碰到相等元素就收下並走左上，遇到不同元素就移到長度較大的那一格。上方與左方一樣長時，走任意一個都可以還原出最優解。比如 `"ab"` 和 `"ba"` 都能取到長度 1，程式碼固定先往上，返回 `["a"]`。同一個值可以在結果裡重複，每次匹配都使用兩個序列中各自的新位置。

設兩個非空序列長度是 `n` 和 `m`，下標訪問和元素比較視為常數操作。填表用時 **O(nm)**，回溯最多走 `n + m` 步，合計 **O(nm)**。輔助空間 **O(nm)**，不含返回序列。若只求長度，用相鄰兩行滾動更新即可，短序列放在列上時輔助空間是 **O(min(n, m))**。上面的普通回溯要讀取已填的行，所以實現保留整張表。

## 參考資料

- 國內：[OI Wiki：動態規劃基礎](https://oi-wiki.org/dp/basic/#最长公共子序列)：核對以兩個一般序列的字首長度定義狀態，採用空字首、三方向依賴和右下格的長度含義。
- 國內：[程式碼隨想錄：1143. 最長公共子序列](https://github.com/youngyangyang04/leetcode-master/blob/b43def349578bdbda371f00da505d3099374910d/problems/1143.最长公共子序列.md)：參考初始化、遍歷順序和滾動實現，解釋當前格的依賴與只求長度時的空間壓縮。
- 國內：[RBook：最長公共子序列](https://rbook.roj.ac.cn/dynamic_programming/lcs/index.html)：參考第 5 節末項相等的證明和第 6 節回溯，說明匹配後為何可以走左上並將結果反轉。
- 國內：[力扣：1143. 最長公共子序列](https://leetcode.cn/problems/longest-common-subsequence/)：核對公開練習只要求長度，採用保持相對順序的定義，以及無公共元素時長度為零的邊界。
- 國外：[MIT 6.006：Longest Common Subsequence](https://courses.csail.mit.edu/6.006/fall11/handouts/recitation11-19.pdf#page=1)：據第 1 節字首狀態、空字首及自底向上分析，核對末項不等的兩種子問題和填表時間。
- 國外：[Princeton COS 226：Dynamic Programming](https://www.cs.princeton.edu/courses/archive/fall24/cos226/lectures/DynamicProgramming-IntroCS.pdf)：參考字尾表回溯圖，把可選前驅和平局處理轉成正文的字首方向，核對最多移動 n + m 步。

---

## [Q-0106] 如何解決買賣股票 II 問題？

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0106
- **考點聚焦**：正差價貪心與交易約束。不限交易、最多持一股且無手續費時，累加相鄰兩天的正差價；下跌段不計收益。

## 核心回答

買賣股票II允許不限次數交易，但任意時刻最多持有一股，且沒有手續費、冷凍期。最直接的解法是**累加所有相鄰兩天的正差價**：上漲就計入收益，下跌不持有；一次遍歷即可，時間複雜度 `O(n)`，額外空間 `O(1)`。

例如 `[7,1,5,3,6,4]` 的正差價是4和3，最大利潤為7。連續上漲時，逐日累加與低點買入、最高點賣出的收益相同，並不需要實際每天賣掉再買回來。

## 為什麼這個貪心正確

任意一次從第a天買入、第b天賣出的利潤，都能拆成這段時間內的相鄰差價之和：

`prices[b]-prices[a] = (prices[a+1]-prices[a]) + … + (prices[b]-prices[b-1])`。

持倉最多一股意味著任何一個相鄰區間最多貢獻一次漲跌。無論怎樣交易，總利潤都不可能超過“所有正差價之和”；而把連續上升區間合併成一次買入賣出，就能恰好得到這份收益。因此它既是上界，也確實可達到。

這裡依賴交易次數不限、沒有額外交易費用或等待限制。演算法是在已知完整價格序列下求最優值，不是預測未來價格的交易策略。

## Python實現

```python
def max_profit(prices):
    profit = 0
    for i in range(1, len(prices)):
        gain = prices[i] - prices[i - 1]
        if gain > 0:
            profit += gain
    return profit
```

從下標1開始，避免把第0天與不存在的前一天比較。單個價格、全相等或持續下跌都返回0；這個實現也自然支援空陣列。無需排序，排序會破壞買賣必須遵守的時間順序。

## 也可以怎樣用動態規劃解釋

定義處理完當天後的兩個狀態：`cash` 是不持股的最大收益，`hold` 是持有一股時的最大現金餘額。買入會扣除股價，賣出會增加股價，因此對當天價格p：

- `new_cash = max(cash, hold+p)`：繼續不持股，或今天賣出。
- `new_hold = max(hold, cash-p)`：繼續持股，或今天買入。

初始化為第一天不買時 `cash=0`、買入時 `hold=-prices[0]`；最終返回不持股的 `cash`。下面保留昨日兩個狀態計算今日，便於以後加入其他約束：

```python
def max_profit_dp(prices):
    if not prices:
        return 0
    cash, hold = 0, -prices[0]
    for i in range(1, len(prices)):
        price = prices[i]
        next_cash = max(cash, hold + price)
        next_hold = max(hold, cash - price)
        cash, hold = next_cash, next_hold
    return cash
```

這個版本同樣是 `O(n)` 時間、`O(1)`額外空間。貪心更短，動態規劃則清楚表達了持倉與動作，方便回答變形題。

## 常見追問

**和股票I有什麼區別？**

股票I只允許一筆交易，需要找先買後賣的最大價差；股票II可在不同上升區間反覆交易。比如 `[1,3,2,4]`，一筆最多賺3，多筆可以賺4。

**有手續費或冷凍期，還能直接累加正差價嗎？**

不能直接套用。手續費會讓拆成多筆交易改變成本，冷凍期會限制賣出後的買入時間，需要調整狀態轉移。比如加入手續費時，可在賣出轉移中扣一次費用；加入冷凍期則需增加相應狀態或引用更早的不持倉狀態。

**需要給出具體交易記錄怎麼辦？**

在每段上漲開始的低點買入，在該段結束的高點賣出，跳過平價區間即可。只求最大利潤時不必儲存這些區間，因此可以保持常數額外空間。

## 參考資料

- 國內：[Doocs：買賣股票的最佳時機II](https://github.com/doocs/leetcode/blob/main/solution/0100-0199/0122.Best%20Time%20to%20Buy%20and%20Sell%20Stock%20II/README.md)：借鑑貪心與持倉 DP 的兩種解法，說明正文中正差價累加及持股、不持股狀態的對應。
- 國內：[程式碼隨想錄：買賣股票的最佳時機II](https://github.com/youngyangyang04/leetcode-master/blob/master/problems/0122.%E4%B9%B0%E5%8D%96%E8%82%A1%E7%A5%A8%E7%9A%84%E6%9C%80%E4%BD%B3%E6%97%B6%E6%9C%BAII.md)：依據多日利潤可拆成相鄰差價的推導，解釋正文中連續上漲合併交易與逐日累加的等價。
- 國內：[labuladong：股票買賣問題](https://labuladong.online/zh/algo/dynamic-programming/stock-problem-summary/)：參考第 122 題的持倉轉移與舊狀態壓縮，說明正文中動態規劃實現及手續費、冷凍期加入後需要調整的狀態。
- 國外：[LeetCode：Best Time to Buy and Sell Stock II](https://leetcode.com/problems/best-time-to-buy-and-sell-stock-ii/)：原題明確不限次數交易、最多持有一股及價格範圍，用於確認貪心成立的題目條件。
- 國外：[NeetCode：Stock II](https://neetcode.io/solutions/best-time-to-buy-and-sell-stock-ii)：借鑑連續上漲收益等價及常見誤區，說明正文中股票 I 與 II 的區別和只累加正差價的條件。

---

## [Q-6647] 求兩個字串的最長公共子串。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6647
- **考點聚焦**：連續匹配與動態規劃。用dp[i][j]記錄以兩個位置結尾的公共連續長度，字元相同則為左上角+1，不同就置0；遍歷儲存最大長度及結尾即可取子串。

## 核心回答

我會用動態規劃，**計算每對字元作為結尾時，最多能向前連續匹配多長**。如果兩個結尾字元相等，就在左上角的匹配長度上加 1。如果不相等，連續匹配在這裡斷開，長度歸零。最長的子串可以結束在任意位置，所以遍歷時要記住全域性最大長度和對應的結束位置，最後從原串擷取答案。

例如 `"abxyc"` 和 `"abzc"` 的最長公共子串是 `"ab"`。兩串末尾雖然都是 `c`，以它們結尾卻只能連續匹配 1 位。`"abc"` 能按順序從兩串選出，是公共子序列。編輯距離則求把一個字串變成另一個字串的最小操作代價。

## 狀態和一維實現

設 `dp[i][j]` 是以 `first[i - 1]` 和 `second[j - 1]` 同時結尾的最長公共子串長度。第 0 行和第 0 列表示一側為空，均為 0。末位相等時，兩邊同時去掉末位，剩下的連續匹配長度恰好是 `dp[i - 1][j - 1]`。每個公共子串都對應某一對結尾，因此掃描全部結尾對即可找全。

只需要上一行左邊一格的舊值，可以壓縮成一行。列從右向左更新，讀 `dp[j - 1]` 時它仍是上一行的結果。失配時要顯式清零，否則會留下上一行的匹配長度。

```python
def longest_common_substring(first: str, second: str) -> str:
    if not first or not second:
        return ""

    if len(first) < len(second):
        first, second = second, first

    dp = [0] * (len(second) + 1)
    best_length = best_end = 0

    for i, char in enumerate(first, start=1):
        for j in range(len(second), 0, -1):
            if char == second[j - 1]:
                dp[j] = dp[j - 1] + 1
                if dp[j] > best_length:
                    best_length = dp[j]
                    best_end = i
            else:
                dp[j] = 0

    return first[best_end - best_length : best_end]
```

`best_end` 是切片的右端邊界，切片從 `best_end - best_length` 開始。空串或完全沒有相同字元時返回 `""`。存在多個等長答案時，這裡返回外層掃描中先達到最大長度的那一個。

兩串長度分別為 `m`、`n`。兩串非空時檢查 `m × n` 對字元，時間為 `O(mn)`。把短串作為列，一維陣列的額外空間為 `O(min(m, n))`，另有返回字串的空間。

## 參考資料

- 國內：[資料結構和演算法：動態規劃解最長公共子串](https://blog.nowcoder.net/n/5cc2e0f7a0ce43cfbc6b6d318df8ebca)：用於核對連續子串的結尾狀態、失配歸零和透過結束位置擷取字串。
- 國內：[摸魚學大師：最長公共子串](https://blog.nowcoder.net/n/7f05b59fc6034a63ac63bc6698beaaab)：用於核對原題返回具體子串，以及只在找到更長匹配時更新對應位置。
- 國內：[Doocs 開源社群：最長重複子陣列](https://leetcode.doocs.org/lc/718/)：用於核對同一類連續匹配遞推和要掃描整個狀態表取最大值的理由。
- 國內：[程式碼隨想錄：最長重複子陣列](https://programmercarl.com/algo/dynamic-programming/0718-maximum-length-of-repeated-subarray.html)：用於核對壓縮成一行後按列逆序更新，以及失配時顯式清掉舊狀態。
- 國外：[GeeksforGeeks：Longest Common Substring](https://www.geeksforgeeks.org/dsa/longest-common-substring-dp-29/)：用於核對從二維表壓縮到一行後仍檢查同樣數量的字元對。
- 國外：[Sercan Külcü：Dynamic Programming](https://sercankulcu.github.io/files/advanced_algorithms/notes/Chapter_03_Dynamic_Programming_Lecture_Notes.html)：用於核對記錄長度和右端後直接擷取，以及同長度時保留先找到的答案。

---

## [Q-3680] 實現電話號碼的字母組合。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3680
- **考點聚焦**：字母對映與組合回溯。用數字到字母表對映，逐位選擇字母並回溯；走完全部數字時儲存組合，空輸入單獨處理。

## 核心回答

我會先建一張數字到字母的對映表，再用回溯從左向右填組合。遞迴到第 `i` 位時，只列舉這一個數字對應的字母。選一個字母加入當前路徑，遞迴處理下一位，返回後撤銷剛才的選擇，再試下一個字母。每一位都選好了，就把路徑拼成字串儲存。空輸入直接返回空列表。

例如 `"27"`，第一位可以選 `a`、`b`、`c`，第二位可以選 `p`、`q`、`r`、`s`。走完 `a` 這條分支會得到 `ap`、`aq`、`ar`、`as`，隨後回到第一位試 `b` 和 `c`，總共 12 種。

## Python 實現

輸入只含數字 `2` 到 `9`，或為空串。相同數字可以在輸入中重複出現，每一位獨立選擇。

```python
def letter_combinations(digits: str) -> list[str]:
    if not digits:
        return []

    letters_by_digit = {
        "2": "abc", "3": "def", "4": "ghi", "5": "jkl",
        "6": "mno", "7": "pqrs", "8": "tuv", "9": "wxyz",
    }
    combinations = []
    path = []

    def visit(index: int) -> None:
        if index == len(digits):
            combinations.append("".join(path))
            return

        for letter in letters_by_digit[digits[index]]:
            path.append(letter)
            visit(index + 1)
            path.pop()

    visit(0)
    return combinations
```

進入 `visit(index)` 時，路徑正好儲存了前 `index` 位已經選好的字母。完整答案的每一位都有一條對應分支，因此每個有效答案都有且只有一條路徑。即使兩位是同一個數字，也各自選一個字母。例如 `"77"` 可以生成 `"pp"`，也可以生成 `"pq"` 和 `"qp"`。

## 時間和空間

設輸入非空、長度為 `n`，其中有 `a` 位對應 3 個字母，`b` 位對應 4 個字母。結果數是 `P = 3^a × 4^b`。每個結果要拼接 `n` 個字元，所以總時間為 `O(nP)`，最壞是 `O(n × 4^n)`。路徑最多存 `n` 個字母，遞迴棧隨輸入長度線性增長，額外空間為 `O(n)`。返回全部字串還要佔 `O(nP)` 空間。

也可以逐層迭代，從一個空字首開始，每處理一位，就把當前所有字首分別與這位的每個字母拼接，得到下一層。這個過程是在計算各位字母集合的笛卡爾積，也可用 Python 的 `itertools.product` 表達。

## 參考資料

- 國內：[程式碼隨想錄：電話號碼的字母組合](https://programmercarl.com/algo/backtracking/0017-letter-combinations-of-a-phone-number.html)：用於核對當前數字固定在下標 `index`，列舉它的字母，遞迴後撤銷選擇。
- 國內：[Doocs 開源社群：電話號碼的字母組合](https://leetcode.doocs.org/lc/17/)：用於核對從一個空字首開始，逐位拼接得到下一層全部字首的迭代方法。
- 國內：[D瓜哥：電話號碼的字母組合](https://diguage.github.io/leetcode/0017-letter-combinations-of-a-phone-number.html)：用於核對按鍵對映，特別是 `7` 和 `9` 各有四個字母，以及讀完數字才儲存結果。
- 國內：[biaodigit：電話號碼的字母組合](https://biaodigit.github.io/LeetCode/0017/)：用於核對把每一位看作一層分支、用當前位置識別遞迴終點的講法。
- 國外：[NeetCode：Letter Combinations of a Phone Number](https://neetcode.io/solutions/letter-combinations-of-a-phone-number)：用於核對空輸入返回空列表，以及結合最壞結果數與字串長度計算時間。
- 國外：[Python 軟體基金會：itertools.product](https://docs.python.org/3.14/library/itertools.html#itertools.product)：用於核對每一位字母集合的笛卡爾積與逐層巢狀迴圈等價。

---

## [Q-38013] 怎樣判斷字串能否完全由字典中的單詞拆分？

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-38013
- **考點聚焦**：說明狀態轉移與查詞實現。

## 核心回答

用一維布林動態規劃。令 `dp[end]` 表示前 `end` 個字元是否能完整拆分，先令 `dp[0] = True`。嘗試最後一個單詞的起點 `start`，如果 `dp[start]` 為真，並且 `s[start:end]` 是字典詞，就把 `dp[end]` 標為真。按終點從小到大計算，最後返回 `dp[len(s)]`。

字典轉成雜湊集合。若最長單詞為 L，終點前面只需要找最多 L 個字元。**狀態記錄字首能否到達，字典裡的詞可以重複使用。** 同一個位置可能有多種切法，只要有一種能到達終點即可。

## 為什麼不能只選最長單詞？

例如 `s = "aaaaaa"`，字典有 `"aaaa"` 和 `"aaa"`。最長優先會先取 4 個字元，剩下 2 個拆不了，但用兩次 `"aaa"` 可以完成。

動態規劃會得到 `dp[3]` 和 `dp[4]` 都為真。檢查終點 6 時，切點 3 前面可拆，且後半段是 `"aaa"`，所以 `dp[6]` 為真。正確性來自最後一段。每一種合法拆分都能去掉一個字典詞，剩下的字首可拆。反過來，給已可拆的字首接上合法單詞，就得到一個新的可拆字首。

## Python 實現

```python
def word_break(s: str, word_dict: list[str]) -> bool:
    n = len(s)
    words = {word for word in word_dict if 0 < len(word) <= n}
    longest = max(map(len, words), default=0)
    dp = [False] * (n + 1)
    dp[0] = True

    for end in range(1, n + 1):
        for start in range(max(0, end - longest), end):
            if dp[start] and s[start:end] in words:
                dp[end] = True
                break

    return dp[n]
```

對空字串，程式碼按 0 個詞的空拼接返回真。若題目明定至少選一個非空單詞並允許輸入空串，可以在入口按該契約返回假。對非空字串，空字典或只含空詞的字典都會返回假。

## 複雜度和追問

令 n 為字串長度，L 為保留下來的最長詞長，無詞時取 0，T 為輸入字典中所有詞的總字元數加詞數。雜湊集合的構建期望為 O(T)。Python 為新子串切片並計算雜湊都與長度相關，因此迴圈開銷的期望上界是 O(n × (1 + L²))，額外空間上界為 O(n + T)。只計算切點數會得到 O(nL) 次查詞嘗試。

若想避免重複切片，可把詞放進 Trie，從每個可達起點沿 Trie 按字元向後走。遇到一個詞的終結節點就標記該終點，遇到缺邊就停。假定字元邊查詢為常數時間，包含建樹的時間複雜度為 O(T + n × (1 + L))，空間仍為 O(n + T)。若要求輸出一條切分，在第一次標記終點時同時記錄它由哪個起點到達，再從 n 沿記錄回溯。

## 參考資料

- 國內：[力扣：139. 單詞拆分](https://leetcode.cn/problems/word-break/description/)：核對字典詞可重複使用、需要覆蓋整個字串的約束。
- 國內：[Doocs：LeetCode Wiki 單詞拆分](https://leetcode.doocs.org/lc/139/)：參考集合方案和 Trie 方案的狀態轉移及查詞差異。
- 國內：[labuladong：動態規劃和回溯演算法的思維轉換](https://labuladong.github.io/algo/dynamic-programming/word-break/)：參考「能否拆分」與列舉所有拆分的區別。
- 國內：[PhilFan：139 單詞拆分](https://note.philfan.cn/CS/LeetCode/dynamic-programming/problems/139-word-break)：參考限定最長詞後對切片成本的分析。
- 國外：[NeetCode：Word Break](https://neetcode.io/problems/word-break/question)：核對詞複用仍允許失敗，以及字串須全部組成的題意與示例。
- 國外：[GeeksforGeeks：Word Break](https://www.geeksforgeeks.org/dsa/word-break-problem-dp-32/)：參考由列舉字首到布林動態規劃和 Trie 的方案關係。

---

## [Q-4110] 生成 n 對有效括號的所有組合。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-4110
- **考點聚焦**：合法字首與左右括號數量。左括號數小於 n 才能加左括號，右括號數小於左括號數才加右括號，兩者都到 n 時儲存組合。

## 核心回答

我會從空串開始回溯，每次嘗試放一個左括號或右括號。左括號還沒用滿 `n` 個就可以放。右括號只有在當前還有未配對的左括號時才能放，即已用右括號數小於已用左括號數。這樣每一步都保留合法字首。等左右各用完 `n` 個，就把完整字串加入結果。

比如 `n = 2` 時，開頭必須是 `(`。下一步既可以放左括號，再依次閉合得到 `(())`，也可以先閉合、再加一對得到 `()()`。即使一個串最後左右括號數量相等，像 `())(` 這樣有字首提前閉合，仍然無效。

## Python 實現

```python
def generate_parentheses(n: int) -> list[str]:
    if n < 0:
        raise ValueError("n must be non-negative")

    result = []
    path = [""] * (2 * n)

    def visit(opened: int, closed: int) -> None:
        if closed == n:
            result.append("".join(path))
            return

        position = opened + closed
        if opened < n:
            path[position] = "("
            visit(opened + 1, closed)
        if closed < opened:
            path[position] = ")"
            visit(opened, closed + 1)

    visit(0, 0)
    return result
```

每次遞迴進入時都有 `0 <= closed <= opened <= n`，所以 `closed == n` 時，兩類括號都已恰好使用 `n` 個。同一層的備選分支會覆蓋同一個位置，更深的位置也會先寫入再使用。只有在路徑填滿時才拼接字串，因此每個結果都是當時完整路徑的副本。約定 `n = 0` 時返回 `[""]`，即唯一一種不使用括號的組合。

## 為什麼不會漏解或重複？

任取一個合法結果，從頭讀到尾。它的下一個字元如果是左括號，左括號就還沒用完。如果是右括號，當前一定有可配對的左括號。程式碼在每一步都會嘗試它所需的分支，因此能生成這個結果。每個結果又唯一對應從第一個字元到最後一個字元的選擇序列，所以不會被兩條路徑重複生成。

用 `C_n` 表示 `n` 對括號的合法組合數，即第 `n` 個卡特蘭數。每個到達的字首都能補成完整結果，例如先補齊剩餘左括號，再補齊右括號。因此遞迴訪問的字首數至多為 `(2n + 1) × C_n`，每次形成結果還需要寫出 `2n` 個字元。對 `n ≥ 1`，總時間為 `Θ(n × C_n)`，返回結果佔 `Θ(n × C_n)` 空間。輔助空間是路徑陣列和遞迴棧，共 `O(n)`。

## 參考資料

- 國內：[Doocs 開源社群：括號生成](https://leetcode.doocs.org/lc/22/)：用於核對輸出範圍、樣例，以及左、右括號計數的狀態定義。
- 國內：[OI Wiki：卡特蘭數](https://oi-wiki.org/math/combinatorics/catalan/)：用於核對合法括號串數目及任意字首左括號不少於右括號的條件。
- 國內：[To_OC：LC 22 括號生成](https://jishuzhan.net/article/2077303901337559042)：用於核對固定長度路徑陣列按下標覆蓋，以及利用計數約束判斷結束。
- 國內：[Phier：LeetCode 回溯 2](https://www.cnblogs.com/Phier/p/23264260)：用於核對列舉後判斷與構造時剪枝之間的區別，以及輸出字串需要逐字元寫入的開銷。
- 國外：[NeetCode：Generate Parentheses](https://neetcode.io/solutions/generate-parentheses)：用於核對回溯只擴充套件有效字首，以及對應的兩條分支條件。
- 國外：[Algorithms for Competitive Programming：Balanced Bracket Sequences](https://cp-algorithms.com/combinatorics/bracket_sequences.html)：用於核對括號平衡的判定條件及零對括號只有一種組合。

---

## [Q-0039] 如何解決打家劫舍問題？

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0039
- **考點聚焦**：動態規劃的狀態定義與轉移。比較“跳過當前房屋”和“當前金額加前兩間最優收益”，逐間取較大值；只儲存前兩項狀態可將額外空間壓到 O(1)。

## 核心回答

**把問題看成從一排非負整數里選若干不相鄰的元素，使總和最大。** 用動態規劃記錄前 `i` 項的最大總和。處理第 `i` 項時，跳過它就沿用前 `i-1` 項的最優值，選它就加上前 `i-2` 項的最優值。取兩者的較大值。每次只用到前兩個狀態，所以一趟掃描就能得到答案，額外空間為 O(1)。

## 兩種選擇為什麼夠用？

設 `dp[i]` 表示只看前 `i` 項時的最大總和，第 `i` 項的陣列下標是 `i-1`。

- 跳過第 `i` 項，字首可自由選擇，最大值是 `dp[i-1]`。
- 選第 `i` 項，就必須跳過第 `i-1` 項。剩下可選的是前 `i-2` 項，最大值是 `dp[i-2] + nums[i-1]`。

任意合法方案都屬於這兩種情況之一，兩邊算出的方案也各自合法，因此取最大值就是當前字首的最優解。空字首為 0，只有一項時取該數。實現裡把兩個滾動狀態都初始化為 0，第一輪就會得到單元素的結果。

例如 `[3, 2, 5, 10, 7]` 的字首最優值依次是 `[3, 3, 8, 13, 15]`，最後可以選 `3、5、7`。只選眼前最大項會漏掉組合，例如 `[4, 5, 4]` 中間最大，兩端一起選能得到 8。

## Python 實現

```python
def max_non_adjacent_sum(nums: list[int]) -> int:
    two_back = 0
    one_back = 0

    for value in nums:
        current = max(one_back, two_back + value)
        two_back = one_back
        one_back = current

    return one_back


assert max_non_adjacent_sum([3, 2, 5, 10, 7]) == 15
assert max_non_adjacent_sum([4, 5, 4]) == 8
assert max_non_adjacent_sum([6]) == 6
assert max_non_adjacent_sum([0, 0]) == 0
assert max_non_adjacent_sum([]) == 0
```

在普通整數運算視為 O(1) 的口徑下，時間為 **O(n)**，額外空間為 **O(1)**。如果還要返回實際選中的下標，可以保留整個狀態表，從末尾回溯。若 `dp[i] == dp[i-1]`，跳過第 `i` 項仍能拿到最優值，否則選擇它並回退兩項。

首尾也相鄰時，可以分別按直線求解「不考慮首項」和「不考慮尾項」的兩段，再取較大值。只有一項時單獨返回它。

## 參考資料

- 國內：[程式碼隨想錄：打家劫舍](https://programmercarl.com/algo/dynamic-programming/0198-house-robber.html)：參考按選或跳過當前項拆分，以及字首最優並不要求選中字首最後一項。
- 國內：[Doocs：打家劫舍](https://leetcode.doocs.org/lc/198/)：核對以字首長度定義狀態、空字首起點和空間最佳化。
- 國內：[無解的部落格：打家劫舍系列](https://sword-demon.github.io/algo/house-robber.html)：參考線性與成環條件的區分，以及把環形約束轉成兩個線性子問題。
- 國內：[krahets《Hello 演算法》：初探動態規劃](https://raw.githubusercontent.com/krahets/hello-algo/main/docs/chapter_dynamic_programming/intro_to_dynamic_programming.md)：參考只依賴前兩個狀態時用兩個滾動變數的通用做法。
- 國外：[Georgia Tech CS 3510：Dynamic Programming I](https://cryptolab.gtisc.gatech.edu/ladha/CS3510F23/3510L9.pdf#page=4)：核對選當前項時只能接不含前一項的字首，以及線性時間的推導。
- 國外：[NeetCode：House Robber](https://neetcode.io/solutions/house-robber)：參考以兩個零值啟動的滾動實現，以及錯誤讀取前一個狀態會選到相鄰兩項的問題。

---

## [Q-0518] 買賣股票的最佳時機（僅一次交易）。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0518
- **考點聚焦**：歷史最低價與單次利潤。遍歷時維護此前最低價，用當天價減最低價更新利潤；只允許先買後賣且最多一次，下跌全程返回0。

## 核心回答

至多進行一次買入和一次賣出，且必須先買後賣。遍歷每個賣出日時，最優買入價就是此前出現過的最低價，因此只需維護字首最低價和最大利潤，時間O(n)、額外空間O(1)。如果價格一直下降，選擇不交易，利潤為0。

## Python實現

這裡輸入是按日期排列的非負整數價格列表；空列表作為邊界返回0。本題只處理一次交易；多次交易需要另行定義狀態。

```python
def max_profit(prices: list[int]) -> int:
    if len(prices) < 2:
        return 0
    lowest = prices[0]
    best = 0
    for i in range(1, len(prices)):
        price = prices[i]
        best = max(best, price - lowest)
        lowest = min(lowest, price)
    return best
```

先用舊的`lowest`計算今天賣出的收益，再把今天納入最低價，因此買入日期一定在賣出之前。`best`初始為0，避免所有交易都虧損時返回負數。實現不修改輸入，也沒有使用切片複製陣列。

## 為什麼正確

掃描到第i天之前，`lowest`是第0至i−1天的最低價格，`best`是前面已處理賣出日能獲得的最大非負利潤。若今天賣出，所有合法買入日都在這個字首中，選擇最低價必然最優；把這個候選與`best`取最大，就覆蓋了以今天為賣出日的情況。遍歷完便覆蓋所有合法賣出日。

例如[7,1,5,3,6,4]：到價格5時此前最低為1，利潤4；到價格6時利潤更新為5；之後價格4不會改善答案，最終返回5。不能用全陣列最大值減最小值而忽略先後，如[7,6,4,3,1]的答案是0。

## 追問：允許多次交易時如何變化

一次交易只保留“此前最低買入價”，不能把前一次賣出的收益再用於購買。若允許不限次交易、一次最多持有一股且沒有手續費或冷凍期，才可累加所有相鄰正價差。對於[1,3,2,4]，一次交易最大利潤3，不限次可得4；最多兩次或k次交易則需要顯式管理交易次數，不能沿用同一狀態含義。

## 參考資料

- 國內：[Doocs：買賣股票的最佳時機](https://leetcode.doocs.org/lc/121/)：借鑑一次買賣的字首最小值解法，說明正文中逐個列舉賣出日並用此前最低價更新收益的線性掃描。
- 國內：[程式碼隨想錄：買賣股票的最佳時機](https://programmercarl.com/algo/dynamic-programming/0121-best-time-to-buy-and-sell-stock.html)：用持有/不持有狀態解釋為什麼不能把賣出利潤用於第二次買入。
- 國內：[Hello 演算法：初探動態規劃](https://www.hello-algo.com/chapter_dynamic_programming/intro_to_dynamic_programming/)：參考相鄰階段狀態可壓縮的原則，說明正文中僅保留最低價與最佳收益即可完成一次掃描的常數空間實現。
- 國外：[LeetCode：Best Time to Buy and Sell Stock](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/description/)：依據先買後賣與無收益返回零的原題條件，說明正文中更新順序及 best 初始化為零的原因。
- 國外：[Python Software Foundation：Built-in Functions](https://docs.python.org/3.13/library/functions.html#min)：依據 min 和 max 的雙引數語義，說明正文程式碼中最低買入價和最大收益的滾動更新。

---

## [Q-1363] O(n) 求最長連續序列長度。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1363
- **考點聚焦**：連續段起點與雜湊去重。數字入雜湊集合，僅從沒有前驅x-1的數向後數連續段，每數至多被擴充套件一次，平均O(n)。

## 核心回答

我會先把數字放入雜湊集合，再只從每段的最小值向上數。這裡的連續是數值相差 1，數字可以出現在原陣列的任意位置。遍歷集合時，只有找不到 `x - 1`，才把 `x` 當作起點，一直找 `x + 1`、`x + 2`，遇到第一個缺失的數就停止。每個連續段只數一次，取最長的長度即可。

例如 `[8, 1, 3, 2, 1, -1, 0]` 去重後，`-1` 沒有前驅，可以數到 `3`，長度為 5。第二個起點是 `8`，只數到它自己。結果是 5。

## Python 實現

```python
def longest_consecutive(nums: list[int]) -> int:
    values = set(nums)
    longest = 0
    for start in values:
        if start - 1 in values:
            continue

        end = start + 1
        while end in values:
            end += 1

        longest = max(longest, end - start)

    return longest
```

把集合中的數看成若干段連續區間。每段恰好只有第一個數缺少前驅，所以這一段會被完整掃描一次。迴圈退出時，`end` 指向第一個缺失的值，長度正好是 `end - start`。空陣列返回 0，只有同一個值反覆出現時返回 1。

## 為什麼有兩層迴圈仍是 O(n)？

設原陣列長 `n`，去重後有 `u` 個數。外層對每個不同的數檢查一次前驅。所有內層迴圈合在一起，每段中的非起點各命中一次，再對每段做一次失敗查詢。這樣內外層合計只做 `2u` 次成員查詢。若直接遍歷原陣列，重複出現的起點會把整段再數一遍。

建集合時按插入均攤、單次查詢按平均 `O(1)` 計，整體時間為平均 `O(n)`，額外空間 `O(u)`，最壞為 `O(n)` 空間。若用排序解法，可以跳過相鄰重複值，只在兩數恰差 1 時累加，比較排序的最壞時間為 `O(n log n)`。

## 參考資料

- 國內：[Doocs 開源社群：最長連續序列](https://leetcode.doocs.org/lc/128/)：用於確認數值連續的定義、元素可在原陣列任意位置以及題目要求。
- 國內：[程式碼隨想錄：最長連續序列](https://programmercarl.com/hot100/0128.longest-consecutive-sequence.html)：用於核對用前驅鎖定連續段起點，及兩層迴圈的總工作量。
- 國內：[D瓜哥：最長連續序列](https://diguage.github.io/leetcode/0128-longest-consecutive-sequence.html)：用於核對遍歷去重後的集合才能避免重複起點再掃描整段。
- 國內：[OI Wiki：雜湊表](https://oi-wiki.org/ds/hash/)：用於說明常數時間查詢取決於雜湊分佈和負載，正文按平均查詢時間計。
- 國外：[NeetCode：Longest Consecutive Sequence](https://neetcode.io/solutions/longest-consecutive-sequence)：用於核對每段僅從唯一的起點擴充套件，以及空輸入為零。
- 國外：[GeeksforGeeks：Longest Consecutive Subsequence](https://www.geeksforgeeks.org/dsa/longest-consecutive-subsequence/)：用於核對排序方案中的跳重、延長當前段和重新計數。

---

## [Q-3433] 解決爬樓梯問題。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3433
- **考點聚焦**：狀態遞推與基礎值。若每次走1或2階，f(n)=f(n−1)+f(n−2)，由基礎狀態遞推；允許步長不同則對所有合法前驅求和，需按原題約束確定初值。

## 核心回答

按每次可以走 `1` 階或 `2` 階來算。設 `ways[i]` 為從地面到第 `i` 階的方案數。最後一步如果走 `1` 階，就從第 `i - 1` 階來。如果走 `2` 階，就從第 `i - 2` 階來。這兩類方案按最後一步區分，不會重複，所以 `ways[i] = ways[i - 1] + ways[i - 2]`。從小到大算，只保留前兩項。

例如到第 `3` 階有 `1+1+1`、`1+2`、`2+1` 三種走法。步長出現的順序不同，就算不同方案。

## Python 實現

約定地面是第 `0` 階。到第 `0` 階有一種方案，就是不邁步。到第 `1` 階也只有一種方案。這樣從第 `2` 階遞推就會得到 `2`，其中從第 `0` 階直接走兩階的方案恰好被算一次。

```python
def climb_stairs(n: int) -> int:
    if n < 0:
        raise ValueError("n must be non-negative")

    previous, current = 1, 1
    for step in range(2, n + 1):
        previous, current = current, previous + current
    return current
```

每輪開始時，`previous` 和 `current` 分別代表到前兩級臺階的方案數。更新後，`current` 就代表本級方案數。直接把遞推式寫成遞迴會反覆求同一階的方案數。上面的迴圈每一級只算一次，按整數加法為常數時間計，時間為 `O(n)`，輔助空間為 `O(1)` 個整數。若用 Python 大整數處理很大的 `n`，整數位數和加法開銷會隨 `n` 增長。按 `F(0) = 0`、`F(1) = 1` 編號，答案對應 `F(n + 1)`。

## 如果每步還能走其他階數？

仍按最後一步分組。比如允許的步長是 `1`、`2`、`3`，那麼第 `i` 階的方案數要加上從 `i - 3` 出發的方案數。到負數臺階的方案數為 `0`。遞推時從低到高遍歷臺階，列舉該階可用的最後一步即可。

## 參考資料

- 國內：[Doocs 開源社群：爬樓梯](https://leetcode.doocs.org/lc/70/)：用於核對標準題意、遞推式和以空步序列計入 `ways[0]` 的初值。
- 國內：[程式碼隨想錄：爬樓梯](https://programmercarl.com/algo/dynamic-programming/0070-climbing-stairs.html)：用於核對從最後一步推狀態轉移，以及允許更多步長時對可達前驅求和。
- 國內：[D瓜哥：爬樓梯](https://diguage.github.io/leetcode/0070-climbing-stairs.html)：用於核對正數小輸入和遞推時兩個狀態向前滾動的更新順序。
- 國內：[迭代珊瑚：爬樓梯](https://www.helloworld.net/p/17671371372)：用於核對直接遞迴重複求子問題、改為逐階遞推各計算一次的區別。
- 國外：[NeetCode：Climbing Stairs](https://neetcode.io/solutions/climbing-stairs)：用於核對從前兩階的方案數推進並只保留常數個狀態。
- 國外：[Wolfram MathWorld：Fibonacci Number](https://mathworld.wolfram.com/FibonacciNumber.html)：用於核對斐波那契數列的兩項遞推與編號，確定本題答案為第 `n + 1` 項。

