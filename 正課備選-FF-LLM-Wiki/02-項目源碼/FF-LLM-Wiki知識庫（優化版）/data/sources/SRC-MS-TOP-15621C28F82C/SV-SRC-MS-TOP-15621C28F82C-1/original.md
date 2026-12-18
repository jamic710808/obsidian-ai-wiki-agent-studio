---
title: "軟體工程基礎｜Python 與服務框架"
category: "software"
topic: "Python 與服務框架"
questionCount: 5
source: "https://github.com/didilili/mianstack"
---

# 軟體工程基礎｜Python 與服務框架

本原件完整彙整面棧 MianStack「**軟體工程基礎 → Python 與服務框架**」專題下全部 **5 篇已作答精華題解**（繁體中文版）。

---

## [Q-1549] 裝飾器如何工作，常用哪些？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1549
- **考點聚焦**：包裝呼叫與函式契約。裝飾器接原函式並返回包裝物件，呼叫前後加日誌/計時等；透傳返回異常並用wraps保元資訊。

## 核心回答

`Python` 裝飾器是在函式或類定義時接收被裝飾物件，並把返回結果重新繫結到原名稱的一種機制。最常見的寫法是返回一個包裝函式，在呼叫原函式前後加入計時、日誌、鑑權或快取等能力，同時透傳引數、返回值和異常。

`@deco` 作用於函式 `f`，可以近似理解成定義後執行 `f = deco(f)`。裝飾器不一定只能是函式，也可以是可呼叫物件；返回結果也不一定仍是普通函式，例如屬性或類方法裝飾器會改變訪問和繫結方式。

## 一個計時裝飾器怎麼寫

下面是同步函式的參考實現，使用 `perf_counter` 計量經過時間。`*args`、`**kwargs` 透傳引數，`return` 透傳結果，`finally` 讓失敗呼叫也執行計時輸出；沒有捕獲併吞掉原業務異常。

```python
from functools import wraps
from time import perf_counter


def timed(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        started = perf_counter()
        try:
            return func(*args, **kwargs)
        finally:
            elapsed = perf_counter() - started
            print(f"{func.__name__}: {elapsed:.6f}s")
    return wrapper


@timed
def total(a: int, b: int, *, scale: int = 1) -> int:
    """按比例计算合计。"""
    return (a + b) * scale


assert total(2, 3, scale=4) == 20
assert total.__name__ == "total"
assert total.__doc__ == "按比例计算合计。"
assert total.__wrapped__(2, 3, scale=4) == 20
```

`@wraps(func)` 會複製函式名、文件等元資訊，並設定指向被包裝函式的 `__wrapped__`，有利於除錯與內省。它不會替你呼叫原函式、補上漏寫的 `return`，也不會把包裝器的真實引數列表改成原函式的列表。需要給靜態型別檢查器保留引數型別時，可以進一步使用 `ParamSpec` 等型別標註；複製元資訊與型別檢查是不同層次。

示例中的輸出只用於演示計時。實際記錄時還需避免日誌失敗覆蓋業務異常，並明確統計的是單層包裝、整個呼叫還是重試後的總耗時，不能只看一個數字就當作業務效能結論。

## 裝飾發生在什麼時候，多個裝飾器如何排序

裝飾發生在執行函式定義語句時，通常就是匯入模組或執行到相應定義時，而不是每次呼叫業務函式時。包裝函式內部的程式碼才通常在後續呼叫時執行。帶引數的 `@deco(option)` 則先呼叫工廠取得裝飾器，再用它裝飾目標物件。

若從上到下寫 `@outer`、`@inner`，近似展開為 `f = outer(inner(f))`：先應用離函式近的 `inner`，再應用 `outer`。如果裝飾器表示式本身有副作用，例如兩個工廠呼叫，表示式按原始碼從上到下求值，隨後才由內向外應用，不能把這兩件事都概括成“從下往上執行”。

對於常見的前後包裝，呼叫時依次進入 `outer`、進入 `inner`、執行原函式，再退出 `inner`、退出 `outer`。順序會改變語義，例如鑑權放在快取外層，可以在命中快取前校驗許可權；快取鍵仍需包含必要的身份和許可權範圍。不能只因為兩種排列都能執行，就認為效果相同。

## 非同步函式為什麼要單獨處理

普通同步包裝器呼叫 `async def` 函式，只會取得協程物件。如果此時就結束計時，統計到的是建立協程的時間，實際等待和執行還沒有完成。下面的非同步版本在包裝器中 `await` 原函式，覆蓋到非同步呼叫完成或退出的時刻。

```python
import asyncio
from functools import wraps
from time import perf_counter


def timed_async(func):
    @wraps(func)
    async def wrapper(*args, **kwargs):
        started = perf_counter()
        try:
            return await func(*args, **kwargs)
        finally:
            elapsed = perf_counter() - started
            print(f"{func.__name__}: {elapsed:.6f}s")
    return wrapper


@timed_async
async def async_total(a, b, *, scale=1):
    await asyncio.sleep(0)
    return (a + b) * scale


assert asyncio.run(async_total(2, 3, scale=4)) == 20
```

此處計量的是經過時間，會包含等待，不能當成純 CPU 時間。非同步異常和取消仍向上傳播，`finally` 執行清理或記錄。`wraps` 本身不會把同步包裝器變成協程函式；生成器、非同步生成器的逐次迭代也有自己的生命週期，不能直接套這兩個例子就聲稱覆蓋了全部執行時間。

## 常用哪些裝飾器

- `@property`：把方法作為屬性訪問的介面，可配合 setter 等控制寫入與校驗。
- `@classmethod`：方法接收呼叫時相應的類作為隱式第一個引數，常用於替代構造入口。
- `@staticmethod`：不自動繫結例項或類，適合放在類名稱空間內的獨立邏輯。
- `@functools.wraps`：編寫包裝器時保留被包裝物件的元資訊。
- `@functools.lru_cache`、`@functools.cache`：快取可複用的計算結果。需要可雜湊引數，並考慮失效和記憶體；不應把有副作用操作或普通協程物件直接當作可重複快取的結果。
- 自定義的計時、日誌、引數校驗和鑑權裝飾器，以及框架提供的路由、註冊類裝飾器：具體返回型別、呼叫方式和順序，要看各自契約。

## 常見追問

**閉包和裝飾器有什麼關係？**

上面的包裝函式會儲存對 `func` 的引用，帶引數的版本還會儲存配置，這通常透過閉包完成。閉包是實現手段，裝飾器是定義時應用可呼叫物件並重新繫結的機制，二者並不等同。

**忘記返回包裝函式或業務結果會怎樣？**

外層忘記返回包裝函式，原名稱通常會被繫結成 `None`；包裝函式忘記返回原呼叫結果，呼叫者就會拿到 `None`。使用 `wraps` 也不會修復這兩類錯誤。

**是否任何重試、快取都適合做成裝飾器？**

只有當副作用、重試條件、快取鍵和失效規則清晰時才合適。一個通用包裝不應悄悄把業務呼叫變成多次扣款，或把不同使用者的結果混用。複雜流程需要顯式表達狀態，不能全部藏進多層裝飾。

## 對應教程

[《17-Tools 工具呼叫》](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/17-Tools%E5%B7%A5%E5%85%B7%E8%B0%83%E7%94%A8.md) 的“使用 @tool 裝飾器”展示了將函式轉為框架工具的應用，幫助理解裝飾結果未必仍按原函式方式使用；Python 的裝飾時機、元資訊和同步/非同步包裝機制可結合本文與語言規範學習。

## 參考資料

- 國內：[廖雪峰：裝飾器](https://liaoxuefeng.com/books/python/functional/decorator/)：借鑑普通、帶引數包裝與函式重新繫結和 wraps 示例，解釋正文中裝飾器工廠、定義時裝飾與呼叫時執行包裝的區別。
- 國內：[駱昊：函式高階應用](https://github.com/jackfrued/Python-100-Days/blob/44b2575bf42a02d0a38d9dada3f60335c95c5ec2/Day01-20/17.%E5%87%BD%E6%95%B0%E9%AB%98%E7%BA%A7%E5%BA%94%E7%94%A8.md)：參考計時邏輯提取為裝飾器的過程，說明正文示例中位置引數、關鍵字引數、返回值和異常怎樣透傳。
- 國內：[dongwm：Python 3.10 新增的型別系統特性](https://dongwm.com/post/python-3-10-new-typing-feature/)：借鑑 PEP 612 的裝飾器例子，解釋正文中通用引數包裝的靜態型別資訊損失及 ParamSpec 的作用，區分型別標註與元資訊保留。
- 國外：[Python 3.14：functools](https://docs.python.org/3.14/library/functools.html)：`update_wrapper`、`wraps` 與快取裝飾器的契約，明確 `__wrapped__` 和元資訊的用途，也說明哪些結果不適合普通函式快取。
- 國外：[Python 3.14：Function definitions 與 Coroutines](https://docs.python.org/3.14/reference/compound_stmts.html)：依據函式定義、裝飾器表示式求值、巢狀應用與協程函式語義，解釋正文中裝飾時機、堆疊順序和非同步包裝必須 await 的原因。

---

## [Q-1121] Python 多執行緒和多程序如何實現與排程，是並行還是序列？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1121
- **考點聚焦**：I/O 併發與 CPU 多核執行。I/O 可執行緒重疊等待，傳統 CPython CPU位元組碼受 GIL，多程序可多核但通訊貴；版本/無GIL構建另論。

## 核心回答

**作業系統排程執行緒和程序，CPython 的 GIL 決定共享這把鎖的執行緒能否同時執行 Python 程式碼。** 普通 CPython 程序裡的多個執行緒可以併發推進，但在啟用 GIL 的同一個直譯器裡，純 Python 計算會輪流執行。多個程序各有自己的直譯器和地址空間，有多個可用 CPU 核時，可以並行執行純 Python 程式碼。

- **執行緒適合有大量阻塞等待的任務。** 同程序執行緒能共享物件。執行緒等待套接字等阻塞 I/O 時，CPython 通常釋放 GIL，其他執行緒可以做事。有些原生擴充套件也會在計算期間釋放 GIL，所以要看實際的庫和操作。
- **程序適合有足夠計算量且能拆開的任務。** 程序池可以複用工作程序，但啟動和傳參仍有成本。例如程序池的普通引數和返回值要經過序列化傳輸。每份任務太小或頻繁搬大物件時，多核收益可能被蓋過。
- **自由執行緒構建要單獨判斷。** CPython 3.13 起提供可禁用 GIL 的自由執行緒構建。GIL 關閉後，執行緒可以在多個核心同時執行 Python 程式碼。可用 `sys._is_gil_enabled()` 核對當前執行狀態，擴充套件相容性和共享資料的同步仍需考慮。

## 同一份程式測純計算與等待

下面比較兩個相同的純 Python 任務，並用 `sleep` 模擬兩份獨立的阻塞等待。儲存為檔案執行，程序池顯式使用 `spawn`，入口放在 `__main__` 下。自由執行緒版可分別用 `python3.14t -X gil=1 demo.py` 和 `python3.14t -X gil=0 demo.py` 執行。

```python
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
import multiprocessing as mp
import sys
from time import perf_counter, sleep, thread_time

def calculate(size):
    started = thread_time()
    result = 0
    for i in range(size):
        result += i % 97
    return result, thread_time() - started

def compare(label, mapper):
    started = perf_counter()
    results = list(mapper(calculate, [12_000_000, 12_000_000]))
    wall = perf_counter() - started
    assert len(results) == 2 and results[0][0] == results[1][0]
    cpu = sum(item[1] for item in results)
    print(f"{label:9s} wall={wall:.2f}s CPU/wall={cpu / wall:.2f}")

def wait_for_data(_):
    sleep(0.15)

if __name__ == "__main__":
    print("GIL enabled:", sys._is_gil_enabled())
    compare("serial", map)
    with ThreadPoolExecutor(2) as threads:
        compare("threads", threads.map)
    with ProcessPoolExecutor(2, mp_context=mp.get_context("spawn")) as processes:
        compare("processes", processes.map)
    started = perf_counter()
    list(map(wait_for_data, range(2)))
    print(f"serial waits: {perf_counter() - started:.2f}s")
    started = perf_counter()
    with ThreadPoolExecutor(2) as threads:
        list(threads.map(wait_for_data, range(2)))
    print(f"thread waits: {perf_counter() - started:.2f}s")
```

同一臺 Apple Silicon 機器用 CPython 3.14.6 自由執行緒構建的一次測量如下。CPU/wall 是兩個任務的執行緒 CPU 時間之和除以牆鍾時間。接近 1 表示這段時間平均使用約一個核，接近 2 則表示兩個任務大部分時間同時執行。

| 執行方式     | GIL 開啟                   | GIL 關閉                   |
| ------------ | -------------------------- | -------------------------- |
| 序列計算     | 0.36 秒，CPU/wall 1.00     | 0.35 秒，CPU/wall 1.00     |
| 兩執行緒計算   | 0.41 秒，CPU/wall 1.00     | 0.18 秒，CPU/wall 1.99     |
| 兩程序計算   | 0.21 秒，CPU/wall 1.69     | 0.21 秒，CPU/wall 1.71     |
| 兩次模擬等待 | 序列 0.32 秒，執行緒 0.16 秒 | 序列 0.31 秒，執行緒 0.16 秒 |

開啟 GIL 時，兩個執行緒的計算沒有並行，但兩次等待可以重疊。程序池的計時含工作程序啟動，具體耗時隨機器、任務規模和執行環境變化。業務裡還要注意，GIL 不為一組共享資料的讀改寫提供原子性。

## 參考資料

- 國內：[隔葉黃鶯：Python 3.13 新特性學習](https://yanbin.blog/python-3-13-new-features/)：正文采用自由執行緒需要專門構建及 GIL 執行開關的實際對照。
- 國內：[部落格園：Python 併發怎麼選](https://www.cnblogs.com/dogma/p/23025600)：正文采用程序池序列化、啟動成本和 `spawn` 入口保護。
- 國內：[小小張說故事：Python 的 GIL 與多執行緒實測](https://www.cnblogs.com/cnblog-python/p/23395397)：正文采用對照純計算和阻塞等待的實驗思路。
- 國內：[測試開發小記：Python 多執行緒與多程序](https://www.cnblogs.com/hiyong/p/14810789.html)：正文采用把多份純計算交給獨立工作程序比較的例子。
- 國外：[Python 3.14 文件：threading](https://docs.python.org/3.14/library/threading.html)：正文核對共享記憶體與開啟 GIL 時的計算和 I/O 邊界。
- 國外：[Python 3.14 文件：multiprocessing](https://docs.python.org/3.14/library/multiprocessing.html)：正文核對程序上下文、序列化與安全匯入主模組。
- 國外：[Python 3.14 文件：Free threading](https://docs.python.org/3.14/howto/free-threading-python.html)：正文核對自由執行緒構建、實際 GIL 狀態和擴充套件相容性。

---

## [Q-3602] Python 協程是什麼，如何使用？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3602
- **考點聚焦**：等待掛起與事件迴圈排程。async def定義協程，await在等待點讓出執行，由事件迴圈排程；用create_task等併發I/O，設定超時並避免阻塞呼叫卡住迴圈。

## 核心回答

`Python` 協程是一種可以掛起、稍後繼續的執行單元。用 `async def` 定義協程函式，呼叫它先得到一個協程物件。要讓它執行，可以用 `await` 等待它，或者把它交給 `asyncio` 建立任務。在事件迴圈裡，**協程等待尚未就緒的結果時會讓出執行，結果就緒後再從原位置繼續。** 這讓幾個 I/O 任務的等待時間可以重疊。

## 怎樣併發等兩個結果

連續寫 `await fetch_user()` 和 `await fetch_orders()`，當前協程會等第一項完成再開始第二項。兩個查詢互不依賴時，可以先把它們都排程為任務，再一起等結果。下面使用 `Python 3.11` 起提供的 `TaskGroup` 和 `asyncio.timeout()`，用睡眠模擬網路等待。

```python
import asyncio


async def fetch(label):
    await asyncio.sleep(0.1)
    return label


async def main():
    async with asyncio.timeout(2):
        async with asyncio.TaskGroup() as tasks:
            user = tasks.create_task(fetch("用户信息"))
            orders = tasks.create_task(fetch("订单列表"))
    print(user.result(), orders.result())


if __name__ == "__main__":
    asyncio.run(main())
```

`asyncio.run()` 管理指令碼入口的事件迴圈。兩個任務分別執行到模擬等待時都能掛起，定時器就緒後繼續。退出 `TaskGroup` 時，組內任務已經結束。一個子任務丟擲普通異常時，任務組會取消其他仍在執行的任務並傳播錯誤。如果超過整組操作的時限，可以在 `asyncio.timeout()` 的作用域外捕獲 `TimeoutError`。

## 使用時要避免什麼

- **只有真的掛起，事件迴圈才有機會執行其他任務。** 等待的結果已經就緒時，`await` 可能直接繼續。在協程中呼叫 `time.sleep()`、同步網路請求或長時間計算，會阻塞這個事件迴圈上的其他任務。
- **讓等待方式與工作負載匹配。** 網路 I/O 優先使用非同步客戶端；已有的阻塞 I/O 可以考慮用 `asyncio.to_thread()` 移出事件迴圈，並給同步呼叫設定自己的超時。批次請求時還要限制同時在途的任務數，避免打滿連線池或觸發下游限流。

## 對應教程

- [深度研搜：子智慧體進階與非同步執行](https://didilili.github.io/ai-agents-from-zero/#/实战项目-深度研搜/3-子智能体进阶与异步执行) §4.3–4.4 展示用 `asyncio.gather()` 或 `asyncio.create_task()` 併發等待兩個子智慧體任務。

## 參考資料

- 國內：[廖雪峰：使用 asyncio](https://liaoxuefeng.com/books/python/async-io/asyncio/index.html)：借鑑用非同步睡眠展示暫停與恢復，以及兩個等待任務可以交錯執行的例子。
- 國內：[程式廚：Python asyncio 非同步程式設計](https://www.chengxuchu.com/python/engineering/25-asyncio/)：參考任務組的使用方式和阻塞呼叫的影響，說明怎樣成組等待任務。
- 國內：[小白學 Python：async / await 完整講解](https://learn-py.org/lessons/python22/async/read/)：參考直接等待與先建立任務的對照，說明兩次連續等待為何不會自動併發。
- 國內：[極客教程：asyncio 事件迴圈與協程實現](https://geek-doc.cn/languages/python/expert/07-asyncio-event-loop)：借鑑事件迴圈在結果未完成時掛起協程、在結果就緒後恢復的解釋。
- 國外：[Python：Coroutines and tasks](https://docs.python.org/3.14/library/asyncio-task.html)：核對任務組等待、失敗取消、超時及 `to_thread()` 的用途。
- 國外：[Python：A Conceptual Overview of asyncio](https://docs.python.org/3.14/howto/a-conceptual-overview-of-asyncio.html)：核對事件迴圈、協程物件與任務的關係，以及協作排程的執行過程。
- 國外：[Python：PEP 492，Coroutines with async and await syntax](https://peps.python.org/pep-0492/)：核對原生協程函式與協程物件的定義，以及 `await` 的語義。

---

## [Q-3620] Python 列表與元組有什麼區別？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3620
- **考點聚焦**：序列可變性與巢狀物件。list可變、tuple的元素引用序列不可變，二者都可巢狀可變物件；固定記錄可用tuple，需增刪用list，可雜湊還取決於元素。

## 核心回答

列表 `list` 和元組 `tuple` 都是有序序列，都可以索引、切片、迭代和解包。**列表可以原地替換、增加或刪除元素；元組建立後各位置指向的物件固定。** 因此，待追加的一批任務適合用列表，固定形狀的座標、函式返回的兩個值可以用元組。如果需要透過欄位名錶達含義，可用 `namedtuple` 或其他有欄位名的記錄型別。

構造單元素元組時需要逗號，例如 `(42,)`。寫成 `(42)` 只是給整數加括號。

## 元組裡放了列表，還能改變嗎？

```python
jobs = ["build"]
snapshot = tuple(jobs)
jobs.append("test")
assert snapshot == ("build",)

tags = ["python"]
record = (tags, "draft")
tags.append("sql")
assert record == (["python", "sql"], "draft")
```

`snapshot` 固定了轉換當時頂層元素的順序和數量。建立 `record` 時，它和變數 `tags` 都引用同一個列表。透過 `tags.append` 改的是列表內部，`record[0]` 仍指向原來的列表。嘗試用 `record[0] = ["go"]` 替換元組的第一個元素，則會丟擲 `TypeError`。把列表轉為元組是淺層轉換，內層可變物件仍可能被共享。

一個容易忽略的區別是 `record[0] += ["go"]`。列表的原地加法先修改內部列表，接著 Python 嘗試把結果寫回元組的第一個位置，此時丟擲 `TypeError`。所以捕獲異常後，可能仍會看見已新增的 `"go"`。明確要修改內層列表時，用 `append` 或 `extend` 表達。

## 元組都能當字典鍵嗎？

列表不能直接當字典鍵，也不能當集合元素。內建元組要求每一項都可以雜湊，巢狀元組也按同樣的規則檢查。比如 `("east", 3)` 可以做鍵，`("east", [3])` 的列表元素不可雜湊，使用這個元組做鍵會丟擲 `TypeError`。選擇時先判斷是否允許原地變化、是否需要雜湊鍵，再考慮具體 Python 實現下的記憶體或執行時間。

## 參考資料

- 國內：[廖雪峰：使用 list 和 tuple](https://liaoxuefeng.com/books/python/basic/list-tuple/index.html)：參考列表的修改、單元素元組和持有可變物件的元組。
- 國內：[林子雨：Python 程式設計基礎教程，第 4 章](https://dblab.xmu.edu.cn/wp-content/uploads/2021/12/Chapter4-%E5%8E%A6%E9%97%A8%E5%A4%A7%E5%AD%A6-%E6%9E%97%E5%AD%90%E9%9B%A8-Python%E7%BC%96%E7%A8%8B%E5%9F%BA%E7%A1%80-%E7%AC%AC4%E7%AB%A0-%E5%BA%8F%E5%88%97%EF%BC%882022%E5%B9%B41%E6%9C%88%E7%89%88%E6%9C%AC%EF%BC%89.pdf#page=56)：採用列表、元組互轉和切片能力的對照。
- 國內：[清華大學出版社：Python 程式設計語言，第 2 版](https://www.tup.tsinghua.edu.cn/upload/books/yz/111418-01.pdf#page=34)：參考異質元素、索引和切片等共有的序列行為。
- 國內：[馬修：Python 內建容器型別](https://cloud.tencent.com.cn/developer/article/1775075)：參考把列表與數字元組用作字典鍵時的執行差異。
- 國外：[Python 官方術語表：Hashable](https://docs.python.org/3/glossary.html#term-hashable)：核對內建元組要求元素全部可雜湊。
- 國外：[Doug Hellmann：namedtuple](https://pymotw.com/3/collections/namedtuple.html)：核對具名元組保留索引訪問並支援欄位名。

---

## [Q-6503] Python 的可變與不可變物件如何影響別名、雜湊和函式傳參？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6503
- **考點聚焦**：物件可變性與引用別名。引數傳遞繫結到同一物件：改列表內容會被呼叫方看見，把引數重綁為新列表不會改呼叫方繫結；不可變物件的更新通常產生新物件。

## 核心回答

**賦值讓名字指向物件**。`b = a` 之後，兩個名字引用同一個物件。列表、字典這類可變物件能原地修改，所以透過 `b` 改列表，`a` 也能看到。字串、整數這類不可變物件本身不能改，給 `b` 賦另一個值只會改變 `b` 的繫結。字串的 `replace()` 返回結果，原字串保持原值。

函式引數也遵循這條規則。呼叫時形參繫結到實參物件。函式可以原地修改共享列表，但把形參重新綁到另一個列表，呼叫者的變數仍然指向原列表。元組不能更換成員引用，成員指向的物件還能按自己的型別改變。因此 `(1, [2])` 中的列表可以追加元素，但這個元組不能當字典鍵。

## 一次區分原地修改、重新繫結和雜湊

```python
def update(items, title):
    items.append("tea")
    items = ["local only"]
    title = title.replace("draft", "final")
    return items, title

items = ["cake"]
alias = items
title = "draft order"
local_items, revised_title = update(alias, title)
print(items, local_items)
print(title, revised_title)

key = ("order", items)
print(key)
try:
    hash(key)
except TypeError as error:
    print(type(error).__name__)

print({("order", ("cake", "tea")): "paid"}[("order", tuple(items))])
```

```text
['cake', 'tea'] ['local only']
draft order final order
('order', ['cake', 'tea'])
TypeError
paid
```

字典鍵和集合元素要求**可雜湊**，也就是物件的雜湊值在生命週期內穩定，相等的物件有相同的雜湊值。內建的 `list`、`dict` 和 `set` 不可雜湊。元組能否用作鍵取決於成員是否都可雜湊。使用者自定義物件也可以按身份比較和雜湊，即使它有可修改的欄位。

## 參考資料

- 國內：[廖雪峰：使用 list 和 tuple](https://liaoxuefeng.com/books/python/basic/list-tuple/index.html)：採用元組巢狀列表時外層引用固定、內層內容仍能改的對照。
- 國內：[大連東軟資訊學院：Python 引數傳遞教學案例](https://jw.neusoft.edu.cn/attachment/sites/item/2026_01/19_10/9ef7d9c560004c6c.pdf#page=9)：採用函式內修改原物件與重新繫結形參的案例。
- 國內：[阿里雲開發者社群：Python 字典的雜湊表底層實現](https://developer.aliyun.com/article/1615843)：採用字典鍵的雜湊穩定性約束和含列表的元組無法做鍵的例子。
- 國內：[阿里雲開發者社群：Java 開發者快速入門 Python](https://developer.aliyun.com/article/1269219)：採用基礎資料型別和元組成員物件的區分。
- 國外：[Python 3.14 Programming FAQ](https://docs.python.org/3.14/faq/programming.html#how-do-i-write-a-function-with-output-parameters-call-by-reference)：核對實參按賦值傳遞以及重綁形參不重綁呼叫方名稱。
- 國外：[Python 3.14 Glossary：hashable](https://docs.python.org/3.14/glossary.html#term-hashable)：核對雜湊要求、內建容器和預設按身份比較的自定義物件。

