---
title: "軟體工程基礎｜C/C++、Go 與編譯"
category: "software"
topic: "C/C++、Go 與編譯"
questionCount: 43
source: "https://github.com/didilili/mianstack"
---

# 軟體工程基礎｜C/C++、Go 與編譯

本原件完整彙整面棧 MianStack「**軟體工程基礎 → C/C++、Go 與編譯**」專題下全部 **43 篇已作答精華題解**（繁體中文版）。

---

## [Q-6448] C++ 型別轉換運算子如何選擇，dynamic_cast 有哪些條件？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6448
- **考點聚焦**：轉換目的與型別安全。static_cast做約定的靜態轉換，dynamic_cast在多型繼承中核執行時型別；失敗時指標返回null、引用拋bad_cast，const_cast和reinterpret_cast有各自用途。

## 核心回答

我先看轉換需要驗證什麼。做數值轉換或編譯器能按已知型別關係解釋的轉換，用 `static_cast`。要確認基類指標或引用實際指向哪種派生物件，用 `dynamic_cast`。只調整 `const` 或 `volatile` 限定用 `const_cast`，底層指標或地址表示轉換才考慮 `reinterpret_cast`。

`dynamic_cast` 做執行時向下轉換或交叉轉換時，源型別必須是多型類，例如有虛解構函式，非空源指標和源引用也必須指向有效的物件。空指標轉換後仍是空指標。執行時檢查能找到符合繼承關係的目標子物件才成功，否則指標版本返回 `nullptr`，引用版本丟擲 `std::bad_cast`。

## 四種轉換各用在哪裡？

| 運算子             | 常見用途                                                                | 要自己保證什麼                                                                                                                              |
| ------------------ | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `static_cast`      | 顯式數值轉換，例如 `static_cast<int>(3.75)`，或者轉到已知的基類         | 數值範圍要符合目標型別。滿足語法條件的向下轉換仍需要呼叫方保證物件確實含有相應派生物件，編譯透過無法驗證這一點                              |
| `dynamic_cast`     | 從基類探測派生型別，或從一個公開基類轉到完整物件的另一個公開基類        | 保證源物件生命週期有效並檢查失敗路徑。它無法用來判斷指標是否懸空                                                                            |
| `const_cast`       | 調整指標、引用的 cv 限定，例如適配把可變物件當成只讀檢視的舊介面        | 轉換後經該引用寫入只在底層物件本來可改時有定義。原本宣告為 `const` 的普通物件仍不能寫，實際為 `volatile` 的物件應透過保留該限定的表示式訪問 |
| `reinterpret_cast` | 某些底層指標型別間轉換，或者在實現支援時把物件指標轉成 `std::uintptr_t` | 能轉換指標並不代表能用新型別訪問原物件。解引用仍須遵守物件型別、對齊和生命週期規則                                                          |

例如把 `float*` 強轉為 `int*` 後讀出 `int`，無法保證滿足型別訪問規則。需要在大小相同等條件下把物件的表示複製為另一種值時，可以用 C++20 的 `std::bit_cast`。

## dynamic_cast 怎樣判斷成功？

以執行中的完整物件為例。一個 `Message*` 可以指向 `Event` 或 `Notice`。如果實際是 `Event`，執行時可以找到包含原 `Message` 子物件的唯一 `Event`，因此向下轉換成功。若這個 `Event` 同時公開繼承了 `Recordable`，也能從其 `Message` 子物件找到同一個完整物件中公開且無歧義的 `Recordable` 子物件，這叫交叉轉換。若收到的是 `Notice`，轉換為 `Event` 走失敗路徑。

公開且無歧義的向上轉換是另一種情況，編譯器可以直接確定繼承關係，源型別可以沒有虛擬函式，通常直接用隱式轉換即可。對一個有效的多型基類物件指標做 `dynamic_cast<void*>`，可以得到指向最派生物件的指標。在採用 Itanium C++ ABI 的實現裡，執行時轉換可以利用型別資訊和子物件位置完成檢查及指標調整，具體佈局由 ABI 決定。

下面的 C++17 程式驗證向下轉換、交叉轉換和兩種失敗形式。

```cpp
#include <iostream>
#include <typeinfo>

struct Message {
    virtual ~Message() = default;
};
struct Recordable {
    virtual ~Recordable() = default;
};
struct Event : Message, Recordable {
    int code = 42;
};
struct Notice : Message {};

int main()
{
    Event event;
    Notice notice;
    Message* yes = &event;
    Message* no = &notice;

    if (const auto* found = dynamic_cast<const Event*>(yes)) {
        std::cout << "event code: " << found->code << '\n';
    }
    std::cout << "side cast: "
              << (dynamic_cast<Recordable*>(yes) == static_cast<Recordable*>(&event)) << '\n';
    std::cout << "pointer failure: " << (dynamic_cast<Event*>(no) == nullptr) << '\n';
    try {
        (void)dynamic_cast<Event&>(*no);
    } catch (const std::bad_cast&) {
        std::cout << "reference failure: bad_cast\n";
    }

    std::cout << "numeric: " << static_cast<int>(3.75) << '\n';
    int value = 1;
    const int& view = value;
    const_cast<int&>(view) = 9;
    std::cout << "originally mutable: " << value << '\n';
}
```

實測輸出如下。

```text
event code: 42
side cast: 1
pointer failure: 1
reference failure: bad_cast
numeric: 3
originally mutable: 9
```

型別不匹配屬於正常分支時，指標形式便於判空。程式碼約定目標型別一定存在時，引用形式能把失約變成異常。如果呼叫方只是希望所有派生型別執行各自的行為，把操作放進基類的虛擬函式介面通常更直接。

## 參考資料

- 國內：[清華大學出版社教材「C++ 語言基礎」第 3 章](https://www.tup.tsinghua.edu.cn/upload/books/yz/068406-01.pdf#page=26)：正文采用數值顯式轉換和限定符調整的用途劃分。
- 國內：[TungChiaHui《C++ 型別轉換》](https://www.tungchiahui.cn/zh-cn/wiki/2023-10-05-cplusplus-jiao-xue/1900-c-lei-xing-zhuan-huan)：正文采用透過只讀引用訪問實際可修改物件的例子，以及底層指標轉換仍需守住訪問限制。
- 國內：[光風霽月《多繼承中的指標轉換》](https://www.cnblogs.com/jyyyyx/p/23402595)：正文采用同一完整物件的兄弟基類子物件說明交叉轉換，並提醒未經驗證的向下轉換風險。
- 國內：[miyanyan《C++ dynamic_cast 實現原理》](https://www.cnblogs.com/miyanyan/p/16789112.html)：正文采用區分執行時下行、交叉轉換與轉向完整物件地址的解釋，並將內部細節限定到具體 ABI。
- 國外：[C++ 工作草案 Dynamic cast](https://eel.is/c%2B%2Bdraft/expr.dynamic.cast)：正文采用靜態可判定的向上轉換、執行時檢查依據與兩種失敗形式。
- 國外：[C++ Core Guidelines C.146–C.148](https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines#c146-use-dynamic_cast-where-class-hierarchy-navigation-is-unavoidable)：正文采用把可能失敗的分支寫成指標檢測、把必需型別用引用表達的取捨。
- 國外：[cppreference reinterpret_cast conversion](https://en.cppreference.com/cpp/language/reinterpret_cast)：正文采用轉換指標與透過新型別訪問物件之間的區分，以及用 `std::bit_cast` 處理物件表示的選項。

---

## [Q-2763] 智慧指標適合什麼場景，shared_ptr 如何實現並解決迴圈引用？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2763
- **考點聚焦**：所有權、引用計數與迴圈依賴。用unique_ptr表達獨佔，shared_ptr用控制塊引用計數共享生命週期；強引用成環會無法歸零，把非擁有的一邊改weak_ptr打破環。

## 核心回答

智慧指標用物件的析構過程管理資源。**只有一方負責釋放，用 `std::unique_ptr`。多方都需要讓物件繼續存活，用 `std::shared_ptr`。只觀察共享物件，允許它先被銷燬，用 `std::weak_ptr`。**

同一所有權下的 `std::shared_ptr` 共用一個控制塊。複製一個擁有資源的 `std::shared_ptr` 會增加強引用計數，放棄所有權會減少計數。最後一個所有者離開時，控制塊負責銷燬物件或呼叫自定義刪除器。如果兩個物件互相持有 `std::shared_ptr`，外部所有者都退出後，兩邊仍各有一個強引用，無法觸發釋放。把只用於訪問的一邊改成 `std::weak_ptr`，就去掉了這條強引用。需要訪問時用 `lock()` 嘗試取得臨時的 `std::shared_ptr`。

## 先確定誰負責物件的生命週期

| 場景                                                     | 選型                                                                                                                 |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| 一個元件獨佔資源，交給另一個元件後由對方釋放             | 用 `std::unique_ptr`，透過移動交付所有權。帶自定義刪除器的 `std::unique_ptr` 也可以管理需要 `std::fclose()` 的檔案。 |
| 多個非同步任務會獨立結束，每個任務執行期間都要保住同一物件 | 各持有一份 `std::shared_ptr`，最後結束的所有者觸發資源釋放。                                                         |
| 回撥或子物件需要查詢共享物件，並接受它已經過期           | 儲存 `std::weak_ptr`。呼叫 `lock()` 成功後，持有返回值直到用完物件。                                                 |

如果函式僅在呼叫期間借用物件，呼叫方已保證這段時間內物件有效，通常傳引用即可。允許預設時可以傳裸指標。

## 控制塊怎樣管理資源

常見實現裡，一個 `std::shared_ptr` 儲存供 `get()` 返回的指標和控制塊指標。控制塊記錄強弱引用所需的計數，以及銷燬資源所需的資訊，例如被管理物件和自定義刪除器。**強引用歸零時結束物件的生命週期，最後的弱觀察者離開後才釋放仍保留的控制塊。** `std::make_shared()` 通常把物件和控制塊放進同一次記憶體分配，此時物件可以已經析構，但這整塊記憶體要等控制塊一起釋放。

直接複製已有的 `std::shared_ptr` 會沿用它的所有權。分別拿同一個裸指標構造兩個 `std::shared_ptr` 會建出兩個獨立控制塊，使用預設刪除器時可能重複刪除。同一個控制塊也能對應不同的 `get()` 值。比如透過別名構造讓 `std::shared_ptr<int>` 指向一個物件的 `int` 成員，同時繼續共享整個物件的所有權。

## 打破迴圈引用

下面的會話擁有流，流只需要在會話存活時找到它。若兩條邊都用 `std::shared_ptr`，兩個區域性所有者都離開後，會話和流的強引用計數仍各為 1。將流的回指設為 `std::weak_ptr` 後，會話可以先銷燬，仍由外部持有的流也可以從 `lock()` 的結果得知會話已過期。

下面用實線表示擁有物件、虛線表示觀察物件。修復後，流的回指仍可訪問會話，但不會阻止會話的強引用計數歸零。

```mermaid
flowchart TB
    accTitle: 将循环引用的一条强引用改为弱引用
    subgraph Cycle["修复前：两个对象互相拥有"]
        A["会话"] -->|"shared_ptr"| B["流"]
        B -->|"shared_ptr"| A
    end
    subgraph Fixed["修复后：会话拥有流"]
        C["会话"] -->|"shared_ptr"| D["流"]
        D -.->|"weak_ptr"| C
    end
```

```cpp
#include <iostream>
#include <memory>

struct Session;

struct Stream {
    std::weak_ptr<Session> session;
};

struct Session {
    std::shared_ptr<Stream> stream;
    ~Session() { std::cout << "session destroyed\n"; }
};

int main() {
    auto session = std::make_shared<Session>();
    auto stream = std::make_shared<Stream>();
    session->stream = stream;
    stream->session = session;

    std::cout << "owners before lock: " << session.use_count() << '\n';
    if (auto owner = stream->session.lock()) {
        std::cout << "owners during lock: " << owner.use_count() << '\n';
    }

    session.reset();
    std::cout << "can lock after reset: " << std::boolalpha
              << static_cast<bool>(stream->session.lock()) << '\n';
}
```

輸出為

```text
owners before lock: 1
owners during lock: 2
session destroyed
can lock after reset: false
```

## 常見追問

**`lock()` 已經是原子操作，為什麼訪問物件還可能要加鎖？** `lock()` 將檢查是否過期與取得共享所有權合成一次原子操作，保護的是接下來的物件生命週期。不同執行緒各自操作共享同一控制塊的不同 `std::shared_ptr` 例項時，庫會同步引用計數。若多個執行緒訪問同一個 `std::shared_ptr` 變數且至少有一個寫操作，可以用互斥鎖或 `C++20` 的 `std::atomic<std::shared_ptr<T>>`。對被管理物件的可變資料，仍要按資料自身的併發規則同步。

## 參考資料

- 國內：[清華大學韓文弢：所有權與結構化資料](https://lab.cs.tsinghua.edu.cn/rust/slides/02-own-struct.pdf#page=5)：參考第 5 頁用 RAII 解釋獨佔、共享及離開作用域時的資源管理。
- 國內：[山東理工大學 Vinci Wiki：22.9 智慧指標](https://vinci.sdut.edu.cn/wiki/2023-10-05-cplusplus-jiao-xue/2000-0900-zhi-neng-zhi-zhen)：借鑑雙向關係中擁有與觀察的區分，以及引數傳遞的例子，解釋哪一條邊應改用弱引用、何時可以僅傳引用。
- 國內：[陳碩：當解構函式遇到多執行緒](https://www.cnblogs.com/Solstice/archive/2010/02/10/dtor_meets_threads.html)：借鑑觀察者呼叫前先提升弱引用的做法，解釋為什麼要把 `lock()` 的返回值持有到本次訪問結束。
- 國內：[阿里雲開發者社群：C++ 智慧指標解析](https://developer.aliyun.com/article/1590752)：採用檔案關閉的例子說明 `std::unique_ptr` 可以透過自定義刪除器釋放檔案資源。
- 國外：[cppreference：std::shared_ptr](https://www.cppreference.com/cpp/memory/shared_ptr)：核對控制塊、別名指標、兩階段釋放以及不同例項共享所有權時的執行緒安全邊界。
- 國外：[C++ 工作草案：Class template shared_ptr](https://eel.is/c++draft/util.smartptr.shared)：核對複製和別名構造怎樣共享所有權，以及最後一個所有者怎樣觸發刪除操作。
- 國外：[C++ 工作草案：weak_ptr Observers](https://eel.is/c++draft/util.smartptr.weak.obs)：核對 `lock()` 的原子語義，以及物件過期時返回的空 `std::shared_ptr`。

---

## [Q-12262] C++ 原始碼如何經過編譯、連結和裝載，最終成為可執行指令？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-12262
- **考點聚焦**：翻譯階段與執行時裝載。串起預處理、編譯、彙編、連結和裝載，說明目標檔案、符號和動態庫怎樣參與執行。

## 核心回答

一份 `.cpp` 通常先經預處理形成翻譯單元，再做型別和語義檢查，生成目標平臺的指令。彙編後得到 `.o`，**這裡已經有機器碼**，但跨檔案的函式地址等資訊還要等連結。連結器組合目標檔案與庫，解析符號和重定位，生成帶有裝載資訊的可執行檔案。

啟動時，作業系統把可執行檔案中的段對映到程序的虛擬地址空間，準備初始棧等執行環境。動態連結的程式還需要動態連結器處理依賴庫和執行時地址。啟動程式碼和相應初始化執行後，才呼叫業務程式碼裡的 `main`。**生成機器指令、讓這些指令有可執行的記憶體地址、進入 `main`，分別發生在不同環節。**

## 從原始檔到可執行檔案

| 這一步做什麼                                     | 可以看到什麼                                                                                       |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| 預處理展開 `#include`、宏和條件編譯              | `-E` 輸出 `.ii`。標頭檔案中的函式宣告進了當前翻譯單元                                                |
| 編譯檢查語法、型別和語義，最佳化並選出目標平臺指令 | `-S` 輸出 `.s`。其中可以看到呼叫指令和目標符號                                                     |
| 彙編把指令編碼為機器碼                           | `-c` 生成 `.o`。其中有指令、符號表和重定位項                                                       |
| 連結歸併程式碼和資料，解析符號並處理重定位         | 連結靜態庫時，把本次用到的歸檔成員併入產物。連結共享庫時，可執行檔案記錄依賴和執行時需要處理的資訊 |

編譯器驅動可以一條命令完成前四步，中間檔案可以只存在於工具內部。目標檔案記錄符號和重定位，是因為單看當前翻譯單元只能知道要呼叫哪個函式，未必知道最終地址。

## 可執行檔案怎樣啟動？

在 Linux 的 ELF 中，程式頭的 `PT_LOAD` 給出需要對映的檔案範圍、目標虛擬地址以及許可權。程式碼段通常可讀、可執行，資料段通常可讀寫。對映是在建立記憶體訪問規則，頁面可以在訪問時按需調入；檔案的符號表或除錯資訊無需都對映到程序裡。

動態 ELF 程式如果宣告瞭 `PT_INTERP`，核心先把控制權交給它指定的直譯器，通常就是動態連結器。直譯器裝載依賴並完成啟動所需的重定位，再進入可執行檔案記錄的入口。以 Linux x86-64 的常見 glibc 程式為例，這個入口對應 `_start`，它將引數和 `main` 的地址交給 `__libc_start_main`。macOS 的 Mach-O 使用另一套檔案格式，下例中 `LC_MAIN` 直接指向 `_main`，但程序啟動後仍先執行 `dyld` 和初始化邏輯。

## 用一個動態庫看清三個邊界

下面用 macOS arm64 和 Apple Clang 驗證。先在空目錄建三個檔案。`answer.hpp` 只需寫一行 `int answer();`。

```cpp
// answer.cpp
#include "answer.hpp"
#include <cstdio>

namespace {
struct LibraryInit {
    LibraryInit() { std::puts("library init"); }
} library_init;
}

int answer() { return 42; }
```

```cpp
// main.cpp
#include "answer.hpp"
#include <cstdio>

#define SHOW(n) std::printf("main: %d\n", (n))

namespace {
struct ProgramInit {
    ProgramInit() { std::puts("program init"); }
} program_init;
}

int main() {
    SHOW(answer());
}
```

```sh
clang++ -std=c++17 -E main.cpp -o main.ii
clang++ -std=c++17 -S main.ii -o main.s
clang++ -c main.s -o main.o
clang++ -std=c++17 -c answer.cpp -o answer.o
clang++ -dynamiclib -Wl,-install_name,@loader_path/libanswer.dylib answer.o -o libanswer.dylib
clang++ main.o -L. -lanswer -o demo

nm -C main.o
otool -rv main.o
otool -L demo
otool -l demo
nm demo
./demo
```

- **目標檔案**。在 `main.ii` 中能找到 `answer` 的宣告和宏展開後的列印語句。在 `main.s` 中能看到呼叫 `answer` 的分支。`nm -C main.o` 顯示 `U answer()`，`otool -rv main.o` 還能找到引用該符號的分支重定位。
- **連結產物**。`otool -L demo` 顯示 `@loader_path/libanswer.dylib`。可執行檔案的 `LC_LOAD_DYLINKER` 指定 `/usr/lib/dyld`。本次 `__TEXT` 的檔案偏移是 0，首選虛擬地址是 `0x100000000`。把 `LC_MAIN` 的 `entryoff` 1516（`0x5ec`）加上去，得到 `0x1000005ec`，和 `nm` 看見的 `_main` 一致。這是檔案指定的地址，執行時還可能因地址空間隨機化而移動。
- **執行順序**。依賴庫與主程式的全域性物件在此構建中先後初始化，接著才列印 `main` 的結果。

```text
library init
program init
main: 42
```

只拿 `main.o` 連結時，構建階段會報 `answer()` 未定義。已經連結好 `demo` 後，臨時把依賴庫改名，啟動時會報 `Library not loaded`，三行輸出都還沒出現。恢復依賴後，原可執行檔案可以直接執行。

## 參考資料

- 國內：[蘇丙榲：GCC 工作流程](https://subingwen.cn/linux/gcc/)：正文采用分步觀察中間產物的辦法，以及驅動引數和各階段的對應關係。
- 國內：[Justin Yan：macOS 核心之系統如何啟動？](https://justinyan.me/post/3993)：正文采用用 `otool` 讀取 `LC_MAIN` 並從偏移與對映地址定位入口的辦法。
- 國內：[Helloted：APP 生成與執行（二）](https://developer.cloud.tencent.com/article/2017193?from=15425&frompage=seopage)：正文采用 Mach-O 依賴檢查與 `dyld` 先裝載和初始化、再進入 `main` 的啟動路徑。
- 國內：[ToBrightmoon：可執行程式的裝載與啟動](https://www.cnblogs.com/tobrightmoon/articles/19159448)：正文采用 ELF 程式頭、對映與按需分頁、執行時啟動程式碼的分層解釋。
- 國外：[Apple XNU：Mach-O loader.h](https://raw.githubusercontent.com/apple-oss-distributions/xnu/main/EXTERNAL_HEADERS/mach-o/loader.h)：核對 `LC_LOAD_DYLINKER`、`LC_MAIN`、段描述和 `entryoff` 的含義。
- 國外：[System V ABI：ELF Program Loading](https://gabi.xinuos.com/elf/07-pheader.html)：核對 `PT_LOAD`、`PT_INTERP`、段的許可權與裝載地址。
- 國外：[GNU C Library：x86-64 start.S](https://codebrowser.dev/glibc/glibc/sysdeps/x86_64/start.S.html)：核對啟動程式碼取初始引數並把 `main` 交給 `__libc_start_main` 的實際實現。

---

## [Q-16031] Go sync.Map 的底層實現原理是什麼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-16031
- **考點聚焦**：併發訪問與具體版本實現。說明讀寫路徑、資料組織和協調方式，結合所用 Go 版本解釋適用負載與普通 Map 加鎖的取捨。

## 核心回答

`sync.Map` 提供可併發訪問的鍵值對映，**內部結構要按 Go 版本說**。Go 1.23 用 `read` 和 `dirty` 兩張共享條目指標的表。讀命中 `read` 時不用拿互斥鎖，新增鍵通常進受鎖保護的 `dirty`，訪問慢路徑累積夠多就把 `dirty` 提升成新的 `read`。Go 1.24 預設改用併發雜湊字典樹。常規讀取沿原子指標查詢，修改主要鎖住要變動的節點，寫不同分支時較少爭同一把鎖。

介面約定保持一致。`LoadOrStore` 可以原子地決定一個鍵是否首次寫入，`Range` 允許遍歷期間更新，但結果不保證是同一時刻的快照。要維護多個鍵或其他欄位之間的約束，普通 `map` 配合鎖通常更容易把整個操作保護起來。

## Go 1.23：兩張表怎樣協作？

- **讀。** `Load` 先查原子釋出的 `read`。這張表的鍵到 `entry` 的對應關係釋出後固定，`entry` 內部的值指標仍可原子更新。若讀表沒找到鍵且 `amended` 表明 `dirty` 還有新鍵，先拿 `mu` 鎖，再重查 `read`，防止等待時另一個 goroutine 已經完成提升。仍有必要時才查 `dirty`，無論這一查有沒有找到都計一次 `miss`。
- **寫和刪。** 如果鍵已有可複用的 `read` 條目，可以原子更新其值。加入新鍵時走加鎖路徑。若此時沒有 `dirty`，會先遍歷 `read`，把仍可用的條目指標放進新建的 `dirty`，再加入新鍵。兩張表共享條目。刪除值時可以把條目的指標置空，重建 `dirty` 時跳過被清理的條目。
- **提升。** 慢路徑計數達到 `len(dirty)` 時，直接把現有 `dirty` 釋出為新 `read`，再清空 `dirty` 和計數。`Range` 也可以主動觸發提升。需要遍歷和淺複製的是**下一輪重建 `dirty`**。如果頻繁插入新鍵、交替遇到慢路徑，重建共享表和爭用同一把鎖都會影響延遲。

## Go 1.24：同一組操作怎樣走雜湊字典樹？

`sync.Map` 將操作交給 `internal/sync.HashTrieMap`。它計算鍵的雜湊值，每次取 4 位選一個子槽，每個內部節點最多 16 個子槽。兩個鍵的一段雜湊字首相同，就多分幾層。整個雜湊相同的不同鍵可以由葉子條目的溢位鏈區分。

| 操作            | Go 1.24 預設實現                                                                                               |
| --------------- | -------------------------------------------------------------------------------------------------------------- |
| `Load`          | 初始化後的常規路徑從根開始，原子載入對應子節點，到葉子再比較鍵。這裡無需拿節點的鎖，零值首次使用仍有初始化路徑 |
| `Store`／`Swap` | 查到候選子槽後鎖住它所在的內部節點，重新確認槽和節點狀態，再原子釋出修改後的條目或新分支                       |
| `Delete`        | 修改所在子槽，必要時逐級移除空分支。清理祖先時也會取得相應的鎖                                                 |

這樣消除了兩張表之間的提升和重建。若不同鍵的更新落在同一內部節點，仍會競爭該節點上的鎖。Go 1.24 當時還保留了構建時的 `GOEXPERIMENT=nosynchashtriemap` 回退開關，閱讀原始碼或解釋基準時也要確認實際構建條件。

## 哪些行為可以作為呼叫約定？

- 零值可以直接使用，開始使用後應透過原物件或其指標訪問。鍵必須可比較。`CompareAndSwap` 用於一個鍵，舊值也須可比較。
- 寫操作與觀察到該寫入的讀操作具備 Go 記憶體模型規定的先行關係。若值是指向可變物件的指標，後續對該物件內部欄位的讀寫仍需要自己的同步策略。
- `LoadOrStore(key, build())` 中的 `build()` 先按 Go 呼叫規則求值，再執行對映操作。即使已有該鍵，構造也可能已經完成。要把耗時載入合併，應另外協調載入過程。

下面兩次 `Store` 把先訪問的鍵由 0 改成 1，再改另一個鍵。`Range` 回撥卻可能從先訪問的鍵拿到 0、從後訪問的鍵拿到 1。用 `go run main.go` 執行，可復現這種跨時刻觀察。

```go
package main

import (
	"fmt"
	"sync"
)

func main() {
	var values sync.Map
	values.Store("left", 0)
	values.Store("right", 0)

	seen := make([]int, 0, 2)
	values.Range(func(key, value any) bool {
		seen = append(seen, value.(int))
		if len(seen) == 1 {
			other := "left"
			if key == "left" {
				other = "right"
			}
			values.Store(key, 1)
			values.Store(other, 1)
		}
		return true
	})
	fmt.Println("Range:", seen)

	builds := 0
	build := func() int {
		builds++
		return builds
	}
	values.LoadOrStore("candidate", build())
	actual, loaded := values.LoadOrStore("candidate", build())
	fmt.Printf("builds: %d, value: %v, loaded: %t\n", builds, actual, loaded)
}
```

```text
Range: [0 1]
builds: 2, value: 1, loaded: true
```

按訪問順序，兩個鍵實際經歷的是 `(0,0) → (1,0) → (1,1)`，從未同時處於 `(0,1)`。這個輸出在 Go 1.23.0 和 1.24.0 都能復現。對於寫一次讀多次的鍵，或 goroutine 主要操作互不相交的鍵集合，可以評估 `sync.Map`。如果業務要求拿到一致的雙鍵檢視，或同時更新對映與彙總計數，就把範圍擴大到同一個鎖保護的操作內。

## 參考資料

- 國內：[smallnest：Go 1.9 sync.Map 揭秘](https://colobu.com/2017/07/11/dive-into-sync-Map/)：正文采用讀表未命中後的加鎖複查、共享條目指標和空值標記，具體程式碼以 1.23 核對。
- 國內：[xiaorui.cc：《Golang 高階講義》sync.map](https://raw.githubusercontent.com/rfyiamcool/share_ppt/master/golang_advance.pdf#page=57)：正文采用把讀路徑、提升與下一輪重建分別講清的思路。
- 國內：[歐長坤：《Go 語言原本》11.7 併發安全雜湊表](https://golang.design/under-the-hood/zh-cn/part3concurrency/ch11sync/map/)：正文采用雙表與雜湊字典樹的演進、分支衝突及兩類典型負載的比較。
- 國內：[Tony Bai：Go 1.24 新特性前瞻，工具鏈和標準庫](https://tonybai.com/2024/12/17/go-1-24-foresight-part2/)：正文采用 1.24 預設實現切換及當時可選的構建回退開關。
- 國外：[Go 1.23.0：sync.Map 原始碼](https://raw.githubusercontent.com/golang/go/go1.23.0/src/sync/map.go)：核對原子讀表、`Load`、`Swap`、`missLocked`、`dirtyLocked` 以及 `Range` 和記憶體模型的公開約定。
- 國外：[Go 1.24.0：HashTrieMap 原始碼](https://raw.githubusercontent.com/golang/go/go1.24.0/src/internal/sync/hashtriemap.go)：核對取雜湊分段、子槽原子讀取、節點鎖、空分支回收及首次初始化。
- 國外：[Go 1.24 釋出說明：sync](https://go.dev/doc/go1.24#syncpkgsync)：核對修改互不相交鍵時的競爭變化和舊實現的回退條件。

---

## [Q-12005] shared_ptr 是否執行緒安全，多執行緒使用時有哪些風險？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-12005
- **考點聚焦**：控制塊、指標物件與被管理物件。分別分析引用計數更新、同一 shared_ptr 例項修改和底層物件訪問的保證，說明需要額外同步的部分。

## 核心回答

要看多個執行緒訪問的是**控制塊、同一個指標變數，還是指標指向的物件**。兩個執行緒各有一份 `std::shared_ptr`，哪怕它們共用控制塊，也可以各自複製、重置或析構，庫會正確地更新引用計數。兩個執行緒操作同一個 `std::shared_ptr` 變數，一個複製、另一個 `reset()`，就需要同步對該變數的讀寫。拿到安全的指標副本以後，物件的普通成員如果還有併發讀寫，仍需要物件自己的同步機制。

例如圖片快取熱更新時，讀執行緒可以在鎖內把當前指標複製一份，解鎖後繼續使用舊版圖片。寫執行緒釋出新物件，讀執行緒已經持有的副本會讓舊圖片活到本次讀取結束。這個做法適用於釋出後保持只讀的圖片。

## 怎麼判斷該保護哪裡

| 併發訪問                                                                                    | 判斷                                                                                                                                                                  |
| ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 執行緒 A 對自己的 `a` 做 `a.reset()`，執行緒 B 從自己持有的 `b` 複製，`a` 和 `b` 共享同一控制塊 | 可以各自執行。前提是兩個指標變數已經安全地交給各自執行緒。                                                                                                              |
| 執行緒 A 執行 `auto local = current;`，執行緒 B 執行 `current.reset()`                          | 兩邊訪問同一個變數且有寫入，需要用同一把鎖保護，或用支援 `C++20` 特化的庫把 `current` 宣告為 `std::atomic<std::shared_ptr<T>>`，透過 `load()`、`store()` 等介面訪問。 |
| 執行緒 A、B 分別持有副本，但都執行 `++p->hits`                                                | 兩邊更新同一個普通整數。應給這項狀態加鎖，或在單獨更新計數適合原子語義時用原子計數器。                                                                                |

按值捕獲得到獨立副本。若源 `current` 可能同時變化，建立捕獲副本的那一次讀仍要同步。引用計數通常使用原子操作實現，這些操作保證所有權更新正確，無須規定控制塊必須選哪種原子型別或無鎖演算法。

## 示例：讀取期間替換快取

```cpp
#include <iostream>
#include <memory>
#include <mutex>
#include <thread>

struct Image {
    int revision;
};

class ImageCache {
public:
    std::shared_ptr<const Image> snapshot() {
        std::lock_guard<std::mutex> lock(mutex_);
        return current_;
    }

    void publish(int revision) {
        auto next = std::make_shared<const Image>(Image{revision});
        std::lock_guard<std::mutex> lock(mutex_);
        current_.swap(next);
    }

private:
    std::mutex mutex_;
    std::shared_ptr<const Image> current_;
};

int main() {
    ImageCache cache;
    cache.publish(1);
    const auto old = cache.snapshot();

    std::thread writer([&cache] { cache.publish(2); });
    const int old_revision = old->revision;
    writer.join();

    std::cout << old_revision << ' ' << cache.snapshot()->revision << '\n';
}
```

輸出 `1 2`。讀執行緒的 `old` 持有舊版，新的 `snapshot()` 返回新版。寫執行緒在鎖內交換兩個指標，原指標留在區域性變數 `next` 中，鎖先釋放，隨後 `next` 放棄對舊版的所有權。

## 常見追問

**可以用 `use_count() == 1` 來判斷能否直接修改物件嗎？** 這個值只適合觀察所有者數量。比如另一執行緒可能隨即從 `std::weak_ptr` 成功 `lock()`，此前的 `1` 對接下來的訪問沒有互斥效果。獨佔修改要由鎖、明確的所有權交接或別的同步協議來保證。

**用 `std::atomic<std::shared_ptr<T>>` 之後還管什麼？** 它可原子地釋出或取得指標副本，適合釋出整份只讀快照。常規可使用預設記憶體序，顯式配置時可用 release 儲存、acquire 讀取它釋出的版本。若還要同時維護多個欄位的一致性，可在同一把鎖下更新它們，或將它們合成同一份不可變快照。原子特化本身也沒有通用的無鎖保證。

## 參考資料

- 國內：[陳碩：當解構函式遇到多執行緒](https://www.cnblogs.com/Solstice/archive/2010/02/10/dtor_meets_threads.html)：借鑑先在鎖內取得獨立副本、解鎖後使用物件的寫法，用於示例中的快取快照。
- 國內：[騰訊雲專區：C++ 常見避坑指南](https://brands.cnblogs.com/tencentcloud/p/18946)：借鑑跨執行緒按值捕獲和引用捕獲的對照，區分副本的建立與建立後各執行緒的獨立操作。
- 國內：[01y：位元組 C++ 二面中的 shared_ptr 追問](https://www.cnblogs.com/chenyong410/articles/22684741)：用手寫計數的併發追問解釋共享計數與指標包裝例項都有哪些會被修改的狀態。
- 國內：[非法關鍵字：深入理解 std::shared_ptr](https://www.cnblogs.com/linxmouse/p/18525086)：借鑑共享計數器示例，說明即使每個執行緒已有自己的指標副本，對普通成員自增仍要同步。
- 國外：[Microsoft Learn：C++ 標準庫中的執行緒安全](https://learn.microsoft.com/zh-cn/cpp/standard-library/thread-safety-in-the-cpp-standard-library?view=msvc-170)：核對同一指標變數存在併發寫入與不同副本分別讀寫時的保證。
- 國外：[cppreference：std::atomic&lt;std::shared_ptr&gt;](https://www.cppreference.com/cpp/memory/shared_ptr/atomic2)：核對 `C++20` 的原子載入和儲存，以及原子操作與無鎖實現的區別。
- 國外：[C++ 工作草案：shared_ptr Observers](https://eel.is/c++draft/util.smartptr.shared.obs)：核對 `use_count()` 的同步邊界和 `weak_ptr::lock()` 對計數的影響。

---

## [Q-8752] C++11、C++14、C++17 有哪些主要新特性？

- **難度**：進階 ｜ **題型**：概念解釋 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-8752
- **考點聚焦**：語言版本與工程用途。按版本說明常用特性及解決的問題，區分標準支援與編譯器實現。

## 核心回答

**C++11 引入移動語義、Lambda、智慧指標和標準執行緒庫，改變了資源管理和併發程式碼的寫法。C++14 補上泛型 Lambda、初始化捕獲和 `make_unique` 等常用能力。C++17 用結構化繫結、`if constexpr` 和 `optional` 等工具簡化資料訪問、泛型分支及結果表達。**

| 版本  | 常用語言特性                                                                                                                                                                     | 常用標準庫特性                                                                                                                                                                                          |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C++11 | `auto` 用於型別推導，範圍 `for` 簡化遍歷，Lambda 可以就地寫回撥。右值引用和移動語義允許物件轉移資源。                                                                            | `unique_ptr`、`shared_ptr`、`weak_ptr` 表達所有權或觀察關係。`std::thread`、`std::mutex`、`std::atomic` 提供標準併發工具。                                                                              |
| C++14 | 泛型 Lambda 的引數可以寫 `auto`。初始化捕獲可以寫 `[owned = std::move(ptr)]`，把資源交給閉包。`constexpr` 函式的限制放寬，可在合適的常量求值中使用區域性變數和迴圈。               | `std::make_unique<T>(...)` 構造物件並交由 `unique_ptr` 持有。`unique_ptr` 本身在 C++11 就已提供。                                                                                                       |
| C++17 | 用 `auto [it, inserted]` 給成組返回的值起名字。模板中的 `if constexpr` 可以在例項化時捨棄依賴模板引數且不適用的分支。同型別純右值可直接構造到結果位置，例如函式返回 `Widget{}`。 | `std::optional<T>` 表示結果可能缺失。`std::variant` 表示值來自預先列出的幾種型別之一。`std::string_view` 是不持有字元儲存的只讀檢視，使用期間底層資料須有效。`std::filesystem` 提供路徑與檔案操作介面。 |

## 在程式碼裡怎麼體現？

比如批處理結果可能還沒生成。用 `optional` 表達“暫時無結果”，有結果時透過結構化繫結讀取成功和失敗的條數。

```cpp
#include <iostream>
#include <optional>
#include <utility>

std::optional<std::pair<int, int>> batch_result(bool ready) {
    if (!ready) {
        return std::nullopt;
    }
    return std::pair<int, int>{18, 2};
}

int main(int argc, char**) {
    if (const auto result = batch_result(argc > 1)) {
        const auto& [succeeded, failed] = *result;
        std::cout << succeeded << " succeeded, " << failed << " failed\n";
    } else {
        std::cout << "pending\n";
    }
}
```

用 `-std=c++17` 編譯後，無引數執行輸出 `pending`，傳一個引數輸出 `18 succeeded, 2 failed`。`const auto&` 把兩個名字繫結到 `result` 裡的資料，避免複製這個結果。

實際專案裡，語言模式、編譯器前端和標準庫版本都影響能否使用某項功能。GCC 和 Clang 可顯式選 `-std=c++17`。若程式碼需支援多個工具鏈，可以對照各自的實現表，並在包含 `<optional>` 後檢查 `__cpp_lib_optional` 這類特性宏。

## 參考資料

- 國內：[歐長坤：現代 C++ 教程·語言執行期的強化](https://changkun.de/modern-cpp/zh-cn/03-runtime/)：採用 C++11 Lambda 用於就地定義函式，以及移動語義用於資源轉移的講解。
- 國內：[蘇丙榲：泛型 Lambda 以及捕獲變數的增強](https://subingwen.cn/cpp/lambda-ex/)：參考 C++14 泛型引數和把獨佔資源移進閉包的例子。
- 國內：[KAS：C++17 新特性](https://kas030.github.io/mkdocs-blog/languages/cpp/features/cpp17/)：採用結構化繫結、同型別純右值和 `optional` 結果缺失的解釋。
- 國內：[清華大學韓文駿：資料結構與演算法·字串](https://pacman.cs.tsinghua.edu.cn/~hanwentao/dsa/04-string-handout.pdf#page=22)：參考 `string_view` 的只讀、非持有語義。
- 國外：[Clang：C++ Programming Language Status](https://clang.llvm.org/cxx_status.html)：按編譯器實現表核對各版語言特性和標準模式引數。
- 國外：[WG21 P0096R5：Feature-testing recommendations for C++](https://www.open-std.org/jtc1/sc22/wg21/docs/papers/2017/p0096r5.html)：核對標準庫特性的引入版本、對應標頭檔案和特性宏。
- 國外：[LLVM libc++：C++17 Status](https://libcxx.llvm.org/Status/Cxx17.html)：參考標準庫單獨跟蹤採納和實現這兩個時間點的方式。

---

## [Q-24223] C++ 的四種顯式型別轉換各用於什麼場景？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-24223
- **考點聚焦**：比較 static_cast、dynamic_cast、const_cast 和 reinterpret_cast。

## 核心回答

**普通值轉換用 `static_cast`，從多型基類向下轉換並想檢查實際型別時用 `dynamic_cast`，調整 `const` 或 `volatile` 限定用 `const_cast`，底層指標與整數等表示轉換用 `reinterpret_cast`。**

| 運算子             | 適用場景                                                                                           | 要核對的條件                                                                                                                             |
| ------------------ | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `static_cast`      | 例如把 `double` 顯式轉成 `int`，或者在編譯器允許的繼承關係中轉換指標。                             | 檢查的是型別規則。數值轉換仍可能失去精度或超出範圍。對合法繼承關係做向下轉換時，呼叫方必須保證非空指標實際指向對應派生物件的基類子物件。 |
| `dynamic_cast`     | 手裡只有多型基類的指標或引用，要判斷物件是否有目標派生型別，也可在滿足條件時跨繼承分支轉換。       | 涉及執行時檢查的轉換要求源型別是多型型別。檢查失敗時，指標形式返回 `nullptr`，引用形式丟擲 `std::bad_cast`。                             |
| `const_cast`       | 例如為了適配舊介面，從指標或引用上去掉只讀限定。                                                   | 如果物件本身是以 `const` 定義的，透過轉換結果寫它依然是未定義行為。物件本來可寫、只是當前使用了只讀檢視時，可以透過適當轉換恢復寫入。    |
| `reinterpret_cast` | 例如在支援 `std::uintptr_t` 的平臺上，按底層介面要求把物件指標轉為足夠大的整數，再轉回原指標型別。 | 轉換之後的地址能否解引用，還要由實際物件型別、對齊和生命週期決定。轉換本身不會把原物件變成另一個型別的物件。                             |

普通的公有、無歧義向上轉換通常可隱式完成，例如由 `FileReader*` 轉成 `Reader*`。兩個無關型別之間即便能用 `reinterpret_cast` 轉換指標，也不能因此按目標型別訪問原物件。

## 程式碼裡怎樣辨認結果？

```cpp
#include <cstdint>
#include <iostream>
#include <typeinfo>

struct Reader {
    virtual ~Reader() = default;
};

struct FileReader : Reader {};
struct TextReader : Reader {};

int main() {
    FileReader file;
    TextReader text;
    Reader& selected = file;
    Reader& other = text;

    std::cout << static_cast<int>(3.8) << '\n';
    std::cout << std::boolalpha
              << (dynamic_cast<FileReader*>(&selected) == &file) << ' '
              << (dynamic_cast<FileReader*>(&other) == nullptr) << '\n';
    try {
        (void)dynamic_cast<FileReader&>(other);
    } catch (const std::bad_cast&) {
        std::cout << "bad_cast\n";
    }

    int count = 1;
    const int& view = count;
    const_cast<int&>(view) = 2;

    const auto address = reinterpret_cast<std::uintptr_t>(&count);
    const auto restored = reinterpret_cast<int*>(address);
    std::cout << count << ' ' << (restored == &count) << '\n';
}
```

在提供 `std::uintptr_t` 的環境中，輸出是 `3`、`true true`、`bad_cast`、`2 true`，各佔一行。最後的 `true` 表明同一指標經足夠大的整數往返後保持原值，整數表示本身取決於實現。

帶名字的轉換讓閱讀者能看到具體意圖。`(T)x` 這種 C 風格寫法可能選中不同的轉換規則，甚至組合去限定與其他轉換。比如要把浮點分數截成整數，用 `static_cast<int>(score)` 直接告訴讀者這是數值轉換，需要時先檢查可表示範圍。

## 參考資料

- 國內：[OpenHarmony：C++ 程式設計規範](https://github.com/openharmony/docs/blob/master/zh-cn/contribute/OpenHarmony-cpp-coding-style-guide.md#类型转换)：採用明確命名轉換規則及真正常量無法寫入的介面約束。
- 國內：[CPP-Interview：C++ 四種型別轉換](https://swartzmss.github.io/CPP-Interview/language/type_conversion/)：參考指標和引用轉換各自有怎樣的失敗表現。
- 國內：[山東理工大學 Vinci Wiki：C++ 型別轉換](https://vinci.sdut.edu.cn/wiki/2023-10-05-cplusplus-jiao-xue/1900-c-lei-xing-zhuan-huan)：參考按用途選運算子及舊介面、底層表示的場景。
- 國內：[晨的面試覆盤：從型別轉換到連結模型](https://waiting.org.cn/posts/ruanniu-cpp-first-interview)：採用先核對數值範圍再顯式轉換的順序。
- 國外：[C++ 工作草案：Static cast](https://eel.is/c++draft/expr.static.cast)：核對普通轉換、繼承指標和錯誤向下轉換的邊界。
- 國外：[C++ 工作草案：Dynamic cast](https://eel.is/c++draft/expr.dynamic.cast)：核對執行時檢查、跨分支和指標或引用失敗行為。
- 國外：[C++ 工作草案：Reinterpret cast](https://eel.is/c++draft/expr.reinterpret.cast)：核對指標與足夠大的整數往返的條件。

---

## [Q-15936] C++ 繼承關係下，建構函式和解構函式按什麼順序執行？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-15936
- **考點聚焦**：基類成員與物件生命週期。按基類、成員和派生類追蹤構造及逆序析構，說明虛繼承和異常構造等邊界。

## 核心回答

構造一個完整的派生類物件時，先初始化**虛基類**，再初始化**直接非虛基類**和**非靜態資料成員**，最後執行派生類建構函式體。直接基類按繼承列表中的宣告順序，資料成員按類裡的宣告順序。初始化列表寫反了也改變不了這個順序。

正常析構先執行派生類解構函式體，再逆序析構成員、直接非虛基類，最後析構虛基類。菱形繼承裡的兩條路徑若都虛繼承同一個基類，完整物件中只有一份這個虛基類子物件，由最派生類負責初始化和銷燬。存在多個虛基類時，按繼承圖的深度優先、從左到右遍歷順序確定初始化順序，「左到右」取自各層的基類宣告列表。

## 沿著一份物件的日誌看順序

下面的 `Device` 讓 `Left` 和 `Right` 共用一份 `Shared`。第一次構造成功並正常銷燬，第二次在初始化 `second` 時拋異常。

```cpp
#include <iostream>
#include <stdexcept>

struct Shared {
    explicit Shared(int id) { std::cout << "+shared " << id << '\n'; }
    ~Shared() { std::cout << "-shared\n"; }
};
struct Left : virtual Shared {
    Left() : Shared(1) { std::cout << "+left\n"; }
    ~Left() { std::cout << "-left\n"; }
};
struct Right : virtual Shared {
    Right() : Shared(2) { std::cout << "+right\n"; }
    ~Right() { std::cout << "-right\n"; }
};
struct Part {
    const char* name;
    explicit Part(const char* label, bool fail = false) : name(label)
    {
        if (fail) {
            std::cout << "!" << name << '\n';
            throw std::runtime_error("part construction failed");
        }
        std::cout << "+" << name << '\n';
    }
    ~Part() { std::cout << "-" << name << '\n'; }
};
struct Device : Left, Right {
    Part first, second;
    explicit Device(bool fail)
        : Shared(42), Left(), Right(), first("first"), second("second", fail)
    {
        std::cout << "+device\n";
    }
    ~Device() { std::cout << "-device\n"; }
};

int main()
{
    { Device ready(false); }
    std::cout << "-- failure --\n";
    try {
        Device incomplete(true);
    } catch (const std::runtime_error&) {
        std::cout << "caught\n";
    }
}
```

用 C++17 編譯執行，輸出如下。

```text
+shared 42
+left
+right
+first
+second
+device
-device
-second
-first
-right
-left
-shared
-- failure --
+shared 42
+left
+right
+first
!second
-first
-right
-left
-shared
caught
```

完整物件是 `Device`，所以日誌只出現一次 `+shared 42`。構造 `Device` 的基類子物件時，`Left()` 裡的 `Shared(1)` 和 `Right()` 裡的 `Shared(2)` 會被忽略。若單獨構造一個完整的 `Left`，則由 `Left` 初始化 `Shared(1)`。

把示例的初始化列表改寫為 `Shared(42), Right(), Left(), second("second", fail), first("first")`，實際順序依然是 `Left → Right → first → second`。成員初始化表示式有依賴時，應當把被依賴的成員宣告在前，調整列表的書寫順序無法修復問題。

## 構造到一半拋異常怎麼辦？

這個例子裡的普通非委託構造失敗後，已完成初始化的子物件按完成順序的逆序析構。第二次構造中，`second` 自己就拋了異常，所以它的解構函式體和 `Device` 的解構函式體均不會執行。已完成構造的 `first`、`Right`、`Left` 和共享的 `Shared` 依次清理。如果先取得檔案控制代碼、鎖或堆記憶體，可以讓已構造的 RAII 成員擁有它，後續步驟拋異常時就能沿這條清理路徑釋放資源。

## 參考資料

- 國內：[林銳《高質量 C++/C 程式設計指南》9.3 構造和析構的次序](https://cugwhp.github.io/OOPCPP/Reference/%E7%BC%96%E7%A0%81%E8%A7%84%E8%8C%83/%E6%9E%97%E9%94%90%E3%80%8A%E9%AB%98%E8%B4%A8%E9%87%8FC%2B%2B%E7%BC%96%E7%A8%8B%E6%8C%87%E5%8D%97%E3%80%8B.pdf#page=72)：正文采用成員宣告順序固定、從而能統一逆序清理的解釋。
- 國內：[高飛主編《C++ 與資料結構》第 4 版](https://yun.weicheng.men/Book/C%2B%2B%E4%B8%8E%E6%95%B0%E6%8D%AE%E7%BB%93%E6%9E%84.pdf#page=106)：正文采用第 4 章示例中最派生類初始化虛基類、忽略中間類虛基類初始化器的規則。
- 國內：[王陸 C++ 派生類建構函式和解構函式](https://www.cnblogs.com/wkfvawl/p/10738409.html)：正文采用基類和成員構造先於派生類建構函式體的分步觀察。
- 國內：[Losyi 辜老師的 C++ 課堂筆記](https://www.cnblogs.com/losyi/articles/18423487)：正文采用第 10.4 節先找虛基類，再按繼承列表和成員宣告追蹤實際構造的做法。
- 國外：[C++ 工作草案 Initializing bases and members](https://eel.is/c%2B%2Bdraft/class.base.init)：正文采用普通構造的四步順序、虛基類遍歷順序與中間類初始化器規則。
- 國外：[C++ 工作草案 Destructors](https://eel.is/c%2B%2Bdraft/class.dtor)：正文采用解構函式體先執行、基類和成員子物件按構造完成的逆序析構的規則。
- 國外：[cppreference Throwing exceptions](https://en.cppreference.com/cpp/language/throw)：正文采用 Stack unwinding 一節的構造失敗清理規則，並限定在非委託構造的場景。

---

## [Q-2860] 靜態庫與動態庫有何區別，程式如何定位動態庫函式？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2860
- **考點聚焦**：連結、裝載與符號解析。靜態庫程式碼在連結時併入產物，動態庫執行時裝載共享；載入器按平臺規則找到庫並解析重定位符號，延遲繫結等行為依系統。

## 核心回答

**靜態庫在構建時把用到的目標檔案併入連結產物，動態庫保留為獨立檔案，由動態連結器在執行時裝載並解析符號。** 以 `Linux` 的 `ELF` 為例，程式要呼叫共享庫裡的函式，先要找到並對映對應的 `.so`，再要在可見的動態符號裡找到函式定義。動態連結器根據重定位記錄把執行時地址填到呼叫路徑使用的位置。顯式載入外掛時，程式可以用 `dlopen()` 開啟庫，再用 `dlsym()` 按名字取得函式地址。

## 構建和部署有什麼差別？

|            | 靜態庫 `.a`                                                                | 動態庫 `.so`                                                                                                                        |
| ---------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 連結產物   | `.a` 是目標檔案歸檔。連結器通常按需提取歸檔成員，將其程式碼和資料併入產物。  | 對啟動時就依賴的共享庫，連結器會寫入 `DT_NEEDED` 等資訊，保留待執行時處理的符號和重定位。                                           |
| 部署與更新 | 執行時無需提供這個歸檔。替換庫的實現後，通常要重新連結併發布使用它的產物。 | 部署要提供相容的共享庫。保持庫標識與 `ABI` 相容時，更新庫後重新啟動程式，通常無需重新連結。同一檔案的只讀內碼表也可由多個程序共享。 |

對某個庫採用靜態連結，程式仍可動態依賴其他庫。共享內碼表的各程序通常仍有各自的可寫全域性資料。

## 動態連結器怎樣從庫名找到呼叫地址？

1. **找檔案。** 程式啟動時，動態連結器遞迴處理 `DT_NEEDED`。以常見的 `glibc` 為例，不帶斜槓的庫名按執行時搜尋規則處理，其中會用到 `LD_LIBRARY_PATH`、`DT_RUNPATH`、快取和預設目錄等。連結命令的 `-L` 負責構建時搜尋。把庫與程式一起部署時，可為程式寫入含 `$ORIGIN` 的執行時搜尋路徑。
2. **找定義。** 對映共享物件後，動態連結器按符號查詢範圍，依據名字以及需要時的符號版本，查詢可見的定義。動態符號資訊通常由 `.dynsym` 與 `.dynstr` 提供。對於普通函式，定義所在庫的裝載偏移加上符號值就能得到執行時地址。地址確定後，再按重定位記錄填到所需位置。
3. **跳過去。** 以傳統的 `x86-64 ELF` 外部函式呼叫為例，呼叫點先進入 `PLT` 跳板，跳板透過 `GOT` 中的槽間接跳轉。延遲繫結時，槽最初把呼叫引向解析器，解析器找到目標後回填地址，後續呼叫經該槽跳到目標函式。立即繫結時，這類槽在裝載階段就填好了，例如可以用 `-Wl,-z,now` 請求立即繫結。符號名稱、重定位位置和繫結後的地址分別來自不同的表項。

顯式載入使用 `dlopen()` 返回的控制代碼呼叫 `dlsym(handle, "answer")`。在 `glibc` 中，使用具體控制代碼時查詢範圍包含該庫和它自動裝載的依賴。呼叫前用 `dlerror()` 清掉舊錯誤，呼叫後再取錯誤，可區別查詢失敗與符號值恰好為零。呼叫函式要用正確的函式指標型別，並保證使用期間庫仍有效。用 `C++` 構建供外掛宿主查詢的入口時，通常讓入口符號對外可見，並用 `extern "C"` 宣告，宿主就能按約定的入口名查詢。

## 怎樣確認一個函式是從庫裡動態解析的？

在 `Linux` 下，可以用同一個函式分別連結歸檔和共享庫，再檢查兩份產物。

```bash
printf 'int answer(void) { return 42; }\n' > answer.c
printf 'int answer(void); int main(void) { return answer() != 42; }\n' > main.c

cc -c answer.c -o answer.o
ar rcs libanswer.a answer.o
cc main.c ./libanswer.a -o from_archive

cc -shared -fPIC answer.c -Wl,-soname,libanswer.so -o libanswer.so
cc main.c -L. -lanswer -Wl,-rpath,'$ORIGIN' -o from_shared

readelf -dW from_shared | grep libanswer.so
readelf -rW from_shared | grep answer
nm from_archive | grep ' T answer$'
```

共享庫版本的動態段會列出 `libanswer.so` 依賴，重定位資訊會給出對 `answer` 的引用。歸檔版本里，`nm` 的 `T answer` 表示產物已經包含該函式的程式碼定義。排查“找不到庫”時先查檔案搜尋路徑。庫已經找到但符號缺失時，查 `readelf --dyn-syms -W libanswer.so` 裡的實際匯出，再核對名字、版本和介面。

## 參考資料

- 國內：[蘇丙榲：Linux 靜態庫和動態庫](https://subingwen.cn/linux/library/)：採用 `.a` 的構建步驟，以及構建期和執行期庫搜尋的區別。
- 國內：[Fourstring：A Guide to Linking and Loading ELF Files](https://fourstring.github.io/ya-elf-guide/guide_zh)：採用按需提取歸檔內容及 `PLT`、`GOT`、重定位記錄的分工。
- 國內：[Lfan-ke：動態連結、靜態連結、ELF 檔案、EXE 檔案](https://rcore-os.cn/blog/2025/07/10/Lfan-ke%EF%BC%9A%E5%8A%A8%E9%9D%99%E6%80%81%E9%93%BE%E6%8E%A5%E7%AC%94%E8%AE%B0/)：參考用二進位制工具觀察動態依賴和重定位。
- 國內：[Cedar：ELF 檔案分析之三 · 動態連結](https://cedar-renjun.github.io/2015/11/02/elf-format-3/)：參考符號首次解析和後續呼叫的兩段走向。
- 國外：[Linux man-pages：ld.so(8)](https://man7.org/linux/man-pages/man8/ld.so.8.html)：核對 `glibc` 裝載語義、執行時查詢規則和 `$ORIGIN`。
- 國外：[Linux man-pages：dlopen(3)](https://man7.org/linux/man-pages/man3/dlopen.3.html)：核對顯式裝載、連結模式與庫的生命週期。
- 國外：[Linux man-pages：dlsym(3)](https://man7.org/linux/man-pages/man3/dlsym.3.html)：核對控制代碼符號查詢範圍和 `dlerror()` 的判斷方式。

---

## [Q-6478] C/C++ inline 的語言含義與編譯器內聯最佳化有什麼區別？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6478
- **考點聚焦**：多重定義與呼叫最佳化。inline 主要涉及定義與連結規則，編譯器仍可拒絕展開或內聯未標註函式；比較實際彙編與程式碼體積，再判斷呼叫開銷是否減少。

## 核心回答

**判斷 `inline` 要分兩件事。先看語言規則允許在哪裡定義函式，再看編譯器有沒有在呼叫處展開。** 在傳統的 C++ 標頭檔案場景，具有外部連結的 `inline` 函式可以在多個翻譯單元裡提供符合單一定義規則的定義，程式仍把它們視為同一個函式實體。C99 的外部定義規則不同，不能直接照搬這個寫法。真正的內聯展開由最佳化器決定，標了 `inline` 的呼叫可以保留，沒標的短函式也可以展開。

## 標頭檔案裡的 inline 會怎樣參與連結？

| 形式                    | 跨翻譯單元的含義                                                                                                                                                                                                            |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C++ 的外部連結 `inline` | 多個原始檔可以包含同一個定義，使用它的翻譯單元要能看到定義。預處理後的定義要符合 ODR，例如使用同一串記號且名字解析符合一致性要求。函式地址相同，函式體中的靜態區域性變數也由這些呼叫共享。                                    |
| C99 的 `static inline`  | 函式有內部連結。每個包含標頭檔案的翻譯單元有自己的函式實體，適合只在各檔案中使用的小工具函式。                                                                                                                                |
| C99 的外部連結 `inline` | 如果一個翻譯單元內的檔案作用域宣告都用了 `inline` 且沒有 `extern`，該定義只提供內聯版本。程式使用這個外部連結函式時，要另外提供一份外部定義。若漏掉它，實際生成呼叫時可能連結失敗。GNU89 擴充套件的規則有差異，要核對編譯模式。 |

例如把下面的三個檔案放在同一目錄。

```cpp
// step.hpp
#ifndef STEP_HPP
#define STEP_HPP
inline int step(int value) { return value + 3; }
#endif

// a.cpp
#include "step.hpp"
auto from_a() -> int (*)(int) { return &step; }

// main.cpp
#include <iostream>
#include "step.hpp"
auto from_a() -> int (*)(int);
int main() {
    std::cout << step(3) << ' ' << std::boolalpha << (from_a() == &step) << '\n';
}
```

用 `clang++ -std=c++17 -O0 a.cpp main.cpp -o example` 編譯，輸出 `6 true`。關閉最佳化仍能連結，兩個翻譯單元拿到的是同一個函式地址。

## 怎樣知道一個呼叫有沒有展開？

把這段程式碼儲存為 `calls.cpp`，用 `clang++ -O0 -S calls.cpp -o calls-O0.s` 和 `clang++ -O2 -Rpass=inline -S calls.cpp -o calls-O2.s` 比較兩個呼叫點，也可以直接讀最佳化備註。

```cpp
inline int marked(int value) { return value + 3; }
int ordinary(int value) { return value + 3; }

extern "C" int call_marked(int value) { return 2 * marked(value); }
extern "C" int call_ordinary(int value) { return 2 * ordinary(value); }
```

在本地 Apple Clang 21 的 arm64 輸出中，`-O0` 時兩個呼叫點都保留 `bl` 指令，`-O2` 時兩個呼叫點都展開，包括未標註的 `ordinary`。Makefile 裡可以調整最佳化級別或開啟連結時最佳化，但不能靠 `inline` 判斷某處呼叫已經展開。展開會減少呼叫開銷，也能給常量傳播等最佳化創造機會。大函式在許多呼叫點展開可能增大程式碼體積和指令快取壓力，要結合實際構建的彙編、體積和效能決定是否有收益。

## 參考資料

- 國內：[KAS：C / C++ static 與 inline](https://kas030.github.io/mkdocs-blog/languages/cpp/c-cpp-static-and-inline/)：參考普通標頭檔案多翻譯單元、同一函式地址和函式體內靜態變數的例子。
- 國內：[Kavin：從 C++ 到彙編](https://kavinchan13.github.io/tech-notes/cpp/cpp_to_assembly.html)：參考使用 `-S` 對照不同最佳化級別，以及自動內聯可能消去呼叫。
- 國內：[嵌入式學習工作室：模板、inline 與 ODR](https://awesome-embedded-learning-studio.github.io/Tutorial_AwesomeModernCPP/compilation/07-templates-inline-odr)：參考符號表與彙編指令的兩種驗證，以及關閉最佳化時標註函式仍保留呼叫。
- 國內：[阿加：gcc 之 inline](https://www.cnblogs.com/openix/archive/2012/11/18/2775625.html)：參考 `static inline`、ISO C99 和舊 GNU C 模式的外部定義差異。
- 國外：[C++ 工作草案：The inline specifier](https://eel.is/c++draft/dcl.inline)：核對同一實體、地址、跨翻譯單元定義和不保證展開。
- 國外：[Clang：Language Compatibility](https://clang.llvm.org/compatibility.html#inline)：核對 C99 只提供內聯版本時可能出現的未定義符號。
- 國外：[Clang：Compiler User’s Manual](https://clang.llvm.org/docs/UsersManual.html#options-to-emit-optimization-remarks)：核對 `-Rpass=inline` 最佳化備註的用法。

---

## [Q-12248] C++ 程式產生 Core Dump 後，如何定位崩潰原因？

- **難度**：進階 ｜ **題型**：故障排查 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-12248
- **考點聚焦**：崩潰現場與符號化。保留二進位制、符號和轉儲，檢查執行緒棧、暫存器及物件狀態，結合記憶體生命週期推導原因並構造迴歸。

## 核心回答

我會先把 core、崩潰時的可執行檔案、共享庫和對應除錯符號配齊，再用 GDB 確認終止訊號、崩潰執行緒和第一個相關業務棧幀。然後從指令、引數和物件狀態判斷崩潰是怎麼發生的。比如堆分配器發現後設資料損壞時，當前棧指向的是發現問題的位置，還要沿物件的分配、寫入和釋放查詢更早的破壞。

Core Dump 儲存的是程序終止時的現場。它可以提供執行緒暫存器和被轉儲的記憶體，呼叫棧由偵錯程式根據這些資訊恢復。要驗證是誰在更早的時候寫壞了物件，我會把現場條件做成復現，再用記憶體檢查工具或資料斷點定位，最後加一個能驗證修復的迴歸用例。

## 如何儲存並讀出現場？

1. **先對齊構建產物。** 按崩潰時間、程序、部署版本定位可執行檔案、同版本共享庫和除錯符號。ELF 產物如果帶 Build ID，可用 `readelf -n` 核對部署二進位制與符號檔案的標識。即使原始碼相同，重新編譯也可能改變地址佈局。若在另一臺機器分析容器或嵌入式程式，GDB 應載入對應目標環境的庫。
2. **確認轉儲在哪裡。** Linux 的 `/proc/sys/kernel/core_pattern` 可能指定檔案路徑，也可能透過管道交給採集程式。使用 `systemd-coredump` 時，可透過 `coredumpctl list`、`coredumpctl info <PID>` 確認事件，並用 `coredumpctl -o app.core dump <PID>` 匯出已有轉儲。若沒有檔案，先看實際退出原因和採集配置，同時核對普通檔案轉儲的程序限制和寫入許可權。
3. **從訊號和執行緒開始。** 用 `gdb ./app app.core` 開啟現場，檢視崩潰訊號和 `thread apply all bt full`。選中崩潰執行緒的棧頂後用 `info registers`、`x/i $pc` 看暫存器和指令，再切到業務幀看 `info args`、`info locals` 和物件欄位。若 core 保留了訊號資訊，還可用 `p $_siginfo` 輔助區分故障地址和訊號來源。程式計數器指向當時執行的指令，指令訪問的地址要另看運算元及暫存器。
4. **把崩潰點和根因連起來。** 若報的是 `SIGABRT`，先看呼叫 `abort()` 的斷言、異常終止或庫程式碼。若是 `SIGSEGV`，檢查出錯訪問所用的地址及物件生命週期。棧被破壞、資料頁沒被轉儲或變數被編譯器最佳化掉時，結合其他執行緒、同一請求日誌和可復現場景補證據。若懷疑越界寫或釋放後使用，在復現構建裡用 AddressSanitizer 捕捉錯誤訪問點。資料斷點適合在可穩定執行的復現中追蹤一次具體寫入。

## 如何從 abort 棧找到業務引數？

下面的例子模擬一項業務長度檢查。宣告的長度超過容量時主動終止，可以透過 core 驗證傳下來的資料。

```cpp
#include <cstdlib>

struct Frame {
    int capacity;
    int used;
};

void validate(const Frame& frame)
{
    if (frame.used > frame.capacity) {
        std::abort();
    }
}

void handle(int declared_size, int actual_capacity)
{
    Frame frame{actual_capacity, declared_size};
    validate(frame);
}

int main(int argc, char**)
{
    handle(argc + 5, 4);
}
```

將程式碼存為 `demo.cpp`，保留除錯資訊編譯，例如 `c++ -std=c++17 -g -O0 demo.cpp -o demo`。在允許生成轉儲的 Linux 環境直接執行，開啟該次執行生成的 core。這裡是 Linux arm64 和 GDB 16.3 實測的關鍵幾行，幀號隨執行環境和構建而變。

```text
Program terminated with signal SIGABRT, Aborted.
(gdb) thread apply all bt
...
#2  ... in abort ()
#3  ... in validate (frame=...) at demo.cpp:11
#4  ... in handle (declared_size=6, actual_capacity=4) at demo.cpp:18
#5  ... in main (argc=1) at demo.cpp:23
(gdb) frame 3
(gdb) p frame
$1 = (const Frame &) @...: {capacity = 4, used = 6}
(gdb) frame 4
(gdb) info args
declared_size = 6
actual_capacity = 4
```

棧頂在 C 執行庫裡，讀到的業務證據在 `validate` 和 `handle` 兩幀。此時可以確認收到的長度 6 超過緩衝區容量 4。真實事故里還要追問這個長度來自請求報文、解析結果還是之前的錯誤寫入，並在修復後驗證合法長度透過、超限輸入走可預期的拒絕路徑。

## 參考資料

- 國內：[Yu xin《Linux 中 core dump 異常的分析》](https://yuxxxxxxxxxx.github.io/2024/08/06/coredump/)：正文采用從訊號、回溯、指令和暫存器逐步核對實際停止原因，以及關聯程式日誌和系統日誌的方法。
- 國內：[build_embed_linux_system《Linux 平臺除錯工具 GDB》](https://zc110747.github.io/build_embed_linux_system/src/ch04-02.linux_debug_gdb.html)：正文采用先檢查 core 是否存在、無轉儲時回到核心日誌區分異常退出場景的排查順序。
- 國內：[騰訊雲可觀測平臺《符號表分類》](https://cloud.tencent.com/document/product/248/124391)：正文采用歸檔每次釋出的二進位制和對應符號、匹配標識再還原棧的工程習慣。
- 國內：[火山引擎開發者社群《GDB 五大高階用法》](https://developer.volcengine.com/articles/7535310665109078055)：正文采用從庫棧回到業務呼叫者再檢視引數與物件欄位的操作。
- 國外：[Linux man-pages core(5)](https://man7.org/linux/man-pages/man5/core.5.html)：正文采用 core 檔案與管道採集的區別、生成限制與可保留的記憶體範圍。
- 國外：[systemd coredumpctl](https://www.freedesktop.org/software/systemd/man/latest/coredumpctl.html)：正文采用列出、確認並匯出已採集轉儲的命令。
- 國外：[GDB Debugging Information in Separate Files](https://sourceware.org/gdb/current/onlinedocs/gdb.html/Separate-Debug-Files.html)：正文采用 ELF Build ID 可以連線同一次構建的可執行檔案和獨立除錯符號的規則。

---

## [Q-2854] 虛擬函式表如何支援多型？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2854
- **考點聚焦**：虛表分派與物件實際型別。常見C++實現中物件含虛表指標，按實際物件的虛表定位被呼叫函式；這是動態分派機制，佈局與多繼承細節依ABI。

## 核心回答

**同一個虛擬函式呼叫點訪問同一個表項位置，不同型別的物件在這個位置提供各自的實現。** 以常見的單繼承實現為例，編譯器根據基類介面確定虛擬函式在表裡的位置。呼叫時，從物件對應的基類子物件讀取虛表指標 `vptr`，再取出虛擬函式表 `vtable` 的對應表項，間接呼叫目標函式。基類指標或引用繫結到不同型別的物件時，讀到的虛表可以不同，同一個呼叫點就能執行不同的實現。

`C++` 標準規定虛呼叫應選中動態型別的最終覆蓋函式。編譯器和平臺的 ABI 決定怎樣用虛表實現這個規則，包括虛表的佈局和 `vptr` 的位置。

## 編譯時確定位置，執行時取出目標

1. **編譯呼叫點。** 例如 `render(const Renderer& renderer)` 裡呼叫 `renderer.draw()`。編譯器按 `Renderer` 查詢並選中虛擬函式 `draw()`，知道這次呼叫應訪問虛表的哪個表項。
2. **從物件讀虛表。** 在這個單繼承例子中，`Renderer` 物件和 `HtmlRenderer` 物件使用各自的虛表。`HtmlRenderer` 覆蓋了 `draw()`，所以同一個表項位置對應 `HtmlRenderer::draw()`。它沿用的 `format()` 仍使用 `Renderer::format()`。
3. **呼叫表項指向的入口。** 當呼叫確實透過虛表分派時，取表項後執行間接呼叫，並把物件地址作為 `this` 傳入。編譯器能證明呼叫目標時，也可以直接呼叫或內聯，結果仍遵守虛呼叫的語言規則。

下面對照兩次 `render()` 呼叫。以常見的單繼承虛表佈局為例，`draw()` 的表項位置相同，表項指向的實現隨物件動態型別改變。

```mermaid
flowchart TB
    accTitle: 同一虚函数表项如何分派到两个实现
    A["render 中调用 draw"] --> B{"引用绑定到哪个对象？"}
    B -->|"Renderer 对象"| C["从 vptr 读取 Renderer 虚表"]
    B -->|"HtmlRenderer 对象"| D["从 vptr 读取 HtmlRenderer 虚表"]
    C -->|"读取 draw 表项"| E["Renderer::draw"]
    D -->|"读取同一位置的表项"| F["HtmlRenderer::draw"]
```

```cpp
#include <iostream>

struct Renderer {
    virtual const char* draw() const { return "plain"; }
    virtual const char* format() const { return "text"; }
    virtual ~Renderer() = default;
};

struct HtmlRenderer : Renderer {
    const char* draw() const override { return "html"; }
};

void render(const Renderer& renderer) {
    std::cout << renderer.draw() << ' ' << renderer.format() << '\n';
}

int main() {
    Renderer plain;
    HtmlRenderer html;
    render(plain);
    render(html);

    Renderer sliced = html;
    render(sliced);
}
```

輸出為

```text
plain text
html text
plain text
```

第二行傳的是基類引用，引用仍繫結到 `HtmlRenderer` 物件。第三行先按值複製基類部分，產生了一個獨立的 `Renderer` 物件，這就是**物件切片**。此外，如果顯式寫 `html.Renderer::draw()`，就指定了基類實現，結果也是 `plain`。

## 常見追問

**每個物件都存整張表嗎？** 以 `Itanium C++ ABI` 為例，同一最派生型別的完整物件共享一組虛表，各物件在相關子物件裡儲存 `vptr`。多重繼承時，某個基類指標可能指向物件中間的基類子物件。對應的表項可以指向一個先調整 `this` 再進入覆蓋函式的入口，這個入口稱為 `thunk`。

**在基類構造或解構函式里呼叫當前物件的虛擬函式呢？** 此時以正在執行的建構函式或解構函式所屬的類為準，選擇該類的最終覆蓋函式。例如在 `Renderer` 的建構函式體裡呼叫 `draw()`，執行的是 `Renderer::draw()`。

## 參考資料

- 國內：[清華大學計算機系學生科協：虛擬函式](https://github.com/SAST-skill-docers/sast-skill-docs/blob/master/docs/languages/c-oop/virtual-function.md)：參考其中動態繫結的多層繼承示例，解釋派生類覆蓋一個表項時，另一表項仍可沿用繼承來的實現。
- 國內：[Coding 101：C++ 多型](https://coding101.linsama.com/docs/basic-knowledge/cpp/polymorphism/)：借鑑靜態型別與動態型別一節的引用和按值構造對照，解釋繫結原物件與生成新基類物件為什麼得到不同結果。
- 國內：[程式設計指北：C++ 虛擬函式表詳解](https://csguide.cn/cpp/object_oriented/virtual_function.html)：參考覆蓋前後表項的對照，解釋呼叫點怎樣使用同一表項位置找到不同實現。
- 國內：[文先生的部落格：深入探索 C++ 多型 ①](https://wenfh2020.com/2022/12/27/deep-cpp/)：借鑑第 4 節的彙編觀察順序，將虛呼叫拆成讀取 `vptr`、按偏移讀取表項、傳 `this` 並呼叫。
- 國外：[Itanium C++ ABI：Virtual Table Layout](https://itanium-cxx-abi.github.io/cxx-abi/abi.html#vtable)：用第 2.5、3.2 節核對虛表的共享範圍、多繼承時的次虛表與 `this` 調整入口。
- 國外：[C++ 工作草案：Virtual functions](https://eel.is/c++draft/class.virtual)：用最終覆蓋函式的規定說明虛呼叫的目標，用顯式限定的規則解釋 `html.Renderer::draw()`。
- 國外：[C++ 工作草案：Construction and destruction](https://eel.is/c++draft/class.cdtor)：用構造與析構期間的分派規則解釋基類建構函式體內的 `draw()` 調到哪一層。

---

## [Q-6440] C++ 的 new、delete 與 malloc、free 如何分配儲存並管理物件生命週期？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6440
- **考點聚焦**：儲存分配與構造析構。new表示式分配儲存並構造，delete先析構再釋放；malloc/free只管儲存，operator new也不等於構造，陣列和單物件須分別配對。

## 核心回答

**`new` 和 `delete` 把物件的初始化、銷燬與儲存管理連在一起。`std::malloc()` 和 `std::free()` 按位元組管理儲存，呼叫時不會執行類的構造和析構。** 普通的 `new T(args...)` 先取得適合 `T` 的儲存，再初始化物件，得到 `T*`。普通的 `delete p` 銷燬物件，再透過對應的釋放函式歸還儲存。直接呼叫 `operator new` 只取得儲存，之後還要單獨構造需要建構函式的物件。

釋放時根據來源配對。單個物件配 `new` 和 `delete`，動態陣列配 `new[]` 和 `delete[]`，`std::malloc()` 得到的儲存交給 `std::free()`。即使某個實現內部用 `malloc` 支援 `operator new`，程式也要遵守各自的釋放契約。

## 分配和初始化是兩步

| 操作                               | 發生的事                                                                                                                                            |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `new T(args...)`                   | 按型別取得儲存並初始化，標準的拋異常分配函式在分配失敗時拋 `std::bad_alloc`。標準 `std::nothrow` 形式在分配失敗時返回空指標，建構函式仍可能拋異常。 |
| `delete p` 或 `delete[] p`         | 普通刪除先析構再釋放。陣列按構造完成的逆序銷燬元素。兩種刪除形式必須與建立形式匹配。                                                                |
| `std::malloc(n)` 和 `std::free(p)` | 前者請求 `n` 位元組的儲存，成功時返回 `void*`，分配失敗返回空指標。後者歸還儲存。使用類物件時仍須安排它的初始化和資源清理。                           |

普通 `new` 在分配成功、初始化拋異常且找得到匹配的釋放函式時，會呼叫該釋放函式，然後繼續傳播異常。直接用 `std::malloc()` 取得儲存再手動構造時，儲存仍由呼叫方管理。對 `C++20` 起支援隱式建立的某些型別，`std::malloc()` 可以隱式開始物件生命週期，仍然沒有呼叫建構函式。

## 在已取得的地址上構造物件

標準的定位 `new` 寫作 `::new (storage) T(args...)`，在一塊大小和對齊都合適的現有儲存上構造 `T`。示例中的 `Trace` 使用常規對齊，分配失敗時會先退出。

```cpp
#include <cstdio>
#include <cstdlib>
#include <new>

struct Trace {
    int id;
    explicit Trace(int value) noexcept : id(value) {
        std::printf("construct %d\n", id);
    }
    ~Trace() { std::printf("destroy %d\n", id); }
};

int main() {
    auto* direct = new Trace(1);
    delete direct;

    void* storage = std::malloc(sizeof(Trace));
    if (!storage) {
        return 1;
    }
    std::puts("storage allocated");

    auto* placed = ::new (storage) Trace(2);
    placed->~Trace();
    std::free(storage);
}
```

輸出為

```text
construct 1
destroy 1
storage allocated
construct 2
destroy 2
```

第二個物件的構造發生在定位 `new` 這一行。銷燬時先顯式執行解構函式，再按原分配方式 `std::free(storage)`。如果型別要求擴充套件對齊，就要選能提供該對齊的儲存，單憑 `sizeof(T)` 夠大不能保證地址可用。

## 參考資料

- 國內：[陳碩：C++ 工程實踐經驗談](https://docs.huihoo.com/cpp/cpp-practice-20120420.pdf#page=7)：借鑑第 2.1 節按分配來源配對的說明，區分普通 `new`、直接呼叫 `operator new` 和定位 `new` 的清理方式。
- 國內：[清華大學出版社：C++ 物件導向程式設計與實驗教程](https://www.tup.tsinghua.edu.cn/upload/books/yz/068782-01.pdf#page=18)：參考第 3 章的單物件、動態陣列對照，說明為什麼要匹配 `delete` 和 `delete[]`。
- 國內：[三啊三水：深入 C++ 記憶體管理](https://www.cnblogs.com/zm131417-/p/14279679.html)：借鑑預分配儲存再構造的場景，並參考對齊小節說明這塊儲存要同時滿足尺寸和對齊要求。
- 國內：[騰訊雲開發者社群：C/C++ 記憶體管理](https://developer.cloud.tencent.com/article/2584206)：參考介面對照，說明按位元組請求的 `std::malloc()` 與按型別建立物件的 `new` 返回什麼，以及何時才執行構造和析構。
- 國外：[C++ 工作草案：New](https://eel.is/c++draft/expr.new)：核對初始化與分配的次序、分配失敗返回空指標的條件、初始化異常時匹配釋放函式的規則。
- 國外：[C++ 工作草案：Delete](https://eel.is/c++draft/expr.delete)：核對單物件和陣列的運算元約束，以及陣列元素的銷燬順序。
- 國外：[C++ 工作草案：C library memory allocation](https://eel.is/c++draft/c.malloc)：核對 C 庫函式的儲存管理語義，以及 `malloc` 隱式建立物件的例外。

---

## [Q-2856] map 與 unordered_map 底層和操作複雜度有什麼區別？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2856
- **考點聚焦**：有序樹與雜湊的複雜度。std::map通常是有序平衡樹，操作O(log n)；unordered_map為雜湊結構，平均O(1)但極端碰撞可退化，遍歷與迭代器失效規則不同。

## 核心回答

**`std::map` 按鍵排序，通常用紅黑樹實現。`std::unordered_map` 用雜湊把鍵分到桶裡，遍歷順序沒有按鍵排序的保證。** 普通單元素插入、按鍵查詢和按鍵刪除，`std::map` 是 $O(\log n)$，`std::unordered_map` 平均是 $O(1)$、最壞是 $O(n)$。需要按序遍歷、找邊界或做範圍查詢時選 `std::map`。主要做按鍵查詢且不依賴排序時，可以用 `std::unordered_map`。

## 操作複雜度與行為

| 操作或性質                     | `std::map`                                                                                              | `std::unordered_map`                                                                                     |
| ------------------------------ | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 查詢、按鍵刪除、普通單元素插入 | $O(\log n)$。樹按比較結果選分支，平衡約束讓樹高保持在對數級。                                           | 平均 $O(1)$、最壞 $O(n)$。先定位桶，再按鍵等價關係查詢。大量鍵落在同一個桶時，桶內查詢可能變成線性掃描。 |
| 遍歷和區間                     | 按比較器排序。先用 `lower_bound()` 在 $O(\log n)$ 找起點，再遍歷 $k$ 條命中記錄，總計 $O(\log n + k)$。 | 桶結構支援等值查詢，沒有按鍵順序的 `lower_bound()`。要找數值區間，通常需要掃描或另建有序索引。           |
| 插入和刪除後的迭代器           | 插入保留現有迭代器和引用。刪除只使被刪元素的迭代器和引用失效。                                          | 插入觸發 `rehash` 時，原有迭代器失效，指向未刪除元素的引用和指標仍有效。刪除隻影響被刪元素。             |

這些複雜度按容器元素數量衡量，雜湊、鍵比較和物件構造也有各自的成本。`std::map` 的紅黑樹是常見實現，標準約束的是有序性、操作複雜度和迭代器行為。已有有效迭代器時，`std::map::erase(it)` 的標準複雜度是攤銷 $O(1)$。若還得用 `find()` 得到這個迭代器，仍要算上查詢的 $O(\log n)$。

## 同一組資料，兩種查詢

假設記錄既有時間戳，也有任務 ID。查半開時間區間 `[120, 170)`，可以讓時間索引按時間戳有序。直接查任務 ID，則可以用雜湊索引。

```cpp
#include <iostream>
#include <map>
#include <unordered_map>

int main() {
    const std::map<int, int> by_time{{160, 7}, {100, 3}, {130, 5}, {170, 9}};
    const std::unordered_map<int, int> by_id{{7, 160}, {3, 100}, {5, 130}, {9, 170}};

    const auto end = by_time.lower_bound(170);
    for (auto it = by_time.lower_bound(120); it != end; ++it) {
        std::cout << it->first << ' ' << it->second << '\n';
    }
    if (auto it = by_id.find(7); it != by_id.end()) {
        std::cout << "id 7 at " << it->second << '\n';
    }
}
```

輸出為

```text
130 5
160 7
id 7 at 160
```

## 常見追問

**`rehash` 有多貴？** `rehash()` 會重排桶中的元素分佈，標準給出的複雜度平均隨元素數線性增長，最壞為平方級。已知批次寫入的規模時，可以預先呼叫 `reserve(n)`，減少寫入途中反覆調整桶數。若自定義雜湊與鍵等價規則，兩個等價鍵必須有相同雜湊值。增加桶數也無法把雜湊值完全相同的鍵分散到不同桶裡。

## 參考資料

- 國內：[Luna_From_Starry：淺談 C++ map 紅黑樹的實現](https://www.cnblogs.com/NovaLuna/p/23410959)：借鑑查詢和修復平衡兩個步驟，解釋按鍵操作的對數複雜度，並區分 `erase(key)` 與 `erase(it)`。
- 國內：[清華大學韓文斌：資料結構與演算法·雜湊表](https://pacman.cs.tsinghua.edu.cn/~hanwentao/dsa/10-hash-handout.pdf#page=23)：參考 C++ 容器小節，區分樹的鍵比較和雜湊表的雜湊及相等判斷。
- 國內：[小彭大典：STL 精講·std::map 和他的朋友們](https://parallel101.github.io/cppguidebook/stl_map/)：採用有序鍵區間和等值查詢的對照，說明兩種索引各自支援什麼查詢。
- 國內：[PKICA：C++ unordered_map 底層實現](https://www.cnblogs.com/guxuanqing/p/23014627)：參考負載因子和 `reserve()` 的說明，解釋為什麼批次插入前預留能減少重雜湊。
- 國外：[C++ 工作草案：Associative containers](https://eel.is/c++draft/associative.reqmts)：核對 `map` 的順序、查詢和刪除複雜度，及插入後迭代器的保證。
- 國外：[C++ 工作草案：Unordered associative containers](https://eel.is/c++draft/unord.req)：核對 `unordered_map` 的平均與最壞複雜度、雜湊和相等約束、重雜湊複雜度與失效行為。

---

## [Q-39067] C/C++ 的記憶體對齊規則是什麼，巢狀結構體如何對齊？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-39067
- **考點聚焦**：按內部結構的對齊要求計算成員起點、填充和整體大小。

## 核心回答

**按外層欄位順序擺放時，把內層結構體當作一個完整成員，用它自己的對齊值找起始偏移，用它的整個 `sizeof` 算下一個成員的位置。** 在常見的預設佈局下，每個成員放到滿足其對齊要求的下一個位置，結構體對齊通常取直接成員中最嚴格的要求，最後把總大小補到該對齊值的整數倍。內外兩層可以各有填充，內層的尾部填充也佔空間。具體數值由目標平臺的 `ABI` 和編譯器佈局選項決定。

## 兩層填充怎樣算？

假設 `char` 的大小和對齊都是 1 位元組，`int` 的大小和對齊都是 4 位元組。先算 `Inner`，再把它放到 `Outer` 中。

| 型別和成員順序                                     | 成員偏移   | 對齊和大小                                                              |
| -------------------------------------------------- | ---------- | ----------------------------------------------------------------------- |
| `Inner` 包含 `int id`、`char kind`                 | `0, 4`     | 按 4 位元組對齊，5 位元組有效內容加上 3 位元組尾部填充，總大小 8。            |
| `Outer` 包含 `char tag`、`Inner item`、`char flag` | `0, 4, 12` | `tag` 後補 3 位元組，`item` 佔偏移 4～11，`flag` 後補 3 位元組，總大小 16。 |

`item.kind` 在外層的偏移是 `4 + 4 = 8`。偏移 9～11 仍屬於 `item` 的尾部填充，所以 `flag` 從 12 開始。如果外層改為包含 `Inner items[2]`，陣列從偏移 4 開始，每個元素佔 8 位元組，第二個元素從 12 開始，`flag` 從 20 開始，外層總大小補到 24 位元組。尾部補齊也讓結構體作為陣列元素時，每一項都從合適的地址開始。

## 怎樣在目標平臺核對？

下面用 `C11` 的 `_Alignof`、`offsetof` 和 `sizeof` 分別輸出型別對齊、成員偏移和總大小。`C++` 中可用 `alignof` 查詢對齊，像本例這樣的標準佈局型別也可使用 `offsetof`。

```c
#include <stddef.h>
#include <stdio.h>

struct Inner { int id; char kind; };
struct Outer { char tag; struct Inner item; char flag; };
struct Batch { char tag; struct Inner items[2]; char flag; };

int main(void) {
    printf("Inner: align=%zu size=%zu kind=%zu\n",
           _Alignof(struct Inner), sizeof(struct Inner),
           offsetof(struct Inner, kind));
    printf("Outer: align=%zu size=%zu item=%zu flag=%zu\n",
           _Alignof(struct Outer), sizeof(struct Outer),
           offsetof(struct Outer, item), offsetof(struct Outer, flag));
    printf("Batch: size=%zu items=%zu second=%zu flag=%zu\n",
           sizeof(struct Batch), offsetof(struct Batch, items),
           offsetof(struct Batch, items) + sizeof(struct Inner),
           offsetof(struct Batch, flag));
    return 0;
}
```

在 Apple Clang 21 的 arm64 環境中，`Inner`、`Outer`、`Batch` 的總大小分別為 `8`、`16`、`24`，偏移和上面的計算一致。若外層含有顯式提高對齊的成員，或使用編譯器的緊湊佈局選項，要以相應定義和編譯引數為準。例如使用 `GCC` 的 `packed` 屬性只修飾外層時，外層可改用更緊湊的成員偏移，內層型別按自己的定義佈局，它內部原有的填充依然存在。

## 參考資料

- 國內：[progressive_bird：C 語言系列 · 自定義型別](https://www.cnblogs.com/progressive-blog/p/23670807)：採用分兩層計算巢狀結構體的步驟。
- 國內：[MDr C Tutorial：結構體](https://mdr-c-tutorial.github.io/C/教程/正文/语法和标准库/10_枚举_结构与联合/10_2_结构)：參考記憶體佈局和填充一節用 `offsetof` 核對成員偏移的辦法。
- 國內：[bytedepth：記憶體對齊，從匯流排訪問到物件佈局](https://bytedepth.cn/posts/memory-alignment-object-layout)：採用陣列步長解釋尾部填充，以及用 ABI 界定精確數值。
- 國內：[陳唯：Linux 中的 GNU C，程式碼解讀](https://wei.chen.science/posts/gnu-c-in-linux)：參考 `packed` 示例如何改變外層成員的佈局。
- 國外：[Arm AAPCS64：Composite Types](https://github.com/ARM-software/abi-aa/blob/main/aapcs64/aapcs64.rst#composite-types)：核對常見 ABI 對複合型別遞迴佈局、最嚴格對齊和陣列大小的規定。
- 國外：[C++ 工作草案：Sizeof](https://eel.is/c++draft/expr.sizeof)：核對普通物件的大小含陣列元素所需的填充。
- 國外：[GCC 手冊：Common Attributes · packed](https://gcc.gnu.org/onlinedocs/gcc/Common-Attributes.html#index-packed)：核對只對外層型別應用 `packed` 後，內層結構保持原佈局的例子。

---

## [Q-16308] C++ 模板函式如何經過編譯和例項化？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-16308
- **考點聚焦**：模板定義與具體型別生成。說明語法檢查、型別推導、例項化及連結的關係，區分定義可見性、顯式例項化和重複程式碼處理。

## 核心回答

以 `template<class T> T twice(T x) { return x + x; }` 為例，編譯器讀取定義時先檢查能確定的語法和名字。看到 `twice(21)` 時，根據形參和實參推匯出 `T=int`，再和其他過載一起選出可呼叫的函式。如果需要這個函式的定義，編譯器會按 `int` 例項化函式體，檢查 `x + x` 是否有效。連結時，呼叫方用到的 `twice<int>` 必須有對應的定義。

推導、例項化和生成機器碼是三件事。例如，函式體裡的表示式是否有效，要等具體型別確定後再看。最佳化器也可以內聯呼叫，因此例項化過的函式未必在最終檔案裡保留一個獨立符號。

## 什麼時候會報錯？

| 寫法或情形                                           | 會在哪裡出問題                                             |
| ---------------------------------------------------- | ---------------------------------------------------------- |
| 模板體直接寫了未宣告的 `missing()`，呼叫不依賴 `T`   | 讀模板定義時就可以診斷，即使沒有呼叫該模板                 |
| 傳入一個沒有可用 `operator+` 的型別給 `twice`        | 能推匯出 `T`，但例項化函式體時會報錯                       |
| 呼叫方看到了宣告，工程裡卻沒有提供所需的具體函式定義 | 呼叫方可能順利編譯成目標檔案，普通連結時通常會報未定義符號 |

在常見的標頭檔案構建方式中，把模板定義放進標頭檔案，可以讓各個需要它的翻譯單元按需例項化。這樣適合讓呼叫者傳入未知的型別。想把函式體放在 `.cpp` 中，則可以提前決定支援哪些型別，由一個翻譯單元給出對應的顯式例項化定義。

## 定義放在 .cpp 裡，怎樣讓呼叫方連結成功？

儲存下面三個檔案。標頭檔案裡的 `extern template` 是顯式例項化宣告，請呼叫方使用程式中提供的 `twice<int>`。實現檔案裡的 `template int twice<int>(int);` 是顯式例項化定義，用同一份模板生成指定版本。

```cpp
// twice.h
#pragma once

template<class T>
T twice(T x);

extern template int twice<int>(int);
```

```cpp
// twice.cpp
#include "twice.h"

template<class T>
T twice(T x) {
    return x + x;
}

template int twice<int>(int);
```

```cpp
// main.cpp
#include "twice.h"
#include <iostream>

int main() {
    std::cout << twice(21) << '\n';
}
```

```bash
clang++ -std=c++17 -O0 -c main.cpp twice.cpp
clang++ main.o twice.o -o demo
./demo
```

本機輸出 `42`。在 Apple Clang 21 的這次構建中，`nm -C main.o` 把 `twice<int>` 列為未定義符號，`twice.o` 提供它。刪掉實現檔案中的顯式例項化定義後，兩個檔案仍可分別編譯，連結時報找不到 `twice<int>`。如果保留 `int` 例項化，但將呼叫改為 `twice(2.5)`，推導會選出 `twice<double>`，這時連結缺的是 `double` 版本。

`template<> …` 宣告的是顯式特化，可以替某組模板實參提供專門實現。上面的顯式例項化定義沿用通用函式體。

## 標頭檔案模板會重複生成函式嗎？

同一個特化可能在多個目標檔案中出現。把上面的函式體移到標頭檔案，再加一個同樣呼叫 `twice<int>` 的原始檔，本機能在兩個目標檔案中看到弱定義，連結後只剩一個符號。在符合單一定義規則的前提下，常見工具鏈可以這樣合併重複的符號。GCC 文件描述了支援這種做法的目標平臺，具體合併方式屬於編譯和連結實現。連結時合併仍然用掉了多個翻譯單元的前置編譯工作。對常用且例項化成本高的型別，可以從 `extern template` 入手並測量收益。

## 參考資料

- 國內：[GerJCS：模板分離寫法的符號實測](https://www.cnblogs.com/gerjcs/p/22469711)：正文采用比較兩個目標檔案的符號，定位模板宣告能透過編譯卻缺少例項定義的原因。
- 國內：[清華大學出版社《C++ 新經典：模板與泛型程式設計》](https://www.tup.tsinghua.edu.cn/upload/books/yz/088530-01.pdf#page=99)：正文采用顯式例項化宣告和定義分別寫在使用側與提供側的組織方法。
- 國內：[Baakarshan《模板基礎》](https://baakarshan.github.io/language-core/cpp-foundation/template/)：正文采用函式模板引數從呼叫實參推導，以及需要主動指定時可寫出模板實參的說明。
- 國內：[Awesome Modern C++《函式模板深化》](https://awesome-embedded-learning-studio.github.io/Tutorial_AwesomeModernCPP/vol4-advanced/vol1-basics-cpp11-14/02-function-templates-deep)：正文采用對比標頭檔案開放所有支援型別和實現檔案只提供指定例項的方式。
- 國外：[C++ 工作草案：隱式例項化](https://eel.is/c%2B%2Bdraft/temp.inst)：正文采用宣告參與過載決議，函式定義在被需要時才隱式例項化的規則。
- 國外：[C++ 工作草案：顯式例項化](https://eel.is/c%2B%2Bdraft/temp.explicit)：正文采用顯式例項化宣告、定義和源模板函式體的約束。
- 國外：[GCC 14.2：Template Instantiation](https://gcc.gnu.org/onlinedocs/gcc-14.2.0/gcc/Template-Instantiation.html)：正文采用 GCC 在支援的目標平臺合併重複例項，以及 `extern template` 可減少重複例項化工作的邊界。

---

## [Q-6189] Go Channel 如何傳遞資料並實現同步？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6189
- **考點聚焦**：訊息傳遞與阻塞同步。無緩衝傳送需與接收配對，有緩衝在滿或空時等待；關閉後接收可排空，配合 select 與取消訊號退出。

## 核心回答

`Go` 的 channel 是帶元素型別的通訊通道。一個 goroutine 用 `ch <- v` 傳送，另一個用 `<-ch` 接收。**無緩衝 channel 要收發配對才能完成一次通訊。有緩衝 channel 可以先存值，緩衝滿時傳送方等，空時接收方等。** 無緩衝傳送完成時，對方已參與接收。有緩衝傳送完成時，值可能還在佇列裡。

同步還有一層含義。一次傳送同步先於對應接收的完成，所以傳送前寫入的資料，接收方在收到值後可以看到。這條保證對有緩衝和無緩衝 channel 都成立。它只為實際建立順序的操作提供保證，傳遞指標後繼續併發讀寫同一物件仍要同步。

## 收發時怎樣等待和繼續

| 情況                       | 傳送和接收                                                                                                                                |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `make(chan T)`             | 容量為零。誰先到誰等，找到對應的接收或傳送操作才能交付值。                                                                                |
| `make(chan T, n)`，`n > 0` | 未滿時傳送可先入隊，非空時接收可按先進先出取值。在容量為 1 的通道里，第一次傳送可在沒有接收者時完成，第二次傳送則要等到有接收取走一個值。 |
| channel 已關閉             | 已傳送的值仍可接收。緩衝排空後，`v, ok := <-ch` 立即得到型別零值和 `false`，`for range` 此時結束。繼續傳送或重複關閉會觸發 `panic`。      |
| channel 為 `nil`           | 直接收發會一直阻塞。在 `select` 中該收發分支無法就緒，`close(nil)` 會觸發 `panic`。                                                       |

在 `Go` 的執行時實現裡，`hchan` 持有環形緩衝區、`sendq`、`recvq` 和保護狀態的鎖。以傳送為例，有接收者在等待就直接交付，沒有接收者但緩衝有空位就寫入緩衝，否則將傳送者放入等待佇列並掛起 goroutine。接收方取走緩衝裡的隊首值後，可以讓一個等待傳送者把值補入緩衝並恢復執行。

## 用一次接收建立讀寫順序

```go
package main

import "fmt"

func main() {
	results := make(chan int, 1)
	var total int
	go func() {
		total = 42
		results <- 0
		close(results)
	}()

	value, ok := <-results
	fmt.Println(value, ok, total)
	value, ok = <-results
	fmt.Println(value, ok)
}
```

輸出為

```text
0 true 42
0 false
```

第一次收到的 `0` 是主動傳送的資料。`total = 42` 在傳送之前，讀取 `total` 在對應接收之後，所以可以讀到 `42`。第二次的 `0` 則來自通道已關閉且排空時返回的零值。

## 常見追問

**下游提前退出，上游還在等待傳送怎麼辦？** 把可能阻塞的傳送放進 `select`，一支向資料通道傳送，另一支監聽獨立的 `done` 通道，收到取消後返回。關閉 `done` 可以通知所有監聽者。如果傳送和取消同時就緒，`select` 可能選擇任意一個就緒分支。資料通道仍由能確認再無傳送的一方來關閉。有多個傳送方時，由協調者等它們全部退出後統一關閉。

## 參考資料

- 國內：[李文周：Go 語言基礎之併發](https://liwenzhou.com/posts/go/concurrence/)：借鑑無緩衝與容量為 1 的例子，解釋何時需要對端就緒、何時可以先入隊。
- 國內：[《Go 語言設計與實現》：Channel](https://draven.co/golang/docs/part3-runtime/ch06-concurrency/golang-channel/)：參考傳送和接收路徑，說明直接交付、緩衝入隊和掛起等待各在什麼條件下發生。
- 國內：[《Go 語言高階程式設計》：常見的併發模式](https://chai2010.cn/advanced-go-programming-book/ch1-basic/ch1-06-goroutine.html)：借鑑用接收通知後臺動作已發生的示例，說明同步保證怎樣跨過兩個 goroutine。
- 國內：[Java碼農也是農：一篇文章講清 Go 併發](https://jishuzhan.net/article/2122131116489179138)：參考多 worker 的退出順序，說明哪一方能確認所有傳送已結束並關閉結果通道。
- 國外：[Go 語言規範：Channel types](https://go.dev/ref/spec#Channel_types)：核對緩衝容量、接收零值、關閉和 `select` 分支選擇的行為。
- 國外：[The Go Memory Model：Channel communication](https://go.dev/ref/mem#chan)：用傳送到對應接收的同步關係推導為什麼示例能讀到 `42`。
- 國外：[Go 官方部落格：Pipelines and cancellation](https://go.dev/blog/pipelines)：借鑑單獨關閉 `done` 通道來廣播取消的做法，讓阻塞中的傳送者有退出路徑。

---

## [Q-4116] C++ 中除互斥鎖外還有哪些常見鎖或同步機制？

- **難度**：基礎 ｜ **題型**：概念解釋 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-4116
- **考點聚焦**：共享訪問、忙等與條件同步。讀多寫少可讀寫鎖，短等待可自旋，條件變數等條件變化，訊號量限制額度，原子操作適合簡單狀態；它們不全是可互換鎖。

## 核心回答

先看執行緒之間要協調什麼。**允許多個讀者**用讀寫鎖，**等佇列非空或任務完成**用條件變數，**最多同時放行 N 個請求**用訊號量，**對簡單狀態做原子更新**可以用原子操作。自旋也是一種等待方式，執行緒會持續重試，適合等待極短且持鎖者能儘快執行的場合。

| 工具                      | 典型用途                                         | 使用邊界                                                               |
| ------------------------- | ------------------------------------------------ | ---------------------------------------------------------------------- |
| `std::shared_mutex`       | 快取索引的多個讀者可以並行，更新時拿獨佔鎖       | 讀多寫少只是選型線索，還要看臨界區、競爭和寫者延遲                     |
| 自旋鎖                    | 爭用時忙等，避免立刻掛起執行緒                     | 等待時間變長或持鎖者被搶佔時，忙等會消耗 CPU                           |
| `std::condition_variable` | 等待佇列非空、停止標誌改變等業務條件             | 用同一把 mutex 保護條件，等待時暫時放開鎖，被喚醒後重新獲取並檢查謂詞  |
| `std::counting_semaphore` | 給有限的併發操作發許可，例如限制同時進行的請求數 | 許可可以先發布再取得。保護實際連線池等共享資料仍需獨立同步             |
| `std::atomic<T>`          | 單變數計數、標誌、簡單的狀態切換                 | 單個操作具有原子性，先檢查再修改或多個欄位共同維護的不變數還需額外同步 |

C++20 還提供 `std::latch` 和 `std::barrier`。前者適合等待一批初始化完成，只用一輪。後者適合一組執行緒反覆在不同階段會合。

## 等條件和等許可分別是什麼樣？

下面先把共享條件設為真，再通知等待者。等待者如果已經睡下，會被通知喚醒。如果稍後才執行，會在入睡前發現謂詞已經為真。第二段先發放一個許可，再呼叫 `acquire()`，仍可消耗已經發放的許可。

```cpp
#include <condition_variable>
#include <iostream>
#include <mutex>
#include <semaphore>
#include <thread>

int main() {
    std::mutex mutex;
    std::condition_variable changed;
    bool ready = false;

    std::thread worker([&] {
        std::unique_lock lock(mutex);
        changed.wait(lock, [&] { return ready; });
        std::cout << "condition met\n";
    });
    {
        std::lock_guard lock(mutex);
        ready = true;
    }
    changed.notify_one();
    worker.join();

    std::binary_semaphore permit(0);
    permit.release();
    permit.acquire();
    std::cout << "permit acquired\n";
}
```

```text
condition met
permit acquired
```

條件變數依靠 `ready` 儲存業務狀態，通知本身不會留給未來的等待者。用帶謂詞的 `wait`，即使發生虛假喚醒，執行緒也會在持鎖狀態下重新檢查。訊號量則在內部記錄尚未消耗的許可。

## 參考資料

- 國內：[歐長坤：現代 C++ 教程第 7 章 並行與併發](https://changkun.de/modern-cpp/zh-cn/07-thread/)：採用條件變數小節的生產者與消費者示例，以及原子操作小節的單變數更新。
- 國內：[董佳輝：山東理工大學 Vinci C/C++ 併發程式設計](https://vinci.sdut.edu.cn/wiki/2023-10-05-cplusplus-jiao-xue/2000-1900-1000-bing-fa-bian-cheng)：採用併發工具總覽和同一保護邊界覆蓋共享不變數的原則。
- 國內：[Modern C++：C++20 同步原語](https://chenmiaoi.github.io/modern_cpp/standards/cpp20/synchronization-primitives.html)：採用資源池訊號量、一次性倒數與分階段會合的場景對照。
- 國內：[Kavin Chan：C++ 多執行緒程式設計模式指南](https://kavinchan13.github.io/tech-notes/stl/concurrency_patterns_guide.html)：採用訊號量許可、無所有者的特點以及複雜謂詞交由條件變數的對照。
- 國外：[C++ 標準工作草案：condition_variable](https://eel.is/c++draft/thread.condition.condvar)：核對 `wait` 釋放並重新獲取鎖的規則以及謂詞版本的迴圈檢查。
- 國外：[C++ 標準工作草案：counting_semaphore](https://eel.is/c++draft/thread.sema.cnt)：核對構造的初始計數、`release` 增加計數、`acquire` 等待並取得許可的契約。

---

## [Q-12519] C++ vector 與 list 的底層結構和適用場景有什麼區別？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-12519
- **考點聚焦**：連續儲存與節點連結。比較隨機訪問、插入刪除、快取區域性性及迭代器失效，結合實際操作位置和訪問模式選擇。

## 核心回答

**`std::vector` 是動態陣列，擅長按下標訪問、順序遍歷和尾部追加。`std::list` 通常用雙向連結串列實現，擅長在已經持有迭代器的位置修改或轉移節點，並保留未刪除元素的地址。** 實際選型先看定位元素的成本，再看修改時是否要搬移元素、舊迭代器是否還要繼續使用。

| 關注點       | `std::vector<T>`                                                                                                       | `std::list<T>`                                                                           |
| ------------ | ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 儲存和訪問   | 元素連續存放，`operator[]` 為 $O(1)$，順序讀取通常有較好的快取區域性性。`vector<bool>` 是特化。                          | 每個節點有前驅和後繼連結。迭代器可以前後走，按位置訪問需要逐節點走，最壞 $O(n)$。        |
| 插入和刪除   | 尾部追加攤銷 $O(1)$。中間插入或刪除通常要搬移後續元素，最壞 $O(n)$。                                                   | 給定有效位置，插入或刪除一個節點為 $O(1)$。如果每次得先遍歷找節點，定位步驟仍要 $O(n)$。 |
| 迭代器和地址 | 重新分配儲存時，全部元素的引用、指標和迭代器失效。未重新分配時，中間插入或擦除也會使操作位置及其後的迭代器和引用失效。 | 單個元素的插入不會使已有迭代器和引用失效。擦除只使被刪除元素的迭代器和引用失效。         |

## 哪種場景能用上 list 的優勢？

如果任務物件已經有迭代器索引，要頻繁把節點從待處理佇列轉到處理中佇列，可以用 `list::splice()` 直接轉移節點。下面把任務 `42` 轉到 `running` 末尾，保留原來的迭代器和地址。

```cpp
#include <iostream>
#include <iterator>
#include <list>

int main() {
    std::list<int> waiting{17, 42};
    std::list<int> running{9};

    auto selected = std::next(waiting.begin());
    const int* saved = &*selected;
    running.splice(running.end(), waiting, selected);

    std::cout << waiting.size() << ' ' << running.size() << '\n';
    std::cout << *selected << ' ' << std::boolalpha
              << (saved == &running.back()) << '\n';
}
```

輸出兩行 `1 2` 和 `42 true`。在分配器相等的前提下，這個單節點過載透過重接連結轉移節點，複雜度為 $O(1)$。轉移後 `selected` 仍指向同一個元素，但已屬於 `running`。例如後續刪除任務，要用 `running.erase(selected)`。

## 怎樣落到選型？

按下標讀、批次掃描、不斷在尾部追加，通常先用 `vector`。例如收集一批打分結果再排序，可以透過 `std::sort` 使用它的隨機訪問迭代器。若改用 `list`，應呼叫它自己的 `sort()`。

當程式已經能直接拿到節點迭代器、經常刪除或換位置，又需要其他節點引用保持有效時，可以用 `list`。如果每次操作都要先掃描查詢位置，連結串列的插入優勢會被定位成本抵消，還要計入節點連結、分配和快取訪問的成本。熱點是否值得更換容器，要用實際元素型別和訪問序列測量。

## 參考資料

- 國內：[Coding 101：C++ 容器](https://coding101.linsama.com/docs/basic-knowledge/cpp/containers/)：採用把擴容與元素位置變化分別納入有效性檢查的做法。
- 國內：[HZH：C++ 第 10 講 · list](https://clannad.top/engineering/cpp/cpp-list)：採用雙向節點、順序迭代和擦除位置失效的說明。
- 國內：[程式廚：C++ 容器選擇](https://www.chengxuchu.com/cpp/containers/container-selection/)：參考把查詢位置、實際修改和快取區域性性計入同一次操作。
- 國內：[卡碼筆記：STL 容器的分類與選型](https://notes.kamacoder.com/cpp/stl-containers.html)：參考隨機訪問、尾部增刪和已有迭代器三種訪問條件。
- 國外：[C++ 工作草案：vector](https://eel.is/c++draft/vector)：核對連續儲存、插刪成本與操作後的有效性。
- 國外：[C++ 工作草案：list](https://eel.is/c++draft/list)：核對單元素插刪、單節點 `splice()`、分配器前提和歸屬變化。
- 國外：[Bjarne Stroustrup：Are lists evil?](https://www.stroustrup.com/bs_faq.html#list)：採用按元素大小、訪問順序和真實代價選容器的判斷方法。

---

## [Q-2458] Go 的 GMP 排程模型與協程如何工作？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2458
- **考點聚焦**：G、M、P 分工與任務排程。G是goroutine，M是系統執行緒，P提供執行Go程式碼的執行資源；M持有P執行G，透過本地佇列、全域性佇列和竊取分配工作。

## 核心回答

`Go` 的 `goroutine` 是由執行時管理的有棧併發執行單元。大量 `goroutine` 可以複用一組作業系統執行緒執行，這套多對多排程透過 **G、M、P** 三個角色配合完成。以下按 `Go` 1.27.1 的執行時實現說明。

- **G（`goroutine`）**：被排程的任務，包含自己的棧、執行現場和執行狀態。建立 `goroutine` 後，它先成為可執行任務，何時執行由排程器決定。
- **M（machine）**：作業系統執行緒，真正承載指令執行；作業系統負責把這些執行緒排程到 CPU 上。
- **P（processor）**：執行普通 `Go` 程式碼所需的資源和許可，持有本地執行佇列、記憶體分配相關狀態等。M 需要取得 P，才能執行這類 `Go` 程式碼。P 是執行時抽象，不是一個物理 CPU 核。

排程器不斷尋找可執行的 G，交給持有 P 的 M 執行。G 結束、等待、主動讓出或被搶佔後，再選擇其他 G。就緒佇列分為 P 的本地佇列和全域性佇列；本地找不到工作時，還會檢查全域性工作、網路就緒事件，並嘗試從其他 P 竊取工作。

`GOMAXPROCS` 對應 P 的數量，控制同時執行 `Go` 程式碼的並行度。**它既不限制 `goroutine` 總數，也不等於程序中的作業系統執行緒總數。**

## 進一步解釋

### 本地佇列不空和為空時，分別怎麼找 G？

常見路徑優先從當前 P 的本地待執行任務中取 G，包含 `runnext` 和本地佇列。但為了公平，排程器也會週期性檢查全域性執行佇列，避免本地任務不斷相互喚醒，讓全域性任務一直等不到執行。

本地沒有任務時，可以從全域性佇列批次取任務、獲取網路輪詢器發現的就緒 G，或從其他 P 竊取一批任務。真正找不到工作時，執行緒才可能休眠，等待後續喚醒。

實際查詢還穿插計時器、`GC` 等執行時工作，並非只有一條永遠不變的“本地、全域性、竊取”流程。理解佇列區域性性、負載均衡和公平性，比記某個版本的佇列容量或固定檢查次數更有用。

### 一個 G 阻塞，會不會連執行緒也一起卡住？

要看阻塞方式。

對於執行時能管理的 `channel` 等待，以及可輪詢的網路 I/O，通常可以把等待的 G 掛起，讓 M 繼續執行其他 G。例如 G1 等待 socket 資料時，執行時可以先掛起 G1，讓這個執行資源執行 G2；資料就緒後，再把 G1 變成可執行狀態，等待排程。

如果進入真正阻塞的系統呼叫或某些 `cgo` 呼叫，M 本身也可能被阻塞。執行時會按相應路徑交出或回收 P，讓其他 M 繼續使用這份執行資源；返回 `Go` 程式碼前，需要重新取得 P。因此，存在較多阻塞執行緒時，M 的總數可以超過 P 的數量。不能把所有 I/O 都概括成“只阻塞 G，絕不佔執行緒”。

### goroutine 是否只能主動讓出？

不是。`Go` 除了在等待、函式入口等位置進行協作式排程，也支援非同步搶佔，防止某個長時間執行的 G 一直佔用執行資源。搶佔仍受平臺和安全點等條件約束，不代表能在任意一條指令處隨意暫停。

`goroutine` 的棧起步較小，並可按需增長和收縮，這有助於承載較多併發任務。但它仍消耗棧、執行時後設資料及任務自身資源，也會帶來排程和 `GC` 成本。

## 常見追問

**為什麼引入 P，不能直接讓執行緒從全域性佇列取任務嗎？**

可以實現，但所有執行緒頻繁爭搶同一個全域性佇列，容易形成競爭。P 把常用佇列和區域性資源分散開，同時讓這些資源能夠線上程阻塞時換給其他執行緒使用，兼顧區域性性和負載均衡。

**`GOMAXPROCS` 的預設值一定等於機器 CPU 核數嗎？**

不能一概而論。`Go` 1.25 起引入容器感知的預設行為；在這裡核對的 1.27.1 中，預設選擇會綜合邏輯 CPU 數、CPU affinity，以及 `Linux` `cgroup` CPU 配額，並可隨環境變化更新。顯式設定、程式相容版本與相關執行時開關還會影響這一行為，不能只看宿主機核數。

**`goroutine` 很輕，是否可以每來一個任務就無限建立？**

不應只依賴排程器控制業務壓力。可以使用有界 worker 池、任務佇列，或在建立 `goroutine` 前取得併發配額；同時安排超時、取消和退出路徑。否則即使 CPU 並行度受限，大量等待任務仍可能耗盡記憶體、連線或下游容量。多個 `goroutine` 共享程序記憶體，訪問共享狀態也仍需要同步。

## 參考資料

- 國內：[Draveness：Go 語言排程器與 Goroutine 實現原理](https://draven.co/golang/docs/part3-runtime/ch06-concurrency/golang-goroutine/)：採用排程器演進、引入 P 與非同步搶佔部分，說明 GMP 試圖解決的全域性競爭和長期佔用問題；當前細節與 Go 1.27.1 原始碼交叉核對。
- 國內：[饒全成等：GPM 是什麼](https://golang.design/go-questions/sched/gpm/)：採用 G 的執行現場、M 的執行緒身份、P 的區域性資源及就緒任務來源，解釋三者怎樣合作。該文程式碼基於 Go 1.9.2，不直接沿用其欄位和排程細節。
- 國內：[歐長坤：排程問題與 GMP 模型](https://golang.design/under-the-hood/zh-cn/part3concurrency/ch09sched/model/)：採用多對多模型、可增長棧和從 GM 到 GMP 的動機，說明 P 為什麼能夠同時改善區域性性與執行資源交接。
- 國外：[Go runtime 開發文件：Scheduler structures](https://go.dev/src/runtime/HACKING)：核對 G、M、P 的官方含義、P 與 GOMAXPROCS 的關係，以及執行普通 Go 程式碼與執行系統呼叫的區別。
- 國外：[Go 官方部落格：Container-aware GOMAXPROCS](https://go.dev/blog/container-aware-gomaxprocs)：依據並行度、容器 CPU 配額及 Go 1.25 起預設值調整的說明，解釋正文中 GOMAXPROCS 的預設值為何不總等於機器核數。

---

## [Q-1770] Go Context 有什麼作用，如何實現多級傳遞？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1770
- **考點聚焦**：取消、截止與呼叫樹傳遞。父Context派生帶超時/取消子Context，沿呼叫傳遞，子檢查Done；defer cancel釋放資源，值只放請求級後設資料。
- **別名關鍵詞**：Q-2331

## 核心回答

`Go` 的 `context.Context` 用於沿一次請求的呼叫鏈傳遞**取消訊號、截止時間和請求級後設資料**。例如入口請求不再需要結果時，資料庫查詢、下游呼叫和相關 `goroutine` 可以透過同一條 `Context` 鏈收到通知，及時停止無用工作。

多級傳遞靠顯式傳參：Handler 把 `ctx` 傳給 Service，Service 再傳給 Repo；啟動新 `goroutine` 時也要顯式傳入。通常把它作為函式的第一個引數，需要獨立控制一個分支時，再從父 `ctx` 派生子 `Context`：

- `WithCancel`：增加可主動取消的作用域。
- `WithDeadline`、`WithTimeout`：增加截止時間或相對超時；子級不能把父級截止時間往後延長。
- `WithValue`：附加 Trace ID 等請求級資訊，下游可以沿派生鏈讀取。

在這樣的派生鏈中，父級取消會通知其下的子級；取消某個子級不會反向取消父級和其他分支。**取消是協作通知，不會強行殺死 `goroutine`，也不會等待任務退出。** 任務要監聽 `ctx.Done()`，或把 `ctx` 交給支援取消的 I/O 介面，才能作出響應。

## 多級呼叫怎樣安排超時

例如一次請求經過 Handler → Service → Repo。入口從請求本身取得 `ctx`，Service 繼續傳遞，Repo 為一次查詢派生 200ms 的子超時，並把子 `ctx` 傳給資料庫呼叫。

如果此時父級只剩 80ms，查詢仍受父級約束，不會重新獲得完整的 200ms。查詢分支取消不影響同級的其他操作；入口取消則會向這些派生分支傳播。這裡的數字只是預算示例，實際超時要結合介面總預算和下游耗時設定。

建立了可取消子 `Context` 的函式，要在該作用域工作結束時呼叫返回的 `cancel`，通常緊接建立後安排 `defer cancel()`。即便設定了超時，也應及時取消，以釋放父子關聯和定時器等資源。普通函式返回本身不會自動取消它建立的 `Context`。

呼叫鏈已有 `ctx` 時，應繼續傳它；中途隨手換成 `Background` 會切斷原請求的取消和截止時間。`Background` 適合建立根作用域，`TODO` 用於暫時還不確定來源的情況，不應傳 `nil`。

## 底層為什麼能逐級傳播

`Context` 是介面，包含 `Deadline`、`Done`、`Err`、`Value` 四個方法：分別提供截止時間、取消通知通道、取消原因和請求級值。取消前 `Err` 為 `nil`；取消後通常是 `context.Canceled` 或 `context.DeadlineExceeded`。

以 `Go` 1.27.2 標準庫為例，常見派生實現各有職責：

- **`cancelCtx`** 儲存父 `Context`、取消狀態和子級關聯。取消時關閉 `Done` 通道，並繼續取消關聯的子級。多個監聽者都能觀察到通道關閉，因此可以廣播通知。
- **`timerCtx`** 在可取消上下文上增加截止時間和定時器，到期觸發取消；提前取消時也會停止相關定時器。
- **`valueCtx`** 儲存父 `Context` 與一組鍵值。查詢時先看當前層，不匹配再沿父鏈查詢；不是每次派生都複製一份全量 Map。子級新增同名鍵會遮蔽上層值，不會修改父級。

傳播也不意味著每建立一個子 `Context` 就啟動一個 `goroutine`。標準庫能識別的可取消父級通常透過子級集合關聯；其他實現可能採用回撥或監聽 `goroutine` 等路徑。

## 使用時還要注意什麼

`WithValue` 適合 Trace ID 等跨呼叫邊界的請求級資訊，普通業務引數、可選配置和返回值應透過明確的引數、返回值或 channel 傳遞。鍵應使用包內自定義的可比較型別，避免不同包使用同一個字串鍵發生碰撞。`Context` 本身可被多個 `goroutine` 併發使用，但放進去的 Map、指標等物件仍需要自己的併發保護。

`Context` 物件也不會自動跨網路傳過去。`HTTP` 或 `RPC` 呼叫需要客戶端、服務端或框架按協議傳遞選定的追蹤資訊和截止時間，並把取消與具體呼叫連線起來，不能假設所有 `Value` 都會被序列化。

如果任務一直執行計算、阻塞在不支援 `Context` 的操作中，或者根本不檢查取消，它仍可能繼續執行。需要確認任務已經結束時，還要配合 `WaitGroup` 等等待機制；取消也不等於回滾已經發生的資料庫寫入或外部操作。

## 參考資料

- 國內：[Draveness：Go 語言設計與實現，上下文 Context](https://draven.co/golang/docs/part3-runtime/ch06-concurrency/golang-context/)：採用設計原理、取消訊號與傳值方法部分，解釋父子關聯、Done 廣播和沿父鏈查值；實現細節結合當前標準庫說明。
- 國內：[饒全成、歐長坤、楚秦等：Go 程式設計師面試筆試寶典，context 有什麼作用](https://golang.design/go-questions/stdlib/context/why/)：採用後臺請求派生多個 goroutine 的場景，說明統一傳遞退出通知、後設資料和請求預算的用途。
- 國內：[李文周：Go 標準庫 Context](https://liwenzhou.com/posts/go/context/)：採用逐層向 worker 傳參、With 系列函式和取消清理部分，說明多級呼叫如何繼續傳遞 ctx，以及任務如何主動響應取消。
- 國外：[Go 官方：context 包文件](https://pkg.go.dev/context)：用於說明四個介面方法、父子取消規則、CancelFunc 不等待任務結束，以及請求級值和引數傳遞的約定。
- 國外：[Sameer Ajmani：Go Concurrency Patterns: Context](https://go.dev/blog/context)：採用 Derived contexts 和併發使用部分，解釋子操作不應取消父操作、較早截止時間的約束，以及共享值自身仍需併發安全。

---

## [Q-16399] C++ lambda 表示式的語法和常見用法是什麼？

- **難度**：基礎 ｜ **題型**：操作實踐 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-16399
- **考點聚焦**：捕獲與可呼叫物件。解釋捕獲列表、引數、返回型別和函式體，用示例說明區域性變數使用及生命週期約束。

## 核心回答

**lambda 表示式在使用的位置建立一個可呼叫物件，可以捕獲外層區域性狀態。** 常用形狀是 `[捕获](参数) -> 返回类型 { 函数体 }`。捕獲列表的方括號要保留，返回型別通常由 `return` 推導。在 `std::sort` 裡可就地寫比較器，在回撥裡可儲存任務執行時需要的狀態。

| 寫法                   | 呼叫時使用什麼                                                                              |
| ---------------------- | ------------------------------------------------------------------------------------------- |
| `[]`                   | 捕獲列表為空，常用於只處理引數的比較器                                                      |
| `[limit]`              | 閉包儲存建立時的 `limit` 副本。若要修改這個副本，可以加 `mutable`                           |
| `[&limit]`             | 訪問外面的 `limit`，能看到後續改動，呼叫期間它必須仍然存在                                  |
| `[value = expression]` | 從 C++14 起，可用表示式初始化閉包自己的狀態，也可用 `[ptr = std::move(ptr)]` 接管可移動資源 |

`[=]` 和 `[&]` 為需要隱式捕獲的區域性變數指定預設策略。回撥會被儲存、返回或交給別的執行緒時，顯式捕獲能讓依賴一眼可見。

## 看同一個閾值怎樣影響回撥

```cpp
#include <algorithm>
#include <iostream>
#include <vector>

auto make_filter(int minimum)
{
    return [limit = minimum](int score) { return score >= limit; };
}

int main()
{
    int limit = 60;
    auto snapshot = [limit](int score) { return score >= limit; };
    auto current = [&limit](int score) { return score >= limit; };
    limit = 80;
    std::cout << snapshot(70) << ' ' << current(70) << '\n';

    auto passes = make_filter(75);
    std::cout << passes(80) << '\n';

    std::vector<int> scores{60, 95, 80};
    std::sort(scores.begin(), scores.end(),
              [](auto a, auto b) { return a > b; });
    std::cout << scores.front() << '\n';
}
```

用 C++14 或更新標準編譯，實際輸出如下。

```text
1 0
1
95
```

`snapshot` 沿用建立時的 60，所以 70 透過。`current` 每次訪問外層變數，此時閾值是 80。排序比較器用 C++14 的 `auto` 引數，實參型別由每次呼叫推導。

`make_filter` 返回的閉包持有自己的整數，原引數銷燬後仍然能呼叫。如果改成 `[&minimum]`，在函式外呼叫時就會透過懸垂引用訪問原引數。非同步回撥也一樣，複製一個裸指標只複製地址，捕獲 `this` 也不會延長物件的生命週期。引用仍有效時，跨執行緒讀寫共享狀態還要有同步。

## 參考資料

- 國內：[常坤：現代 C++ 教程·語言執行期的強化](https://changkun.de/modern-cpp/zh-cn/03-runtime/)：正文采用 C++14 泛型 lambda 與初始化捕獲的版本界線。
- 國內：[程式廚：C++ lambda 捕獲、閉包狀態與生命週期](https://www.chengxuchu.com/cpp/algorithms/lambda-captures/)：正文采用捕獲儲存外部狀態、引數接收演算法輸入的區別。
- 國內：[阿里雲開發者社群：C++14 Lambda 初始化捕獲](https://developer.aliyun.com/article/1410280)：正文采用初始化捕獲可以把可移動資源轉入閉包的用法。
- 國內：[騰訊雲開發者社群：C++11 lambda 表示式](https://developer.cloud.tencent.com/article/2603920)：正文采用 `mutable` 修改按值捕獲的副本及其驗證思路。
- 國外：[C++ 工作草案：lambda 捕獲規則](https://eel.is/c%2B%2Bdraft/expr.prim.lambda.capture)：正文核對按值捕獲的閉包成員及其初始化時機。
- 國外：[cppreference：Lambda expressions](https://en.cppreference.com/cpp/language/lambda)：正文核對語法、懸垂引用，以及 `this` 指標相關的生命週期邊界。
- 國外：[C++ Core Guidelines F.53：跨作用域使用 lambda](https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines#Rf-reference-capture)：正文采用儲存或返回回撥時檢查區域性引用生命週期的規則。

---

## [Q-16398] C++ 物件導向的封裝、繼承和多型分別是什麼？

- **難度**：基礎 ｜ **題型**：概念解釋 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-16398
- **考點聚焦**：介面邊界與型別行為。用簡單類關係說明訪問控制、複用和執行時或編譯期多型，交代三者的不同作用。

## 核心回答

**封裝讓類維護自己的狀態，繼承讓派生型別沿用或擴充套件基類的介面與實現，多型讓同一個虛擬函式呼叫按實際物件的型別選擇實現。** 用列印任務舉例，頁數由任務自己校驗，普通任務和加急任務共用按頁計費，加急任務還能透過同一個報價介面算出附加費用。

- **封裝。** 把資料和操作組織在類裡，透過 `private` 限制直接訪問，由建構函式和公開成員維護狀態規則。例如把頁數設為私有，構造時拒絕非正數。
- **繼承。** `ExpressJob : public PrintJob` 表示加急任務可以用作列印任務。它可沿用基類的報價實現，再增加自己的行為。派生類要使用基類的私有狀態，可以呼叫基類開放的成員。
- **多型。** 基類宣告 `virtual` 函式，派生類用 `override` 明確覆寫。傳遞基類引用或指標時，仍訪問原來的派生物件，虛擬函式呼叫會選中派生類版本。

## 同一個物件，按引用和按值的結果

```cpp
#include <iostream>
#include <stdexcept>

class PrintJob {
public:
    explicit PrintJob(int pages) : pages_(pages)
    {
        if (pages <= 0) {
            throw std::invalid_argument("pages must be positive");
        }
    }

    virtual ~PrintJob() = default;

    virtual long long fee() const
    {
        return 2LL * pages_;
    }

private:
    int pages_;
};

class ExpressJob : public PrintJob {
public:
    ExpressJob(int pages, int extra) : PrintJob(pages), extra_(extra) {}

    long long fee() const override
    {
        return PrintJob::fee() + extra_;
    }

private:
    int extra_;
};

long long fee_by_reference(const PrintJob& job)
{
    return job.fee();
}

long long fee_by_value(PrintJob job)
{
    return job.fee();
}

int main()
{
    ExpressJob urgent(3, 9);
    std::cout << fee_by_reference(urgent) << '\n';
    std::cout << fee_by_value(urgent) << '\n';
}
```

實際輸出如下。

```text
15
6
```

引用引數繫結到 `urgent` 的基類部分，實際物件仍是 `ExpressJob`，所以呼叫加急報價。按值引數則根據基類部分建立了一個獨立的 `PrintJob` 物件，派生類的 `extra_` 沒有複製進去。這叫**物件切片**。同樣的問題也會出現在往 `std::vector<PrintJob>` 放入加急任務時。如果函式只借用任務，引數可用 `const PrintJob&`。如果容器需要持有不同型別的列印任務，可以用 `std::unique_ptr<PrintJob>` 儲存所有權。

## 參考資料

- 國內：[程式廚：C++ 物件切片](https://www.chengxuchu.com/cpp/objects/object-slicing/)：正文采用基類引用與單獨構造基類物件的區別，解釋物件切片發生的位置。
- 國內：[程式廚：C++ 類與物件的封裝與訪問控制](https://www.chengxuchu.com/cpp/objects/classes-object-invariants/)：正文采用由建構函式和受控介面維護類的不變數。
- 國內：[騰訊雲開發者社群：探尋 C++ 之旅·繼承](https://developer.cloud.tencent.com/article/2526852)：正文采用公有繼承和基類私有成員的訪問邊界。
- 國內：[林銳：高質量 C++/C 程式設計指南](https://raw.githubusercontent.com/it-ebooks-0/it-ebooks-201703-part1/master/%E9%AB%98%E8%B4%A8%E9%87%8F%20C%20C%2B%2B%20%E7%BC%96%E7%A8%8B%E6%8C%87%E5%8D%97%EF%BC%88%E6%9E%97%E9%94%90%EF%BC%89.pdf#page=21)：正文采用用公開介面表達必要操作、隱藏私有資料的類設計原則。
- 國外：[C++ 工作草案：虛擬函式 class.virtual](https://eel.is/c++draft/class.virtual)：正文采用虛擬函式按動態型別呼叫以及 `override` 的編譯檢查。
- 國外：[cppreference：Derived classes](https://en.cppreference.com/cpp/language/derived_class)：正文采用公有繼承的替換關係與派生物件中的基類子物件概念。
- 國外：[C++ Core Guidelines C.67：多型基類的複製與移動](https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines#Rc-copy-virtual)：正文采用基類按值複製會產生切片的規則。

---

## [Q-6464] C++ 函式過載、覆蓋與隱藏如何區分？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6464
- **考點聚焦**：過載選擇與虛擬函式分派。過載是同作用域不同簽名供編譯期選擇，覆蓋是派生類重寫匹配的虛擬函式，隱藏是派生同名遮住基類名字；用override檢查是否真覆蓋。

## 核心回答

看一個成員函式呼叫時，順著三個步驟判斷：**先按名字查詢，再做過載決議，選中虛擬函式後再按物件的實際型別決定執行哪個覆蓋版本。**

- **過載**是在同一個候選集合裡，根據實參選出最匹配的同名函式。普通函式可透過引數個數或型別區分。成員函式尾部的 `const`、引用限定符也能影響選擇。兩個普通函式僅返回型別不同會編譯失敗。
- **覆蓋（override）**是派生類提供基類虛擬函式的實現。函式名、引數型別與成員函式的 `const`、引用限定符等要匹配。返回型別通常相同，符合協變條件的類指標或引用也可以。寫上 `override`，簽名不匹配就會在編譯時暴露。
- **隱藏**發生在名字查詢階段。比如單繼承中，派生類宣告瞭一個同名成員，查詢這個名字就會停在派生類。即使基類有引數更匹配的版本，那個版本也沒有進入候選集合。

## 覆蓋一個虛擬函式，為什麼其他過載也找不到？

下面基類的 `send` 有兩個過載。派生類只覆蓋了數字版本。透過不同靜態型別呼叫，編譯器看到的候選集合不同。

```cpp
#include <iostream>
#include <string_view>

struct Base {
    virtual const char* send(int) const { return "Base number"; }
    const char* send(std::string_view) const { return "Base text"; }
};

struct Hidden : Base {
    const char* send(int) const override { return "Hidden number"; }
};

struct Visible : Base {
    using Base::send;
    const char* send(int) const override { return "Visible number"; }
};

int main() {
    const Hidden hidden;
    const Base& api = hidden;
    const Visible visible;

    std::cout << api.send(7) << '\n';
    std::cout << api.send("ping") << '\n';
    std::cout << hidden.Base::send(7) << '\n';
    std::cout << visible.send(7) << '\n';
    std::cout << visible.send("ping") << '\n';
}
```

```text
Hidden number
Base text
Base number
Visible number
Base text
```

`api.send(7)` 先在 `Base` 的兩個過載裡選中數字虛擬函式，再呼叫物件實際型別 `Hidden` 的實現。把呼叫改成 `hidden.send("ping")`，名字查詢只找到數字版，字串實參匹配不了。即使把 `Hidden::send(int)` 改成另一個引數簽名，只要名字仍叫 `send`，基類同名函式仍可能被隱藏。

`Visible` 用 `using Base::send` 把基類同名過載引入候選集合，同時保留自己的虛擬函式覆蓋。顯式寫 `hidden.Base::send(7)` 則直接呼叫基類實現，跳過虛分派。

## 基類沒有 virtual 時會怎樣？

如果去掉基類數字版的 `virtual`，派生類寫著 `override` 會編譯失敗。此時即使寫出同簽名的派生函式，透過 `Base&` 呼叫也會執行基類版本。還有一個常見錯誤是留下基類的 `virtual`，卻漏寫派生函式的尾部 `const`。加上 `override` 也能在編譯時發現這個問題。

## 參考資料

- 國內：[清華大學出版社教材第 6 章《函式》](https://www.tup.tsinghua.edu.cn/upload/books/yz/101076-01.pdf#page=12)：正文采用引數列表區分普通函式過載及僅改變返回型別不構成過載的規則。
- 國內：[星夜夏空《C++ 學習：繼承》](https://www.cnblogs.com/xingyexiakong/articles/21092729)：正文采用派生類同名函式遮蔽基類多個過載、類名限定訪問的例子。
- 國內：[尚方鹹魚《同名函式判斷條件（過載，隱藏，覆蓋）》](https://www.cnblogs.com/FishSmallWorld/p/17117830.html)：正文采用尾部 `const` 遺漏與 `override` 編譯診斷。
- 國內：[wenllsz《派生類函式的重實現規則》](https://www.cnblogs.com/wenllsz/archive/2012/11/13/2768617.html)：正文采用覆蓋一個過載會遮蔽其餘同名成員，以及用 `using` 把它們引入候選集合的處理。
- 國外：[C++ 工作草案：成員名查詢](https://eel.is/c%2B%2Bdraft/class.member.lookup)：正文采用先查當前類、找不到名字時再查基類的規則。
- 國外：[C++ 工作草案：虛擬函式](https://eel.is/c%2B%2Bdraft/class.virtual)：正文采用覆蓋、協變返回型別、顯式限定跳過虛分派的規則。
- 國外：[cppreference：Using-declaration](https://en.cppreference.com/cpp/language/using_declaration)：正文采用引入基類過載後，派生函式仍然覆蓋相應基類虛擬函式的規則。

---

## [Q-12513] C++ 程式發生記憶體洩漏時，怎樣排查和定位？

- **難度**：進階 ｜ **題型**：故障排查 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-12513
- **考點聚焦**：分配釋放與所有權。復現持續增長並跟蹤分配棧及持有關係，區分正常快取和失去釋放路徑的物件，修正資源生命週期後重複驗證。

## 核心回答

**先復現哪類操作讓本應釋放的記憶體持續增長，再用堆分析工具找到新增的未釋放分配，沿呼叫棧回到程式碼確認誰應該負責釋放。** RSS 上升只能作為線索。分配器可能保留可複用頁面，快取也可能在預熱期間正常增大。要重複同一批建立、使用、關閉操作，在每批結束並等非同步收尾後，對比仍在用的堆分配或物件計數。

1. **縮小範圍。** 把請求型別、資料規模和併發量固定下來。對比預熱結束和若干批請求結束後的記憶體。先判斷增長來自堆分配、匿名對映還是別的區域。若懷疑某類物件一直活著，可以記錄建立和銷燬次數以及容器內的物件數。
2. **定位到分配棧。** 讓最小用例覆蓋出錯分支、取消或關閉流程，在測試構建保留除錯資訊。在支援的平臺上，用 LeakSanitizer 復現後檢視分配棧。Linux 也可以用 Heaptrack 對比增長階段的堆分配與呼叫樹。按仍未釋放的位元組數和塊數查詢持續增長的呼叫棧，單看累計分配熱點容易把頻繁分配又及時釋放的程式碼找出來。
3. **順著引用查實際所有者。** 分配棧告訴你物件在哪裡建立，真正丟失所有權或忘記解除引用的地方可能在另一條程式碼路徑。檢查錯誤返回、資源轉交、非同步回撥、迴圈引用和長期持有的容器。物件若一直被全域性表引用，基於不可達性掃描的工具可能看不到洩漏，需要查容器的刪除路徑和物件壽命。
4. **修補後重跑相同場景。** 驗證可疑分配棧的未釋放物件消失，或長時間執行後仍在用的物件數趨穩。分配器仍可能複用手頭的頁面，RSS 因此有時保持在高位。

## 用分配棧定位迴圈引用

下面模擬一組在連線結束時應共同銷燬的父子物件。兩邊都持有 `shared_ptr` 時，函式返回後各自仍被對方持有。修復時保留父物件對子物件的所有權，把子物件指向父物件的回鏈改成 `weak_ptr`。

```cpp
#include <array>
#include <memory>

struct Child;

struct Parent {
    std::shared_ptr<Child> child;
};

struct Child {
#ifdef FIX_LEAK
    std::weak_ptr<Parent> parent;
#else
    std::shared_ptr<Parent> parent;
#endif
    std::array<char, 1024> payload{};
};

void open_then_close()
{
    auto owner = std::make_shared<Parent>();
    owner->child = std::make_shared<Child>();
    owner->child->parent = owner;
}

int main()
{
    for (int i = 0; i < 8; ++i) {
        open_then_close();
    }
}
```

在 macOS 把程式碼存為 `LeakDemo.cpp`，分別檢查兩次。

```bash
clang++ -std=c++17 -O0 -g LeakDemo.cpp -o before
MallocStackLogging=1 leaks --atExit -- ./before

clang++ -std=c++17 -O0 -g -DFIX_LEAK LeakDemo.cpp -o after
MallocStackLogging=1 leaks --atExit -- ./after
```

本機執行時，修復前的報告出現父子物件的 `ROOT CYCLE`，分配棧指向 `open_then_close()`。回到函式能看到，兩個 `make_shared` 都正常，真正延長物件壽命的是第三條語句建立的強引用回鏈。只改回鏈的型別後，同一檢查報告 `0 leaks`。

## 參考資料

- 國內：[騰訊雲開發者社群：C++ 記憶體問題排查攻略](https://cloud.tencent.com/developer/article/2444468)：正文采用按仍未釋放的分配及其呼叫棧歸組，並在穩定用例中區分正常分配和疑似洩漏。
- 國內：[美團技術：堆外記憶體洩漏排查及經驗總結](https://tech.meituan.com/2019/01/03/spring-boot-native-memory-leak.html)：正文采用先判斷增長區域，再核對堆分析工具是否覆蓋這類分配的思路。
- 國內：[阿里雲開發者社群：C/C++ 記憶體洩漏檢測](https://developer.aliyun.com/article/1393852)：正文采用保留除錯符號、將分配地址對應回原始檔的方式。
- 國內：[morty-root：Heaptrack 使用指南](https://www.cnblogs.com/morty-root/p/19652985)：正文采用對照堆時間線與聚合呼叫樹來縮小分配路徑。
- 國外：[Apple：Finding Memory Leaks](https://developer.apple.com/library/archive/documentation/Performance/Conceptual/ManagingMemory/Articles/FindingLeaks.html)：正文采用 `leaks` 的可達性檢查、分配棧記錄及可重複測試方式。
- 國外：[LLVM：LeakSanitizer](https://clang.llvm.org/docs/LeakSanitizer.html)：正文采用支援平臺上的測試構建和符號化洩漏報告。
- 國外：[KDE：Heaptrack](https://github.com/KDE/heaptrack)：正文采用結合時間變化、在用分配與呼叫棧的分析方式，區分記憶體洩漏和短命分配熱點。

---

## [Q-6460] C++ 的左值引用、右值引用與值類別如何對應？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6460
- **考點聚焦**：值類別與引用繫結。左值引用通常繫結有身份的物件，右值引用可繫結臨時或被轉為將亡值的物件；具名右值引用表示式仍是左值，std::move只是轉換，是否移動由被調函式決定。

## 核心回答

**值類別描述表示式，左值引用和右值引用是宣告中的型別。** 以同型別的物件為例，普通非 `const` 的 `T&` 繫結左值，`const T&` 也能繫結右值，固定型別的 `T&&` 可以繫結純右值或將亡值。在函式呼叫中直接用一個具名右值引用變數，它的名字表示式仍是左值。

`std::move(x)` 將物件表示式轉換為將亡值，使它能匹配右值過載。真正的資源轉移發生在選中的移動構造、移動賦值或業務函式里。

## 三種基本值類別怎麼區分？

| 值類別           | 說明                                       | 例子                                         |
| ---------------- | ------------------------------------------ | -------------------------------------------- |
| 左值 `lvalue`    | 表示式標識一個物件或函式。                 | 變數名 `name`、解引用 `*p`。                 |
| 將亡值 `xvalue`  | 仍標識某個物件，允許後續操作重用它的資源。 | `std::move(name)` 仍對應原來的 `name` 物件。 |
| 純右值 `prvalue` | 表示式用於產生運算的值或初始化結果物件。   | 字面量 `42`、`std::string{"tmp"}`。          |

廣義左值（`glvalue`）包含左值與將亡值，右值（`rvalue`）包含將亡值與純右值。將亡值未必馬上銷燬。例如對一個仍會繼續使用的區域性物件求值 `std::move(name)`，仍然得到表示原物件的將亡值。

## 具名右值引用怎樣選擇過載？

```cpp
#include <iostream>
#include <string>
#include <type_traits>
#include <utility>

void inspect(const std::string&) { std::cout << "const&\n"; }
void inspect(std::string&&) { std::cout << "&&\n"; }

int main() {
    std::string name = "job";
    std::string&& ref = std::move(name);
    static_assert(std::is_same_v<decltype(ref), std::string&&>);
    static_assert(std::is_same_v<decltype((ref)), std::string&>);

    inspect(ref);
    inspect(std::move(ref));
    inspect(std::string{"tmp"});
    std::cout << name << '\n';
}
```

輸出依次為 `const&`、`&&`、`&&`、`job`。對裸名字使用 `decltype(ref)` 得到變數的宣告型別。用 `decltype((ref))` 檢查表示式時，左值結果體現為 `std::string&`。第一次呼叫按左值繫結，後兩次按右值繫結。兩個 `inspect` 都只列印過載名，所以原來的字串仍是 `job`。

如果把程式碼改成 `std::string target = std::move(ref);`，對這個可修改的字串會選中移動構造。真正移動後，源字串仍有效，但狀態未指定，不能假設一定為空。在泛型函式中，像 `template<class T> void relay(T&& arg)` 這樣由實參推導的情形可以用 `std::forward<T>(arg)` 保留傳入引數的左值或右值性質。

## 參考資料

- 國內：[pe0128：值類別、移動語義與完美轉發](https://pe0128.github.io/cppIF/guide/move.html)：採用基本分類、引用繫結和需要推導的轉發引用界線。
- 國內：[陳渺：右值引用與移動語義](https://chenmiaoi.github.io/modern_cpp/standards/cpp11/move-semantics.html)：參考把 `std::move` 的轉換與隨後執行的移動構造分開解釋。
- 國內：[歐長坤：現代 C++ 教程](https://changkun.de/modern-cpp/pdf/modern-cpp-tutorial-zh-cn.pdf#page=40)：參考同一個字串物件透過兩種引用過載觀察繫結。
- 國內：[Darwin Yuan：Understanding Modern C++](https://modern-cpp.readthedocs.io/_/downloads/zh-cn/latest/pdf/#page=13)：採用具名右值引用的型別與名字表示式分別判斷的例子。
- 國外：[C++ 工作草案：Value category](https://eel.is/c++draft/basic.lval)：核對三種基本類別、重疊分組和具名引用表示式。
- 國外：[C++ 工作草案：Reference initialization](https://eel.is/c++draft/dcl.init.ref)：核對引用對相容型別表示式的繫結規則。
- 國外：[cppreference：std::move](https://en.cppreference.com/cpp/utility/move)：核對轉換效果、右值過載的選擇及移動後物件狀態。

---

## [Q-6166] C++ vector 如何擴容，容量變化對複雜度與引用有效性有什麼影響？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6166
- **考點聚焦**：攤還擴容與迭代器失效。容量不足時分配更大連續空間並遷移元素，舊引用可能失效；reserve 減少重分配，追加攤還快但單次可為 O(n)。

## 核心回答

**`std::vector<T>`（`T` 為 `bool` 的特化除外）把元素連續存放。尾部追加時如果新大小超過 `capacity()`，就要重新分配，遷移已有元素，再釋放舊儲存。** 單次擴容的元素運算元是 $O(n)$，連續尾插的攤銷複雜度是 $O(1)$。一旦重新分配，舊的元素引用、指標、迭代器和 `end()` 都失效。

`size()` 是當前元素個數，`capacity()` 是現有儲存能容納的元素數。常見實現按比例增加容量，讓擴容間隔越來越長。以翻倍為例，連續追加 $n$ 個元素，搬遷量是 $1+2+4+\cdots$，總計 $O(n)$，攤到每次追加就是常數。標準保證攤銷複雜度，增長倍數由實現決定。例如 LLVM libc++ 21.1 的常規增長計算取當前容量的兩倍和本次所需容量中的較大值，接近上限時還有單獨分支。

遷移已有類物件時，庫實現通常會結合移動構造是否為 `noexcept`、能否複製來選擇。移動可能拋異常且複製可用時，可以複製，使遷移中途失敗時仍保有原元素。如果型別只能移動，移動又拋異常，`reserve()` 的強異常保證可以不成立。`emplace_back()` 能原位構造新元素，容量不足時仍要處理已有元素的遷移。

## 怎樣預留容量，怎樣判斷引用能否沿用？

- **已知將匯入的元素數**，在追加前呼叫 `reserve(n)`。它保證容量至少到 `n`，`size()` 保持原值，只有 `n > capacity()` 才會重新分配。`resize(n)` 把實際元素數調整到 `n`，會新增元素或銷燬尾部元素。
- **每次尾插前預留一個位置**，如迴圈裡呼叫 `reserve(size() + 1)`，有可能把成比例增長改成逐次重新分配，累計搬遷量可到 $O(n^2)$。
- **先判斷有沒有重新分配，再看插入位置。** 容量足夠時，尾插後的舊元素引用、指標和迭代器仍有效，但舊 `end()` 失效。中間插入即使容量夠，插入位置及其後的引用、指標和迭代器也會失效。需要繼續訪問時，從容器重新取位置。若從頭到尾只追加，儲存舊元素的下標也能在擴容後找到它。

```cpp
#include <iostream>
#include <vector>

int main() {
    std::vector<int> readings;
    readings.reserve(2);
    std::cout << readings.size() << ' ' << std::boolalpha
              << (readings.capacity() >= 2) << '\n';

    readings.push_back(10);
    const int* first = &readings.front();
    readings.push_back(20);
    std::cout << *first << '\n';

    const auto old_capacity = readings.capacity();
    readings.reserve(old_capacity + 1);
    // 已重新分配，从容器取得新地址。
    first = &readings.front();
    std::cout << readings.size() << ' ' << *first << '\n';
}
```

依次輸出 `0 true`、`10`、`2 10`。第二次尾插在預留容量內，可以繼續解引用 `first`。第二次 `reserve()` 明確要求大於原容量，因此後面重新獲取地址。

## 參考資料

- 國內：[香港電腦奧林匹克競賽培訓講義：Advanced C++ STL](https://assets.hkoi.org/training2024/adv-cpp.pdf#page=25)：採用幾何級數求和解釋尾插的攤銷複雜度。
- 國內：[阿秀：STL 模板庫面試筆記](https://interviewguide.cn/notes/03-hunting_job/02-interview/01-04-01-STL.html)：採用新增元素達到容量上限後觸發擴容，以及一次預留批次資料空間的例子。
- 國內：[jessicaland：C++ vector 筆記](https://www.cnblogs.com/jessicaland/p/23654558)：採用區分 `reserve()` 和 `resize()` 的例子，並參考擴容後從容器重新取得元素位置的說明。
- 國內：[現代 C++ 教程：vector 深入](https://awesome-embedded-learning-studio.github.io/Tutorial_AwesomeModernCPP/vol3-standard-library/containers/03-vector-deep-dive)：採用移動構造異常和回滾難度的解釋。
- 國外：[C++ 工作草案：vector](https://eel.is/c++draft/vector)：核對連續儲存、尾插複雜度、容量規則和迭代器有效性。
- 國外：[cppreference：vector::reserve](https://en.cppreference.com/cpp/container/vector/reserve)：核對反覆預留一個位置的後果，以及不可複製元素移動拋異常的邊界。
- 國外：[LLVM libc++ 21.1.0：vector 原始碼](https://github.com/llvm/llvm-project/blob/llvmorg-21.1.0/libcxx/include/__vector/vector.h#L816-L826)：核對一個具體標準庫實現的增長公式。

---

## [Q-6463] RAII 如何將資源的獲取與釋放繫結到物件生命週期？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6463
- **考點聚焦**：物件析構與資源所有權。把檔案、記憶體或鎖封裝為物件，構造時獲得有效資源，析構時釋放；作用域退出和異常展開都觸發清理，移動操作轉移唯一所有權。

## 核心回答

**RAII（資源獲取即初始化）把釋放資源的責任交給物件。** 在構造時取得資源，或者在取得資源後立即交給一個所有者。正常走到作用域末尾、提前 `return`，或者異常展開離開作用域時，已經成功構造的區域性所有者會析構，在同一個析構路徑釋放資源。比如 `std::ofstream` 管理檔案，`std::lock_guard` 在構造時加鎖，在析構時解鎖。

資源也可以由一個類的成員持有。普通建構函式中，如果外層物件的構造在中途丟擲異常，外層物件還沒構造完成，語言會清理已經構造好的成員和基類。因此，應讓每份資源在下一步可能失敗之前就由成員或區域性所有者接管。

## 建構函式拋異常，之前開啟的檔案怎樣關閉？

下面的 `Reader` 在成員初始化時開啟臨時檔案，交給帶 `FileCloser` 的 `std::unique_ptr`。用引數模擬後續的檔案頭校驗失敗。

```cpp
#include <cstdio>
#include <memory>
#include <stdexcept>

struct FileCloser {
    void operator()(std::FILE* file) const noexcept {
        std::puts(std::fclose(file) == 0 ? "file closed" : "close failed");
    }
};

class Reader {
public:
    explicit Reader(bool invalid_header) : file_(std::tmpfile()) {
        if (!file_) {
            throw std::runtime_error("open failed");
        }
        if (invalid_header) {
            throw std::runtime_error("bad header");
        }
    }

    ~Reader() { std::puts("Reader destroyed"); }

private:
    std::unique_ptr<std::FILE, FileCloser> file_;
};

int main() {
    { Reader ok(false); }

    try {
        Reader bad(true);
    } catch (const std::runtime_error& error) {
        std::puts(error.what());
    }
}
```

臨時檔案建立和關閉都成功時，輸出如下。

```text
Reader destroyed
file closed
file closed
bad header
```

正常路徑先執行 `Reader` 的解構函式體，再析構檔案成員。異常路徑裡，`Reader` 未構造完成，只有已經構造好的檔案成員負責關閉。若只把裸 `FILE*` 存入成員，並把關閉邏輯全部放進 `Reader` 的解構函式，異常路徑就可能漏掉關閉。

## 封裝資源時還需要約定什麼？

- **誰負責關閉。** 一份獨佔資源只能有一個負責釋放的所有者。實現自己的控制代碼類時，通常禁用複製，需要轉移時用移動，並將原物件置為空狀態。需要暫借檔案控制代碼的程式碼只在所有者有效期間使用它。
- **保護範圍有多大。** `std::lock_guard<std::mutex> guard(mutex);` 的作用域應覆蓋訪問共享狀態的整段程式碼。離開該作用域會釋放鎖，鎖物件本身繼續由其所有者管理。
- **怎樣處理清理失敗。** 析構中的清理應避免向外拋異常。檔案寫入或關閉失敗必須反饋給業務時，可以在正常流程顯式完成並檢查結果，同時保留析構作為異常退出時的清理路徑。

## 參考資料

- 國內：[山東理工大學 Vinci Wiki：RAII](https://vinci.sdut.edu.cn/wiki/2023-10-05-cplusplus-jiao-xue/2000-0800-raii)：採用檔案流、互斥鎖和多返回路徑三個資源管理例子。
- 國內：[360：C/C++ 安全規則 · 使資源接受物件化管理](https://saferules.github.io/detail/ID_ownerlessResource.html)：參考由帶自定義刪除器的成員接管系統控制代碼，以及獨佔所有權的轉移。
- 國內：[陳碩：muduo Mutex.h](https://github.com/chenshuo/muduo/blob/master/muduo/base/Mutex.h)：參考區分互斥量自身壽命與持鎖區間。
- 國內：[騰訊雲開發者社群：C++ 異常處理 · 自動資源釋放](https://developer.cloud.tencent.com/article/2621731)：參考構造失敗及檔案關閉錯誤檢查的工程案例。
- 國外：[C++ 工作草案：Stack unwinding](https://eel.is/c++draft/except.ctor)：核對普通構造失敗時已經完成初始化的子物件如何析構。
- 國外：[C++ 工作草案：lock_guard](https://eel.is/c++draft/thread.lock.guard)：核對加鎖、解鎖和作用域的語義。
- 國外：[C++ Core Guidelines：R.1](https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines#Rr-raii)：採用把成對資源操作封裝到物件的介面約定。

---

## [Q-6447] C/C++ 中陣列、陣列名、指標陣列與陣列指標有什麼區別？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6447
- **考點聚焦**：陣列物件與指標型別。int *a[3]是三個指標組成的陣列，int (*p)[3]是指向三元素陣列的指標；陣列名常退化為首元素指標，但sizeof陣列得到整個陣列大小。

## 核心回答

**陣列是一段連續存放同類元素的物件，陣列名是這個物件的名字。** 在 `int *p = a` 這類表示式裡，陣列 `a` 會轉換成指向第一個元素的指標。直接對完整陣列用 `sizeof a`，得到的是整個陣列大小；`&a` 得到指向整個陣列的指標。

| 宣告                   | 它表示什麼                                       |
| ---------------------- | ------------------------------------------------ |
| `int a[3]`             | 三個連續的 `int`                                 |
| `int *p = a`           | 指向一個 `int`，這裡指向 `a[0]`                  |
| `int *pointers[3]`     | 三個 `int*` 組成的陣列，每個指標可以指向不同物件 |
| `int (*whole)[3] = &a` | 一個指標，指向由三個 `int` 組成的整個陣列        |

看 `+1` 最容易區分。對 `int*` 加 1 前進一個 `int`，對 `int (*)[3]` 加 1 前進一整組三個 `int`。如果指向的只是單個陣列 `a`，那麼 `whole + 1` 已經是尾後指標，不能解引用。如果指向二維陣列的第一行，`row + 1` 則可以指向真實存在的第二行。

## 實測一維、二維和指標陣列

同一段程式碼可以按 C11 和 C++17 編譯執行。

```c
#include <stdio.h>

static int last_in_second_row(int rows[][3])
{
    return rows[1][2];
}

int main(void)
{
    int a[3] = {10, 20, 30};
    int *element = a;
    int (*whole)[3] = &a;

    int grid[2][3] = {{1, 2, 3}, {4, 5, 6}};
    int (*row)[3] = grid;
    int *pointers[3] = {&a[2], &grid[0][0], &a[0]};

    printf("elements: %zu\n", sizeof a / sizeof *element);
    printf("stride in ints: %zu %zu\n",
           sizeof *element / sizeof(int), sizeof *whole / sizeof(int));
    printf("values: %d %d %d\n",
           (*(row + 1))[2], *pointers[0], last_in_second_row(grid));
}
```

兩種編譯模式的輸出相同。

```text
elements: 3
stride in ints: 1 3
values: 6 30 6
```

`grid` 的元素是整行 `int[3]`，所以用來初始化指標時只轉換最外層，得到 `int (*)[3]`。而 `pointers` 的元素是 `int*`，轉換後才得到 `int**`。把程式碼裡的 `row` 改成 `int **row = grid`，C 和 C++ 都會給出型別不匹配的診斷。

函式形參寫成 `int rows[][3]`，宣告會調整成 `int (*rows)[3]`，保留列數，行數需要另外傳入。在函式內對這個形參取 `sizeof`，得到的是指標大小。C++ 若要把陣列的長度一同保留在型別裡，可以用陣列引用，例如 `int (&ref)[3] = a`。

## 參考資料

- 國內：[QiuhaoLi：C 語言陣列名與首元素指標](https://www.cnblogs.com/liqiuhao/p/7737539.html)：正文采用 `sizeof` 和 `&` 兩種能看出陣列型別的操作。
- 國內：[何磊：關於多維陣列、指標及函式引數](https://www.cnblogs.com/heleifz/p/cpp-pointer-array.html)：正文采用把二維陣列看成以整行為元素的陣列。
- 國內：[程式設計指北：C/C++ 陣列形參與陣列引用](https://csguide.cn/cpp/basics/array_and_pointer.html)：正文采用形參中的 `sizeof` 與 C++ 陣列引用的對照。
- 國內：[progressive_bird：C 語言系列·指標](https://www.cnblogs.com/progressive-blog/p/23670795)：正文采用指標陣列的元素是指標，所指物件可分開存放。
- 國外：[WG14 C11 工作草案 N1570](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf#page=72)：正文核對陣列到首元素指標的轉換規則及例外。
- 國外：[C++ 工作草案：Array-to-pointer conversion](https://eel.is/c%2B%2Bdraft/conv.array)：正文核對轉換結果指向陣列的第一個元素。
- 國外：[C++ 工作草案：Functions](https://eel.is/c%2B%2Bdraft/dcl.fct)：正文核對宣告中陣列形參調整為指標形參。

---

## [Q-6452] C/C++ volatile 約束哪些訪問，為什麼不能代替執行緒同步？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6452
- **考點聚焦**：可觀察訪問與併發同步。volatile 要求按語言和實現規則保留可觀察訪問，但不保證複合操作原子或執行緒間順序；共享計數等場景仍用原子或鎖建立同步。

## 核心回答

**C/C++ 的 `volatile` 約束編譯器對相關訪問的最佳化。** 按實現的規則，透過 `volatile` 型別讀取的值即使前後看起來一樣，兩次訪問也可能有各自的可觀察效果。它不會把讀改寫變成原子操作，也不會線上程之間建立先行發生關係。兩個執行緒同時讀寫同一個普通 `volatile` 變數，至少一方寫入又沒有同步，仍然會發生資料競爭，行為未定義。

例如 `volatile unsigned *p` 修飾的是透過 `p` 訪問的物件。裝置驅動輪詢狀態暫存器時，外設可能自己更新暫存器，編譯器需要保留讀取。實際訪問寬度、順序和匯流排行為要遵循晶片或平臺的介面，例如 Linux 驅動通常使用 `readl` / `writel`。裸機中斷與主迴圈若共享標誌，`volatile` 可以保留讀寫，訪問是否不可分割、標誌以外的資料怎樣一起交接，仍由平臺的中斷和同步規則決定。

## 同樣讀兩次，最佳化後的指令不同

```c
unsigned sum_plain(const unsigned *p)
{
    unsigned first = *p;
    unsigned second = *p;
    return first + second;
}

unsigned sum_volatile(const volatile unsigned *p)
{
    unsigned first = *p;
    unsigned second = *p;
    return first + second;
}
```

Apple Clang 在 AArch64 上分別按 C11 和 C++17 用 `-O2 -S` 編譯，兩種模式的結果一致。普通版本只保留一條 `ldr`，並複用這次讀取的值；`volatile` 版本保留兩條 `ldr`。這是這段程式碼的編譯結果，不能由此推斷每次訪問都繞過快取，或給普通記憶體操作加了屏障。

## 執行緒之間怎麼交接資料？

共享計數應當使用原子讀改寫，例如 C++ 的 `fetch_add`，或把整個讀改寫放進同一把鎖。執行緒之間傳遞“資料已準備好”時，還要保證標誌前寫入的資料也能安全讀取。例如生產者先寫 `sample`，再用原子標誌執行 release 寫。消費者用 acquire 讀到了這次寫入的 `true`，就可以讀取 `sample`。

```cpp
#include <atomic>
#include <iostream>
#include <thread>

int main()
{
    int sample = 0;
    std::atomic<bool> ready{false};

    std::thread producer([&] {
        sample = 42;
        ready.store(true, std::memory_order_release);
    });

    while (!ready.load(std::memory_order_acquire)) {
        std::this_thread::yield();
    }

    std::cout << sample << '\n';
    producer.join();
}
```

程式實際輸出 `42`。讀取發生在 `join` 等待生產者退出之前，資料交接由標誌上的 release/acquire 完成。C11 中也可以用 `<stdatomic.h>` 的原子型別和相應記憶體序表達這一關係。

## 參考資料

- 國內：[騰訊雲開發者社群：C/C++ volatile 與記憶體屏障](https://cloud.tencent.com/developer/article/1403223)：正文采用共享標誌從 `volatile` 改用原子的例子。
- 國內：[PenguinLab：無鎖的藝術與陷阱](https://awesome-embedded-learning-studio.github.io/PenguinLab/notes/linux_kernel_device_drivers/ch07_1)：正文采用計數自增可分成讀、改、寫的解釋。
- 國內：[Tech Notes：資源受限下的 C++](https://kavinchan13.github.io/tech-notes/cpp/embedded_cpp.html)：正文采用區分外設暫存器訪問與普通記憶體同步的思路。
- 國內：[軟體學報：基於變數訪問序模式的中斷資料競爭檢測方法](https://files.sciengine.com/pdfs/1000-9825/8AB094EECB8C4696B721155495D3A24D.pdf#page=4)：正文采用中斷可能拆開多位元組訪問及破壞複合狀態一致性的例子。
- 國外：[WG14 C11 工作草案 N1570](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf#page=140)：正文核對 `volatile` 的可觀察訪問及實現定義邊界。
- 國外：[C++ 工作草案：Data races](https://eel.is/c%2B%2Bdraft/intro.races)：正文核對資料競爭和 release/acquire 如何建立先行發生關係。
- 國外：[Linux 核心文件：Bus-Independent Device Accesses](https://docs.kernel.org/driver-api/device-io.html)：正文核對平臺裝置訪問介面及其與普通記憶體讀取的邊界。

---

## [Q-6481] 為什麼多型基類通常需要虛解構函式，建構函式卻不能為虛擬函式？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6481
- **考點聚焦**：多型銷燬與構造階段。透過基類指標delete派生物件時，通常需虛析構確保派生資源也銷燬；建構函式負責建立物件，不能宣告virtual，構造階段虛呼叫也按當前構造層處理。

## 核心回答

**透過基類指標銷燬派生物件時，普通的單物件 `delete` 要能從實際型別的解構函式開始，所以基類應提供公開的虛析構。** 例如 `Base* p = new Derived` 後呼叫 `delete p`，先執行 `Derived` 的解構函式體，再銷燬它的成員和基類部分。這個場景下，如果基類沒有虛析構，行為未定義。

構造是反過來的過程。寫 `new Derived(args)` 時，建立程式碼已經選定要構造 `Derived`，再根據引數選擇建構函式，按順序構造它的基類和成員。`C++` 不允許給建構函式加 `virtual`。需要根據配置選擇建立哪種派生類時，可以用工廠函式，在裡面選擇具體型別，對外返回 `std::unique_ptr<Base>`。

## 構造和銷燬期間，虛呼叫會進哪一層？

以單繼承為例，用 `std::unique_ptr<Reader>` 管理派生物件。基類和派生類的構造、解構函式分別輸出當前呼叫到的實現。

```cpp
#include <iostream>
#include <memory>

struct Reader {
    Reader() { std::cout << "construct " << kind() << '\n'; }
    virtual ~Reader() { std::cout << "destroy " << kind() << '\n'; }

    virtual const char* kind() const { return "Reader"; }
};

struct FileReader : Reader {
    FileReader() { std::cout << "construct " << kind() << '\n'; }
    ~FileReader() override { std::cout << "destroy " << kind() << '\n'; }

    const char* kind() const override { return "FileReader"; }
};

int main() {
    std::unique_ptr<Reader> reader = std::make_unique<FileReader>();
    std::cout << "use " << reader->kind() << '\n';
}
```

```text
construct Reader
construct FileReader
use FileReader
destroy FileReader
destroy Reader
```

`Reader` 的建構函式執行時，更派生的部分還沒有構造好。`Reader` 的解構函式執行時，那個部分已經銷燬。構造或析構期間，對正在處理的物件呼叫虛擬函式，使用當前構造或析構層級的最終覆蓋函式。作用域結束時，`unique_ptr<Reader>` 的預設刪除器透過 `Reader*` 刪除物件，虛析構讓整個銷燬過程從 `FileReader` 開始。

## 基類可以保留非虛析構嗎？

可以。如果基類介面只供借用，外部的所有者總是按具體型別銷燬物件，就可以將基類解構函式設為 `protected` 且非虛。派生類仍能析構基類部分，外部直接寫 `delete basePtr` 會因為訪問許可權而編譯失敗。需要讓呼叫方透過基類介面擁有並銷燬物件時，例如上面的 `unique_ptr<Reader>`，可以使用 `public: virtual ~Reader() = default;`。

## 參考資料

- 國內：[Coding 101：C++ 多型](https://coding101.linsama.com/docs/basic-knowledge/cpp/polymorphism/)：採用銷燬與構造期間的邊界一節，區分多型刪除與當前層級內的虛呼叫。
- 國內：[文先生：深入探索 C++ 多型③ · 虛析構](https://wenfh2020.com/2023/08/25/cpp-destructor/)：參考基類與派生類按相反順序構造和析構的實驗。
- 國內：[晨的面試覆盤：從型別轉換到連結模型](https://waiting.org.cn/posts/ruanniu-cpp-first-interview)：採用執行時按配置選擇具體類並返回基類智慧指標的工廠思路。
- 國內：[程式廚：C++ 虛解構函式](https://www.chengxuchu.com/cpp/objects/virtual-destructors/)：採用預設 `unique_ptr` 經基類指標刪除和受保護析構的對照。
- 國外：[C++ 工作草案：Delete](https://eel.is/c++draft/expr.delete)：核對透過基類指標普通單物件刪除的條件及未定義行為。
- 國外：[C++ 工作草案：Construction and destruction](https://eel.is/c++draft/class.cdtor)：核對構造與析構期間對當前物件進行虛呼叫的規則。
- 國外：[C++ Core Guidelines：C.35](https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines#c35-a-base-class-destructor-should-be-either-public-and-virtual-or-protected-and-non-virtual)：採用公開虛析構與受保護非虛析構表達兩種所有權約定。

---

## [Q-6475] C++ 指標與引用在繫結、空值和生命週期上有什麼區別？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6475
- **考點聚焦**：別名繫結與生命週期。指標是可儲存或更換地址的變數，可為空；引用是初始化時建立的別名，之後賦值作用於被引用物件，且底層物件必須仍有效。

## 核心回答

**物件指標儲存一個指標值，可以指向某個物件、換一個目標，或用 `nullptr` 表示預設。引用在初始化時繫結到一個物件，後續用它賦值就是修改那個物件。** 使用兩者訪問物件時，都需要確保目標仍然有效。

| 比較項   | 物件指標 `T*`                                              | 左值引用 `T&`                                                               |
| -------- | ---------------------------------------------------------- | --------------------------------------------------------------------------- |
| 繫結     | 透過 `p = &obj` 設定目標，普通指標變數可以改指向。         | 定義時用 `T& r = obj` 繫結，之後保持繫結關係。                              |
| 空值     | `nullptr` 可以表示沒有目標，解引用前要滿足指標有效的前提。 | 引用要求繫結合適的物件，沒有合法的空引用狀態。                              |
| 賦值     | `p = &other` 修改指標自身。`*p = other` 修改目標。         | `r = other` 對繫結的物件賦值。使用內建取地址運算時，`&r` 取得該物件的地址。 |
| 生命週期 | 例如離開區域性物件的作用域後，留在外面的指標可能懸空。       | 引用也可能比被引用物件活得更久。懸空引用不能用來讀取或修改原物件。          |

## 賦值之後，訪問的是誰？

```cpp
#include <iostream>

int main() {
    int first = 10;
    int second = 20;
    int* pointer = &first;
    int& reference = first;

    pointer = &second;
    reference = second;
    *pointer = 30;

    std::cout << first << ' ' << second << ' ' << reference << '\n';
    std::cout << std::boolalpha << (&reference == &first) << '\n';
}
```

輸出為 `20 30 20` 和 `true`。引用賦值把 `second` 當時的值 20 寫進了 `first`。隨後透過指標修改的是 `second`，引用依然繫結 `first`。

## 引數怎麼選？

- 引數必須有物件且要修改它，例如 `void normalize(Buffer& data)`，用引用說明呼叫方應提供有效物件。
- 引數必須有物件，只透過這個引數讀取，例如 `void inspect(const Buffer& data)`，可用常量引用避免複製。
- 引數允許沒有物件，例如 `void report(const Error* error)`，用指標把 `nullptr` 表達為介面的一種合法輸入。

如果區域性物件隨函式退出被銷燬，返回它的地址或引用會讓呼叫方拿到懸空的指標或引用。需要把結果交給呼叫方時，可以直接按值返回。只檢查指標是否為 `nullptr` 無法判斷物件是否還活著。

## 參考資料

- 國內：[Darwin Yuan：Understanding Modern C++](https://modern-cpp.readthedocs.io/_/downloads/zh-cn/latest/pdf/#page=8)：採用透過內建運算子對引用取地址得到原物件地址的例子。
- 國內：[pe0128：指標、引用與引數傳遞](https://pe0128.github.io/cppIF/guide/pointers.html)：參考引用賦值、指標有效性及可空引數的對照。
- 國內：[Light-City：C++ 指標與引用的區別詳解](https://light-city.github.io/stories_things/zh/cpp-things/pointer-vs-reference/)：借鑑常量引用作為只讀引數的場景。
- 國內：[林銳：《高質量 C++/C 程式設計指南》](https://cugwhp.github.io/OOPCPP/Reference/%E7%BC%96%E7%A0%81%E8%A7%84%E8%8C%83/%E6%9E%97%E9%94%90%E3%80%8A%E9%AB%98%E8%B4%A8%E9%87%8FC%2B%2B%E7%BC%96%E7%A8%8B%E6%8C%87%E5%8D%97%E3%80%8B.pdf#page=42)：參考對引用賦值後觀察原物件值變化的例子。
- 國外：[C++ 工作草案：References](https://eel.is/c++draft/dcl.ref)：核對引用初始化、空引用和繫結的基本規則。
- 國外：[C++ 工作草案：Lifetime](https://eel.is/c++draft/basic.life)：核對物件生命週期結束後透過指標或引用訪問的限制。

---

## [Q-38448] 帶虛擬函式和靜態成員的 C++ 基類與派生類物件如何佈局？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-38448
- **考點聚焦**：區分例項內成員、基類子物件、虛表指標和靜態儲存。

## 核心回答

派生類的完整物件裡有**基類子物件和派生類自己的非靜態資料成員**，實現還會按對齊規則留出填充。靜態資料成員獨立於每個例項，普通靜態成員由這個類的物件共享。一個物件可以包含多個多型基類子物件。以常見的 Itanium C++ ABI 為例，這些子物件可以有各自的虛表指標，派生類通常複用主基類的虛表指標。

比如 `struct D : A, B` 的兩個基類都帶虛擬函式。把 `D*` 轉為 `A*` 或 `B*`，得到的是對應基類子物件的地址，兩者可能不同。透過 `B*` 呼叫 `D` 覆蓋的方法時，次虛表的入口可以先調整 `this`，把它從 `B` 子物件地址恢復到實現所需的地址，再執行方法。虛表與函式機器碼獨立於例項存放。

## 用編譯器看兩塊基類子物件

```cpp
#include <iostream>

struct A {
    int a = 1;
    virtual int f() const { return a; }
};

struct B {
    inline static int shared = 0;
    int b = 2;
    virtual int g() const { return b; }
};

struct D : A, B {
    int d = 3;
    int g() const override { return b + d; }
};

int main() {
    D first;
    D second;
    A* a = &first;
    B* b = &first;
    first.shared = 7;
    std::cout << std::boolalpha
              << "same start: " << (static_cast<void*>(a) ==
                                     static_cast<void*>(b)) << '\n'
              << "same full object: " << (dynamic_cast<void*>(a) ==
                                          dynamic_cast<void*>(b)) << '\n'
              << "g: " << b->g() << ", shared: " << second.shared << '\n';
}
```

```text
same start: false
same full object: true
g: 5, shared: 7
```

在 Apple Clang 的 arm64 構建中，用 `clang++ -std=c++20 -Xclang -fdump-record-layouts layout.cpp -o layout` 觀察到下面的偏移。`A` 子物件位於偏移 0，`B` 子物件位於偏移 16，`D::d` 複用了 `B` 獨立物件末尾可能留作填充的區域。

| 物件內位置                   | 本次位元組偏移 |
| ---------------------------- | -----------: |
| `A` 子物件的虛表指標、`A::a` |         0、8 |
| `B` 子物件的虛表指標、`B::b` |       16、24 |
| `D::d`                       |           28 |

本次 `sizeof(D)` 為 32，靜態的 `B::shared` 位於物件之外。上述偏移和虛表佈局由編譯器和 ABI 決定，程式碼應透過正常的成員訪問和基類轉換取得對應物件。

## 參考資料

- 國內：[陳皓：C++ 物件的記憶體佈局](https://github.com/slan-ning/coolshell-markdown/blob/main/2008/C%2B%2B%20%E5%AF%B9%E8%B1%A1%E7%9A%84%E5%86%85%E5%AD%98%E5%B8%83%E5%B1%80.md)：採用多重繼承示例按基類子物件畫布局的思路。
- 國內：[QuanZhou：C++ 物件記憶體佈局](https://zqwiki.cn/blog/cpp-object-layout/)：採用第 6 節的兩個基類起點與 Clang 物件佈局輸出。
- 國內：[程式設計指北：C++ 虛擬函式表詳解](https://csguide.cn/cpp/object_oriented/virtual_function.html)：採用例項保留表指標、多個例項共享表內容的觀察。
- 國內：[文先生：深入探索 C++ 多型](https://wenfh2020.com/2022/12/27/deep-cpp/)：採用彙編和符號表分別觀察表指標、表本身和函式機器碼的方法。
- 國外：[Itanium C++ ABI：Data Layout](https://itanium-cxx-abi.github.io/cxx-abi/abi.html#layout)：核對主基類、非虛基類佈局及其對應的次虛表。
- 國外：[C++ 工作草案：Static data members](https://eel.is/c++draft/class.static.data)：核對普通靜態資料成員的共享範圍和 `thread_local` 靜態成員的例外。

---

## [Q-6474] 空指標、野指標與懸垂指標有什麼區別，如何避免非法訪問？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6474
- **考點聚焦**：指標狀態與物件存活。空指標不指向物件，野指標可能未初始化或無效，懸垂指標曾有效但物件已結束；按建立、釋放和容器重分配追蹤生命週期。

## 核心回答

**空指標**是有意設定的無目標狀態，例如 C++ 的 `nullptr` 轉成 `int*` 得到的值，可以和 `nullptr` 比較，但不能解引用。**懸垂指標**曾經指向有效物件，現在物件的生命週期結束或原地址已經失效。**野指標**是常用口語，這裡特指未初始化的指標。有些資料也把其他無效指標歸入這個詞。

檢查 `p != nullptr` 只能排除空指標。比如物件釋放後，把其中一個指標變數設為 `nullptr`，其他指向同一物件的變數也不會被更新。要避免非法訪問，需要把物件的所有權和借用期明確下來。

| 情形           | 例子                                            | 怎樣處理                                                                     |
| -------------- | ----------------------------------------------- | ---------------------------------------------------------------------------- |
| 允許沒有物件   | 查詢未找到結果                                  | 初始化成 `nullptr`，使用前判斷，或者用能直接表示缺失的返回型別               |
| 指標未經初始化 | 寫了 `int* p;` 就嘗試讀取其值                   | 宣告時直接繫結有效物件或顯式初始化為空                                       |
| 物件或地址失效 | 返回區域性物件地址、物件已銷燬、`vector` 重新分配 | 區域性結果按值返回，所有權交由容器或智慧指標管理，改變容器後按規則重新取得元素 |

## 一次擴容為何讓舊指標失效？

`std::vector` 的容量增加時會重新分配儲存。借用其中元素地址的指標也會失效，哪怕元素仍有相同的值。下面先取值，再強制擴容，擴容後由同一個下標重新找到元素。這個場景只調整容量，元素的次序沒有改動。

```cpp
#include <cstddef>
#include <iostream>
#include <vector>

int main() {
    std::vector<int> values{42};
    const std::size_t index = 0;
    {
        const int* item = &values[index];
        std::cout << "before: " << *item << '\n';
    }

    values.reserve(values.capacity() + 1);
    const int* refreshed = &values[index];
    std::cout << "after: " << *refreshed << '\n';
}
```

```text
before: 42
after: 42
```

如果容器還會刪除或移動元素，下標也可能指向另一條記錄，可改用穩定的業務 ID 重新查詢。單一所有者可以用 `std::unique_ptr` 表示。已有 `std::shared_ptr` 所有權但觀察者不負責延長生命週期時，可以儲存 `std::weak_ptr`，訪問前用 `lock()` 同時確認物件仍存活並暫時持有它。

## 參考資料

- 國內：[pe0128：指標、引用與引數傳遞](https://pe0128.github.io/cppIF/guide/pointers.html)：採用 C++11 空指標字面量的初始化及可空引數的用法。
- 國內：[林銳：高質量 C++/C 程式設計指南](https://cugwhp.github.io/OOPCPP/Reference/%E7%BC%96%E7%A0%81%E8%A7%84%E8%8C%83/%E6%9E%97%E9%94%90%E3%80%8A%E9%AB%98%E8%B4%A8%E9%87%8FC%2B%2B%E7%BC%96%E7%A8%8B%E6%8C%87%E5%8D%97%E3%80%8B.pdf#page=51)：採用指標指向的區域性物件先結束生命週期的例子。
- 國內：[C/C++ 安全規則：不可解引用已失效的指標](https://saferules.github.io/detail/ID_danglingDeref.html)：採用 `vector` 滿容量後重新分配以及智慧指標重置使外借地址失效的例子。
- 國內：[陳碩：當解構函式遇到多執行緒](https://www.cnblogs.com/Solstice/archive/2010/02/10/dtor_meets_threads.html)：採用 `weak_ptr::lock()` 成功後才安全訪問所觀察物件的做法。
- 國外：[C++ 工作草案：Lifetime](https://eel.is/c++draft/basic.life)：核對物件生命週期結束後，透過原指標訪問舊物件所受的約束。
- 國外：[C++ 工作草案：vector capacity](https://eel.is/c++draft/vector.capacity)：核對擴容時原元素引用、迭代器和指標同時失效。

---

## [Q-9202] C++ 的靜態多型與動態多型分別如何實現？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-9202
- **考點聚焦**：編譯期選擇與執行時分派。說明過載、模板和虛擬函式等機制怎樣產生呼叫行為，並比較約束與成本。

## 核心回答

**靜態多型在編譯期根據型別決定呼叫。動態多型透過虛擬函式，根據執行時物件的實際型別執行對應的重寫。** 在 C++ 裡，函式過載和模板是兩種常見的靜態多型實現。需要用同一個介面處理執行時才選定的物件時，可以用基類指標或引用呼叫虛擬函式。

- **函式過載。** `format(int)` 和 `format(double)` 是兩個函式。編譯器根據呼叫處實參的型別與轉換規則選出最匹配的版本。即使整數值要在執行時讀取，實參型別為 `int` 時，仍可在編譯期選定過載。
- **函式模板。** 可以只寫一份 `print_label(const T& item)`。從實參推匯出 `T` 後，各個例項分別檢查 `item.label()` 是否有效。只要型別支援相應操作，就能使用該模板，各種型別可以沒有共同的基類。
- **虛擬函式。** 呼叫處仍先按靜態型別確定可見的介面。若選中的是虛擬函式，普通成員呼叫會執行物件動態型別上的最終重寫。同一個 `const Label*` 可在執行時指向不同派生物件。

## 用同一種標籤展示兩種呼叫

前兩次呼叫使用函式模板，輸出格式隨傳入的具體型別確定。最後一次走虛擬函式，程式執行時才根據命令列是否有引數選擇物件。

```cpp
#include <iostream>

struct PlainLabel {
    const char* label() const { return "INFO"; }
};

struct BracketLabel {
    const char* label() const { return "[INFO]"; }
};

template <class T>
void print_label(const T& item) {
    std::cout << item.label() << '\n';
}

struct Label {
    virtual const char* label() const = 0;
    virtual ~Label() = default;
};

struct PlainOutput : Label {
    const char* label() const override { return PlainLabel{}.label(); }
};

struct BracketOutput : Label {
    const char* label() const override { return BracketLabel{}.label(); }
};

int main(int argc, char**) {
    print_label(PlainLabel{});
    print_label(BracketLabel{});

    const PlainOutput plain;
    const BracketOutput bracketed;
    const Label* selected = &plain;
    if (argc > 1) {
        selected = &bracketed;
    }
    std::cout << selected->label() << '\n';
}
```

不傳引數時依次輸出 `INFO`、`[INFO]`、`INFO`。傳入一個引數時，最後一行變成 `[INFO]`。

## 怎麼選？

呼叫方在編譯期就知道具體型別，且幾種型別支援同一組操作，可以用模板複用邏輯。需要執行時切換實現，或者需要透過同一個基類介面處理一組不同型別的物件，適合用虛擬函式。多個模板例項可能增加編譯時間和程式碼體積。虛呼叫常透過間接呼叫實現，編譯器能推斷目標時也可以去虛化，改為直接呼叫。

## 參考資料

- 國內：[清華大學出版社：模板基礎知識樣章](https://www.tup.tsinghua.edu.cn/upload/books/yz/088530-01.pdf#page=10)：採用以同名過載和通用函式模板對照的講法。
- 國內：[南京大學：類屬機制——模板](https://cs.nju.edu.cn/lwz/OO/07.pdf#page=15)：借鑑同一函式模板用不同實參推匯出不同例項的示例。
- 國內：[範中豪：C++ 多型](https://www.cnblogs.com/zhhfan/p/14778110.html)：參考靜態多型中過載與模板的兩種入口。
- 國內：[Kagari22：多型 | C++](https://www.cnblogs.com/Kagari22/p/23228532)：採用無共同基類的泛型呼叫和透過共同介面選擇物件的對照。
- 國外：[C++ 工作草案：Best viable function](https://eel.is/c++draft/over.match.best.general)：核對函式過載依據實參轉換匹配的規則。
- 國外：[C++ 工作草案：Function call](https://eel.is/c++draft/expr.call)：核對普通虛擬函式呼叫使用動態型別的最終重寫。
- 國外：[LLVM 專案部落格：Devirtualization in LLVM and Clang](https://blog.llvm.org/2017/03/devirtualization-in-llvm-and-clang.html)：核對編譯器可在知道目標時把虛呼叫改為直接呼叫。

---

## [Q-4161] Go 原生 map 是否併發安全，專案中如何處理併發讀寫？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-4161
- **考點聚焦**：共享對映與併發訪問保護。Go內建map不能無保護地併發讀寫；讀多寫少可用RWMutex保護，簡單共享鍵值場景可評估sync.Map，也可按鍵分片降低鎖競爭。併發只讀仍要求沒有寫入。

## 核心回答

**同一個原生 `map` 在初始化並安全交給各個 goroutine 後，可以被併發只讀。只要有寫入，就要同步與它重疊的讀、寫和遍歷，即使訪問的是不同的鍵。** 在共享計數器這類專案場景裡，我會先把 `map` 和鎖封裝在一個型別裡。查詢持讀鎖，累加從讀舊值到寫回都持同一把寫鎖。對於鍵只寫一次、之後頻繁查詢的快取，或者各 goroutine 主要操作互不相交的鍵集合，可以評估 `sync.Map`。

## 共享計數器怎樣保護？

下面的程式讓四個 goroutine 分別給同一個介面增加 1000 次訪問計數，並在更新期間讀取計數。

```go
package main

import (
	"fmt"
	"sync"
)

type Counters struct {
	mu   sync.RWMutex
	hits map[string]int
}

func (c *Counters) Inc(path string) {
	c.mu.Lock()
	c.hits[path]++
	c.mu.Unlock()
}

func (c *Counters) Get(path string) int {
	c.mu.RLock()
	defer c.mu.RUnlock()
	return c.hits[path]
}

func main() {
	c := &Counters{hits: make(map[string]int)}
	var workers sync.WaitGroup
	for i := 0; i < 4; i++ {
		workers.Add(1)
		go func() {
			defer workers.Done()
			for n := 0; n < 1000; n++ {
				c.Inc("/checkout")
				_ = c.Get("/checkout")
			}
		}()
	}
	workers.Wait()
	fmt.Println(c.Get("/checkout"))
}
```

執行輸出 `4000`。讀取和寫入單獨受保護時，兩個 goroutine 仍可能先讀到同一個舊值，各自加一後寫回同一個新值，造成一次更新丟失。這裡直接讓 `Inc` 覆蓋整個操作，避免呼叫方把讀和寫拼接起來。刪除和清空同樣持寫鎖。需要統計快照時，在讀鎖內複製對映，再到鎖外處理副本。值包含指標、切片等可變資料時，還要保護被引用的資料，或保證它們釋出後只讀。

## 鎖之外還有哪些做法？

- **單鍵操作獨立。** 可以評估 `sync.Map`。`LoadOrStore` 能原子完成單鍵的“沒有就存”。拆成 `Load`、計算、`Store` 仍會有丟更新問題。它的 `Range` 也不保證一致性快照。要同時修改多個鍵和維護總量等約束時，通常用普通 `map` 配一把能覆蓋整次更新的鎖更直接。
- **讀遠多於整表更新。** 對路由表這類配置，寫方構造好一份新 `map`，用 `atomic.Value` 整體釋出。讀方每次取到一個版本並只讀，已經發布的舊版本也不得原地改動。
- **寫競爭已經成為瓶頸。** 可以按鍵雜湊分片，每片持有獨立的 `map` 和鎖。鍵分佈均勻時，訪問不同分片可以並行。操作集中到同一個熱點鍵仍會爭同一把鎖，全錶快照或跨片更新則需要額外協調。

`Go` 執行時檢測到部分併發衝突時，可能以 `fatal error: concurrent map read and map write` 或 `concurrent map writes` 終止程序，`recover` 無法捕獲此類致命錯誤。排查時可用 `go test -race` 跑覆蓋共享讀寫路徑的用例，競態檢測只檢查實際執行過的路徑。

## 參考資料

- 國內：[歐長坤：Go 語言原本 · 併發安全雜湊表](https://golang.design/under-the-hood/zh-cn/part1basic/ch05sync/map/)：採用將鎖和普通對映封裝到同一型別中的結構。
- 國內：[smallnest：Go 1.9 sync.Map 揭秘](https://studygolang.com/articles/10345)：採用讀寫不同鍵仍可能觸發衝突的例子，當前報錯行為另用實際工具鏈核對。
- 國內：[深入 Go 語言之旅：併發 Map](https://go.cyub.vip/concurrency/sync-map/)：採用按鍵雜湊、每片獨立對映和鎖的分片方式。
- 國內：[Go 語言 101：sync/atomic 標準庫包中提供的原子操作](https://gfw.go101.org/article/concurrent-atomic-operation.html)：採用用 `atomic.Value` 釋出和讀取整個值的操作。
- 國外：[Go FAQ：為什麼 map 操作不是原子的](https://go.dev/doc/faq#atomic_maps)：核對同時查詢或遍歷的只讀條件。
- 國外：[Go 標準庫：sync.Map](https://pkg.go.dev/sync#Map)：核對兩類典型負載、`LoadOrStore` 和 `Range` 的併發語義。
- 國外：[Go 官方文件：Data Race Detector](https://go.dev/doc/articles/race_detector)：核對同鎖保護共享對映和競態檢測只覆蓋已執行路徑的範圍。

---

## [Q-8883] C 的函式指標與指標函式有什麼區別？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-8883
- **考點聚焦**：宣告語法與返回型別。區分儲存函式地址的變數和返回指標的函式，用宣告解釋呼叫方式。

## 核心回答

**函式指標指向一個可呼叫的函式，指標函式是一個返回指標的函式。** 從名字往外讀宣告就能區分。`int (*fp)(int)` 的括號讓 `fp` 先和 `*` 結合，所以 `fp` 是一個指標，指向接收 `int`、返回 `int` 的函式。`int *f(int)` 裡，`f` 先和引數列表結合，所以 `f` 是一個接收 `int`、返回 `int *` 的函式。

函式指標可以賦值、作為引數傳遞，也可以透過 `fp(x)` 或 `(*fp)(x)` 呼叫。回撥就是常見用法，例如把比較函式交給 `qsort`，它會在排序時呼叫該函式。返回指標的函式可以把呼叫者已有物件的地址交回來，例如從陣列中找到一個元素，呼叫者便能透過該指標修改原陣列。

## 用同一個陣列演示兩者

```c
#include <stddef.h>
#include <stdio.h>
#include <stdlib.h>

static int compare_ints(const void *left, const void *right)
{
    int a = *(const int *)left;
    int b = *(const int *)right;
    return (a > b) - (a < b);
}

static int *element_at(int *items, size_t count, size_t index)
{
    return index < count ? &items[index] : NULL;
}

int main(void)
{
    int items[] = {5, 1, 3};
    size_t count = sizeof items / sizeof items[0];
    int (*compare)(const void *, const void *) = compare_ints;
    qsort(items, count, sizeof items[0], compare);

    int *middle = element_at(items, count, 1);
    if (middle == NULL) {
        return EXIT_FAILURE;
    }
    *middle = 4;
    printf("%d %d %d\n", items[0], items[1], items[2]);
    return EXIT_SUCCESS;
}
```

以 C17 編譯執行，輸出 `1 4 5`。`compare` 儲存的是排序方法，`middle` 儲存的是排序完成後的第二個元素的地址。比較函式按小於、等於、大於返回負數、零或正數，用關係比較可以避免直接做 `a - b` 時發生有符號整數溢位。

## 呼叫時分別檢查什麼

- **用函式指標時檢查簽名。** 用於呼叫的函式指標型別要與目標函式型別相容。把簽名不相容的函式指標強轉後呼叫，行為未定義。函式名在這個賦值場景會轉換為函式指標，因此示例也能寫成 `= &compare_ints`。
- **用返回的指標時檢查物件壽命和所有權。** 示例借用的是 `main` 的陣列元素，只能在陣列有效期間使用，呼叫者也不應對這個地址呼叫 `free`。如果介面返回自己分配的記憶體，應約定由誰釋放。返回函式內部普通區域性變數的地址會使呼叫者拿到懸空指標。

## 參考資料

- 國內：[成都職業技術學院公開 C 語言課件：指標與函式](https://www.cdp.edu.cn/__local/3/AF/B8/AC2E7BD0F14DCD0778B473EC51B_475AD7DB_16FD87.pdf#page=24)：正文采用第 8.5.2 節以函式引數選擇地址並返回的思路。
- 國內：[不叫燈籠椒：指標函式和函式指標](https://www.cnblogs.com/denglongjiao/p/16650979.html)：正文采用傳入呼叫者的物件地址、返回同一指標來說明借用的做法。
- 國內：[lulipro：C語言指標詳解](https://www.cnblogs.com/lulipro/p/7460206.html)：正文采用函式指標變數初始化與間接呼叫的區別，並用標準術語描述函式名的轉換。
- 國內：[ycfenxi：C語言指標深度解析（下）](https://www.cnblogs.com/ycfenxi/p/20020866)：正文采用比較回撥與排序流程分離的例子，用獨立實現核對比較簽名。
- 國外：[WG14 C 語言委員會草案 N1570](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf)：正文采用 6.7.6.3 的宣告對照、6.2.4 的物件壽命和 6.5.2.2 的相容呼叫約束。
- 國外：[cppreference：C pointer declaration](https://en.cppreference.com/c/language/pointer)：正文采用函式到指標的轉換、有無 `&` 的賦值等價以及兩種間接呼叫形式。
- 國外：[Linux man-pages：qsort(3)](https://man7.org/linux/man-pages/man3/qsort.3.html)：正文采用比較函式接收元素地址並返回負數、零或正數的約定。

---

## [Q-0748] static 關鍵字有哪些作用？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0748
- **考點聚焦**：儲存期、連結與語言語境。C 中區域性 static 延長儲存期，檔案級 static 限制連結可見性；C++ 類靜態成員又是不同語境，按題設區分。

## 核心回答

在 `C` 和 `C++` 中，先看 `static` 寫在什麼位置。

- **區域性變數**改用靜態儲存期，函式返回後變數仍保留狀態，下次呼叫用的是同一個變數。變數名的作用域仍限於所在程式碼塊。
- **檔案級變數或函式**具有內部連結。在 `C++` 裡，名稱空間作用域也適用。其他翻譯單元無法用同名宣告引用這個實體，可以在各自的翻譯單元定義同名實體。檔案級變數本身已有靜態儲存期，所以這裡主要改變連結屬性。
- **`C++` 類成員**可以寫成靜態資料成員或靜態成員函式。普通靜態資料成員由同一個類的例項共享一份。靜態成員函式沒有隱式 `this`，可以寫成 `类名::函数()`，要訪問某個物件的非靜態成員時需要明確給出那個物件。

## 放在不同位置的實際效果

以下例子中，生成序號的函式和起始值供該翻譯單元內部使用。函式內的計數保留在兩次呼叫之間，類上的計數則統計透過工廠函式建立了幾張票。

```cpp
#include <iostream>

static int starting_id = 10;

static int next_id() {
    static int generated = 0;
    return starting_id + ++generated;
}

struct Ticket {
    int id;
    inline static int issued = 0;

    static Ticket issue() {
        ++issued;
        return {next_id()};
    }
};

int main() {
    const Ticket first = Ticket::issue();
    const Ticket second = Ticket::issue();
    std::cout << first.id << ' ' << second.id << ' ' << Ticket::issued << '\n';
}
```

用 `C++17` 編譯，輸出 `11 12 2`。前兩個數來自同一個區域性 `generated` 的連續遞增，最後一個數是類共享的 `issued`。`inline static` 從 `C++17` 起允許在類體中直接定義這個成員。如果使用普通的 `static int issued;`，這裡需要在類外提供一次定義，例如 `int Ticket::issued = 0;`。

## 常見追問

**標頭檔案裡寫 `static int count = 0;` 會怎樣？** 如果它位於檔案或名稱空間作用域，並被兩個 `.cpp` 檔案分別包含，兩邊會得到彼此獨立的 `count`。需要共享同一變數時，可以在標頭檔案宣告 `extern int count;`，再在一個原始檔定義它。

**函式內 `static` 的初始化是否執行緒安全？** 在 `C++11` 起，需要動態初始化的區域性靜態變數，第一次執行到宣告時初始化。另一個執行緒同時到達要等待初始化完成。這個保證只覆蓋初始化，多個執行緒對初始化完成後的 `generated` 做 `++generated` 仍需要同步。

## 參考資料

- 國內：[成都工業學院：《C 語言程式設計》](https://www.cdp.edu.cn/__local/D/43/D9/4774669E6E7BFD049A1BDB3171D_D245F0B9_1E327A.pdf#page=48)：採用第 7.6 節的區域性和檔案級對照，解釋 `C` 中變數名的作用範圍與跨函式呼叫儲存值的區別。
- 國內：[清華大學出版社：《C++ 從入門到精通》](https://www.tup.tsinghua.edu.cn/upload/books/yz/092544-01.pdf#page=18)：參考第 6.7.2 節透過連續呼叫觀察計數的例子，用兩次取號演示靜態區域性狀態。
- 國內：[騰訊雲專區：終極 C++ 避坑指南](https://brands.cnblogs.com/tencentcloud/p/15363)：借鑑兩個獨立原始檔裡的同名靜態變數示例，解釋標頭檔案中具有內部連結的變數為什麼會各有一份。
- 國內：[清華大學計算機系學生科協：C++ 類語法進階](https://github.com/SAST-skill-docers/sast-skill-docs/blob/master/docs/languages/c-oop/class-advanced.md)：參考類統計成員與無 `this` 的示例，說明靜態成員的共享方式和呼叫條件。
- 國外：[C++ 工作草案：Program and linkage](https://eel.is/c++draft/basic.link)：核對名稱空間級 `static` 是內部連結，以及連結針對的是跨翻譯單元能否宣告同一個實體。
- 國外：[C++ 工作草案：Static members](https://eel.is/c++draft/class.static)：核對靜態成員函式的 `this`、普通靜態資料成員的共享，以及 `inline static` 定義規則。
- 國外：[C++ 工作草案：Declaration statement](https://eel.is/c++draft/stmt.dcl)：核對區域性靜態變數的動態初始化時機與併發進入時的等待規則。

---

## [Q-2476] Go GC 和記憶體管理如何工作？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2476
- **考點聚焦**：記憶體分配、併發標記與堆控制。Go按物件大小等路徑分配記憶體，GC併發追蹤可達物件並回收不可達空間；說明寫屏障、短暫停頓及堆目標如何影響CPU和記憶體。

## 核心回答

**Go 編譯器先判斷物件能否留在棧上，執行時再負責堆的分配與回收。** 能證明生命週期在當前呼叫範圍內的資料通常可放棧或被最佳化掉。對於需要分配到堆上的物件，常見的小物件按大小歸類，從當前 P 的本地快取快速分配，快取不足再向中心結構補充。較大物件由頁堆分配對應頁。

Go 執行時使用併發的追蹤式標記、清掃。它從 goroutine 棧、全域性變數等根開始找到可達物件。程式執行期間，相關指標寫入透過寫屏障維護標記的正確性。標記開始和結束時有短暫的全域性停頓，主要標記工作與程式併發進行，部分分配也可能要協助 GC。隨後清掃回收不可達物件所佔空間，交給執行時重用，合適的空閒頁再由執行時歸還作業系統。

## GC 怎樣兼顧 CPU 與堆記憶體？

- **`GOGC` 調整堆增長目標。** 例如上一輪 GC 保留 80 MiB 活躍堆、根的掃描量按 4 MiB 估算，忽略其他限制，`GOGC=100` 的堆目標約為 $80+(80+4)=164$ MiB。設成 `50` 後約為 122 MiB。目標小一些，通常更早或更頻繁開始回收，新增分配可佔用的空間少一些，CPU 開銷可能增加。執行時會爭取在達到目標前完成本輪標記。
- **`GOMEMLIMIT` 約束執行時管理記憶體的預算。** 它是軟限制，涵蓋的記憶體不止活躍堆，也不包括所有程序記憶體，例如 C 庫自行分配的部分。若存活物件已經接近預算，回收不能讓它們消失。過低的預算會讓 GC 做更多工作，執行時也可能允許超過軟限制。

Go 1.26 起 Green Tea 預設啟用，改善小物件標記與掃描的區域性性，高層的可達性、併發標記和堆目標仍可用上述思路理解。

## 怎樣確認觀察到的是目標變化？

下面在同一份存活資料上對比兩種 `GOGC`。先關閉軟限制的干擾，每一輪都顯式完成一次 GC，並讀取執行時目標值。

```go
package main

import (
	"fmt"
	"math"
	"runtime"
	"runtime/debug"
	"runtime/metrics"
)

func main() {
	debug.SetMemoryLimit(math.MaxInt64)
	kept := make([]byte, 32<<20)
	for i := 0; i < len(kept); i += 4096 {
		kept[i] = 1
	}
	for _, percent := range []int{100, 50} {
		debug.SetGCPercent(percent)
		runtime.GC()
		values := []metrics.Sample{
			{Name: "/gc/heap/live:bytes"},
			{Name: "/gc/heap/goal:bytes"},
		}
		metrics.Read(values)
		fmt.Printf("%d live=%d MiB goal=%d MiB\n",
			percent, values[0].Value.Uint64()>>20, values[1].Value.Uint64()>>20)
	}
	runtime.KeepAlive(kept)
}
```

兩次的活躍堆接近，第二次的堆目標更小。具體數值會隨平臺、棧和其他分配變化。線上分析還應結合分配速率、GC CPU 和停頓的分佈來判斷。如果活躍堆持續增長，先查哪些引用長期保留物件。若活躍堆穩定但分配速率很高，則看能否減少熱點路徑裡的臨時分配。

## 參考資料

- 國內：[Go 語言設計與實現：記憶體分配器](https://draven.co/golang/docs/part3-runtime/ch07-memory/golang-memory-allocator/)：參考大小分類、本地快取、中心快取與頁堆的分工。
- 國內：[Go 語言設計與實現：垃圾收集器](https://draven.co/golang/docs/part3-runtime/ch07-memory/golang-garbage-collector/)：參考三色抽象、混合寫屏障與併發標記的演進。
- 國內：[Go 語言原本：垃圾回收的基本想法](https://golang.design/under-the-hood/zh-cn/part4memory/ch13gc/basic/)：參考可達性、標記狀態與開啟寫屏障的階段。
- 國內：[美團技術團隊：資料庫全量 SQL 分析與審計系統效能最佳化之旅](https://tech.meituan.com/2022/06/09/the-route-of-database-get-audit-sql-optimize.html)：參考用分配分析定位熱點和減少短期物件分配的工程實踐。
- 國外：[Go 官方：A Guide to the Go Garbage Collector](https://go.dev/doc/gc-guide)：核對堆目標近似公式、記憶體軟限制及 CPU 的取捨。
- 國外：[Go 1.26 Release Notes](https://go.dev/doc/go1.26)：核對 Green Tea 的預設啟用版本及最佳化邊界。
- 國外：[Go 標準庫：runtime/metrics](https://pkg.go.dev/runtime/metrics)：核對活躍堆與堆目標的指標定義。

---

## [Q-10282] C++ 中 struct 與 class 有何區別，struct 是否可以定義成員函式？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-10282
- **考點聚焦**：預設訪問與繼承許可權。區分預設規則和可宣告能力，說明成員函式及封裝行為。

## 核心回答

**C++ 的 `struct` 和 `class` 都能定義類，也都可以寫成員函式、建構函式、解構函式和虛擬函式。區別在兩處預設訪問規則。** `struct` 的成員預設 `public`，省略基類訪問說明符時預設公有繼承。`class` 的成員預設 `private`，省略基類訪問說明符時預設私有繼承。

| 省略的位置           | `struct`          | `class`            |
| -------------------- | ----------------- | ------------------ |
| 成員前的訪問標籤     | 成員預設 `public` | 成員預設 `private` |
| 基類名前的訪問說明符 | 基類預設 `public` | 基類預設 `private` |

顯式寫出的 `public`、`protected` 和 `private` 都優先於預設規則。預設繼承方式由**派生類**使用的關鍵字決定。即使基類用 `struct` 定義，寫 `class Derived : Base` 仍是私有繼承。

## 放到繼承例子裡怎麼看？

```cpp
#include <iostream>

struct Sample {
    explicit Sample(int value) : value(value) {}
    int doubled() const { return value * 2; }
    int value;
};

struct PublicSample : Sample {
    using Sample::Sample;
};

class PrivateSample : Sample {
public:
    using Sample::Sample;
    int read() const { return value; }
};

int main() {
    PublicSample a{3};
    PrivateSample b{4};
    const Sample& base = a;
    std::cout << a.value << ' ' << base.doubled() << ' ' << b.read() << '\n';
}
```

輸出 `3 6 4`。`Sample` 的建構函式和 `doubled()` 都是 `struct` 的成員。外部可以訪問 `a.value`，也能把 `a` 當作 `Sample` 使用。`PrivateSample` 自己能訪問從 `Sample` 繼承來的公有成員，所以 `read()` 能返回 `value`。對外呼叫走 `read()`，直接訪問 `b.value` 或把 `b` 隱式轉換成 `Sample&` 都無法編譯。

平時把幾個可以獨立變化的值組合成記錄，例如座標或測量結果，可以用 `struct`，同時提供方便讀取或計算的成員函式。有約束需要維護時，例如時間區間要求起點不晚於終點，通常用 `class` 隱藏狀態，讓構造和更新介面統一檢查。用顯式訪問說明符也能在 `struct` 中實現相同的封裝。

## 參考資料

- 國內：[清華大學出版社：Visual C++ 物件導向程式設計教程與實驗](https://www.tup.tsinghua.edu.cn/upload/books/yz/052586-02.pdf#page=2)：採用從公有入口與私有資料兩部分解釋成員訪問。
- 國內：[pe0128：類、構造析構與複製](https://pe0128.github.io/cppIF/guide/objects.html)：核對 `struct` 能定義建構函式、成員函式和虛擬函式。
- 國內：[Yanqiao Chen：C++ Notes·物件導向程式設計](https://hotteano.github.io/blog/cpp-notes-part-3-oop/)：採用並排對照兩項預設規則的讀法。
- 國內：[程式廚：C++ 類與物件](https://www.chengxuchu.com/cpp/objects/classes-object-invariants/)：採用用構造和修改介面校驗約束的選型依據。
- 國外：[C++ 工作草案：成員訪問控制](https://eel.is/c++draft/class.access)：核對成員、基類及顯式說明符三處訪問規則。
- 國外：[Microsoft Learn：Member Access Control](https://learn.microsoft.com/en-us/cpp/cpp/member-access-control-cpp?view=msvc-170)：核對私有繼承對外部訪問和派生到基類轉換的影響。
- 國外：[C++ Core Guidelines C.2](https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines#c2-use-class-if-the-class-has-an-invariant-use-struct-if-the-data-members-can-vary-independently)：採用按欄位能否獨立變化選擇 `class` 或 `struct` 的工程慣例。

---

## [Q-11852] Go 中 make 和 new 有什麼區別？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-11852
- **考點聚焦**：分配物件與初始化結果。結合返回型別及 Slice、Map、Channel 的使用說明兩者作用，區分零值與可直接使用的狀態。

## 核心回答

`new(T)` 建立一個型別為 `T` 的零值變數，返回它的地址，也就是 `*T`。`make(T, ...)` 只用於切片、對映和通道，返回**已經初始化的 `T` 值**。比如 `new(map[string]int)` 得到的指標本身非空，但解引用得到的是 nil map，寫入會 panic。`make(map[string]int)` 得到的是可以直接寫入的空 map。

Go 1.26 又給 `new` 增加了表示式用法。`new(42)` 返回指向初始值為 `42` 的 `int` 變數的指標。`new(int)` 仍然返回指向零值的指標。

## 三種型別分別怎麼初始化？

| 型別 | 零值的行為                                                     | `make` 做了什麼                                                                |
| ---- | -------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| 切片 | nil 切片的長度和容量都是 0，可以 `append`                      | `make([]int, 2, 4)` 建立長度 2、容量 4 的切片，兩個可訪問元素初始都是 0        |
| 對映 | nil map 可以讀，鍵不存在時得到零值和 `false`，直接寫入會 panic | `make(map[string]int, 4)` 建立空 map。4 是初始大小提示，長度仍是 0，後續可增長 |
| 通道 | 對 nil 通道傳送或接收會一直阻塞                                | `make(chan int, 1)` 建立可緩衝一個元素的通道。省略容量或傳 0 會建立無緩衝通道  |

## 實際看一下返回值

```go
package main

import "fmt"

func main() {
	p := new(map[string]int)
	value, ok := (*p)["apples"]
	fmt.Println(p != nil, *p == nil, value, ok)

	m := make(map[string]int, 4)
	fmt.Println(len(m))
	m["apples"] = 3
	fmt.Println(m["apples"])

	s := make([]int, 2, 4)
	fmt.Println(s, len(s), cap(s))

	ch := make(chan int, 1)
	ch <- 9
	fmt.Println(<-ch)
}
```

```text
true true 0 false
0
3
[0 0] 2 4
9
```

要一個可寫的空 map，`make(map[string]int)` 和 `map[string]int{}` 都可以。要一個結構體指標，可以用 `new(Config)` 得到零值，也可以用 `&Config{Timeout: 5}` 顯式填欄位。區域性變數是否分配到堆上由編譯器根據逃逸等資訊決定，單憑出現了 `new` 無法判斷。

## 參考資料

- 國內：[Draven：Go 語言設計與實現之 make 和 new](https://draven.co/golang/docs/part2-foundation/ch05-keyword/golang-make-and-new/)：採用返回型別的對照與逃逸分析決定放置位置的解釋。
- 國內：[Charles Shao：Go 語言基礎](https://cylshao.com/posts/go-basics/)：採用第 6.4 節的切片長度與容量對照，以及給 map 分別分配指標和初始化的示例。
- 國內：[Tapir：Go 語言 101 的陣列、切片和對映](https://gfw.go101.org/article/container.html)：採用切片長度和容量、切片元素零值以及空 map 初始化後的行為。
- 國內：[Tony Bai：GopherCon EU 2026 Go Team Panel](https://tonybai.com/2026/10/19/gophercon-eu-2026-go-team-panel/)：採用第 2 節對 Go 1.26 中 `new` 接受表示式及其對可選值初始化的說明。
- 國外：[Go 語言規範：Go Programming Language Specification](https://go.dev/ref/spec#Allocation)：核對 `new` 的返回型別、兩種引數形式，以及 `Making slices, maps and channels` 中 `make` 的型別限制。
- 國外：[Go 1.26 釋出說明](https://go.dev/doc/go1.26#language)：核對表示式作為 `new` 實參首次進入正式版的版本。

---

## [Q-2807] 物件導向三大特性是什麼？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2807
- **考點聚焦**：封裝、繼承與執行時多型。封裝把狀態與操作放到物件並控制訪問，繼承複用或擴充套件型別，多型讓同一介面按實際物件呼叫不同實現；用簡短程式碼場景連線三者。

## 核心回答

物件導向的三大特性是**封裝、繼承和多型**。拿訂單的取貨方式舉例，封裝讓物件自己保證包裹重量有效，繼承讓送貨上門和到店自提共用這套規則，多型讓下單程式碼用同一個方法詢價，再由各個取貨方式計算各自的運費。

- **封裝。** 把狀態和操作放在一個物件中，由它控制外部怎樣讀寫狀態。比如把重量設為私有欄位，由構造方法校驗，建立成功的物件就一定持有正數重量。
- **繼承。** 子類擴充套件已有型別，沿用父類的公共約定和允許繼承的實現。快遞和自提都是取貨方式，可以共用重量校驗，並分別給出運費規則。
- **多型。** 呼叫方用共同的型別發起呼叫，實際執行的方法取決於執行時的物件。下單程式碼只呼叫 `shippingFee()`，快遞按重量收費，自提免運費。

## Java 示例

```java
abstract class Fulfillment {
    private final int weightKg;

    protected Fulfillment(int weightKg) {
        if (weightKg <= 0) {
            throw new IllegalArgumentException("weight must be positive");
        }
        this.weightKg = weightKg;
    }

    protected final int weightKg() {
        return weightKg;
    }

    abstract long shippingFee();
}

final class Courier extends Fulfillment {
    Courier(int weightKg) {
        super(weightKg);
    }

    @Override
    long shippingFee() {
        return 6L + 2L * weightKg();
    }
}

final class StorePickup extends Fulfillment {
    StorePickup(int weightKg) {
        super(weightKg);
    }

    @Override
    long shippingFee() {
        return 0;
    }
}

public class ShippingDemo {
    public static void main(String[] args) {
        Fulfillment[] options = {new Courier(3), new StorePickup(3)};
        for (Fulfillment option : options) {
            System.out.println(option.shippingFee());
        }
    }
}
```

同一行 `option.shippingFee()` 先輸出 `12`，再輸出 `0`。兩次呼叫的靜態型別都是 `Fulfillment`，實際物件依次是 `Courier` 和 `StorePickup`。

## 參考資料

- 國內：[清華大學出版社：類和物件樣章](https://www.tup.tsinghua.edu.cn/upload/books/yz/090879-01.pdf#page=1)：採用物件把狀態及其操作收在一起、由物件維護狀態的定義。
- 國內：[河南師範大學：《JAVA 程式設計基礎》](https://www.htu.edu.cn/teaching/2010/0727/c3256a45265/page.htm)：參考類的封裝與訪問控制小節，在例子中保留私有狀態和受控讀取入口。
- 國內：[JavaGuide：物件導向三大特徵](https://github.com/Snailclimb/JavaGuide/blob/main/docs/java/basis/java-basic-questions-02.md)：採用子類物件可以透過父類型別引用使用的說明，用來組織共同型別的陣列。
- 國內：[廖雪峰：多型](https://liaoxuefeng.com/books/java/oop/basic/polymorphic/index.html)：借鑑在同一個迴圈中用父類方法呼叫不同子類的例子。
- 國外：[Java 語言規範：Inheritance, Overriding, and Hiding](https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.4.8)：核對可繼承成員、重寫與訪問範圍。
- 國外：[Java 語言規範：Locate Method to Invoke](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.12.4.4)：核對動態查詢從目標物件實際執行時型別開始。

---

## [Q-0462] C 語言編譯的完整流程是什麼？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0462
- **考點聚焦**：預處理、編譯、彙編與連結。預處理展開宏和標頭檔案，編譯生成彙編，彙編成目標檔案，連結符號與庫形成可執行檔案。

## 核心回答

以 `GCC` 編譯普通 `C` 程式為例，從原始碼到可執行檔案通常經過預處理、編譯、彙編、連結四個階段。每個 `.c` 檔案在預處理後形成一個翻譯單元，通常先獨立生成目標檔案，再由連結器把多個目標檔案與所需庫組合起來。平時一條 `gcc` 命令可以驅動這些步驟，所以沒有看到中間檔案並不代表沒有這些階段。

## 四個階段分別做什麼

1. **預處理**：展開 `#include`、宏替換、條件編譯並處理註釋等，得到預處理後的原始碼，常用 `.i` 表示。標頭檔案通常在這裡被包含進翻譯單元，並非每個標頭檔案都獨立編譯一次。
2. **編譯**：進行詞法、語法、語義分析及最佳化等，把 `C` 程式碼轉換為目標平臺的彙編表示，常用 `.s` 表示。語法錯誤、未宣告識別符號等往往在這一階段暴露。
3. **彙編**：將彙編指令轉換成機器指令，生成 `.o` 目標檔案。目標檔案已有機器碼，也包含符號表、重定位資訊等，通常還不能直接作為完整程式執行。
4. **連結**：解析跨檔案的符號引用、安排程式碼與資料地址，並完成必要的重定位。例如 `main.o` 呼叫了 `add`，連結器需要從其他目標檔案或庫中找到其定義；找不到可能報未定義引用，重複強定義也可能報錯。

`GCC` 的 `-E`、`-S`、`-c` 分別可以讓流程停在預處理、生成彙編、生成目標檔案處，便於定位問題。它們是驅動流程的控制選項，具體中間產物還取決於輸入檔案和工具鏈。

## 編譯成功為什麼還會失敗

宣告讓編譯器知道函式的型別，定義才提供實現。只有宣告、沒有參與連結的定義，可能編譯透過但連結失敗。靜態庫中的程式碼按連結需要被納入最終產物；動態連結則保留對共享庫的依賴，載入和執行時還可能發生庫缺失、符號或 `ABI` 不相容等問題。

因此排查時先區分預處理錯誤、編譯錯誤、連結錯誤和執行時載入錯誤，而不是把它們都叫“編譯不過”。嚴格說，`C` 標準描述的是翻譯階段，以上四步是常見工具鏈的工程化劃分，不能把副檔名當成所有編譯器必須落盤的檔案。

## 常見追問

**多個 `.c` 檔案如何協作？** 透過標頭檔案共享宣告，各翻譯單元獨立檢查和生成目標檔案，再透過外部符號連結；宣告與定義需要保持型別和呼叫約定一致。

**連結完成等於程式已經執行嗎？** 不等於。作業系統載入可執行檔案、動態載入器處理依賴、執行時初始化後才進入程式執行。

## 參考資料

- 國內：[蘇丙榲 / 愛程式設計的大丙：GCC 工作流程](https://subingwen.cn/linux/gcc/)：借鑑文中的分步編譯過程，說明正文中預處理、編譯、彙編、連結的產物與 GCC 停止選項的對應關係。
- 國內：[蘇丙榲 / 愛程式設計的大丙：預處理](https://subingwen.cn/c/preprocessing/)：檔案包含與條件編譯部分解釋標頭檔案為何參與翻譯單元，而不是簡單地獨立生成一個可執行檔案。
- 國內：[蘇丙榲 / 愛程式設計的大丙：靜態庫和動態庫](https://subingwen.cn/linux/library/)：參考從目標檔案構建庫的過程，解釋正文中編譯後仍需連結的原因及靜態、動態依賴的區別。
- 國外：[GNU GCC：Overall Options](https://gcc.gnu.org/onlinedocs/gcc/Overall-Options.html)：官方階段說明用於核對 GCC 驅動流程，以及停止選項控制的是哪一步。
- 國外：[GNU GCC：Link Options](https://gcc.gnu.org/onlinedocs/gcc/Link-Options.html)：依據連結選項的說明，區分正文中的目標檔案生成與可執行檔案組合，並解釋連結錯誤和語法錯誤的區別。

