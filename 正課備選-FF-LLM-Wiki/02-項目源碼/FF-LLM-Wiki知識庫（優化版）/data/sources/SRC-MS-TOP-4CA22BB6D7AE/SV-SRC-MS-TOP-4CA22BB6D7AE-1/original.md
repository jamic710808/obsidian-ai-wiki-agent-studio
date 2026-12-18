---
title: "軟體工程基礎｜客戶端與移動端"
category: "software"
topic: "客戶端與移動端"
questionCount: 7
source: "https://github.com/didilili/mianstack"
---

# 軟體工程基礎｜客戶端與移動端

本原件完整彙整面棧 MianStack「**軟體工程基礎 → 客戶端與移動端**」專題下全部 **7 篇已作答精華題解**（繁體中文版）。

---

## [Q-12522] Qt 訊號與槽如何建立連線並觸發呼叫？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-12522
- **考點聚焦**：物件元資訊與連線分發。說明訊號、槽及連線關係怎樣組織，區分直接呼叫和事件佇列投遞，並核對接收物件執行緒及生命週期。

## 核心回答

`QObject::connect(sender, &Source::reading, receiver, &Receiver::consume)` 把傳送物件的某個訊號登記到接收物件的成員函式。一個訊號可以連多個槽，建立連線時只登記關係。真正發出訊號時，Qt 找到這個物件上對應訊號的連線，按各連線的方式立即呼叫或投遞事件。

自定義訊號宣告在帶 `Q_OBJECT` 的類裡。`moc` 在構建時生成類的元物件資訊和訊號函式的實現。在 Qt 6.8.3 中，`emit reading(42)` 會呼叫生成的訊號函式，它再進入 `QMetaObject::activate`。函式指標形式的 `connect` 在編譯時檢查訊號和槽的引數相容性。呼叫目標可以是相容的普通成員函式，也可以是指定了接收上下文的 lambda。

## 槽在哪個執行緒執行？

| 連線方式           | Qt 怎樣處理                                                                | 槽執行的執行緒                             |
| ------------------ | -------------------------------------------------------------------------- | ---------------------------------------- |
| `DirectConnection` | 同步呼叫，槽返回後才繼續執行發射點後續程式碼                                 | 當前發射訊號的執行緒                       |
| `QueuedConnection` | 將呼叫和引數副本裝入事件，投遞給接收物件                                   | 接收物件所屬執行緒，在該執行緒處理事件時執行 |
| `AutoConnection`   | 在每次發射時比較當前發射執行緒和接收物件的執行緒親和性。同執行緒直連，跨執行緒排隊 | 由發射時的比較結果決定                   |

判斷 `AutoConnection` 時，要看執行訊號函式那一刻的執行緒。即使傳送物件本身歸屬另一執行緒，比較的仍是當前發射執行緒與接收物件歸屬的執行緒。佇列連線依賴接收執行緒處理事件。內建型別如 `int` 可以直接傳遞，自定義引數要能複製，並讓 Qt 元型別系統識別它。遇到無法排隊的自定義型別，可在連線前用 `qRegisterMetaType<T>()` 註冊。若選用 `BlockingQueuedConnection`，發射執行緒會等槽返回，在發射執行緒就是接收執行緒時會死鎖。

工作執行緒將結果發給介面時，通常讓介面物件作為接收者走預設或顯式佇列連線，讓變更控制元件的程式碼在 GUI 執行緒執行。強制直連會把槽拉到發射執行緒執行，呼叫槽中的物件方法也就必須按該執行緒條件處理。

## 同一個訊號怎樣走兩條路徑？

將下面的程式儲存為 `demo.cpp`。傳送端在主執行緒發出訊號，接收上下文已移到工作執行緒，故意等到發射結束後才啟動工作執行緒。

```cpp
#include <QtCore/QCoreApplication>
#include <QtCore/QDebug>
#include <QtCore/QObject>
#include <QtCore/QThread>
#include <QtCore/QTimer>
#include <atomic>

class Source : public QObject {
    Q_OBJECT
public:
    void publish() { emit reading(42); }
signals:
    void reading(int value);
};

int main(int argc, char** argv)
{
    QCoreApplication app(argc, argv);
    QThread worker;
    Source source;
    auto* receiver = new QObject;
    receiver->moveToThread(&worker);
    QObject::connect(&worker, &QThread::finished, receiver, &QObject::deleteLater);

    std::atomic<bool> handled{false};
    QObject::connect(&source, &Source::reading, receiver, [&](int value) {
        qInfo("direct: %s %d", QThread::currentThread() == app.thread() ? "main" : "worker", value);
    }, Qt::DirectConnection);
    QObject::connect(&source, &Source::reading, receiver, [&](int value) {
        const bool on_worker = QThread::currentThread() == &worker;
        qInfo("auto: %s %d", on_worker ? "worker" : "main", value);
        handled.store(on_worker && value == 42);
        QMetaObject::invokeMethod(&app, "quit", Qt::QueuedConnection);
    });
    source.publish();
    qInfo("emit returned");

    worker.start();
    QTimer::singleShot(3000, &app, &QCoreApplication::quit);
    app.exec();
    worker.quit();
    worker.wait();
    return handled.load() ? 0 : 1;
}
#include "demo.moc"
```

使用 Qt 6 和下面的 `CMakeLists.txt` 構建。若 Qt 的安裝位置未被自動找到，用 `-DCMAKE_PREFIX_PATH` 指向 Qt SDK 的安裝字首。

```cmake
cmake_minimum_required(VERSION 3.16)
project(SignalDemo LANGUAGES CXX)
set(CMAKE_AUTOMOC ON)
find_package(Qt6 REQUIRED COMPONENTS Core)
add_executable(signal_demo demo.cpp)
target_compile_features(signal_demo PRIVATE cxx_std_17)
target_link_libraries(signal_demo PRIVATE Qt6::Core)
```

在 Qt 6.8.3 上得到以下輸出。

```text
direct: main 42
emit returned
auto: worker 42
```

直連回撥在 `publish()` 返回前已經執行。自動連線把呼叫排隊，當工作執行緒進入事件迴圈後才執行。示例中的直連 lambda 只列印當前執行緒，避免從主執行緒修改歸屬工作執行緒的接收物件。

## 斷開連線後還會呼叫槽嗎？

銷燬傳送物件、接收物件或 lambda 的連線上下文時，Qt 會自動移除相關連線。lambda 引用的其他物件要各自保證生命週期。主動呼叫 `disconnect` 能阻止連線接收後續訊號，已經投遞的佇列事件仍可能執行。比如在上例保留自動連線的控制代碼，發射後、啟動工作執行緒前立刻斷開連線，已經排隊的 `auto: worker 42` 仍然會出現。

## 參考資料

- 國內：[豆子《深入 Qt5 訊號槽新語法》](https://www.devbean.net/2012/09/qt-study-road-2-deep-qt5-signals-slots-syntax/)：正文采用函式指標連線的型別檢查以及 lambda 作為連線目標。
- 國內：[did_you《Qt 訊號槽原始碼分析》](https://jishuzhan.net/article/1736318895293206530)：正文采用從 moc 產物找到生成的訊號函式，再沿 `activate` 和事件投遞追蹤的閱讀路徑，並用 Qt 6.8.3 自身原始碼複核。
- 國內：[dd_l《Qt 上位機執行緒斷言設計》](https://www.cnblogs.com/d-l-study/p/22634890)：正文采用工作執行緒與 GUI 的分工，以及強制直連會讓回撥跑在發射執行緒的實際場景。
- 國內：[SwartzMss《Qt 訊號槽機制》](https://swartzmss.github.io/CPP-Interview/qt/signals_and_slots/)：正文采用保留連線控制代碼以按需斷開，以及給 lambda 指定生命週期上下文的做法。
- 國外：[Qt 6.8 QObject](https://doc.qt.io/qt-6.8/qobject.html)：正文采用成員函式與有上下文 lambda 的連線形式、元型別要求、自動斷開及已排隊事件仍可送達的邊界。
- 國外：[Qt 6.8 Threads and QObjects](https://doc.qt.io/qt-6.8/threads-qobject.html)：正文采用執行緒親和性、事件迴圈與三種連線方式的介面語義。
- 國外：[Qt 6.8.3 原始碼 qobject.cpp](https://raw.githubusercontent.com/qt/qtbase/v6.8.3/src/corelib/kernel/qobject.cpp)：正文采用連線登記、按當前執行緒判定分支、構造 `QMetaCallEvent` 並投遞到接收執行緒的實現。

---

## [Q-16747] C# 的值型別與引用型別有什麼區別？

- **難度**：進階 ｜ **題型**：概念解釋 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-16747
- **考點聚焦**：值複製與物件引用。按賦值、引數傳遞和物件內容說明行為，區分型別語義與儲存位置，結合結構體、類和巢狀欄位舉例。

## 核心回答

**值型別變數直接儲存值，引用型別變數儲存物件的引用。** 賦值或普通傳參時，C# 複製的是變數的值。所以複製 `int`、`enum` 或 `struct` 得到獨立的值，複製 `class`、陣列或 `string` 變數時，兩份引用可以指向同一個物件。

| 操作             | 值型別                             | 引用型別                               |
| ---------------- | ---------------------------------- | -------------------------------------- |
| 賦值或普通傳參   | 複製整個值，結構體的各欄位也被複制 | 複製引用，兩邊可以看到同一個物件的改動 |
| 普通形參重新賦值 | 只替換方法內的副本                 | 只替換方法內的引用，呼叫方仍指向原物件 |
| 使用 `ref` 傳參  | 形參可直接改呼叫方的值             | 形參可以讓呼叫方變數改指另一個物件     |

**結構體複製也可能共享物件。** 如果結構體有一個 `List<string>` 欄位，複製結構體時會複製這個欄位裡的引用。改副本的整數不會改變原值，兩邊透過列表引用讀到的內容卻會一起變。

## 執行一遍複製、修改和換物件

```csharp
using System;
using System.Collections.Generic;

var first = new Tally { Points = 10, Tags = new List<string> { "new" } };
var copy = first;
copy.Points = 20;
Edit(copy);
Console.WriteLine($"{first.Points} {copy.Points} {first.Tags.Count}");

AddPoint(ref copy);
Console.WriteLine($"{first.Points} {copy.Points}");

var one = new Counter { Value = 1 };
var alias = one;
EditCounter(one);
Console.WriteLine($"{one.Value} {alias.Value}");

ReplaceCounter(ref one);
Console.WriteLine($"{one.Value} {alias.Value}");

static void Edit(Tally item)
{
    item.Points++;
    item.Tags.Add("checked");
}

static void AddPoint(ref Tally item) => item.Points++;

static void EditCounter(Counter item)
{
    item.Value++;
    item = new Counter { Value = 99 };
}

static void ReplaceCounter(ref Counter item) =>
    item = new Counter { Value = 42 };

struct Tally
{
    public int Points;
    public List<string> Tags;
}

sealed class Counter
{
    public int Value;
}
```

在 .NET 10 中執行，實際輸出如下。

```text
10 20 2
10 21
2 2
42 2
```

前兩行裡，`Edit(copy)` 只能把形參的積分加一，但它給共享列表追加了標籤。隨後 `AddPoint(ref copy)` 才讓呼叫方的副本變成 21。後兩行裡，`EditCounter(one)` 讓共享計數器加到 2，方法裡的重新賦值只換了區域性引用。`ReplaceCounter(ref one)` 讓呼叫方的 `one` 改指新物件，`alias` 還指向原物件。

工程上，座標、範圍這種應當整體複製的小資料可以用結構體，需要共享狀態或保留物件身份時可以用類。棧和堆描述的是儲存位置，例如類裡的結構體欄位可以存放在物件內部，結構體裝箱後也可以出現在託管物件裡。判斷賦值後會發生什麼，先看複製的是哪種值。

## 參考資料

- 國內：[清華大學出版社：C# 程式開發案例課堂](https://www.tup.tsinghua.edu.cn/upload/books/yz/076442-01.pdf#page=18)：正文采用一組賦值比較結構體和類是否共享狀態的演示。
- 國內：[麒麟.NET：你真的瞭解 C# 中的值和引用嗎](https://www.cnblogs.com/kirinboy/archive/2012/06/12/value-and-reference-in-csharp-1.html)：正文采用型別語義和儲存位置的區別，以及類包含值型別欄位的例子。
- 國內：[哪啊哪啊神去村：C# 值型別、引用型別與 ref](https://www.cnblogs.com/yangwujun/p/4660274.html)：正文采用修改物件成員與替換呼叫方引用兩個動作的區分。
- 國內：[xiaocuncun：淺談 C# 中的值型別和引用型別](https://www.cnblogs.com/xiacuncun/p/18376335)：正文采用普通值引數副本及 `ref` 改寫呼叫方變數的對照方式。
- 國外：[Microsoft C# Language Specification：Structs](https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/language-specification/structs)：正文核對結構體賦值及傳值規則。
- 國外：[Microsoft C# Reference：Value types](https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/builtin-types/value-types)：正文核對結構體裡的引用欄位只複製引用。
- 國外：[Microsoft C# Reference：Method parameters and modifiers](https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/keywords/method-parameters)：正文核對普通形參持有的引用副本與 `ref` 引數的區別。

---

## [Q-12449] 實時圖形渲染管線有哪些主要階段，資料怎樣從頂點變成畫素？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-12449
- **考點聚焦**：幾何處理與畫素生成。沿頂點、圖元、光柵化、著色及測試混合解釋輸入輸出，區分可程式設計和固定功能。

## 核心回答

**以 OpenGL 3.3 Core 繪製普通三角形為例。頂點著色器處理頂點，固定功能階段把頂點組裝成三角形，裁剪後做視口對映，再由光柵化生成片元。片元著色器給出候選顏色，經過深度、模板等測試以及配置的混合規則，結果才寫入幀緩衝。** 頂點著色器和片元著色器由應用寫程式，裁剪、光柵化、測試和混合由應用配置，按 OpenGL 的規則執行。

| 階段             | 資料怎樣變化                                                                                                                                                                     |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 頂點輸入與著色   | 繪製命令按頂點順序或索引讀取位置、顏色和 UV。頂點著色器輸出齊次裁剪座標 `gl_Position`，並輸出顏色、UV 等後續要用的屬性。常見三維場景把模型、觀察和投影變換放在這裡。             |
| 圖元裝配與裁剪   | 用 `GL_TRIANGLES` 時，每三個頂點組成一個三角形。圖元在齊次裁剪空間裁剪，跨過邊界時可以生成交點頂點，保留可見部分。隨後座標除以 `w` 得到 NDC，再經視口對映得到視窗座標。          |
| 光柵化           | 根據視窗空間三角形判斷哪些取樣位置被覆蓋，生成攜帶覆蓋資訊、視窗深度和插值屬性的片元。像顏色、UV 這樣的屬性預設用透視正確的插值，也可用著色器宣告選擇其他規則。                  |
| 片元著色         | 讀取插值得到的屬性，可取樣紋理、計算光照，輸出候選顏色，也可丟棄片元。                                                                                                           |
| 測試、混合與寫入 | 開啟深度或模板測試時，按對應狀態判斷片元能否更新目標。啟用混合時，按選定公式組合候選顏色與顏色附件現有值。透過測試後，按寫入掩碼更新顏色附件，深度和模板附件各按對應的狀態更新。 |

## 光柵化後輸出的是什麼？

片元攜帶圖元覆蓋某個畫素位置時產生的資料。同一個畫素位置可以被多個三角形覆蓋，形成多次候選寫入。比如一塊三角形幕布遮住另一塊，後者仍可能為同一個位置生成片元。採用普通 `GL_LESS` 深度測試時，較遠片元會被已寫入的較近深度擋住。開啟多重取樣時，還要考慮一個畫素內哪些樣本被覆蓋。

下圖把取樣點的覆蓋判斷和深度測試分開畫。兩個三角形都覆蓋黑點。這個示例先畫近處三角形，遠處片元隨後通不過深度測試。

> 📎 圖解說明：橙色和藍色三角形投影覆蓋同一取樣點，先繪製的橙色近片元寫入幀緩衝，較遠的藍色片元未透過深度測試（原圖見 GitHub：`assets/questions/Q-12449/rasterization-overlap.webp`）

用 OpenGL 4.1 Core 上相容 3.3 的兩段著色器離屏驗證，畫一個頂點分別為紅、綠、藍的三角形，片元著色器直接輸出插值顏色。畫面內部一個取樣位置讀回 RGB 為 `(56, 66, 132)`，外部仍是清屏的黑色。接著在相同位置畫一塊更遠的純藍三角形，開啟深度測試後該位置仍是 `(56, 66, 132)`。這說明三角形內部的顏色可以由頂點屬性插值得到，對應位置的幀緩衝值還取決於測試和混合狀態。

OpenGL 3.3 也可以啟用幾何著色器來處理圖元。上述流程按渲染結果的邏輯順序描述，硬體在保持結果一致時也可提前做深度測試。

## 參考資料

- 國內：[葉子鵬等：從傳統渲染到可微渲染](https://scis.scichina.com/cn/2021/SSI-2020-0272.pdf#page=3)：採用 OpenGL 渲染管線圖及頂點、片元輸入輸出的解釋。
- 國內：[郭安泰等：一種圖形光柵的硬體實現演算法](https://www.cjig.cn/zh/article/doi/10.11834/jig.20090130/)：參考根據螢幕三角形判斷覆蓋、對顏色和紋理座標插值的解釋。
- 國內：[Evanalysis：光柵化、可見性與透視修正插值](https://www.evanalysis.net/zh-cn/notes/csci3260/visibility/rasterization-depth-and-interpolation)：採用分開解釋樣本覆蓋、屬性插值和深度可見性的思路。
- 國內：[《GPU 渲染管線和硬體架構淺談》](https://cloud.tencent.com/developer/article/2016951)：參考提前執行深度比較的硬體機制，答卷保留邏輯階段與執行時機的區別。
- 國外：[Khronos：OpenGL 3.3 Core Profile 規範](https://registry.khronos.org/OpenGL/specs/gl/glspec33.core.pdf)：核對圖元裝配、裁剪、透視除法、光柵化、逐片元操作與幀緩衝寫入。
- 國外：[Joey de Vries：LearnOpenGL·Hello Triangle](https://learnopengl.com/Getting-started/Hello-Triangle)：參考以單個三角形串聯頂點著色和片元著色，並解釋著色階段輸出與最終顏色的區別。
- 國外：[Cass Everitt（NVIDIA）：Mathematics of Per-Pixel Lighting](https://developer.download.nvidia.com/assets/gamedev/docs/MathematicsOfPerPixelLighting.pdf#page=5)：核對裁剪、透視除法、視口變換與視窗空間光柵化的順序。

---

## [Q-6959] MVC、MVP 與 MVVM 如何劃分介面狀態、互動和業務職責？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6959
- **考點聚焦**：檢視狀態與互動職責。沿使用者輸入到狀態變化、介面重新整理畫依賴：MVC 由控制器協調，MVP 由 Presenter 操作檢視介面，MVVM 用 ViewModel 與繫結同步狀態。

## 核心回答

三種模式都把訂單、庫存之類的業務資料和規則放在 `Model` 或相應的業務層，把控制元件和介面渲染留給 `View`。差別在於**誰接收使用者操作，誰決定如何更新介面**。經典介面 `MVC` 裡，`Controller` 把輸入轉換成模型操作，檢視根據模型的變化重新整理。被動檢視式 `MVP` 裡，`Presenter` 呼叫檢視介面更新介面。`MVVM` 裡，`ViewModel` 提供可觀察的介面狀態和操作入口，檢視訂閱狀態並渲染。

## 同一個訂單列表，點重新整理後發生什麼？

假設使用者點選「重新整理」，頁面要顯示載入、訂單列表、空列表或錯誤。三種實現可以複用同一套查詢和訂單規則。

| 模式             | 按鈕點選後                                                                  | 誰驅動介面                                                                                                                        |
| ---------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| 經典介面 `MVC`   | `View` 把按鈕點選交給 `Controller`，由它發起查詢並更新 `Model`。            | `View` 訂閱模型變化，拿到新列表後決定顯示列表還是空態。控制器也可以協調這次互動的載入和失敗提示。                                 |
| 被動檢視式 `MVP` | `View` 呼叫 `Presenter.refresh()`，`Presenter` 向模型取資料並作出展示決定。 | `Presenter` 透過檢視介面呼叫 `showLoading()`、`showRows()`、`showEmpty()` 或 `showError()`。檢視負責把對應結果畫出來。            |
| `MVVM`           | `View` 發出 `refresh()`，`ViewModel` 呼叫模型並生成新的介面狀態。           | `ViewModel` 更新類似 `{status: "ready", rows: [...]}` 的狀態，或釋出 `loading`、`empty`、`error`。`View` 透過繫結或訂閱更新控制元件。 |

比如「訂單是否可取消」是業務規則，換一個頁面仍應得出相同結果。把這個規則放在模型或業務服務裡，三個介面模式都能複用。列表空態顯示哪句提示、何時亮起載入狀態，則是介面決定。

## 這些差別會影響怎樣測試？

做一個最小訂單列表示例時，把查詢結果分別設為有資料、無資料和失敗，三個版本都能先顯示載入，再顯示對應結果。驗證 `MVC` 時可以觀察模型資料更新後檢視怎樣收到通知。驗證 `MVP` 時可以用假的檢視介面記錄 `Presenter` 要求展示什麼。驗證 `MVVM` 時可以直接檢查 `ViewModel` 釋出的狀態，無需先建立具體介面控制元件。檢視與狀態是否繫結正確，再用介面測試檢查。

這裡用的是經典介面 `MVC` 和被動檢視式 `MVP`。實際框架還有其他變體。比如服務端 `MVC` 的控制器通常處理一次請求並返回響應或選定檢視。`MVVM` 也可以採用單向狀態流，檢視傳送操作，`ViewModel` 發出新狀態，表單是否使用雙向繫結取決於實現。

## 參考資料

- 國內：[阮一峰：MVC，MVP 和 MVVM 的圖示](https://www.ruanyifeng.com/blog/2015/02/mvcmvp_mvvm.html)：參考經典 MVC 的互動方向和 MVP 被動檢視，組織同一個點選流程的對照。
- 國內：[美團技術團隊：如何構建 Android MVVM 應用框架](https://tech.meituan.com/2016/11/11/android-mvvm.html)：參考模型資料怎樣對映為介面可觀察欄位，解釋介面狀態與業務資料的關係。
- 國內：[騰訊雲開發者社群：Android UI 架構演進](https://cloud.tencent.com/developer/article/2123801)：參考 Presenter 與檢視介面的契約，以及 ViewModel 透過狀態通知介面的差別。
- 國內：[Coding 101：Android ViewModel](https://coding101.linsama.com/docs/mobile/android/viewmodel/)：參考狀態持有者與資料繫結的分工，說明介面可以顯式訂閱狀態。
- 國外：[Martin Fowler：GUI Architectures](https://www.martinfowler.com/eaaDev/uiArchs.html)：核對經典 MVC、被動檢視與其他 MVP 變體，以及替身檢視的測試方式。
- 國外：[Microsoft：WPF Apps With The Model-View-ViewModel Design Pattern](https://learn.microsoft.com/en-us/archive/msdn-magazine/2009/february/patterns-wpf-apps-with-the-model-view-viewmodel-design-pattern)：參考可觀察屬性與命令的分工，解釋如何脫離具體控制元件測試 ViewModel。
- 國外：[Flutter：Guide to app architecture](https://docs.flutter.dev/app-architecture/guide)：核對檢視接收事件、檢視模型產生介面狀態、資料及業務層處理可複用規則的邊界。

---

## [Q-8905] JSBridge 如何實現 H5 與 Native 雙向呼叫及結果回撥？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-8905
- **考點聚焦**：訊息通道與呼叫關聯。說明方法註冊、訊息傳遞和回撥標識，處理非同步結果及許可權邊界。

## 核心回答

`JSBridge` 給 `WebView` 裡的頁面和原生宿主提供一條訊息通道。**兩端各自注冊能處理的方法，呼叫方傳送方法名、引數和請求 ID，處理方執行後帶同一 ID 回傳結果。** 多個呼叫可以同時發出，回包即使先後顛倒，也能找到當前請求對應的回撥或 `Promise`。頁面和宿主都可以發起呼叫。

## 兩個方向怎樣呼叫？

假設頁面想知道當前 App 主題。它傳送一條類似 `{id: "page-1", method: "getTheme", params: {}}` 的訊息，並記錄這次請求等待的回撥。原生端檢查頁面來源、方法與引數，在已註冊的方法裡找到 `getTheme`，處理後返回 `{id: "page-1", ok: true, data: {theme: "dark"}}`。遇到未支援的方法，就用同一個 ID 回傳錯誤。頁面收到回包後完成對應的 `Promise`，並刪除待處理記錄。

原生也可以主動通知頁面主題已更新，頁面把訊息交給事先註冊的 `themeChanged` 處理器。若原生還需要頁面當前狀態，可以發起帶 ID 的請求，例如呼叫 `getPageState` 並讀取返回值。這個方向上，原生是等待結果的一方。單純的事件通知可以只傳送事件名和資料。

圖中第 2 個回包先到。頁面用回包裡的 ID 找等待項，所以它先完成 `page-2`，隨後才完成 `page-1`。

```mermaid
sequenceDiagram
    accTitle: JSBridge 使用请求 ID 关联乱序回包
    participant W as H5 页面
    participant N as Native
    W->>N: getTheme，id 为 page-1
    W->>N: getTheme，id 为 page-2
    Note over N: 分别校验来源、方法和参数
    N-->>W: 先回复 page-2
    N-->>W: 后回复 page-1
    Note over W: 各自完成对应 Promise 并移除等待项
```

底層的通道由平臺提供：

- **iOS 的 `WKWebView`** 可以註冊 `WKScriptMessageHandlerWithReply`。頁面用指定名稱的 `postMessage` 發訊息，原生用回覆處理器返回值。反方向可透過 `callAsyncJavaScript` 給頁面的固定入口傳結構化引數，並讀取該呼叫的非同步結果。
- **Android 的 `WebView`** 在支援對應特性時，可以用 `WebViewCompat.addWebMessageListener` 按允許的來源注入訊息物件。頁面先發訊息完成通道建立，原生隨後可以用 `JavaScriptReplyProxy` 向該頁面回覆或推送。應用層約定的 ID 可以用於同一通道中的併發回包關聯。

在一個本地 `WKWebView` 實驗中，原生髮起一次頁面呼叫。頁面併發發出兩次主題查詢和一次未知方法呼叫。第二次主題查詢先返回，兩個請求仍各自得到匹配的資料，未知方法則返回錯誤，原生最終拿到頁面端的彙總結果。

## 超時和頁面切換怎麼處理？

橋先確認頁面已就緒，再開始呼叫。呼叫超時後清理待處理回撥，後續遲到或重複的結果直接忽略。頁面跳轉或銷燬時取消當前頁面的等待項，新的頁面例項用新的會話標識。這樣舊頁面遲到的回覆不會落到新頁面。超時只說明呼叫方沒等到回覆，如果原生動作有副作用，重試前應按業務請求標識查詢或去重。

原生端還要限定允許的來源、可以發起呼叫的頁面幀和方法清單，在處理前校驗引數。頁面交來的方法名只用於路由到預先註冊的處理器，業務許可權仍由原生端判斷。

## 參考資料

- 國內：[騰訊雲開發者社群：以 WebViewJavascriptBridge 為例解析 JSBridge](https://cloud.tencent.com/developer/article/1845607)：參考請求回撥 ID 與響應 ID 的對應、雙向處理器和回撥清理。
- 國內：[阿里雲開發者社群：混合開發中的 JSBridge 雙向通訊](https://developer.aliyun.com/article/1175123)：參考原生呼叫頁面已註冊入口並得到執行結果的過程。
- 國內：[美團技術團隊：Native 地圖與 Web 融合技術的應用與實踐](https://tech.meituan.com/2020/10/30/Native-Web-Pratice-in-meituan.html)：參考原生地圖將點選事件推給頁面的做法，區分事件通知與帶回包的呼叫。
- 國內：[Coding 101：JSBridge](https://coding101.linsama.com/docs/frontend/browser/jsbridge/)：參考請求和會話 ID、非同步超時與生命週期清理的做法。
- 國外：[Apple：WKScriptMessageHandlerWithReply](https://developer.apple.com/documentation/webkit/wkscriptmessagehandlerwithreply)：核對網頁發訊息和原生向該呼叫返回結果的介面。
- 國外：[Apple：WKWebView.callAsyncJavaScript](<https://developer.apple.com/documentation/webkit/wkwebview/callasyncjavascript(_:arguments:in:in:completionhandler:)>)：核對宿主傳命名引數、選擇頁面上下文和取得非同步結果的方式。
- 國外：[Android Developers：WebViewCompat](https://developer.android.com/reference/androidx/webkit/WebViewCompat)：核對來源規則、可用性檢查、回覆代理和通道建立時序。

---

## [Q-12475] 遊戲幀同步與狀態同步有什麼區別，幀同步怎樣支援斷線重連和中途加入？

- **難度**：進階 ｜ **題型**：系統設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-12475
- **考點聚焦**：輸入重演與狀態恢復。比較同步物件和確定性要求，設計快照、歷史輸入及追趕流程，驗證一致性。

## 核心回答

**幀同步主要同步輸入，狀態同步主要同步演算結果。** 幀同步把操作放到帶編號的邏輯幀裡，各端從同一狀態開始，按同一版本的邏輯以相同順序重放輸入。伺服器可以負責收集、排序和廣播，也可以執行一份模擬做校驗。狀態同步通常由伺服器決定實體位置、速度等結果，再向客戶端傳送快照或增量。客戶端也可以預測本地操作，收到權威狀態後再校正。

幀同步要求演算可復現，包括固定邏輯步長、統一輸入順序和隨機數狀態。跨平臺數值差異或某一端多消費了一次隨機數，都能讓後面的模擬分叉。網路有抖動時，可以給輸入預留幾幀緩衝，或者由伺服器按約定給遲到的輸入指定後續幀、填入空操作。各端都應使用伺服器最終公佈的那份連續輸入。

## 斷線回來和半途加入怎麼追上？

假設伺服器已經發布到第 1250 幀，最近一個可信快照是第 1200 幀結束後的狀態。客戶端先載入快照，再從 1201 幀開始連續重放。追幀期間可以減少繪製，並把網路繼續收到的新幀快取起來。追到可切換的幀後，再恢復正常速度和渲染。

- **斷線重連**可以繼續使用本地最後一個已確認的完整狀態，只請求缺失幀。如果本地狀態已丟失或校驗不匹配，就從伺服器認可的快照恢復。
- **中途加入**通常沒有原來的本地狀態，先使用可信快照追幀。要成為可操作的玩家，還需由伺服器安排一個所有人都知道的加入幀，將身份、生成位置等變更寫進統一的幀序列。

快照要包含後續演算需要的狀態，比如幀號、實體、計時器和隨機數發生器狀態。如果伺服器只快取輸入，不跑模擬，也沒有可信快照，就從初始狀態重放全部輸入。補幀時用幀號過濾重複資料，發現缺口要先補齊。

## 用一個小模型驗證快照加補幀

每一幀按整數加速度更新速度，再更新位置。第三幀結束後的快照儲存了幀號、位置和速度，從快照重放第四、五幀應得到與完整重放相同的狀態。

```python
from dataclasses import dataclass


@dataclass(frozen=True)
class State:
    frame: int = 0
    position: int = 0
    speed: int = 0


def replay(state, inputs):
    for frame, acceleration in inputs:
        expected = state.frame + 1
        if frame != expected:
            raise ValueError(f"expected frame {expected}")
        speed = state.speed + acceleration
        state = State(frame, state.position + speed, speed)
    return state


inputs = [(1, 1), (2, 0), (3, -1), (4, 1), (5, 0)]
full = replay(State(), inputs)
snapshot = replay(State(), inputs[:3])
resumed = replay(snapshot, inputs[3:])
print("same state:", resumed == full, resumed)
try:
    replay(snapshot, inputs[4:])
except ValueError as error:
    print(error)
```

```text
same state: True State(frame=5, position=4, speed=1)
expected frame 4
```

## 參考資料

- 國內：[PlumePHP：幀同步與狀態同步機制](https://www.plumephp.com/game-server-in-action-812/)：採用固定邏輯幀、穩定輸入順序，以及以幀號定位缺口與補幀。
- 國內：[櫻白：現代遊戲引擎之網路遊戲架構基礎](https://cherry-white.github.io/posts/af86add3.html)：採用關鍵幀快照、限制追幀期間渲染及觀戰恢復的思路。
- 國內：[林潔文：如何快速構建一款聯機遊戲](https://developer.cloud.tencent.com/article/1547409)：採用同一隨機種子、固定週期釋出的輸入幀，以及掉線後的補幀。
- 國內：[蘭磊：騰訊雲遊戲開發者技術沙龍](https://mc.qcloudimg.com/static/pdf/bbb2efe52d7fee4c8aab97dd3755ea2f/docfile.pdf#page=17)：採用弱網重連中的會話保留、快照及快速演繹。
- 國外：[Glenn Fiedler：Deterministic Lockstep](https://gafferongames.com/post/deterministic_lockstep/)：核對相同初始狀態、相同輸入和固定步長是可重放的前提。
- 國外：[Unity Multiplayer：Dealing with Latency](https://github.com/unity-technologies/com.unity.multiplayer.docs/blob/main/docs/learn/dealing-with-latency.md)：核對服務端權威可以與客戶端預測及後續校正並存。

---

## [Q-12137] C# 的垃圾回收與記憶體管理如何工作？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-12137
- **考點聚焦**：託管物件與資源生命週期。說明可達性、回收和代際等基本機制，區分託管記憶體與需要主動釋放的外部資源，結合實際執行時驗證行為。

## 核心回答

C# 程式中的託管堆由 .NET 的垃圾回收器管理。**GC 從根引用出發找到仍可達的物件，回收本輪收集範圍內的不可達物件**。靜態欄位、執行緒棧或暫存器中仍有效的引用、某些 GC 控制代碼都可以是根。兩個物件即使互相引用，只要從根都到不了，它們仍可被回收。

GC 把普通託管物件分成第 0、1、2 代。新分配的小物件通常進入第 0 代。物件存活後可以晉升，只收較年輕的一代更容易快速釋放臨時物件。收集某一代也會包含更年輕的代，收集第 2 代則覆蓋整堆。預設情況下，至少 85,000 位元組的大物件通常直接進入大物件堆（LOH），隨第 2 代收集，通常不壓縮。普通託管堆可在收集時壓縮並更新引用。

檔案流、連線等資源還涉及**確定性釋放**。如果型別實現了 `IDisposable`，用 `using` 確保離開作用域時呼叫 `Dispose()`，即使程式碼塊內拋異常也會執行清理。託管包裝物件何時從堆回收由 GC 判斷，清理底層資源可以在這裡提前完成。

## 觀察小物件晉升與檔案關閉

下面是 .NET 10 控制檯示例。`GC.Collect` 僅用來觸發一輪小範圍實驗，`GC.KeepAlive` 讓陣列至少活到觀察完成。

```csharp
using System;
using System.IO;

byte[] small = new byte[128];
byte[] large = new byte[100_000];
int before = GC.GetGeneration(small);
GC.Collect(0, GCCollectionMode.Forced, blocking: true);
Console.WriteLine($"small: {before} -> {GC.GetGeneration(small)}");
Console.WriteLine($"large: {GC.GetGeneration(large)}");
GC.KeepAlive(small);
GC.KeepAlive(large);

string path = Path.GetTempFileName();
try
{
    FileStream file = File.OpenRead(path);
    using (file)
    {
        Console.WriteLine($"inside using: {file.CanRead}");
    }
    Console.WriteLine($"after using: {file.CanRead}");
}
finally
{
    File.Delete(path);
}
```

```text
small: 0 -> 1
large: 2
inside using: True
after using: False
```

這次執行裡，小陣列活過第 0 代收集後晉升到第 1 代，大陣列透過 `GC.GetGeneration` 報告第 2 代。檔案流在 `using` 結束後已關閉，程式碼仍能訪問該託管物件的 `CanRead` 屬性。實際程式通常讓執行時決定回收時機。如果長壽命的靜態快取持續引用無用物件，GC 仍會把它們視為可達，此時需要讓快取按業務規則刪除舊條目。

## 參考資料

- 國內：[陳俠雲：C# 的 GC 垃圾回收](https://www.cnblogs.com/chenxiayun/p/18717720)：採用按存活期分代與老年代物件引用年輕物件的說明。
- 國內：[星墨：C# 垃圾回收與資源釋放](https://www.cnblogs.com/yada/p/18844288)：採用託管記憶體和非託管資源的區別、`using` 對應 `try/finally` 的解釋。
- 國內：[一線碼農：.NET 生產環境除錯實戰指南](https://www.cnblogs.com/huangxincheng/p/21583576)：採用大物件堆能單獨定位碎片、長壽命引用需從業務結構查起的思路。
- 國內：[又見阿郎：C# 記憶體管理與垃圾回收](https://www.cnblogs.com/zhiyong-ITNote/p/7623332.html)：採用檔案、資料庫連線等需要及時釋放的資源例子。
- 國外：[Microsoft Learn：Fundamentals of garbage collection](https://learn.microsoft.com/en-us/dotnet/standard/garbage-collection/fundamentals)：核對根、可達、普通物件代際和大物件隨第 2 代回收。
- 國外：[Microsoft Learn：Using objects that implement IDisposable](https://learn.microsoft.com/en-us/dotnet/standard/garbage-collection/using-objects)：核對 `using` 的確定性釋放、異常路徑和 GC 與 `Dispose` 的各自職責。

