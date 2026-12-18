---
title: "演算法與程式設計題｜演算法複雜度與資料結構基礎"
category: "coding"
topic: "演算法複雜度與資料結構基礎"
questionCount: 9
source: "https://github.com/didilili/mianstack"
---

# 演算法與程式設計題｜演算法複雜度與資料結構基礎

本原件完整彙整面棧 MianStack「**演算法與程式設計題 → 演算法複雜度與資料結構基礎**」專題下全部 **9 篇已作答精華題解**（繁體中文版）。

---

## [Q-29933] 在 JavaScript 或 TypeScript 中，陣列去重有哪些實現方式？

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-29933
- **考點聚焦**：說明值相等及物件標識的口徑，比較原始順序和複雜度。

## 核心回答

我會先確認用什麼判斷重複，以及同一組要保留哪一項。普通陣列按值或物件引用去重，直接用 `[...new Set(values)]`，輸出順序是各個值首次出現的順序。物件陣列如果要求按業務 `id` 去重，我會用 `Map`，鍵存 `id`，值存整條記錄。同一個鍵只在第一次遇到時寫入，就能按輸入順序保留第一條。

`Set` 使用 `SameValueZero` 比較值。兩個 `NaN` 會合並，`-0` 和 `+0` 歸為同一個值，數字 `1` 和字串 `"1"` 分別保留。物件按引用比較，所以兩個單獨建立的 `{ id: 1 }` 會分別保留。同一個物件在陣列裡出現兩次，只保留一次。

## JavaScript 實現

下面按普通的密集陣列說明。`uniqueBy` 由呼叫方提供取鍵函式，例如 `item => item.id`。

```javascript
function unique(values) {
  return [...new Set(values)];
}

function uniqueBy(items, keyOf) {
  const firstByKey = new Map();
  for (const item of items) {
    const key = keyOf(item);
    if (!firstByKey.has(key)) {
      firstByKey.set(key, item);
    }
  }
  return [...firstByKey.values()];
}

function uniqueWithReduce(values) {
  const seen = new Set();
  return values.reduce((result, value) => {
    if (!seen.has(value)) {
      seen.add(value);
      result.push(value);
    }
    return result;
  }, []);
}
```

- **`Map` 按鍵保留整條記錄。** 輸入 `[{ id: 2, name: "甲" }, { id: 1, name: "乙" }, { id: 2, name: "丙" }]`，按 `id` 去重會保留甲、乙。每次都呼叫 `set` 則會保留丙、乙，因為更新已有鍵只替換值，鍵原有的位置保持不動。陣列的 `map()` 只負責逐元素轉換，可以用來提取鍵，仍需要另外判斷重複。
- **`reduce` 負責把結果逐步累積。** 初值是空陣列，遇到新值就追加，再把累加器交給下一輪。是否見過值由 `Set` 判斷。這樣每輪不必在已經收集的結果中線性找，也不必複製一份結果陣列。

兩種值去重寫法的相等口徑一致，但 `Set` 儲存零時會把 `-0` 規範成 `+0`。因此 `unique([-0, +0])` 裡是 `+0`，`uniqueWithReduce([-0, +0])` 會保留最先遇到的 `-0` 本身。

## 方法和開銷

假設有 `n` 項，去重後有 `u` 個不同值或鍵。按雜湊實現並假設單次訪問平均為常數，以上方法平均時間是 `O(n)`，輔助空間是 `O(u)`，輸出另佔 `O(u)`。`uniqueBy` 還要加上呼叫 `keyOf` 的總成本。ECMAScript 對 `Set`、`Map` 要求平均訪問時間低於線性，具體耗時取決於實現。

| 方法                  | 適用條件與開銷                                                                                                                                                  |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `filter` 配 `indexOf` | 按首次出現的下標保序，最壞要 `O(n²)`。用 `values.indexOf(value) === index` 篩選時，`indexOf(NaN)` 返回 `-1`，因此所有 `NaN` 都會被刪掉。                        |
| 排序後比較相鄰項      | 適合只含有限數值、允許結果按數值排序的場景。使用數值比較器。想保留輸入陣列時可先複製再排序。採用常見的 `O(n log n)` 比較排序時，瓶頸是排序，後續掃描為 `O(n)`。 |

## 參考資料

- 國內：[冴羽：JavaScript 專題之陣列去重](https://github.com/mqyqingfeng/Blog/issues/27)：用於核對比較相鄰項的排序方案，以及 `filter` 加 `indexOf` 會漏掉所有 `NaN` 的情況。
- 國內：[阮一峰：Set 和 Map 資料結構](https://github.com/ruanyf/es6tutorial/blob/gh-pages/docs/set-map.md)：用於核對 `Set` 構造及展開寫法、插入順序，以及值比較時不做型別轉換。
- 國內：[廖雪峰：map/reduce](https://liaoxuefeng.com/books/javascript/function/higher-order-function/map-reduce/index.html)：用於說明陣列 `map()` 是逐項轉換，`reduce()` 則把上一輪的累加結果交給下一輪。
- 國內：[資料魚：JS 陣列去重 Set 和 Map 怎麼選](https://www.shujuyu.cn/articles/1626)：用於核對把業務欄位作鍵、整條記錄作值，以及按鍵保留首條記錄的做法。
- 國外：[MDN Web Docs：Set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set)：用於核對 `SameValueZero` 對 `NaN` 與物件引用的比較規則、插入順序和平均訪問複雜度口徑。
- 國外：[TC39：ECMAScript Keyed Collections](https://tc39.es/ecma262/multipage/keyed-collections.html)：用於核對 `Map` 寫入已有鍵只更新值，以及集合中的負零規範成正零。

---

## [Q-1689] 找出陣列 Top-K 元素並最佳化複雜度。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1689
- **考點聚焦**：輸出要求與 Top-K 演算法。小K用容量K最小堆O(n log k)，也可快速選擇期望O(n)再排前K，按輸出是否有序和記憶體選。

## 核心回答

要求返回**按數值最大的恰好 `k` 項**。重複值按出現次數佔位，例如 `[9,7,7,7,2]` 的 Top-3 為 `[9,7,7]`。如果只想知道第 3 大，返回 7 就夠了。這裡要取回整個結果，輸出是否有序會影響演算法選擇。

`k` 比較小或資料只能順序讀時，我用容量為 `k` 的最小堆。堆頂是當前最小的候選，只遇到更大的數才替換。掃描結束後，堆裡就是所需的 `k` 項，需要降序結果就再排這 `k` 項。資料都在記憶體裡、允許重排原陣列時，可以按目標分界做一次選擇，只排序分出來的前 `k` 項。

## 固定大小的堆適合流式輸入

```python
from heapq import heapify, heapreplace
from itertools import islice
from typing import Iterable


def top_k(values: Iterable[int], k: int, *, ordered: bool = True) -> list[int]:
    if k < 0:
        raise ValueError("k must be nonnegative")
    if k == 0:
        return []

    stream = iter(values)
    heap = list(islice(stream, k))
    if len(heap) != k:
        raise ValueError("fewer than k inputs")
    heapify(heap)

    for value in stream:
        if value > heap[0]:
            heapreplace(heap, value)

    return sorted(heap, reverse=True) if ordered else heap
```

堆滿之後，如果新值小於或等於堆頂，已有 `k` 個候選至少和它一樣大。繼續保留原來的值即可。新值更大時，替換最小的候選就能得到新一輪的 Top-K。只返回數值時，分界處相等的元素可以互換。如果還要返回下標，並要求同值時先選下標小的項，就把堆鍵改成 `(值, -下标)`，並按同一規則比較和輸出。

對 `0 < k <= n`，建堆耗時 $O(k)$，餘下元素逐個比較，替換時至多 $O(\log k)$。不要求輸出有序時，總時間上界為 $O(n+(n-k)\log k)$。要求降序時再付出至多 $O(k\log k)$ 的排序時間。額外空間為 $O(k)$。輸入陣列保持原順序，生成器則被消費一次。

## 能重排陣列時，按第 k 項邊界切分

```cpp
#include <algorithm>
#include <cstddef>
#include <functional>
#include <stdexcept>
#include <vector>

std::vector<int> top_k_partition(std::vector<int>& values, std::size_t k,
                                 bool ordered = true) {
    if (k > values.size()) {
        throw std::invalid_argument("fewer than k inputs");
    }
    if (k == 0) {
        return {};
    }

    auto split = values.begin() + static_cast<std::ptrdiff_t>(k);
    if (split != values.end()) {
        std::nth_element(values.begin(), split, values.end(), std::greater<int>{});
    }
    if (ordered) {
        std::sort(values.begin(), split, std::greater<int>{});
    }
    return std::vector<int>(values.begin(), split);
}
```

降序比較時，分界取 `begin()+k`，左側恰好有 `k` 項，且左邊任意值都不小於右邊任意值。兩段內部還可能無序。等於分界值的元素可以分在兩邊，仍要只取前 `k` 項。非並行的 `nth_element` 平均線性，再考慮拷出結果，平均耗時為 $O(n)$。降序輸出平均耗時為 $O(n+k\log k)$。結果有 $O(k)$ 項，函式會重排傳入陣列。若自寫隨機快速選擇，連續選到極端基準時最壞可達 $O(n^2)$。

## 參考資料

- 國內：[Krahets：Hello 演算法 · Top-k 問題](https://github.com/krahets/hello-algo/blob/main/docs/chapter_heap/top_k.md)：§8.3 核對固定大小的堆、取值流程和避免對其餘項排序的收益。
- 國內：[ITCharge：演算法通關手冊 · 優先佇列](https://algo.itcharge.cn/03_stack_queue_hash_table/03_04_priority_queue/)：參考 §3.1 和 §3.5 的父子關係與相同優先順序的並列規則，本稿用相反的下標順序淘汰較晚項。
- 國內：[OI Wiki：排序相關 STL](https://oi-wiki.org/basic/stl-sort/)：核對 `nth_element` 分割槽後左右兩側的保證和 `partial_sort` 的有序輸出差別。
- 國內：[程式碼隨想錄：前 K 個高頻元素](https://programmercarl.com/hot100/0347.top-k-frequent-elements.html)：對照頻次題先統計再比較頻率的步驟，明確本題比較輸入數值且重複項佔多個位置。
- 國外：[Python 3.13：heapq](https://docs.python.org/3.13/library/heapq.html)：核對 `heapify` 的線性建堆和 `heapreplace` 的固定容量操作。
- 國外：[C++ 標準工作草案：nth_element](https://eel.is/c++draft/alg.nth.element)：核對零基分界、比較器語義與非並行版本的平均時間複雜度。

---

## [Q-0254] 刪除連結串列倒數第 N 個節點並分析時間和空間複雜度。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0254
- **考點聚焦**：前驅定位與頭節點邊界。虛擬頭配快慢指標保持 n 個節點間距，定位待刪前驅再改 next；O(n) 時間、O(1) 空間並可刪除頭節點。

## 核心回答

用**虛擬頭節點加快慢指標**，可以在 `O(L)` 時間、`O(1)`額外空間內刪除倒數第n個節點，L是連結串列長度。

讓`fast`、`slow`都從虛擬頭節點出發，`fast`先走n步；隨後兩者同步前進，直到`fast`停在最後一個節點。此時`slow`正好位於待刪除節點的前面，執行 `slow.next = slow.next.next`，最後返回 `dummy.next`。虛擬頭節點讓刪除原頭節點也能複用同一套邏輯。

## 為什麼slow停在正確位置

把`dummy`記為位置0，實際節點依次為1到L。倒數第n個節點的位置是 `L-n+1`，因此要找到的前驅位置是 `L-n`。

`fast`先走n步後，始終比`slow`領先n個位置。當`fast`到位置L時，`slow`就位於 `L-n`。所以應該停止在 `fast.next` 為空的時候，而不是讓`fast`繼續走到空；否則在這套起點與步數下，`slow`會多走一步。

例如連結串列 `1 → 2 → 3 → 4 → 5`，n=2：`fast`先停在2，`slow`在`dummy`；同步前進3次後，`fast`在5、`slow`在3，跳過`slow`後面的4，得到 `1 → 2 → 3 → 5`。

不同實現也可以讓`fast`從`head`出發、先走n步並以`fast`為空為停止條件。關鍵是起點、間距、停止位置配套，不能把兩套寫法的某一步混用。

## Python實現

下面假設輸入是無環單連結串列，n為整數。除原題保證的合法輸入外，這個版本還對n不為正或超過連結串列長度時丟擲異常，並在修改連結前完成檢查。

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


def remove_nth_from_end(head, n):
    if n <= 0:
        raise ValueError("n must be positive")

    dummy = ListNode(0, head)
    fast = slow = dummy
    for _ in range(n):
        if fast.next is None:
            raise ValueError("n exceeds list length")
        fast = fast.next

    while fast.next is not None:
        fast = fast.next
        slow = slow.next

    slow.next = slow.next.next
    return dummy.next
```

函式複用原節點，只改動目標前驅的一條`next`引用。返回值可能是新頭，因此呼叫方應儲存返回值；僅忽略返回值，會在刪除原頭時繼續拿著舊的`head`。

## 複雜度與邊界

`fast`沿連結串列向前，`slow`同步走剩餘部分，總運算元與L成正比；只用固定數量引用和一個`dummy`，額外空間為常數。這裡的“一趟”是沒有先單獨遍歷計算長度，不是每個節點只允許被任何指標接觸一次。

- **n=1**：`slow`最終停在尾節點前，刪除尾節點。
- **n=L**：`fast`先到尾，`slow`仍在`dummy`，刪除原頭節點。
- **只有一個節點且n=1**：返回`None`。
- **空連結串列或n超過長度**：這個實現丟擲`ValueError`，原連結串列不修改；線上判題若已保證合法，可按約定簡化檢查。

節點值重複不影響演算法，因為它按位置改引用，不透過數值猜測待刪除節點。`Python`中的物件是否回收還取決於其他引用；`C++`手動管理記憶體時，則需另行處理被移除節點與`dummy`的釋放。

## 常見追問

**先求長度再刪除可以嗎？**

可以。先得到L，再走到 `L-n` 的前驅位置，仍是 `O(L)`時間、`O(1)`空間；快慢指標滿足不預先計算長度的一趟掃描要求。

**為什麼不把後一個節點的值複製過來？**

複製後繼值再跳過後繼，會改變節點與內容的對應關係，而且刪除尾節點時沒有後繼可複製。本題已經能夠找到前驅，直接改連結更準確。

## 參考資料

- 國內：[Doocs：刪除連結串列的倒數第N個節點](https://github.com/doocs/leetcode/blob/main/solution/0000-0099/0019.Remove%20Nth%20Node%20From%20End%20of%20List/README.md)：參考快慢指標中虛擬頭、領先步數和刪除引用的配合，解釋正文中保持間距以定位前驅的一趟掃描。
- 國內：[程式碼隨想錄：刪除倒數第N個節點](https://github.com/youngyangyang04/leetcode-master/blob/master/problems/0019.%E5%88%A0%E9%99%A4%E9%93%BE%E8%A1%A8%E7%9A%84%E5%80%92%E6%95%B0%E7%AC%ACN%E4%B8%AA%E8%8A%82%E7%82%B9.md)：依據 dummy 與前驅的位置關係，對照正文中不同起點、領先步數和停止條件必須配套的邊界。
- 國內：[labuladong：雙指標連結串列技巧](https://labuladong.online/zh/algo/essential-technique/linked-list-skills-summary/)：倒數節點與第19題部分解釋如何把刪除目標轉成尋找前驅，並用虛擬頭統一刪除頭節點的情況。
- 國外：[LeetCode：Remove Nth Node From End of List](https://leetcode.com/problems/remove-nth-node-from-end-of-list/)：依據刪除位置與返回新頭的題意，說明正文中刪除頭節點後呼叫方要儲存返回值的要求。
- 國外：[NeetCode：Remove Nth Node From End of List](https://neetcode.io/solutions/remove-nth-node-from-end-of-list)：參考 head 與 dummy 兩種起步方式，說明正文中間距不變數的推導及不能混搭停止條件的原因。

---

## [Q-2810] 常見排序演算法有哪些，複雜度及應用場景如何？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2810
- **考點聚焦**：複雜度、穩定性與資料分佈。用快排、歸併和堆排比較平均與最壞時間、穩定性和空間；小或近有序資料可用插排，選擇依據是輸入特徵與記憶體限制。

## 核心回答

常見的通用排序是**快速排序、歸併排序和堆排序**。快排按基準分割槽，隨機選基準時期望 O(n log n)，最壞 O(n²)。普通陣列歸併排序穩定，最壞 O(n log n)，需要 O(n) 輔助空間。堆排同樣有 O(n log n) 的最壞時間界，迭代實現只用 O(1) 額外空間，通常不穩定。小陣列或已經接近有序時，可以考慮插入排序。

實際選法先看同鍵記錄要不要保留順序、資料能不能放進記憶體、是否要避免平方級退化，再看輸入是否接近有序或鍵值範圍是否足夠小。

## 常見比較排序

下表按常見陣列實現計，額外空間包含遞迴呼叫棧。穩定指按同一個鍵排序時，鍵相等的記錄仍保持原先的相對順序。

| 演算法     | 平均或期望時間            | 最壞時間                         | 額外空間                         | 穩定性                       |
| -------- | ------------------------- | -------------------------------- | -------------------------------- | ---------------------------- |
| 快速排序 | 隨機基準下期望 O(n log n) | O(n²)                            | 普通遞迴期望 O(log n)，最壞 O(n) | 通常不穩定                   |
| 歸併排序 | O(n log n)                | O(n log n)                       | O(n)                             | 相等時先取左段，可穩定       |
| 堆排序   | O(n log n)                | O(n log n)                       | O(1)，迭代下沉                   | 通常不穩定                   |
| 插入排序 | O(n²)                     | O(n²)，已有序時 O(n)             | O(1)                             | 只移動嚴格更大的元素，可穩定 |
| 選擇排序 | O(n²)                     | O(n²)                            | O(1)                             | 常見交換寫法不穩定           |
| 氣泡排序 | O(n²)                     | O(n²)，提前結束版在已有序時 O(n) | O(1)                             | 只交換逆序的相鄰元素，可穩定 |

快排每輪分割槽掃描一遍當前範圍，分得較均勻時，遞迴只需對數層。每輪若只排除一個極端元素，工作量就累積到平方級。隨機化降低反覆出現壞分割槽的機率，重複鍵很多時可以把相等項劃成一段一起跳過。若只遞迴較短的一邊，較長的一邊用迴圈處理，呼叫棧最壞可以壓到 O(log n)。

## 什麼時候選哪一種？

- **要求穩定。** 例如按分數給報名記錄排序，分數相同的仍按報名先後。陣列能放進記憶體且允許 O(n) 輔助空間時，可以用穩定歸併。若資料裝不下，先把每塊資料排成有序段並寫到外存，再多路歸併。
- **額外記憶體緊，同時要求最壞 O(n log n)。** 可以選迭代堆排序。若允許最壞 O(n²)，隨機快排也能在原陣列內完成分割槽，無需歸併用的輔助陣列。
- **輸入小或接近有序。** 插入排序只需移動比當前值大的前序元素。已經排好的陣列每個元素只檢查一次，時間是 O(n)。
- **整數鍵的值域小。** 可以按值計數。值域寬度為 k 時，計數排序需要 O(n + k) 時間。若要穩定地輸出整條記錄，還需用累計計數計算位置並分配輸出陣列，輔助空間為 O(n + k)。

## 參考資料

- 國內：[JavaGuide：十大經典排序演算法總結](https://javaguide.cn/cs-basics/algorithms/10-classical-sorting-algorithms.html)：核對典型陣列實現的複雜度與穩定性，並補充值域較窄時的計數排序條件。
- 國內：[OI Wiki：排序簡介](https://oi-wiki.org/basic/sort-intro/)：依據相同鍵值的記錄保持原相對次序的定義，說明什麼場景需要穩定排序。
- 國內：[Hello 演算法：排序小結](https://github.com/krahets/hello-algo/blob/main/docs/chapter_sorting/summary.md)：採用快排只遞迴較短一側的分析，區分呼叫棧上界和時間上界。
- 國內：[ITCharge：插入排序](https://algo.itcharge.cn/01_array/01_05_array_insertion_sort/)：核對已有序時單次比較、不搬移元素的過程，以及小規模和近乎有序輸入的選型理由。
- 國外：[Princeton Algorithms：Quicksort](https://www.cs.princeton.edu/courses/archive/spr18/cos226/lectures/23Quicksort.pdf#page=18)：參考快排平均和最壞比較次數的分析，解釋隨機化的作用。
- 國外：[NIST 演算法詞典：External Sort](https://xlinux.nist.gov/dads/HTML/externalsort.html)：用外存排序和多路歸併的關係，說明資料裝不進記憶體時如何組織排序。

---

## [Q-42981] 返回出現頻率最高的 K 個元素。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-42981
- **考點聚焦**：先統計頻次，再用堆或桶查詢最高頻元素。

## 核心回答

我會先用雜湊表統計每個數出現了幾次，再按出現次數分桶。第 `f` 個桶放所有恰好出現 `f` 次的不同元素。次數最多是陣列長度，所以桶的總數和輸入規模成線性關係。從最高頻的桶往下取，取滿 `k` 個就返回。

例如 `[9, -3, 9, 2, -3, -3, 7]`，`-3` 出現 3 次，`9` 出現 2 次，`2` 和 `7` 都出現 1 次。取前兩個高頻元素，結果是 `[-3, 9]`。如果第 `k` 名有同頻的候選，先確認題目是否規定取捨。本實現允許從這些並列候選中任取所需個數。

## Python 實現

```python
def top_k_frequent(nums: list[int], k: int) -> list[int]:
    if k == 0:
        return []

    counts = {}
    for number in nums:
        counts[number] = counts.get(number, 0) + 1
    if k < 0 or k > len(counts):
        raise ValueError("k must be between 0 and the number of distinct elements")

    highest = max(counts.values())
    buckets = [[] for _ in range(highest + 1)]
    for number, count in counts.items():
        buckets[count].append(number)

    result = []
    for count in range(highest, 0, -1):
        for number in buckets[count]:
            result.append(number)
            if len(result) == k:
                return result
    return result
```

每個不同的數只入一個桶。掃描到某個桶時，所有出現次數更高的數都已優先取過，因此得到的 `k` 個數裡，最低頻次也至少等於所有未入選元素的頻次。若最後一個桶裡有多個並列候選，取滿就停，保證返回的數量恰好是 `k`。

設陣列長度為 `n`、不同元素個數為 `m`、最高頻次為 `f`。雜湊計數的期望時間是 `O(n)`，隨後建桶和收集耗時 `O(m + f)`。因為 `m` 和 `f` 都不超過 `n`，所以總期望時間是 `O(n)`。計數表和桶合計佔 `O(m + f)` 額外空間，結果另佔 `O(k)`。

## 什麼時候用小根堆？

當最高頻次很大、不同元素較少時，可以用容量為 `k` 的小根堆來省掉桶陣列。仍然先完成計數，再把不同元素按頻次入堆。堆超過 `k` 個元素就彈出頻次最低的那個，最後留下的就是前 `k` 個。總期望時間為 `O(n + m log(k + 1))`，額外空間為 `O(m + k)`，其中計數表佔 `O(m)`，堆佔 `O(k)`。

## 參考資料

- 國內：[Doocs 開源社群：前 K 個高頻元素](https://leetcode.doocs.org/lc/347/)：用於核對原題對不同元素、合法 k、答案集合唯一和返回順序的約定。
- 國內：[HGNULB：LeetCode 347. 前 K 個高頻元素](https://hgnulb.github.io/blog/2026/07679557)：用於核對桶下標是頻次、同頻元素共享桶以及雜湊計數的期望時間。
- 國內：[笑話人生：雜湊表統計與桶排序篩選前 K 個高頻元素](https://www.cylong.com/blog/2025/08/19/top-k-frequent-elements/)：用於核對按實際最高頻次確定桶陣列大小。
- 國內：[LynPtl：347. 前 K 個高頻元素](https://lynptl.github.io/2026/04/09/leetcode/347-%E5%89%8D-K-%E4%B8%AA%E9%AB%98%E9%A2%91%E5%85%83%E7%B4%A0/)：用於核對截止桶包含多項時仍須限制結果數量。
- 國外：[NeetCode：Top K Frequent Elements](https://neetcode.io/solutions/top-k-frequent-elements)：用於核對按頻次從高往低收集，每次加入一個不同元素。
- 國外：[GeeksforGeeks：Top K Frequent in an Array](https://www.geeksforgeeks.org/dsa/find-k-numbers-occurrences-given-array/)：用於核對容量受限的小根堆方案。該題約定頻次相同優先取較大的數，本題示例允許任選。

---

## [Q-3672] 堆是什麼資料結構，常用於哪些場景？

- **難度**：基礎 ｜ **題型**：概念解釋 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3672
- **考點聚焦**：堆序、結構與優先順序訪問。大根堆讓父節點不小於子節點，堆頂可快速取最大值；用大小 K 的小根堆則能持續保留最大的 K 項。

## 核心回答

**面試中的堆通常指二叉堆，也就是滿足堆序的完全二叉樹。** 大頂堆要求父節點不小於子節點，所以堆頂是最大值。小頂堆的方向相反，堆頂是最小值。它適合反覆取當前優先順序最高的元素，例如取最早到期的任務，或在資料流中維護最大的 K 項。看堆頂是 O(1)，插入和刪除堆頂的調整最多經過一條樹路徑，耗時 O(log n)。

## 堆怎樣儲存和恢復順序？

完全二叉樹逐層填滿，最後一層從左往右放，因此可以按層序用陣列緊湊儲存。下標從 0 開始時，節點 `i` 的左右孩子是 `2i+1`、`2i+2`，存在父節點時其下標是 `(i-1)//2`。堆序只約束父子，左右子樹之間沒有大小要求。

以小頂堆為例：

- **插入。** 把新值放在陣列末尾。只要它小於父節點，就與父節點交換並繼續向上，直到不再違反堆序。
- **刪除堆頂。** 取出根節點，用末尾元素填到根，再讓新根與兩個孩子中較小的那個比較。若孩子更小，就交換並繼續下沉。選擇較小的孩子上來，可以讓它同時滿足與另一個孩子的大小關係。

例如小頂堆 `[1, 4, 6, 7, 9]` 刪除最小值 1，把 9 移到根。9 依次與 4、7 交換，得到 `[4, 7, 6, 9]`。再插入 2，把它放到末尾，依次與 7、4 交換，得到 `[2, 4, 6, 9, 7]`。

## 為什麼自底向上建堆只要 O(n)？

一批元素已經在陣列裡時，從最後一個非葉節點 `n//2-1` 逆序處理，對每個節點下沉。處理一個節點時，它的兩個孩子若存在，已經是各自的堆，下沉只需修復以當前節點為根的這棵子樹。葉節點無須調整。

節點離葉子越近，最多可下沉的層數就越少。高度至少為 1 的節點至多約有一半，至少為 2 的節點至多約有四分之一，往上依此遞減。把每個節點最多能下沉幾層加起來，得到 `n/2 + n/4 + n/8 + …` 的線性上界。因此批次建堆為 **O(n)**，從空堆逐個插入則最壞 **O(n log n)**。操作複雜度按比較為 O(1)、陣列容量足夠計算。

## 哪些場景適合？

- **優先佇列。** 用小頂堆按任務到期時間取下一項。若同一時刻的任務需要按提交順序執行，可以把提交序號作為第二排序鍵。
- **資料流 Top K。** 保留一個容量為 K 的小頂堆，堆頂是當前候選裡最小的。堆滿後，只有比堆頂大的新值才替換它。
- **多路有序合併。** 小頂堆只放各輸入當前最小的一項。取出堆頂之後，從那一路補下一項。

普通二叉堆適合按優先順序取極值。若任務主要是查詢某個給定值，且沒有額外索引，最壞仍需掃描 O(n) 個元素。

## 參考資料

- 國內：[OI Wiki：二叉堆](https://oi-wiki.org/ds/binary-heap/)：參考完全二叉樹、堆序與插入刪除時的上浮、下沉。
- 國內：[JavaGuide：堆](https://github.com/Snailclimb/JavaGuide/blob/main/docs/cs-basics/data-structure/heap.md)：參考用小頂堆維護 Top K，以及任務排程等優先順序場景。
- 國內：[krahets《Hello 演算法》：建堆操作](https://raw.githubusercontent.com/krahets/hello-algo/main/docs/chapter_heap/build_heap.md)：核對從最後一個非葉節點開始及每個孩子子樹已經合法的條件。
- 國內：[清華大學《資料結構與演算法（Java 描述）》：建堆](https://dsa.cs.tsinghua.edu.cn/~deng/ds/dsaj/dsaj.pdf#page=184)：參考按節點高度合計下沉次數，核對建堆線上性時間內完成。
- 國外：[Pat Morin《Open Data Structures》：BinaryHeap](https://opendatastructures.org/ods-python/10_1_BinaryHeap_Implicit_Bi.html)：核對小頂堆選擇較小孩子下沉、零起始下標和陣列擴容的複雜度口徑。
- 國外：[Sedgewick、Wayne《Algorithms》：Priority Queues](https://algs4.cs.princeton.edu/24pq/)：參考優先佇列的取極值契約，以及堆只維護部分順序的性質。

---

## [Q-41931] 給定可重複使用的硬幣面額，怎樣用最少硬幣湊出目標金額？

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-41931
- **考點聚焦**：用一維動態規劃並處理無解情況。

## 核心回答

**令 `dp[x]` 表示湊出金額 `x` 最少用幾枚。** 湊 0 用 0 枚，其他金額先設為不可達。列舉金額和最後一枚硬幣 `coin`，如果能湊出 `x - coin`，就用 `dp[x - coin] + 1` 更新 `dp[x]`。面額為正，按金額遞增處理，較小金額已經算完。同一面額可以再次選取，最終目標仍不可達就返回 -1。

## 狀態為什麼夠用？

任意最優方案取走一枚 `coin` 後，都留下一個能湊 `x - coin` 的方案。如果剩下的部分有更少的用法，就可以換成那個用法，得到原金額更少的硬幣，與最優矛盾。反過來，每個可達前項再加一枚都是真實方案，因此取最小值即可。直接拿最大面額不總是最優，例如面額 `[1, 3, 4]` 湊 6，先用 4 會變成 3 枚，選兩枚 3 則只需 2 枚。

## Python 實現

```python
def min_coins(coins: list[int], amount: int) -> int:
    if amount < 0 or any(coin <= 0 for coin in coins):
        raise ValueError("expected a nonnegative amount and positive denominations")

    unreachable = amount + 1
    best = [0] + [unreachable] * amount

    for total in range(1, amount + 1):
        for coin in coins:
            if coin <= total:
                best[total] = min(best[total], best[total - coin] + 1)

    return -1 if best[amount] == unreachable else best[amount]
```

每枚面額至少是 1，任何合法方案至多用 `amount` 枚，所以初始值可設為 `amount + 1`。不可達項加 1 也不會讓最小值變小。金額為 0 返回 0，面額只有 `[2]` 時湊 3 返回 -1。設面額個數為 `k`、目標金額為 `A`，動態規劃耗時 O(Ak)（非空面額集合），額外空間 O(A)。它隨金額的數值增長，不能按輸入的位數理解為線性時間。

如果把面額放在外層迴圈，內層金額也要遞增，這樣本輪已經使用過該面額的狀態還可繼續用。若追問具體用了哪些硬幣，在每次嚴格改善時記下選中的面額，隨後從目標金額逐步減去它，直到 0。

## 參考資料

- 國內：[Doocs · 零錢兌換](https://leetcode.doocs.org/lc/322/)：核對無限面額、最少枚數與無解狀態的定義。
- 國內：[卡碼學院 · 程式碼隨想錄動態規劃](https://study.kamacoder.com/questions/502079)：參考把同種硬幣重複選擇建模為完全揹包。
- 國內：[寒楓的開荒地 · 零錢兌換](https://docs.hanphone.cn/code-training/problems/leetcode/322.html)：核對金額正序與遞推再用同面額的條件。
- 國內：[技術棧 · 揹包收官](https://jishuzhan.net/article/2096918510639960066)：參考不可達哨兵與維護各面額最小候選的易錯點。
- 國外：[WalkCCC · Coin Change](https://walkccc.me/LeetCode/problems/322/)：交叉檢查一維動態規劃和哨兵取值。
- 國外：[GeeksforGeeks · Coin Change - Minimum Coins to Make Sum](https://www.geeksforgeeks.org/dsa/find-minimum-number-of-coins-that-make-a-change/)：核對最少枚數狀態與從記憶化到表格遞推的關係。

---

## [Q-2274] 實現盛最多水的容器，並分析時間與空間複雜度。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2274
- **考點聚焦**：短板面積與雙指標貪心。兩端指標用較短邊高乘間距計算面積，記錄最大值後移動較短的一端；保留短邊再縮間距無法提高面積，時間 O(n)、額外空間 O(1)。

## 核心回答

**用兩個指標從陣列兩端往中間走，每輪先算當前面積，再移走較矮的一端。** 兩條線圍出的面積等於它們的距離乘較矮的高度。保留較矮的一端並把另一端向內移，寬度縮小，高度也仍被這條短邊限制，所以這類配對都可以排除。把陣列掃一遍就能得到最大值，耗時 O(n)，額外空間 O(1)。

## 為什麼可以排除短邊？

設當前端點是 `left` 和 `right`，且 `height[left] <= height[right]`。當前面積是 `height[left] * (right - left)`。若固定 `left`，把右端換成區間裡的任意位置 `j`，高度至多是 `height[left]`，寬度至多是 `right - left`。由於高度非負，這些配對的面積都不會超過已經算過的值，左端可以排除。右端較矮時，論證對稱。兩端等高時任意排除一端都成立。

每一輪，被排除的配對都不會超過已記錄的最大值。指標相遇時已無剩餘的合法配對，記錄的就是全域性最大值。

## Python 實現

```python
def max_area(height: list[int]) -> int:
    left, right = 0, len(height) - 1
    best = 0

    while left < right:
        short_side = min(height[left], height[right])
        best = max(best, short_side * (right - left))

        if height[left] <= height[right]:
            left += 1
        else:
            right -= 1

    return best
```

例如 `[2, 10, 9, 2]`。最外側面積是 6，因兩端等高先移動左端。此時指向 10 和 2，面積是 4，隨後移動右端，終於比較 10 和 9，得到最大面積 9。每輪面積可以下降，`best` 記的是到目前為止的最大值。約定輸入少於兩根線時返回 0。定寬整數語言若允許大高度或長陣列，需要在乘法前提升運算元型別。

## 參考資料

- 國內：[寒楓的開荒地 · 11. 盛最多水的容器](https://docs.hanphone.cn/code-training/problems/leetcode/11.html)：核對固定短邊時可以排除的配對。
- 國內：[Charles Le's Notebook · 演算法筆記](https://charleschile.com/Problem/programmercarl/algorithm/)：對照相向雙指標一節的等高分支與停止條件。
- 國內：[技術棧 · 盛最多水的容器](https://jishuzhan.net/article/2127993287836172290)：參考列舉到雙指標的推導和逐輪面積變化。
- 國內：[力扣 · 從暴力列舉到剪枝最佳化](https://leetcode.cn/problems/container-with-most-water/solutions/1/shuang-zhi-zhen-yin-cang-zai-bei-hou-de-4726r/)：參考將所有配對按端點分組，再整組排除的解釋。
- 國外：[WalkCCC · Container With Most Water](https://walkccc.me/LeetCode/problems/11/)：交叉檢查迭代實現與常數空間。
- 國外：[GeeksforGeeks · Container with Most Water](https://www.geeksforgeeks.org/dsa/container-with-most-water/)：對照列舉與雙指標實現，獨立驗證面積公式。

---

## [Q-8409] 棧和佇列有什麼區別，各適合什麼場景？

- **難度**：基礎 ｜ **題型**：概念解釋 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-8409
- **考點聚焦**：訪問順序與操作語義。棧後進先出，佇列先進先出，比較插入刪除端和典型使用場景，區分抽象語義與陣列、連結串列等實現。

## 核心回答

**棧是後進先出，佇列是先進先出。** 棧從同一端壓入和彈出，最後放入的元素在棧頂，最先被取走，適合儲存函式呼叫、撤銷歷史或回溯狀態。普通佇列從隊尾加入、從隊首取出，最早入隊的元素先被取走，適合為廣度優先搜尋或按到達順序處理的任務儲存待處理項。

例如先放入 A，再放入 B，隨後取出一個，再放入 C。棧先取出 B，接著取出 C、A。佇列先取出 A，接著取出 B、C。

## 為什麼應用場景不同？

- **棧處理巢狀和回退。** 函式 A 呼叫函式 B，B 再呼叫 C，C 返回後要恢復 B，B 返回後才恢復 A。因此最近一層呼叫的資訊放在棧頂。括號匹配也一樣，最新開啟的一層要先閉合。
- **佇列處理先來先服務的順序。** 廣度優先搜尋從隊首取出一個待訪問節點，再把尚未發現的鄰居加到隊尾。已在佇列裡的本層節點排在新加入的下一層節點前面，因此可以逐層訪問。任務佇列可以保證取任務的先後，多消費者併發時完成順序還取決於任務耗時。

## 底層怎樣實現？

棧和佇列規定的是**取元素的順序**，底層可以用陣列或連結串列。棧用動態陣列的末端當棧頂，壓棧和彈棧通常是攤還 O(1)。佇列可以用同時維護頭、尾指標的連結串列，尾部接入，頭部取出，兩端操作是 O(1)；也可以用環形陣列，透過移動隊首、隊尾下標來複用已經騰出的槽位，容量固定且佇列未滿時單次入隊是 O(1)，非空時單次出隊也是 O(1)。

在 Python 中，可以用 `list.append()`、`list.pop()` 做棧。佇列可用 `collections.deque`，在右邊 `append()`、在左邊 `popleft()`。如果用陣列列表每次刪除第一個元素，後續元素需要移動，單次可能是 O(n)。

## 參考資料

- 國內：[Hello 演算法：棧](https://github.com/krahets/hello-algo/blob/main/docs/chapter_stack_and_queue/stack.md)：採用棧頂同端進出的定義，並核對動態陣列偶爾擴容的代價。
- 國內：[Hello 演算法：佇列](https://github.com/krahets/hello-algo/blob/main/docs/chapter_stack_and_queue/queue.md)：參考維護鏈式佇列的頭尾指標和尾進頭出的做法。
- 國內：[JavaGuide：線性資料結構](https://javaguide.cn/cs-basics/data-structure/linear-data-structure.html)：借鑑函式呼叫場景，說明內層函式返回以後如何回到上層。
- 國內：[OI Wiki：BFS](https://oi-wiki.org/graph/bfs/)：根據佇列維護待訪問節點的過程，解釋為什麼同層節點先於更深一層處理。
- 國外：[Open Data Structures：ArrayQueue](https://opendatastructures.org/ods-java/2_3_ArrayQueue_Array_Based_.html)：核對用取餘更新下標以複用陣列槽位、只在需要時擴容的實現。
- 國外：[Python 官方文件：collections.deque](https://docs.python.org/3/library/collections.html#collections.deque)：核對兩端新增和彈出的操作，以及從普通列表開頭刪除的移動成本。

