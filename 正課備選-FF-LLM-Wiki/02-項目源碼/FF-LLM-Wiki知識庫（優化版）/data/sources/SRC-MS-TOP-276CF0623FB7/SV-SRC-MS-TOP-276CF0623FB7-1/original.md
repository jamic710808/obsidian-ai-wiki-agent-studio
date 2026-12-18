---
title: "演算法與程式設計題｜併發、檔案與工程編碼"
category: "coding"
topic: "併發、檔案與工程編碼"
questionCount: 10
source: "https://github.com/didilili/mianstack"
---

# 演算法與程式設計題｜併發、檔案與工程編碼

本原件完整彙整面棧 MianStack「**演算法與程式設計題 → 併發、檔案與工程編碼**」專題下全部 **10 篇已作答精華題解**（繁體中文版）。

---

## [Q-1241] 實現執行緒安全的 LRU 快取。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1241
- **考點聚焦**：淘汰連結串列與完整操作互斥。雜湊表加雙向連結串列，get/put 移動節點與淘汰由同鎖保護完整操作；只換併發 Map 不能保護連結串列不變數。

## 核心回答

可以用**雜湊表加雙向連結串列，再用同一把鎖保護完整操作**。雜湊表把鍵對映到節點，連結串列按最近訪問順序排列；`get` 命中、`put` 更新或新增，都把節點移到最近使用端，超出容量就淘汰另一端。

執行緒安全的關鍵是：查表、移動節點、插入與淘汰屬於一個臨界區，不能只保護雜湊表。`get` 命中也會修改連結串列，因此同樣需要獨佔保護。下面實現單程序、按條目數限容的嚴格 `LRU`，採用 `Java` 泛型和 `synchronized`。

## 程式碼實現

約定：容量為 0 時不儲存資料，負容量非法；不接受 `null` 鍵和值，`get` 未命中返回 `null`。`head` 後面是最久未用的節點，`tail` 前面是最近使用的節點；兩個哨兵不儲存業務條目。

```java
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

public final class ThreadSafeLruCache<K, V> {
    private final int capacity;
    private final Map<K, Node<K, V>> index = new HashMap<>();
    private final Node<K, V> head = new Node<>(null, null);
    private final Node<K, V> tail = new Node<>(null, null);

    private static final class Node<K, V> {
        final K key;
        V value;
        Node<K, V> prev;
        Node<K, V> next;

        Node(K key, V value) {
            this.key = key;
            this.value = value;
        }
    }

    public ThreadSafeLruCache(int capacity) {
        if (capacity < 0) {
            throw new IllegalArgumentException("capacity must be nonnegative");
        }
        this.capacity = capacity;
        head.next = tail;
        tail.prev = head;
    }

    public synchronized V get(K key) {
        Objects.requireNonNull(key, "key");
        Node<K, V> node = index.get(key);
        if (node == null) {
            return null;
        }
        moveToMru(node);
        return node.value;
    }

    public synchronized void put(K key, V value) {
        Objects.requireNonNull(key, "key");
        Objects.requireNonNull(value, "value");
        if (capacity == 0) {
            return;
        }
        Node<K, V> node = index.get(key);
        if (node != null) {
            node.value = value;
            moveToMru(node);
            return;
        }
        node = new Node<>(key, value);
        index.put(key, node);
        linkAtMru(node);
        if (index.size() > capacity) {
            Node<K, V> victim = head.next;
            unlink(victim);
            index.remove(victim.key);
        }
    }

    public synchronized V remove(K key) {
        Objects.requireNonNull(key, "key");
        Node<K, V> node = index.remove(key);
        if (node == null) {
            return null;
        }
        unlink(node);
        return node.value;
    }

    public synchronized int size() {
        return index.size();
    }

    public synchronized List<K> keysFromLru() {
        List<K> keys = new ArrayList<>();
        for (Node<K, V> node = head.next; node != tail; node = node.next) {
            keys.add(node.key);
        }
        return List.copyOf(keys);
    }

    private void moveToMru(Node<K, V> node) {
        unlink(node);
        linkAtMru(node);
    }

    private void unlink(Node<K, V> node) {
        node.prev.next = node.next;
        node.next.prev = node.prev;
    }

    private void linkAtMru(Node<K, V> node) {
        node.prev = tail.prev;
        node.next = tail;
        tail.prev.next = node;
        tail.prev = node;
    }
}
```

## 為什麼這個鎖範圍足夠

所有公開的狀態訪問都鎖住同一個快取例項，輔助連結串列方法只由持鎖的操作呼叫。其他執行緒不會在“雜湊表已經插入、連結串列尚未連線”或者“新增後尚未淘汰”的中間狀態訪問快取，因此每次操作完成時，雜湊表和連結串列保持一一對應，容量不超過上限。

返回的是值和鍵列表副本，沒有暴露內部節點、`Map` 或活躍迭代器。鍵的 `hashCode`、`equals` 應保持穩定；如果值是可變物件，呼叫方拿到它之後的修改仍需要自行協調，快取鎖不會保護物件內部的所有操作。

正常雜湊分佈下，`get`、`put`、`remove` 的資料結構操作平均為 O(1)，不包含鎖等待；空間為 O(capacity)。`keysFromLru` 建立快照是 O(n)，不屬於常數時間介面。多個獨立方法呼叫也不會自動組成業務原子操作。

## 一個順序例子

容量為 2，依次放入 A、B，最久未用到最近使用的順序是 A、B；訪問 A 後變為 B、A；再放 C，淘汰 B，留下 A、C。更新 A 的值也會使它成為最近使用的條目，不應額外佔一個位置。

## 追問：讀寫鎖、分段和過期時間怎麼加

嚴格 `LRU` 的 `get` 命中會改變順序，不能簡單放進共享讀鎖；換成 `ConcurrentHashMap` 也不能單獨保護另一條雙向連結串列。單鎖方案容易保證全域性順序，但高競爭下會序列化；分段可減少競爭，不過若每段獨立淘汰，得到的是分段 `LRU`，不再等同全域性嚴格 `LRU`。

若允許用標準庫，可將訪問有序的 `LinkedHashMap` 封裝在統一同步邊界內，並在新增後淘汰最老項；仍需保護讀取和遍歷，避免把底層可變檢視洩露出去。

`TTL` 是另一個維度，本實現沒有過期邏輯。擴充套件時需要在同一保護範圍內檢查並刪除過期節點，也要確定過期依據和清理策略；用定時全表掃描會增加 O(n) 工作，不能繼續宣稱所有維護都為 O(1)。載入資料的遠端呼叫也不宜長期佔住這把全域性鎖。

## 參考資料

- 國內：[JavaGuide：LinkedHashMap 原始碼分析](https://javaguide.cn/java/collection/linkedhashmap-source-code.html)：依據訪問順序和命中後重排的機制，說明正文中 get 也會修改連結串列、必須受同步保護的原因。
- 國內：[labuladong：手擼 LRU 演算法](https://labuladong.online/zh/algo/data-structure/lru-cache/)：借鑑雜湊定位與雙向連結串列摘除、追加的分工，組織正文中更新、插入和容量淘汰的一致性維護。
- 國內：[JavaGuide：Java 併發常見面試題（中）](https://javaguide.cn/java/concurrent/java-concurrent-questions-02.html)：依據統一例項監視器保護複合修改的機制，說明正文中查表、重排與淘汰需要處於同一臨界區的原因。
- 國外：[Oracle：LinkedHashMap，Java SE 21](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashMap.html)：依據訪問有序 Map 的 get 屬於結構修改且需外部同步的約定，說明正文中標準庫替代實現的同步邊界。
- 國外：[Java 語言規範第 17 章，Java SE 21](https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html)：依據同一監視器的互斥與可見性保證，說明正文中例項同步方法如何隱藏資料結構的中間狀態。

---

## [Q-15948] 實現 Reduce 歸約操作，並說明最佳化思路。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-15948
- **考點聚焦**：歸約契約與分層合併。明確歸約運算、輸入佈局及輸出，比較序列累積和並行歸約，處理尾部、同步及數值順序。

## 核心回答

以一維陣列求和為例。每個執行緒先把負責的元素累加到一個區域性和，執行緒塊內部再用共享記憶體做樹形歸約。每輪只讓前半部分執行緒把兩個部分和相加，塊內同步後繼續折半。每個塊最後寫一個部分和。塊間用同一流上的下一次 kernel 彙總，避免每個輸入元素都去競爭同一個全域性地址。輸入長度不整除執行緒數時，沒有資料的執行緒以 0 參與歸約和同步。

## CUDA 實現

輸入是一段連續的裝置端 `float` 陣列。空陣列的和為 0，輸出是一個裝置端 `float`。兩個臨時緩衝各預留 256 個 `float`，與輸入、輸出互不重疊。每輪都啟動 128 個執行緒一塊，塊數上限 256 是示例值。

```cuda
#include <algorithm>
#include <cstddef>
#include <cuda_runtime.h>

constexpr unsigned kThreads = 128;
constexpr unsigned kMaxBlocks = 256;

__global__ void reduce_pass(const float* input, std::size_t n, float* partial) {
    __shared__ float sums[kThreads];

    const unsigned tid = threadIdx.x;
    const std::size_t start = std::size_t(blockIdx.x) * kThreads + tid;
    const std::size_t step = std::size_t(gridDim.x) * kThreads;
    float local = 0.0f;
    for (std::size_t index = start; index < n; index += step) {
        local += input[index];
    }

    sums[tid] = local;
    __syncthreads();
    for (unsigned half = kThreads / 2; half > 0; half /= 2) {
        if (tid < half) {
            sums[tid] += sums[tid + half];
        }
        __syncthreads();
    }
    if (tid == 0) {
        partial[blockIdx.x] = sums[0];
    }
}

cudaError_t reduce_sum(const float* input, std::size_t n, float* output,
                       float* temp_a, float* temp_b, cudaStream_t stream) {
    if (n == 0) {
        return cudaMemsetAsync(output, 0, sizeof(float), stream);
    }

    const float* source = input;
    float* scratch = temp_a;
    while (true) {
        const auto blocks = static_cast<unsigned>(
            std::min((n - 1) / kThreads + 1, std::size_t(kMaxBlocks)));
        float* destination = blocks == 1 ? output : scratch;
        reduce_pass<<<blocks, kThreads, 0, stream>>>(source, n, destination);
        const cudaError_t status = cudaGetLastError();
        if (status != cudaSuccess || blocks == 1) {
            return status;
        }
        n = blocks;
        source = destination;
        scratch = scratch == temp_a ? temp_b : temp_a;
    }
}
```

同一流保證各輪按順序執行。呼叫方讀取結果或釋放緩衝前，需要等待該流的工作完成，並檢查非同步執行錯誤。

每個陣列下標都有唯一的起始執行緒，因為它對匯流排程數取模後正好對應一個執行緒編號。塊內每輪把兩個互不相交的部分和合為一個，最後只剩整個塊的和。下輪把各塊結果當作輸入，元素數縮為塊數，直到得到一個標量。例如長度為 129 時，第一輪啟動兩塊，第二塊只有一個執行緒讀到資料，但所有執行緒都到達同步點。第二輪再把兩個部分和合並。

總工作量為 O(n)，每塊內樹形合併有 $log_2 128$ 輪。執行緒讀多少個元素還取決於輸入長度和實際塊數。每輪的額外儲存是每塊 128 個共享記憶體槽和全域性部分和，兩個全域性緩衝可以反覆利用。

## 頻寬、同步和浮點誤差怎樣權衡？

- **先保證相鄰執行緒讀連續地址。** 跨網格迴圈在同一輪仍保持相鄰執行緒訪問相鄰元素。讓每執行緒在暫存器裡多加幾個數可減少部分和和 kernel 啟動開銷，但塊數減少太多也會損失並行度。向量化讀取要核對對齊和尾部。
- **再減少塊內同步。** 可先在各 warp 內用 shuffle 求和，只有各 warp 的部分和寫入共享記憶體後需要塊級同步，再讓一個 warp 彙總。參與掩碼必須與實際執行的執行緒匹配。
- **按規模選擇塊間彙總。** 部分和較少時，每塊做一次 `atomicAdd` 可能省去一次 kernel 啟動，但輸出要先清零，多塊仍會競爭同一個地址。
- **對照數值與效能。** 浮點加法會受合併順序影響，測試可用雙精度參考值並按誤差容限比較，同時覆蓋尾部、空陣列、負數和大量級差異。測速時固定資料型別和輸入規模，區分 kernel 用時與端到端用時，並記錄頻寬口徑。

## 參考資料

- 國內：[BBuf：Reduce 最佳化入門學習筆記](https://raw.githubusercontent.com/BBuf/how-to-optim-algorithm-in-cuda/master/cuda-kernels/reduce/README.md)：核對多元素歸約、兩遍 kernel 的邏輯流量和效能計時口徑。
- 國內：[Tongkaio：CUDA Kernel Samples · Reduce Sum](https://github.com/Tongkaio/CUDA_Kernel_Samples/blob/master/README.md#sum)：核對尾部補零、塊內折半與同步。
- 國內：[DefTruth：CUDA-Learn-Notes · Block All Reduce](https://github.com/DefTruth/CUDA-Learn-Notes/blob/main/kernels/reduce/block_all_reduce.cu)：核對如何先得到各 warp 的和，再透過共享記憶體匯合。
- 國內：[楊藝韜：CUDA 運算元工程，第 5 章 Reduction](https://www.yangyitao.com/books/cuda/chapters/05-reduction)：§5.6–5.8 用於核對向量化對齊、尾部處理與每塊一次原子加的取捨。
- 國外：[Mark Harris：Optimizing Parallel Reduction in CUDA](https://developer.download.nvidia.com/assets/cuda/files/reduction.pdf)：借鑑多元素區域性累加和分層歸約，不沿用其舊硬體指標。
- 國外：[NVIDIA：CUDA Programming Guide · C/C++ Language Extensions](https://docs.nvidia.com/cuda/cuda-programming-guide/05-appendices/cpp-language-extensions.html)：核對塊同步的記憶體次序和 warp shuffle 的參與掩碼。

---

## [Q-0008] 實現一個限制最大併發數的任務排程器。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0008
- **考點聚焦**：併發名額控制與任務補位。啟動不超過 limit 個 worker，任務結束就領取下一項；結果按輸入下標儲存，失敗也釋放執行名額。

## 核心回答

可以用固定數量的非同步 worker 消費任務佇列：最多啟動 `limit` 個 worker，每個 worker 一次只執行一個任務，等它成功或失敗後立即領取下一項。這樣不會等一整批任務都結束才補任務，也不會同時把所有請求發出去。

再用一個遞增下標分配任務，並按原下標儲存結果。下面約定：輸入是穩定的有限陣列，**單項失敗繼續執行其他項，全部結束後返回每項的成功值或失敗原因，順序與輸入一致**。併發數必須是正整數；空任務列表返回空陣列。

## JavaScript 實現

`worker(item, index)` 在領到任務後才被呼叫，可以返回普通值或 `Promise`。這裡控制的是每項 worker 呼叫所代表的完整任務，不是 worker 內部自行啟動的其他後臺操作。

```javascript
async function asyncPool(limit, items, worker) {
  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError("limit 必须是正整数");
  }
  if (!Array.isArray(items) || typeof worker !== "function") {
    throw new TypeError("需要任务数组和 worker 函数");
  }

  const total = items.length;
  const results = new Array(total);
  let next = 0;

  async function run() {
    while (next < total) {
      const index = next++;
      try {
        const value = await worker(items[index], index);
        results[index] = { status: "fulfilled", value };
      } catch (reason) {
        results[index] = { status: "rejected", reason };
      }
    }
  }

  const workers = Array.from({ length: Math.min(limit, total) }, () => run());
  await Promise.all(workers);
  return results;
}
```

每個 worker 在 `await` 前領取唯一的下標，完成後才回到迴圈領取下一項。在同一 `JavaScript` 執行環境中，下標的同步讀取與遞增不會被另一個 worker 插入執行；這裡不涉及多個作業系統執行緒共享這個計數器。

`try/catch` 同時處理 worker 同步拋錯和返回 `Promise` 後的拒絕。失敗被記錄為結果，因此不會讓某個 worker 提前退出，後面的任務仍能補進來。外層 `Promise.all` 等待的是有限個 worker 的完整消費過程。

## 用於批次請求

請求地址作為普通資料傳入，真正的請求在 worker 獲得執行機會時建立：

```javascript
const results = await asyncPool(3, urls, async (url) => {
  const response = await fetch(url);
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error(`HTTP ${response.status}`);
  }
  return response.json();
});
```

`fetch` 收到 404、500 等響應時不會自動拒絕，所以這裡顯式檢查 `response.ok`，錯誤時關閉未讀取的響應體。任務還包括響應體讀取和 `JSON` 解析，發生解析錯誤也會記錄為該項失敗；併發名額不會在剛收到響應頭時就提前釋放。

如果傳入的是一組任務函式，也可以讓 worker 呼叫對應函式。關鍵是**延遲啟動**：先把所有 `fetch()` 調好，再把產生的 `Promise` 交給排程器，已經無法限制那些請求的啟動數量。

## 為什麼既受限，又能及時補位？

最多隻有 `min(limit, total)` 個 worker，每個在當前任務結束前都不會領取下一項，因此受排程器管理的在途任務不超過這個數量。

例如併發上限為 2，先執行下標 0、1。若 1 先結束，它所在的 worker 立即執行 2，不必等待 0。結果仍寫到 `results[1]`，而不是 `push` 到陣列末尾，所以返回順序不受完成先後影響。

排程本身對每項進行一次領取和一次結果寫入，額外組織開銷為 O(n)，結果與 worker 狀態需要 O(n + limit) 空間；實際總耗時還取決於任務耗時及依賴的服務，不能簡單保證等於序列耗時除以併發數。

## 常見追問

**為什麼不用 `Promise.all` 或 `forEach(async ...)`？**

`Promise.all(items.map(worker))` 會先對全部輸入呼叫 worker，再等待結果，本身沒有最大併發控制。`forEach(async ...)` 同樣不會等待前一個回撥完成，也不會彙總等待整個過程。需要由佇列、worker 數量或顯式在途集合來限制何時啟動。

**失敗時想立即返回，怎麼調整？**

先明確是“總體 `Promise` 立即失敗”，還是“停止領取新任務”，以及是否需要取消在途任務。三者是不同動作。立即 `reject` 不會自動取消已經發出的請求；停止標記只能阻止後續領取，真正取消請求還要把 `AbortSignal` 等機制傳給執行函式。

**給任務加 `Promise.race` 超時，就一定保持真實請求併發上限嗎？**

不一定。超時 `Promise` 先結束，並不代表底層請求已經停止。如果立刻釋放名額再啟動新請求，真實在途請求可能越積越多。應儘可能取消底層操作並確認結束，或繼續把尚未結束的操作計入資源預算。

**某個任務永遠不結束怎麼辦？**

它會一直佔用對應 worker，整體結果也無法全部完成。實際系統需要為相應 I/O 配置超時、取消或其他結束機制，並明確超時算失敗還是允許重試。重試也應占用受控名額，避免繞過併發限制。

## 參考資料

- 國內：[高階前端進階：批次請求函式討論](https://github.com/Advanced-Frontend/Daily-Interview-Question/issues/378)：借鑑實現討論中的併發上限、及時補位和輸入順序要求，確定正文 worker 排程和結果按下標儲存的策略。
- 國內：[阮一峰：async 函式](https://es6.ruanyifeng.com/#docs/async)：依據 await 與 try/catch 的行為，解釋正文中多個序列 worker 組成受限併發池以及單項失敗後繼續消費的機制。
- 國內：[阮一峰：Promise 物件](https://es6.ruanyifeng.com/#docs/promise)：參考 Promise.allSettled() 的逐項結果形式，確定正文中保留成功值與失敗原因並等待全部任務結束的返回約定。
- 國外：[MDN：Promise.all](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all)：依據聚合 Promise 遇錯拒絕且不自動取消的約定，解釋正文中等待彙總、停止領取和取消在途操作的區別。
- 國外：[MDN：Using the Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch)：依據響應狀態、非同步響應體與取消的約定，說明正文中 HTTP 錯誤處理及請求任務真正結束後才釋放併發名額的原因。

---

## [Q-1031] 實現記憶體任務排程器：重複待執行 taskID 忽略，按 runAt 升序 poll 到期任務，數量不超過 limit 且不重複返回。

- **難度**：深入 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1031
- **考點聚焦**：去重集合與到期最小堆。taskID 集合去重，最小堆按 runAt 排序，poll 僅彈到期且不超 limit 的任務並同步移除待執行集合。

## 核心回答

用最小堆儲存 `(runAt, sequence, taskID, payload)`，堆頂始終是最早應執行的任務；用集合記錄仍待執行的 `taskID`，重複提交直接忽略。`poll(now, limit)` 只彈出到期任務，最多返回 `limit` 條，並在彈出時同步移除去重集合中的標識。

堆與集合必須由同一把鎖保護，否則兩個呼叫者可能重複領取，或發生堆中有任務、集合卻已丟失標識的情況。相同時間用遞增序號打破並列，既保持提交順序，也避免比較不可排序的任務物件。

## Python 實現

這裡 `run_at` 與 `now` 使用同一時間基準，單位由呼叫者統一；`task_id` 在待執行期間去重，領取之後允許再次提交同名任務。

```python
import heapq
import math
from threading import Lock

class MemoryScheduler:
    def __init__(self):
        self.heap, self.pending = [], set()
        self.sequence = 0
        self.lock = Lock()

    def submit(self, task_id, run_at, payload=None):
        if not isinstance(task_id, str) or not task_id:
            raise ValueError("task_id must be a nonempty string")
        if not math.isfinite(run_at):
            raise ValueError("run_at must be finite")
        with self.lock:
            if task_id in self.pending:
                return False
            heapq.heappush(self.heap, (run_at, self.sequence, task_id, payload))
            self.sequence += 1
            self.pending.add(task_id)
            return True

    def poll(self, now, limit):
        if not math.isfinite(now):
            raise ValueError("now must be finite")
        if type(limit) is not int or limit < 0:
            raise ValueError("limit must be a nonnegative integer")
        result = []
        with self.lock:
            while self.heap and len(result) < limit and self.heap[0][0] <= now:
                at, seq, task_id, payload = heapq.heappop(self.heap)
                self.pending.remove(task_id)
                result.append((task_id, at, payload))
        return result
```

## 幾個容易寫錯的邊界

- `poll()` 先判斷堆頂是否到期，再取任務；不能把將來的任務先彈出來丟掉。
- `limit=0` 返回空列表，負值拒絕。`NaN` 等無法形成可靠全序的時間值也拒絕。
- 重複待執行標識不更新原任務時間；若需要重排程，應另外定義取消或修改操作，不能悄悄改變題目契約。
- 出堆和移除去重標識在一次臨界區完成，業務執行在外部進行。

提交的堆操作為 O(log n)，集合判重平均 O(1)；領取 k 條的堆操作為 O(k log n)。這裡只保證記憶體中的領取不重複，不保證任務執行成功或跨程序重啟後恢復。若要求失敗重試與可靠執行，需要額外的領取租約、確認狀態和持久化。

## 參考資料

- 國內：[JavaGuide：堆](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/cs-basics/data-structure/heap.md)：採用最小堆持續獲取最早任務的性質，以及插入和刪除堆頂的對數複雜度。
- 國內：[JavaGuide：雜湊表](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/cs-basics/data-structure/hash-table.md)：採用按標識查詢的對映結構，說明去重或按鍵定位與堆/佇列排序分工不同。
- 國內：[JavaGuide：集合常見問題（上）](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/collection/java-collection-questions-01.md)：對照優先佇列的堆排序和集合的去重職責，說明到期順序與待執行標識需要兩種結構協作。
- 國內：[JavaGuide：併發常見問題（中）](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/java-concurrent-questions-02.md)：採用複合操作需要互斥與不能僅靠可見性的區分，界定臨界區。
- 國外：[Python：heapq](https://docs.python.org/3/library/heapq.html)：核對最小堆介面以及使用序號打破並列優先順序、避免比較任務物件的方法。
- 國外：[Python：threading](https://docs.python.org/3/library/threading.html)：核對 `Lock` 的互斥與上下文管理，用同一把鎖保護堆和待執行集合的複合更新。

---

## [Q-0146] 實現帶超時時間和超時次數限制的 Promise 重試。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0146
- **考點聚焦**：超時計數、重試與底層取消。給每次任務包超時計時器，成功清理計時器，超時後按約定計數重試；超時不等於底層任務已取消。

## 核心回答

每次嘗試都呼叫任務工廠，建立新的 `Promise`，讓它與超時 `Promise` 競爭；超時就累計次數並按約定決定是否重試，成功或退出時清理計時器。不能反覆等待同一個已經建立的 `Promise`，那不會重新發起任務。

題乾沒有說明“超時次數”是不是總重試次數。下面約定 `maxTimeouts` 表示允許出現的超時總數：設為三，第三次超時立即失敗；普通業務錯誤直接丟擲。若面試官要求“最多重試三次”，應另設 `maxRetries`，首次嘗試不計入重試數。

## JavaScript 實現

任務工廠接收每次獨立的 `AbortSignal`。定時器先決定超時結果，再請求取消底層任務；只有本次計時器觸發的超時才計入預算。

```javascript
class TimeoutError extends Error {
  constructor() {
    super("attempt timed out");
    this.name = "TimeoutError";
  }
}
async function retryTimeout(factory, { timeoutMs, maxTimeouts }) {
  if (
    typeof factory !== "function" ||
    !Number.isFinite(timeoutMs) ||
    timeoutMs < 0 ||
    !Number.isInteger(maxTimeouts) ||
    maxTimeouts < 1
  ) {
    throw new TypeError("invalid factory or timeout options");
  }
  let timeoutCount = 0;
  while (true) {
    const controller = new AbortController();
    let timer;
    let timedOut = false;
    try {
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => {
          timedOut = true;
          const error = new TimeoutError();
          reject(error);
          controller.abort(error);
        }, timeoutMs);
      });
      const task = Promise.resolve().then(() => factory(controller.signal));
      return await Promise.race([task, timeout]);
    } catch (error) {
      if (!timedOut || !(error instanceof TimeoutError)) throw error;
      timeoutCount++;
      if (timeoutCount >= maxTimeouts) throw error;
    } finally {
      clearTimeout(timer);
    }
  }
}
```

## 怎樣使用與理解取消

```javascript
const result = await retryTimeout(
  (signal) =>
    fetch("/api/report", { signal }).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    }),
  { timeoutMs: 3000, maxTimeouts: 3 }
);
```

把 `r.json()` 包進工廠返回的鏈，超時才覆蓋讀取和解析響應，而不只覆蓋收到響應頭之前的等待。平臺或SDK可能另有超時和取消配置，需核對它們覆蓋的是連線、完整響應還是整次任務。

`Promise.race()` 本身只選擇最先完成者，不會終止其他任務。`abort()` 也是協作式取消：工廠忽略訊號時，舊嘗試仍可能在後臺繼續，下一次重試就可能與它重疊；服務端收到請求後是否停止也不能由客戶端保證。帶寫入副作用的重試要複用業務冪等標識，必要時先查詢原操作狀態。

真實遠端呼叫通常還需總截止時間、退避與抖動，並區分可以重試的網路錯誤和不可重試的業務錯誤。題目只約定超時重試，不能把所有異常都無條件重試。

## 參考資料

- 國內：[阮一峰：Promise物件](https://es6.ruanyifeng.com/#docs/promise)：採用 `Promise.race()` 與超時競爭的方式，並補充未勝出的任務不會自動取消這一邊界。
- 國內：[阮一峰：async函式](https://es6.ruanyifeng.com/#docs/async)：採用 `await` 配合 `try/catch` 組織逐次嘗試與錯誤傳播；定時器在每次嘗試結束後清理，避免下一次嘗試受到舊計時器影響。
- 國內：[阿里雲：JavaScript SDK上傳檔案](https://help.aliyun.com/zh/vod/developer-reference/upload-files-using-the-javascript-sdk)：採用向任務傳入`AbortSignal`實現協作取消的介面方式，區別取消與恢復/重新嘗試。
- 國內：[騰訊雲：Fetch](https://intl.cloud.tencent.com/document/product/1145/52687)：比較平臺提供的請求超時配置與應用層整次嘗試截止時間，避免把平臺擴充套件當作瀏覽器通用引數。
- 國外：[MDN：Promise.race](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/race)：核對首個完成結果決定race狀態，重複嘗試必須建立新任務。
- 國外：[WHATWG：AbortController](https://dom.spec.whatwg.org/#interface-abortcontroller)：核對`AbortSignal`與abort原因的傳遞，說明取消依賴底層操作配合。

---

## [Q-11164] 實現 JavaScript 物件的深複製。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-11164
- **考點聚焦**：支援型別與引用關係。先明確需要複製的資料型別和迴圈引用規則，遞迴構造副本並記錄已訪問物件，驗證共享引用及屬性處理。

## 核心回答

我會對普通物件和陣列遞迴複製，並用 `WeakMap` 記錄「源物件 → 副本」。第一次遇到物件時先建立副本並登記，再複製屬性。以後再遇到同一個源物件，直接取回已登記的副本。這樣自引用能接回複本自身，同一個子物件被多個屬性引用時，複製後也仍然只有一個對應的子物件。

## JavaScript 實現

這裡處理同一 JavaScript 執行環境中的普通物件、空原型物件和普通陣列。原始值直接返回，函式作為引用保留。`Date`、`Map` 等內建物件和自定義類例項需要單獨處理。複製所有自有屬性，保留屬性描述符。訪問器直接保留原來的 getter 和 setter，複製時不會執行它們。

```javascript
function deepClone(input) {
  const copies = new WeakMap();

  function clone(value) {
    if (value === null || typeof value !== "object") return value;
    if (copies.has(value)) return copies.get(value);

    const prototype = Object.getPrototypeOf(value);
    const isArray = Array.isArray(value);
    const isSupported = isArray
      ? prototype === Array.prototype
      : prototype === Object.prototype || prototype === null;
    if (!isSupported) throw new TypeError("Unsupported object type");

    const copy = isArray ? new Array(value.length) : Object.create(prototype);
    copies.set(value, copy);

    for (const key of Reflect.ownKeys(value)) {
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (Object.hasOwn(descriptor, "value")) {
        descriptor.value = clone(descriptor.value);
      }
      Object.defineProperty(copy, key, descriptor);
    }

    if (!Object.isExtensible(value)) Object.preventExtensions(copy);
    return copy;
  }

  return clone(input);
}
```

例如，原物件的 `a` 和 `b` 都指向同一個物件，`self` 指回根。克隆後有 `copy.a === copy.b`、`copy.a !== source.a`、`copy.self === copy`。先登記空殼讓遞迴遇到回邊時能直接返回，沿其他路徑再遇到同一物件也不會重複分配。

`Reflect.ownKeys` 能取得字串鍵、Symbol 鍵和不可列舉的自有屬性。用描述符可以保留只讀和訪問器。陣列按原長度建立，只寫原陣列已有的屬性，所以稀疏陣列的空位仍然為空位。複製出的訪問器和函式仍可能共享原先閉包捕獲的狀態。

通常按對映查詢均攤常數估算，遍歷時間為 $O(V+P)$，其中 $V$ 是不同的待複製物件數，$P$ 是這些物件的自有屬性總數。對映表有 $O(V)$ 項。遞迴還佔用隨巢狀深度增長的呼叫棧，並保留正在處理的鍵列表。極深的無環物件仍可能令呼叫棧溢位，可以改用顯式棧儲存等待遍歷的源物件與副本。

## 可以直接用哪些內建方法？

- `JSON.parse(JSON.stringify(value))` 適合允許按 JSON 語義往返的資料。有環會報錯，物件中值為 `undefined` 的屬性會丟失，重複引用也不會保留為同一個物件。
- `structuredClone(value)` 支援迴圈、共享引用，以及 `Date`、`Map`、`Set` 等型別。它採用結構化克隆的規則，例如函式會丟擲 `DataCloneError`，普通物件的屬性描述符也不會原樣保留。若要保留自定義類行為或私有欄位，需要按型別提供複製邏輯。

## 參考資料

- 國內：[冴羽：JavaScript 專題之深淺複製](https://github.com/mqyqingfeng/Blog/issues/32)：對照遞迴如何複製巢狀物件，以及 JSON 往返對值型別的限制。
- 國內：[阮一峰：ECMAScript 6 入門 · 物件的新增方法](https://github.com/ruanyf/es6tutorial/blob/gh-pages/docs/object-methods.md#objectgetownpropertydescriptors)：採用屬性描述符解釋怎樣保留訪問器。
- 國內：[莫小尚：學習筆記 · 前端基礎之 ES6](https://juejin.cn/post/6960708467057229831)：用「手寫實現深複製」小節核對遇到自引用時查表和登記的順序。
- 國內：[biaochenxuying：JavaScript 資料結構與演算法之美 · 淺複製與深複製](https://github.com/biaochenxuying/blog/issues/35)：用物件中的 JSON 往返示例核對值為 `undefined` 的屬性會丟失。
- 國外：[ECMA International：ECMAScript · Reflection](https://tc39.es/ecma262/multipage/reflection.html#sec-reflect.ownkeys)：核對自有鍵與屬性描述符的讀取操作。
- 國外：[WHATWG：HTML Standard · Safe passing of structured data](https://html.spec.whatwg.org/multipage/structured-data.html)：核對結構化克隆對迴圈、別名、內建型別和屬性資訊的處理。

---

## [Q-6674] 實現執行緒安全的阻塞佇列。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6674
- **考點聚焦**：條件等待與佇列同步。用鎖保護佇列，消費者在空佇列上按while謂詞等待，生產者入隊後通知；有界佇列滿時生產者同樣等待，關閉時喚醒各方退出。

## 核心回答

用一把鎖保護佇列內容和狀態，用條件變數讓消費者在空佇列時等待、生產者在有界佇列滿時等待。等待時釋放鎖，被喚醒後重新取得鎖並用 `while` 檢查條件，不能假設一次通知就一定滿足自己的條件。

入隊、出隊和通知放在同一個臨界區。關閉佇列時設定關閉狀態並喚醒所有等待者，明確“關閉後拒絕新元素，但已入隊元素仍可被取完”的契約，避免執行緒永久等待。

## Python 實現

下面實現有界佇列，`put()` 在滿時阻塞，`get()` 在空時阻塞；關閉後 `put()` 拋錯，`get()` 排空已有元素後丟擲 `EOFError`。

```python
from collections import deque
from threading import Condition

class BoundedBlockingQueue:
    def __init__(self, capacity):
        if type(capacity) is not int or capacity <= 0:
            raise ValueError("capacity must be positive")
        self.capacity = capacity
        self.items = deque()
        self.closed = False
        self.condition = Condition()

    def put(self, value):
        with self.condition:
            while len(self.items) >= self.capacity and not self.closed:
                self.condition.wait()
            if self.closed:
                raise RuntimeError("queue closed")
            self.items.append(value)
            self.condition.notify_all()

    def get(self):
        with self.condition:
            while not self.items and not self.closed:
                self.condition.wait()
            if not self.items:
                raise EOFError("queue drained and closed")
            value = self.items.popleft()
            self.condition.notify_all()
            return value

    def close(self):
        with self.condition:
            self.closed = True
            self.condition.notify_all()
```

## 為什麼使用 while 和 notify_all

虛假喚醒、多個消費者競爭同一個元素，以及被通知後其他執行緒先修改狀態，都會讓等待條件再次不滿足，所以被喚醒後必須重新判斷。

這個簡化實現把“非空”和“非滿”兩類等待者放在同一個條件變數中，使用 `notify_all()` 讓各方重新檢查自己的謂詞。更細的實現可以在同一把鎖上建立兩個條件變數，分別通知生產者和消費者，減少無效喚醒。

`close()` 不清空資料，也不強行終止正在處理已領取元素的執行緒。需要超時介面時，用單調時鐘計算剩餘等待時間，迴圈扣減，避免每次喚醒都重新等待一個完整超時。佇列只保護元素的傳遞，不自動保證取出後的業務處理恰好一次。

## 參考資料

- 國內：[JavaGuide：ArrayBlockingQueue原始碼分析](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/collection/arrayblockingqueue-source-code.md)：借鑑鎖內檢查、條件等待和入出隊通知的配合，`Python`示例使用對應條件變數機制。
- 國內：[JavaGuide：併發常見問題（中）](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/java-concurrent-questions-02.md)：採用複合操作需要互斥與不能僅靠可見性的區分，界定臨界區。
- 國內：[JavaGuide：執行緒池](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/java-thread-pool-summary.md)：借鑑工作佇列與執行執行緒的職責區分，避免在保護佇列的鎖內執行使用者任務。
- 國內：[JavaGuide：執行緒池最佳實踐](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/java-thread-pool-best-practices.md)：採用佇列容量、執行緒預算和停止接收任務的工程邊界，說明題目實現還不等於生產排程系統。
- 國外：[Python：threading](https://docs.python.org/3/library/threading.html)：核對 `Lock`/`Condition` 的等待釋放、重新加鎖和謂詞迴圈語義。
- 國外：[Python：queue](https://docs.python.org/3/library/queue.html)：核對有界佇列阻塞與空佇列介面契約，區分領取和業務處理完成。

---

## [Q-16067] 啟動三個執行緒分別列印 1、2、3，使它們迴圈輸出 123123123…。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-16067
- **考點聚焦**：輪次狀態與條件同步。用共享狀態或令牌約束可執行執行緒，等待時釋放資源並迴圈檢查條件，設計終止和喚醒避免永久阻塞。

## 核心回答

我會用一個條件變數和一個共享的輪次變數 `turn`。初始設為 1。每個執行緒拿到同一把鎖後，檢查 `turn` 是否等於自己的編號。還沒輪到就釋放鎖並等待。輪到自己時，在鎖內列印自己的數字，把 `turn` 改成下一個編號，然後通知所有等待者重新檢查條件。執行緒 3 列印後把輪次交回執行緒 1。

這樣即使執行緒 3 先啟動，也會等到執行緒 1、2 列印後才輸出。約定每個執行緒列印同樣的輪數，主執行緒等待三個執行緒全部退出。

## Python 實現

```python
import threading


def print_in_turn(rounds: int) -> None:
    if rounds < 0:
        raise ValueError("rounds must be nonnegative")

    condition = threading.Condition()
    turn = 1

    def worker(number: int) -> None:
        nonlocal turn
        for _ in range(rounds):
            with condition:
                condition.wait_for(lambda: turn == number)
                print(number, end="")
                turn = number % 3 + 1
                condition.notify_all()

    workers = [
        threading.Thread(target=worker, args=(number,))
        for number in (1, 2, 3)
    ]
    for thread in workers:
        thread.start()
    for thread in workers:
        thread.join()
    print()


if __name__ == "__main__":
    print_in_turn(4)
```

示例輸出 `123123123123`。開始等待執行緒結束前，先啟動全部執行緒，讓每次交接都有接手的執行緒。

## 為什麼喚醒所有執行緒？

三個執行緒等的是三個不同的條件，共用一個等待佇列。比如執行緒 1 把 `turn` 改成 2 時，如果只通知一個等待者，有可能叫醒執行緒 3。執行緒 3 檢查後繼續睡，執行緒 2 還沒被喚醒，於是無人繼續列印。用 `notify_all()` 後，所有等待者都有機會重新拿鎖，其中只有執行緒 2 能透過條件檢查。

通知時持有的鎖會在退出 `with` 時釋放。被喚醒的執行緒重新取得鎖後，`wait_for()` 會再次檢查條件。即使下一個執行緒還沒開始等待，它拿到鎖時也能直接看到當前的 `turn`。

## 如何讓程式結束？

固定輪數下，每完成一輪就有三個執行緒各列印一次。最後一輪的 1 和 2 先退出，也不影響 3 被喚醒並列印最後一個數。主執行緒用 `join()` 等它們結束。若題目要求一直列印直到收到停止請求，可以在同一把鎖下設定共享停止標記並通知所有執行緒。等待條件改成“停止已請求或輪到自己”，取到鎖後先檢查停止標記，再決定退出或列印。

## 參考資料

- 國內：[菜鳥教程：條件變數](https://www.runoob.com/knowledge/operating-systems-fundamentals/condition-variable.html)：用於核對共享狀態由鎖保護、條件等待釋放鎖及醒來後再次檢查。
- 國內：[allurx：三個執行緒怎樣按順序迴圈列印 ABC](https://blog.allurx.io/ordered-threads/)：用於核對輪次交接和固定輪數的收尾，以及協作停止時喚醒全部等待者。
- 國內：[晨's Blog：C++ 面試覆盤 · 執行緒交替列印](https://waiting.org.cn/posts/cpp-interview-maps-thread-order-shared-ptr)：用於核對一個條件變數上有多個等待條件時，單次通知可能叫醒錯誤執行緒的過程。
- 國內：[Python 並行程式設計食譜中文版專案：使用條件進行執行緒同步](https://python-parallel-programmning-cookbook.readthedocs.io/zh-cn/latest/chapter2/09_Thread_synchronization_with_a_condition.html)：採用譯者原創三執行緒 ABC 附例中的共享輪次和廣播交接思路。
- 國外：[Python 3.14 文件：threading](https://docs.python.org/3.14/library/threading.html#condition-objects)：用於核對 `wait_for()`、`notify_all()` 與執行緒啟動、等待結束的 API 語義。
- 國外：[Remzi H. Arpaci-Dusseau、Andrea C. Arpaci-Dusseau：Operating Systems: Three Easy Pieces · Condition Variables](https://pages.cs.wisc.edu/~remzi/OSTEP/threads-cv.pdf)：用於核對多個等待者條件各異時，廣播喚醒與重新檢查如何配合。

---

## [Q-0645] 實現支援 add、cancel、query 的計費引擎；操作順序到達而時間戳可亂序，儘量降低複雜度。

- **難度**：深入 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0645
- **考點聚焦**：操作到達順序與時間索引。到達順序執行操作，另用按時間索引支援亂序時間查詢；add/cancel/query 語義明確後再選有序樹和可撤銷聚合結構。

## 核心回答

操作按到達順序執行，但資料索引應按`timestamp`組織；不能因時間戳較小就把後來到達的操作提前執行，也不能用只適合單調時間的佇列直接刪除“過期”記錄。複雜度最佳化取決於`add`、`cancel`、`query`的確切語義。

需要先明確三個介面的引數、費用怎樣產生、`cancel`是否追溯撤銷，以及`query`查詢餘額、時間字首還是區間賬單。這些條件決定應選雜湊表、帶聚合資訊的有序樹、樹狀陣列還是區間結構。

## 先明確四件事

1. `add`是一筆金額記錄，還是一段按費率累計的服務？記錄是否有唯一ID？
2. `cancel`是撤銷整筆記錄，還是從某個時間停止計費？重複取消與未知ID怎樣處理？
3. `query`只看當前已到達操作的狀態，還是要重現某個歷史版本？時間邊界是否包含端點？
4. 時間戳和值域是否預先已知，能否離線處理，是否需要立即回答每次`query`？

例如後來收到一筆更早時間的`add`，會影響之後發出的歷史時間範圍查詢；它不能改變此前已經返回的結果，除非業務另外定義了修訂或最終結算機制。

## 一種明確假設下的資料結構

假設`add(id,t,amount)`增加單筆金額，`cancel(id)`立即撤銷該筆記錄對所有時間查詢的貢獻，`query(T)`返回“目前仍有效、且t≤T”的金額總和。下面在這組介面語義下推導實現。

維護兩個結構：ID雜湊表儲存t、金額與有效狀態；按時間戳排序的平衡樹在節點儲存該時間金額及子樹金額和。

- `add`：確認ID規則後，在時間t節點增加`amount`，沿路徑更新子樹和，並登記ID。
- `cancel`：透過ID找到原t和`amount`，只在第一次有效取消時減去該貢獻，再更新狀態。不同ID可有相同時間，時間節點儲存它們的合計。
- `query`：沿樹查T；當前時間≤T時，累加整個左子樹和及當前節點值，再進入右子樹，否則進入左子樹。

平衡樹每次更新或字首查詢O(log m)，m為不同時間戳數；ID定位平均O(1)，總空間O(n+m)。`Treap`給出期望對數界，`AVL`/紅黑樹可給對數最壞界；普通退化`BST`沒有這個保證。二分列表雖然定位快，中間插入仍可能O(n)。

例如先`add(A,20,7)`，再`add(B,5,3)`，`query(10)`為3，`query(20)`為10；`cancel(A)`後`query(20)`為3。到達順序與按時間篩選是兩個獨立維度。

## 其他語義會怎樣改變方案

若全部時間戳預先已知，可先排序離散化，用樹狀陣列處理單點增減和字首和，之後仍按原操作順序執行；不能為了排序而重排`add`/`cancel`/`query`。預處理通常O(m log m)，操作O(log m)。

若`cancel`從某時刻停止持續計費，則需記錄生效區間與費率，查詢可能涉及區間積分；若要歷史版本，應考慮事件日誌、版本化或可持久化結構。僅查詢當前總餘額時，一個累計值加ID表就可能平均O(1)，無需有序樹。因此，應在明確查詢與更新語義後比較複雜度。

## 參考資料

- 國內：[OI Wiki：樹狀陣列](https://oi-wiki.org/ds/fenwick/)：借鑑單點增減與字首求和，說明正文中時間離散化後使用樹狀陣列維護累計費用的 O(log m) 操作。
- 國內：[OI Wiki：Treap](https://oi-wiki.org/ds/treap/)：參考有序樹分裂及子樹聚合資訊維護，推導時間字首和。
- 國內：[Hello 演算法：AVL樹](https://www.hello-algo.com/chapter_tree/avl_tree/)：依據有序樹平衡性的要求，說明正文中對數時間保證及退化 BST 不具備該保證的原因。
- 國外：[Python Software Foundation：bisect](https://docs.python.org/3.13/library/bisect.html)：區分二分定位 O(log n) 與列表插入 O(n) 的代價，幫助分析計費引擎使用有序列表時的查詢與更新複雜度。
- 國外：[Apache Flink：Timely Stream Processing](https://nightlies.apache.org/flink/flink-docs-stable/docs/concepts/time/)：依據到達順序與事件時間的區別，說明正文中遲到 add 會影響後續歷史範圍查詢、卻不改變已返回結果的語義。

---

## [Q-3165] 實現 Promise.all 的原生邏輯。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3165
- **考點聚焦**：狀態聚合、順序與快速拒絕。把輸入逐項轉Promise並按原索引存結果，計數全部成功後resolve，任一失敗即reject；空輸入立即完成，已啟動任務不會因此自動取消。

## 核心回答

**返回一個聚合 Promise，按輸入順序捕獲下標，每一項兌現後把值寫回它自己的位置。** 用 `Promise.resolve` 統一接住普通值、Promise 和 thenable。等待全部兌現，就用結果陣列兌現。任何一項先拒絕，就拒絕聚合 Promise，其他已經開始的操作會繼續。空迭代器直接兌現空陣列，註冊的 `.then` 回撥仍透過微任務執行。

## JavaScript 實現

下面使用原生 `Promise` 編寫面試版，支援可迭代物件。原生方法還支援在 Promise 子類上呼叫，並透過呼叫者的構造器及其 `resolve` 處理元素。

```javascript
function promiseAll(iterable) {
  return new Promise((resolve, reject) => {
    const values = [];
    let index = 0;
    let remaining = 1;

    for (const item of iterable) {
      const slot = index++;
      remaining += 1;
      let called = false;

      Promise.resolve(item).then((value) => {
        if (called) return;
        called = true;
        values[slot] = value;
        remaining -= 1;
        if (remaining === 0) resolve(values);
      }, reject);
    }

    remaining -= 1;
    if (remaining === 0) resolve(values);
  });
}
```

`remaining = 1` 代表輸入還沒讀完，迴圈結束去掉這 1。這樣即使參與實現的 `then` 同步呼叫兌現回撥，也不會在迭代結束前返回部分結果。同一項的兌現回撥只計一次。輸入迭代期間同步丟擲的異常由 Promise 構造器轉成拒絕。對有限的 `n` 項，遍歷和聚合計數的額外開銷是 O(n)，結果和回撥佔 O(n) 空間，實際完成時間取決於任務耗時。

例如 A 先傳入卻較晚完成、B 後傳入卻先完成，結果仍為 `[A, B]`。如果 B 先失敗，外層立即獲得該原因。如果 A 還在發請求，聚合器並不能自動取消它。需要取消時，由呼叫方給支援取消的任務傳同一個訊號，並在適當的失敗場景觸發取消。

## 參考資料

- 國內：[網道 · Promise 物件](https://wangdoc.com/es6/promise)：核對聚合返回一個 Promise、任一拒絕及多個非同步操作的用法。
- 國內：[掘金 · 手寫 Promise 例項方法和靜態方法](https://juejin.cn/post/7044088065874198536)：參考 thenable 同化與靜態聚合實現。
- 國內：[雲遊君 · 手寫 Promise](https://fe-notes.yunyoujun.cn/fe/js/code/promise/)：參考可迭代物件、按原位置存值與計數。
- 國內：[騰訊雲開發者社群 · 好好學習 JS 非同步原理](https://cloud.tencent.com/developer/article/2121953)：對照頁面依賴多項請求與結果順序保留的實際用法。
- 國外：[TC39 · Promise.all](https://tc39.es/ecma262/multipage/control-abstraction-objects.html#sec-promise.all)：核對原生構造器、初始計數和逐項兌現回撥的保護。
- 國外：[MDN · Promise.all()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all)：核對 Thenable、空輸入、快速拒絕和返回順序。

