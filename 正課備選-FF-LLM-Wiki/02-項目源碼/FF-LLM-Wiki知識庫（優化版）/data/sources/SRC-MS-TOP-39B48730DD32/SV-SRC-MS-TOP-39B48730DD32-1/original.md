---
title: "軟體工程基礎｜併發與非同步程式設計"
category: "software"
topic: "併發與非同步程式設計"
questionCount: 36
source: "https://github.com/didilili/mianstack"
---

# 軟體工程基礎｜併發與非同步程式設計

本原件完整彙整面棧 MianStack「**軟體工程基礎 → 併發與非同步程式設計**」專題下全部 **36 篇已作答精華題解**（繁體中文版）。

---

## [Q-39402] 互斥鎖、自旋鎖和讀寫鎖分別適用什麼場景？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-39402
- **考點聚焦**：比較等待方式、讀寫比例及持鎖開銷。

## 核心回答

普通多執行緒程式需要獨佔訪問共享狀態時，我先用**互斥鎖**。鎖有競爭時，等待者可以阻塞，讓 CPU 去做別的事。只有臨界區非常短、持鎖執行緒可以及時繼續執行、等待者有 CPU 可用時，才考慮**自旋鎖**，用短時間忙等省掉休眠和喚醒的開銷。**讀寫鎖**允許多個讀者同時持有讀鎖，寫者則獨佔。它適合讀臨界區有足夠工作量、讀者確實經常相互等待的場景。

互斥與共享描述誰能同時持鎖，自旋與阻塞描述拿不到鎖時怎麼等。讀寫鎖也可以做成自旋式或阻塞式，應當結合具體實現判斷。

## 哪些開銷會改變選型？

| 選擇       | 適用條件                                                             | 容易踩的坑                                                                                                             |
| ---------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 普通互斥鎖 | 多個執行緒更新任務佇列，或保護多個欄位之間的一致性，實際持鎖時間有波動 | 競爭激烈時，阻塞、喚醒和重新排程有成本。可以先縮短臨界區，再看等待佔比。部分實現會先短暫自旋                           |
| 自旋鎖     | 在多核上保護很短、可控的記憶體操作，已知持鎖執行緒能及時解鎖             | 持鎖期間做 I/O、睡眠或等待其他鎖，都會拉長忙等。即使臨界區只有幾條指令，持鎖執行緒被搶佔也可能大幅推遲解鎖               |
| 讀寫鎖     | 多執行緒併發讀一份很少變更的路由表或索引，單次讀取又足夠長             | 讀側維護共享持有狀態也要付出開銷，讀多寫少時也可能輸給普通互斥鎖。寫者等待策略依賴實現，應當同時看吞吐和寫請求的尾延遲 |

在核心裡還要考慮當前上下文能否睡眠。以 Linux 為例，`raw_spinlock_t` 始終自旋，`spinlock_t` 在啟用 `PREEMPT_RT` 時屬於可睡眠鎖。只憑型別名無法判斷所有核心配置下的行為。

## 怎樣觀察忙等與阻塞？

下面用 C++17 做兩組對比。主執行緒持鎖，等待執行緒開始計時後發出訊號，主執行緒再休眠約 120 毫秒後解鎖。等待執行緒分別記錄從發出訊號前到拿到鎖的牆鍾時間，以及這段時間自己實際消耗的 CPU 時間。同一次執行還用 `std::shared_mutex` 檢查兩個讀者能否重疊，以及持有讀鎖時寫者嘗試是否成功。程式用 `CLOCK_THREAD_CPUTIME_ID`，需要系統支援這個執行緒 CPU 時鐘。

```cpp
#include <atomic>
#include <chrono>
#include <ctime>
#include <future>
#include <iostream>
#include <mutex>
#include <shared_mutex>
#include <stdexcept>
#include <thread>
#include <utility>

using namespace std::chrono_literals;
using Clock = std::chrono::steady_clock;

class SpinLock {
    std::atomic_flag held = ATOMIC_FLAG_INIT;
public:
    void lock()
    {
        while (held.test_and_set(std::memory_order_acquire)) {}
    }
    void unlock() { held.clear(std::memory_order_release); }
};

double thread_cpu_ms()
{
    timespec t{};
    if (clock_gettime(CLOCK_THREAD_CPUTIME_ID, &t) != 0) {
        throw std::runtime_error("could not read the thread CPU clock");
    }
    return t.tv_sec * 1000.0 + t.tv_nsec / 1e6;
}

template<class Lock>
void measure(const char* name, Lock& lock)
{
    std::unique_lock<Lock> owner(lock);
    std::promise<void> waiting;
    auto started = waiting.get_future();
    auto worker = std::async(std::launch::async, [&] {
        const auto begin = Clock::now();
        const double cpu = thread_cpu_ms();
        waiting.set_value();
        std::lock_guard<Lock> acquired(lock);
        return std::pair{std::chrono::duration<double, std::milli>(
                             Clock::now() - begin).count(),
                         thread_cpu_ms() - cpu};
    });
    started.get();
    std::this_thread::sleep_for(120ms);
    owner.unlock();
    auto [wall, cpu] = worker.get();
    std::cout << name << ": wall " << wall << " ms, CPU " << cpu << " ms\n";
}

int main()
{
    std::mutex mutex;
    SpinLock spin;
    measure("mutex", mutex);
    measure("spin ", spin);

    std::shared_mutex readers;
    std::shared_lock<std::shared_mutex> first_reader(readers);
    auto second_reader = std::async(std::launch::async, [&] {
        std::shared_lock<std::shared_mutex> read(readers);
    });
    const bool read_overlapped = second_reader.wait_for(1s) == std::future_status::ready;

    auto writer = std::async(std::launch::async, [&] {
        std::unique_lock<std::shared_mutex> attempt(readers, std::try_to_lock);
        return attempt.owns_lock();
    });
    const bool write_during_read = writer.get();
    first_reader.unlock();
    second_reader.get();
    std::cout << "read overlapped: " << read_overlapped
              << ", write during read: " << write_during_read << '\n';
    return read_overlapped && !write_during_read ? 0 : 1;
}
```

在一臺 Apple Silicon Mac 上重複三次。普通互斥鎖的等待執行緒用時約 122–130 毫秒，但 CPU 時間只有約 0.006–0.011 毫秒。持續執行原子操作的自旋鎖同樣等了約 130 毫秒，等待執行緒的 CPU 時間也接近 130 毫秒。三次均輸出 `read overlapped: 1, write during read: 0`。

這裡人為延長了持鎖時間，展示的是長時間競爭中兩種等待方式的代價。實際選型時可以把這兩個時間拆開測，再配合臨界區長度、競爭頻率和寫延遲判斷。

## 參考資料

- 國內：[美團技術團隊《一文講清多執行緒和多執行緒同步》](https://tech.meituan.com/2024/07/19/multi-threading-and-multi-thread-synchronization.html)：正文采用 2.6.1–2.6.3 中的獨佔、共享、阻塞與自旋區分，以及持鎖執行緒被搶佔時等待變長的例子。
- 國內：[小林 coding《互斥鎖、自旋鎖、讀寫鎖、悲觀鎖、樂觀鎖的應用場景》](https://www.cnblogs.com/xiaolincoding/p/13675202.html)：正文采用忙等消耗 CPU、阻塞涉及喚醒排程的成本對照，並結合競爭情況判斷。
- 國內：[《資料設計與實現》第 5 章「同步與互斥」](https://developer.aliyun.com/article/1060911)：正文采用傳統自旋鎖在競爭時重複嘗試及其開銷、讀寫鎖支援讀讀共享的解釋。
- 國內：[野火《嵌入式 Linux 驅動開發實戰指南》11.4 自旋鎖](https://doc.embedfire.com/linux/rk356x/driver/zh/latest/linux_driver/base_concurrency_competition.html)：正文采用核心自旋臨界區需要約束可睡眠操作的條件，再用 Linux 官方文件限定鎖型別和配置。
- 國外：[Linux man-pages pthread_spin_lock(3)](https://man7.org/linux/man-pages/man3/pthread_spin_lock.3.html)：正文采用已持鎖時反覆測試直到獲取的等待語義。
- 國外：[Linux 核心文件 Lock types and their rules](https://docs.kernel.org/locking/locktypes.html)：正文采用 sleeping locks、spinning locks 及 PREEMPT_RT 下 `spinlock_t` 和 `raw_spinlock_t` 的區別。
- 國外：[C++ 工作草案 Shared mutex types](https://eel.is/c%2B%2Bdraft/thread.sharedmutex.requirements)：正文采用共享鎖可以並存、共享和獨佔狀態互斥的介面保證。

---

## [Q-29807] 併發應用應根據哪些因素選擇執行緒池和配置引數？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-29807
- **考點聚焦**：結合 CPU 或 I/O 負載、任務到達率和排隊限制。

## 核心回答

我先量任務實際使用多少 CPU、阻塞在哪個下游、每秒進來多少，以及請求還能等多久。然後選執行器，分別設定執行併發、允許等待的任務量和過載時的處理方式。執行緒池裡有空閒執行緒，也可能是資料庫連線、外部介面配額先到上限。

## 跑什麼任務，選什麼執行器？

| 任務                                         | 初始選擇                                                                   | 要看什麼                                                                                          |
| -------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| 普通 CPU 密集任務，例如批次壓縮              | 固定大小、佇列有界的 `ThreadPoolExecutor`，從例項實際可用 CPU 核數附近試起 | 容器 CPU 配額、系統留量和上下文切換。執行緒比可排程的核多很多時，吞吐可能下降                       |
| 能遞迴拆成多個小塊的計算，例如大陣列分段歸併 | `ForkJoinPool`，讓空閒工作執行緒從其他執行緒取子任務                           | 子任務粒度和並行度。大量普通阻塞 I/O 可能佔住工作執行緒，池不會保證為這類阻塞補足執行緒               |
| 阻塞 I/O，例如呼叫遠端介面                   | 獨立的有界平臺執行緒池，或 Java 21 起用 `newVirtualThreadPerTaskExecutor()`  | 平臺執行緒可適當多於核數來重疊等待。虛擬執行緒按任務建立，下游併發仍由連線池、限額或 `Semaphore` 控制 |

一個服務既有毫秒級線上查詢，也有慢報表時，可以為它們設定獨立的併發與等待預算。多個執行緒池共享一組資料庫連線時，分配併發前還要合計這組連線的承載能力。

## 引數的初值怎樣算？

假設一個例項目標是穩定處理每秒 120 個請求。每個請求執行期間平均使用 5 毫秒 CPU，加上 45 毫秒持有資料庫連線，總計 50 毫秒；該例項分到 8 條連線。先假設連線獲取本身沒有排隊，每個請求只順序使用一條連線。

- **CPU 需求**約為 `120 × 0.005 = 0.6` 核。**平均執行併發**約為 `120 × 0.050 = 6`。固定平臺執行緒池可以拿略高於 6 的值先壓測，給耗時分佈留下餘量。
- **平均連線佔用**約為 `120 × 0.045 = 5.4` 條。如果流量持續升到每秒 180 個請求，按原耗時就需要平均 8.1 條連線，已經超過預算。增加工作執行緒只會讓更多工先等連線。此時要壓低入流、減少連線持有時間，或提高下游實際容量。
- **佇列預算**也算一遍。若把平均排隊時間目標設為 25 毫秒，在每秒能穩定完成 120 個任務時，對應平均約 `120 × 0.025 = 3` 個等待任務。可把這個量級拿來試小容量佇列，再按真實突發、每個任務的記憶體和 P99 調整。Little 定律給出穩態平均量，單個任務等待時間還要透過超時、截止時間或拒絕策略控制。

壓測時同時看提交量、成功吞吐、佇列等待 P99、借連線的等待 P99、CPU 和超時。如果執行緒池佇列變短，但借連線等待變長且成功吞吐沒變，應該優先查下游瓶頸。

## 加執行緒為何可能只是挪動排隊？

下面用兩個訊號量許可模擬只有兩條下游連線。兩組各提交八個任務，先讓拿到許可的兩個任務停住，再看另外六個任務在哪裡等。用 JDK 21 編譯執行。

```java
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Semaphore;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

public class PoolCapacityDemo {
    private static void inspect(int workers) throws InterruptedException {
        var permits = new Semaphore(2);
        var entered = new CountDownLatch(2);
        var release = new CountDownLatch(1);
        try (var pool = new ThreadPoolExecutor(
                workers, workers, 0, TimeUnit.SECONDS, new ArrayBlockingQueue<>(8))) {
            try {
                for (int i = 0; i < 8; i++) {
                    pool.submit(() -> {
                        permits.acquire();
                        try {
                            entered.countDown();
                            release.await();
                        } finally {
                            permits.release();
                        }
                        return null;
                    });
                }
                if (!entered.await(5, TimeUnit.SECONDS)) {
                    throw new IllegalStateException("downstream slots not occupied");
                }
                long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(5);
                while (pool.getQueue().size() + permits.getQueueLength() != 6) {
                    if (System.nanoTime() >= deadline) {
                        throw new IllegalStateException("waiters did not settle");
                    }
                    Thread.sleep(1);
                }
                System.out.printf("workers=%d downstream=%d poolQueue=%d permitWaiters=%d%n",
                        workers, 2 - permits.availablePermits(),
                        pool.getQueue().size(), permits.getQueueLength());
            } finally {
                release.countDown();
            }
        }
    }

    public static void main(String[] args) throws InterruptedException {
        inspect(2);
        inspect(8);
    }
}
```

```text
workers=2 downstream=2 poolQueue=6 permitWaiters=0
workers=8 downstream=2 poolQueue=0 permitWaiters=6
```

第二組的佇列空了，六個任務仍在等下游許可。兩次觀測的下游併發均為 2。樣例固定了觀察時點，說明等待的位置可以變化。實際負載下要測吞吐和等待時間分佈。

## 參考資料

- 國內：[美團技術團隊《Java 執行緒池實現原理及其在美團業務中的實踐》](https://tech.meituan.com/2020/04/02/java-pooling-pratice-in-meituan.html)：正文采用延遲優先和批次吞吐優先的區別，以及排隊過長使下游超時的工程案例。
- 國內：[JavaGuide《Java 執行緒池最佳實踐》](https://javaguide.cn/java/concurrent/java-thread-pool-best-practices.html)：正文采用按到達率、執行時間、等待預算和連線數推算初值，再用真實流量調整的辦法。
- 國內：[王偉等《一種資源敏感的 Web 應用效能診斷方法》](https://rjxb.alljournals.cn/jos/article/pdf/3781#page=5)：正文采用分開測量工作執行緒排隊和資料庫連線排隊的分析路徑。
- 國內：[《盤點 Java 執行緒池配置的常見誤區》](https://developer.cloud.tencent.com/article/1850895)：正文采用相同 QPS 在不同執行耗時和流量突發下需要不同併發量的判斷。
- 國外：[Java SE 21 ForkJoinPool](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ForkJoinPool.html)：正文采用工作竊取適合可拆分計算、普通阻塞 I/O 時沒有補償保證的邊界。
- 國外：[Oracle Java SE 21 Virtual Threads](https://docs.oracle.com/en/java/javase/21/core/virtual-threads.html)：正文采用一任務一虛擬執行緒，並用訊號量或實際連線池單獨限制下游併發。
- 國外：[Karl Sigman《Notes on Little’s Law》](https://www.columbia.edu/~ks20/stochastic-I/stochastic-I-LL.pdf#page=4)：正文采用穩態的平均併發、吞吐和停留時間關係，分開計算執行中的任務與排隊中的任務。

---

## [Q-2441] 實現 submit(key, task)：同 key 序列、不同 key 並行，保證提交與執行佇列執行緒安全，暫不限制總併發數。

- **難度**：深入 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2441
- **考點聚焦**：按鍵序列排程與入隊退出競態。為每個key維護佇列和執行標記，提交與啟動原子銜接；單消費者逐個執行同key任務，退出時防止漏掉同時入隊的新任務。

## 核心回答

為每個 `key` 維護一個先進先出的任務佇列，每個佇列同時只安排一個工作執行緒順序消費；不同 `key` 的工作執行緒可以並行執行。提交、佇列狀態和工作執行緒的啟動/退出需要原子銜接，使用者的 `Runnable` 則在鎖外執行。

最容易漏掉的競態是：舊工作執行緒看見佇列為空、準備退出時，另一個執行緒剛好提交新任務。如果“空佇列檢查與移除工作狀態”和“入隊與啟動”不在同一同步邊界裡，新任務可能入隊成功卻再也沒有消費者。

## Java JUC 實現

題目暫不限制總併發數，這裡使用 `newCachedThreadPool()` 為活動的 `key` 安排工作執行緒。同一 `key` 的併發提交，以進入同步塊的順序作為接收順序；`FutureTask` 儲存每個任務的結果、異常和取消狀態。

```java
import java.util.ArrayDeque;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.FutureTask;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.TimeUnit;

public final class KeyedExecutor implements AutoCloseable {
    private final Object monitor = new Object();
    private final Map<String, ArrayDeque<FutureTask<Void>>> queues = new HashMap<>();
    private final ExecutorService workers;
    private boolean closed;

    public KeyedExecutor() {
        this(Executors.newCachedThreadPool());
    }

    // 注入的线程池必须异步调度，不能在提交线程直接运行用户任务。
    KeyedExecutor(ExecutorService workers) {
        this.workers = Objects.requireNonNull(workers);
    }

    public Future<?> submit(String key, Runnable task) {
        Objects.requireNonNull(key);
        Objects.requireNonNull(task);
        FutureTask<Void> future = new FutureTask<>(task, null);
        synchronized (monitor) {
            if (closed) throw new RejectedExecutionException("executor closed");
            ArrayDeque<FutureTask<Void>> existing = queues.get(key);
            if (existing != null) {
                existing.addLast(future);
                return future;
            }
            ArrayDeque<FutureTask<Void>> queue = new ArrayDeque<>();
            queue.addLast(future);
            queues.put(key, queue);
            try {
                workers.execute(() -> drain(key, queue));
            } catch (RuntimeException | Error failure) {
                queues.remove(key, queue);
                throw failure;
            }
        }
        return future;
    }

    private void drain(String key, ArrayDeque<FutureTask<Void>> queue) {
        while (true) {
            FutureTask<Void> task;
            synchronized (monitor) {
                task = queue.pollFirst();
                if (task == null) {
                    queues.remove(key, queue);
                    return;
                }
            }
            task.run(); // 业务异常由 FutureTask 保存，不终止后续任务。
            Thread.interrupted(); // 不把本次任务取消留下的中断标记传给下一任务。
        }
    }

    @Override
    public void close() {
        synchronized (monitor) {
            closed = true;
            workers.shutdown(); // 已接收的按键队列继续排空。
        }
    }

    public boolean awaitTermination(long timeout, TimeUnit unit)
            throws InterruptedException {
        return workers.awaitTermination(timeout, unit);
    }
}

```

## 為什麼不會漏任務或併發執行同 key

對映中的佇列同時代表“這個 `key` 已有工作執行緒被安排”。提交發現已有佇列，只追加任務；建立新佇列時，入隊、加入對映和啟動工作執行緒在同一同步塊內完成。若執行緒池拒絕安排新工作執行緒，刪除剛建立的對映並把異常交給呼叫方，避免留下無人消費的佇列。

工作執行緒在同步塊內取任務；只有看到佇列為空時才刪除對映並退出。如果新提交先進入同步塊，舊執行緒下一輪會取到它；如果退出先發生，新提交會建立新佇列和工作執行緒。業務執行、`FutureTask` 的完成通知都在同步塊外，不會佔住全域性佇列鎖。

`FutureTask.run()` 會記錄業務異常，因此一個任務失敗不會終止同鍵後續任務；未開始的任務被取消後執行時會跳過。前一個任務取消留下的中斷標記在本次執行結束後清理，避免誤傳給下一任務。正在執行的任務若忽略中斷，也不會被強行終止，同鍵後續任務仍需等待它結束。

## 關閉與工程邊界

`close()` 停止接受新提交，對執行緒池進行平滑關閉；已經接收的內部佇列由原工作執行緒繼續排空。呼叫方可以透過 `awaitTermination()` 等待結束。不要在同一個 `key` 的任務內同步等待後續同鍵任務的 `Future.get()`，否則會等待只能在自己結束後才執行的任務。

注入的執行器必須非同步安排工作，不能使用會在提交執行緒直接執行業務的策略；預設構造器滿足這個前提。真實服務還要限制活動鍵數量、匯流排程數和每鍵佇列容量，並考慮拒絕、截止時間與重啟恢復。按題意暫不限制總併發，不代表執行緒和記憶體可以無限增長。

## 參考資料

- 國內：[JavaGuide：雜湊表](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/cs-basics/data-structure/hash-table.md)：採用按業務key定位佇列的對映結構，區分查詢狀態與任務排序的職責。
- 國內：[JavaGuide：執行緒池](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/java-thread-pool-summary.md)：採用執行緒池工作執行緒與待執行佇列的分工，解釋示例的快取執行緒池只負責安排每鍵工作執行緒。
- 國內：[JavaGuide：執行緒池最佳實踐](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/java-thread-pool-best-practices.md)：採用匯流排程數、佇列容量與優雅關閉的約束，說明題意暫不限併發不等於生產配置無上限。
- 國內：[JavaGuide：併發常見問題（中）](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/java-concurrent-questions-02.md)：採用同一同步邊界保護複合狀態的方式，將入隊、啟動、空佇列退出之間的競態關在鎖內。
- 國外：[Oracle Java 21：Executor](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Executor.html)：參考序列執行器將提交與執行分離的設計，並核對執行器可能同步執行與拒絕任務的契約。
- 國外：[Oracle Java 21：FutureTask](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/FutureTask.html)：核對`Runnable`封裝、異常儲存、結果等待與取消後 `run()` 不再執行業務的語義。

---

## [Q-7145] 執行緒池 submit 與 execute 有什麼區別，任務異常如何處理？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-7145
- **考點聚焦**：返回結果與異常傳播。比較 execute 的任務執行和 submit 返回 Future 的結果獲取，追蹤異常由哪裡暴露，並設計業務日誌與失敗處理。

## 核心回答

在 Java 中，`execute(Runnable)` 提交任務，返回 `void`。需要拿結果、確認完成、等待或取消時，用 `submit()`，它接受 `Runnable` 或 `Callable` 並返回 `Future`。普通 `submit(Runnable)` 正常完成後，`get()` 返回 `null`，仍能用來觀察任務成功或失敗。

對普通的 `ThreadPoolExecutor`，直接交給 `execute()` 的 `Runnable` 如果在工作執行緒上丟擲未捕獲的執行時異常，`afterExecute()` 能收到這次異常，異常繼續走到執行緒的未捕獲異常處理器，這個工作執行緒會退出。執行緒池仍在執行時可以補上工作執行緒。預設的 `submit()` 先把任務包裝成 `FutureTask` 再交給 `execute()`。包裝層會記錄任務異常，所以 `afterExecute()` 的異常引數通常是 `null`，呼叫方透過 `Future.get()` 捕獲 `ExecutionException`，再用 `getCause()` 取到原異常。

## 同一個失敗任務，兩種方式分別發生什麼？

用 JDK 21 跑一個單執行緒池。下面先記錄 `afterExecute()` 原樣收到的異常，再觀察未捕獲異常處理器、Future 和下一次任務使用的執行緒。

```java
import java.util.Objects;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ThreadFactory;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;

public class TaskFailureDemo {
    private static final class ProbePool extends ThreadPoolExecutor {
        final ArrayBlockingQueue<String> hooks = new ArrayBlockingQueue<>(8);

        ProbePool(ThreadFactory factory) {
            super(1, 1, 0, TimeUnit.SECONDS, new ArrayBlockingQueue<>(8), factory);
        }

        @Override
        protected void afterExecute(Runnable task, Throwable failure) {
            super.afterExecute(task, failure);
            String worker = Thread.currentThread().getName();
            hooks.add(worker + " -> " + (failure == null ? "none" : failure.getMessage()));
        }
    }

    public static void main(String[] args) throws Exception {
        var uncaught = new ArrayBlockingQueue<String>(8);
        var factory = Thread.ofPlatform().name("worker-", 1)
                .uncaughtExceptionHandler((thread, failure) ->
                        uncaught.add(thread.getName() + " -> " + failure.getMessage()))
                .factory();
        Runnable fail = () -> { throw new IllegalStateException("boom"); };

        try (var pool = new ProbePool(factory)) {
            pool.execute(fail);
            System.out.println("execute hook: " + Objects.requireNonNull(
                    pool.hooks.poll(5, TimeUnit.SECONDS)));
            System.out.println("uncaught: " + Objects.requireNonNull(
                    uncaught.poll(5, TimeUnit.SECONDS)));

            var future = pool.submit(fail);
            try {
                future.get(5, TimeUnit.SECONDS);
                throw new AssertionError("expected task failure");
            } catch (ExecutionException e) {
                System.out.println("submit future: " + e.getCause().getMessage());
            }
            System.out.println("submit hook: " + Objects.requireNonNull(
                    pool.hooks.poll(5, TimeUnit.SECONDS)));
            System.out.println("next worker: " + pool.submit(() -> Thread.currentThread().getName())
                    .get(5, TimeUnit.SECONDS));
        }
    }
}
```

```text
execute hook: worker-1 -> boom
uncaught: worker-1 -> boom
submit future: boom
submit hook: worker-2 -> none
next worker: worker-2
```

這裡的差別來自任務有沒有把異常留在包裝物件裡。手動把 `FutureTask` 傳給 `execute()`，它也會把異常留給自己的 `get()`。上面的退出和替換現象發生在池的工作執行緒上。如果配置了呼叫者執行的拒絕策略，飽和時任務可能改在提交執行緒執行。

## 生產程式碼在哪兒處理？

- **呼叫方需要結果時**，儲存並消費 `Future`，區分任務失敗、任務取消、等待超時和等待執行緒被中斷。`get(timeout, unit)` 超時只結束這次等待，後續要按業務決定是否請求取消。捕獲 `InterruptedException` 卻不能向上丟擲時，應恢復中斷標誌。
- **後臺任務無需返回業務結果時**，由任務入口負責記錄失敗和更新任務狀態。若線上程池裡做統一監控，`afterExecute()` 除了看直接傳來的異常，也可以檢測已經完成的 `Future`，呼叫 `get()` 取得其中的失敗。需要把取消和執行失敗分別記錄。
- **提交失敗與執行失敗分開處理。** 執行緒池關閉或飽和時，預設拒絕策略會讓 `execute()` 或 `submit()` 在提交階段拋 `RejectedExecutionException`。執行中途失敗則要根據操作是否冪等決定是否重試。日誌應關聯任務型別、業務 ID 和異常原因，方便定位是哪一筆任務失敗。

## 參考資料

- 國內：[京東技術《執行緒池中執行緒異常後：銷燬還是複用？》](https://developer.cloud.tencent.com/article/2410270?from=15425&frompage=seopage)：正文采用對比工作執行緒身份與 `FutureTask` 包裝行為的方法。
- 國內：[bojiangzhou《深入理解執行緒池》](https://www.cnblogs.com/chiangchou/p/thread-pool.html)：正文采用線上程工廠設定未捕獲異常處理器，並透過執行緒名核對是否更換工作執行緒。
- 國內：[JavaGuide《Java 執行緒池最佳實踐》](https://javaguide.cn/java/concurrent/java-thread-pool-best-practices.html)：正文采用統一觀測已完成的 `Future`、錯誤日誌關聯業務 ID 的處理辦法。
- 國內：[美團技術團隊《Java 執行緒池實現原理及其在美團業務中的實踐》](https://tech.meituan.com/2020/04/02/java-pooling-pratice-in-meituan.html)：正文采用區分提交拒絕、工作執行緒退出以及由池狀態決定的執行緒補充。
- 國外：[Java SE 21 AbstractExecutorService](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/AbstractExecutorService.html)：正文采用預設的 `RunnableFuture` 包裝方式及 `submit` 各過載的結果約定。
- 國外：[Java SE 21 ThreadPoolExecutor](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ThreadPoolExecutor.html)：正文采用 `afterExecute` 的異常引數、已完成 Future 的檢查和拒絕策略邊界。
- 國外：[Java SE 21 Future](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Future.html)：正文采用任務失敗、取消、等待超時的介面約定，以及 `execute` 可執行已封裝的 `FutureTask`。

---

## [Q-4273] 多資料來源併發召回為什麼使用專用執行緒池，如何隔離共享執行緒池風險？

- **難度**：進階 ｜ **題型**：技術決策 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-4273
- **考點聚焦**：召回資源隔離與超時邊界。用專用執行器、有界容量和按依賴的併發配額控制慢源影響，區分等待超時與任務終止，並驗證飽和時的拒絕、降級和資源回收。

## 核心回答

多資料來源召回通常包含資料庫、搜尋引擎和外部介面等阻塞呼叫。使用專用執行緒池，主要是為了**限制召回佔用的執行資源，避免慢源把全域性共享池佔滿，連帶拖慢其他非同步業務**。`CompletableFuture.supplyAsync` 應顯式傳入執行器；未指定執行器時通常使用的 `ForkJoinPool.commonPool()` 不適合無約束地承接這些阻塞任務。

但“召回專用池”只隔離了召回和其他業務。同池內各資料來源仍會競爭執行緒，所以還要按耗時、重要性和下游容量分組，必要時給高風險依賴獨立執行緒池或併發配額。執行緒數、佇列、拒絕策略、底層呼叫超時和整次召回期限應一起設計；發生超時或拒絕時，按業務要求返回部分結果或明確失敗。

## 共享執行緒池風險怎樣隔離？

1. **先劃定資源邊界。** 把阻塞召回與計算、報表等任務分開；慢外部介面可以獨立隔離。同一依賴的併發額度還要與資料庫連線數、`HTTP` 連線數及服務配額配合，增加執行緒不會增加下游容量。
2. **限制執行緒和排隊。** 有界佇列只吸收短時突發，過期請求不應長期排隊。容量要考慮一次問題會拆成多少子問題、每個子問題會訪問多少通道，以及多例項的總併發，不能只按入口請求數估算。
3. **明確飽和行為。** 拋異常時要處理提交階段的拒絕；靜默丟棄可能讓等待結果的一方一直等不到完成。`CallerRunsPolicy` 會在池仍執行時讓提交者執行任務，可能把慢呼叫帶回請求執行緒或上層編排執行緒，不能把它當作完全隔離。
4. **避免佔著工作執行緒等待同池子任務。** 如果所有工作執行緒都在等待自己提交的子任務，子任務又排在同一個池中，就可能形成執行緒飢餓。可以調整父子任務的執行資源或使用非阻塞的結果組合。

執行緒池可以複用，不必每個請求建立一個；也不必每個介面單獨建池。分組依據是故障影響與資源競爭，過細拆分同樣會增加執行緒和運維成本。

## 超時為什麼不能替代資源隔離？

`CompletableFuture.orTimeout()` 讓結果超時後以異常完成，**不會自動停止底層檢索**；`CompletableFuture.cancel(true)` 也不會因此中斷執行執行緒。[JDK 17 的約定](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/concurrent/CompletableFuture.html)區分了結果狀態與實際計算的控制。

因此要分別處理排隊期限、連線超時、讀取／查詢超時和整次召回期限。底層客戶端支援取消時，再把取消訊號傳下去。否則介面雖然返回了部分結果，過期任務仍可能佔著執行緒和連線，下一批請求照樣被拖住。異常轉換為空列表便於繼續融合，但日誌和指標還應保留“真實無命中、超時、失敗、拒絕”的區別。

## Ragent（Java Workflow）

### 核心回答

`Ragent` 的固定問答流程會先改寫、拆分問題和識別意圖，再併發召回相關知識片段，融合後交給模型生成回答。本例按 `ragent.engine.type=workflow` 說明固定問答流程。固定版本預設配置為 `agent`，由另一個 `AgentScope` Agent 入口透過知識工具複用檢索模組，兩條主線應分別說明。

這條路線把子問題編排、通道召回和內部取數放進不同的專用執行器，減少對全域性共享池的依賴；但不同檢索源並沒有各自獨佔一個池。它還提供通道超時與空結果降級，能放棄慢通道結果，不能據此認為底層任務已經停止或請求總耗時一定不超過該值。

### 三層執行緒池分別承擔什麼？

檢索模組的輸入是子問題、意圖作用域與召回預算，輸出是供融合、重排和上下文組裝使用的知識片段。

- **`ragContextExecutor`** 按子問題併發構建檢索上下文。
- **`ragRetrievalExecutor`** 併發執行當前啟用的向量、關鍵詞、圖譜或網頁通道。通道是否參與，仍受後端配置和開關控制。
- **`innerRetrievalExecutor`** 承擔通道內部的並行取數，例如向量和關鍵詞的補充路，以及需要逐庫執行的向量檢索。

[執行緒池配置](https://github.com/nageoffer/ragent/blob/ff93871ab88fff24a5dac7feee7ea342359a3439/rag/src/main/java/com/nageoffer/ai/ragent/rag/config/ThreadPoolExecutorConfig.java#L44-L98)中，前兩者的執行緒數均為可用 CPU 數的四倍，使用不儲存任務的 `SynchronousQueue`；內部取數池的核心數為兩倍、最大數為四倍，佇列容量為 100。三者都使用 `CallerRunsPolicy`。這些是當前實現的配置，是否適合部署環境仍需結合任務扇出、連線池和負載驗證。

這種劃分分開了編排與子任務使用的執行資源，但向量、關鍵詞等通道仍共享通道池，主路與補充路也共享內部池。若某個外部源經常超時，進一步按依賴設定獨立池或併發額度，屬於可評估的改進，不是已有的每源隔離能力。

### 超時和降級具體怎樣生效？

[多通道引擎](https://github.com/nageoffer/ragent/blob/ff93871ab88fff24a5dac7feee7ea342359a3439/rag/src/main/java/com/nageoffer/ai/ragent/rag/core/retrieval/MultiChannelRetrievalEngine.java#L149-L173)先提交各通道任務，分別掛上 `orTimeout`，再等待結果；超時或非同步失敗會轉換為空通道結果，讓其餘結果繼續融合。各任務先併發提交，後面逐個 `join()` 不等於按順序才開始查詢。

[超時處理](https://github.com/nageoffer/ragent/blob/ff93871ab88fff24a5dac7feee7ea342359a3439/rag/src/main/java/com/nageoffer/ai/ragent/rag/core/retrieval/MultiChannelRetrievalEngine.java#L244-L267)沒有取消底層任務。向量、關鍵詞補充路的異常也分別轉換為空列表，正常返回的主路候選仍可保留。

還有一個飽和邊界：程式碼先呼叫 `supplyAsync(..., executor)`，返回後才配置超時。若觸發呼叫者執行，`supplyAsync` 可能在提交執行緒中執行慢查詢，直到它返回後才掛上計時；後續通道的提交也會被延後。因此，配置中的通道超時不是整次請求的硬截止，呼叫者執行還會突破“任務只佔專用池工作執行緒”的設想。

### 怎樣驗證隔離是否有效？

驗證需要同時看結果與資源佔用，可以用可控的檢索替身注入慢響應、異常和正常結果，再逐步增加併發：

- **單源變慢：** 檢查健康通道的候選是否仍進入融合、超時是否被記錄；繼續觀察返回後的活動執行緒和連線，確認後臺任務何時真正結束。
- **執行緒池飽和：** 檢查任務是否在呼叫者執行緒執行、後續通道提交是否延遲，以及佇列等待和端到端 P95／P99 是否上漲。`SynchronousQueue` 沒有積壓長度，不能只靠佇列為零判斷系統有餘量。
- **補充路失敗：** 檢查主路候選是否保留；全部通道無可用證據時，固定流程應結束並提示未檢索到相關文件，而非繼續生成知識答案。
- **持續負載與恢復：** 關聯提交／完成速率、活躍執行緒、排隊時間、拒絕或呼叫者執行次數、超時率和連線等待。恢復依賴後，確認過期任務沒有持續擠佔新請求。

這些檢查分別回答“返回是否按預期降級”和“資源是否真正受到約束”；僅看到介面及時返回，不能證明慢源已經被隔離。

## 參考資料

- 國內：[JavaGuide：Java 執行緒池詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/java-thread-pool-summary.md)：依據執行緒數、佇列與拒絕策略的關係，解釋有限資源用盡後的任務接收行為。
- 國內：[JavaGuide：CompletableFuture 詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/completablefuture-intro.md)：參考顯式傳入執行器、共享池競爭及異常恢復，說明併發召回為何需要指定執行資源並處理各路失敗。
- 國內：[JavaGuide：Java 執行緒池最佳實踐](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/java-thread-pool-best-practices.md)：採用業務隔離、下游容量、父子任務等待和超時不等於終止的討論，組織容量設計與故障驗證方法。
- 國內：[Doocs：基於 Hystrix 執行緒池技術實現資源隔離](https://github.com/doocs/advanced-java/blob/bf2f31459c1ae0b70f40c5a23104c98c1715cf50/docs/high-availability/hystrix-thread-pool-isolation.md)：借鑑按依賴約束執行資源的隔離思路，解釋慢源為何會影響共享資源，以及為何要明確每項依賴可佔用的併發。
- 國外：[Java SE 17：ThreadPoolExecutor](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/concurrent/ThreadPoolExecutor.html)：核對直接交接、有界佇列和呼叫者執行策略，解釋 Ragent 配置的容量與隔離邊界。
- 國外：[Java SE 17：CompletableFuture](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/concurrent/CompletableFuture.html)：依據預設執行器、異常完成、超時與取消約定，說明放棄結果為何不會自動停止底層計算。

---

## [Q-0292] 程序、執行緒和協程有什麼區別？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0292
- **考點聚焦**：資源隔離與執行排程。程序提供資源隔離，執行緒共享地址空間執行，協程由執行時掛起恢復；I/O 等待適合協程，CPU 並行仍需執行資源。
- **別名關鍵詞**：Q-2475

## 核心回答

**程序側重資源與隔離，執行緒是程序內的執行流，協程是由程式或執行時組織的可掛起、可恢復任務。** 三者主要從資源邊界、排程方式和使用場景區分：

- **程序**：通常有獨立虛擬地址空間，持有檔案、許可權等資源，程序之間透過管道、Socket、共享記憶體等方式通訊。隔離性較強，適合獨立服務或需要隔離的計算任務。
- **執行緒**：同一程序內共享堆、程式碼和開啟的檔案等資源，各自儲存棧、暫存器等執行現場。核心執行緒由作業系統排程，可以在多核上並行；共享資料時需要同步，避免競態。
- **協程**：在一個或多個執行緒上由語言執行時或庫排程，等待合適的 I/O 操作時可掛起，讓承載執行緒執行其他任務。它通常比為每個請求建立一個系統執行緒更輕，適合大量等待網路、模型或資料庫響應的場景；具體排程和並行能力取決於實現。

以 `Python` `asyncio` 為例，同一事件迴圈一次執行一個任務，任務真正等待尚未完成的非同步操作時，迴圈可推進其他任務。這能提高 I/O 併發承載能力，但不會讓同一執行緒上的多段 CPU 計算同時執行。

先看資源歸誰，再看執行怎樣切換：程序有各自的地址空間，執行緒共享程序資源但保留自己的執行狀態；底部用 `Python` `asyncio` 展示任務 A 等待 I/O 時，事件迴圈如何推進任務 B。

> 📎 圖解說明：程序獨立工作間、執行緒共享資源櫃和各自執行現場，以及單執行緒asyncio等待時推進其他任務的場景（原圖見 GitHub：`assets/questions/Q-0292/q-0292-021ac0c81d8a.webp`）

## 從資源與排程看三者的關係

一個程序中可以有多個執行緒，一個執行緒上的事件迴圈又可以管理多個協程任務。協程並沒有繞開執行緒直接佔用 CPU；作業系統仍排程實際承載它們的核心執行單元。

| 比較角度 | 程序                       | 執行緒                     | 協程／輕量任務                               |
| -------- | -------------------------- | ------------------------ | -------------------------------------------- |
| 資源邊界 | 預設獨立地址空間，隔離較強 | 同程序共享多數資源       | 通常共享承載程序的資源，不提供程序級隔離     |
| 執行狀態 | 包含程序資源與執行緒執行現場 | 各自有棧、暫存器等現場   | 儲存掛起後恢復所需狀態，形式依執行時而異     |
| 排程者   | 核心安排程序內的可執行執行緒 | 核心執行緒由作業系統排程   | 程式、事件迴圈或語言執行時                   |
| 通訊     | 通常需顯式 IPC             | 可讀寫共享物件，但需同步 | 可用共享物件、佇列或訊息，也可能存在邏輯競爭 |
| 主要代價 | 建立、隔離與跨程序通訊     | 棧、排程與共享資料同步   | 任務狀態、執行時排程與非阻塞 I/O 配合        |

跨程序切換可能涉及地址空間與快取區域性性的變化；同一程序內的執行緒通常不需要更換地址空間；使用者態輕量任務切換又可減少部分核心排程工作。但實際成本受執行時、棧、鎖競爭、記憶體和任務數量影響，不能給三者套一個固定的效能倍數。

## 為什麼協程適合 I/O 等待？

假設一個研搜服務同時處理網頁搜尋和模型請求。請求發出後，大量時間可能花在等遠端響應。若每個請求都阻塞一個執行緒，執行緒數量和棧記憶體會隨等待任務增加；非同步客戶端則可以讓任務掛起，由事件迴圈在響應到來後繼續執行。

這樣重疊的是等待時間，並非把所有計算同時放到一個核心上執行。實際仍要限制併發數、連線數和外部介面速率，防止一次建立太多工耗盡連線或觸發限流。

使用協程還需要鏈路配合：在 `async def` 內直接呼叫阻塞式網路庫、長時間計算或 `time.sleep()`，仍會佔住事件迴圈執行緒。可以採用非同步介面，或把適合的阻塞 I/O 移到執行緒池；需要多核計算時，再根據執行時選擇程序池、執行緒池或其他平行計算方案。

## 怎樣選程序、執行緒或協程？

**需要強隔離或獨立生命週期**時，優先考慮程序。例如獨立服務、容易崩潰的第三方處理程式，或適合分片的計算任務。程序池能複用工作程序，但任務和結果的序列化、傳輸仍有成本。

**已有同步阻塞介面，需要共享程序內資料**時，可以用有邊界的執行緒池承接。例如呼叫只有同步介面的 I/O 庫，同時控制最大併發、超時和共享資料的訪問。

**大量可非同步等待的 I/O**適合協程。模型流式請求、網路檢索、訊息消費等可以在等待期間讓出執行機會。若真正瓶頸在計算、資料庫連線或外部服務限額，增加協程數量並不能自動提高吞吐。

這些方式可以組合：多個服務程序提供隔離與多核承載，每個程序執行事件迴圈，必要時把阻塞函式交給受控執行緒池。選擇應圍繞任務和瓶頸，而不是隻追求建立更多執行單元。

## 常見追問

**有 `await` 就一定會切換任務嗎？** 不一定。可等待物件如果已經就緒，執行可能直接繼續；如果整段程式碼一直計算，或只等待立即完成的操作，也不能指望它自動給其他任務充分執行機會。`asyncio` 的協作排程依賴真正的掛起點。

**單執行緒協程還需要考慮併發安全嗎？** 需要。一個任務讀取共享狀態後，在等待期間另一個任務可能修改它，前者恢復後依據舊狀態寫回，仍會產生邏輯競爭。應縮小共享可變狀態，必要時使用適合該執行時的鎖或佇列；阻塞式執行緒鎖不能隨意跨非同步等待持有。

**執行緒一定比協程更差嗎？** 不是。執行緒可以承接同步阻塞庫，也可以利用多核執行計算，實際還取決於語言和執行時。以 `CPython` 為例，啟用 `GIL` 的常規構建與 `free-threaded` 構建在 `Python` 程式碼的多執行緒並行能力上不同；釋放 `GIL` 的擴充套件又有自己的情況，不能把某一種模式的結論推廣到所有執行緒。

**一個執行緒出錯，一定導致整個程序退出嗎？** 要看錯誤型別。未處理的語言級異常可能只終止該執行緒；非法記憶體訪問等程序級故障則可能導致整個程序退出。共享記憶體意味著錯誤也可能破壞其他執行緒依賴的資料，程序邊界通常提供更強隔離。

## 對應教程

- [深度研搜：子智慧體進階與非同步執行](https://didilili.github.io/ai-agents-from-zero/#/实战项目-深度研搜/3-子智能体进阶与异步执行) §4.1、§4.3～4.4：回看 `astream()`、`asyncio.gather()` 和任務排程如何重疊外部呼叫的等待；本文補充程序、執行緒的資源邊界與選型。

## 參考資料

- 國內：[JavaGuide：程序與執行緒詳解](https://javaguide.cn/cs-basics/operating-system/process-and-thread.html)：參考資源共享、私有執行現場和輕量任務的講解，說明三者在作業系統與執行時中的不同位置。
- 國內：[JavaGuide：CPU 排程與系統負載](https://javaguide.cn/cs-basics/operating-system/cpu-scheduling-and-load.html)：結合等待、搶佔與上下文切換的解釋，說明增加執行緒或任務數量為何不一定增加有效計算能力。
- 國內：[小林 coding：程序、執行緒基礎知識](https://xiaolincoding.com/os/4_process/process_base.html)：借鑑執行緒共享資源與上下文切換的分析，比較程序隔離、執行緒協作和通訊成本。
- 國外：[Python：Coroutines and tasks](https://docs.python.org/3/library/asyncio-task.html)：依據事件迴圈協作排程、Task 和執行緒執行的說明，解釋協程如何等待與恢復，以及阻塞函式為什麼需要額外處理。
- 國外：[Microsoft：About Processes and Threads](https://learn.microsoft.com/en-us/windows/win32/procthread/about-processes-and-threads)：依據程序資源、執行緒執行現場與 fiber 的官方定義，補充資源擁有者和輕量排程單元的區別。

---

## [Q-3457] volatile 的底層原理是什麼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3457
- **考點聚焦**：可見性、有序性與原子性區別。volatile提供跨執行緒可見性與有序性，編譯器及CPU屏障落實相應記憶體語義；它不讓讀改寫原子，計數仍需鎖或原子類。

## 核心回答

**Java 的 `volatile` 是欄位的記憶體順序屬性。編譯器和 JVM 識別它，在編譯時約束相關記憶體操作的重排，再利用目標 CPU 的記憶體順序、帶順序語義的讀寫指令或屏障實現保證。** 語言層規定，對一個 `volatile` 欄位的寫入先行發生於同步順序中後續對同一欄位的讀，釋出前的普通寫也可以沿這條關係對讀執行緒可見。

從實現上看，有兩個關鍵步驟。

1. **class 檔案儲存欄位屬性。** `javac` 給 `volatile` 欄位設定 `ACC_VOLATILE`。普通靜態欄位和 `volatile` 靜態欄位都用 `getstatic` 和 `putstatic` 來訪問，JVM 根據指令所引用的欄位識別訪問語義。
2. **HotSpot 生成滿足順序要求的程式碼。** C2 對相關的載入、儲存和最佳化保留順序約束。例如 release 寫需要約束它之前的記憶體訪問，acquire 讀需要約束它之後的記憶體訪問，完整的 `volatile` 語義還要考慮對多個 `volatile` 訪問的排序。編譯器中的屏障節點可以由硬體天然支援的順序或帶順序語義的指令實現，實際彙編未必有一條獨立的 fence。

## 同一版本的兩種機器碼

用下面的程式單獨編譯四個欄位訪問方法，便於檢視每個方法中的載入或儲存。

```java
public class VolatileCode {
    static int plain;
    static volatile int guarded;

    static int readPlain() { return plain; }
    static void writePlain(int value) { plain = value; }
    static int readVolatile() { return guarded; }
    static void writeVolatile(int value) { guarded = value; }

    public static void main(String[] args) {
        int checksum = 0;
        for (int i = 0; i < 50_000; i++) {
            writePlain(i);
            writeVolatile(i);
            checksum += readPlain() ^ readVolatile();
        }
        System.out.println(checksum + " " + readVolatile());
    }
}
```

編譯並檢視欄位標誌和 JIT 輸出。

```bash
javac VolatileCode.java
javap -v -p VolatileCode
java -Xbatch -XX:-TieredCompilation -XX:+UnlockDiagnosticVMOptions -XX:+PrintAssembly \
  '-XX:CompileCommand=compileonly,VolatileCode::*Plain' \
  '-XX:CompileCommand=compileonly,VolatileCode::*Volatile' VolatileCode
```

只有 `guarded` 帶 `ACC_VOLATILE`。下表來自 macOS 上同版本 Temurin HotSpot 21.0.8+9 的 C2 輸出，AArch64 原生執行，x86-64 經 Rosetta 執行。當 JVM 只輸出機器碼位元組時，可以把方法中的相關位元組交給反彙編器檢視。

| 欄位訪問      | AArch64                       | x86-64                                              |
| ------------- | ----------------------------- | --------------------------------------------------- |
| 普通讀        | `ldr`                         | `movl`                                              |
| 普通寫        | `str`                         | `movl`                                              |
| `volatile` 讀 | `ldar`，帶 acquire 語義的載入 | `movl`，編譯器保留讀的順序約束                      |
| `volatile` 寫 | `stlr`，帶 release 語義的儲存 | 寫欄位的 `movl`，隨後是 `lock addl $0, -0x40(%rsp)` |

x86-64 的 `lock addl` 在這個例子裡操作棧地址，加的是零，作用是加入寫後讀（StoreLoad）的順序約束。AArch64 在這個例子中直接用了帶順序語義的讀寫指令。兩段輸出都來自所選 HotSpot 版本的 C2 編譯，其他編譯路徑或最佳化上下文可以產生不同指令。普通的欄位訪問過程無需為每次 `volatile` 讀寫發起系統呼叫，也無需繞過 CPU 快取去直接訪問 DRAM。

這些約束作用於單次讀寫和訪問順序。`guarded++` 仍然分成讀、計算、寫，兩個執行緒可以讀到同一個舊值，再各自寫回相同的新值。複合計數可以用原子類的原子更新或加鎖保護。

## 參考資料

- 國內：[ThinkerQAQ：volatile 從語言規則到 CPU](https://www.cnblogs.com/ThinkerQAQ/p/23192943)：正文采用欄位標誌、JIT 中間約束與 CPU 指令三層的對應視角。
- 國內：[美團技術：一文講清多執行緒和多執行緒同步](https://tech.meituan.com/2024/07/19/multi-threading-and-multi-thread-synchronization.html)：正文采用區分編譯器重排與 CPU 記憶體順序的解釋。
- 國內：[美團技術：Java 記憶體訪問重排序的研究](https://tech.meituan.com/2014/09/23/java-memory-reordering.html)：正文采用同一 Java 規則需要適配不同硬體記憶體順序的分析。
- 國內：[騰訊雲開發者社群：volatile 與記憶體屏障](https://cloud.tencent.com/developer/article/2348206)：正文采用先檢視欄位訪問指令，再向下追蹤屏障的檢查方法，實際指令以本題的執行條件為準。
- 國外：[Java SE 21 虛擬機器規範：Fields](https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-4.html#jvms-4.5)：正文采用欄位訪問資訊中的 `ACC_VOLATILE` 標誌。
- 國外：[OpenJDK 21.0.8：x86-64 C2 指令匹配](https://raw.githubusercontent.com/openjdk/jdk21u/jdk-21.0.8%2B9/src/hotspot/cpu/x86/x86_64.ad)：正文采用 acquire/release 節點可以空編碼、volatile 屏障的 StoreLoad 匹配。
- 國外：[OpenJDK 21.0.8：AArch64 C2 指令匹配](https://raw.githubusercontent.com/openjdk/jdk21u/jdk-21.0.8%2B9/src/hotspot/cpu/aarch64/aarch64.ad)：正文采用 `loadI_volatile` 和 `storeI_volatile` 對應的取得／釋放指令。

---

## [Q-3022] Java 中有哪些型別的鎖？

- **難度**：基礎 ｜ **題型**：概念解釋 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3022
- **考點聚焦**：鎖的互斥、重入與公平維度。按維度區分獨佔/共享、可重入/不可重入、公平/非公平和樂觀/悲觀，再用synchronized、ReentrantLock與讀寫鎖對應，避免混成同層清單。

## 核心回答

我會從四個維度分類：**誰能同時持有、同一執行緒能不能重複進入、競爭時按什麼規則獲取、讀寫前是否先加鎖**。幾個維度可以疊加。比如 `ReentrantLock` 是獨佔、可重入的鎖，建立時可以指定公平性。`ReentrantReadWriteLock` 的讀鎖可共享，寫鎖獨佔，讀寫兩種模式都支援重入。

| 維度             | 怎麼判斷                         | Java 中的例子                                                                                            |
| ---------------- | -------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 獨佔與共享       | 同一時間允許幾個執行緒進入         | `synchronized` 和 `ReentrantLock` 獨佔。`ReentrantReadWriteLock` 允許多個讀者，寫入時排除其他讀者和寫者  |
| 可重入與不可重入 | 一個執行緒已持有鎖，能否再次獲取   | `synchronized` 和 `ReentrantLock` 可以重入。`StampedLock` 不支援重入                                     |
| 公平與非公平     | 競爭時是否優先考慮等待更久的執行緒 | `new ReentrantLock(true)` 選擇公平策略，預設非公平。無參 `tryLock()` 可以越過等待者                      |
| 悲觀與樂觀       | 先獲取訪問保護，還是先讀取再驗證 | 持讀鎖訪問是悲觀讀。`StampedLock.tryOptimisticRead()` 先給出一個戳，讀取到區域性變數後再用 `validate` 檢查 |

一般的短臨界區可先選 `synchronized`。需要超時獲取、可中斷獲取或自定義條件佇列時，選 `ReentrantLock`。讀多寫少且臨界區確實適合併發讀取，可以考慮讀寫鎖。使用 `StampedLock` 樂觀讀時，先複製少量欄位再校驗，失敗就拿讀鎖並重讀。驗證前的內容可能不一致，應避免用它執行帶副作用的操作。

## 實際驗證重入與樂觀讀

下面把寫鎖安排在取戳和校驗之間，穩定觸發樂觀讀失敗。示例用一個執行緒固定次序，便於看到失效的原因。

```java
import java.util.concurrent.locks.ReentrantLock;
import java.util.concurrent.locks.StampedLock;

public class LockDemo {
    public static void main(String[] args) {
        ReentrantLock lock = new ReentrantLock(true);
        lock.lock();
        try {
            lock.lock();
            try {
                System.out.println("hold count = " + lock.getHoldCount());
            } finally {
                lock.unlock();
            }
        } finally {
            lock.unlock();
        }

        StampedLock stamped = new StampedLock();
        int value = 10;
        long stamp = stamped.tryOptimisticRead();
        int snapshot = value;
        long write = stamped.writeLock();
        try {
            value = 42;
        } finally {
            stamped.unlockWrite(write);
        }

        boolean valid = stamped.validate(stamp);
        if (!valid) {
            long read = stamped.readLock();
            try {
                snapshot = value;
            } finally {
                stamped.unlockRead(read);
            }
        }
        System.out.println("valid = " + valid + ", snapshot = " + snapshot);
    }
}
```

```text
hold count = 2
valid = false, snapshot = 42
```

## 參考資料

- 國內：[JavaGuide：Java 鎖詳解](https://javaguide.cn/java/concurrent/java-lock.html)：採用把臨界區訪問規則、等待方式和併發控制策略分開描述的結構。
- 國內：[美團技術團隊：不可不說的 Java“鎖”事](https://tech.meituan.com/2018/11/15/java-lock.html)：採用可重入、競爭公平性和讀共享、寫獨佔的例子。
- 國內：[美團技術團隊：Java 魔法類 Unsafe 應用解析](https://tech.meituan.com/2019/02/14/talk-about-java-magic-class-unsafe.html)：採用座標樂觀讀中的先複製、再校驗、失敗後重讀流程。
- 國內：[Baakarshan：讀寫鎖與 Condition](https://baakarshan.github.io/concurrency/lock/read-write-and-condition/)：採用三種模式的對照以及校驗後再讀共享欄位會遺漏中途修改的反例。
- 國外：[Oracle Java 21 API：ReentrantLock](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/ReentrantLock.html)：核對持有次數、公平構造引數、無參 `tryLock()` 與帶超時獲取的區別。
- 國外：[Oracle Java 21 API：StampedLock](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/StampedLock.html)：核對非重入、三種訪問模式與樂觀讀的限制。

---

## [Q-0291] 執行緒池如何執行，核心引數有什麼作用、如何配置？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0291
- **考點聚焦**：執行緒建立、排隊與拒絕策略。以Java ThreadPoolExecutor為例：低於核心數時建執行緒，否則嘗試入隊，隊滿再擴到最大數，仍無法接納則拒絕；按阻塞與下游容量配置並壓測。

## 核心回答

以 `Java` 的 **`ThreadPoolExecutor`** 為例，執行緒池把任務提交與執行緒執行分開，透過複用工作執行緒、緩衝短時突發並限制併發，控制資源消耗。

正常執行且執行緒能夠建立時，新任務按以下順序處理：

1. **工作執行緒數小於 `corePoolSize`**：優先新建執行緒執行該任務。
2. **達到核心執行緒數**：先嚐試把任務放進 `workQueue`，由工作執行緒後續取出執行。
3. **佇列無法接收**：再嘗試建立執行緒，直到 `maximumPoolSize`。
4. **仍不能接收**：呼叫拒絕策略。執行緒池關閉後提交新任務，也會觸發拒絕。

核心引數中，`corePoolSize` 決定優先建立多少工作執行緒，`maximumPoolSize` 限制池內執行緒總量，`workQueue` 決定能緩衝多少任務；`keepAliveTime` 和 `unit` 控制空閒執行緒回收；`threadFactory` 負責建立與命名執行緒；`handler` 決定接不下任務時怎樣處理。

配置要看任務的計算與等待比例、CPU 和記憶體、下游連線數、業務時限及峰值流量，再透過壓測調整。**執行緒數、佇列和拒絕策略要一起設計**，不能只套“CPU 核數”或“核數的兩倍”。

## 引數如何共同影響任務執行？

核心執行緒預設也是按需建立，不是構造執行緒池時就全部啟動；需要時可以提前啟動。核心執行緒數也不是“正在忙的執行緒數”：低於這個數量時，新任務會優先建立執行緒，即使已有執行緒空閒。

保活時間預設用於執行緒數超過核心數時的空閒回收；啟用 `allowCoreThreadTimeOut` 後，核心數量以內的空閒執行緒也可超時回收。它限制的是**空閒等待時間**，不是任務最多能執行多久。

佇列選擇會改變擴容方式：

- **有界佇列**吸收一定突發，滿後才繼續擴執行緒。佇列過大可能讓任務排到超時，最大執行緒數遲遲用不上。
- **無界或近似無界佇列**通常一直能接收，因而不會透過“入隊失敗”擴到最大執行緒數；繼續提高 `maximumPoolSize` 不能解決積壓，還可能一直佔用堆記憶體。
- **`SynchronousQueue`** 不儲存等待任務，而是直接交接。沒有執行緒立即接收時，就需要建立執行緒或拒絕，所以必須限制最大執行緒數並評估突發流量。

假設核心數 5、最大數 10、佇列容量 10，依次快速提交 30 個慢任務，且提交期間沒有任務完成，使用拋異常的拒絕策略，呼叫方捕獲拒絕異常後繼續嘗試餘下任務：前 5 個由新執行緒執行，接著 10 個入隊，再接著 5 個透過擴容執行，最後 10 個被拒絕。這個推演依賴上述條件；若任務已經完成或拒絕策略改為呼叫者執行，結果會變化。

## 執行緒數、佇列和拒絕策略怎樣配置？

**先看任務佔用什麼資源。** 計算密集任務重點看可用 CPU 與上下文切換，增加大量執行緒通常不會增加有效算力；阻塞 I/O 任務可以用更多執行緒重疊等待，但上限仍受資料庫連線池、`HTTP` 連線數、下游配額和記憶體約束。多個例項、多個執行緒池也要共享這些容量預算。

**再看任務能等多久。** 佇列主要吸收短時突發，容量要同時滿足等待期限和記憶體預算。任務攜帶大請求體或集合時，即使佇列長度不大也可能佔用大量堆。長期提交速率高於完成速率時，擴大佇列只是延遲失敗，需要限流、最佳化任務、擴容或把適合非同步處理的任務交給可靠佇列。

**最後明確接不下任務時的業務行為。** `AbortPolicy` 丟擲異常，由呼叫方明確失敗或補償；`CallerRunsPolicy` 在池仍執行時讓提交執行緒執行任務，可減慢提交速度，但也可能佔住 Web 請求執行緒或延長事務。池已關閉時它會丟棄任務，因此不是可靠交付保證。丟棄策略只適合業務確實允許丟失的任務；關鍵任務需要可觀測的拒絕和可靠補償。

不同耗時、優先順序和下游依賴的任務，可按需隔離執行緒池，避免慢報表任務佔滿線上請求的執行資源；不必為每個介面都建一個池。

## 怎樣發現異常和積壓？

監控應同時覆蓋提交與完成速率、工作與活躍執行緒數、佇列長度和等待時間、任務執行時間、拒絕數、異常與超時數，再關聯 CPU、記憶體、連線池和下游延遲。

排隊先上漲而執行時間穩定，通常要檢查突發流量與容量；執行時間先變長，再出現排隊，應先查慢任務、鎖等待和下游故障。單看佇列長度，無法判斷它正在消化積壓還是持續惡化。

透過 `execute()` 直接執行的任務若丟擲未捕獲異常，可能使工作執行緒異常結束；透過 `submit()` 提交的任務通常把異常儲存在返回的 `Future` 中，呼叫方應消費結果、處理失敗，或統一記錄任務異常。`afterExecute()` 也不能只看傳入的 `Throwable`，因為被 `FutureTask` 儲存的異常不會直接傳進來。

## 常見追問

**執行緒池有了拒絕策略，就有背壓了嗎？** 不一定。拋異常後若呼叫方立即無界重試，壓力反而放大；呼叫者執行也只有在確實減慢上游提交時才形成反饋。還需要明確限流、退避、降級或停止拉取等行為。

**等待 `Future` 超時，任務會自動停止嗎？** 不會。等待超時只結束本次等待；取消也只是按實現嘗試中斷，任務要能響應中斷，下游呼叫還需配置超時，避免超時請求繼續長期佔用執行緒。

## 參考資料

- 國內：[JavaGuide：Java 執行緒池詳解](https://javaguide.cn/java/concurrent/java-thread-pool-summary.html)：參考引數、工作執行緒和佇列的說明，解釋正文中核心數、最大數與任務接收順序，以及保活時間控制的執行緒回收。
- 國內：[JavaGuide：Java 執行緒池最佳實踐](https://javaguide.cn/java/concurrent/java-thread-pool-best-practices.html)：容量預算、有界佇列、呼叫者執行與異常監控部分說明配置如何受業務期限和下游資源約束。
- 國內：[美團技術團隊：Java 執行緒池實現原理及其在美團業務中的實踐](https://tech.meituan.com/2020/04/02/java-pooling-pratice-in-meituan.html)：任務管理和業務故障案例說明佇列過長、執行緒數不足如何影響響應，並介紹監控後逐步調參的做法。
- 國外：[Java SE 25：ThreadPoolExecutor](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/ThreadPoolExecutor.html)：官方的池大小、佇列、拒絕與 `afterExecute` 約定，核對任務接收順序、無界佇列和異常捕獲的邊界。
- 國外：[Java SE 25：Future](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/Future.html)：`get`、限時等待和取消的介面約定，說明如何取得非同步任務異常，以及等待超時為何不等於任務已停止。

---

## [Q-16157] Java CompletableFuture 如何組織非同步計算、依賴與結果完成？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-16157
- **考點聚焦**：完成狀態與依賴動作。說明任務提交、結果或異常儲存，以及後續動作何時排程，區分串接、組合和非同步執行器。

## 核心回答

`CompletableFuture<T>` 表示一個將來可能成功或失敗的結果，還能把後續工作掛在這個結果上。用 `supplyAsync` 把有返回值的任務交給執行器，也可以先建立一個未完成的 `CompletableFuture`，由外部回撥透過 `complete` 或 `completeExceptionally` 報告結果。普通完成與異常完成競爭時，第一次成功設定的結果生效。

| 依賴關係                           | 用哪個方法    | 例子                                                      |
| ---------------------------------- | ------------- | --------------------------------------------------------- |
| 拿到一個值，直接把它轉成另一個值   | `thenApply`   | 把總價格式化成展示字串                                  |
| 拿到一個值，才能發起下一項非同步操作 | `thenCompose` | 先查使用者，再用使用者 ID 非同步查地址，最後得到一個地址 Future |
| 兩個結果都準備好後才能計算         | `thenCombine` | 合併商品價格和運費，兩個來源可以獨立啟動                  |

普通依賴階段等上游正常完成後執行。若上游失敗，成功路徑上的回撥會跳過，可以在合適的位置用 `exceptionally` 恢復成備用結果。無 `Async` 字尾的回撥可能在完成上游的執行緒或呼叫執行緒執行。用帶 `Async` 字尾和顯式 `Executor` 的過載，可以選擇在哪裡排程該階段。

## 讓一個外部回撥完成整條鏈

下面用 `complete(3)` 模擬運費回撥。即使單價先算完，合併階段也要等到運費就緒。另執行一條異常完成的路徑。

```java
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executors;

public class QuoteDemo {
    public static void main(String[] args) {
        try (var worker = Executors.newSingleThreadExecutor()) {
            var price = CompletableFuture.supplyAsync(() -> 20, worker);
            var shipping = new CompletableFuture<Integer>();
            var total = price.thenCombine(shipping, Integer::sum);
            var quote = total.thenApply(amount -> "total = " + amount);

            System.out.println("ready before callback: " + quote.isDone());
            shipping.complete(3);
            System.out.println(quote.join());
            System.out.println("second completion: " + shipping.complete(99));

            var failed = new CompletableFuture<Integer>();
            var fallback = price.thenCombine(failed, Integer::sum)
                .thenApply(amount -> "total = " + amount)
                .exceptionally(error -> "quote unavailable");
            failed.completeExceptionally(new IllegalStateException("shipping unavailable"));
            System.out.println(fallback.join());
        }
    }
}
```

```text
ready before callback: false
total = 23
second completion: false
quote unavailable
```

`join()` 在結果未完成時會等待。示例在主執行緒收尾，應用中的非同步介面可以直接返回整個階段，把阻塞等待留給明確需要同步結果的邊界。

## 參考資料

- 國內：[美團技術團隊：CompletableFuture 原理與實踐](https://tech.meituan.com/2022/05/12/Principles-and-practices-of-CompletableFuture.html)：採用非同步提交、回撥橋接和一元、二元依賴的拆解。
- 國內：[JavaGuide：CompletableFuture 詳解](https://javaguide.cn/java/concurrent/completablefuture-intro.html)：採用顯式執行器及異常恢復方式的說明。
- 國內：[曹軍：CompletableFuture](https://www.cnblogs.com/juncaoit/p/16443827.html)：採用 `thenApply`、`thenCompose` 與 `thenCombine` 表達不同依賴的例子。
- 國內：[唐青楓：Java Future 與 CompletableFuture 實戰指南](https://www.cnblogs.com/TangQF/articles/21142525)：採用 `join` 放在同步邊界和讓異常沿依賴傳播的做法。
- 國外：[Oracle JDK 21 API：CompletableFuture](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/CompletableFuture.html)：核對顯式完成競爭、排程策略和 `join` 的等待行為。
- 國外：[Oracle JDK 21 API：CompletionStage](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/CompletionStage.html)：核對轉換、串聯、雙輸入匯合及異常階段的完成規則。

---

## [Q-0549] AQS 的核心原理是什麼，如何管理同步狀態、CAS 與鎖重入？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0549
- **考點聚焦**：同步狀態與等待佇列。AQS 用 state 表資源，CAS 嘗試獲取，失敗入等待佇列，釋放後喚醒；可重入鎖用持有執行緒和計數表達重入。

## 核心回答

`AQS`，即 `AbstractQueuedSynchronizer`，是 `Java` 中構建鎖和同步器的框架。它把**同步狀態管理、競爭失敗後的排隊與等待、釋放後的喚醒**組織起來；子類負責定義什麼條件下可以獲取資源、怎樣釋放資源。`ReentrantLock`、`Semaphore`、`CountDownLatch` 都使用了它。

核心可以分成三部分：

- **同步狀態 `state`**：`AQS` 使用 `volatile int` 儲存狀態，並提供讀取、設定和 `CAS` 更新方法。狀態含義由具體同步器決定，例如 `ReentrantLock` 的持有次數、`Semaphore` 的可用許可數，含義並不相同。
- **等待佇列與阻塞喚醒**：執行緒先嚐試獲取資源；失敗後，按相應獲取方式進入等待流程，必要時排隊、阻塞。資源釋放後，後繼等待者獲得繼續嘗試的機會。被喚醒不等於已經拿到鎖。
- **模板方法分工**：`AQS` 提供 acquire/release 等流程，子類實現 `tryAcquire`/`tryRelease` 或共享模式的相應方法，決定狀態變化和獲取規則。

**可重入也由具體鎖實現，不是 `AQS` 自動賦予所有同步器的能力。** `ReentrantLock` 記錄擁有者：空閒時透過 `CAS` 爭取狀態並設定擁有者；同一執行緒再次獲取時增加持有次數；釋放時減少次數，降到零才完全釋放。

## 進一步解釋

### CAS、volatile 與等待佇列各解決什麼？

`CAS` 讓“狀態仍等於預期值時才修改”成為原子操作，適合多個執行緒競爭空閒資源等場景。`volatile` 提供狀態讀寫所需的可見性和順序語義，但不會把任意讀改寫自動變成原子操作。

等待佇列則組織競爭失敗的執行緒，避免所有等待者始終對同一個狀態忙等。以 `JDK` 25 的實現為例，`AQS` 使用 `CLH` 變體佇列，獲取流程中會重試、維護節點狀態，並在適當時透過 `LockSupport` 進入等待；中斷、超時等還會觸發取消處理。不能概括成“`CAS` 一失敗就立即睡眠”，也不能說 `AQS` 是純自旋鎖。

三者配合的是資源獲取協議；業務程式碼仍要正確使用同步器，例如持鎖範圍、釋放時機和共享資料訪問都要一致。

### ReentrantLock 重入和釋放的過程是什麼？

假設執行緒 A 第一次獲取鎖，`state` 從 0 變成 1，擁有者設為 A。A 在內部方法中再次獲取同一把鎖，因為擁有者仍是自己，持有次數增加到 2；它不會把自己放進等待佇列。

這時執行緒 B 嘗試獲取，發現狀態不允許且擁有者不是自己，就進入等待流程。A 第一次 unlock 只是把計數減到 1，鎖仍由 A 持有；第二次 unlock 才降到 0、清除擁有者，並讓後續等待者繼續競爭。

同一擁有者修改重入計數時，並不需要把每次增減都寫成競爭性的 `CAS`。未持有鎖的執行緒釋放鎖，則會被拒絕。重入增加了幾次，就需要匹配地釋放幾次。

### 獨佔模式、共享模式和 Condition 有什麼關係？

獨佔模式通常只允許一個執行緒獲取資源；共享模式按子類規則允許多個執行緒透過，例如訊號量按許可數放行。`CountDownLatch` 則在計數降到零後允許等待者透過，說明 `state` 為零不能統一解釋為“沒有可用資源”。

`ConditionObject` 維護的是條件等待者。以可重入獨佔鎖為例，`await` 儲存獲取狀態、完全釋放鎖並等待；`signal` 把條件等待者移到所屬鎖的等待佇列，等待者之後仍需重新獲取鎖，並恢復相應持有狀態。條件佇列與爭取鎖的同步佇列不能混為一談。

## 常見追問

**佇列是 FIFO，為什麼還能有非公平鎖？**

FIFO 描述等待佇列的組織，不等於 `AQS` 強制所有獲取都按到達順序發生。新執行緒可能先嚐試獲取而插隊。具體同步器可以在獲取邏輯中檢查排隊前驅，形成相應公平策略；是否公平取決於實現和所呼叫的獲取方法。

**`ReentrantReadWriteLock` 怎麼區分讀寫狀態？**

它組合了共享讀和獨佔寫，需要分別記錄讀、寫持有資訊。但具體狀態佈局要看版本：常見 `JDK` 8 原始碼採用 `AQS` 的 `int` 分割槽；`JDK` 25 實現已使用 `AbstractQueuedLongSynchronizer` 的 `long` 狀態。不要把舊版高低位佈局當成所有 `JDK` 或所有 `AQS` 同步器的固定規則。

**`synchronized` 也是基於 `AQS` 嗎？**

不是。`synchronized` 由 `JVM` 的物件監視器等機制支援；`AQS` 是類庫層的同步器框架。兩者都能提供同步能力，不代表內部實現相同。

## 參考資料

- 國內：[JavaGuide：AQS 詳解](https://javaguide.cn/java/concurrent/aqs.html)：採用同步器框架、模板方法和狀態含義的介紹，建立“獲取規則由子類定義，排隊等待由框架組織”的主線。
- 國內：[美團技術團隊：從 ReentrantLock 的實現看 AQS 的原理及應用（JavaGuide 收錄）](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/reentrantlock.md)：採用獨佔鎖競爭中 state 與擁有者配合的過程，解釋正文的可重入計數；文章基於 JDK 8，節點欄位和等待實現仍按正文所用版本區分。
- 國內：[pdai：JUC 鎖——AbstractQueuedSynchronizer 詳解](https://pdai.tech/md/java/thread/java-thread-x-lock-AbstractQueuedSynchronizer.html)：採用獨佔、共享與模板方法分工的說明，解釋同一個同步框架怎樣服務於不同資源規則，而不是把 state 一律理解成鎖標誌。
- 國外：[Java SE 25：AbstractQueuedSynchronizer](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/locks/AbstractQueuedSynchronizer.html)：核對狀態操作、獲取釋放流程和公平性條件，說明 FIFO 佇列為什麼不自動保證公平獲取。
- 國外：[Java SE 25：AQS ConditionObject](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/locks/AbstractQueuedSynchronizer.ConditionObject.html)：核對 await 儲存並釋放狀態、signal 轉移等待者、返回前重新獲取的規則，區分條件等待和鎖獲取。

---

## [Q-2010] 分散式鎖如何工作？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2010
- **考點聚焦**：共享互斥資格與租期失效。多程序向共同協調器原子搶資源資格，持有者執行後釋放；租期失效舊任務可能仍活，需業務冪等/隔離。

## 核心回答

分散式鎖是讓多個程序在操作同一份共享資源前，先到一個共同的協調系統中競爭訪問資格。**協調系統原子地決定誰獲得鎖，獲得者執行臨界區，其他請求等待、重試或失敗，最後由持有者釋放。** `Redis`、`ZooKeeper`、資料庫都可以承載這種協調，但故障與失效語義不同。

例如，同一個快取條目過期後，多個服務例項可能同時回源重建。本地鎖只能約束本程序中的執行緒；讓這些例項競爭同一個業務 key 對應的分散式鎖，才有機會把重建合併為一次。鎖只記錄協調狀態，真正讀取資料庫和寫入快取的仍然是業務程序。

它能提供的互斥還受租約、會話和故障模型約束。拿到過鎖，不代表客戶端可以無限期執行；鎖過期或會話失效後，舊程序仍可能繼續執行，需要業務資源一起處理這類風險。

## 正常流程怎樣工作

1. **按共享資源確定鎖名。** 同一資源的訪問方使用同一個鎖名，不相關資源儘量分開，避免一把全域性鎖把所有請求序列化。繞過加鎖協議的寫入，不會自動受到保護。
2. **原子獲取並標識持有者。** 不能先查詢“沒有鎖”，再單獨寫“我持有鎖”，否則多個程序可能同時成功。還要區分本次獲取與其他程序、其他輪次的獲取，方便安全釋放和續約。
3. **在有效持鎖期間執行完整臨界區。** 拿到鎖後重新檢查業務狀態，避免使用等待前的舊資料；需要保護資料庫事務時，通常應覆蓋到事務真正提交，而不只是鎖住查詢或發起非同步任務的瞬間。
4. **只釋放自己仍然持有的鎖。** 校驗身份與釋放必須在協調系統中原子完成，否則校驗後鎖過期、被別人重新獲取，本次刪除就可能誤刪新鎖。失敗、異常退出與正常路徑都要考慮釋放。

獲取失敗時，應明確立即失敗、有限等待還是退避重試。加鎖請求超時則意味著結果可能未知，不能一邊認定失敗，一邊繼續執行受保護的業務。

## 常見實現有什麼區別

**`Redis`** 通常用原子條件寫入儲存鎖名、唯一持有標識和 `TTL`，避免客戶端崩潰後永久佔鎖。釋放時原子地比較標識再刪除，續約也只應更新當前仍屬於自己的鎖。詳細命令和 `Redis` 版本行為可繼續看[Redis 分散式鎖](/question/q-0875/)。

**`ZooKeeper`** 的常見方案是在同一個父節點下建立臨時順序節點，序號最小的客戶端獲得資格；其餘客戶端監聽緊鄰自己的前驅節點，收到刪除通知後重新檢查。前驅已經消失時要重新讀取，不能錯過通知後一直等待。監聽前驅可以減少鎖釋放時所有等待者一起搶佔的“羊群效應”。

`ZooKeeper` 的臨時節點繫結的是會話：顯式釋放時刪除自己建立的節點，會話過期後由叢集清理。短暫斷網不等於節點立刻消失，而叢集確認會話過期時，失聯客戶端也可能還不知道這一結果。

**資料庫** 也能透過事務行鎖、唯一約束或條件更新實現部分協調需求。如果資源和約束本來就在同一資料庫中，優先判斷這些能力是否已足夠。例如防止庫存扣成負數，可以用受條件約束的原子更新；沒必要僅僅因為部署了多個例項，就額外引入一套鎖服務。

## 租約過期後，舊持有者怎麼辦

租約或會話機制解決的是“持有者失聯後，其他人最終還能繼續”的問題，但不會強制停止舊程序。典型視窗是：A 獲鎖後長時間暫停，鎖已失效，B 獲得新鎖開始執行；A 恢復後仍按原計劃寫業務資源。

續約能減少正常長任務提前失鎖的機率，但續約執行緒也可能被暫停或斷網。客戶端發現失租後應停止後續受保護操作，已經發出的遠端請求卻未必能撤回。因此，唯一隨機標識加原子釋放，只能避免 A 誤刪 B 的鎖，不能單獨攔住 A 的遲到業務寫。

正確性要求更高時，可以採用 **fencing token（隔離令牌）**：每輪有效授予產生遞增代次，業務寫入攜帶代次，資源端原子地檢查並記錄已接受的代次，拒絕更舊的寫。例如 B 已用代次 8 更新資源後，A 攜帶代次 7 的請求再到達，就會被資源拒絕。

這個代次要由滿足要求的協調機制產生，故障後不能隨意倒退；資源端也必須真正參與校驗。當前代次可能有多次合法寫入，重複請求是否允許還要由業務冪等規則決定，不能僅靠“每次必須比上次更大”籠統處理。

## 常見追問

**`Redis` 主從切換後，鎖還可靠嗎？**

非同步複製存在視窗：鎖寫入主節點成功，但尚未複製就發生切換，新主節點上可能沒有這把鎖，另一客戶端便可能獲得它。增加副本或自動續約不能直接消除這個視窗。應根據互斥失效的業務代價選擇協調方案，並用資源端約束、版本校驗或冪等處理補足所需保證。

**怎樣避免死鎖和一直等不到鎖？**

正常路徑和異常路徑都釋放鎖，客戶端崩潰由租約或會話失效處理；獲取設定合理的等待上限。若同時獲取多把鎖，還應統一順序、減少巢狀，避免迴圈等待。`TTL` 只能幫助鎖最終失效，不會自動修正業務中的所有死鎖與長時間阻塞。

**分散式鎖能保證訂單寫入和訊息傳送一起成功嗎？**

不能。鎖主要協調併發進入，事務原子性和故障恢復仍需單獨設計。資料庫事務、唯一約束、冪等、狀態機，以及可靠事件記錄等各自解決不同問題，不能用“一把鎖”代替。

## 參考資料

- 國內：[JavaGuide：分散式鎖入門](https://javaguide.cn/distributed-system/distributed-lock.html)：多例項訪問外部共享資料、鎖粒度和臨界區部分，解釋本地鎖的邊界，以及為什麼資料庫約束有時已經足夠。
- 國內：[JavaGuide：分散式鎖常見實現方案](https://javaguide.cn/distributed-system/distributed-lock-implementations.html)：參考 Redis 原子獲取釋放、ZooKeeper 臨時順序節點和 fencing，比較正文中協調鎖資格與資源端拒絕舊寫入的不同職責。
- 國內：[advanced-java：Redis 與 ZooKeeper 分散式鎖](https://github.com/doocs/advanced-java/blob/main/docs/distributed-system/distributed-lock-redis-vs-zookeeper.md)：唯一持有標識、超期誤釋放和非同步複製切換的例子，說明鎖不僅要考慮正常獲取，還要考慮失效後的行為。
- 國外：[Redis：Distributed Locks with Redis](https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/)：單例項獲取釋放、租約有效期、故障切換與 fencing 討論，解釋安全釋放為什麼不能代替遲到寫防護。
- 國外：[Apache ZooKeeper：Recipes — Locks](https://zookeeper.apache.org/doc/current/recipes.html#sc_recipes_Locks)：建立臨時順序節點、監聽前驅、重新檢查與建立結果未知的處理過程，說明協調客戶端怎樣獲得和釋放資格。

---

## [Q-0480] ThreadLocal 如何使用？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0480
- **考點聚焦**：執行緒繫結與複用清理。ThreadLocal 按當前執行緒存取值，請求結束在 finally remove；執行緒池會複用執行緒，非同步跨執行緒不會自動傳上下文。

## 核心回答

`Java` 的 **`ThreadLocal` 為同一個變數提供按執行緒隔離的存取位置**，適合儲存與當前執行緒執行過程關聯的狀態，例如同步請求呼叫鏈中的請求 ID、租戶資訊。它不透過加鎖讓多個執行緒共同修改一份值。

常見用法是：

1. 定義一個可複用的 `ThreadLocal` 入口；需要預設值時可用 `withInitial` 提供初始化函式。
2. 在請求或任務入口用 `set()` 設定當前執行緒的值，呼叫鏈中用 `get()` 讀取。
3. 在負責該上下文生命週期的邊界，用 `finally` 中的 `remove()` 清理，保證異常退出也執行。若只是臨時覆蓋外層已有上下文，退出時應恢復原值。

底層由每個 `Thread` 持有自己的 `ThreadLocalMap`；同一個 `ThreadLocal` 物件在不同執行緒的 `Map` 中對應不同條目。**執行緒區域性不等於請求區域性或任務區域性**：執行緒池會複用執行緒，跨執行緒執行也不會自動取得呼叫方的普通 `ThreadLocal` 值。

## 一次請求中如何使用？

假設入口解析出請求 ID `req-A`，將它設定到當前執行緒的上下文；後續服務、DAO 和日誌元件在同一執行緒中讀取這個值，便可把日誌關聯到本次請求，避免每一層都增加相同的上下文引數。

請求結束時清理很重要。執行緒池隨後可能讓同一工作執行緒處理請求 B；若 A 沒清理，而 B 又沒有設定自己的值，B 就可能讀到 `req-A`。這不僅是記憶體佔用問題，也可能造成日誌混淆或租戶上下文串用。

普通 `ThreadLocal` 未設定時，`get()` 會觸發當前執行緒的初始值邏輯，預設返回 `null`；`withInitial` 可改變初始值。`remove()` 刪除當前執行緒的條目，後續再次 `get()` 可以重新初始化，不是每呼叫一次 `get()` 就新建一份值。

## 為什麼弱引用仍可能造成記憶體滯留？

以 `OpenJDK` 25 實現為例，引用關係是：執行緒持有 `ThreadLocalMap`，`Map` 持有 `Entry`，`Entry` **弱引用 `ThreadLocal` 鍵、強引用 `value`**。

當 `ThreadLocal` 本身不再被外部強引用，`GC` 可能清除弱引用鍵；但 `Entry` 裡的 `value` 不會因為鍵被清除就同步消失。長壽命執行緒仍可能透過 `Map` 保留這份 `value`，直到條目被後續操作清理，或者執行緒及相關物件不再可達。部分 `get`、`set`、`remove` 路徑會順帶清理失效條目，但不能依賴它們及時清空全部殘留。

即使 `ThreadLocal` 被 `static final` 持有，鍵沒有失效，任務已結束的 `value` 仍可能被工作執行緒繼續保留。因此，關鍵是明確值的生命週期，及時清理，而不是隻討論弱引用是否被 `GC`。

## 執行緒池和 Spring 非同步任務怎樣傳上下文？

`InheritableThreadLocal` 主要線上程建立時繼承父執行緒的值。執行緒池中的工作執行緒通常早已建立，還會執行多個提交方的任務，所以它不能自然表示“這一次提交時的上下文”。

跨執行緒時，可優先把必要資料作為任務引數；需要隱式上下文時，則按任務進行**捕獲、安裝、執行、恢復**：提交時捕獲所需值，執行前設定到工作執行緒，退出時恢復原有狀態或清理。也有 `TTL` 這類元件封裝任務傳播，但仍需明確傳播哪些值、捕獲時機和執行器接入方式。

`Spring` 的 `@Async` 通常透過執行器切換執行緒，僅新增註解不保證任意 `ThreadLocal` 自動傳播。可以在所用執行器上配置 `TaskDecorator`，或使用適配的上下文傳播設施實現上述過程；如果某個執行器沒有接入這套機制，任務仍可能取不到值或讀到殘留值。傳遞請求 ID，也不意味著把事務、資料庫連線等執行緒繫結資源一起移交給非同步任務。

## 常見追問

**`ThreadLocal` 中的物件一定執行緒安全嗎？** 不一定。隔離的是存取條目，不是自動深複製物件。如果兩個執行緒各自 `set()` 的仍是同一個可變物件引用，後續依然在共享它，需要額外的併發控制。

**`set(null)` 和 `remove()` 一樣嗎？** 不一樣。前者保留一個值為 `null` 的條目，後者刪除當前執行緒的條目；刪除後再 `get()` 可以重新走初始化邏輯。因此任務結束時通常用 `remove()` 表達生命週期結束。

## 對應教程

- [電商問數：前後端聯調與日誌追蹤](https://didilili.github.io/ai-agents-from-zero/#/实战项目-电商问数/17-前后端联调与日志追踪)：請求 ID 與 `ContextVar` 部分對比執行緒區域性和非同步上下文區域性，幫助理解為什麼“當前執行緒”不能直接等同於“當前請求”；本文進一步解釋 Java 的存取、清理與執行緒池傳播。

## 參考資料

- 國內：[JavaGuide：ThreadLocal 詳解](https://javaguide.cn/java/concurrent/threadlocal.html)：執行緒持有的 Map、弱引用鍵和失效條目清理部分說明值實際儲存在哪裡，以及長壽命執行緒為何可能保留舊資料。
- 國內：[沉默王二：本地變數 ThreadLocal](https://javabetter.cn/thread/ThreadLocal.html)：`set`、`get`、`remove` 和初始化的原始碼分析，說明當前執行緒的存取過程，以及刪除後再次讀取為什麼可以重新初始化。
- 國內：[阿里巴巴：TransmittableThreadLocal 使用說明](https://github.com/alibaba/transmittable-thread-local/blob/master/README.md)：功能與執行緒池任務包裝部分解釋執行緒建立時繼承與任務提交時捕獲的區別，並提醒傳遞可變引用後仍有共享問題。
- 國外：[Java SE 25：ThreadLocal](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/ThreadLocal.html)：各方法的官方約定說明預設值、首次初始化、當前執行緒存取和刪除後的行為。
- 國外：[Spring：Task Execution and Scheduling](https://docs.spring.io/spring-framework/reference/integration/scheduling.html)：執行器、`@Async` 與 `TaskDecorator` 部分說明非同步任務在哪裡執行，以及如何在任務執行前後增加上下文處理。

---

## [Q-2728] ThreadLocal、InheritableThreadLocal 與 TransmittableThreadLocal 如何跨執行緒傳遞上下文？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2728
- **考點聚焦**：執行緒上下文的繼承與任務傳遞。ThreadLocal不自動跨執行緒，InheritableThreadLocal在建立子執行緒時繼承，TTL可在任務提交與執行間捕獲、安裝和恢復上下文；執行緒池複用後仍需清理。

## 核心回答

**三者的區別在於上下文什麼時候進入執行執行緒。** 普通的 `ThreadLocal` 在當前執行緒讀寫，每個執行緒各有一份繫結。`InheritableThreadLocal` 在建立允許繼承的子執行緒時把初始繫結傳給子執行緒，之後父執行緒修改自己的繫結，子執行緒不會同步更新。`TransmittableThreadLocal` 可以線上程池的任務邊界傳遞上下文。以 TTL 2.14.5 的 `TtlCallable` 為例，包裝時捕獲，任務執行前安裝，任務結束時恢復工作執行緒原有值。

執行緒池會複用工作執行緒。處理請求 A 時建立的執行緒，之後可能被分配給請求 B。繼承只發生在建立時，因此僅換成 `InheritableThreadLocal`，並不能讓請求 B 的任務讀到 B 的上下文。

## 同一個工作執行緒會讀到什麼？

下面先啟動單執行緒池，讓工作執行緒持有自己的兩個值。呼叫方隨後寫入同名上下文，再提交封裝後的任務。

```java
import com.alibaba.ttl.TransmittableThreadLocal;
import com.alibaba.ttl.TtlCallable;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;

public class ThreadContextDemo {
    public static void main(String[] args) throws Exception {
        var local = new ThreadLocal<String>();
        var inherited = new InheritableThreadLocal<String>();
        var propagated = new TransmittableThreadLocal<String>();

        try (var pool = Executors.newSingleThreadExecutor()) {
            pool.submit(() -> {
                inherited.set("worker");
                propagated.set("worker");
            }).get();

            local.set("submit");
            inherited.set("submit");
            propagated.set("submit");
            Callable<String> read = () ->
                    local.get() + " " + inherited.get() + " " + propagated.get();

            System.out.println(pool.submit(TtlCallable.get(read)).get());
            System.out.println(pool.submit((Callable<String>) propagated::get).get());
        } finally {
            local.remove();
            inherited.remove();
            propagated.remove();
        }
    }
}
```

第一行得到 `null worker submit`。普通變數仍是工作執行緒的初始值，繼承變數保留了工作執行緒自己的值，被捕獲的 TTL 值才來自呼叫方。第二行得到 `worker`，說明帶包裝的任務結束後恢復了工作執行緒的原值。

## 專案裡需要注意什麼？

- **每次提交都在正確位置捕獲。** 手動使用 `TtlCallable.get(...)` 時，捕獲發生在呼叫 `get` 的那一刻。如果把包裝過的任務快取起來，第二次提交可能帶上上一次的請求資訊。也可以使用已包裝的 Executor，讓捕獲統一發生在提交邊界。
- **值的生命週期仍要管理。** 傳遞 Trace ID 或租戶標識時，優先使用不可變值。複製繫結並不等於深複製物件。呼叫方在自身請求結束時呼叫 `remove()`，普通執行緒區域性變數若由任務自己設定，也由任務在 `finally` 中清理。
- **跨程序需要顯式傳播。** 如果非同步任務要呼叫其他服務，應透過追蹤協議或請求後設資料傳遞必要標識。傳過去的上下文標識無法把本地執行緒上的事務或資料庫連線變成遠端事務。

## 參考資料

- 國內：[阿里巴巴：TransmittableThreadLocal 2.14.5 使用說明](https://github.com/alibaba/transmittable-thread-local/blob/v2.14.5/README.md)：核對手動包裝、Executor 增強和重複提交重新捕獲。
- 國內：[解答：TransmittableThreadLocal 解決執行緒池上下文傳遞問題的原理剖析](https://developer.aliyun.com/article/874067)：沿任務執行過程核對捕獲、備份和恢復。
- 國內：[JavaGuide：Java 併發常見面試題總結（下）](https://javaguide.cn/java/concurrent/java-concurrent-questions-03.html)：參考執行緒本地變數、繼承和向執行緒池傳播上下文的區別。
- 國內：[美團技術團隊：一次「找回」TraceId 的問題分析與過程思考](https://tech.meituan.com/2023/04/20/TraceId-Google-Dapper-MTrace.html)：參考非同步呼叫丟失追蹤資訊的排查過程。
- 國外：[Oracle：Java SE 21 ThreadLocal](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ThreadLocal.html)：核對每執行緒初始化、讀取和移除的行為。
- 國外：[Oracle：Java SE 21 InheritableThreadLocal](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/InheritableThreadLocal.html)：核對子執行緒初始化時機、childValue 與可選擇關閉繼承。

---

## [Q-3422] 執行緒池有哪些建立方式？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3422
- **考點聚焦**：執行器工廠與顯式容量配置。可用Executors工廠或顯式ThreadPoolExecutor，定時任務用ScheduledExecutorService；實際服務要明確佇列、執行緒、拒絕和生命週期，防預設無界資源。

## 核心回答

在 `Java` 中，**可以用 `Executors` 工廠建立預設執行緒池，也可以用 `ThreadPoolExecutor` 建構函式指定容量和拒絕策略。** 需要延遲執行或週期排程時，用 `ScheduledExecutorService`。選擇時要看任務是否需要序列、積壓多少還能接受，以及服務關閉時怎樣處理已經提交的任務。

## 常用方式怎麼選

| 建立方式                              | 適用場景及預設行為                                                                                                                                  |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Executors.newFixedThreadPool(n)`     | 固定最多 `n` 個工作執行緒並複用，適合任務規模可控的批處理。預設佇列沒有實際的業務容量限制，持續提交會積壓。                                           |
| `Executors.newSingleThreadExecutor()` | 用一個工作執行緒序列執行任務，適合順序處理。預設也是無界佇列。                                                                                        |
| `Executors.newCachedThreadPool()`     | 複用空閒執行緒，忙時可以繼續建立執行緒。任務直接交給執行緒，沒有等待佇列；提交量大且任務執行慢時，執行緒數可能迅速上漲。                                    |
| `Executors.newScheduledThreadPool(n)` | 返回支援延遲和週期任務的執行器。適合定時重新整理等任務，預設延遲佇列也可能積壓。只允許一個工作執行緒排程時，可以用 `newSingleThreadScheduledExecutor()`。 |
| `new ThreadPoolExecutor(...)`         | 顯式選擇執行緒數、有界佇列、執行緒工廠和拒絕策略，適合需要控制併發、積壓和過載行為的線上服務。                                                          |

任務可以遞迴拆分時，也可以使用 `ForkJoinPool` 或 `Executors.newWorkStealingPool()`。從 `Java 21` 起，`Executors.newVirtualThreadPerTaskExecutor()` 會為每個任務新建一個虛擬執行緒，且提交任務數不會由執行緒池容量限制。使用它承接大量阻塞 I/O 時，資料庫連線等下游資源仍需控制併發。

## 生命週期怎麼管理

例如報表匯出服務可以在啟動時建立一個有界的 `ThreadPoolExecutor` 並複用。佇列滿且執行緒無法再擴時，用明確的拒絕處理把忙碌狀態反饋給呼叫方。如果還有定時觸發的重新整理任務，可以用獨立的定時執行器，避免重新整理計劃與報表匯出共享同一組工作執行緒。

服務停止時，先停掉提交任務的入口，再呼叫 `shutdown()`。它會拒絕新任務，保留已經提交的普通任務繼續執行。隨後用 `awaitTermination()` 等待一段時間。仍未結束時，可用 `shutdownNow()` 取回未開始的任務，並嘗試中斷正在執行的任務。需要執行的任務要儲存或移交，執行中的任務則要能響應中斷。

## 參考資料

- 國內：[JavaGuide：Java 執行緒池詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/java-thread-pool-summary.md)：參考工廠原始碼和構造方式的對照，說明固定、單執行緒、彈性和定時執行器的預設差別。
- 國內：[美團技術團隊：Java 執行緒池實現原理及其在美團業務中的實踐](https://tech.meituan.com/2020/04/02/java-pooling-pratice-in-meituan.html)：借鑑不同業務使用獨立執行緒池和控制任務積壓的工程思路。
- 國內：[二哥的 Java 進階之路：深入剖析 Java 定時任務 ScheduledThreadPoolExecutor](https://www.javabetter.cn/thread/ScheduledThreadPoolExecutor.html)：參考延遲佇列及週期任務，說明何時選擇定時執行器。
- 國內：[阿里雲開發者社群：Java 執行緒池封裝實踐](https://developer.aliyun.com/article/1750671)：借鑑建立和關閉集中管理的做法，整理先等待已接收任務、再嘗試中斷的流程。
- 國外：[Java SE 21：Executors](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Executors.html)：核對工廠預設、工作竊取和每任務執行器。
- 國外：[Java SE 21：ExecutorService](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ExecutorService.html)：核對 `shutdown()`、`awaitTermination()`、`shutdownNow()` 的行為以及中斷邊界。
- 國外：[Oracle Java SE 21：Virtual Threads](https://docs.oracle.com/en/java/javase/21/core/virtual-threads.html)：解釋為什麼虛擬執行緒按任務建立，稀缺下游資源另行限制併發。

---

## [Q-2301] 實現令牌桶限流。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2301
- **考點聚焦**：時間補充與原子扣令牌。按時間差補r×Δt令牌並截容量，原子扣足量才放行，否則拒/算等待，記錄上次補充時刻。

## 核心回答

**桶有容量和補充速率，每次請求先補回這段時間應生成的令牌，再檢查餘額是否足夠扣減。** 例如容量 3、每秒補 2 個，空閒後可一次放過最多 3 個單位的流量。滿桶後產生的令牌不再累積。實現時儲存令牌餘額和上次結算時間，請求到達再計算補充量，不需要後臺定時執行緒。

同一個桶裡的補充、判斷和扣減要在同一臨界區完成。時間用單調鍾衡量間隔。下面每個請求預設花費 1 個令牌，也支援正整數權重。

## 單程序實現

```python
from threading import Lock
from time import monotonic_ns


class TokenBucket:
    UNITS = 1_000_000_000

    def __init__(self, capacity, rate_per_second, clock_ns=monotonic_ns):
        if not isinstance(capacity, int) or not isinstance(rate_per_second, int):
            raise ValueError("capacity and rate must be integers")
        if capacity <= 0 or rate_per_second <= 0:
            raise ValueError("capacity and rate must be positive")
        self.capacity = capacity
        self.rate = rate_per_second
        self.balance = capacity * self.UNITS
        self.clock_ns = clock_ns
        self.last_ns = clock_ns()
        self.lock = Lock()

    def allow(self, cost=1):
        if not isinstance(cost, int) or cost <= 0:
            raise ValueError("cost must be a positive integer")
        if cost > self.capacity:
            return False

        with self.lock:
            now = self.clock_ns()
            elapsed = now - self.last_ns
            self.balance = min(
                self.capacity * self.UNITS,
                self.balance + elapsed * self.rate,
            )
            self.last_ns = now

            charge = cost * self.UNITS
            if self.balance < charge:
                return False
            self.balance -= charge
            return True
```

每個完整令牌用十億個單位表示，因此每納秒增加 `rate` 個單位。不足一個令牌的餘額也會保留，避免頻繁請求時把小數截斷後丟掉。假設桶最初有 3 個，第一次扣 2 個後餘 1 個。過 250ms 補了半個，請求如果要 2 個仍被拒絕。再過 250ms，餘額達到 2 個，才足夠放行。拒絕也會結算已過去的時間，下一次從剩餘令牌繼續計算。

單次操作使用 $O(1)$ 時間和空間。這個實現只約束同程序同一個桶的透過速率。多個例項共享總額度時，需要讓同一份額度在共享狀態上原子更新，或明確給各例項分配額度。若希望請求等待，可以估計還缺多少令牌和大致等待時長，等醒來再進入臨界區核對，期間其他請求也可能先扣到了令牌。

## 參考資料

- 國內：[螞蟻金融科技：中介軟體微服務使用指南](https://docs-aliyun.cn-hangzhou.oss.aliyun-inc.com/assets/attach/148418/antPri58_zh/1589018508783/%E8%9A%82%E8%9A%81%E9%87%91%E8%9E%8D%E7%A7%91%E6%8A%80-%E4%B8%AD%E9%97%B4%E4%BB%B61.9.0-%E5%BE%AE%E6%9C%8D%E5%8A%A12.28.0-%E4%BD%BF%E7%94%A8%E6%8C%87%E5%8D%97V20200304.pdf#page=103)：核對存量桶容量與可吸收突發量的關係。
- 國內：[騰訊雲開發者社群：限流演算法實踐](https://developer.cloud.tencent.com/news/821883)：參考惰性計算補充量及共享儲存原子更新的思路。
- 國內：[騰訊雲開發者社群：常見限流演算法解讀](https://developer.cloud.tencent.com/article/2358414)：參考補充速率、積累容量與固定視窗的區別。
- 國內：[美團技術團隊：美團穩定性保障平臺 Rhino](https://awps-assets.meituan.net/mit-x/slide-bundle-2018-2/45/3-%E7%BE%8E%E5%9B%A2%E7%A8%B3%E5%AE%9A%E6%80%A7%E4%BF%9D%E9%9A%9C%E5%B9%B3%E5%8F%B0Rhino.pdf#page=32)：參考單機令牌桶在服務保護中的適用範圍。
- 國外：[Go 擴充套件庫：time/rate](https://pkg.go.dev/golang.org/x/time/rate)：核對滿桶初始、補充速率與加權請求的模型。
- 國外：[Amazon API Gateway：Throttle requests](https://docs.aws.amazon.com/apigateway/latest/developerguide/api-gateway-request-throttling.html)：參考穩態速率和突發量分別設定的閘道器場景。

---

## [Q-1038] CAS 的 ABA 問題如何解決？

- **難度**：基礎 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1038
- **考點聚焦**：值變化歷史與版本比較。給值配單調版本，CAS 同時比值和 stamp，A回原值時版本仍不同；確保版本更新和回收語義正確。

## 核心回答

`ABA` 指執行緒先讀到 A，準備更新前，其他執行緒已把共享值從 A 改為 B、再改回 A。普通 `CAS` 只比較當前值與預期值，因此仍可能成功；它沒有承諾“從讀取到現在一直沒人改過”。如果業務還依賴期間的修改歷史或舊的關聯狀態，就可能出錯。

常見辦法是把**值和版本號作為一個整體原子更新**：讀取時得到 `(A, 0)`，其他更新把它推進到 `(B, 1)`、`(A, 2)`；舊執行緒仍拿 `(A, 0)` 比較，就會失敗。`Java` 可以用 `AtomicStampedReference` 實現帶整數版本戳的引用更新。若業務邏輯複雜，也可以用同一把鎖保護完整的讀取、判斷和修改過程。

## 為什麼只比較 A 不一定夠

以可複用節點的無鎖棧為例，執行緒 T1 讀到棧頂節點 A 和舊後繼 B，準備把棧頂從 A 改為 B。它暫停期間，T2 彈出 A、再彈出 B，最後把 A 重新壓回棧頂。此時棧頂仍是同一個 A，但 A 的後繼已經變了。T1 只比較棧頂引用，仍可能把舊的 B 寫回，破壞棧的邏輯。

這裡出問題的是 T1 使用了已經過時的結構關係。若某個演算法只關心當前數值，中間變化不會破壞任何前提，A 變回 A 未必構成業務錯誤。因此，不能把任何一次 A→B→A 都直接判斷為 `CAS` 失效。

## Java 的版本戳應如何使用

`AtomicStampedReference` 儲存引用與整數 `stamp`。使用時有三個要點：

1. 用 `get(int[] stampHolder)` 取得同一次快照中的引用和版本戳。分別呼叫 `getReference()` 和 `getStamp()`，兩次讀取之間可能發生更新，組合出不屬於同一狀態的資料。
2. 呼叫 `compareAndSet(expectedReference, newReference, expectedStamp, newStamp)`。四個引數依次是預期引用、新引用、預期版本戳和新版本戳。引用使用 `==` 比較，同時要求當前版本戳等於讀取時儲存的預期版本戳，成功後一起更新二者。
3. 所有修改方都遵守版本推進協議。`stamp` 由呼叫方提供，類本身不會自動加一；也不能在提交前重新讀取最新版本，替換原先的預期版本，那樣就繞過了對舊狀態的檢查。

例如 T1 儲存 `(A, 0)`；T2 完成 `(A, 0)→(B, 1)→(A, 2)` 後，T1 用舊版本 0 嘗試更新必須失敗。失敗後應重新讀取完整狀態，重新判斷業務條件，不能只把版本改成 2 後沿用原先算出的舊結果。

## 方案有哪些邊界

**版本必須在相關觀察視窗內不重複。** `stamp` 是有限的整數，可能迴繞，也可能被錯誤地重置或複用。使用整數版本不能宣稱在任意長時間、任意更新次數下都絕對沒有 `ABA`；應結合狀態生命週期和更新規模設計版本或採用其他同步方式。

**原子引用不等於物件所有欄位都安全。** 換引用是原子的，但其他執行緒若繞過協議直接修改引用物件內部欄位，版本戳並不會自動感知。可以把被比較的狀態設計為不可變物件，每次構造新狀態再原子替換，或者統一加鎖保護相關欄位。

**布林標記不是通用版本號。** `AtomicMarkableReference` 常用於表達節點是否被邏輯刪除，只有兩個標記值。若允許標記反覆變化，它本身也可能回到原值，不能當作任意修改歷史的計數器。

如果用鎖，需要讓所有相關訪問遵守同一套同步規則，並在鎖內重新讀取和判斷。只在最終寫入時加鎖，仍使用鎖外取得的舊狀態，不能解決舊狀態失效的問題。

## 常見追問

**加 `volatile` 能解決 `ABA` 嗎？**

不能。它處理相應的可見性和有序性，不記錄修改歷史，也不把“讀取、計算、更新”自動合成一個原子業務操作。

**`Java` 有 `GC`，是否就沒有 `ABA`？**

`GC` 有助於避免某些手工記憶體回收場景中的懸空引用，但應用仍可能把同一個物件取出後重新使用，或者讓數值往返變化。邏輯上的 `ABA` 仍然需要演算法處理。

**`CAS` 失敗是否直接重試就好？**

應重新讀取並重新計算，並考慮衝突時的重試成本；重試中的計算還要避免產生重複外部副作用。版本機制解決舊狀態識別，不保證高競爭下始終低延遲。

## 參考資料

- 國內：[JavaGuide：CAS 詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/cas.md)：借鑑 ABA 與 CAS 侷限的分析，區分正文中當前值相等與期間未被修改，並說明同時比較版本及競爭重試的代價。
- 國內：[JavaGuide：Atomic 原子類總結](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/atomic-classes.md)：採用引用型別原子類與版本戳示例，解釋正文中一致讀取引用和版本、四個更新引數及整數版本戳與布林標記的區別。
- 國內：[VIBE：多執行緒 CAS 機制](https://cloud.tencent.com/developer/article/2167948)：依據讀取舊值時儲存版本、提交時比較舊版本的說明，解釋正文中不能臨時用最新版本替代預期版本的原因。
- 國外：[Java SE 25：AtomicStampedReference](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/atomic/AtomicStampedReference.html)：類與方法契約明確了引用使用 `==` 比較、引用與版本戳一起更新，以及 `get` 獲取二者的方式，用於核對 API 的實際含義。
- 國外：[Java SE 25：java.util.concurrent.atomic](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/atomic/package-summary.html)：依據包說明中單變數原子操作、版本戳與邏輯刪除標記的區別，界定正文中原子類對可變物件內部狀態的保護範圍。

---

## [Q-0408] 執行緒間有哪些通訊方式？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0408
- **考點聚焦**：訊息傳遞與記憶體同步。共享物件用鎖/原子建立可見性，佇列傳訊息並協調等待；選擇時看資料所有權、順序和是否需要阻塞通知。

## 核心回答

執行緒通常共享同一程序的地址空間，所以執行緒通訊既要考慮**資料怎樣交給對方**，也要考慮**對方何時能安全地使用它**。以 `Java` 為例，常用方式有四類：

- **共享狀態配合同步**：透過共享物件交換資料，用 `synchronized`、`Lock` 或原子變數等保證相應訪問的互斥與可見性；簡單狀態釋出也可以使用合適的 `volatile` 協議。
- **等待與通知**：用 `Object` 的 `wait`/`notify`/`notifyAll`，或 `Lock` 的 `Condition`，讓執行緒在條件不滿足時等待，條件變化後再繼續。
- **執行緒安全佇列傳遞任務或資料**：例如 `BlockingQueue`，生產者放入任務、消費者取出處理，同時封裝併發訪問和必要的等待，適合生產者—消費者模式。
- **任務完成與階段協調**：用 `Future` 獲取非同步結果，`join` 等待執行緒結束，用 `CountDownLatch` 等待一組任務完成；多輪匯合可考慮 `CyclicBarrier` 等工具。

這些工具並非同一層次：共享物件或佇列承載資料，鎖保護訪問，條件和完成訊號協調執行。實際開發應按協作關係選擇，而不是把所有機制疊在一起。

## 進一步解釋

### wait/notify 的關鍵規則是什麼？

呼叫 `wait`、`notify` 或 `notifyAll` 時，需要持有同一物件的監視器。`wait` 把執行緒放入該物件的等待集合，並釋放這個物件的監視器；它不會順帶釋放執行緒持有的其他鎖。返回前，執行緒還需要重新取得該監視器。

`notify` 只是選擇一個等待執行緒進行喚醒，**不會立即交出當前鎖，也不保證被喚醒者下一刻就獲得鎖**。`notifyAll` 喚醒全部等待者，仍由它們重新競爭。

等待要圍繞共享條件使用 `while` 檢查：即使收到通知，條件也可能已被其他執行緒改變；還可能發生虛假喚醒、超時或中斷。應在同一套鎖規則下檢查條件、修改狀態、發出通知。通知本身不儲存業務結果，也不能代替條件狀態。

`sleep` 只是暫停當前執行緒，並不釋放已經持有的監視器，更不能保證另一個執行緒恰好把資料準備好。

### Condition 比 wait/notify 多了什麼？

`Condition` 與具體 `Lock` 關聯，可以為同一把鎖建立多個等待條件。例如有界緩衝區把“非空”和“非滿”分開：消費者等待非空，生產者等待非滿。

`await` 在等待時釋放關聯的鎖，返回前重新取得鎖；`signal`/`signalAll` 用於通知相應等待者。使用時同樣要檢查條件、處理虛假喚醒和中斷，不能把 `signal` 理解為把鎖直接移交給指定執行緒。

### 為什麼生產者—消費者通常優先考慮 BlockingQueue？

參考場景是一個執行緒讀取輸入、若干工作執行緒處理資料。生產者把任務放進有界佇列，消費者取出後處理；佇列為空時 take 可以等待，佇列滿時 put 可以等待，帶超時的 offer/poll 則允許呼叫方作出超時處理。

佇列把資料傳遞與併發協調封裝在一起，減少手寫條件等待的錯誤，也能透過容量和入隊策略形成背壓。不過不是所有入隊方法都會阻塞，offer 可能立即返回失敗；無界或容量過大的佇列也不能有效約束積壓。

`BlockingQueue` 還提供釋出保證：入隊前的相關動作 happens-before 另一執行緒訪問或移除該元素後的動作。但這不保護入隊後仍被生產者隨意修改的物件；任務交接後，最好明確物件由誰繼續修改。

## 常見追問

**只想等幾個非同步任務完成，也要用佇列嗎？**

不一定。需要取得某個任務結果時，可以使用 `Future`；只關心一組任務是否全部完成，可以使用 `CountDownLatch`。它們解決完成協調，具體結果仍需透過返回值或正確同步的資料結構傳遞。等待還應考慮超時、異常與取消。

**`ThreadLocal` 能用於執行緒之間傳資料嗎？**

普通 `ThreadLocal` 用於按執行緒儲存各自狀態，不會自動把一個執行緒的值交給另一個執行緒。跨執行緒傳遞應使用明確的引數、任務包裝、結果或通訊結構。

**執行緒內佇列和訊息中介軟體有什麼區別？**

`BlockingQueue` 通常只在當前程序內協調執行緒，不自動提供跨服務投遞、程序崩潰後的持久恢復等能力。是否需要訊息中介軟體，要根據程序邊界和可靠性要求另行選擇。

## 參考資料

- 國內：[JavaGuide：Java 併發常見面試題（上）](https://javaguide.cn/java/concurrent/java-concurrent-questions-01.html)：採用 sleep 與 wait 的用途、監視器關聯等說明，解釋暫停執行與等待其他執行緒改變條件之間的區別。
- 國內：[JavaGuide：ArrayBlockingQueue 原始碼分析](https://javaguide.cn/java/collection/arrayblockingqueue-source-code.html)：採用非空、非滿兩個條件及 put/take 的生產者—消費者流程，說明佇列怎樣組合資料傳遞、互斥和等待通知。
- 國內：[小林 coding：多執行緒衝突了怎麼辦？](https://xiaolincoding.com/os/4_process/multithread_sync.html)：採用同步與互斥的區分、緩衝區生產消費的分析，解釋執行緒協作為什麼同時需要保護資料和協調先後。
- 國外：[Java SE 25：Object](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Object.html)：核對 wait 釋放與重獲監視器、notify 的競爭規則以及虛假喚醒，說明條件迴圈和持鎖要求的原因。
- 國外：[Java SE 25：BlockingQueue](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/BlockingQueue.html)：核對阻塞、立即返回和超時方法的區別，以及元素交接的 happens-before 保證，說明有界佇列能解決什麼、仍需業務處理什麼。

---

## [Q-3417] synchronized 的鎖升級如何工作？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3417
- **考點聚焦**：版本相關的快速路徑與膨脹。按JDK版本講無競爭快速路徑、競爭後的自旋或監視器膨脹；偏向鎖是歷史最佳化，不能套所有版本，也不把狀態轉換說成固定不可逆流水線。

## 核心回答

在 HotSpot 裡，**鎖升級通常指物件從輕量加鎖路徑轉為使用 `ObjectMonitor`，也叫鎖膨脹**。沒有競爭時，可以透過物件頭的鎖標誌快速搶鎖。競爭下若走不了快速路徑，虛擬機器可能短暫重試，再進入監視器路徑。監視器負責持有者、重入和等待管理。進入監視器路徑後仍會嘗試獲取鎖，只有需要等待時才掛起競爭執行緒。

回答時要帶上版本。早期 HotSpot 有偏向鎖和舊式棧鎖。偏向鎖從 JDK 15 起預設關閉。JDK 21 引入新的輕量級實現，JDK 23 才把它設為預設。新實現會在物件頭切換鎖標誌，並線上程的鎖棧中記錄物件。無論走哪條實現路徑，`synchronized` 都在保護同一把物件鎖，互斥、重入和可見性語義保持一致。

## 兩個執行緒怎樣走到膨脹？

以採用現代輕量級鎖的 HotSpot 為例。執行緒 A 進入 `synchronized (lock)` 時，如果物件未鎖定，就嘗試用 CAS 切換物件頭的鎖標誌。成功後把物件記錄線上程的鎖棧中。

執行緒 B 也來拿這把鎖。如果 A 已經退出，B 有機會直接走快速路徑。若快速路徑不能完成，HotSpot 可以走慢路徑，將物件關聯到 `ObjectMonitor` 並繼續嘗試獲取鎖。A 仍是持有者，B 得等它釋放後才能進入。不同配置的重試位置會有差異。例如 OpenJDK 25 在啟用 `ObjectMonitorTable` 時，有一段可在膨脹前嘗試的自旋。不能用一次 CAS 失敗推斷執行緒一定已經阻塞。

膨脹後，監視器需要處理兩種等待。**拿不到鎖的執行緒等著進入；呼叫 `wait()` 的執行緒先釋放鎖，再等待條件通知或超時，返回前還要重新拿鎖。** 因此，即使沒有第二個執行緒爭搶，持鎖執行緒呼叫 `wait()` 也可以觸發膨脹。

## 舊式棧鎖和現代輕量級鎖差在哪？

| 實現                                        | 無競爭時怎樣記錄持有關係                       |
| ------------------------------------------- | ---------------------------------------------- |
| 舊式棧鎖，例如早期 HotSpot 在未使用偏向鎖時 | 線上程棧幀裡建立鎖記錄，物件頭可以指向這條記錄 |
| JDK 23 起預設的新輕量級鎖                   | 物件頭記錄鎖標誌，持有執行緒在自己的鎖棧記錄物件 |

更早的偏向鎖是為了降低同一執行緒反覆進入的開銷。面試官若沿用「偏向鎖、輕量級鎖、重量級鎖」的問法，可以先交代這段歷史，再按當前實現講一次加鎖和一次競爭。

## 常見追問

**膨脹之後會每次解鎖立即縮回去嗎？** 不會。退出同步區只是釋放當次持有，虛擬機器可以在監視器滿足空閒和安全回收條件後另行收縮。在收縮之前，下一次同步仍可能複用已膨脹的監視器。

**JDK 24 的虛擬執行緒改進意味著持鎖也能並行進入嗎？** 持同一把鎖的臨界區仍然互斥。JEP 491 改進的是排程：虛擬執行緒等待監視器或在同步區內執行可解除安裝的阻塞操作時，通常可以釋放承載它的平臺執行緒，讓平臺執行緒承載其他任務。

## 參考資料

- 國內：[美團技術團隊：不可不說的 Java“鎖”事](https://tech.meituan.com/2018/11/15/java-lock.html)：用其 JDK 8 示例交代偏向鎖的設計動機和舊 HotSpot 的物件頭。
- 國內：[JavaGuide：Java 鎖詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/java-lock.md)：用於區分監視器同步語義與 HotSpot 最佳化，並複核偏向鎖預設關閉及虛擬執行緒的版本邊界。
- 國內：[魚皮程式設計導航：Java 的 synchronized 是怎麼實現的？](https://github.com/liyupi/codefather/blob/24587506abdee3f4257a873fed8e18163d925670/%E9%AB%98%E9%A2%91%E9%9D%A2%E8%AF%95%E9%A2%98/26%20%E5%B1%8A%E6%98%A5%E6%8B%9B%20Java%20%E7%83%AD%E9%A2%98/Java%20%E7%9A%84%20synchronized%20%E6%98%AF%E6%80%8E%E4%B9%88%E5%AE%9E%E7%8E%B0%E7%9A%84%EF%BC%9F.md)：取其舊式鎖記錄的描述，與新輕量級實現對照。
- 國內：[程式設計師小假：Java synchronized 實現原理之鎖升級與 ObjectMonitor 機制](https://developer.aliyun.com/article/1656898)：參考持有者、鎖競爭和條件等待的分工，區分進入同步區與主動呼叫 wait。
- 國外：[Oracle：JDK 23 Release Notes](https://www.oracle.com/java/technologies/javase/23-relnote-issues.html)：核對新機制在 JDK 21 引入和 JDK 23 切為預設的時間。
- 國外：[OpenJDK 25：lightweightSynchronizer.cpp](https://github.com/openjdk/jdk/blob/jdk-25%2B36/src/hotspot/share/runtime/lightweightSynchronizer.cpp)：核對 CAS、執行緒鎖棧、特定配置下的自旋、進入監視器和收縮後的回退。
- 國外：[OpenJDK：JEP 491](https://openjdk.org/jeps/491)：用於說明 JDK 24 的虛擬執行緒解除安裝機制為何改進排程，同時保持監視器互斥。

---

## [Q-2006] 雙棧佇列如何實現多執行緒安全？

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2006
- **考點聚焦**：雙棧搬運與佇列操作互斥。用同一把鎖保護入隊、出隊及輸入棧到輸出棧的搬運，確保另一個執行緒看不到搬運中間狀態；空佇列時按契約等待或返回。

## 核心回答

給整個雙棧佇列使用同一把互斥鎖，保護入隊、檢視和出隊，並把“判斷輸出棧為空、搬運輸入棧、彈出結果”放在一次持鎖操作裡。這樣其他執行緒看不到搬運了一半的狀態，佇列操作可以按各次持鎖的先後理解為順序發生。

僅把兩個棧換成執行緒安全容器，或者給兩個棧分別加鎖，都不足以保護跨棧的不變式。`empty()` 的返回值也只是呼叫時的快照，不能保證下一次 `pop()` 一定成功。

## Python 實現

以下介面在空佇列時立即拋錯，不是阻塞佇列。即使執行在帶 `GIL` 的直譯器中，也明確使用鎖，不依賴多條操作碰巧不會被切換。

```python
from threading import Lock

class SafeTwoStackQueue:
    def __init__(self):
        self.inbox, self.outbox = [], []
        self.lock = Lock()

    def push(self, value):
        with self.lock:
            self.inbox.append(value)

    def pop(self):
        with self.lock:
            if not self.outbox:
                while self.inbox:
                    self.outbox.append(self.inbox.pop())
            if not self.outbox:
                raise IndexError("empty queue")
            return self.outbox.pop()

    def peek(self):
        with self.lock:
            if not self.outbox:
                while self.inbox:
                    self.outbox.append(self.inbox.pop())
            if not self.outbox:
                raise IndexError("empty queue")
            return self.outbox[-1]

    def empty(self):
        with self.lock:
            return not self.inbox and not self.outbox
```

## 鎖究竟保護什麼

假設輸出棧為空，執行緒甲開始從輸入棧搬運；若執行緒乙此時直接彈輸出棧，可能拿到最新元素而不是最早元素。因此搬運不是可以任意穿插的若干獨立棧操作，而是佇列出隊的一部分。

`peek()` 與 `pop()` 一樣，在輸出棧為空時先把輸入棧整體搬到輸出棧，再檢視輸出棧頂；整個過程都在同一把鎖內，不透過輸入棧的底部索引繞過棧抽象。使用者提供的耗時業務處理放在佇列取值以後執行，不能佔著佇列鎖執行。

`pop()` 或 `peek()` 觸發的單次搬運可能持鎖 O(n)，所以其他執行緒可能等待較久。若題目繼續要求空佇列等待，可在相同鎖上增加條件變數，使用 `while` 檢查非空條件；若沒有雙棧這個實現約束，通常直接選成熟併發佇列。

## 參考資料

- 國內：[JavaGuide：線性資料結構](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/cs-basics/data-structure/linear-data-structure.md)：採用棧與佇列的先後順序約束，說明單個棧操作不等於整個佇列操作。
- 國內：[JavaGuide：集合常見問題（上）](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/collection/java-collection-questions-01.md)：對照佇列在空時拋錯或返回特殊值的兩類介面，明確示例的空佇列行為，並與多執行緒快照查詢區分。
- 國內：[JavaGuide：ArrayBlockingQueue原始碼分析](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/collection/arrayblockingqueue-source-code.md)：借鑑同一把鎖保護佇列狀態和複合操作的方式；條件等待用於正文的阻塞擴充套件，示例本身仍採用空佇列立即拋錯的介面。
- 國內：[JavaGuide：併發常見問題（中）](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/java-concurrent-questions-02.md)：採用複合操作需要互斥與不能僅靠可見性的區分，界定臨界區。
- 國外：[Python：threading](https://docs.python.org/3/library/threading.html)：核對 `Lock` 保護複合佇列操作的互斥與上下文管理；`Condition` 的等待語義僅用於正文的可選阻塞擴充套件。
- 國外：[Python：queue](https://docs.python.org/3/library/queue.html)：核對空佇列介面和狀態查詢只是瞬時快照的約束，解釋先檢查非空再出隊為何仍存在競態。

---

## [Q-3963] ReentrantLock 的公平鎖與非公平鎖有什麼區別，分別如何實現？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3963
- **考點聚焦**：排隊先後與搶佔吞吐。公平獲取通常先看是否已有排隊者，非公平可直接競爭，提高吞吐但可能飢餓；重入與某些tryLock行為另按實際實現說明。

## 核心回答

**差別在於鎖空出來時，新來的執行緒是否要給已經排隊的執行緒讓位。** `new ReentrantLock(true)` 在競爭時優先給等待已久的執行緒。預設的非公平鎖允許新來的執行緒直接競爭，先搶到就先執行。這能減少剛釋放就要等另一個執行緒被排程的成本，高競爭下往往有利於吞吐，但單個執行緒的等待可能更長。公平設定約束的是獲取鎖的策略，執行緒何時被作業系統排程仍取決於執行環境。

## 在 OpenJDK 21 裡怎樣實現？

兩者都使用 AQS 的同步狀態和等待佇列。`state == 0` 表示空閒，競爭成功的執行緒記錄為持有者，`state` 記錄它的持有次數。

| 獲取過程                  | 公平模式                                                                                                                 | 非公平模式                                                                          |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| `lock()` 首次嘗試         | 空閒時用 `hasQueuedThreads()` 看是否已有等待者。佇列無等待者才嘗試以 CAS 將 `state` 改為 1。                             | 先直接嘗試 CAS 把 `state` 從 0 改為 1，佇列裡有人時新執行緒也可能成功。               |
| 首次嘗試失敗後的 AQS 路徑 | 後續 `tryAcquire()` 會檢查 `hasQueuedPredecessors()`。當前執行緒前面有等待者時讓它先拿，隊首等待者或佇列為空時才嘗試 CAS。 | 後續 `tryAcquire()` 在鎖空閒時直接競爭。競爭失敗仍可進入 AQS 佇列，等待喚醒後重試。 |

當前持有者可以直接重入，計數加一，即使此時已經有其他執行緒排隊。每次 `unlock()` 讓計數減一，歸零時清除持有者並由 AQS 通知後繼等待者。通知使等待者有機會重試，還要進行獲取判斷。非公平模式下，新到的執行緒可能在這之前贏得 CAS。

## 公平鎖的 tryLock() 會排隊嗎？

無參 `tryLock()` 隻立即嘗試一次。即使鎖配置了公平策略，只要鎖空閒，它也可以直接競爭，搶在等待者之前。帶超時的 `tryLock(timeout, unit)` 遵守公平設定。需要立即返回又想保留公平順序時，可用 `tryLock(0, TimeUnit.NANOSECONDS)`，這個過載還會檢查中斷。

在 OpenJDK 21 下，先持鎖並確認執行緒 A、B 依次進入公平鎖的佇列，然後釋放，由 A 先獲取、B 後獲取。另讓持鎖執行緒一釋放就立即再次嘗試，曾觀察到無參 `tryLock()` 搶在已排隊執行緒之前成功。改用公平鎖的零超時形式時，已排隊執行緒優先得到鎖。

## 參考資料

- 國內：[美團技術團隊：不可不說的 Java 鎖事](https://tech.meituan.com/2018/11/15/java-lock.html)：採用從公平鎖和非公平鎖的競爭差異說明選型。
- 國內：[美團技術團隊：從 ReentrantLock 的實現看 AQS](https://tech.meituan.com/2019/12/05/AQS.html)：採用共用同步狀態、排隊、計數歸零後喚醒的主線。
- 國內：[java_u013526789：JDK 17 ReentrantLock 原始碼解讀](https://gitcode.csdn.net/69b8f18e54b52172bc620037.html)：參考首次快速嘗試與後續獲取路徑的拆分，正文按 JDK 21 核對。
- 國內：[火山引擎開發者社群：AQS 原始碼分析之 ReentrantLock](https://developer.volcengine.com/articles/7382275439177236517)：參考把無參 `tryLock()` 和普通加鎖放在不同路徑解釋。
- 國外：[Java SE 21：ReentrantLock](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/ReentrantLock.html)：核對公平承諾、無參及有時限過載和中斷行為。
- 國外：[OpenJDK 21u：ReentrantLock 原始碼](https://github.com/openjdk/jdk21u/blob/master/src/java.base/share/classes/java/util/concurrent/locks/ReentrantLock.java)：核對兩個同步器的首次嘗試、後續獲取與重入釋放。
- 國外：[Java SE 21：AbstractQueuedSynchronizer](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/AbstractQueuedSynchronizer.html)：核對排隊前驅查詢、等待和釋放通知的介面邊界。

---

## [Q-0815] CAS 的原理是什麼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0815
- **考點聚焦**：比較交換與重試代價。CAS 比預期值相等才原子寫，失敗重讀重試，注意 ABA 和自旋成本。

## 核心回答

**`CAS`（`Compare-And-Swap`，比較並交換）是一種原子條件更新操作**：對某個儲存位置，只有當前值等於預期值時，才寫入新值；不相等則更新失敗。比較和寫入作為一個不可分割的操作完成，不能用普通的“先判斷，再賦值”代替。

在 `Java` 中，可以透過 `AtomicInteger.compareAndSet(expected, update)` 等原子類方法使用它，也可以透過 `VarHandle` 表達相應的原子訪問語義。`JVM` 根據平臺把操作實現為處理器支援的原子指令或等價機制，具體實現不由 `Java` 規範限定為某一種彙編指令。

`CAS` 常用於樂觀併發更新：先讀舊值並計算新值，再嘗試提交；衝突時重新讀取、重新計算，或者選擇返回失敗。**`CAS` 本身不等於自旋，也不等於自旋鎖**，重試迴圈和鎖的持有規則是上層演算法設計。

## 兩個執行緒同時加一會怎樣？

假設計數器為 0，兩個執行緒都讀到 0，都想提交 `0 → 1`。

第一個執行緒成功後，計數器變為 1。第二個執行緒仍以 0 為預期值，`CAS` 就失敗，不會直接覆蓋第一個執行緒的結果；它若要完成加一，應重新讀取 1，再嘗試 `1 → 2`。

這消除了普通自增中“兩個執行緒都讀到 0，最後只寫成 1”的丟失更新。僅把變數宣告為 `volatile`，並不能把讀取、計算、寫入這幾個步驟合成原子操作。

`Java` 的 `AtomicInteger` 已提供 `incrementAndGet()` 等方法，通常直接使用成熟 API。不能因為看到某版原始碼裡有迴圈，就斷言每個平臺上的實際機器碼都採用同一個迴圈實現。

## CAS 有哪些限制？

- **競爭激烈時重試成本高**：大量執行緒反覆失敗，會消耗 CPU 並爭用同一快取行。某個執行緒可能長期失敗，`CAS` 不自動提供公平性；需要結合競爭程度，考慮退避、減少共享熱點或使用鎖等方案。
- **不能自動維護多個獨立變數的不變數**：賬戶餘額和凍結金額分別做 `CAS`，並不能讓兩次更新一起成功或一起失敗。可以用鎖保護整個操作，或把相關狀態放進不可變物件，再透過同一個原子引用整體替換；後者也要求所有更新遵守同一套協議，不能繼續隨意修改物件內部欄位。
- **只能比較當前狀態，不能直接識別修改歷史**：值經歷 `A → B → A` 後，再用 A 作預期值仍可能成功，這就是 `ABA` 問題。

## ABA 為什麼有時會破壞正確性？

如果業務只關心“當前數值是否為 A”，中間變過又變回來未必有害；但如果演算法還假設“期間沒有發生過變化”，`CAS` 就無法獨自證明這一點。例如一個引用重新指回舊節點時，節點關聯狀態可能已經改變，舊執行緒依據早先讀到的關係繼續更新，就可能出錯。

需要識別歷史變化時，可以把**引用和版本標記作為一份狀態共同檢查、共同更新**。`Java` 的 `AtomicStampedReference` 就提供這種能力：它的 `compareAndSet` 接收預期引用、新引用、預期標記和新標記，只有引用身份和標記都匹配才原子更新兩者。

標記需要隨相關變更正確推進，並考慮複用或迴繞範圍。只加一個從不變化、或很快重複的版本欄位，不能自動消除 `ABA`。讀取引用與標記時，也應取得同一次狀態快照，避免把兩個不同時刻的值拼在一起。

## 常見追問

**`CAS` 成功是否就表示整個業務執行緒安全？** 只表示這次原子狀態轉換成立。其他共享物件、跨欄位約束和後續外部操作，仍需要各自的正確性設計。

**重試計算裡可以發簡訊、扣外部款嗎？** 不應把不可重複的副作用放入可能反覆執行的計算中。例如 `updateAndGet` 的更新函式可能因競爭被重新呼叫，應保持無副作用；本地 `CAS` 成功也不能和遠端呼叫組成一個原子事務。

**所有 `CAS` 方法的記憶體語義都一樣嗎？** 不一樣。本文以強 `compareAndSet` 為例；弱 `CAS` 還可能有偽失敗，不同 `Plain`、`Acquire`、`Release` 等方法也有各自的可見性與順序約定，應按所選 API 判斷。

## 參考資料

- 國內：[JavaGuide：CAS詳解](https://javaguide.cn/java/concurrent/cas.html)：原子類、比較更新和常見問題部分用於解釋 CAS 的呼叫鏈、ABA 與競爭重試成本，並區分舊版本原始碼和平臺實際實現。
- 國內：[沉默王二：一文徹底搞清楚Java實現CAS的原理](https://javabetter.cn/thread/cas.html)：預期值與新值的例子，以及版本標記和多個狀態的討論，用於說明失敗後為什麼要重新讀取，以及原子更新的邊界。
- 國內：[陳皓：無鎖佇列的實現](https://coolshell.cn/articles/8239.html)：借鑑開頭對 CAS 原語及兩種返回形式的說明，區分正文中的原子條件更新和普通判斷賦值虛擬碼。
- 國外：[Java SE 25：AtomicInteger](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/atomic/AtomicInteger.html)：`compareAndSet`、弱 CAS 和函式式更新方法的約定，用於核對失敗語義、記憶體訪問差異，以及重試函式應無副作用的要求。
- 國外：[Java SE 25：AtomicStampedReference](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/atomic/AtomicStampedReference.html)：引用與標記的配對讀取、四個 CAS 引數和原子更新條件，用於解釋帶版本狀態怎樣識別 ABA 風險。

---

## [Q-0801] JDK 8 ConcurrentHashMap 如何保證執行緒安全？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0801
- **考點聚焦**：CAS、桶鎖與協作擴容。JDK8 以可見性訪問、CAS 與桶級 synchronized 管併發，擴容用轉發節點和協作遷移；不是舊版分段鎖。
- **別名關鍵詞**：Q-1423

## 核心回答

`JDK` 8 的 `ConcurrentHashMap` 使用**具有記憶體可見性保證的訪問、`CAS` 和桶級 `synchronized`**共同保證容器的併發安全，並透過轉發節點與協作遷移處理擴容。以下實現細節以 `OpenJDK` 8u412 為例。

它的主體是 `Node` 陣列，衝突桶可採用連結串列或樹結構，已經不再用 `JDK` 7 的 `Segment` 陣列作為併發控制主體：

1. **初始化與空桶插入用 `CAS` 競爭。** 同一個空桶只有一個執行緒能成功釋出節點，失敗者重新檢查狀態。
2. **非空桶的普通更新在桶內同步。** 鎖住桶首節點並複查後，修改連結串列或樹；不同桶的更新通常可以並行。
3. **讀取依賴安全釋出和可見性。** 桶位使用具有 `volatile` 語義的訪問，節點的值、後繼指標為 `volatile`，普通 `get` 不獲取寫入使用的桶監視器鎖。
4. **擴容有專門的併發協議。** 執行緒分段領取遷移任務，已遷移的舊桶放置轉發節點，查詢轉向新表，遇到遷移的更新執行緒可協助擴容。

因此，它既不是“一把鎖鎖整張表”，也不是“全部操作無鎖”。這些保證主要面向容器操作；多個呼叫組成的業務流程仍需明確原子範圍。

## put 為什麼需要 CAS 和桶鎖兩種路徑

表還未初始化時，透過 `sizeCtl` 的 `CAS` 協調由一個執行緒完成初始化，其他執行緒重試。桶為空時直接嘗試 `CAS` 放入新節點，避免兩個執行緒都認為桶為空後互相覆蓋。

桶非空時，普通 `put` 會在當前桶首節點上進入 `synchronized`；**進入後還要確認陣列該位置仍是這個節點**，因為等待鎖期間可能發生遷移或其他結構變化。只有狀態仍匹配，才更新已有鍵的值、追加連結串列節點或執行樹桶更新；否則重新檢查。

鎖粒度是桶而不是鍵：兩個不同鍵如果落在同一個桶，仍可能競爭。樹化可以改善長衝突鏈的查詢，但不是執行緒安全的來源，也不會消除熱點桶的競爭。

## get 為什麼通常不需要桶鎖

不能只說“`table` 是 `volatile`，所以安全”。陣列引用為 `volatile`，並不會自動讓每個陣列元素也變為 `volatile`；`JDK` 8 還透過 `tabAt` 等方法以 `volatile` 語義讀寫桶位，配合節點的 `final`、`volatile` 欄位完成釋出和讀取。

普通查詢定位桶後，檢查首節點、遍歷連結串列，或者交給特殊節點查詢。遇到 `ForwardingNode` 會沿它找到新表；樹桶由 `TreeBin` 管理，在樹結構調整時還有額外的讀寫協調，必要時沿連結串列查詢，不能一概概括成“`get` 只讀幾個 `volatile` 欄位”。

API 保證某鍵的更新與讀取到該更新值的查詢之間存在 `happens-before` 關係。但與更新重疊的查詢不代表能看到業務期望的未來結果，多次查詢也不會組成全錶快照。

## 擴容時怎樣保持可訪問

擴容不是把所有執行緒停下來後整體搬表。遷移執行緒透過 `CAS` 領取舊錶的一段桶位；遷移非空桶時使用該桶的同步保護，將資料放到新表相應位置，隨後在舊桶釋出 `ForwardingNode`，表示該桶已遷移。

讀請求據此轉向新表，更新請求可以幫助遷移並繼續查詢。分散計數則透過 `baseCount` 與 `counterCells` 減少所有執行緒爭搶同一計數器的壓力。這些機制協調的是擴容與統計，不提供整個 `Map` 的事務隔離；併發更新期間的 `size` 等聚合結果可能反映暫時狀態。

## 追問：為什麼安全容器仍會丟一次業務更新

兩個執行緒先 `get` 到同一計數值，再分別加一、`put` 回去，單次呼叫都安全，組合仍可能相互覆蓋。單鍵條件更新可按需求使用 `putIfAbsent`、`compute`、`merge` 等原子方法；長計算、遠端呼叫以及多個鍵之間的約束，還需要單獨設計。`Map` 中儲存可變物件，也不會自動保護物件內部的併發修改。

## 參考資料

- 國內：[JavaGuide：ConcurrentHashMap 原始碼分析](https://javaguide.cn/java/collection/concurrent-hash-map-source-code.html)：用於串聯 JDK 8 的初始化、put、get 和分散計數，解釋各機制分別保護哪一步。
- 國內：[JavaGuide：Java 集合常見面試題（下）](https://javaguide.cn/java/collection/java-collection-questions-02.html)：用於對比 Segment 與桶級同步，並說明單次操作和業務複合操作的區別。
- 國內：[pdai：ConcurrentHashMap 詳解](https://pdai.tech/md/java/thread/java-thread-x-juc-collection-ConcurrentHashMap.html)：用於解釋遷移任務分配、轉發節點與查詢新表的銜接，補充擴容期間的處理過程。
- 國外：[Oracle：ConcurrentHashMap，Java SE 8](https://docs.oracle.com/javase/8/docs/api/java/util/concurrent/ConcurrentHashMap.html)：用於核對讀取與更新的可見性約定、非快照遍歷及併發統計的邊界。
- 國外：[Oracle：java.util.concurrent 包，Java SE 8](https://docs.oracle.com/javase/8/docs/api/java/util/concurrent/package-summary.html)：用於說明併發容器的操作語義與記憶體一致性，解釋安全交接物件和單一全域性鎖的區別。

---

## [Q-0072] GIL 為什麼存在？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0072
- **考點聚焦**：直譯器併發保護與效能代價。GIL 簡化 CPython 物件與引用計數的併發保護；代價是傳統構建中 CPU 密集 Python 執行緒難以多核並行。

## 核心回答

**`GIL` 是 `CPython` 為保護直譯器內部共享狀態而採用的一把互斥鎖，是實現上的取捨，不是 `Python` 語言規定所有直譯器都必須有的機制。**

在 `CPython` 預設啟用 `GIL` 的構建中，同一直譯器內的執行緒，執行 `Python` 位元組碼、訪問 `Python` 物件時通常需要持有 `GIL`，因此這些執行緒不能同時在多個核上執行這部分程式碼。

它的主要作用是讓物件引用計數、容器內部結構等操作得到協調，簡化直譯器和 C 擴充套件訪問 `Python` 物件時的同步約定。代價是限制同一直譯器中純 `Python` 計算任務的執行緒並行能力。但執行緒仍是真正的作業系統執行緒，多執行緒並沒有消失。

## 為什麼需要這把鎖，為什麼不直接刪掉？

`CPython` 的傳統物件實現依賴許多共享狀態。例如兩個執行緒同時增加同一物件的引用計數，如果沒有恰當同步，兩次增加可能只留下了一次的結果，進而破壞物件生命週期的判斷。容器也要維護長度、元素和引用等內部關係。

`GIL` 用較粗的互斥範圍，避免每處訪問都獨立處理這些競爭，也讓 C 擴充套件可以遵循“持有 `GIL` 後操作 `Python` 物件”的約定。這降低了實現複雜度，但沒有讓平行計算的需求消失。

因此，**去掉 `GIL` 不等於刪除一次加鎖呼叫**，還必須重新處理引用計數、記憶體回收、容器同步和擴充套件相容性，並評估單執行緒開銷與多執行緒擴充套件能力。自由執行緒 `CPython` 正是透過調整這些機制來支援沒有 `GIL` 的執行，而不是取消所有同步。

## GIL 對實際任務有什麼影響？

- **主要執行 `Python` 程式碼的 CPU 密集任務**：例如多個執行緒分別做大量整數運算，通常不能靠增加執行緒數讓同一直譯器充分利用多核，還可能增加排程與競爭成本。任務可拆分時，可以考慮多程序，同時承擔啟動、通訊和資料傳輸成本。
- **主要等待 I/O 的任務**：例如併發等待多個網路響應，常見阻塞 I/O 路徑會釋放 `GIL`，讓其他執行緒繼續執行，因此多執行緒仍可能提高吞吐。效果取決於真正的耗時位置和併發上限。
- **原生擴充套件中的計算**：擴充套件可以在不訪問 `Python` 物件的計算區間釋放 `GIL`，所以不能把“同一直譯器的 `Python` 位元組碼受限”擴充套件成“所有 C 擴充套件計算都只能使用一個核”。是否釋放，要看具體實現。

這些是選型依據，不是固定的效能保證。非同步 I/O 也可以組織大量等待任務，但不會自動把 CPU 密集的 `Python` 程式碼變成多核平行計算。

## 有 GIL，業務程式碼還需要鎖嗎？

需要。`GIL` 主要保護直譯器內部的相應操作，**不保證一整段業務流程原子執行**。

例如“檢查庫存是否足夠→扣減庫存→記錄結果”包含多次操作，執行緒可能在這些操作之間切換，函式呼叫中也可能發生 I/O 或釋放 `GIL`。需要按共享狀態的業務約束使用鎖、佇列或其他協調機制，不能因為某次簡單計數實驗恰好沒出錯，就認定業務不會競爭。

## 現在的 CPython 仍然一定有 GIL 嗎？

不是。`CPython` 3.13 引入了實驗性的自由執行緒構建，3.14 起進入正式支援但仍可選的階段；當前 3.15 文件也區分預設啟用 `GIL` 的構建與自由執行緒構建。

自由執行緒構建在關閉 `GIL` 時，允許多個執行緒並行執行 `Python` 程式碼，但不保證所有程式自動加速。還要確認執行的是哪種構建、執行時是否啟用 `GIL`、依賴的擴充套件是否支援自由執行緒；匯入未宣告支援的擴充套件時，`GIL` 可能被重新啟用。沒有 `GIL` 之後，業務共享資料同樣需要正確同步。

## 參考資料

- 國內：[廖雪峰：多執行緒](https://liaoxuefeng.com/books/python/process-thread/thread/index.html)：採用執行緒共享狀態和鎖的解釋，說明為什麼業務流程仍需同步；其中 GIL 的舊式排程描述不代表當前 CPython。
- 國內：[駱昊：Python 中的併發程式設計之一](https://github.com/jackfrued/Python-100-Days/blob/44b2575bf42a02d0a38d9dada3f60335c95c5ec2/Day61-65/63.Python中的并发编程-1.md)：採用執行緒、程序和 GIL 限制的對比，說明“存在多個執行緒”和“Python 計算能多核並行”是不同問題。
- 國內：[駱昊：Python 中的併發程式設計之二](https://github.com/jackfrued/Python-100-Days/blob/44b2575bf42a02d0a38d9dada3f60335c95c5ec2/Day61-65/63.Python中的并发编程-2.md)：採用計算任務拆分與多程序的討論，解釋在啟用 GIL 的常見場景中，為什麼多程序是可考慮的方案，以及它對任務劃分的要求。
- 國外：[Python：Thread states and the global interpreter lock](https://docs.python.org/3/c-api/threads.html)：採用引用計數競爭、持鎖訪問 Python 物件和釋放 GIL 的規定，解釋 GIL 保護的內容及 I/O、原生計算的邊界。
- 國外：[Python：Python support for free threading](https://docs.python.org/3/howto/free-threading-python.html)：採用構建方式、執行狀態、擴充套件相容性與執行緒安全說明，解釋當前 CPython 的可選自由執行緒支援，以及為什麼關閉 GIL 仍需要同步。

---

## [Q-0816] synchronized 的原理是什麼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0816
- **考點聚焦**：物件監視器與同步可見性。獲取物件 monitor 後進同步區，退出釋放並建立可見性，同執行緒可重入。

## 核心回答

`synchronized` 透過**物件的監視器，也就是 monitor，實現互斥與執行緒間可見性**。執行緒先獲得指定物件的監視器，再執行同步區域；其他執行緒要獲取同一監視器，需等待它可用。同一執行緒可以重複進入，所以它是可重入的。

它在位元組碼中有兩種主要表達：同步程式碼塊使用 `monitorenter`、`monitorexit`；同步方法使用 `ACC_SYNCHRONIZED` 標誌，由 `JVM` 在方法呼叫和退出時完成監視器的進入與釋放。正常返回和異常退出都要正確釋放持有的同步層次。

記憶體語義上，對同一監視器的解鎖 `happens-before` 後續加鎖，因而按同一鎖協議訪問共享狀態的執行緒可以看到之前的相關修改。具體如何採用輕量鎖、競爭等待等最佳化，是 `JVM` 實現和版本的事情，不能把舊 `HotSpot` 的固定“鎖升級四階段”當成 `Java` 語義。

## 先確定鎖的是哪個物件

- 例項同步方法鎖的是接收呼叫的 `this` 物件。
- 靜態同步方法鎖的是定義該方法的類所對應的 `Class` 物件。
- 同步程式碼塊鎖的是括號中表示式得到的物件。

例如，同一個庫存物件的“檢查並扣減”和“讀取剩餘庫存”都採用這把鎖，才能形成完整的保護；若各自建立一個新鎖物件，就無法互斥。兩個不同例項上的例項同步方法也不因方法名相同而互斥，例項鎖與 `Class` 鎖通常同樣是不同的鎖。

鎖不會讓物件的全部訪問自動變安全。其他程式碼繞過這把鎖直接修改庫存，或使用另一把鎖，仍會破壞保護條件。

## 可重入與異常退出怎樣工作

可以從語義上理解為記錄持有者和重入層次：首次獲得鎖進入一層；同一執行緒再次進入同一物件的同步區域，再增加一層；每退出一層匹配一次釋放，全部退出後其他執行緒才可獲得。

因此，一個例項同步方法呼叫同一物件的另一個例項同步方法，不會因為自己已經持鎖而阻塞。但執行緒先持有 A 再等 B，另一個執行緒先持有 B 再等 A，仍可能死鎖，可重入並不消除多把鎖之間的迴圈等待。

異常離開同步程式碼塊時，編譯器生成的異常處理路徑保證釋放；同步方法由 `JVM` 按同步方法的呼叫約定退出監視器。**釋放鎖不代表業務修改回滾**，如果異常前已經把共享物件改到不完整狀態，仍需在業務邏輯中維護不變數。

## 為什麼不只是“同一時刻一個執行緒執行”

互斥保護的是整個臨界區裡的操作，例如把檢查庫存和減少庫存放在同一保護範圍，避免兩個執行緒都基於舊值行動。可見性則保證前一持有者釋放鎖前的相關寫入，對後續獲得同一鎖的執行緒可見。

這允許 `JVM` 和處理器在保持規定語義的前提下最佳化執行，不意味著同步區域內的每條指令都禁止重排，也不必解釋成“每次把整個 CPU 快取刷回記憶體”。讀取方若完全繞過同步，不能僅憑寫入方使用 `synchronized` 就推匯出同樣保證。

## 追問：wait、notify 和鎖最佳化有什麼關係

`wait`、`notify`、`notifyAll` 都與目標物件的監視器和等待集相關，需要當前執行緒已經持有該監視器。`wait` 等待時釋放目標物件的監視器，恢復執行前重新獲取；`notify` 只是使等待執行緒有機會恢復，不會立即交出鎖，醒來後還應迴圈檢查條件。`sleep` 則不會因此釋放已經持有的監視器。

在實現層面，低競爭時可以用較短的獲取路徑，競爭激烈時需要更完整的監視器與等待管理；`JIT` 還可能在滿足條件時進行鎖消除、鎖粗化等最佳化。歷史資料中的偏向鎖和棧鎖記錄要限定版本：偏向鎖自 `JDK` 15 起預設關閉，不能照搬為 `Java` 25 的常規執行階段，也不能斷言所有鎖都只會單向升級、永遠無法撤銷膨脹。

## 參考資料

- 國內：[JavaGuide：Java 併發常見面試題（中）](https://javaguide.cn/java/concurrent/java-concurrent-questions-02.html)：參考例項鎖、Class 鎖、程式碼塊指令與同步方法標誌的比較，解釋正文中不同 synchronized 寫法如何對應 monitor 同步。
- 國內：[JavaGuide：Java 記憶體模型](https://javaguide.cn/java/concurrent/jmm.html)：用於解釋互斥之外的可見性要求，以及沒有統一同步協議時為何仍存在資料競爭。
- 國內：[美團技術團隊：不可不說的 Java“鎖”事](https://tech.meituan.com/2018/11/15/java-lock.html)：用於說明同一執行緒重入同一把鎖，以及競爭下自旋和阻塞的不同成本；舊版物件頭與偏向鎖流程需結合 JDK 版本理解。
- 國外：[Java 語言規範第 17 章：Threads and Locks](https://docs.oracle.com/javase/specs/jls/se25/html/jls-17.html)：用於核對監視器互斥、重入、正常與異常退出、wait/notify 以及同一監視器的 happens-before 關係。
- 國外：[Java 虛擬機器規範：Synchronization，Java SE 25](https://docs.oracle.com/javase/specs/jvms/se25/html/jvms-2.html#jvms-2.11.10)：用於核對 ACC_SYNCHRONIZED、monitorenter 和 monitorexit 的分工，區分規定的同步語義與 JVM 內部最佳化。

---

## [Q-10856] Java 記憶體模型包含哪些概念，如何約束執行緒間可見性和有序性？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-10856
- **考點聚焦**：共享訪問與同步關係。結合讀寫和重排序說明 JMM 的可見性、有序性及原子性問題，用 happens-before 和同步操作解釋執行緒間互動。

## 核心回答

**Java 記憶體模型（JMM）規定多執行緒讀寫共享變數時，讀操作允許看到哪些寫入。** 編譯器和處理器可以重排操作，只要程式表現仍符合這些規則。判斷執行緒間能否看到一次寫入時，我會找寫和讀之間有沒有 `happens-before` 關係。

- **可見性**關心讀執行緒能看到哪一次寫。例如寫執行緒給結果賦值後，透過同步把結果交給讀執行緒。若還有其他執行緒修改同一變數，也要把這些寫入放進順序一起判斷。
- **有序性**關心操作在觀察結果上須滿足哪些先後約束。按程式順序寫了兩個欄位，另一個執行緒沒有透過同步讀取時，可能只看到其中一次寫入的結果。JMM 約束可觀察行為，編譯後的機器指令仍可以最佳化。
- **原子性**關心某個操作或一組操作是否能作為一個整體完成。庫存檢查和扣減即使各自都執行緒安全，兩個執行緒仍可能先後看見同一份庫存，都檢查成功。需要把檢查和扣減放到同一個同步操作裡。

## 怎樣建立 happens-before

同一執行緒中，動作按程式順序建立關係。執行緒之間，可以透過同步動作建立關係，例如釋放監視器鎖先行發生於隨後獲取**同一把鎖**，寫入 `volatile` 欄位先行發生於同步順序中隨後讀取**同一欄位**。呼叫 `Thread.start()` 先行發生於被啟動執行緒的動作，執行緒中的動作先行發生於其他執行緒確認它結束並從 `join()` 返回之後的動作。關係可以沿鏈傳遞。

下面用 `start()` 釋出輸入，再用 `join()` 取得結果。兩個欄位都是普通的 `int`。

```java
public class MemoryModelDemo {
    private static int input;
    private static int result;

    public static void main(String[] args) throws InterruptedException {
        input = 21;
        Thread worker = new Thread(() -> result = input * 2);
        worker.start();
        worker.join();
        System.out.println(result);
    }
}
```

輸出為 `42`。主執行緒寫 `input` → 呼叫 `start()` → 工作執行緒讀輸入並寫 `result` → 主執行緒 `join()` 返回後讀結果。這裡有兩段跨執行緒關係，加上各自執行緒內的程式順序，就能判斷讀到什麼。單純等一會兒再讀無法提供這樣的保證。

## 資料競爭和業務原子性

不同執行緒訪問同一共享變數，至少一次為寫，而且兩個衝突訪問之間沒有 `happens-before` 順序，就構成資料競爭。正確同步的程式可以按一種保持各執行緒程式順序的交錯執行來推理，這叫順序一致性。即使如此，業務上需要一次完成的多步操作仍要保護。例如多個執行緒扣同一份庫存時，負責判斷餘額和實際扣減的程式碼要使用同一把鎖並放在同一臨界區。

## 參考資料

- 國內：[美團技術：Java 記憶體訪問重排序的研究](https://tech.meituan.com/2014/09/23/java-memory-reordering.html)：正文采用從單執行緒表現推到多執行緒可觀察結果、區分重排序與可見性的解釋。
- 國內：[JavaGuide：JMM 詳解](https://raw.githubusercontent.com/Snailclimb/JavaGuide/main/docs/java/concurrent/jmm.md)：正文采用 Java 併發規則、指令最佳化與 happens-before 傳遞性的講解。
- 國內：[後青春期的 Keats：淺談 Java 多執行緒 JMM](https://www.cnblogs.com/keatsCoder/p/15821774.html)：正文采用 `start`、`join` 兩條執行緒生命週期規則，放進同一個任務交接示例。
- 國內：[Lenshood：Java 9 引入的 Memory Order](https://lenshood.github.io/2021/01/27/java-varhandle/)：正文采用單次讀寫和組合更新的區別，以及關聯 happens-before、資料競爭與順序一致性的分析。
- 國外：[Java SE 21 語言規範：Threads and Locks](https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html)：正文采用 §17.4.3–§17.4.5 的程式順序、同步關係、資料競爭和正確同步條件。
- 國外：[Manson 與 Goetz：JSR-133 FAQ](https://www.cs.umd.edu/~pugh/java/memoryModel/jsr-133-faq.html)：正文采用同步同時影響可見性、兩個執行緒需在同一監視器上配合的說明。
- 國外：[Shipilëv：Java Memory Model Pragmatics](https://shipilev.net/blog/2014/jmm-pragmatics/)：正文采用沿 happens-before 推導可觀察寫入並檢查其他競態寫的分析方法。

---

## [Q-1934] 任務自動重試機制如何實現，哪些情況會觸發？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1934
- **考點聚焦**：重試資格、時間與次數。暫態故障/租約過期可重試，狀態記次數/下次時間，退避抖動與截止，引數/許可權錯誤直接終止或修輸入。

## 核心回答

自動重試是把**可恢復的失敗重新排程執行**，同時約束重複執行和額外負載。常見觸發包括網路抖動、臨時超時、下游短暫不可用，以及執行例項宕機後任務租約到期；引數錯誤、許可權拒絕、業務條件不滿足通常直接失敗。

實現上先持久化任務狀態、嘗試次數和下次執行時間，再由工作執行緒領取任務。失敗後按錯誤型別決定重試或終止，重試採用帶上限的指數退避和隨機抖動；超過次數或總時間預算則進入失敗佇列或補償流程。整個過程透過任務 ID、業務唯一鍵和狀態條件更新保證冪等，不能把“多執行一次”當成“多產生一次業務效果”。

## 從任務狀態看實現

任務可經歷“待執行、執行中、等待重試、成功、最終失敗”。領取任務時用條件更新或鎖，寫入本次執行的 `owner`、`attempt` 和租約；只有領取成功者執行。失敗排程與狀態變更也要有可靠銜接，例如事務發件箱配合掃描補發，避免資料庫已標記等待重試卻沒有重新入隊。

佇列可以只攜帶任務 ID，具體輸入和進度放在資料庫。重投訊息到達時重新讀取狀態：已成功的任務返回已有結果；仍可執行的任務才嘗試領取。`Kafka` 的消費位點與業務資料庫不天然處於一個事務，先落業務結果再確認訊息可能產生重複，因此還需要業務冪等。

例項突然宕機時，不能依靠它自己捕獲異常。恢復掃描器發現執行中任務的租約過期，確認可以接管後重新排程。舊例項可能只是暫停而非死亡，恢復後仍會寫結果，所以結果提交還應校驗本次 `owner` 或遞增執行代次，重要外部寫入可結合接收端校驗的 fencing token。

## 重試策略與追問

- **呼叫超時為什麼不能直接再扣款？** 原呼叫可能已完成，只是響應丟失。重試沿用同一業務冪等號，並先查詢最終狀態；冪等記錄與業務寫入儘量在同一事務提交。
- **退避是否越長越好？** 太短會放大故障，太長會錯過任務時效。限制單次等待、最多嘗試次數和整個任務 `deadline`；收到明確的限流等待資訊時按協議處理。
- **工作流節點與佇列任務有何區別？** 節點級重試負責當前節點的短暫失敗；持久化檢查點負責流程恢復。恢復執行可能重跑帶副作用的節點，仍需相同的冪等邊界。
- **如何驗證策略？** 注入連線重置、超時、提交成功但響應丟失、例項退出等故障，核對最終業務效果、重試次數、租約接管和失敗告警，不能只看最終返回成功。

## 對應教程

- [24-LangGraph API：節點、邊與進階](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/24-LangGraphAPI%EF%BC%9A%E8%8A%82%E7%82%B9%E3%80%81%E8%BE%B9%E4%B8%8E%E8%BF%9B%E9%98%B6.md)：其中“錯誤處理與重試機制”區分時間策略和異常策略；任務持久化、租約接管與佇列銜接是本文進一步展開的工程設計。

## 參考資料

- 國內：[JavaGuide / Snailclimb：超時和重試機制詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/high-availability/timeout-and-retry.md)：超時預算和重試風暴兩節說明怎樣限制每次等待、總時長及重試負載。
- 國內：[JavaGuide / Snailclimb：介面冪等性設計詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/high-availability/idempotency.md)：冪等鍵和去重表的例子說明超時後重新投遞時，怎樣避免業務被執行兩次。
- 國內：[JavaGuide / Snailclimb：服務降級與熔斷詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/high-availability/fallback-and-circuit-breaker.md)：借鑑故障隔離與降級的說明，解釋正文中下游持續故障時為什麼應限制重試並進入終止或補償。
- 國外：[AWS Builders’ Library：Timeouts, retries, and backoff with jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/)：退避和隨機抖動的論述解釋同步重試、多層重試怎樣把一次故障放大。
- 國外：[AWS Builders’ Library：Making retries safe with idempotent APIs](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/)：客戶端請求標識及原子記錄的設計說明“未收到響應”為何不等於“未執行成功”。

---

## [Q-2427] ThreadLocal 是否執行緒安全，使用時有哪些記憶體洩漏等風險？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2427
- **考點聚焦**：執行緒隔離、共享物件與值清理。ThreadLocal 把變數值放線上程自己的對映中，隔離變數不等於讓共享物件執行緒安全；線上程池中用完後在 finally 呼叫 remove，避免值長期滯留和串用。

## 核心回答

`ThreadLocal` 透過**執行緒隔離**減少共享狀態競爭：每個執行緒在自己的對映中儲存該變數的值。它不是鎖，也不會把值指向的物件自動變成執行緒安全；若兩個執行緒存入的是同一個可變物件，仍可能發生資料競爭。

主要風險是執行緒池複用造成上下文串用、長生命週期執行緒保留值導致記憶體滯留，以及非同步切換後上下文沒有正確傳遞。請求級資料應在使用結束時清理，通常放在 `finally` 中執行 `remove`，並明確非同步任務的上下文傳播邊界。

## 為什麼弱引用仍會洩漏

`HotSpot`常見實現中，`Thread` 持有 `ThreadLocalMap`，`Entry` 的 `key` 是對 `ThreadLocal` 的弱引用，`value` 則被強引用。`ThreadLocal` 不再被其他地方強引用後，`key`可能被`GC`清空，但只要存活執行緒的對映還保留該`Entry`，`value`及其物件圖就可能繼續佔用記憶體。

對映操作會清理部分失效`Entry`，但不能依賴未來一定發生某次訪問來及時清理。即使`ThreadLocal`是靜態欄位、`key`一直存活，不主動清除請求資料也會長期保留`value`。執行緒池工作執行緒往往長時間不退出，因此風險更明顯。

沿著存活執行緒的引用鏈看，`key` 被回收並不會自動切斷 `value` 的強引用：

> 📎 圖解說明：ThreadLocalMap的弱key被GC清空後，存活執行緒仍可能透過Entry強持有value（原圖見 GitHub：`assets/questions/Q-2427/threadlocal-retention-6db9cc7d00.svg`）

實線表示強引用，虛線表示弱引用。`remove` 清理的是當前執行緒中對應條目的保留路徑；`value` 還有其他引用時，不會因此立即被回收。

## 使用時怎樣控制邊界

一次請求設定使用者、租戶或trace資訊，正常返回和異常退出都清理；否則下一個請求複用執行緒時可能讀到上一請求的資料，帶來隔離問題。巢狀呼叫還需明確誰擁有清理職責，必要時儲存並恢復外層上下文，不能內層隨意清掉外層的值。

普通`ThreadLocal`不會自動跨執行緒傳播。`InheritableThreadLocal`在建立子執行緒時繼承，不能自然解決執行緒池每次提交的新上下文；非同步框架應在提交、執行及退出時顯式捕獲、安裝和恢復上下文。

## 追問

- **能用它共享計數器嗎？** 每執行緒獨立計數可以，但跨執行緒彙總與一致性需要另外設計。
- **`remove` 等於關閉資源嗎？** 不等於，連線、檔案等仍按資源協議關閉；刪除一個引用不能代替資源釋放。
- **怎樣排查？** 檢視存活工作執行緒和`ThreadLocalMap`保留路徑，結合請求切換測試檢查殘留值，不能只看一次`GC`後的堆大小。

## 參考資料

- 國內：[一枝花算不算浪漫 / JavaGuide收錄：ThreadLocal 詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/threadlocal.md)：採用執行緒對映和執行緒池複用的例子，解釋正文中記憶體滯留、上下文串用與非同步傳播的不同風險。
- 國內：[JavaGuide / Snailclimb：Java 記憶體區域詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/jvm/memory-area.md)：借鑑執行時記憶體區域的劃分，解釋正文中執行緒存活時 value 物件仍可因引用路徑佔用堆記憶體的現象。
- 國內：[Alibaba：TransmittableThreadLocal 2.x：功能與執行緒池傳遞](https://github.com/alibaba/transmittable-thread-local/blob/2.x/README.md)：參考執行緒池任務提交時捕獲上下文的說明，解釋正文中 InheritableThreadLocal 無法自然傳遞每次請求新值的原因。
- 國外：[Oracle：ThreadLocal — Java SE21](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ThreadLocal.html)：獨立執行緒副本和remove後的重新初始化約定說明隔離能力與清理職責。
- 國外：[Oracle：WeakReference — Java SE21](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ref/WeakReference.html)：弱引用清除語義說明key可回收不代表value的其他強引用也一起消失。

---

## [Q-0688] 併發程式設計需要注意哪些問題？

- **難度**：基礎 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0688
- **考點聚焦**：原子性、可見性與資源生命週期。共享讀改要原子且可見，依賴執行要保序；設併發上限、超時/取消和資源清理，非同步不自動消除競爭。

## 核心回答

併發首先要保證業務語義正確，再討論吞吐。重點檢查共享狀態的原子性和可見性、任務之間的依賴順序、資源上限，以及超時、異常和取消如何傳播。把同步呼叫改成非同步，並不會自動使其更快，也不會消除失敗。

## 先劃清哪些任務能並行

如果兩個查詢互不依賴，可以並行後彙總；如果第二步依賴第一步生成的訂單號，就不能直接同時執行。共享物件儘量使用不可變資料、任務獨有資料或訊息傳遞，必須共享時再選擇鎖、原子類、併發容器等同步方式。

`volatile` 可用於特定可見性和有序性需求，但不把“讀取、判斷、修改”自動合成一個原子操作。併發容器的單個方法安全，也不意味著多個方法組合後仍滿足業務約束，例如先查詢不存在再插入，仍可能需要原子介面或唯一約束。

## 改成非同步時還要補齊什麼

- **順序與結果**：明確彙總何時完成、是否允許部分成功、結果是否按輸入順序排列；不能把提交成功當作業務完成。
- **異常與超時**：獲取非同步結果時處理異常，為整條請求分配總時間預算。等待超時並不保證工作已經停止，取消也往往需要任務配合。
- **資源與背壓**：執行緒數、佇列長度、在途請求及下游連線都要有界。上游併發增加不會提高資料庫本身的容量，無限排隊只會把過載變成長延遲和記憶體佔用。
- **上下文與生命週期**：執行緒切換後核對日誌追蹤、身份、事務邊界與 `ThreadLocal` 清理；請求結束後仍執行的任務要有明確歸屬。
- **共享鎖風險**：統一加鎖順序，縮小臨界區，避免持鎖等待遠端呼叫或等待同執行緒池中的子任務，防止死鎖和執行緒飢餓。

## 怎樣驗證改造有效

先確認瓶頸是可重疊的等待，而不是 CPU 已滿或下游過載。用相同負載比較響應時間分位數、吞吐、錯誤率、排隊時間、CPU、記憶體與下游壓力，並覆蓋任務失敗、超時、部分成功和取消。測試中儘量用屏障或受控排程製造競爭條件，單次“沒復現”不能證明沒有競態。

[對應教程第 24 章的 Send 並行分發與 Reducer 合併](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/24-LangGraphAPI：节点、边与进阶.md)可以幫助理解“任務並行、結果彙總”的結構；Java 執行緒記憶體語義和具體資源控制還要另外處理。

## 常見追問

**任務都並行後，響應時間就是最慢任務的時間嗎？** 只在資源足夠、依賴可並行等理想條件下近似成立，還要加上排隊、排程和彙總成本。

**加鎖能解決全部問題嗎？** 不能。鎖需要覆蓋正確的共享不變數，也必須考慮死鎖、鎖競爭和鎖外的副作用。

## 參考資料

- 國內：[JavaGuide / Snailclimb：Java 記憶體模型](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/jmm.md)：可見性與 happens-before 部分解釋共享變數為何需要明確同步關係，以及 volatile 與互斥的邊界。
- 國內：[JavaGuide / Snailclimb：Java 執行緒池詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/java-thread-pool-summary.md)：借鑑執行緒池流程，解釋正文中非同步任務的排隊、執行與異常觀察。
- 國內：[JavaGuide / Snailclimb：Java 執行緒池最佳實踐](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/java-thread-pool-best-practices.md)：有界佇列和下游容量部分說明併發預算如何避免排隊失控與壓力轉移。
- 國外：[Oracle：JLS SE21 Chapter17](https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html)：依據語言規範中鎖、可見性與記憶體順序的規則，說明正文中共享狀態正確性的同步依據。
- 國外：[Oracle：java.util.concurrent package, SE21](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/package-summary.html)：任務提交、Future.get 和併發容器的記憶體一致性規則解釋安全釋出與結果彙總的依據。

---

## [Q-0805] synchronized 與 ReentrantLock 有什麼區別？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0805
- **考點聚焦**：互斥能力與顯式鎖控制。兩者可重入互斥，ReentrantLock 多中斷/定時嘗試/條件佇列，需 finally 釋放。

## 核心回答

兩者都能提供互斥、可重入及相應的記憶體可見性保證。`synchronized` 是語言級監視器機制，進入與退出同步範圍由語言和 `JVM` 管理；`ReentrantLock` 是顯式鎖 API，提供可中斷獲取、限時或立即嘗試、公平性配置以及多個條件佇列等更細控制。

選型重點是需要哪些控制能力和程式碼是否容易正確維護，不能沿用“`synchronized` 一定效能差”的舊結論。

## 使用與能力上的區別

**釋放方式**：`synchronized` 程式碼塊或方法正常退出、拋異常退出時會釋放相應監視器。`ReentrantLock` 成功獲取後需要在 `finally` 中呼叫 `unlock()`；獲取失敗時不能執行解鎖。重入多少次通常就要匹配釋放多少次。

**等待控制**：進入監視器的鎖獲取沒有對應 `tryLock` 或可中斷獲取介面；`ReentrantLock` 支援立即嘗試、帶超時嘗試和 `lockInterruptibly()`，適合需要截止時間或取消響應的流程。方法內部執行可中斷操作是另一件事，不要與鎖獲取階段混淆。

**公平性**：`ReentrantLock` 可配置公平模式，在競爭下偏向等待最久的執行緒，但不保證執行緒排程公平；無超時版本 `tryLock()` 也不遵循公平設定。公平模式可能降低吞吐，應基於實際等待和延遲要求選擇。

**條件等待**：監視器使用 `wait/notify/notifyAll` 和關聯的等待集；`ReentrantLock` 可透過多個 `Condition` 把“佇列非空”“佇列未滿”等條件分開。等待前後都需要遵循持鎖規則，並用迴圈複查條件，防止虛假喚醒或條件被其他執行緒改變。

## 實現層面如何回答

`synchronized` 的具體實現和最佳化由 `JVM` 決定。`ReentrantLock` 基於 `AQS` 等機制管理同步狀態、等待與喚醒；同一執行緒重複獲取時增加重入計數，釋放到零才真正讓出鎖。說明原理時應註明原始碼版本，不能將某一 `JDK` 的節點欄位或歷史鎖升級流程視為永久規範。

簡單的臨界區可以優先使用容易寫對的同步方式；明確需要超時獲取、可中斷等待或多個條件時，`ReentrantLock` 更便於表達。兩者都需要正確鎖粒度、統一加鎖順序，避免持鎖做慢遠端呼叫。

## 常見追問

**兩者都能避免死鎖嗎？** 不能。可中斷和超時介面能幫助設計退出策略，但仍要避免迴圈等待；超時退出還要正確清理已取得的資源。

## 參考資料

- 國內：[JavaGuide / Snailclimb：Java 併發常見問題（二）](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/java-concurrent-questions-02.md)：參考可重入、等待控制與條件通知的比較，組織正文中 synchronized 與 ReentrantLock 的選型維度。
- 國內：[美團技術團隊（JavaGuide 授權收錄）：從 ReentrantLock 的實現看 AQS 的原理及應用](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/reentrantlock.md)：借鑑同步狀態與獲取釋放流程，解釋正文中 ReentrantLock 的可重入計數及排隊機制。
- 國內：[JavaGuide / Snailclimb：AQS 詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/aqs.md)：採用同步器的狀態與佇列模型，解釋正文中顯式鎖如何支援阻塞、喚醒和獲取策略。
- 國外：[Oracle：ReentrantLock API, SE21](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/ReentrantLock.html)：官方介面核對公平模式的邊界和顯式解鎖要求，避免將公平性理解為執行緒排程保證。
- 國外：[Oracle：JLS SE21 Chapter17](https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html)：監視器規則說明 synchronized 如何獲得、重入和釋放鎖，並提供比較的語言級依據。

---

## [Q-4028] 審查 Java 轉賬程式碼，識別併發與原子性問題。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-4028
- **考點聚焦**：條件扣款、事務與重複轉賬。檢查餘額條件扣減與入賬是否同事務，重複請求是否冪等，多賬戶鎖順序是否一致；用併發交錯和失敗回滾驗證餘額與流水是否一致。

## 核心回答

先看程式碼裡**餘額檢查與扣款是否構成可靠的併發控制，扣款與入賬是否同成同敗，以及重複請求會不會再次轉賬**。沒有給出具體程式碼時，只能說明審查路徑，不能斷言某一行一定有漏洞。

## 併發：讀到餘額足夠，不等於扣款時仍足夠

以下是獨立的數值推演，不是原題程式碼：餘額 100，兩個請求各轉出 80。若兩者都先讀到 100、分別算出剩餘 20，再各自把餘額寫成 20，同時給兩個收款方各加 80，就發生了扣款覆蓋：最終付款方是 20，收款方卻一共增加 160。

一種處理是由資料庫執行帶餘額條件的扣減，並檢查受影響行數：

```sql
UPDATE account
SET balance = balance - :amount
WHERE id = :from_id AND balance >= :amount;
```

這裡還需要先校驗金額為正、賬戶和許可權合法，並保證金額表示準確；受影響行數不是 1 時，不能繼續入賬。也可以在事務內鎖定相關賬戶後檢查和更新，涉及多個賬戶時保持一致的加鎖順序，降低死鎖風險。單個 `Java` 程序裡的 `synchronized` 不能自動保護其他服務例項。

## 原子性：不能只扣款成功

在同一事務資源內，扣款、收款方入賬、轉賬記錄與冪等記錄應按業務設計一起提交或回滾。審查 `Spring` 事務時，核對是否真的經過事務代理、所用事務管理器和回滾規則是否覆蓋失敗；只看到 `@Transactional` 不足以證明生效。預設代理模式下的同類內部呼叫尤其需要檢查。

若兩個賬戶跨庫，或還要呼叫外部支付服務，本地事務不能自動包含全部動作，需要另行設計跨系統一致性與重試流程。

## 重複請求與驗證

用穩定的業務請求標識和唯一約束識別重複轉賬，並檢查相同標識是否對應相同引數；不能每次重試都換一個新標識。已完成請求返回已有結果，不能再扣一次。

測試應覆蓋兩個併發扣款、相反方向轉賬、重複提交、扣款後入賬前失敗及響應丟失後重試。檢查餘額與流水等業務不變數，並在實際資料庫與事務配置下驗證鎖和回滾。上面的條件扣款只解決一部分併發檢查，不能單獨當作完整轉賬實現。

## 參考資料

- 國內：[JavaGuide：介面冪等性設計](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/high-availability/idempotency.md)：採用穩定業務標識、唯一約束與業務事務共同約束重複執行。
- 國內：[JavaGuide：樂觀鎖和悲觀鎖](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/optimistic-lock-and-pessimistic-lock.md)：借鑑獨佔鎖和加鎖順序的解釋，檢查併發保護覆蓋的資源與例項範圍。
- 國內：[JavaGuide：MySQL 事務隔離級別](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/transaction-isolation-level.md)：借鑑多事務交錯的分析方式，區分普通讀取與後續寫入保護。
- 國內：[JavaGuide：Spring 事務詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/system-design/framework/spring/spring-transaction.md)：採用扣款與入賬同成同敗的事務邊界，並檢查回滾條件。
- 國外：[MySQL 8.4：Locking Reads](https://dev.mysql.com/doc/refman/8.4/en/innodb-locking-reads.html)：依據鎖定讀與普通 `SELECT` 的區別，解釋事務內的併發保護和提交、回滾時的鎖釋放。
- 國外：[Spring Framework：Using @Transactional](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html)：依據代理呼叫與執行時事務配置的條件，解釋只看到註解為什麼不能證明事務生效。

---

## [Q-2289] 非同步任務如何實現，常見方案有哪些？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2289
- **考點聚焦**：可靠性範圍與非同步方案。執行緒池/Future適合程序內短任務，協程等非同步I/O，MQ worker適合可靠長任務，持久ID狀態與冪等取結果。

## 核心回答

非同步任務讓發起方提交工作後不用一直等待完成，結果透過 `Future`、回撥、任務查詢或事件通知獲取。常見方案有**執行緒池、協程與事件迴圈、訊息佇列加獨立 Worker、定時排程及工作流引擎**。

短任務、允許隨程序退出而結束時，可以用程序內執行器；長任務、需要重啟恢復或獨立擴容時，應持久化任務並交給佇列和 Worker。非同步改變的是等待和執行關係，不自動保證任務可靠，也不一定代表CPU並行。

## 按任務要求選擇

執行緒池適合承接阻塞I/O或普通後臺工作，用有界佇列、拒絕策略和結果控制代碼管理資源。協程適合大量可非同步等待的I/O，等待期間讓事件迴圈執行其他任務；阻塞呼叫或長時間CPU計算仍會卡住迴圈，需要移交適當執行器。

持久任務可以先儲存任務ID、輸入、狀態和進度，再可靠投遞。介面返回任務ID，Worker領取後執行，結果落庫後確認訊息；查詢介面返回完成狀態，或用`SSE`、`WebSocket`推送進展。重複投遞用冪等控制，例項退出用租約和恢復掃描接管。

定時排程負責“何時觸發”，工作流負責多階段依賴、暫停恢復和失敗處理；二者仍需明確執行狀態的儲存位置與恢復語義。

## 容易忽略的邊界

- 提交成功不等於執行成功，`Future`或後臺異常必須有接收和告警路徑。
- 請求超時不代表後臺已停止，取消需要傳播，任務也需在安全位置檢查取消訊號。
- 限制排隊長度、在途任務及下游併發，否則非同步只是把阻塞轉移成積壓。
- 對重要寫入，持久化任務與業務冪等比“啟動一個後臺執行緒”更關鍵。

## 對應教程

- [15-LCEL與鏈式呼叫](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/15-LCEL%E4%B8%8E%E9%93%BE%E5%BC%8F%E8%B0%83%E7%94%A8.md) 的常用呼叫方法區分同步、非同步、批次和流式；持久佇列與跨例項恢復是本文補充的任務系統設計。

## 參考資料

- 國內：[JavaGuide / Snailclimb：Java 執行緒池詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/java-thread-pool-summary.md)：執行器、任務佇列和工作執行緒的劃分解釋程序內非同步任務如何提交和執行。
- 國內：[JavaGuide / Snailclimb：Java 執行緒池最佳實踐](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/java-thread-pool-best-practices.md)：有界佇列和拒絕策略的討論說明任務增多時為什麼要做背壓，不能無限堆積。
- 國內：[JavaGuide / Snailclimb：超時和重試機制詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/high-availability/timeout-and-retry.md)：超時預算和重試風暴兩節說明怎樣限制每次等待、總時長及重試負載。
- 國外：[Oracle：Future — Java SE 21](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Future.html)：Future 的結果和異常約定說明提交任務以後怎樣追蹤成功、失敗與取消。
- 國外：[Python Software Foundation：Coroutines and Tasks — Python 3.13](https://docs.python.org/3.13/library/asyncio-task.html)：事件迴圈和取消語義說明非同步等待如何讓出執行機會，以及為什麼後臺任務仍要管理生命週期。

---

## [Q-1326] 鎖 TTL 到期但業務未結束如何處理，WatchDog 如何續期？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1326
- **考點聚焦**：租期續約與舊執行者隔離。業務未完鎖到期可併發進入，Watchdog 到期前續租；還需業務超時和舊執行者隔離，防無限續卡死。

## 核心回答

鎖的 `TTL` 到期後，其他執行者就可能獲得同一資源的鎖，而舊執行者的業務程式碼不會因此自動停止。因此業務仍在執行時鎖過期，會出現兩個執行者同時訪問資源的風險。

看門狗在租約結束前確認持有者仍有效，並延長鎖的過期時間，避免正常長任務提前失鎖。它解決的是租約存活問題，不等於永久互斥：長時間暫停、網路分割槽或續約失敗後，舊任務仍可能恢復執行。關鍵寫入要用版本條件或資源端支援的 `fencing token` 拒絕遲到操作。

## 續約怎樣安排

初始租期要覆蓋正常執行和合理抖動，續約在到期前留出餘量。續約必須原子地校驗持有者身份並更新過期時間，不能看到鍵存在就給別人續租；釋放也必須校驗身份。

以 `Redisson RLock` 為例，不指定顯式租期的常用加鎖方式可啟用看門狗，預設看門狗超時為三十秒；顯式設定 `leaseTime` 時按固定租期釋放，不能再假設自動續約。實際排程與異常行為還要以所用版本為準。

## 如何處理失鎖與卡死

任務設定業務截止時間、外部請求超時和取消機制；續約失敗時停止繼續發起受保護操作，檢查關鍵寫入結果。執行緒還活著不代表業務在推進，因此不能把持續續租當成健康檢查。

如果執行者在暫停後無法及時知道自己已經失鎖，只在寫入前查詢一次鎖也存在檢查與使用之間的競態。更嚴格的方案是在每次獲得鎖時生成單調遞增令牌，下游原子拒絕舊令牌；下游不校驗令牌，單獨生成一個數字並不能提供隔離。

同時考慮唯一約束、狀態機與冪等。它們保護業務結果，不能被一條自動續期配置代替。

## 對應教程

- [第16章：記憶與對話歷史，Redis 基本命令](https://didilili.github.io/ai-agents-from-zero/#/16-记忆与对话历史（含Redis基础）)：回看 `TTL` 與 `EXPIRE` 的基本含義；鎖的持有者校驗、續約和失鎖隔離在本文展開。

## 參考資料

- 國內：[JavaGuide：分散式鎖](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/distributed-system/distributed-lock.md)：採用鎖租約失效與業務條件約束分開的分析，解釋續約不能替代資源端的舊寫入隔離。
- 國內：[JavaGuide：分散式鎖實現方案](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/distributed-system/distributed-lock-implementations.md)：採用租期、續約與失效風險的解釋，說明暫停後的舊執行者仍需隔離。
- 國內：[阿里雲：基於TairString實現分散式鎖](https://help.aliyun.com/zh/redis/use-cases/implementation-of-high-performance-distributed-lock-based-on-tairstring)：核對加鎖隨機值、原子校驗後釋放與續租，避免誤操作其他持有者。
- 國內：[阿里雲：Redis開發運維規範](https://help.aliyun.com/zh/redis/use-cases/development-and-o-and-m-standards-for-apsaradb-for-redis)：參考客戶端需要對超時和慢請求做容錯的約束，解釋續約之外仍需業務截止時間與外部呼叫超時。
- 國外：[Redis：Distributed Locks](https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/)：核對租期和隨機持有者值的作用，以及故障切換時互斥保證的邊界。
- 國外：[Redisson：Locks and synchronizers](https://redisson.pro/docs/data-and-services/locks-and-synchronizers/)：核對 `RLock` 持有者、看門狗與顯式 `leaseTime` 的區別，解釋固定租期不能預設獲得自動續約。

---

## [Q-0806] 讀寫鎖適合什麼場景，一定比互斥鎖快嗎？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0806
- **考點聚焦**：讀寫比例與鎖管理開銷。讀多且臨界區長可獲益，短操作或頻繁寫可能更慢，用真實負載比較。

## 核心回答

讀寫鎖適合共享資料讀多寫少、讀操作確實不改變狀態，並且多個讀執行緒可以同時做足夠多有效工作的場景。它允許讀讀並行，寫操作則與其他讀寫互斥。效能是否優於互斥鎖，還取決於臨界區長度、競爭程度、讀寫比例和鎖實現開銷，必須測量。

## 什麼情況下可能有收益

例如一份較少更新的配置對映，多個請求需要在一致快照上完成一段查詢。讀鎖保護讀取期間資料不被修改，寫鎖保證更新獨佔。若讀臨界區有一定工作量，多個核上的讀者並行可能抵消鎖管理成本。

但“呼叫的是 `get`”不代表它一定是隻讀。例如 `LRU` 快取的讀取可能同時更新訪問順序，仍然在修改共享連結串列，不能簡單地只加讀鎖。還要檢查統計計數、惰性初始化和返回可變物件後逃出鎖範圍等隱含寫操作。

## 為什麼可能更慢

讀寫鎖需要維護讀者計數、寫者狀態、等待與公平策略，獲取讀鎖本身也有同步開銷。如果讀操作只是一次很短的取值，鎖成本可能佔主導；寫入頻繁時讀者又不斷被阻塞，並行收益很少。長時間持有讀鎖還可能讓寫執行緒等待很久。

`ReentrantReadWriteLock` 預設非公平模式，不保證讀寫者的獲取順序；持續競爭下可能出現某類執行緒長期推遲。公平模式會更強調等待順序，但不能保證作業系統排程公平，也可能犧牲吞吐。應同時觀察讀吞吐和寫等待的尾延遲。

## 升降級有什麼限制

持有寫鎖時，可以先獲取讀鎖，再釋放寫鎖，完成鎖降級，保持更新到讀取之間的保護。直接持有讀鎖再等待寫鎖則不受支援；多個讀者都這樣做可能互相等待。

需要從讀轉寫時，應先釋放讀鎖，獲取寫鎖後重新檢查條件，因為中間狀態可能已被其他執行緒改變。不能認為之前在讀鎖下檢查過就永遠成立。

## 怎樣選和驗證

簡單結構先考慮普通互斥、併發容器或不可變快照；明確有大量可並行讀、更新較少時再評估讀寫鎖。用真實讀寫比例和資料規模測吞吐、`P95/P99`、寫等待及 CPU，覆蓋熱點和突發寫入。`StampedLock` 的樂觀讀是另一種選擇，但需校驗與重讀，不能直接當作無條件更快的替代。

## 參考資料

- 國內：[JavaGuide / Snailclimb：Java 鎖詳解：讀寫鎖](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/java-lock.md)：參考讀寫鎖的互斥規則與管理成本，解釋正文中讀多寫少為何仍需評估臨界區長度、競爭和同步開銷。
- 國內：[JavaGuide / Snailclimb：Java 併發常見問題（二）](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/java-concurrent-questions-02.md)：借鑑讀寫鎖與升級限制的連續問答，說明正文中的適用場景與持鎖操作順序。
- 國內：[JavaGuide / Snailclimb：AQS 詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/aqs.md)：共享與獨佔同步的結構說明多個讀者共同持有與寫者獨佔所需的狀態管理。
- 國外：[Oracle：ReadWriteLock API, SE21](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/ReadWriteLock.html)：官方列出的讀寫頻率、操作時長和競爭因素直接解釋為何讀寫鎖不必然更快。
- 國外：[Oracle：ReentrantReadWriteLock API, SE21](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/ReentrantReadWriteLock.html)：官方規則用於核對等待公平性及先獲得讀鎖再釋放寫鎖的降級過程。

---

## [Q-2881] 樂觀鎖和悲觀鎖有什麼區別？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2881
- **考點聚焦**：先鎖定與衝突檢測的取捨。悲觀鎖先排他佔用再修改，樂觀鎖用版本或條件更新檢測衝突；低衝突可減少等待，高衝突需權衡重試、鎖等待和事務長度。

## 核心回答

**區別在於什麼時候處理衝突。** 悲觀鎖在讀取並修改共享狀態前先取得鎖，競爭者等到允許進入後，再讀最新狀態繼續執行。樂觀鎖允許多個執行緒先讀取和計算，提交時原子地驗證狀態是否仍符合預期。驗證失敗後，可以重新讀取再計算，也可以直接把衝突返回給呼叫方。

選擇時看**衝突有沒有集中在同一份資料，以及失敗後重做的成本**。衝突少、計算可重做時，樂觀方式能縮短互斥範圍。若多個執行緒經常修改同一份狀態，或者一次更新要保護多步操作，短臨界區用互斥鎖通常更直接。前者要觀察實際重試次數，後者要觀察等待時間和持鎖時間。

## 同一個場景怎麼實現

例如同一程序內有一份任務排程狀態，包含 `可用名额` 和 `当前执行数`，兩者的和必須始終等於池容量。如果只剩一個名額，兩個執行緒爭搶時應只有一個成功。

- **樂觀做法**使用一個不可變快照儲存兩個欄位，由 `AtomicReference` 儲存當前快照。兩個執行緒都讀到 `(1, 9)`，都計算出 `(0, 10)`。先完成 `compareAndSet(旧快照, 新快照)` 的執行緒成功，後一個執行緒的預期引用已失效。它讀到 `(0, 10)` 後返回名額不足。比較和替換必須是一個原子動作。
- **悲觀做法**用一把 `ReentrantLock` 保護讀、檢查和改值。先拿到鎖的執行緒讀到 `(1, 9)`，更新並釋放鎖，後一個執行緒隨後在鎖裡讀到 `(0, 10)`。所有需要一致檢視的訪問都遵守同一加鎖約定，異常路徑也釋放鎖。

這兩個方案都保護同一條約束。樂觀做法把多個欄位作為一個整體提交，悲觀做法把多個操作作為一個臨界區。若把兩個欄位各自放進單獨的原子變數再分別更新，其他執行緒仍可能讀到一半更新的狀態。

## 常見追問

- **CAS 重試可以呼叫外部服務嗎？** 把重試範圍限制在讀、計算和條件更新。發訊息、扣款等副作用放在確認提交後的流程，並按需要做冪等處理。回撥可能因衝突執行多次，提交之後還可能出現傳送失敗，需要按業務安排補償或可靠投遞。
- **值變回原樣還能發現衝突嗎？** 比較單個可重複值時，`A → B → A` 可能透過檢查。如果業務需要識別這段歷史，可增加版本號或每次釋出新且不會重新使用的不可變快照。
- **什麼時候換策略？** 如果樂觀更新大量失敗，先嚐試縮小競爭範圍，再比較限次重試、退避和加鎖後的延遲。多把鎖共同保護狀態時，約定獲取順序，並限制臨界區的耗時。

## 參考資料

- 國內：[美團技術團隊：不可不說的 Java 鎖事](https://tech.meituan.com/2018/11/15/java-lock.html)：參考程序內先互斥和先計算再 CAS 的策略差別。
- 國內：[JavaGuide：CAS 詳解](https://javaguide.cn/java/concurrent/cas.html)：核對比較和替換的原子性、重試成本與 ABA 的條件。
- 國內：[JavaGuide：Java 鎖詳解](https://javaguide.cn/java/concurrent/java-lock.html)：參考互斥範圍、鎖等待方式與衝突處理時機各自解決的問題。
- 國內：[清華大學資料庫組：資料庫系統·併發控制](https://dbgroup.cs.tsinghua.edu.cn/ligl/courses/slides08.pdf#page=137)：核對事務場景下等待與重啟的對照，幫助說明這種取捨不限於 JVM。
- 國外：[Oracle Java SE 25：AtomicReference](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/atomic/AtomicReference.html)：核對 `compareAndSet` 比較引用，以及更新函式可能重複執行的契約。
- 國外：[Oracle Java SE 21：ReentrantLock](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/ReentrantLock.html)：核對互斥、限時獲取與 `finally` 釋放的介面約定。

---

## [Q-2242] 舉例說明 MySQL 樂觀鎖和悲觀鎖的使用場景。

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2242
- **考點聚焦**：衝突頻率與等待、重試代價。低衝突文件version條件更新是樂觀，餘額等短事務先FOR UPDATE再改是悲觀，按重試/等待代價選。

## 核心回答

`MySQL` 中，**樂觀鎖適合衝突較少、允許檢測衝突後重試或提示使用者的更新**，常用版本號或業務狀態作為更新條件；**悲觀鎖適合一段短事務裡需要先讀後改、並保護多步判斷的場景**，通常使用 `InnoDB` 的鎖定讀，讓競爭者等待。

例如，後臺編輯商品資訊時，可在儲存時檢查讀取的版本號，版本變化就提示衝突，避免覆蓋別人修改。賬戶內部轉賬若需要讀取兩條餘額、校驗並更新，可以在同一事務中按固定順序鎖定賬戶，完成後提交。這裡是策略示例，具體選擇還取決於衝突率、事務長度和失敗處理成本。

## 樂觀鎖怎樣保護一次修改

假設兩個人都讀取商品版本 7。第一個請求以“版本仍為 7”為條件更新內容，並把版本改為 8；第二個請求再按版本 7 更新時匹配不到記錄，就應把它識別為衝突，重新讀取並決定合併、重試或返回衝突提示。

版本檢查和更新必須是同一條原子資料庫操作，先查版本再無條件寫回仍會丟失更新。還要檢查受影響行數，避免把未匹配、記錄不存在或業務條件失敗一律當作成功。資料庫執行這類更新仍可能獲取行鎖，所以“樂觀鎖”不等於底層完全沒有鎖。

低衝突時，它減少了從讀取到提交之間的長期佔鎖；衝突頻繁時，大量重讀與重算會浪費資源。重試還需要上限，不能遇到衝突就無限迴圈。

## 悲觀鎖怎樣保護多步判斷

在顯式事務中讀取需要修改的記錄並加鎖，校驗約束、執行修改，再提交或回滾。競爭事務請求不相容的鎖時需要等待，或按配置快速返回失敗。

賬戶轉賬應按賬戶 ID 等穩定順序獲取兩邊的鎖，減少相反順序帶來的死鎖；事務裡不要夾帶使用者輸入等待和慢速外部呼叫。查詢要命中適當索引，實際鎖範圍還受索引、查詢條件和隔離級別影響，鎖範圍應結合索引與實際掃描範圍判斷，而不能只看 `SQL` 的表面條件。

## 進一步追問

- **扣庫存必須先查再加鎖嗎？** 不一定。如果一個帶庫存條件的原子更新已能表達約束，就可以直接完成檢查與扣減；需要同時維護訂單、流水等狀態時再組織事務。
- **加鎖能保證冪等嗎？** 加鎖只控制併發。鎖釋放後重復請求仍能再次到達，還需業務唯一鍵或狀態機識別同一筆操作。
- **發生死鎖怎麼辦？** 先回滾並識別可重試事務，有限重試；同時檢視死鎖記錄，檢查加鎖順序、索引掃描範圍和長事務。不要把資料庫主動回滾當作業務已提交。

## 參考資料

- 國內：[JavaGuide / Snailclimb：介面冪等性設計詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/high-availability/idempotency.md)：借鑑版本號條件更新與鎖定讀的對比，解釋正文中樂觀鎖和悲觀鎖在業務更新中的適用場景。
- 國內：[JavaGuide / Snailclimb：MySQL 事務隔離級別詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/database/mysql/transaction-isolation-level.md)：快照讀和當前讀的區別說明普通查詢為何不能代替需要保護後續修改的鎖定讀。
- 國內：[小林 coding：MySQL 有哪些鎖？](https://xiaolincoding.com/mysql/lock/mysql_lock.html)：參考行鎖和事務的說明，解釋正文中鎖範圍與縮短持鎖事務的要求。
- 國外：[MySQL / Oracle：Locking Reads](https://dev.mysql.com/doc/refman/8.4/en/innodb-locking-reads.html)：鎖定讀與計數器示例說明悲觀併發控制如何保護先讀後改，以及事務結束時如何釋放鎖。
- 國外：[MySQL / Oracle：Deadlocks in InnoDB](https://dev.mysql.com/doc/refman/8.4/en/innodb-deadlocks.html)：依據加鎖順序與死鎖受害者回滾，補充正文中悲觀鎖失敗後的回滾、排查與有限事務重試。

