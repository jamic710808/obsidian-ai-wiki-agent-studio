---
title: "演算法與程式設計題｜排序、查詢與 Top-K"
category: "coding"
topic: "排序、查詢與 Top-K"
questionCount: 8
source: "https://github.com/didilili/mianstack"
---

# 演算法與程式設計題｜排序、查詢與 Top-K

本原件完整彙整面棧 MianStack「**演算法與程式設計題 → 排序、查詢與 Top-K**」專題下全部 **8 篇已作答精華題解**（繁體中文版）。

---

## [Q-0606] 快速排序的分割槽、遞迴過程如何實現？

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0606
- **考點聚焦**：分割槽不變數與遞迴邊界。選 pivot 分成小於/等於/大於三段，再遞迴兩側；空或單元素停止，隨機基準減少有序輸入退化。

## 核心回答

快速排序先選一個基準值，把陣列按它分割槽，再遞迴處理較小和較大的部分。**分割槽只保證兩側與基準的大小關係，不保證兩側內部已經有序。**當待排區間為空或只剩一個元素時結束。

一種適合重複值的實現是三路分割槽：把當前區間整理成“小於基準、等於基準、大於基準”三段，等於段無需繼續排序，只處理另外兩段。下面隨機選基準，並把較長一側改為迴圈、只遞迴較短一側，控制呼叫棧深度。

在隨機選基準的通常分析下，期望時間為 O(n log n)，仍有 O(n²) 的最壞時間；這裡的三路寫法在全相等輸入上只需掃描一遍。程式碼原地修改陣列，遞迴棧最壞為 O(log n)，不屬於穩定排序。

## Python 實現

```python
from random import randrange


def partition(nums: list[int], left: int, right: int) -> tuple[int, int]:
    pivot = nums[randrange(left, right + 1)]
    lt, i, gt = left, left, right

    while i <= gt:
        if nums[i] < pivot:
            nums[lt], nums[i] = nums[i], nums[lt]
            lt += 1
            i += 1
        elif nums[i] > pivot:
            nums[i], nums[gt] = nums[gt], nums[i]
            gt -= 1  # 换来的元素尚未检查，i 不前进
        else:
            i += 1

    return lt, gt  # 闭区间 [lt, gt] 中都等于 pivot


def quick_sort(nums: list[int]) -> list[int]:
    def sort(left: int, right: int) -> None:
        while left < right:
            lt, gt = partition(nums, left, right)
            if lt - left < right - gt:
                sort(left, lt - 1)
                left = gt + 1
            else:
                sort(gt + 1, right)
                right = lt - 1

    sort(0, len(nums) - 1)
    return nums
```

`quick_sort` 返回的仍是傳入的同一個列表；如果呼叫方需要保留原資料，可以先複製再傳入，這份額外複製空間應另算。

## 分割槽的四個區間分別表示什麼？

迴圈中保持以下關係，區間兩端均按下面的括號約定理解：

- `[left, lt)`：嚴格小於基準。
- `[lt, i)`：等於基準。
- `[i, gt]`：還沒檢查。
- `(gt, right]`：嚴格大於基準。

若當前值小於基準，就把它放到左段末尾，並同時推進 `lt`、`i`；若大於基準，就交換到右段，並縮小 `gt`。**後一種情況不能推進 i**，因為從右端換過來的元素還沒有分類。等於基準則直接推進 `i`。

每一步都使未知區間縮小，直到 `i > gt`。因為基準取自當前區間，結束時等於段至少含一個元素，不會出現分割槽後還對原區間重複遞迴的問題。

例如對 `[4, 2, 4, 1, 5, 4, 3]`，假設這次選中基準 4，分割槽後可以得到 `[2, 1, 3, 4, 4, 4, 5]`。左邊的 `[2, 1, 3]` 還沒排好，但已經全部小於 4；三個 4 不必再參與遞迴。

## 遞迴邊界為什麼這樣寫？

當前使用閉區間 `[left, right]`，所以 `left >= right` 時無需處理。分割槽返回的是**整段等於基準的左右邊界**，後續區間分別是 `[left, lt - 1]` 與 `[gt + 1, right]`，兩邊都排除等於段。

普通寫法可以對這兩段都遞迴。上面的程式碼每次只遞迴較短的一段，較長的一段更新左右邊界後繼續迴圈。遞迴進入的子區間最多是原區間的一半，因此呼叫棧深度為 O(log n)，即便某次分割槽極不均衡，也不會因此形成 O(n) 層呼叫棧。

這項改動控制的是棧空間，**不會把最壞時間也自動變為 O(n log n)**。若連續選中極端基準，比較和分割槽的總工作量仍可能達到 O(n²)。

## 怎樣理解複雜度和最佳化？

一次分割槽掃描當前 m 個元素，耗時 O(m)。若劃分較均衡，每層總工作量約為 O(n)，層數約為 log n，因而得到 O(n log n)；若每次只排除一個元素，就會累積成 `n + (n - 1) + … + 1` 的平方級工作量。

隨機選基準降低了輸入順序持續造成壞劃分的風險，但不提供最壞時間保證。三路分割槽則讓大量重複值一次退出後續遞迴，解決的是另一類問題。

工程上還可對小區間使用插入排序，或在分割槽深度異常時切換到堆排序形成內省排序。具體閾值與實現有關，不能僅憑“叫快速排序”就認定它在所有資料和語言裡最快。

## 常見追問

**為什麼說它不穩定？**

穩定性要求相同鍵的記錄保留原相對順序。分割槽交換可能改變這個順序：把 `2a、2b、1` 按基準 2 分類時，1 與 2a 交換，就可能變為 `1、2b、2a`。數值排對了，相同鍵的記錄順序卻變了。

**分割槽為什麼有的返回一個下標，有的返回兩個？**

取決於分割槽契約。某些寫法把一個基準放到最終位置，返回它的下標；`Hoare` 的部分寫法返回兩段的分界，基準不一定就位；這裡返回整個等於段。遞迴邊界必須與採用的契約配套，不能把不同模板的返回值和邊界拼在一起。

**面試時最容易寫錯什麼？**

常見錯誤是混用開閉區間、交換未知元素後漏檢、重複值導致指標不動，以及遞迴沒有縮小。先解釋分割槽中每一段的含義，再寫程式碼，比只背交換語句更容易自查。

## 參考資料

- 國內：[JavaGuide：十大經典排序演算法——快速排序](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/cs-basics/algorithms/10-classical-sorting-algorithms.md)：借鑑基準、分割槽與遞迴的基本過程，說明正文中三路分割槽返回等於段後需要配套遞迴邊界。
- 國內：[Hello 演算法：快速排序](https://www.hello-algo.com/chapter_sorting/quick_sort/)：依據基準選擇與只遞迴短側的分析，區分正文中隨機化改善時間和限制呼叫棧的兩項最佳化。
- 國內：[OI Wiki：快速排序](https://oi-wiki.org/basic/quick-sort/)：借鑑三路分割槽、重複值與內省排序，解釋正文中等於段退出遞迴和極端劃分的應對方法。
- 國外：[Sedgewick、Wayne：Algorithms 第 4 版——Quicksort](https://algs4.cs.princeton.edu/23quicksort/)：依據分割槽不變數、重複鍵與終止條件，說明正文中未知元素漏檢、指標停滯及遞迴不縮小等錯誤的原因。
- 國外：[NIST：Quicksort](https://xlinux.nist.gov/dads/HTML/quicksort.html)：依據快排定義與分割槽變體，說明正文中演算法思想與單下標、Hoare、等於段等具體返回契約的區別。

---

## [Q-2710] 求陣列中的第 k 大元素。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2710
- **考點聚焦**：Top-k 保留與分割槽選擇。可用大小為k的最小堆保留最大k項，堆頂即第k大；或用Quickselect按分割槽縮小範圍，比較時間、空間與最壞情況。

## 核心回答

**用容量為 `k` 的最小堆，始終保留已經讀到的最大 `k` 個元素。** 先用前 `k` 個元素建堆，之後每遇到一個比堆頂大的數，就用它替換堆頂。掃描結束時，堆頂是這 `k` 個數裡最小的一個，也就是整個陣列的第 `k` 大。

名次從 1 開始，相同值按出現次數佔位。例如 `[7, 3, 7, 5, 1]` 的第 2 大是 7。這個堆只佔 O(k) 額外空間，可以一遍掃描。若資料已在記憶體中、可以調整原陣列，而且追求期望線性時間，可以用隨機快速選擇，只繼續處理目標名次所在的一段。

## Python 實現

```python
from heapq import heapify, heapreplace


def kth_largest(nums: list[int], k: int) -> int:
    if not 1 <= k <= len(nums):
        raise ValueError("k must be between 1 and len(nums)")

    heap = nums[:k]
    heapify(heap)
    for index in range(k, len(nums)):
        value = nums[index]
        if value > heap[0]:
            heapreplace(heap, value)

    return heap[0]
```

建堆後，堆中已經裝著前 `k` 項。處理下一項時，如果它小於或等於堆頂，已有 `k` 個候選至少和它一樣大，保留原候選即可。如果它更大，它就有資格進入前 `k`，由堆頂這個最小候選讓位。因此每次更新後，堆裡仍恰好保留已讀元素中最大的 `k` 項。堆只保證這個最小候選可以從堆頂直接讀取，內部元素的排列無需有序。

用 `[7, 3, 7, 5, 1]` 求第 3 大時，初始堆頂是 3，讀到 5 後堆頂變為 5，最後的 1 無需入堆。`k = 1` 時堆頂就是最大值，`k = n` 時建堆後直接得到最小值。空陣列和越界的 `k` 都丟擲 `ValueError`。

設 `n` 為陣列長度。`heapify()` 對前 `k` 項建堆，耗時 O(k)。餘下每項都與堆頂比較，實際替換時耗時至多 O(log k)。因此總時間上界為 O(n + (n − k) log k)，也可簡寫為 O(n log(k + 1))，其中 `k = 1` 時是線性掃描。堆佔 O(k) 額外空間，原陣列的順序會保留。

## 追問：快速選擇怎樣處理大量重複值？

第 `k` 大對應升序排序後從 0 開始的下標 `n - k`。在當前區間隨機選一個基準，用一次掃描分出小於、等於和大於基準的三段。目標下標落在等於段便直接返回基準值，否則只保留包含目標下標的那一側。這樣一次就能確定整段相同值所佔的名次，全相等的陣列只需掃描一遍。

```python
from random import randrange


def kth_largest_quickselect(nums: list[int], k: int) -> int:
    if not 1 <= k <= len(nums):
        raise ValueError("k must be between 1 and len(nums)")

    target = len(nums) - k
    left, right = 0, len(nums) - 1

    while True:
        pivot = nums[randrange(left, right + 1)]
        lower, scan, upper = left, left, right

        while scan <= upper:
            if nums[scan] < pivot:
                nums[lower], nums[scan] = nums[scan], nums[lower]
                lower += 1
                scan += 1
            elif nums[scan] > pivot:
                nums[scan], nums[upper] = nums[upper], nums[scan]
                upper -= 1  # 换到 scan 的元素还未分类
            else:
                scan += 1

        if target < lower:
            right = lower - 1
        elif target > upper:
            left = upper + 1
        else:
            return pivot
```

分割槽結束時，`lower` 到 `upper` 是等於基準值的閉區間。左右兩段都已確定與基準值的大小關係，目標仍使用原陣列的全域性排序下標，每輪只移動搜尋邊界。

隨機快速選擇的期望時間是 O(n)。選中名次居中的基準時，下一輪最多保留約四分之三的元素，這樣的選取有常數機率。若持續選中極端基準，每輪只排除一個元素，最壞時間是 O(n²)。程式碼用迴圈原地分割槽，額外空間是 O(1)，需要保留原陣列時可傳入副本，複製佔 O(n) 空間。

## 參考資料

- 國內：[Doocs：陣列中的第 K 個最大元素](https://leetcode.doocs.org/lc/215/)：核對重複值佔據多個名次的題意，以及把第 `k` 大轉為升序零基下標的方式。
- 國內：[Hello 演算法：Top-k 問題](https://github.com/krahets/hello-algo/blob/main/docs/chapter_heap/top_k.md)：採用固定容量小頂堆的掃描步驟，說明堆頂如何隨輸入更新。
- 國內：[程式碼隨想錄：前 K 個高頻元素](https://github.com/youngyangyang04/leetcode-master/blob/b43def349578bdbda371f00da505d3099374910d/problems/0347.%E5%89%8DK%E4%B8%AA%E9%AB%98%E9%A2%91%E5%85%83%E7%B4%A0.md)：借鑑前 `k` 項候選需要優先淘汰最小值的解釋，本題直接比較元素大小。
- 國內：[OI Wiki：快速排序](https://oi-wiki.org/basic/quick-sort/)：採用按基準值分成三段的方法，讓一整段重複值同時退出後續選擇。
- 國外：[Princeton Algorithms：Quicksort and Selection](https://www.cs.princeton.edu/courses/archive/fall24/cos226/lectures/23Quicksort.pdf#page=26)：核對迭代選擇只保留目標一側，以及隨機快速選擇的期望線性時間。
- 國外：[Python 官方文件：heapq](https://docs.python.org/3/library/heapq.html)：核對 `heapify()` 的線性建堆成本與 `heapreplace()` 保持堆大小的行為。

---

## [Q-3629] 統計陣列逆序對數量，不能使用暴力演算法。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3629
- **考點聚焦**：歸併跨段計數與有序性。歸併排序合併兩個有序半段時，右值小於左值就累加剩餘左段長度，再繼續歸併；時間O(n log n)，注意相等不算逆序。

## 核心回答

用歸併排序邊合併邊計數。逆序對滿足下標 $i<j$，同時 $a[i]>a[j]$。把陣列分成相鄰兩段後，先遞迴統計各段內部的逆序對，再數跨段的。合併兩個有序段時，如果右邊當前值比左邊當前值小，那它也比左邊尚未取出的所有值小，可以一次加上左段剩餘長度。相等時先取左邊，這一對不計數。時間為 $O(n\log n)$。

## Python 實現

區間統一用左閉右開 `[lo, hi)`。函式在陣列副本上排序，每次合併複用同一個緩衝，返回逆序對數量。

```python
def count_inversions(nums: list[int]) -> int:
    values = nums.copy()
    merged = [0] * len(values)

    def sort_and_count(lo: int, hi: int) -> int:
        if hi - lo <= 1:
            return 0

        mid = lo + (hi - lo) // 2
        count = sort_and_count(lo, mid) + sort_and_count(mid, hi)
        left, right, dest = lo, mid, lo

        while left < mid and right < hi:
            if values[left] <= values[right]:
                merged[dest] = values[left]
                left += 1
            else:
                merged[dest] = values[right]
                right += 1
                count += mid - left
            dest += 1

        while left < mid:
            merged[dest] = values[left]
            left += 1
            dest += 1

        while right < hi:
            merged[dest] = values[right]
            right += 1
            dest += 1

        for index in range(lo, hi):
            values[index] = merged[index]
        return count

    return sort_and_count(0, len(values))
```

## 為什麼既不會漏計，也不會重計？

原陣列中的下標對只可能同在左段、同在右段，或從左段跨到右段。前兩類在遞迴裡已經數過。對於第三類，左段所有下標原本都早於右段，先把各段排好序仍可以靠數值判斷是否逆序。取出某個右段元素時，左邊未取出的值都比它大，一次計入 `mid - left`。已經取出的左值都小於或等於它，所以這一步不會漏掉更早的逆序。每個右段元素只取出一次，對應的跨段數對也只統計一次。

例如 `[3, 1, 2, 1]`，左右兩段內部分別各有一對。合併 `[1, 3]` 和 `[1, 2]` 時，先取左邊的 1。接著右邊的 1 和 2 分別與左邊剩下的 3 組成一對，這兩對加上段內的兩對，總共 4 對。兩個 1 之間沒有逆序。

每層歸併總共掃描和寫回 $O(n)$ 個元素。一共有 $O(\log n)$ 層。副本和緩衝佔 $O(n)$ 空間，遞迴棧佔 $O(\log n)$ 空間。嚴格降序時答案可達 $n(n-1)/2$。例如十萬個元素可得到 4,999,950,000，C++ 或 Java 的計數器要用 64 位整數。

## 還能怎樣統計？

對值做離散化，再從右向左掃描，用樹狀陣列記錄右側各排名的出現次數。遇到排名為 $r$ 的值，查詢到 $r-1$ 為止的頻次和，再把當前值的頻次加一。字首查詢的上界排除了相等值。離散化和掃描合起來也可在 $O(n\log n)$ 時間內完成。

## 參考資料

- 國內：[OI Wiki：歸併排序](https://oi-wiki.org/basic/merge-sort/)：「逆序對」小節給出嚴格定義和合並時按左段剩餘數量計數的方法。
- 國內：[Krahets：Hello 演算法 · 歸併排序](https://github.com/krahets/hello-algo/blob/main/docs/chapter_sorting/merge_sort.md)：§11.6 核對輔助陣列、逐層開銷和相等時優先取左。
- 國內：[Hacynn：LCR170 使用歸併排序解決逆序對](https://developer.aliyun.com/article/1379464)：§2.2.1–2.2.2 對照帶重複值的計數和歸併收尾。
- 國內：[某位不知名蒟蒻：逆序數的三種求法](https://www.nowcoder.com/discuss/921102395449298944)：採用樹狀陣列統計頻次的思路，區分排名字首和當前元素的更新。
- 國外：[Kevin Wayne：Divide and Conquer I](https://www.cs.princeton.edu/courses/archive/spring13/cos423/lectures/05DivideAndConquerI-2x2.pdf#page=5)：對照段內、跨段的拆分和線性合併的複雜度推導。
- 國外：[Lyn Turbak：Counting Inversions](https://cs.wellesley.edu/~cs231/handouts/counting-inversions.pdf#page=3)：對照嚴格不等的邊界及閉區間計數公式，對應本實現的 `mid - left`。

---

## [Q-6184] 查詢兩個有序陣列的中位數。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6184
- **考點聚焦**：分割位置與中位邊界。在較短陣列二分切i，另一切j使左半共佔(total+1)//2；滿足兩側左最大≤右最小時按奇偶取邊界，否則移動i，越界用哨兵；若題允許線性也可雙指標合併到中秩。

## 核心回答

我會**在較短的陣列上二分切分位置**。先規定兩個陣列的左半部分加起來要有總數的一半，遇到奇數就讓左半多一個。較短陣列的切分位置確定後，另一個陣列應該往左放多少個元素也就確定了。

每輪只比較切分處的四個邊界值。如果兩個陣列各自左半的最大值，都不超過另一個陣列右半的最小值，切分就有效。總數為奇數時取左半最大值，偶數時取左半最大值和右半最小值的平均。否則調整較短陣列放到左邊的元素個數，繼續二分。

## 怎麼確定二分方向？

設短陣列長度為 m，長陣列長度為 n，左半需要 `half = (m + n + 1) // 2` 個元素。短陣列左邊取 i 個，長陣列就取 `j = half - i` 個。因為 `m <= half <= n`，在 `0 <= i <= m` 的範圍內搜尋時，j 總在 0 到 n 之間。

- 如果短陣列左邊界大於長陣列右邊界，i 取大了。再增加 i，短陣列左邊界只會更大或不變，同時 j 減小，長陣列右邊界只會更小或不變。這一端都可以排除。
- 如果長陣列左邊界大於短陣列右邊界，i 取小了。同理，更小的 i 也不會解決衝突，向右搜尋。

兩個陣列各自有序，所以陣列內部的左右順序天然成立。兩條跨陣列比較也成立時，整個左半都不大於右半，加上兩邊的數量正確，就能直接取中位數。比較允許相等，因此重複值也能正確劃分。

例如短陣列是 `[7, 8]`，長陣列是 `[1, 2, 3, 4, 9, 10]`，左半需要 4 個數。先取 i = 1、j = 3，短陣列左邊的 7 大於長陣列右邊的 4，需要減小 i。改取 i = 0、j = 4 後，左半最大值是 4，右半最小值是 7，所以中位數是 5.5。

## 實現

下面按常見整數題設返回浮點數。任一陣列可以為空，兩個都為空時沒有中位數。切分處沒有左邊界時用負無窮，沒有右邊界時用正無窮。

```python
def median_of_sorted_arrays(a: list[int], b: list[int]) -> float:
    if len(a) > len(b):
        a, b = b, a

    m, n = len(a), len(b)
    total = m + n
    if total == 0:
        raise ValueError("at least one array must be nonempty")

    half = (total + 1) // 2
    lo, hi = 0, m
    while lo <= hi:
        i = (lo + hi) // 2
        j = half - i

        a_left = a[i - 1] if i > 0 else float("-inf")
        a_right = a[i] if i < m else float("inf")
        b_left = b[j - 1] if j > 0 else float("-inf")
        b_right = b[j] if j < n else float("inf")

        if a_left > b_right:
            hi = i - 1
        elif b_left > a_right:
            lo = i + 1
        else:
            left_max = max(a_left, b_left)
            if total % 2:
                return float(left_max)
            return (left_max + min(a_right, b_right)) / 2

    raise ValueError("expected ascending arrays")
```

二分割槽間有 `min(m, n) + 1` 個候選，時間為 O(1 + log(min(m, n) + 1))，額外空間為 O(1)。已知輸入有序，程式碼無需先掃描驗證。如果允許線性時間，可以用雙指標歸併到中間位置，只保留最近取出的兩個值，時間 O(m + n)，額外空間 O(1)。也可以複用求兩個有序陣列中第 k 小元素的演算法，奇數取一箇中央名次，偶數取兩個。

## 參考資料

- 國內：[力扣加加：尋找兩個正序陣列的中位數](https://leetcode-solution-leetcode-pp.gitbook.io/leetcode-solution/hard/4.median-of-two-sorted-arrays)：參考較短陣列的切分範圍、另一側取數公式與四個邊界。
- 國內：[IT規劃師：尋找兩個有序陣列的中位數](https://www.cnblogs.com/hugogoos/p/18416625)：核對總長為奇數時左半多取一個，以及兩種衝突對應的移動方向。
- 國內：[OI Wiki：二分](https://oi-wiki.org/basic/binary/)：參考閉區間中排除一側候選的證明方式，以及迭代二分的複雜度。
- 國內：[Doocs LeetCode Wiki：尋找兩個正序陣列的中位數](https://leetcode.doocs.org/lc/4/)：參考將中位數轉化為一個或兩個中央名次的分治解法。
- 國外：[NeetCode：Median of Two Sorted Arrays](https://neetcode.io/solutions/median-of-two-sorted-arrays)：參考雙指標歸併到中央位置的線性做法，以及四個邊界的比較條件。
- 國外：[Davide Spataro：Median of Two Sorted Arrays](https://davidespataro.dev/chapters/median-of-two-sorted-arrays/)：核對切分點在兩端時的無窮哨兵，以及邊界衝突隨切分點移動的變化。

---

## [Q-6694] 在旋轉有序陣列中查詢目標值。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6694
- **考點聚焦**：有序半區與邊界判斷。每次判斷哪半邊有序，再看目標是否在該有序半邊範圍內以縮區間；重複值使邊界不可判時逐步去掉相等端點，最壞可退化。

## 核心回答

我會用一次二分。先按元素互不相同來做：原陣列升序，旋轉後最多有一個下降點，所以用中點分開，至少有一半仍然有序。每輪先檢查中點是否命中，再比較左端和中點。左端不大於中點，左半有序。否則右半有序。用目標值和有序半邊的兩個端點比較，決定保留哪一半。找到就返回當前陣列中的下標，找不到返回 `-1`。

例如 `[6, 8, 11, 14, 2, 3]` 裡找 `2`。第一輪中點是 `11`，左半 `[6, 8, 11]` 有序，`2` 小於左端 `6`，所以去右半。第二輪中點就是 `2`，返回下標 `4`。

## 參考實現

下面使用閉區間 `[left, right]`。程式碼也支援重複元素，有多處命中時返回任意一個下標。

```python
def search_rotated(nums: list[int], target: int) -> int:
    left, right = 0, len(nums) - 1

    while left <= right:
        mid = left + (right - left) // 2
        middle = nums[mid]
        if middle == target:
            return mid

        left_value, right_value = nums[left], nums[right]
        if left_value == middle == right_value:
            left += 1
            right -= 1
        elif left_value <= middle:
            if left_value <= target < middle:
                right = mid - 1
            else:
                left = mid + 1
        else:
            if middle < target <= right_value:
                left = mid + 1
            else:
                right = mid - 1

    return -1
```

每輪開始時，如果目標存在，搜尋區間裡至少還保留一個命中。確定哪邊有序以後，落在該半邊端點範圍內的目標，只可能出現在這一半，或與它的邊界值重複。端點本身就在這一半，所以仍可保留這一半。中點已經比過，收縮時可以直接跳過它。區間為空就返回 `-1`。

兩個元素也要檢查。例如 `[3, 1]` 找 `1` 時，左端就是中點，`nums[left] <= nums[mid]` 讓只有一個元素的左半仍被正確識別為有序，隨後轉去右邊。空陣列直接跳過迴圈，未旋轉的陣列也遵循相同規則。

## 重複元素會有什麼影響？

`[3, 1, 3, 3, 3]` 中左、中、右都是 `3`，左半其實跨過了下降點。此時中點已經確認不等於目標，兩個等值端點也可以去掉。如果左端和中點相等、但右端不同，左半仍可判為有序。因為一旦左半跨過下降點又回到左端的值，之後的元素要同時不小於中點且不大於左端，右端就只能等於它們。

元素互異時，每次保留約一半，時間複雜度為 `O(log n)`。允許重複時，例如全是 `3` 卻要找 `1`，每輪只能收縮兩端，最壞為 `O(n)`。兩者的額外空間都是 `O(1)`。

如果面試官要求先找旋轉位置，元素互異且陣列非空時，可以先用中點與右端比較，二分查出最小值的位置。該位置把陣列分成兩個升序區間，再在目標可能所在的區間做一次普通二分，總時間仍為 `O(log n)`。

## 參考資料

- 國內：[Doocs 開源社群：搜尋旋轉排序陣列](https://leetcode.doocs.org/lc/33/)：用於確認元素互異的原題假設、返回下標的約定和至少一半有序的依據。
- 國內：[力扣加加：搜尋旋轉排序陣列](https://leetcode-solution-leetcode-pp.gitbook.io/leetcode-solution/medium/33.search-in-rotated-sorted-array)：用於說明怎樣以當前區間兩端判斷有序半邊和目標的取值範圍。
- 國內：[D瓜哥：搜尋旋轉排序陣列](https://diguage.github.io/leetcode/0033-search-in-rotated-sorted-array.html)：用於補充先找斷點，再在其中一個有序段內查詢的做法。
- 國內：[OI Wiki：二分](https://oi-wiki.org/basic/binary/)：用於核對搜尋區間的含義、區間收縮以及對陣列隨機訪問的複雜度假設。
- 國外：[NeetCode：Search in Rotated Sorted Array](https://neetcode.io/solutions/search-in-rotated-sorted-array)：用於核對一次二分中的等號，特別是左端與中點重合時的情況。
- 國外：[GeeksforGeeks：Search in Sorted Rotated Array with Duplicates](https://www.geeksforgeeks.org/dsa/search-an-element-in-a-sorted-and-rotated-array-with-duplicates/)：用於核對三點同值時去掉兩端的條件，以及重複元素導致的線性最壞情況。

---

## [Q-6551] 外排序如何在記憶體有限時排序超大資料？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6551
- **考點聚焦**：外存歸併與分塊排序。按記憶體容量讀入並排序成多個有序段，再用小頂堆多路歸併；為各段設緩衝，估計讀寫趟數與臨時空間，區別於只保留 Top-K。

## 核心回答

**先把輸入分批排序，落盤成多個有序段，再用多路歸併得到全域性有序的結果。** 每次只讀入記憶體能容納的一批完整記錄，排好後寫一個臨時檔案。歸併時給每個有序段留一塊輸入緩衝，用小頂堆維護每段當前最小的記錄。彈出堆頂寫入輸出緩衝，再從它所屬的段補入下一條。歸併段太多就分組做多趟，每趟減少段數，直到剩一個有序檔案。

## 小頂堆為什麼能輸出全域性最小值？

每個有序段都從頭向後讀取。某段未輸出的最小值一定是當前段頭，所有段頭裡最小的就是尚未輸出的全域性最小值。取走堆頂後，只需從它所屬的段推進，其他段頭仍有效。

例如三個段分別是 `[1, 8]`、`[2, 2, 5]`、`[-3, 6]`，初始段頭是 `1、2、-3`。先輸出 `-3`，從第三段補入 `6`，再輸出 `1`，從第一段補入 `8`。依次得到 `[-3, 1, 2, 2, 5, 6, 8]`。讀到段尾就停止向堆補資料，重複值照常輸出。若要求穩定排序，可以在段內排序和多路歸併中都按「排序鍵、原始位置」比較。

## 1 GiB 資料、128 MiB 記憶體，怎樣估算趟數？

假設是固定長度的整數記錄，每批排序 64 MiB 的原始記錄，另外為解碼、排序工作區與執行時留空間，得到 **16 個初始有序段**。這些數值用於手算，實際分批容量按記錄放入記憶體後的佔用設定。

假設每組最多歸併 8 路，為每路輸入和輸出各分配 2 MiB 緩衝，一組最多佔用 **18 MiB 緩衝**，還要留空間給堆和執行時。第一趟把 16 個段歸併成 2 個段，第二趟合成 1 個最終有序檔案。歸併路數還受開啟檔案的數量和緩衝塊大小限制。讀完一個輸入塊再裝下一塊，輸出緩衝寫滿時批次落盤。

在不壓縮、每趟讀寫全量且最終結果也落盤的約定下，生成初始段、兩趟歸併各讀寫 1 GiB，因此邏輯讀寫量合計 **6 GiB**。若為了保留可恢復輸入，整趟成功前一直留著上一輪的所有檔案，除原檔案外最多還要同時容納約 **2 GiB** 的舊段與新輸出。新段寫完並確認後可以清理已合併的舊段，降低峰值。

## 複雜度和適用範圍

設有 `N` 條記錄，初始每段最多 `m` 條，得到 `r` 個有序段。使用 `O(m log m)` 的內排序時，生成初始段的比較成本為 `O(N log m)`。非空輸入若每趟按最多 `k` 路合併（`k ≥ 2`），將段數反覆除以 `k` 並向上取整，需 `⌈logₖ r⌉` 趟。每趟用小頂堆處理每條記錄，成本為 `O(N log k)`。記憶體主要用在分塊排序工作區或歸併緩衝，兩個階段可以複用記憶體。

題目如果只要最大的 `K` 條，能在記憶體中放下它們時，可以流式掃描並用容量為 `K` 的小頂堆維護結果。要輸出所有記錄的全域性順序，則要繼續處理其餘記錄，外部歸併排序適用於這種要求。

## 參考資料

- 國內：[清華大學資料庫課程：查詢處理](https://dbgroup.cs.tsinghua.edu.cn/ligl/courses/slides10.pdf#page=29)：參考生成初始歸併段、歸併趟數和每趟全量讀寫的成本。
- 國內：[廈門大學林子雨：資料庫查詢最佳化](https://dblab.xmu.edu.cn/wp-content/uploads/2017/01/%E5%8E%A6%E9%97%A8%E5%A4%A7%E5%AD%A6-%E6%9E%97%E5%AD%90%E9%9B%A8-%E6%95%B0%E6%8D%AE%E5%BA%93%E7%B3%BB%E7%BB%9F%E5%8E%9F%E7%90%862017%E7%89%88-%E7%AC%AC9%E7%AB%A0-%E6%95%B0%E6%8D%AE%E5%BA%93%E6%9F%A5%E8%AF%A2%E4%BC%98%E5%8C%96.pdf#page=35)：參考何時能在一趟歸併中處理所有初始段，以及段太多時怎樣增加歸併階段。
- 國內：[卷福同學：100G 檔案如何用 1G 記憶體排序](https://cloud.tencent.com/developer/article/2504660)：參考分批時預留記憶體，以及堆彈出一條記錄之後從原檔案補入的流程。
- 國內：[Jiayu Lab：外部排序](https://www.jiayuhere.com/notes/cs408-c0d1b15ecf57/)：參考路數、輸入輸出緩衝與磁碟讀寫之間的取捨，以及相等鍵的穩定性條件。
- 國外：[UC Berkeley CS186：Sorting](https://cs186berkeley.net/notes/note8/)：核對初始排序和歸併分別計入趟數，以及每趟完整讀寫所對應的 I/O。
- 國外：[Rensselaer Polytechnic Institute CSCI 4380：Multi-step external sorting](https://www.cs.rpi.edu/~sibel/csci4380/fall2020/course_notes/query_processing.html#multi-step-external-sorting)：參考耗盡一個輸入塊時從同段繼續讀取，以及段數超過輸入緩衝數量時分組寫中間結果。

---

## [Q-0198] 跳錶的結構和原理是什麼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0198
- **考點聚焦**：分層索引與隨機平衡。底層有序連結串列上疊加隨機稀疏索引，從高層向前並逐層下降定位；平均查詢 O(log n)，更新維護各層指標。

## 核心回答

**跳錶在有序連結串列上加了多層稀疏索引。** 最底層存全部節點，上層只保留下一層的一部分節點。查詢時從最高層的頭節點開始，下一節點的鍵還小於目標就向右走，否則從當前位置下到一層。到最底層時，看下一個節點是不是目標。插入時按機率決定新節點能到幾層，再利用查詢記錄的各層前驅接上指標。刪除時把相關層的指標接到被刪節點的後繼。在固定晉升機率的標準隨機跳錶中，查詢、插入、刪除的期望時間都是 `O(log n)`，最壞情況會退化到 `O(n)`。

## 查詢與更新共用一條路徑

假設鍵按升序排列，每個鍵只儲存一個節點。節點在第 0 層出現，如果它能到第 2 層，也會出現在第 1 層。頭節點可以從任一層進入。

```text
第 2 层：头 → 8 → 20
第 1 层：头 → 4 → 8 → 15 → 20
第 0 层：头 → 2 → 4 → 6 → 8 → 11 → 15 → 17 → 20
```

查詢 `12` 時，第 2 層先走到 `8`，再下到第 1 層，因為下一個鍵 `20` 已經太大。第 1 層的後繼是 `15`，繼續下到第 0 層。走到 `11` 後停下，後繼 `15` 比 `12` 大，所以 `12` 不存在。每層都保持有序，上層跳過的底層節點也比目標小，因此可以從當前節點繼續查。

- **插入。** 搜尋時記下每層最後一個小於 `12` 的節點。如果這次抽到兩層，第 1 層把 `8 → 15` 接成 `8 → 12 → 15`，第 0 層把 `11 → 15` 接成 `11 → 12 → 15`。抽到比當前最高層更高時，新層以頭節點作為前驅。再次插入相同鍵時，有序集合可以直接返回，鍵值對映可以更新已有節點的值。
- **刪除。** 找到目標後，把所有指向該節點的各層前驅接到它同層的後繼。比如刪掉剛插入的 `12`，上面兩條指標就恢復原狀。刪除最高層最後一個資料節點後，把搜尋起點降到還有資料的最高層，保留底層作為空表的入口。

## 為什麼通常能跳得快？

新節點從第 0 層開始，每向上一層都以固定機率 `p` 繼續晉升，例如 `p = 1/2`。一個節點能從底層到第 `i` 層，需要連續晉升 `i` 次，機率為 `p^i`。所以第 `i` 層預計有 `n × p^i` 個資料節點，越高越稀疏。在固定 `p`、層高上限與容量匹配的情況下，搜尋經過約對數級的層數，每層的期望橫向步數是常數。各層節點數的期望相加是幾何級數，所以只為實際參與的層分配指標時，總期望空間為 `O(n)`。

隨機抽樣仍可能讓索引過於稀疏，或者集中在少數區間。比如所有節點都沒有晉升，查詢表尾就要沿底層逐個走過節點。

## 參考資料

- 國內：[OI Wiki：跳錶](https://oi-wiki.org/ds/skiplist/)：參考各層前驅的記錄方式，以及刪除節點後怎樣收縮空的最高層。
- 國內：[labuladong：跳錶核心原理](https://labuladong.github.io/algo/data-structure-basic/skip-list-basic/)：參考由高層到低層的示意，說明上層索引如何跨過一段底層節點。
- 國內：[JavaGuide：Redis 為什麼用跳錶實現有序集合](https://raw.githubusercontent.com/Snailclimb/JavaGuide/main/docs/database/redis/redis-skiplist.md)：參考從上一層停留位置繼續找的過程，以及定位鍵後修改相鄰指標的例子。
- 國內：[JoXrays：資料結構·跳躍表 C++ 實現](https://www.joxrays.com/skiplist-cpp/)：參考只為節點分配參與層的指標，核對已有鍵更新、刪除不存在的鍵等邊界。
- 國外：[William Pugh：Skip Lists: A Probabilistic Alternative to Balanced Trees](https://rtheunissen.github.io/bst/docs/references/1989_pugh.pdf)：依據原論文中的隨機晉升、插入與刪除過程和期望路徑分析，說明機率平衡與退化情況。
- 國外：[Pat Morin《Open Data Structures》：SkiplistSSet](https://opendatastructures.org/ods-java/4_2_SkiplistSSet_Efficient_.html)：核對有序集合從底層前驅的後繼判斷目標是否存在，以及增高時把頭節點作為新層前驅的做法。

---

## [Q-2674] 實現二分查詢。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2674
- **考點聚焦**：區間不變數與邊界收縮。維護目標可能所在的有序區間，每次比較中點後丟棄一半；統一閉區間或半開區間寫法，避免更新邊界漏值或死迴圈。

## 核心回答

**每輪比較中點，只保留目標仍可能出現的一半。** 給定一個升序陣列，找到目標就返回一個匹配下標，找不到返回 `-1`。用閉區間 `[left, right]`，開始時覆蓋整個陣列。中點小於目標就把 `left` 移到 `mid + 1`，中點大於目標就把 `right` 移到 `mid - 1`。當 `left > right` 時，沒有候選位置了。

## Python 實現

```python
def binary_search(nums, target):
    left, right = 0, len(nums) - 1

    while left <= right:
        mid = left + (right - left) // 2
        value = nums[mid]
        if value == target:
            return mid
        if value < target:
            left = mid + 1
        else:
            right = mid - 1

    return -1


assert binary_search([1, 4, 7, 9], 9) == 3
assert binary_search([1, 4, 7, 9], 6) == -1
assert binary_search([4], 4) == 0
assert binary_search([], 4) == -1
```

每輪開始時，如果目標存在，區間內至少保留一個匹配位置。中點小於目標時，它左側的值都不大於它，可以連同中點一起排除。中點大於目標時同理。每次未命中都排除中點，區間嚴格縮小，因此一定會終止。閉區間的 `left == right` 表示還有一個候選，必須檢查。

例如在 `[1, 4, 7, 9]` 找 `9`，候選區間先是 `[0, 3]`，比較下標 1 的 `4` 後縮到 `[2, 3]`，再比較下標 2 的 `7`，最後在 `[3, 3]` 命中。

陣列支援 O(1) 下標訪問時，最壞時間 **O(log n)**，迭代輔助空間 **O(1)**。在固定寬度整數語言裡，用 `left + (right - left) / 2` 還能避免相加兩個非負下標時溢位。

## 有重複值或換一種區間怎麼辦？

- **重複值。** 上面的程式碼命中就返回，所以可以返回任意匹配下標。如果要求第一次出現的位置，就找首個大於或等於目標的位置，檢查它仍在陣列範圍內且值相等。Python 標準庫的 `bisect_left` 實現了這個插入位置。
- **左閉右開區間。** 若約定候選是 `[left, right)`，初始右邊界為 `len(nums)`，迴圈條件為 `left < right`，向左縮時更新為 `right = mid`。寫哪種都可以，初始化、迴圈條件和更新要用同一套約定。

## 參考資料

- 國內：[程式碼隨想錄：704. 二分查詢](https://programmercarl.com/algo/array/0704-binary-search.html)：參考兩種候選區間的迴圈不變數，核對單元素區間和邊界更新如何配套。
- 國內：[Hello 演算法：二分查詢](https://github.com/krahets/hello-algo/blob/main/docs/chapter_searching/binary_search.md)：參考收縮示意，採用從完整區間逐步縮到單候選的推演。
- 國內：[OI Wiki：二分](https://oi-wiki.org/basic/binary/)：核對首個不小於目標的邊界含義，以及對數查詢時間所需的隨機訪問條件。
- 國內：[力扣：704. 二分查詢](https://leetcode.cn/problems/binary-search/)：採用公開練習的升序輸入和未命中返回 `-1` 約定，並補充空陣列和重複值情形。
- 國外：[NIST：Binary search](https://xlinux.nist.gov/dads/HTML/binarySearch.html)：核對反覆減半的終止條件及固定寬度整數中的中點寫法。
- 國外：[Python 文件：bisect](https://docs.python.org/3/library/bisect.html)：核對 `bisect_left` 的插入位置與首次精確命中的下標檢查。

