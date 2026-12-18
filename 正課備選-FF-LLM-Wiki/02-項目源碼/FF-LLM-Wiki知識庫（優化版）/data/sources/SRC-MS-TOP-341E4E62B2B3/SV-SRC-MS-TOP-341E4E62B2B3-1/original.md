---
title: "演算法與程式設計題｜連結串列、棧與佇列"
category: "coding"
topic: "連結串列、棧與佇列"
questionCount: 16
source: "https://github.com/didilili/mianstack"
---

# 演算法與程式設計題｜連結串列、棧與佇列

本原件完整彙整面棧 MianStack「**演算法與程式設計題 → 連結串列、棧與佇列**」專題下全部 **16 篇已作答精華題解**（繁體中文版）。

---

## [Q-2758] 如何實現 LRU 快取，並保證查詢與更新的效率？

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2758
- **考點聚焦**：雜湊定位與連結串列淘汰。用雜湊表定位雙向連結串列節點，get或更新後移到頭部，超容量刪尾部並同步刪雜湊；平均查詢和更新O(1)。

## 核心回答

**`LRU`（Least Recently Used）在容量不足時，淘汰距離上次使用最久的條目。** 為了高效查詢和調整使用順序，我會用雜湊表與雙向連結串列配合實現：

- **雜湊表 `key → 节点`**：按 `key` 定位條目，節點儲存 `key`、`value` 及前後指標。
- **雙向連結串列**：維護最近使用順序，頭部最近使用，尾部最久未用。

三個關鍵操作是：

1. **讀取 `get`**：命中後把節點移到頭部，再返回值；未命中不改變順序。
2. **寫入 `put`**：已有 `key` 就更新原節點的值並移到頭部；新 `key` 就建立節點，加入雜湊表並放到連結串列頭部。
3. **超容量淘汰**：刪除連結串列尾部最久未使用的條目，並同步刪除雜湊表記錄，保持兩種結構一致。

雜湊表必須儲存**節點**，而不只是值，這樣定位後就能透過前後指標直接摘除和插入，無須遍歷連結串列。雜湊查詢平均 O(1)，這些連結串列操作只修改固定數量的指標，所以 `get`、`put` 的平均時間複雜度都是 O(1)。

## 容量為 2，逐步看誰被淘汰

下表從左到右表示“最近使用 → 最久未用”，只展示 `key`：

| 操作         | 返回值 | 操作後的順序 | 原因                     |
| ------------ | ------ | ------------ | ------------------------ |
| `put(1, 10)` | —      | `[1]`        | 新條目放到最前           |
| `put(2, 20)` | —      | `[2, 1]`     | 2 比 1 更晚被使用        |
| `get(1)`     | 10     | `[1, 2]`     | 讀取成功也算使用         |
| `put(3, 30)` | —      | `[3, 1]`     | 超容量，淘汰最久未用的 2 |
| `get(2)`     | -1     | `[3, 1]`     | 未命中，不改變順序       |
| `put(1, 11)` | —      | `[1, 3]`     | 更新值，並重新整理使用順序   |
| `put(4, 40)` | —      | `[4, 1]`     | 超容量，淘汰 3           |

最容易錯的是第三步：如果讀取 1 後沒有移動它，第四步就會誤刪 1，變成更接近按插入順序淘汰。`LRU` 也不是看誰累計訪問次數少，它只看最近一次使用的先後。

## 為什麼需要雙向連結串列？

雜湊表只能告訴我們“節點在哪裡”。要把它移到頭部，還得把它從原位置摘掉。假設區域性關係是 `P ↔ N ↔ S`，摘除 N 時，讓 P 的 `next` 指向 S，再讓 S 的 `prev` 指向 P。拿到 N 就能透過 `prev`、`next` 找到兩側節點，因此只改固定數量的指標；普通單向連結串列若沒有額外記錄前驅，還要從頭尋找 P。

再把 N 接到頭部，同樣只改固定數量的指標。程式碼裡的 `_touch` 就是“先摘除，再放到最前”。頭尾各放一個不存業務資料的哨兵節點，這樣空連結串列也始終是 `head ↔ tail`，插入首個節點、刪除唯一節點都能複用同一套操作。

具體跟一下表中的 `get(1)`：操作前是 `head ↔ 2 ↔ 1 ↔ tail`，雜湊表直接取到節點 1。

1. `_remove` 先讓節點 2 的 `next` 指向 `tail`、讓 `tail.prev` 指回節點 2，再把節點 1 自己的兩個指標清空。主鏈暫時變成 `head ↔ 2 ↔ tail`；節點 1 物件仍存在，`nodes[1]` 仍引用它。
2. `_add_first` 先記住當前首節點 2，再把節點 1 的 `prev`、`next` 分別接到 `head` 和節點 2，最後接好 `head.next` 與節點 2 的 `prev`，得到 `head ↔ 1 ↔ 2 ↔ tail`。
3. 返回節點 1 的值 10。整個過程沒有新增或淘汰條目，所以雜湊表的鍵和節點物件都不用更換。

這裡“先儲存舊首節點”很關鍵：如果先把 `head.next` 改成節點 1，再從 `head.next` 獲取舊首節點，就會取到節點 1 自己，可能接成自環。下面程式碼用區域性變數 `first` 保住原來的連線物件。摘除後的短暫中間態也解釋了為什麼併發時要保護完整操作，而不是分別保護幾次字典訪問。

把寫入 1、2，讀取 1，再寫入 3 的過程畫成結構變化，可以同時看到連結串列順序與雜湊表的對應關係：

> 📎 圖解說明：容量為2的LRU中雜湊表引用、雙向連結串列重排與淘汰時刪除兩處的過程（原圖見 GitHub：`assets/questions/Q-2758/q-2758-d1611878bb5c.svg`）

圖示借鑑[小林 coding 的 LRU 圖解](https://www.xiaolincoding.com/interview/data.html#lru是什么-如何实现)中雜湊表與連結串列同屏對照的方式，按本題容量 2 的例子重繪。節點 1 移動前後是同一個物件，`nodes[1]` 無須重新指向一個新節點。

淘汰時直接取 `tail.prev`。這個節點還要儲存 `key`，才能同時執行 `del nodes[key]`；否則連結串列刪掉了，雜湊表可能還留著已經淘汰的記錄。

## 完整參考實現

下面使用 `Python` 3，約定整數 `key`、`value`，容量按條目數計算；成功讀取、插入和更新都算使用，未命中不改變順序。本實現約定未命中返回 `-1`，`put` 不返回資料。容量為 0 時不儲存條目，負容量丟擲 `ValueError`；程式碼不做完整的執行時型別校驗。

```python
class _Node:
    def __init__(self, key=0, value=0):
        self.key = key
        self.value = value
        self.prev = None
        self.next = None


class LRUCache:
    def __init__(self, capacity: int):
        if capacity < 0:
            raise ValueError("capacity must be non-negative")
        self.capacity = capacity
        self.nodes = {}
        self.head = _Node()  # 头哨兵，后面是最近使用的节点
        self.tail = _Node()  # 尾哨兵，前面是最久未使用的节点
        self.head.next = self.tail
        self.tail.prev = self.head

    def _remove(self, node):
        node.prev.next = node.next
        node.next.prev = node.prev
        node.prev = None
        node.next = None

    def _add_first(self, node):
        first = self.head.next
        node.prev = self.head
        node.next = first
        self.head.next = node
        first.prev = node

    def _touch(self, node):
        self._remove(node)
        self._add_first(node)

    def get(self, key: int) -> int:
        node = self.nodes.get(key)
        if node is None:
            return -1
        self._touch(node)
        return node.value

    def put(self, key: int, value: int) -> None:
        if self.capacity == 0:
            return
        node = self.nodes.get(key)
        if node is not None:
            node.value = value
            self._touch(node)
            return

        node = _Node(key, value)
        self.nodes[key] = node
        self._add_first(node)
        if len(self.nodes) > self.capacity:
            oldest = self.tail.prev
            self._remove(oldest)
            del self.nodes[oldest.key]


if __name__ == "__main__":
    cache = LRUCache(2)
    cache.put(1, 10)
    cache.put(2, 20)
    print(cache.get(1))  # 10；此时 2 最久未使用
    cache.put(3, 30)    # 淘汰 2
    print(cache.get(2))  # -1
    cache.put(1, 11)    # 更新 1，并把它移到最前面
    cache.put(4, 40)    # 淘汰 3
    print(cache.get(1))  # 11
    print(cache.get(3))  # -1
```

## 為什麼能保持正確和高效

這份實現始終維護三個不變數：

1. **查詢結構與順序結構一致**：每個快取 `key` 在字典中恰好對應一個真實連結串列節點，兩個哨兵不進入字典。
2. **連結串列從頭到尾按使用時間排列**：使用節點就把它移到頭部，其他節點的相對順序不變，因此 `tail.prev` 始終是淘汰物件。
3. **一次操作結束後條目數不超過容量**：插入後若超容量，立即從兩個結構刪除同一個最舊節點。

例如更新 `key=1` 時，程式碼複用原節點，只改 `value` 並移動位置；如果每次更新都另建節點，卻沒有刪除舊節點，就會出現字典只指向新節點、連結串列裡仍殘留舊節點的問題。

複雜度的“平均”來自雜湊表：把鍵的雜湊與比較視為常數成本、雜湊分佈正常時，查詢平均 O(1)，插入按均攤 O(1) 分析；雜湊表偶爾擴容搬移條目，單次寫入可能更慢，嚴重碰撞也會退化。因此不能承諾每一次 `get`、`put` 都是最壞 O(1)。連結串列摘除和插入本身只改固定數量的指標，空間是 O(capacity + 1)，其中額外的常數是兩個哨兵。

容量為 1 時，更新唯一節點仍會經過同一套摘除、插入邏輯；容量為 0 時直接跳過寫入。`get` 未命中不會碰連結串列，命中合法值 -1 則照常移動節點。區分這些路徑，才能同時驗證返回結果與淘汰順序。

## 常見追問

**只用 `Python` 字典行不行？**

普通 `dict` 保留的是插入順序，讀取和更新不會自動重新整理為訪問順序。可以基於有序容器組織 `LRU`，例如 `OrderedDict.move_to_end` 負責重新整理位置，`popitem(last=False)` 可以彈出最前端條目；最近使用放哪一端都可以，只要重新整理與淘汰方向一致。題目要求手寫時，用上面的節點結構展示快速定位與重排。

**用雜湊表加陣列儲存訪問順序，能保持 O(1) 嗎？**

通常不能直接達到同樣的複雜度。即使雜湊表記住陣列下標，命中中間條目後將它移到最前，仍要搬移其他元素，並更新受影響的下標；這一步可能是 O(n)。雙向連結串列的優勢是拿到節點後直接改連結，其他節點的位置關係無須逐項重寫。即使容器能高效地在兩端增刪，也不能解決“命中任意條目後移動它”的要求。

**`Python` 的 `lru_cache` 能直接用嗎？**

它適合快取函式呼叫結果：把可雜湊的呼叫引數作為鍵，重複呼叫時複用返回值；這與題目要求顯式 `get/put` 的鍵值快取介面不同。它也適用於“最近訪問過的結果很可能再次使用”的場景，批次掃描大量只用一次的資料仍可能擠掉熱點條目。標準庫實現有自己的併發保護，不代表這裡手寫的類也自動執行緒安全。

**快取的合法值也可能是 -1，怎麼辦？**

這份實現仍能儲存 -1，命中時也會重新整理順序；但呼叫者只看返回值，分不清它是未命中還是命中 -1。業務介面可以改為專用缺失物件、拋 `KeyError`，或返回額外的存在標誌。上面程式碼保留這一約定。

**多執行緒可以直接共享這個快取嗎？**

不可以直接當作執行緒安全快取。`get` 命中也會移動節點，屬於寫操作；要保護一次 `get` 或 `put` 內雜湊表與連結串列的整體一致性，而不是隻給 `put` 加鎖。`GIL` 或單次字典操作的安全性，不能代替複合操作的同步。

**容量限制了條目數，就限制了記憶體嗎？**

沒有。這裡的 `capacity` 只控制條目數，兩個條目的 `value` 大小可能相差很大，雜湊表和節點本身也有開銷。若業務要求限制記憶體，需要另行定義條目權重、統計當前佔用，並在超限時按策略淘汰；一次寫入可能淘汰多項，不能直接沿用本實現“最多刪一個節點”的處理。權重是對佔用的估算，未必等於程序實際記憶體。

**加上過期時間，還是這套程式碼嗎？**

`LRU` 順序只反映最近使用時間，不等於過期順序。增加 `TTL` 後，讀取時還要判斷是否過期；若要求主動及時清理，還需額外的過期管理機制。上面的實現只負責按條目容量淘汰。

## 參考資料

- 國內：[JavaGuide：LRU 快取面試題總結](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/cs-basics/data-structure/lru-cache.md)：參考雜湊定位與雙向連結串列移動節點的分工，以及條目數和條目權重的區分，解釋節點身份為何應保持一致，容量為何不等於實際記憶體。
- 國內：[Hello 演算法：4.2 連結串列](https://www.hello-algo.com/chapter_array_and_linkedlist/linked_list/)：結合前驅、後繼結構與陣列插入的比較，解釋已知節點為何能直接摘除，以及陣列維護訪問順序為何仍可能搬移很多元素。
- 國內：[小林 coding：資料結構與演算法面試題](https://www.xiaolincoding.com/interview/data.html)中的“LRU 是什麼？如何實現？”：參考雜湊表儲存節點、訪問後重新整理順序的實現，說明更新不增加條目數、淘汰則要同時刪除連結串列節點與雜湊記錄。
- 國外：[Python 官方文件：OrderedDict](https://docs.python.org/3/library/collections.html#collections.OrderedDict)：參考順序調整、兩端彈出和 LRU 示例，說明 `OrderedDict` 怎樣支援快取淘汰。
- 國外：[Python 官方文件：functools.lru_cache](https://docs.python.org/3/library/functools.html#functools.lru_cache)：參考函式結果快取的介面約定，補充引數可雜湊的要求，並說明其執行緒安全保證的範圍。
- 國內：[Hello 演算法：6.1 雜湊表](https://www.hello-algo.com/chapter_hashing/hash_map/)、[6.2 雜湊衝突](https://www.hello-algo.com/chapter_hashing/hash_collision/)：根據按鍵查詢、刪除、衝突處理和擴容搬移的過程，解釋雜湊表負責定位，以及整體複雜度為什麼需要平均或均攤條件。

---

## [Q-4021] 如何為 LRU 快取增加泛型支援和過期時間？

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-4021
- **考點聚焦**：泛型介面與快取過期。節點泛型化儲存key/value及過期時間，get先檢查過期再更新LRU，後臺清理也同步刪對映與連結串列；容量淘汰與TTL是兩套規則。

## 核心回答

我會把快取介面寫成 `Cache<K, V>`，鍵需要能作為雜湊鍵，值可以是任意型別。底層繼續用雜湊表定位條目，用雙向連結串列記錄最近使用順序，每個條目再儲存一個獨立的到期時刻。

**讀取先判斷過期，只有命中才更新最近使用順序。** 寫入時根據這次的 TTL 重算到期時刻。加入新鍵前如果容量已滿，先清過期條目。清完還滿，才淘汰最久未使用的有效條目。訪問順序和過期順序各自維護，最近剛用過的條目也可能最先過期。

## 實現

這裡採用**從寫入開始計時**的規則，讀取只調整 LRU 順序。TTL 以秒計，到期時刻用單調時鐘計算，避免系統時間校準改變有效期。TTL 為 0 表示立即使該鍵失效。缺失和過期均拋 `KeyError`，因此可以正常快取 `None`。示例在單執行緒使用，由 `OrderedDict` 同時負責鍵查詢和順序維護。

```python
from collections import OrderedDict
from math import isfinite
from time import monotonic
from typing import Callable, Generic, Hashable, TypeVar

K = TypeVar("K", bound=Hashable)
V = TypeVar("V")


class TTLCache(Generic[K, V]):
    def __init__(self, capacity: int, clock: Callable[[], float] = monotonic):
        if capacity < 0:
            raise ValueError("capacity must be nonnegative")
        self._capacity = capacity
        self._clock = clock
        self._entries: OrderedDict[K, tuple[V, float]] = OrderedDict()

    def get(self, key: K) -> V:
        value, expires_at = self._entries[key]
        if self._clock() >= expires_at:
            del self._entries[key]
            raise KeyError(key)
        self._entries.move_to_end(key)
        return value

    def put(self, key: K, value: V, ttl: float) -> None:
        if not isfinite(ttl) or ttl < 0:
            raise ValueError("TTL must be finite and nonnegative")
        if ttl == 0:
            self._entries.pop(key, None)
            return
        if self._capacity == 0:
            return

        now = self._clock()
        if key not in self._entries and len(self._entries) == self._capacity:
            self._purge(now)
            if len(self._entries) == self._capacity:
                self._entries.popitem(last=False)

        self._entries[key] = (value, now + ttl)
        self._entries.move_to_end(key)

    def purge_expired(self) -> int:
        return self._purge(self._clock())

    def _purge(self, now: float) -> int:
        expired = [
            key for key, (_, deadline) in self._entries.items()
            if now >= deadline
        ]
        for key in expired:
            del self._entries[key]
        return len(expired)
```

例如容量為 2。時刻 0 寫入 A（TTL 10 秒）、B（TTL 2 秒），時刻 1 讀 B，它成了最近使用的條目。時刻 2 寫入 C，先清掉此時已經過期的 B，A 得以保留。如果之後再寫新鍵、A 仍有效且最久未被使用，就按 LRU 淘汰 A。

正常雜湊分佈下，`get` 和不觸發清理的寫入平均 O(1)。滿容量加入新鍵或主動清理時，需要檢查至多 C 個條目，耗時 O(C)。容器佔用與本次掃描的臨時空間都是 O(C)，C 為容量。

## 如果需要更及時清理，怎麼改？

讀取時的檢查保證**到期即不可讀**。要在無人訪問時也回收條目，可以讓呼叫方定期執行 `purge_expired()`。若定時任務在別的執行緒執行，需用同一把鎖保護完整的查詢、移動、寫入和清理，避免過期任務把正在重寫的條目一起刪掉。

容量變大、全表掃描代價較高時，可以加一隻按到期時刻排列的最小堆。每次寫入登記到期時刻、唯一遞增序號和鍵。清理時只彈出已到期的記錄，並將序號與當前條目核對，防止舊記錄刪掉同一個鍵的新值。惰性保留舊記錄會累積空間，可以在堆記錄數超過活動條目數一定倍數時重建。若產品要求“連續 X 秒沒訪問才過期”，成功讀取也要更新到期時刻和相應的過期索引。

## 對應教程

- [《AI Agent 從零到一》第 24 章：LangGraph API 節點、邊與進階](https://github.com/didilili/ai-agents-from-zero/blob/96e115d510c76cec7e22598fe6f0449e99b344fd/24-LangGraphAPI%EF%BC%9A%E8%8A%82%E7%82%B9%E3%80%81%E8%BE%B9%E4%B8%8E%E8%BF%9B%E9%98%B6.md)：第 1.7 節用節點快取說明鍵和 TTL 如何決定命中。本文展開本地快取如何維護使用順序與回收過期條目。

## 參考資料

- 國內：[MouXiaoJun：泛型 LRU 實現](https://pkg.go.dev/github.com/MouXiaoJun/lru)：核對泛型鍵值、獨立 TTL，以及預設不隨讀取續期的規則。
- 國內：[《解題現場》：帶過期時間的 LRU 快取](https://liuxusummer.github.io/algorithm-interview/problems/original-001-expiring-lru-cache)：參考過期順序與訪問順序不同，以及堆記錄需要檢查版本的原因。
- 國內：[lxzan：MemoryCache 設計](https://raw.githubusercontent.com/lxzan/memorycache/main/README_CN.md)：參考定期回收、按到期時間維護堆，以及區分普通讀取和讀取續期。
- 國內：[小林 coding：Redis 過期刪除策略和記憶體淘汰策略](https://xiaolincoding.com/redis/module/strategy.html)：參考邏輯失效、訪問時刪除和週期回收之間的區別。
- 國外：[Python 標準庫：OrderedDict](https://docs.python.org/3/library/collections.html#ordereddict-objects)：核對移到末端與刪除最早一項的操作，參考單調時鐘的快取示例。
- 國外：[cachetools：TTLCache 與 TLRUCache](https://cachetools.readthedocs.io/en/v7.1.7/index.html#cachetools.TTLCache)：參考超過有效期的條目不可訪問，以及騰容量時優先刪除過期項。

---

## [Q-0585] 求最長有效括號子串。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0585
- **考點聚焦**：棧邊界與有效區間長度。棧先放 -1 邊界，左括號入下標，右括號彈棧；棧空重設邊界，否則用當前下標減棧頂更新最長長度。

## 核心回答

可以用**存下標的棧**線上性時間內求出最長有效括號子串。先確認輸入只包含 `(`、`)`，返回的是最長**連續子串的長度**；空串或沒有有效子串時返回 0。

棧底先放 `-1`，作為字串起點之前的邊界。遇到左括號，把下標入棧；遇到右括號，先彈出棧頂：如果棧空，說明這個右括號無法匹配，就把當前位置作為新的邊界；如果棧還在，`当前位置 - 栈顶下标` 就是以當前右括號結尾的最長有效長度。

關鍵不是累計匹配了多少對，而是記住**當前有效片段不能跨過的最近邊界**。這樣既能處理巢狀，也能把 `()()` 這樣的相鄰片段合起來。時間複雜度 O(n)，最壞空間複雜度 O(n)。

## Python 實現

```python
def longest_valid_parentheses(s: str) -> int:
    stack = [-1]  # 栈底记录边界，其余下标对应尚未匹配的左括号
    best = 0

    for i, char in enumerate(s):
        if char == "(":
            stack.append(i)
        else:
            stack.pop()
            if not stack:
                stack.append(i)  # 无法匹配的右括号，后续有效子串从它之后开始
            else:
                best = max(best, i - stack[-1])

    return best
```

這裡按題目限定只接收兩種括號，所以 `else` 代表右括號。若輸入還可能包含其他字元，需要先約定它們是非法輸入還是分隔符，再調整處理方式。

## 棧頂為什麼能用來計算長度？

一次迭代結束後，棧底是最近一個無法匹配的右括號位置，或初始的 `-1`；其餘元素是尚未匹配的左括號下標。

當右括號成功配對並彈出一個左括號後，剩下的棧頂有兩種情況：

- **是尚未匹配的左括號**：以當前右括號結尾的有效片段不能包含它，只能從它後面開始。
- **是棧底邊界**：當前這段已經沒有未配對的左括號，可以一直延伸到邊界後面。

因此，起點都是 `stack[-1] + 1`，長度是 `i - stack[-1]`。如果彈出後棧空，這次彈掉的是舊邊界，說明當前右括號無法配對；先更新邊界，再繼續掃描，不能在空棧上取下標。

初始值 `-1` 也讓從字串首位開始的答案可以統一計算。例如 `"()"` 在下標 1 匹配後，棧為 `[-1]`，長度就是 `1 - (-1) = 2`。

## 用 )()()) 走一遍

下標從 0 開始：

1. 下標 0 是 `)`，彈出 `-1` 後棧空，把 0 記為邊界，棧為 `[0]`。
2. 下標 1 是 `(`，入棧，得到 `[0, 1]`。
3. 下標 2 是 `)`，彈出 1，得到 `[0]`，有效長度為 `2 - 0 = 2`。
4. 下標 3 是 `(`，入棧，得到 `[0, 3]`。
5. 下標 4 是 `)`，彈出 3，得到 `[0]`，有效長度為 `4 - 0 = 4`，對應 `"()()"`。
6. 下標 5 是 `)`，彈出 0 後棧空，更新邊界為 5；已找到的最大值 4 保留。

這也說明，只計算當前配對的左、右括號距離是不夠的：第二對 `()` 自己長 2，但它能和前一對連線成長度 4 的有效子串。

## 複雜度與邊界

每個下標最多入棧、出棧各一次，所以總時間為 O(n)。最壞情況下全是左括號，棧存下所有下標，額外空間為 O(n)。`Python` 列表在尾部執行 `append`、`pop`，無需從頭部移動元素。

可以先用這些例子檢查實現：

- `""`、`"((("`、`")))"`、`")("`：均為 0。
- `"(()"`：2，未閉合的左括號不能計入答案。
- `"()()"`：4，相鄰有效段應當合併。
- `"(())"`：4，巢狀也能處理。
- `")()())"`：4，不能跨過多餘右括號。
- `"()(()"`：2；雖然可以挑出兩對括號，但它們不構成長度 4 的連續有效子串。

## 常見追問

**如果要求返回子串本身呢？**

在更新最大值時，同時記錄起點 `stack[-1] + 1`，掃描結束後取對應長度的切片即可。若最長答案有多個，還要約定返回第一個、任意一個還是全部；只在長度嚴格變大時更新起點，可以保留第一個。

**可以用動態規劃嗎？**

可以。定義 `dp[i]` 為以第 i 個字元結尾的最長有效長度，只有右括號可能產生非零值。轉移時要處理直接形成 `()`，以及跨過已有有效段後再向前匹配兩種情況，還要把前面相鄰的有效段接起來。它同樣可做到 O(n) 時間、O(n) 空間；這道題用邊界棧更容易把下標關係講清楚。

**怎樣把額外空間降到 O(1)？**

可以左右各掃描一次，統計左、右括號數量。正向掃描時數量相等就更新長度，右括號更多就重置；反向掃描時對稱處理，左括號更多就重置。只掃一個方向會漏掉例如 `"(()"` 這類末尾存在未配對左括號的情況，因此兩次掃描各自負責一種不平衡。

## 參考資料

- 國內：[Doocs：32. 最長有效括號](https://github.com/doocs/leetcode/blob/main/solution/0000-0099/0032.Longest%20Valid%20Parentheses/README.md)：借鑑下標棧和初始邊界的處理，說明正文中匹配後以當前下標減棧頂得到最長有效長度的機制。
- 國內：[labuladong：最長有效括號](https://labuladong.online/zh/algo/leetcode/longest-valid-parentheses/)：參考普通配對無法合併相鄰有效段的分析，解釋正文中只計算單對跨度會漏解的原因，並補充 DP 追問。
- 國內：[Hello 演算法：棧](https://www.hello-algo.com/chapter_stack_and_queue/stack/)：依據 LIFO 與列表棧操作，說明正文中最近未匹配左括號優先配對的處理。
- 國外：[LeetCode：Longest Valid Parentheses](https://leetcode.com/problems/longest-valid-parentheses/description/)：依據原題連續子串與輸入字元的要求，確定正文中返回長度和空串、多餘括號的邊界。
- 國外：[Python 官方教程：Using Lists as Stacks](https://docs.python.org/3/tutorial/datastructures.html#using-lists-as-stacks)：依據列表尾部 append/pop 的行為，說明正文中用 Python 列表實現邊界棧的選擇。

---

## [Q-1192] 反轉連結串列。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1192
- **考點聚焦**：指標反向與後繼保留。儲存 next，令當前 next 指前驅，再前移前驅/當前；迭代到空返回前驅，O(n)/O(1)。

## 核心回答

**反轉單連結串列，就是原地改變每個節點的 `next` 指向，再返回原尾節點作為新頭。** 用 `prev` 儲存已反轉部分的頭，`curr` 指向待處理節點；每輪先儲存原後繼，再把 `curr.next` 指向 `prev`，最後推進指標。

結束時 `curr=None`，`prev` 就是新頭。每個節點處理一次，時間 O(n)；迭代寫法額外空間 O(1)，不需要新建節點或交換節點值。

## 迭代實現：先保住後繼，再改方向

下面假設輸入是以 `None` 結尾的普通無環單連結串列，使用 `Python`：

```python
class ListNode:
    def __init__(self, val: int, next=None):
        self.val = val
        self.next = next


def reverse_list(head):
    prev = None
    curr = head
    while curr is not None:
        following = curr.next
        curr.next = prev
        prev = curr
        curr = following
    return prev
```

儲存 `following` 的時機最關鍵。修改 `curr.next` 後，原來的向後連線已被覆蓋；沒事先儲存後繼，就無法沿原連結串列繼續遍歷。

以 `1 → 2 → 3 → None` 為例：

1. 儲存節點 `2`，令 `1.next=None`，已反轉部分為 `1 → None`。
2. 儲存節點 `3`，令 `2.next=1`，已反轉部分為 `2 → 1 → None`。
3. 儲存 `None`，令 `3.next=2`；隨後 `curr=None`，返回節點 `3`。

始終是同一批節點，改變的是連線關係。單純倒轉節點值或複製新連結串列，也許得到相同值序列，卻沒有完成原地指標反轉。

## 為什麼不會丟節點

每輪開始時，`prev` 指向已反轉字首，`curr` 指向未處理字尾。儲存後繼後反轉當前連線，再把當前節點併入字首，就維持了這兩個部分的邊界。

空連結串列不進迴圈，返回 `None`；單節點處理一次後返回它自身，尾部仍指向 `None`。重複值也按節點連線處理，不按值查詢或去重。

有環輸入不滿足這個前提，應先確認是否需要檢測和處理環，不能把普通反轉程式碼當作任意連結串列結構的修復方法。

## 遞迴也能寫，但呼叫棧不是常數空間

先反轉從第二個節點開始的子連結串列，再把當前節點接到它末尾：

```python
def reverse_recursive(head):
    if head is None or head.next is None:
        return head
    new_head = reverse_recursive(head.next)
    head.next.next = head
    head.next = None
    return new_head
```

子問題把 `2 → 3` 變成 `3 → 2` 後，`head.next` 仍指向節點 `2`。令 `2.next=1`，再令 `1.next=None`，得到完整結果。最後斷開舊連線很重要，否則會保留 `1 → 2 → 1` 的環。

遞迴時間仍為 O(n)，呼叫棧深度為 O(n)。深鏈還可能超過 `Python` 直譯器的遞迴深度限制，因此長連結串列優先用迭代版本。調高 `sys.setrecursionlimit()` 不會改變 O(n) 棧空間，限制設得過高還可能導致直譯器崩潰。

## 怎樣檢查實現

除了返回的值序列，還應檢查返回原尾節點、所有原節點恰好出現一次、原頭成為尾且 `next=None`。這能發現只倒轉值、遺漏節點或製造環的問題。

再反轉一次應恢復原節點順序。邊界包括空連結串列、單節點、兩個節點和值全相同的連結串列；後者避免錯誤實現靠不同節點值矇混過關。

## 參考資料

- 國內：[程式碼隨想錄：反轉連結串列](https://github.com/youngyangyang04/leetcode-master/blob/master/problems/0206.%E7%BF%BB%E8%BD%AC%E9%93%BE%E8%A1%A8.md)：借鑑先儲存後繼、再改連線和推進指標的解釋，核對迭代實現不丟節點的條件。
- 國內：[labuladong：單連結串列的花式反轉方法彙總](https://labuladong.online/zh/algo/data-structure/reverse-linked-list-recursion/)：用於說明遞迴返回新頭的含義，以及回溯時反接當前節點並斷開舊連線的原因。
- 國內：[Hello 演算法：連結串列](https://www.hello-algo.com/chapter_array_and_linkedlist/linked_list/)：根據節點值與後繼引用的區別，解釋反轉連線不等於倒轉節點值，以及尾節點應指向空引用。
- 國內：[Doocs：反轉連結串列](https://leetcode.doocs.org/lc/206/)：對照迭代和遞迴兩類實現，核對空連結串列、單節點與遞迴終止條件。
- 國外：[Python：sys.setrecursionlimit](https://docs.python.org/3/library/sys.html#sys.setrecursionlimit)：核對遞迴深度受直譯器棧限制的條件，解釋為什麼不靠調高限制來替代長連結串列的迭代實現。
- 國外：[C++ 工作草案：forward_list 的操作](https://eel.is/c++draft/forward.list.ops)：參考反轉保持元素引用有效、時間為線性的約定，說明檢查結果時還要關注原節點身份。

---

## [Q-2643] 每 K 個節點一組翻轉連結串列。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2643
- **考點聚焦**：分組邊界、區域性翻轉與重連。先探測後方是否夠 K 個節點，足夠就翻轉這一段並連線前後兩端，尾段不足 K 時保留原順序。

## 核心回答

**先數夠 K 個節點，再翻轉並接回連結串列。** 用哨兵統一處理第一組。從上一組的尾節點向後走 K 步，能走到第 K 個節點才開始改指標，否則保留尾段。翻完後，原組尾成為新組頭，接到前一組的尾部。原組頭成為新組尾，接著處理下一組。

## Python 實現

輸入是無環單連結串列，`k` 為正整數。實現允許空連結串列，也允許 `k` 大於節點總數，此時直接保留原連結串列。

```python
class ListNode:
    def __init__(self, value, next_node=None):
        self.value = value
        self.next = next_node


def reverse_k_group(head, k):
    if k < 1:
        raise ValueError("k must be positive")
    if k == 1:
        return head

    dummy = ListNode(0, head)
    group_prev = dummy

    while group_prev.next is not None:
        last = group_prev
        for _ in range(k):
            last = last.next
            if last is None:
                return dummy.next

        first = group_prev.next
        after = last.next
        prev, current = after, first

        while current is not after:
            next_node = current.next
            current.next = prev
            prev, current = current, next_node

        group_prev.next = last
        group_prev = first

    return dummy.next


tail = ListNode(5)
fourth = ListNode(4, tail)
third = ListNode(3, fourth)
second = ListNode(2, third)
first = ListNode(1, second)
head = reverse_k_group(first, 3)

assert head is third and third.next is second and second.next is first
assert first.next is fourth and fourth.next is tail and tail.next is None
assert reverse_k_group(head, 1) is head
```

## 為什麼這樣接不會丟節點？

每輪開始時，`group_prev` 前面的完整組都已翻好，它的下一項是待處理段的起點。探測只沿著 `next` 走，所以發現節點不夠時，可以原樣返回。

開始翻轉前先儲存 `after`，也就是組後第一個節點。把 `prev` 初始化為 `after`，第一步就將原組頭接到下一段。之後每次先存原後繼，再改當前節點的 `next`，直到觸達 `after`。最後把上一段接到新組頭，更新 `group_prev` 為新組尾，下一輪可直接續上。

例如 `1 → 2 → 3 → 4 → 5`，K 為 3。儲存節點 4 後，依次將組內指標改成 `3 → 2 → 1 → 4`，重新接好頭部。再數時只剩 4 和 5，兩者順序保持。

設連結串列長度為 `n`。每個節點最多參加一次探測和一次翻轉，時間 **O(n)**，輔助空間 **O(1)**。按組遞迴也能實現，完成一組會增加一層呼叫棧。

## 參考資料

- 國內：[力扣：25. K 個一組翻轉連結串列](https://leetcode.cn/problems/reverse-nodes-in-k-group/)：核對末組不足時保持原序，題目要求重連節點。
- 國內：[Doocs：25. K 個一組翻轉連結串列](https://leetcode.doocs.org/lc/25/)：參考哨兵出發、先探測整組再改指標的流程。
- 國內：[PhilFan’s Notebook：25. K 個一組翻轉連結串列](https://note.philfan.cn/CS/LeetCode/DS/linked-list/problems/25-reverse-nodes-in-k-group)：參考迭代演示中的前組尾和下組頭，自寫完整組與短尾段的手算過程。
- 國內：[牛合天：25. K 個一組翻轉連結串列](https://wiki.liuhetian.work/notes/leetcode/0025-reverse-nodes-in-k-group/)：核對相鄰組邊界與按組遞迴的棧空間。
- 國外：[NeetCode：Reverse Nodes In K Group](https://neetcode.io/solutions/reverse-nodes-in-k-group)：參考原地翻轉時先將翻轉鏈的尾部接至下一組的做法。
- 國外：[Anurag Goel：Reverse Nodes in k-Group](https://anuraggoel.in/data-structures-algorithms/leetcode-150/reverse-nodes-in-k-group/)：核對舊組頭成為新組尾，並承擔下一組前驅的更新順序。

---

## [Q-0750] 重排連結串列。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0750
- **考點聚焦**：連結串列分段與原地重連。快慢指標找中點，斷開並反轉後半段，再交替連線兩段節點；儲存後繼指標，避免丟鏈或成環。

## 核心回答

將單連結串列 `L0 → L1 → … → Ln` 重排為 `L0 → Ln → L1 → Ln-1 → …`，要求修改節點的連線，不能只交換節點值。可以用**快慢指標找中點、反轉後半段、交替合併**，時間複雜度 O(n)，額外空間 O(1)。

## 三步怎樣銜接

1. 快指標每次走兩步，慢指標每次走一步。迴圈結束時，慢指標位於前半段的尾部；奇數長度時，中間節點歸前半段。
2. 儲存後半段頭節點，再把前半段末尾的 `next` 設為 `None`。反轉後半段，讓尾部節點能依次被取出。
3. 每次從前半段、反轉後的後半段各取一個節點，按“前、後、前、後”重新連線。前半段長度不少於後半段，所以以後半段耗盡作為終止條件。

例如 `1 → 2 → 3 → 4 → 5`：先拆成 `1 → 2 → 3` 和 `4 → 5`，後半段反轉為 `5 → 4`，再合併為 `1 → 5 → 2 → 4 → 3`。

把五個節點的拆分、反轉與交替接線連起來看：

> 📎 圖解說明：連結串列1到5拆成兩段，反轉後半段，再合併成1、5、2、4、3（原圖見 GitHub：`assets/questions/Q-0750/reorder-list-fd12149c0e.svg`）

圖中箭頭代表 `next`；拆分處先斷開，合併後尾節點仍指向空，節點的值和身份都沒有交換。

## Python 實現

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


def reorder_list(head):
    if head is None or head.next is None:
        return

    slow = fast = head
    while fast.next is not None and fast.next.next is not None:
        slow = slow.next
        fast = fast.next.next

    second = slow.next
    slow.next = None

    prev = None
    while second is not None:
        nxt = second.next
        second.next = prev
        prev = second
        second = nxt

    first, second = head, prev
    while second is not None:
        first_next = first.next
        second_next = second.next
        first.next = second
        second.next = first_next
        first = first_next
        second = second_next
```

函式原地修改連結串列，不需要返回新的頭節點。儲存 `first_next`、`second_next` 後再接線，避免覆蓋指標導致後續節點丟失。

## 為什麼不會成環或丟節點

拆分後，兩段連結串列沒有共享節點，且各自以空指標結尾。反轉只改變後半段的邊；合併時，每輪都從兩個尚未合併的連結串列頭部各取一個節點，再接到結果中。每個節點恰好進入結果一次，最後保留前半段可能多出的中間節點。

最容易漏掉的是 `slow.next = None`。不斷開原連線就合併，舊邊可能與新邊連成環。偶數長度、奇數長度、只有一個節點都要檢查；實現額外相容空連結串列。

## 常見追問

**能不能用陣列？** 可以先儲存所有節點引用，再按兩端向中間重連，實現更直觀，但要 O(n) 額外空間，最後仍必須把尾節點的 `next` 清空。

**為什麼不遞迴找尾節點？** 反覆掃描尾節點會退化為 O(n²)；遞迴拆解雖然能做到線性時間，也會佔用呼叫棧。這裡三次線性遍歷仍然是 O(n)，且只使用固定數量的指標。

## 參考資料

- 國內：[Doocs：重排連結串列](https://leetcode.doocs.org/lc/143/)：借鑑找中點、反轉與交替合併的三步解法，組織正文中原地重排連結串列的線性時間實現。
- 國內：[Hello演算法：連結串列](https://www.hello-algo.com/chapter_array_and_linkedlist/linked_list/)：依據節點引用、next 修改與斷鏈操作，解釋正文中拆分後再重連為何能防止丟節點和形成環。
- 國內：[WeThinkIn：線性資料結構高頻考點](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/数据结构%26算法基础/02_线性数据结构高频考点.md)：依據單連結串列只能沿 next 順序訪問的性質，說明正文中先反轉後半段以依次取出尾部節點的原因。
- 國外：[LeetCode：Reorder List](https://leetcode.com/problems/reorder-list/)：依據不能修改節點值及奇偶順序的題意，說明正文中節點身份保持不變、中間節點歸前半段的約定。
- 國外：[Python軟體基金會：Assignment statements](https://docs.python.org/3/reference/simple_stmts.html#assignment-statements)：依據屬性賦值改變物件連結的語義，說明正文中重連原節點與複製節點值的區別。

---

## [Q-2725] 合併兩個有序連結串列。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2725
- **考點聚焦**：有序合併與尾段連線。用哨兵和尾指標比較兩連結串列當前節點，依次接較小節點，再接剩餘尾段；處理空連結串列，時間O(m+n)。

## 核心回答

**比較兩條連結串列當前的頭節點，把較小的那個接到結果末尾。** 兩條輸入連結串列都按非遞減順序排列，所以未合併節點裡最小的值一定出現在這兩個頭節點之一。接入後只推進被選中那條連結串列的指標。一條連結串列耗盡，另一條的剩餘部分可以直接接到末尾。用哨兵和尾指標，第一次接節點也走同一套邏輯。

## Python 實現

輸入為兩條無環且不共享節點的單連結串列，可以為空。實現複用原節點並修改連結。值相等時先取第一條，保留每條輸入內部的相對順序。

```python
class ListNode:
    def __init__(self, value, next_node=None):
        self.value = value
        self.next = next_node


def merge_sorted_lists(first, second):
    dummy = ListNode(0)
    tail = dummy

    while first is not None and second is not None:
        if first.value <= second.value:
            tail.next = first
            first = first.next
        else:
            tail.next = second
            second = second.next
        tail = tail.next

    tail.next = first if first is not None else second
    return dummy.next


left = ListNode(1, ListNode(5))
right = ListNode(1, ListNode(3))
merged = merge_sorted_lists(left, right)
assert merged is left and merged.next is right
assert merged.next.next.value == 3 and merged.next.next.next.value == 5
assert merge_sorted_lists(None, None) is None
```

每輪開始時，到 `tail` 為止的輸出字首已按順序確定。下一個節點從兩邊未處理的頭裡選最小值，字首仍然有序。當一邊為空時，剩餘的節點本身已有序，而且值都不小於當前尾節點的值，可以直接接上。結果包含每個輸入節點一次，包括重複值。

設兩條連結串列長度為 `m` 和 `n`，最壞時間 **O(m + n)**，迭代的輔助空間 **O(1)**。若一開始有一條為空，直接返回另一條的頭節點。

## 面試要求寫遞迴時怎麼寫？

先確定結果的第一個節點，然後遞迴合併剩餘部分，把遞迴結果接到該節點的 `next`。任一輸入為空時，另一條就是剩餘結果。最壞時間 **O(m + n)**，額外遞迴棧也是 **O(m + n)**。

```python
def merge_sorted_lists_recursive(first, second):
    if first is None:
        return second
    if second is None:
        return first

    if first.value <= second.value:
        first.next = merge_sorted_lists_recursive(first.next, second)
        return first

    second.next = merge_sorted_lists_recursive(first, second.next)
    return second
```

## 參考資料

- 國內：[力扣：21. 合併兩個有序連結串列](https://leetcode.cn/problems/merge-two-sorted-lists/)：核對複用兩條輸入的所有節點及空連結串列的題意。
- 國內：[Doocs：21. 合併兩個有序連結串列](https://leetcode.doocs.org/lc/21/)：核對迭代接尾、遞迴接回和兩種實現的空間界限。
- 國內：[羅浩銘：LeetCode 101](https://haoming-luo.com/Doc/Machine_Learning/LeetCode%20101%20-%20A%20Grinding%20Guide.pdf#page=149)：參考連結串列基本操作一節，比較較小頭節點的選擇在遞迴與迭代中的寫法。
- 國內：[labuladong：合併兩個有序連結串列](https://labuladong.online/zh/visualization/leetcode/merge-two-sorted-lists/)：藉助連結串列視覺化核對當前頭與輸出尾各自何時移動。
- 國外：[Stanford CS106B：Section 6](https://web.stanford.edu/class/archive/cs/cs106b/cs106b.1198/section/6/Section6.pdf#page=2)：核對僅靠連結串列節點引用求遞迴合併的題型約束。
- 國外：[GeeksforGeeks：Merge Two Sorted Linked Lists](https://www.geeksforgeeks.org/dsa/merge-two-sorted-linked-lists/)：核對哨兵、尾指標和一邊耗盡後整段接入的做法。

---

## [Q-4170] 合併 K 個升序連結串列。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-4170
- **考點聚焦**：多路最小值與堆更新。把每條連結串列頭放入最小堆，反覆彈出最小節點接到結果尾部，並將其後繼入堆；堆最多K個節點，合併N個節點需O(N log K)，空連結串列不入堆。

## 核心回答

我會用**小頂堆儲存每條非空連結串列當前最靠前的節點**。每條連結串列已經升序，所以剩餘節點裡的最小值，一定能從這些候選裡取到。每次彈出堆頂，把這個節點接到結果尾部，然後只把它所在連結串列的下一個節點放進堆。堆空時，所有節點就都接完了。

設一共有 K 條連結串列、N 個節點。若 K 條都非空且 K 至少為 2，時間是 O(N log K)，額外空間是 O(K)。結果直接複用原節點。

## 實現

連結串列節點不共享、無環，允許空連結串列和重複值。合併會改寫原節點的 `next`。

```python
from __future__ import annotations

from dataclasses import dataclass
from heapq import heapify, heappop, heappush


@dataclass(eq=False)
class ListNode:
    val: int
    next: ListNode | None = None


def merge_k_lists(heads: list[ListNode | None]) -> ListNode | None:
    heap = [
        (head.val, index, head)
        for index, head in enumerate(heads)
        if head is not None
    ]
    heapify(heap)

    dummy = ListNode(0)
    tail = dummy
    while heap:
        _, index, node = heappop(heap)
        successor = node.next
        tail.next = node
        tail = node
        if successor is not None:
            heappush(heap, (successor.val, index, successor))

    return dummy.next
```

堆元素依次按節點值和連結串列下標比較。兩條連結串列的候選值相等時，用下標就能分出先後。由於同一條連結串列要先彈出舊候選才會補進新候選，堆裡不會同時出現來自同一條連結串列的兩個節點，Python 無須比較節點物件。

## 為什麼每次都能選對？

迴圈開始時，每條仍有剩餘節點的連結串列，都恰好有一個候選在堆裡，也就是它剩餘部分的第一個節點。這個候選不大於同一條連結串列的後續節點，所以堆頂就是所有尚未接入結果的節點中的最小值之一。取走它以後，從同一條連結串列補上後繼，其他連結串列的候選保留，下一輪仍滿足這個條件。

例如輸入 `[1, 5]`、`[1, 4]`、`[]`、`[-2, 7]`。初始候選值是 1、1、−2。取出 −2 後補入 7。隨後兩個值為 1 的節點都會接入，最終得到 `[-2, 1, 1, 4, 5, 7]`。沒有連結串列或全為空時，返回 `None`。

## 空連結串列很多時，複雜度怎麼算？

設實際非空連結串列數為 r。掃描 K 個表頭花 O(K)，批次建堆花 O(r)，後續每個節點各進出堆一次。計入空連結串列以及堆至多隻有一個元素的情況，時間上界是 O(K + N log(r + 1))。額外空間是 O(r + 1)，包括堆和一個哨兵節點。若每條都有 m 個節點且 K 至少為 2，代入 N = Km，就得到 O(Km log K)。

另一種方法是**分治歸併**。按下標把連結串列分成兩半，各自合併後再合併兩條結果。每個節點每層至多經過一次合併，共 O(log K) 層。若用遞迴分組和迭代的雙連結串列合併，額外空間是 O(log K) 的遞迴棧。把連結串列逐條併入已有結果時，早加入的節點可能反覆經過合併，最壞時間為 O(NK)。

## 參考資料

- 國內：[Doocs LeetCode Wiki：合併 K 個升序連結串列](https://leetcode.doocs.org/lc/23/)：參考堆中僅保留各連結串列當前表頭，以及每次從原連結串列補入一個後繼。
- 國內：[程式碼隨想錄：合併 K 個升序連結串列](https://programmercarl.com/hot100/0023.merge-k-sorted-lists.html)：參考每條等長時按 Km 代入，以及分治歸併的分層成本。
- 國內：[力扣加加：合併 K 個升序連結串列](https://leetcode-solution-leetcode-pp.gitbook.io/leetcode-solution/hard/23.merge-k-sorted-lists)：核對遞迴分組的實現，並明確棧空間依賴迭代合併兩條連結串列。
- 國內：[OI Wiki：二叉堆](https://oi-wiki.org/ds/binary-heap/)：核對一次插入或彈出只調整一條路徑，以及自底向上建堆的線性成本。
- 國外：[NeetCode：Merge K Sorted Lists](https://neetcode.io/solutions/merge-k-sorted-lists)：參考跳過空表頭、用哨兵接入原節點，以及逐條合併的最壞時間。
- 國外：[Python 標準庫：heapq](https://docs.python.org/3/library/heapq.html#priority-queue-implementation-notes)：參考給相同優先順序的條目加第二比較鍵，並核對 `heapify` 的時間複雜度。

---

## [Q-0040] 如何檢測連結串列是否存在環？

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0040
- **考點聚焦**：快慢指標的相對運動。快指標走兩步、慢指標走一步；相遇說明有環，快指標先到空說明無環，額外空間 O(1)。

## 核心回答

可以使用快慢指標：兩個指標都從頭節點出發，`slow` 每輪走一步，`fast` 每輪走兩步。移動後若指向同一個節點，說明有環；如果快指標或它的下一節點為空，則無環。

有環時，慢指標最終進入環中，此後快指標相對慢指標每輪前進一個節點，必然在有限輪內追上。時間複雜度是 O(n)，額外空間是 O(1)，其中 n 是從頭節點能夠到達的不同節點數。

比較的是**節點身份，而不是節點值**。兩個不同節點即使都存了數字 1，也不代表形成環；判斷過程中也不需要修改連結串列。

## Python 實現

假設節點有 `val` 和 `next` 欄位，輸入連結串列在本次檢查期間保持穩定。

```python
def has_cycle(head) -> bool:
    slow = fast = head
    while fast is not None and fast.next is not None:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            return True
    return False
```

迴圈條件先確認 `fast` 和 `fast.next` 存在，再訪問 `fast.next.next`。第三個節點可以為空，賦值給 `fast` 後，下一輪自然退出。

初始化時兩個指標本來都指向頭節點，所以先移動，再比較。否則任何非空連結串列都會被誤判為有環。`Python` 的 `is` 比較物件身份，不受節點類自定義 `__eq__` 的影響。

## 為什麼不會一直錯過？

無環時，沿著 `next` 只能不斷向後，最終到達空節點，因此迴圈會結束。

有環時，設入環前有 a 個節點，環長為 L。慢指標進入環後，快指標也已經在環內；此後每輪兩者之間的相對位置改變一格。沿環的距離只有 L 種餘數，至多再經過 L 輪就會重合。因此總輪數是 O(a + L)，並不會無限繞下去。

這裡按每輪結束時的位置比較。快指標一次走兩步不影響結論，因為它相對每輪走一步的慢指標，淨增加的距離仍然是一格。

## 邊界情況

- **空連結串列：** 迴圈不執行，返回 `False`。
- **單節點、`next` 為空：** 無環。
- **單節點指向自己：** 移動後兩個指標仍在該節點，返回 `True`。
- **環入口是頭節點或中間節點：** 都可以檢測，不要求尾節點一定回到頭部。
- **多個節點值相同：** 按物件身份判斷，不會因為值重複而誤報。

例如三個值都為 1 的節點，若最後指向空，仍然無環；若最後指回第二個節點，才形成從第二個節點開始的環。

## 常見追問

**能不能用雜湊集合？**

可以。遍歷時記錄已經到達的節點身份，再次遇到同一個節點就有環，走到空則無環。使用合適雜湊集合時，期望時間 O(n)、額外空間 O(n)。若節點類重寫了相等和雜湊規則，要確保集合記錄的仍是節點身份；快慢指標則不需要儲存這份集合。

**相遇點就是環入口嗎？**

不一定。第一次相遇後，讓一個指標回到頭節點，另一個留在相遇點，二者都改成每次走一步，再相遇的位置才是入口。

設頭部到入口距離為 a，入口到首次相遇點沿環距離為 b。由於快指標走過的總路程是慢指標的兩倍，可以推出 `a + b` 是環長 L 的整數倍。相遇點再前進 a 步恰好到入口，從頭出發前進 a 步也到入口，因此二者會在那裡相遇。

**怎麼求環長？**

確認有環後，固定首次相遇節點，讓另一個指標沿 `next` 前進並計數，第一次回到該節點時的步數就是環長。檢測入口和環長都可以繼續保持 O(n) 時間、O(1) 額外空間。

## 參考資料

- 國內：[Doocs：Linked List Cycle](https://github.com/doocs/leetcode/blob/main/solution/0100-0199/0141.Linked%20List%20Cycle/README.md)：參考雜湊集合與快慢指標兩種方案，說明正文中檢測環的移動過程及額外空間取捨。
- 國內：[程式碼隨想錄：環形連結串列 II](https://github.com/youngyangyang04/leetcode-master/blob/master/problems/0142.环形链表II.md)：判斷有環時的相對追趕，以及相遇點與入口的關係，支援常數空間解法和入口追問的推導。
- 國內：[Hello 演算法：連結串列](https://www.hello-algo.com/chapter_array_and_linkedlist/linked_list/)：依據節點值與 next 引用的區別，解釋正文中按節點身份判斷環、不能將重複值當成環的原因。
- 國外：[LeetCode：Linked List Cycle](https://leetcode.com/problems/linked-list-cycle/)：依據原題的環定義和輸入約束，說明正文中空連結串列、自環與連線位置的邊界。
- 國外：[Python 語言參考：Identity comparisons](https://docs.python.org/3/reference/expressions.html#is)：物件身份比較與可自定義的值比較有不同語義，說明實現中為什麼用 `is` 判斷兩個指標是否指向同一節點。

---

## [Q-2005] 用兩個棧實現一個佇列。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2005
- **考點聚焦**：棧間轉移與攤還複雜度。入隊壓輸入棧，出隊棧空才把輸入逐項倒過去，再彈頂；每元素最多搬一次，攤還O(1)。

## 核心回答

用一個輸入棧接收入隊元素，一個輸出棧負責出隊。輸入棧中的後進先出順序，經過一次整體倒入輸出棧後，再反轉成佇列需要的先進先出順序。只有輸出棧為空時才搬運，輸出棧還有舊元素時不能把新元素蓋到它上面。

每個元素最多進入輸入棧一次、轉移一次、出隊一次，因此一串操作的總成本與運算元成正比，入隊與出隊的攤還時間為 O(1)。單次觸發整體搬運的出隊仍可能是 O(n)，空間複雜度為 O(n)。

## Python 實現

空佇列的 `pop()` 和 `peek()` 丟擲 `IndexError`；`peek()` 檢視而不刪除。這裡使用 `list` 尾部作為棧頂，不能使用頭部刪除來假裝棧操作。

```python


class TwoStackQueue:
    def __init__(self):
        self.inbox, self.outbox = [], []

    def push(self, value):
        self.inbox.append(value)

    def _prepare(self):
        if not self.outbox:
            while self.inbox:
                self.outbox.append(self.inbox.pop())

    def pop(self):
        self._prepare()
        if not self.outbox:
            raise IndexError("empty queue")
        return self.outbox.pop()

    def peek(self):
        self._prepare()
        if not self.outbox:
            raise IndexError("empty queue")
        return self.outbox[-1]

    def empty(self):
        return not self.inbox and not self.outbox
```

## 為什麼只在輸出棧為空時搬運

依次入隊 `1,2`，輸出棧搬成 `[2,1]`，第一次出隊得到 `1`。此時再入隊 `3`，隊頭仍是輸出棧裡的 `2`；等 `2` 出隊後，才把輸入棧裡的 `3` 搬過來。

如果每次出隊都把輸入棧倒入已有輸出棧，新元素會蓋住尚未出隊的舊元素，破壞先後順序。佇列為空則要求兩個棧同時為空，不能只看其中一個。

該版本只定義單執行緒容器行為。多執行緒中需要把檢查、搬運和取值作為同一臨界區保護，兩個棧各自執行緒安全並不能自動保證整個佇列正確。

## 參考資料

- 國內：[程式碼隨想錄：用棧實現佇列](https://github.com/youngyangyang04/leetcode-master/blob/master/problems/0232.%E7%94%A8%E6%A0%88%E5%AE%9E%E7%8E%B0%E9%98%9F%E5%88%97.md)：採用輸出棧為空才整體搬運的策略，複雜度明確區分單次O(n)與攤還O(1)。
- 國內：[JavaGuide：線性資料結構](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/cs-basics/data-structure/linear-data-structure.md)：採用棧與佇列的先後順序約束，說明單個棧操作不等於整個佇列操作。
- 國內：[JavaGuide：集合常見問題（上）](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/collection/java-collection-questions-01.md)：參考佇列與雙端佇列的入出順序和空佇列介面，確定本題只在棧頂操作、空佇列立即拋錯的契約。
- 國內：[JavaGuide：ArrayList原始碼分析](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/collection/arraylist-source-code.md)：借鑑動態陣列尾部操作與擴容的成本分析，區分單次最壞耗時和攤還成本；`Python`介面另按官方資料核對。
- 國外：[Python：Data Structures](https://docs.python.org/3/tutorial/datastructures.html)：核對 `list` 作為棧的 `append()`/`pop()` 用法，以及普通佇列不適合反覆刪除列表頭部。
- 國外：[Python：Sequence Types](https://docs.python.org/3/library/stdtypes.html#lists)：核對列表尾部刪除、索引與空列表訪問行為，落實示例介面。

---

## [Q-2809] 陣列與連結串列有什麼區別？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2809
- **考點聚焦**：記憶體組織、訪問與修改成本。陣列連續儲存便於O(1)下標訪問但中間插刪常需移動，連結串列靠指標連線、定位O(n)，已定位節點插刪可O(1)，還需比較快取與指標開銷。

## 核心回答

**陣列靠下標定位，連結串列靠節點間的連結定位。** 陣列的槽位連續，可以直接算出第 `i` 個槽位的地址，按下標訪問是 O(1)。要在中間插入或刪除，並保持原有順序，後面的元素通常要搬動，最壞 O(n)。連結串列的節點可以分散儲存，按下標找位置通常要逐個走，最壞 O(n)。如果已經拿到插刪需要的節點或前驅，修改幾個連結就能完成，耗時 O(1)。

頻繁按下標讀取、順序掃描或從末尾追加，通常適合陣列或動態陣列。已經能直接定位節點，還要反覆在中間移動或刪除它們，可以考慮連結串列。

## 訪問和插刪的成本

| 操作                       | 陣列或動態陣列                             | 普通連結串列                                    |
| -------------------------- | ------------------------------------------ | ------------------------------------------- |
| 按下標訪問                 | O(1)，按基址與槽位大小計算位置             | 最壞 O(n)，沿連結走到目標位置               |
| 按值查詢                   | 無序時最壞 O(n)。有序時可以二分到 O(log n) | 逐個訪問，最壞 O(n)                         |
| 在中間插入或刪除，保持順序 | 要移動後續槽位，最壞 O(n)                  | 已知必要連結時 O(1)，找位置的成本另算       |
| 末尾追加                   | 動態陣列攤還 O(1)，遇到擴容的一次可能 O(n) | 有尾指標時 O(1)，僅維護頭指標時需要走到尾部 |

例如把 `X` 插到 `A、B、C、D` 的 `B` 後面。陣列即使有空餘容量，也要把 `C、D` 向後移一格。單連結串列若已經拿到節點 `B`，只需把 `X` 指向 `C`，再把 `B` 指向 `X`。要從單連結串列刪除 `C`，通常得拿到 `B` 才能修改它的連結。雙向連結串列有前驅指標，拿到 `C` 就能接回兩邊的節點。

## 記憶體差異如何影響選型？

陣列連續的是**槽位**。如果槽位裡存物件引用，物件本身可以分散在堆上。連續掃描這些槽位通常有更好的快取區域性性。動態陣列透過保留部分容量減少擴容頻率，分配新陣列並複製元素時會集中付出搬移成本。連結串列逐個分配節點，單連結串列要多存一個後繼連結，雙連結串列還要存前驅連結，遍歷時可能在記憶體中跳得更遠。

以 Java 的 `ArrayList` 和 `LinkedList` 為例，前者是可增長的陣列，按下標讀取是常數時間，末尾追加是攤還常數時間。後者是雙向連結串列，按下標找位置時從較近的一端遍歷，最壞仍是線性時間。一個適合雙連結串列的場景是 LRU 快取，雜湊表先拿到節點，雙連結串列再把這個節點移到最近使用的一端。

## 參考資料

- 國內：[Hello 演算法：陣列](https://github.com/krahets/hello-algo/blob/main/docs/chapter_array_and_linkedlist/array.md)：參考連續槽位、地址計算與快取的關係，解釋為什麼適合按下標訪問和順序掃描。
- 國內：[Hello 演算法：連結串列](https://github.com/krahets/hello-algo/blob/main/docs/chapter_array_and_linkedlist/linked_list.md)：核對單連結串列、雙向連結串列的節點欄位，說明前驅連結換來的訪問能力及空間成本。
- 國內：[JavaGuide：線性資料結構](https://javaguide.cn/cs-basics/data-structure/linear-data-structure.html)：採用先定位節點再修改連結的比較口徑，區分總成本與實際插刪成本。
- 國內：[OI Wiki：連結串列](https://oi-wiki.org/ds/linked-list/)：參考單向連結串列插入步驟，核對新節點先接原後繼、前驅再改指向的順序。
- 國外：[Oracle JDK 25 API：ArrayList](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/ArrayList.html)：核對動態陣列的容量、常數時間下標訪問和攤還常數時間追加。
- 國外：[Oracle JDK 25 API：LinkedList](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/LinkedList.html)：確認 Java 雙向連結串列按下標訪問時從較近的一端遍歷。

---

## [Q-3662] 用連結串列實現兩數相加。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3662
- **考點聚焦**：數位對齊與最終進位。最低位在表頭時逐節點相加並儲存進位，直到兩連結串列和進位都結束；高位在前時可先用棧對齊數位。

## 核心回答

先確認數位的存放順序。如果個位在表頭，兩條鏈可以從頭一起走，正好按豎式加法從低位加到高位。每一輪把兩個當前數字和進位相加，取餘數寫進結果節點，取商留給下一輪。一條鏈先結束，它在剩餘位置按 0 算。只要還有節點或進位，就繼續。我會用一個啞節點和尾指標把結果接成新連結串列，最後返回啞節點的下一個節點。

例如 `5 → 9` 表示 95，`7` 表示 7。個位相加得到 12，寫 2、進 1。十位是 `9 + 0 + 1 = 10`，寫 0、再進 1。輸入都走完後還要補一個 1，所以結果是 `2 → 0 → 1`，表示 102。

## Python 實現

每個節點存一個 0 到 9 的數字。輸入是最低位在前的非負整數連結串列，除數字 0 外，最高位非零。下面也允許用空連結串列表示 0，結果中的 0 用一個節點表示。

```python
from __future__ import annotations


class ListNode:
    def __init__(self, val: int, next_node: ListNode | None = None):
        self.val = val
        self.next = next_node


def add_two_numbers(left: ListNode | None, right: ListNode | None) -> ListNode:
    dummy = ListNode(0)
    tail = dummy
    carry = 0

    while left is not None or right is not None or carry:
        total = carry
        if left is not None:
            total += left.val
            left = left.next
        if right is not None:
            total += right.val
            right = right.next

        carry, digit = divmod(total, 10)
        tail.next = ListNode(digit)
        tail = tail.next

    if dummy.next is None:
        return ListNode(0)
    return dummy.next
```

進入每一輪前，結果連結串列裡已經接好了所有更低位，`carry` 是這些低位傳到當前位的進位。兩個數字和進位的總和最大是 19，除以 10 得到的餘數就是當前位，商只會是 0 或 1。兩條鏈都讀完、進位也為 0 時，所有數位才算處理完。

兩條鏈的長度分別為 `m` 和 `n`。非空輸入下，最多處理 `max(m, n) + 1` 位，時間是 `O(max(m, n))`。兩個空連結串列時只建立一個零節點。除結果節點外只用常數個變數，額外空間為 `O(1)`。計入結果連結串列則佔 `O(max(m, n) + 1)` 空間。輸入節點的值和指向均可原樣保留。

## 最高位在表頭怎麼辦？

先把兩條鏈分別壓進兩個棧。棧頂是個位，繼續彈棧就能按低位到高位做同樣的加法。每新算出的一位更高，把它接在結果頭部即可。兩個棧合計需要 `O(m + n)` 額外空間。

## 參考資料

- 國內：[Doocs 開源社群：兩數相加](https://leetcode.doocs.org/lc/2/)：用於確認個位在表頭、短鏈補零，以及兩條鏈和最後的進位都處理完才結束。
- 國內：[力扣加加：兩數相加](https://leetcode-solution-leetcode-pp.gitbook.io/leetcode-solution/medium/2.add-two-numbers)：用於核對啞節點接第一位、尾指標後移及最後返回啞節點之後的新連結串列。
- 國內：[D瓜哥：兩數相加](https://diguage.github.io/leetcode/0002-add-two-numbers.html)：用於核對一條鏈先讀完後繼續消耗剩餘節點，以及最高位額外建節點的情況。
- 國內：[OI Wiki：高精度計算](https://oi-wiki.org/math/bignum/)：用於核對十進位制低位向高位傳進位的算術規則。
- 國外：[NeetCode：Add Two Numbers](https://neetcode.io/solutions/add-two-numbers)：用於核對迭代實現的時間，以及輔助空間和輸出連結串列的空間口徑。
- 國外：[Dmitry Babichev：Add Two Numbers II](https://flykiller.github.io/leetcode/0445)：用於核對最高位在表頭時的雙棧取數和從頭部接結果節點。

---

## [Q-6188] 求固定長度滑動視窗的最大值。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6188
- **考點聚焦**：單調佇列與視窗過期。用單調遞減雙端佇列存下標，入新值時彈掉尾部更小項、移除過期隊首；每完整視窗隊首是最大值，各下標最多進出一次，均攤 O(n)。

## 核心回答

**用雙端佇列儲存仍有機會當最大值的下標。** 每次視窗右移，先從隊首刪掉滑出視窗的下標，再從隊尾刪掉值小於或等於新元素的下標。舊元素既不比新元素大，又會更早離開視窗，後續的最大值可以用新元素代表。把新下標加到隊尾，佇列裡的值保持從大到小，視窗湊滿就輸出隊首對應的值。

## 為什麼只保留候選就夠？

佇列裡的下標按進入順序排列，所以過期元素只會出現在前面。一箇舊下標從隊尾被刪時，它右邊已經有了一個值至少一樣大的新下標。只要舊下標還在後續視窗裡，這個新下標就也在。如果這個新下標後來也被替換，替代它的下標同樣更晚，值也至少一樣大。因此每個完整視窗都保留了一個能代表最大值的候選，最大的候選在隊首。

例如 `[5, 5, 1, 3]`，視窗長度為 2。第二個 `5` 進入時替代第一個 `5`，前兩個視窗的最大值都是 `5`。第三個視窗內只剩 `[1, 3]`，第二個 `5` 的下標已過期，從隊首移除，新來的 `3` 再從隊尾淘汰 `1`。結果是 `[5, 5, 3]`。

## Python 實現

設 `n` 為陣列長度，視窗長度滿足 `1 <= k <= n`。下面把範圍外的視窗長度視為引數錯誤。

```python
from collections import deque


def sliding_window_max(nums, k):
    if not 1 <= k <= len(nums):
        raise ValueError("k must be between 1 and len(nums)")

    candidates = deque()
    result = []

    for right, value in enumerate(nums):
        left = right - k + 1
        while candidates and candidates[0] < left:
            candidates.popleft()

        while candidates and nums[candidates[-1]] <= value:
            candidates.pop()
        candidates.append(right)

        if left >= 0:
            result.append(nums[candidates[0]])

    return result


assert sliding_window_max([5, 5, 1, 3], 2) == [5, 5, 3]
assert sliding_window_max([-2, -5], 1) == [-2, -5]
assert sliding_window_max([-2, -5], 2) == [-2]
```

一次移動可能彈出多個下標。把整個掃描合起來看，每個下標入隊一次、最多出隊一次，因此時間 **O(n)**。佇列最多保留一個視窗中的 `k` 個下標，輔助空間 **O(k)**，另有 `n - k + 1` 個輸出。

## 參考資料

- 國內：[OI Wiki：單調佇列](https://oi-wiki.org/ds/monotonic-queue/)：參考固定視窗的候選淘汰原則及位置記錄，核對為何可以從兩端刪除。
- 國內：[程式碼隨想錄：239. 滑動視窗最大值](https://programmercarl.com/algo/stack-queue/0239-sliding-window-maximum.html)：核對雙端佇列維護與完整視窗輸出的順序。
- 國內：[力扣：239. 滑動視窗最大值](https://leetcode.cn/problems/sliding-window-maximum/description/)：採用視窗每次右移一位、輸出各窗最大值以及有效視窗長度的題意。
- 國內：[塵世棧幀：滑動視窗最大值](https://blog.zhoujun.dev/article/lc-239-sliding-window-maximum/)：參考用下標與數值分別決定兩端的刪除，採用會同時發生這兩種刪除的自寫示例。
- 國外：[CP-Algorithms：Minimum Stack / Minimum Queue](https://cp-algorithms.com/data_structures/stack_queue_modification.html)：借鑑固定長度最小值問題的下標過期和入隊、出隊計數，把比較方向調整為最大值。
- 國外：[NeetCode：Sliding Window Maximum](https://neetcode.io/solutions/sliding-window-maximum)：核對儲存下標時可以刪掉較早的等值元素，以及輸出數量的邊界。

---

## [Q-0429] 刪除連結串列中的重複元素。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0429
- **考點聚焦**：重複值語義與連結串列指標修改。若是有序連結串列且重複值保留一次，相等時讓當前節點跳過後繼，刪除後留在原處繼續比較；重複值全部刪除時另按整段處理。

## 核心回答

若題意是“有序單連結串列中每個值保留一次”，重複值必然相鄰。用`cur`掃描：`cur`與後繼值相等時，讓`cur.next`跳過後繼，`cur`留在原處繼續檢查；不相等才前進。一次遍歷O(n)，額外空間O(1)，原地修改連結。

開始前要確認兩個條件：連結串列是否有序，以及重複值是保留一個還是全部刪除。後一種題需要識別整段重複節點，不能直接套下面程式碼。

## 實現

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


def delete_duplicates(head):
    cur = head
    while cur is not None and cur.next is not None:
        if cur.val == cur.next.val:
            cur.next = cur.next.next
        else:
            cur = cur.next
    return head
```

程式碼假設輸入為有限、無環、按值非遞減排列的單連結串列。`Python`解除本鏈上的引用不等於強制釋放物件；如果別處還持有節點引用，節點仍可能存在。

## 為什麼刪除後cur不能立即前進

對1→1→1→2，第一次跳過後變成1→1→2。若`cur`立即前進到第二個1，就會漏掉它與已保留第一個1的重複關係。留在原處繼續比較，才能刪除整個重複段中的多餘節點。

迴圈中，`cur`之前的部分已去重，`cur`是當前值保留的節點；每次操作要麼刪除一個尚未處理節點，要麼向後移動一步，因此總處理次數為線性。空連結串列直接返回`None`，單節點不進入迴圈，全相同連結串列只保留頭節點。

## 追問

**如果無序呢？** 可用集合儲存見過的值並跳過後續重複節點，平均O(n)時間、O(n)額外空間；若要求O(1)空間，則通常需要巢狀掃描，時間O(n²)。排序會改變原有順序，應先確認允許。

**如果重複值一個也不留呢？** 例如1→1→2應返回2，需要用啞節點和前驅識別整段重複值，頭部也可能被刪除。這是另一種題意。

**`C++`需要delete嗎？** 應按節點所有權約定釋放被移除的節點，先保留其後繼再釋放，避免懸垂引用；共享或託管節點不能隨意delete。

## 參考資料

- 國內：[Doocs：刪除排序連結串列中的重複元素](https://github.com/doocs/leetcode/blob/main/solution/0000-0099/0083.Remove%20Duplicates%20from%20Sorted%20List/README.md)：說明有序連結串列中重複元素保留一次的題意，並展示相等時跳過後繼的操作。
- 國內：[Hello演算法：連結串列](https://www.hello-algo.com/chapter_array_and_linkedlist/linked_list/)：透過節點引用與節點值的區別，解釋為什麼修改 next 就能刪除後繼節點。
- 國內：[WeThinkIn：線性資料結構高頻考點](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/数据结构%26算法基础/02_线性数据结构高频考点.md)：參考節點連結與順序訪問，說明正文中沿 next 線性掃描並原地改鏈的處理方式。
- 國外：[LeetCode：Remove Duplicates from Sorted List](https://leetcode.com/problems/remove-duplicates-from-sorted-list/)：區分保留一個與刪除所有重複值兩種題意。
- 國外：[Python軟體基金會：Assignment statements](https://docs.python.org/3/reference/simple_stmts.html#assignment-statements)：依據屬性賦值修改物件引用的語義，說明正文中透過修改 next 刪除後繼、不必複製連結串列的機制。

---

## [Q-1122] 判斷括號字串是否有效。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1122
- **考點聚焦**：棧匹配與未閉合狀態。左括號入棧，右括號必須匹配棧頂後彈出，結尾棧空才有效，先處理空輸入與非括號約定。

## 核心回答

**用棧儲存尚未匹配的括號。** 最近開啟的一層必須最先閉合。遇到左括號就把它所期待的右括號壓棧，遇到右括號時，如果棧為空或棧頂和它不相同，立即判為無效。匹配成功就彈出棧頂。掃描結束後，棧空才表示所有層都已經閉合。

以 `()`、`[]`、`{}` 三類括號為例，`{[()]}` 有效，`([)]` 交錯閉合所以無效。這裡約定空字串有效，出現非括號字元返回 `False`。

## Python 實現

```python
def is_valid_parentheses(text: str) -> bool:
    closing_for = {"(": ")", "[": "]", "{": "}"}
    expected: list[str] = []

    for char in text:
        if char in closing_for:
            expected.append(closing_for[char])
        elif not expected or expected[-1] != char:
            return False
        else:
            expected.pop()

    return not expected
```

每次處理完一個字首，棧裡儲存的就是這個字首尚待閉合的各層，棧頂對應最內層。以 `([)]` 為例，先後壓入 `)` 和 `]`，讀到第一個 `)` 時，最內層仍在等 `]`，因此立即判錯。若一開始就遇到右括號，棧為空，說明沒有對應的左括號。若掃完後棧非空，說明還有左括號未閉合。

掃描每個字元一次，時間 O(n)。空間取決於掃描中同時未閉合的最多層數，最壞為 O(n)。如果輸入僅允許括號字元，長度為奇數時可以在掃描前判錯。若題目只支援圓括號，可以用計數器記錄未閉合的左括號數量，途中一旦為負立即判錯，最後為零才有效，同樣是 O(n) 時間，額外空間為 O(1)。

## 參考資料

- 國內：[程式碼隨想錄：有效的括號](https://github.com/youngyangyang04/leetcode-master/blob/b43def349578bdbda371f00da505d3099374910d/problems/0020.%E6%9C%89%E6%95%88%E7%9A%84%E6%8B%AC%E5%8F%B7.md)：採用把期待的右括號入棧的寫法，直接用當前字元與棧頂比較。
- 國內：[Doocs：有效的括號](https://leetcode.doocs.org/lc/20/)：參考交錯括號的反例，解釋相同型別的配對還須遵循巢狀順序。
- 國內：[ITCharge：有效的括號](https://algo.itcharge.cn/solutions/0001-0099/valid-parentheses/)：參考輸入只含括號時奇數長度可以提前判錯的條件。
- 國內：[Hello 演算法：棧](https://github.com/krahets/hello-algo/blob/main/docs/chapter_stack_and_queue/stack.md)：用棧的後進先出規則解釋最近開啟的一層先閉合，並核對陣列棧的末端操作。
- 國外：[NeetCode：Valid Parentheses](https://neetcode.io/solutions/valid-parentheses)：參考棧空時遇到右括號和遍歷完成仍有未閉合項這兩類邊界，說明它們各在何時發現。
- 國外：[Python 官方教程：Using Lists as Stacks](https://docs.python.org/3/tutorial/datastructures.html#using-lists-as-stacks)：核對用列表末端 `append()` 和 `pop()` 完成入棧和出棧。

---

## [Q-8359] 將連結串列節點兩兩交換，並說明空連結串列和單節點的處理。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-8359
- **考點聚焦**：相鄰節點與連線維護。藉助哨兵儲存每對節點的前驅，調整兩節點及後繼的連線，保留不足一對的尾節點，保證不丟鏈或形成環。

## 核心回答

**加一個哨兵節點，從頭開始把相鄰兩個節點成對調換。** 每次用 `prev` 記錄當前一對的前驅，先把第一個節點接到這一對後面的節點，再讓第二個節點接到第一個，最後把 `prev` 接到第二個上。交換後原來的第一個變成這一對的尾，從它繼續找下一對。剩下零個或一個節點時即結束。

## Python 實現

```python
class ListNode:
    def __init__(self, val: int = 0, next=None):
        self.val = val
        self.next = next


def swap_pairs(head: ListNode | None) -> ListNode | None:
    dummy = ListNode(next=head)
    prev = dummy

    while prev.next is not None and prev.next.next is not None:
        first = prev.next
        second = first.next
        first.next = second.next
        second.next = first
        prev.next = second
        prev = first

    return dummy.next
```

原來是 `prev → first → second → tail`，執行後變成 `prev → second → first → tail`。三個連線分別管後繼、對內次序和已處理字首。先儲存 `second`，斷開原來的 `first.next` 後仍能訪問第二個節點，重連過程也不會形成 `first ↔ second` 環。

例如 `1 → 2 → 3 → 4 → 5` 的結果為 `2 → 1 → 4 → 3 → 5`。空連結串列的哨兵後面為空，單節點的後面湊不齊一對，兩種都直接返回原頭。若節點值相同，也可以用物件身份檢查順序，驗證實際改的是連結。假設輸入是普通無環單連結串列，耗時 O(n)，額外空間 O(1)。

## 參考資料

- 國內：[Doocs · 兩兩交換連結串列中的節點](https://leetcode.doocs.org/lc/24/)：核對不改節點值的題意與列舉每對節點的迴圈條件。
- 國內：[LearnKu · 程式碼隨想錄演算法訓練營第四天](https://learnku.com/articles/85505)：參考哨兵、重連過程中保留節點引用與前驅移動。
- 國內：[Wenchao · 連結串列交換與雙指標](https://venture-li.github.io/Carl-Day04/)：對照直接處理頭部時遇到的組間連線問題。
- 國內：[shgopher · LeetCode Collection](https://shgopher.github.io/pdf/leetcode-collection.pdf#page=26)：對照遞迴與迭代在棧空間上的差異。
- 國外：[WalkCCC · Swap Nodes in Pairs](https://walkccc.me/LeetCode/problems/24/)：交叉檢查迭代分支的指標推進。
- 國外：[GeeksforGeeks · Pairwise Swap in a Linked List](https://www.geeksforgeeks.org/dsa/pairwise-swap-elements-of-a-given-linked-list/)：核對奇數節點尾部保留和節點身份。

