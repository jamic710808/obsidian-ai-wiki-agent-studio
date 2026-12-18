---
title: "軟體工程基礎｜設計模式與程式碼質量"
category: "software"
topic: "設計模式與程式碼質量"
questionCount: 7
source: "https://github.com/didilili/mianstack"
---

# 軟體工程基礎｜設計模式與程式碼質量

本原件完整彙整面棧 MianStack「**軟體工程基礎 → 設計模式與程式碼質量**」專題下全部 **7 篇已作答精華題解**（繁體中文版）。

---

## [Q-0341] 如何實現單例模式？

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0341
- **考點聚焦**：例項唯一性與安全釋出。Java 可用靜態內部類延遲初始化，或列舉單例；若用雙檢鎖需 volatile 保證釋出，說明反射/序列化邊界。

## 核心回答

單例要限制物件的建立入口，並在約定的作用域內始終返回同一個例項。以 `Java` 為例，可以把構造器設為 `private`，在靜態巢狀類 `Holder` 中用 `static final` 儲存例項，再由 `getInstance()` 返回它。**首次訪問 `Holder.INSTANCE` 時，`JVM` 負責同步初始化 `Holder`。其他執行緒要等初始化完成，才能取得同一個已構造完的例項。**

這個保證針對同一個類定義。同名類由不同的 `ClassLoader` 分別定義時，可以各自擁有例項。例項內部有可變資料時，那些資料的併發訪問仍需要單獨處理。

## Java 示例：一個應用內共用的診斷序號

假設一個命令列工具需要在同一次執行裡為不同工作執行緒的診斷事件分配連續序號，序號隨本次執行結束而重置。可以讓這些執行緒使用同一個生成器。示例中，用類初始化保證共同取得同一個生成器，用 `synchronized` 保證每次遞增互斥。

```java
public final class DiagnosticSequence {
    private int value;

    private DiagnosticSequence() {
    }

    private static final class Holder {
        private static final DiagnosticSequence INSTANCE = new DiagnosticSequence();
    }

    public static DiagnosticSequence getInstance() {
        return Holder.INSTANCE;
    }

    public synchronized int next() {
        return ++value;
    }

    public static void main(String[] args) throws InterruptedException {
        DiagnosticSequence[] instances = new DiagnosticSequence[2];
        int[] values = new int[2];

        Thread first = new Thread(() -> {
            instances[0] = getInstance();
            values[0] = instances[0].next();
        });
        Thread second = new Thread(() -> {
            instances[1] = getInstance();
            values[1] = instances[1].next();
        });

        first.start();
        second.start();
        first.join();
        second.join();

        System.out.println(instances[0] == instances[1]);
        System.out.println(Math.min(values[0], values[1]) + " "
            + Math.max(values[0], values[1]));
    }
}
```

輸出為

```text
true
1 2
```

兩個執行緒誰先拿到 `1` 由執行時排程決定。如果每個任務都需要自己的序號，或者同程序內測試需要獨立狀態，就應由各個作用域建立自己的生成器並顯式傳入。

## 其他寫法和追問

- **何時直接用 `static final`？** 例項輕量，而且類初始化時建立它合適，可以把欄位直接放在外部類上。需要在第一次取例項時才建立，用 `Holder` 將初始化推遲到訪問 `Holder.INSTANCE`。
- **雙重檢查鎖為什麼需要 `volatile`？** 第一次判空讓已初始化的呼叫跳過同步塊，進鎖後再判空是為防止等待鎖的執行緒重複建立。鎖外讀取引用也需要看到構造時的寫入。將例項欄位宣告為 `volatile`，可以讓釋出引用之前的寫入對隨後讀到它的執行緒可見。
- **何時用單元素列舉？** `enum Service { INSTANCE }` 也只暴露一個常量。標準反射不能構造額外的列舉例項，標準反序列化按名稱找到既有常量。普通類的私有構造器和訪問器主要約束正常建立路徑，啟用反射訪問或實現序列化時要另看例項身份。
- **若題目指定 `C++` 呢？** `C++11` 起，可以讓靜態訪問函式返回一個函式內區域性 `static` 例項的引用。將類的建構函式設為私有，刪除複製構造和複製賦值，避免從入口拿到例項後再複製一個出來。區域性靜態初始化的同步保證仍只覆蓋初始化。

## 參考資料

- 國內：[廖雪峰：單例](https://liaoxuefeng.com/books/java/design-patterns/creational/singleton/index.html)：採用私有構造器、靜態持有欄位和公共訪問方法的拆分，並參考單元素列舉的寫法。
- 國內：[Chen-Tao：Java 單例模式與指令重排](https://chen-tao.github.io/2016/12/30/about-java-singleton/)：借鑑雙重判空的順序，分別解釋鎖外快路徑、鎖內防重複建立和引用的安全釋出。
- 國內：[Ethan：Java 單例模式工程實踐](https://dev.roydon.fun/posts/java-singleton-pattern-engineering.html)：參考類載入器隔離和共享可變狀態的案例，限定示例中的唯一性和併發保證。
- 國內：[卡碼筆記：C++ 單例模式的實現](https://notes.kamacoder.com/cpp/singleton-pattern.html)：採用 `C++11` 函式內區域性靜態物件的方案，以及收緊構造、複製和賦值入口的做法。
- 國外：[Java 語言規範：Detailed Initialization Procedure](https://docs.oracle.com/javase/specs/jls/se21/html/jls-12.html#jls-12.4.2)：核對類的初始化同步及併發呼叫者須等初始化完成的規則。
- 國外：[Java 語言規範：Happens-before Order](https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.4.5)：核對雙重檢查鎖的 `volatile` 釋出，以及示例中 `join()` 後讀取執行緒結果的依據。
- 國外：[Java 語言規範：Enum Classes](https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.9)：核對列舉的例項建立、反射與反序列化約束。

---

## [Q-1631] 策略模式在專案中怎樣使用？

- **難度**：進階 ｜ **題型**：專案深挖 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1631
- **考點聚焦**：可替換業務規則與路由。共同介面封多種規則/渠道，按業務條件注入或路由具體策略，新增實現少改呼叫方，契約保持一致。

## 核心回答

**當同一個業務動作有多套可互換的規則，就把規則封在統一介面後面，由入口選中具體策略。** 例如一個假設的電商結算專案，同樣是報價，自提、普通快遞和加急配送的計費規則不同。報價入口校驗重量，按配送方式找規則，再呼叫統一的計價介面。新增配送方式時，增加計價函式和一條註冊，結算流程繼續用同一個介面。

## 誰決定規則，誰執行規則？

| 分工           | 結算報價中的做法                                   |
| -------------- | -------------------------------------------------- |
| 共同契約       | 接收正整數千克，返回以分計的非負整數金額           |
| 具體策略       | 自提為零，普通快遞和加急配送各自計算首重、續重費用 |
| 策略選擇       | 根據服務端確認的配送方式，在已配置的規則表中查詢   |
| 使用策略的流程 | 校驗輸入、呼叫選中的規則，再把金額交給結算流程     |

下面的費率只用於演示。普通快遞首公斤 6 元，續重每公斤 2 元。加急首公斤 12 元，續重每公斤 4 元。

```python
from collections.abc import Callable, Mapping


def pickup(_weight_kg: int) -> int:
    return 0


def standard(weight_kg: int) -> int:
    return 600 + (weight_kg - 1) * 200


def express(weight_kg: int) -> int:
    return 1200 + (weight_kg - 1) * 400


def quote_fee(
    method: str, weight_kg: int, rules: Mapping[str, Callable[[int], int]]
) -> int:
    if type(weight_kg) is not int or weight_kg < 1:
        raise ValueError("weight_kg must be positive")
    if method not in rules:
        raise ValueError(f"Unsupported shipping method: {method}")
    return rules[method](weight_kg)


rules = {"pickup": pickup, "standard": standard, "express": express}
assert quote_fee("pickup", 3, rules) == 0
assert quote_fee("standard", 1, rules) == 600
assert quote_fee("express", 3, rules) == 2000
assert quote_fee("locker", 3, {**rules, "locker": lambda kg: 300}) == 300
```

示例把規則表傳給報價入口。新增櫃機取件時，用相同的輸入和輸出寫一條策略並註冊；傳入未知配送方式會明確報錯，避免結算出預設價格。各規則可以獨立測起步價、續重和邊界，再測入口能否選中對應策略。訂單確認後，如果業務要求之後能解釋歷史報價，還要儲存當時報價金額以及所用規則的標識或版本。

## 什麼情況下值得用？

當規則有各自的演算法、依賴或釋出節奏，並經常新增時，獨立實現更容易改動和測試。團隊仍需維護選擇條件、註冊關係和統一契約。少量簡單規則可以直接放在條件分支裡。規則變動主要是費率引數時，也可以讓同一個演算法讀取不同配置，減少實現數量。

## 參考資料

- 國內：[美團技術團隊：設計模式在外賣營銷業務中的實踐](https://tech.meituan.com/2020/03/19/Software-design-pattern-practice-in-marketing.html)：參考返獎規則中抽象策略、具體演算法與呼叫流程的分工，用於組織報價規則。
- 國內：[美團技術團隊：設計模式二三事](https://tech.meituan.com/2022/03/10/interesting-talk-about-design-patterns.html)：參考對不斷增長的下游分支的重構，解釋選擇與執行如何集中到不同位置。
- 國內：[小傅哥：實戰策略模式](https://bugstack.cn/md/develop/design-pattern/2020-07-05-%E9%87%8D%E5%AD%A6%20Java%20%E8%AE%BE%E8%AE%A1%E6%A8%A1%E5%BC%8F%E3%80%8A%E5%AE%9E%E6%88%98%E7%AD%96%E7%95%A5%E6%A8%A1%E5%BC%8F%E3%80%8B.html)：參考優惠金額計算中的共同輸入輸出和不同計算方式，核對報價契約。
- 國內：[南京大學：設計模式·行為型模式](https://cs.nju.edu.cn/rl/people/huoj/JingHuo/14_Design_Patterns_2019_Behavioral_3.pdf#page=36)：參考環境類維持抽象策略引用與呼叫的結構，核對呼叫方新增策略時的改動範圍。
- 國外：[Refactoring.Guru：Strategy](https://refactoring.guru/design-patterns/strategy)：核對呼叫方提供具體策略、業務流程依賴共同介面的分工，以及小規模規則的取捨。
- 國外：[Harvard Kempner Institute：Software Design Principles](https://handbook.eng.kempnerinstitute.harvard.edu/s2_swe_for_research/software_design_principles.html)：借鑑把可替換函式當作策略傳入的 Python 寫法。

---

## [Q-7739] 策略模式與工廠模式有什麼區別，如何配合使用？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-7739
- **考點聚焦**：行為替換與物件建立。分別說明兩種模式的職責，用一個例項解釋組合與擴充套件。

## 核心回答

工廠模式負責按配置建立或取得物件，讓呼叫方只依賴產品介面。策略模式把同一個任務的多種做法封裝起來，讓主流程可以替換具體行為。

用大模型接入舉例，路由策略根據請求選本地輕量模型或託管推理模型。工廠拿到供應商和模型名，再裝配對應客戶端。新增一個服務商時，在工廠登記客戶端實現。新增一個按成本或任務型別選模型的規則時，增加路由策略。主流程仍然呼叫統一的模型介面。

## 兩者怎樣組合？

假設有“延遲優先”和“按任務選擇”兩種可替換的路由策略。下面的客戶端只回顯所選線路，方便驗證職責和呼叫關係。

```python
from dataclasses import dataclass


@dataclass
class LocalClient:
    model: str

    def invoke(self, prompt):
        return ("local", self.model, prompt)


@dataclass
class HostedClient:
    model: str

    def invoke(self, prompt):
        return ("hosted", self.model, prompt)


CLIENT_BUILDERS = {"local": LocalClient, "hosted": HostedClient}


def create_client(provider, model):
    try:
        build = CLIENT_BUILDERS[provider]
    except KeyError:
        raise ValueError(f"Unknown provider: {provider}") from None
    return build(model)


def prefer_low_latency(needs_reasoning):
    return "local", "small"


def route_by_task(needs_reasoning):
    if needs_reasoning:
        return "hosted", "reasoner"
    return "local", "small"


def answer(prompt, needs_reasoning, choose_route):
    provider, model = choose_route(needs_reasoning)
    client = create_client(provider, model)
    return client.invoke(prompt)
```

同一個需要推理的請求，傳入延遲優先策略會命中本地模型，傳入按任務選擇策略會命中託管推理模型。路由函式返回供應商和模型名，工廠按這兩個標識裝配客戶端。真實服務還可以由工廠負責注入憑據、超時和連線池，或者返回同配置下可複用的客戶端。

這裡按標識從構造器表取實現，屬於簡單工廠。經典 GoF 工廠方法通常把建立方法交給子類決定。另一種組合是讓工廠直接建立策略例項，主流程再透過共同介面執行策略。若只有兩個穩定分支、建立也很簡單，保留直接分支就夠了。

## 對應教程

- [《AI Agent 從零到一》第 11 章 3.2.5 節「使用 init_chat_model」](https://github.com/didilili/ai-agents-from-zero/blob/96e115d510c76cec7e22598fe6f0449e99b344fd/11-Model-I-O%E4%B8%8E%E6%A8%A1%E5%9E%8B%E6%8E%A5%E5%85%A5.md#L398-L416)：檢視不同模型透過統一入口初始化的實際示例。

## 參考資料

- 國內：[廖雪峰：工廠方法](https://liaoxuefeng.com/books/java/design-patterns/creational/factory-method/index.html)：用於核對呼叫方只依賴產品介面，工廠可以建立例項或返回快取例項。
- 國內：[JavaGuide：設計模式面試題總結](https://interview.javaguide.cn/system-design/design-pattern.html)：用於核對簡單工廠集中選擇產品，與經典工廠方法的實現邊界。
- 國內：[美團技術團隊：設計模式在外賣營銷業務中的實踐](https://tech.meituan.com/2020/03/19/Software-design-pattern-practice-in-marketing.html)：用於核對工廠建立策略物件、業務流程透過共同介面執行策略的組合方式。
- 國內：[小傅哥：重學 Java 設計模式 · 實戰策略模式](https://bugstack.cn/md/develop/design-pattern/2020-07-05-%E9%87%8D%E5%AD%A6%20Java%20%E8%AE%BE%E8%AE%A1%E6%A8%A1%E5%BC%8F%E3%80%8A%E5%AE%9E%E6%88%98%E7%AD%96%E7%95%A5%E6%A8%A1%E5%BC%8F%E3%80%8B.html)：參考把不同計算規則作為可替換實現傳入同一呼叫流程。
- 國外：[Refactoring.Guru：Strategy](https://refactoring.guru/design-patterns/strategy)：用於核對策略可由呼叫者傳入，函式也能作為可替換策略，以及穩定小分支的使用邊界。
- 國外：[LangChain：init_chat_model](https://reference.langchain.com/python/langchain/chat_models/base/init_chat_model)：參考統一介面按已選供應商和模型配置初始化具體客戶端。

---

## [Q-1129] 有哪些常見設計模式，優缺點、適用場景和專案使用情況如何？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1129
- **考點聚焦**：變化隔離與抽象成本。按建立/結構/行為歸類，選策略或介面卡舉真實變化點，比較擴充套件收益與額外抽象成本。

## 核心回答

設計模式是解決常見程式碼組織問題的經驗，核心是**把容易變化的部分隔離起來，讓依賴關係和擴充套件位置清楚**。常見模式可以按建立物件、組合物件、組織行為分為建立型、結構型和行為型。

比較常用的幾種如下：

- **工廠方法**：透過建立介面和具體建立者，隔離物件構造與使用方，適合需要擴充套件產品型別、構造過程有差異的場景。優點是呼叫方少依賴具體類；代價是建立者和產品型別可能增加。簡單工廠、登錄檔也是常見建立方案，但結構不完全等同於工廠方法。
- **策略**：把同一任務的不同演算法或規則封裝成可替換實現，例如不同使用者的優惠計算。優點是變化相互隔離、便於單獨測試；代價是需要明確策略選擇規則，型別過多時也會增加管理成本。
- **介面卡**：把外部介面轉換成業務需要的介面，例如統一不同供應商的引數、錯誤碼和返回值。優點是隔離外部差異；代價是多一層轉換，還必須處理兩邊語義並不完全一致的問題。
- **裝飾器**：在保持呼叫介面的基礎上，透過包裝物件組合附加能力，例如給同一傳送能力疊加日誌或指標。優點是能力可組合；代價是包裝順序、異常傳播和多層呼叫更難追蹤。
- **單例**：控制例項數量並提供統一訪問入口，適合確實需要共享的一份資源管理物件。優點是避免重複建立；代價是全域性依賴、測試隔離和共享可變狀態問題，單例本身不保證執行緒安全。

選擇時要同時說明收益和成本。只有少量穩定分支時，直接函式或條件判斷可能更清楚；模式的價值在於降低變化成本，而不是讓類越來越多。

## 工廠、策略和介面卡怎樣一起使用？

以“接入多種發券渠道”作為參考設計：業務主流程只依賴統一的發券能力；渠道選擇規則決定使用哪種策略；每種渠道的介面卡負責呼叫對應 SDK，並轉換成統一的業務結果。

新增渠道時，主要增加實現和註冊配置，主流程儘量不跟隨變化。工廠或登錄檔解決“怎樣取得合適物件”，策略解決“這次使用哪種行為”，介面卡解決“外部介面怎樣接入”。不能因為幾個類都實現同一個介面，就把這些意圖混成一種模式。

設計還需要處理未知渠道、重複註冊、初始化失敗和不同渠道的錯誤語義；這些不會因用了模式就自動消失。若實現被複用，也不能把本次請求的使用者、金額等可變狀態隨意儲存在共享例項欄位裡。

## 專案中的實際例子怎樣對應？

電商問數教程的客戶端管理層提供了一個具體例子：模組中建立 Embedding 客戶端管理器，應用啟動時顯式初始化，其他模組透過這一入口複用客戶端；`MySQL` 管理器則分別面向後設資料庫和教學數倉，持有各自的 Engine 與會話工廠，使用時再建立會話。

這裡讓資源建立和業務呼叫分開：Engine 與客戶端可以複用，會話狀態按使用範圍管理。模組級共享通常以單個應用程序為範圍，多程序部署時各程序仍可有自己的管理器；它與透過構造機制限制類例項數量的單例模式有所不同。

如果後續要支援多種 Embedding 服務，可以在當前集中管理的基礎上設計統一介面，由介面卡轉換各服務的引數和結果，再按模型能力、成本等條件選擇實現。這是從現有客戶端管理繼續擴充套件的一個方向。

## 常見追問

**介面卡和裝飾器都包裝物件，有什麼區別？** 介面卡解決介面或語義不相容，裝飾器側重在相容介面下增強能力。要看它解決的問題，而不是隻看有沒有一層包裝。

**策略是否消除了所有 if/else？** 選擇規則仍然需要存在，可能放在配置、登錄檔或選擇器中。改善的是業務主流程和具體規則之間的耦合，並不要求把所有判斷都隱藏起來。

**單例是不是整個系統唯一？** 必須說明範圍，例如應用程序、類載入器或容器。多個例項部署仍可能各有一份共享物件；跨程序協調需要另行設計。

## 對應教程

- [電商問數：MySQL、Embedding與日誌管理](https://didilili.github.io/ai-agents-from-zero/#/实战项目-电商问数/6-MySQL、Embedding与日志管理)：客戶端管理器和 Engine、Session 的生命週期部分，展示模組級複用、集中初始化及按使用範圍建立會話的實際組織方式。

## 參考資料

- 國內：[JavaGuide：Java IO設計模式總結](https://javaguide.cn/java/io/io-design-patterns.html)：裝飾器與介面卡的介面關係和組合方式，用於解釋兩種包裝結構各自解決的問題，以及為何支援疊加不等於介面轉換。
- 國內：[嘉凱、楊柳 / 美團：設計模式二三事](https://tech.meituan.com/2022/03/10/interesting-talk-about-design-patterns.html)：發券策略、渠道適配和共享策略例項的演進，用於說明模式如何隔離變化，以及選擇器和共享狀態仍需設計。
- 國內：[亮亮 / 美團：設計模式在外賣營銷業務中的實踐](https://tech.meituan.com/2020/03/19/Software-design-pattern-practice-in-marketing.html)：返獎規則中的工廠與策略職責，用於區分建立物件和替換業務規則，並把選型放回具體業務變化中。
- 國外：[Refactoring.Guru：Strategy](https://refactoring.guru/design-patterns/strategy)：意圖、適用性和優缺點部分，用於說明可替換行為的收益、選擇責任，以及穩定少量演算法不必增加型別體系。
- 國外：[Refactoring.Guru：Factory Method](https://refactoring.guru/design-patterns/factory-method)：建立者、產品介面與優缺點部分，用於準確解釋工廠方法的擴充套件點，並區分一般的集中建立程式碼與該模式的具體結構。

---

## [Q-18097] 深複製與淺複製有什麼區別？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-18097
- **考點聚焦**：物件複製與內部引用。用巢狀可變資料說明新建外層和遞迴複製的差異，明確共享引用、迴圈和外部資源的處理邊界。

## 核心回答

**淺複製複製外層結構，裡面的引用仍指向原來的物件。深複製還會複製約定需要獨立的內部物件。** 例如複製一份帶埠列表的配置，淺複製後給埠列表追加一項，原配置也會看到新增項。深複製了埠列表，兩份配置就可以各自修改。

## C++ 物件的成員怎麼複製？

C++ 隱式生成的複製建構函式按成員複製。成員是裸指標時，複製的是地址。成員是 `std::shared_ptr<T>` 時，兩個副本繼續共享同一個物件。成員是 `std::vector<int>` 時，複製容器也會複製裡面的整數。判斷複製之後會共享什麼，要看每個成員型別的複製語義。

```cpp
#include <iostream>
#include <memory>
#include <vector>

struct Profile {
    std::shared_ptr<std::vector<int>> ports;
};

int main() {
    Profile source{std::make_shared<std::vector<int>>(1, 80)};
    auto shallow = source;
    Profile deep{std::make_shared<std::vector<int>>(*source.ports)};

    shallow.ports->push_back(443);
    std::cout << source.ports->size() << ' '
              << shallow.ports->size() << ' '
              << deep.ports->size() << '\n';
}
```

輸出 `2 2 1`。如果類用裸指標擁有一塊記憶體，按成員複製會讓兩份物件都以為自己負責釋放同一個地址，最終可能重複釋放。埠列表本來就應隨配置獨立複製時，可以把成員直接設計成 `std::vector<int>`，讓容器處理複製和釋放。

## Python 的巢狀資料怎麼複製？

`b = a` 會讓兩個名字繫結到同一個物件。字典的 `.copy()` 會新建外層字典，共享裡面的值。`copy.deepcopy()` 會遞迴複製示例中的巢狀字典和列表。

```python
from copy import deepcopy

source = {"settings": {"ports": [80]}}
shallow = source.copy()
deep = deepcopy(source)

shallow["settings"]["ports"].append(443)
print(*(len(config["settings"]["ports"]) for config in (source, shallow, deep)))
```

輸出同樣是 `2 2 1`。遇到迴圈引用，`deepcopy()` 用 `memo` 表記住已遇到的物件。原圖裡兩條引用指向同一個可複製的內部物件時，複製後的兩條引用也可以指向同一個新物件，保留原來的共享關係。檔案和套接字等外部資源需要單獨決定怎樣處理，例如共享已有資源或讓呼叫者重新開啟。

## 對應教程

微調資料集清洗指令碼的 `clean_record()` 先深複製記錄，再改寫 `conversations` 中的文字，原始記錄仍可用於比較清洗效果。[微調資料集清洗指令碼](https://github.com/didilili/ai-agents-from-zero/blob/96e115d510c76cec7e22598fe6f0449e99b344fd/%E6%A1%88%E4%BE%8B%E4%B8%8E%E6%BA%90%E7%A0%81-4-%E5%BE%AE%E8%B0%83/prepare_keywords_dataset.py#L71)

## 參考資料

- 國內：[清華大學出版社《Visual C++ 物件導向程式設計教程與實驗（第 3 版）》樣章](https://www.tup.tsinghua.edu.cn/upload/books/yz/052586-02.pdf#page=19)：採用擁有記憶體的裸指標被複制後可能重複釋放的例子。
- 國內：[煙雨樓10：C++ 複製控制詳解](https://www.cnblogs.com/tech-grow-note/p/23038201/cpp-copy-control-notes)：參考值語義與零法則，用標準容器成員表達獨立複製。
- 國內：[Losyi：辜老師的 C++ 課堂筆記](https://www.cnblogs.com/losyi/articles/18423487)：採用成員型別各自決定如何複製的說明。
- 國內：[清華大學出版社《Python 自動化運維》樣章](https://www.tup.com.cn/upload/books/yz/081950-01.pdf#page=47)：借鑑巢狀可變資料的對照，演示兩種複製後追加埠的結果。
- 國外：[C++ 工作草案：Copy/move constructors](https://eel.is/c++draft/class.copy.ctor)：核對隱式複製建構函式按成員複製的規則。
- 國外：[Python 官方文件：Shallow and deep copy operations](https://docs.python.org/3/library/copy.html)：核對賦值與複製的區別、`memo` 處理迴圈和自定義複製的邊界。

---

## [Q-1329] 觀察者模式如何工作？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1329
- **考點聚焦**：事件訂閱與通知解耦。主題維護訂閱者，狀態/事件發生通知，觀察者獨立響應；非同步時補順序、失敗重試和取消訂閱。

## 核心回答

觀察者模式讓一個物件的變化通知多個依賴它的物件。被觀察的物件叫**主題**，它維護觀察者列表。觀察者註冊一個約定好的回撥，主題改完狀態後逐個呼叫，各個觀察者自行決定怎樣響應。新的觀察者可以直接註冊，原來傳送通知的程式碼無需隨之改動。

例如商品庫存從 0 增加到 5，商品頁可以更新庫存數字，到貨提醒也能判斷現在可以通知訂閱者。庫存物件只發出舊值和新值，頁面和提醒服務分別處理自己的事。觀察者退出頁面或結束訂閱時，應從列表中移除。

## 一個最小的 Python 示例

```python
class Stock:
    def __init__(self) -> None:
        self._quantity = 0
        self._observers = {}

    def subscribe(self, callback):
        self._observers[callback] = None

        def unsubscribe():
            self._observers.pop(callback, None)

        return unsubscribe

    def set_quantity(self, quantity: int) -> None:
        previous = self._quantity
        if quantity == previous:
            return
        self._quantity = quantity

        for callback in tuple(self._observers):
            callback(previous, quantity)


if __name__ == "__main__":
    stock = Stock()

    def update_page(previous, current):
        print(f"库存更新为 {current}")

    def send_restock_alert(previous, current):
        if previous == 0 and current > 0:
            print("发送到货提醒")

    stock.subscribe(update_page)
    stop_alert = stock.subscribe(send_restock_alert)
    stock.set_quantity(5)
    stop_alert()
    stock.set_quantity(0)
    stock.set_quantity(3)
```

第一次補貨時會同時更新頁面併傳送提醒。取消提醒訂閱後，再次補貨時只更新頁面。例子在單執行緒內同步通知，遍歷的是本次看到的訂閱列表快照。回撥內登出自己會影響下一次通知，當前這一輪的遍歷繼續執行。

## 什麼時候需要改動通知方式？

同步呼叫簡單，但一個回撥很慢時，後面的回撥和修改庫存的呼叫方也得等。還需要明確某個回撥丟擲異常後的處理方式。上面的程式碼會把異常傳回撥用方，當輪剩餘通知隨之中斷。如果要隔離耗時或失敗，可以先明確通知能否延遲或丟失，再考慮獨立執行、佇列和重試。

如果追問與釋出訂閱的區別，可以畫出誰儲存訂閱關係。這個例子由庫存物件直接持有回撥。引入事件匯流排或訊息代理的釋出訂閱中，釋出方按主題傳送，訂閱關係由中間層管理。

## 參考資料

- 國內：[美團技術團隊：設計模式二三事](https://tech.meituan.com/2022/03/10/interesting-talk-about-design-patterns.html)：參考任務完成通知的拆分方式，用主題統一發出變化，由各觀察者執行自己的動作。
- 國內：[南京大學：設計模式 · 行為型模式（二）](https://cs.nju.edu.cn/rl/people/huoj/JingHuo/13_Design_Patterns_2019_Behavioral_2.pdf#page=55)：用於核對目標、觀察者和註冊、登出、通知三個職責。
- 國內：[菜鳥教程：Python 觀察者模式](https://www.runoob.com/python-design-pattern/python-observer.html)：用於核對觀察者登出後下一次通知的可觀察行為。
- 國內：[卡碼筆記：觀察者模式](https://notes.kamacoder.com/java/observer-pattern.html)：用於核對主題向觀察者傳入通知內容，以及回撥由主題逐個呼叫的流程。
- 國外：[Refactoring.Guru：Observer](https://refactoring.guru/design-patterns/observer)：用於核對主題持有訂閱列表、逐一呼叫同一通知介面的結構。
- 國外：[Microsoft Learn：Observer design pattern best practices](https://learn.microsoft.com/en-us/dotnet/standard/events/observer-design-pattern-best-practices)：用於核對回撥內可能發生登出，以及通知異常需要明確處理策略。

---

## [Q-0401] 如何理解 DDD？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0401
- **考點聚焦**：領域模型與一致性邊界。DDD 用領域語言建模業務，按限界上下文劃清模型與責任，聚合維護一致性邊界；不是簡單按表拆服務。

## 核心回答

**DDD 是讓軟體設計圍繞業務概念、規則與邊界展開的方法。** 團隊與領域專家用統一語言說清楚業務物件、動作和結果，並把這些詞用進溝通、設計和程式碼。遇到同一個詞在兩處有不同含義時，先劃清各自的限界上下文，再決定如何互動。進入上下文內部，用領域模型表達實際規則，例如訂單能在什麼狀態改價，以及修改訂單項時怎樣維護總價。

我會把 DDD 的兩個層次分開回答。**戰略設計**確定問題域、重點投入的業務能力、模型在何處成立，以及上下文之間怎樣協作。**戰術設計**再用實體、值物件、聚合等手段把規則落實到程式碼。限界上下文可以為服務劃分提供依據，也可以先在同一個應用內做成邊界明確的模組。

## 用訂單與履約解釋兩個邊界

**限界上下文回答「這個概念在哪套業務規則裡成立」。** 訂單側關心成交商品、價格和支付狀態，履約側關心要交付的東西及交付進度。兩個模型可以共享訂單號和明確的事件含義，各自保留本場景需要的欄位及動作。美團公開的大眾點評交易系統案例，就將訂單、支付單、履約單等建成獨立聚合，在發生狀態變化時透過領域事件協作。

**聚合回答「哪些資料和規則需要一起保持正確」。** 例如在一個簡化訂單模型中，訂單有持續變化的狀態和獨立標識，可以作為聚合根。金額可以表達為幣種和數額組成的值物件。若業務規定「付款後不可改價」以及「總價必須等於各訂單項金額之和」，外部用例就應透過訂單根執行業務操作，由它統一校驗狀態並更新金額，避免直接改訂單項而漏改總價。

| 給模型的輸入                                       | 模型應有的結果                                           |
| -------------------------------------------------- | -------------------------------------------------------- |
| 待付款訂單的同一訂單項從 1 件改為 2 件，單價 30 元 | 若其餘規則滿足，接受修改並重新計算該項和訂單金額         |
| 已付款訂單嘗試執行相同改價操作                     | 拒絕操作，已有訂單項與總價保持一致                       |
| 支付狀態變化後需要開始履約                         | 用約定的事件或介面傳達業務事實，由履約模組推進自己的狀態 |

DDD 的價值體現在業務規則是否能在對應的模組中讀懂、測試和修改。比如新增一種優惠規則時，應能定位到擁有該規則的業務模型，並檢驗它對報價或結算的影響。規則很簡單的維護頁面，可以用更直接的 CRUD 實現。

## 參考資料

- 國內：[美團技術團隊：DDD 在大眾點評交易系統演進中的應用](https://tech.meituan.com/2024/05/09/DDD-Practice-Trading-System.html)：參考訂單、支付單和履約單的實際聚合邊界及領域事件協作。
- 國內：[美團技術團隊：領域驅動設計在網際網路業務開發中的實踐](https://tech.meituan.com/2017/12/22/ddd-in-practice.html)：參考從領域術語及行為推導上下文邊界的過程。
- 國內：[阿里雲開發者社群：DDD 領域驅動設計從戰略設計到戰術實現與落地實踐全指南](https://developer.aliyun.com/article/1436383)：參考上下文之間的對映、實體標識與值物件職責。
- 國內：[騰訊雲開發者社群：領域驅動設計與微服務](https://developer.cloud.tencent.com/article/2242692)：參考同一業務名詞在銷售與運輸場景中的不同含義。
- 國外：[Martin Fowler：Bounded Context](https://martinfowler.com/bliki/BoundedContext.html)：核對將同一大系統裡的不同模型放在各自適用邊界內的理由。
- 國外：[Martin Fowler：DDD Aggregate](https://martinfowler.com/bliki/DDD_Aggregate.html)：核對聚合根怎樣保護訂單及訂單項組成的業務單元。
- 國外：[Microsoft Azure Architecture Center：Use Domain Analysis to Model Microservices](https://learn.microsoft.com/en-us/azure/architecture/microservices/model/domain-analysis)：參考業務分析、統一語言、上下文和服務識別的關係。

