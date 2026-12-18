---
title: "軟體工程基礎｜Java、Spring 與 JVM"
category: "software"
topic: "Java、Spring 與 JVM"
questionCount: 61
source: "https://github.com/didilili/mianstack"
---

# 軟體工程基礎｜Java、Spring 與 JVM

本原件完整彙整面棧 MianStack「**軟體工程基礎 → Java、Spring 與 JVM**」專題下全部 **61 篇已作答精華題解**（繁體中文版）。

---

## [Q-3982] Spring 如何處理迴圈依賴，哪些迴圈依賴無法解決？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：優先準備
- **原文連結**：https://mianstack.com/question/q-3982
- **考點聚焦**：提前引用與迴圈依賴限制。允許迴圈時部分單例屬性注入可借提前引用和三級快取解決；構造器迴圈等無法靠此處理，Boot配置與代理會改變可用條件，不能預設都自動修。

## 核心回答

**在容器允許迴圈引用時，Spring 可以用早期引用解決部分單例的屬性注入環。** 以 A 和 B 互相依賴為例，A 先完成例項化。Spring 暫存一個可提供 A 早期引用的工廠，再去裝配 B。B 回頭需要 A 時，可以先拿到這個引用。B 建立完成後，A 再完成裝配和初始化。

能否解決，取決於回頭找 A 時，A 的例項和可用引用是否已經存在。雙方都透過構造器直接索取對方時，通常連第一個例項都還沒構造出來。原型 Bean 的建立也不走這套單例早期引用快取。即使單例環有提前暴露的機會，還要看代理能否保持一致，以及容器是否允許迴圈引用。Spring Boot 從 2.6 起預設禁止這些迴圈引用。

## 三個快取怎樣配合？

| 快取                    | 什麼時候用                                                   |
| ----------------------- | ------------------------------------------------------------ |
| `singletonObjects`      | 儲存已經完成建立、可以正常提供給呼叫方的單例                 |
| `earlySingletonObjects` | 儲存已經生成的早期引用。迴圈鏈再次索取同一 Bean 時可以複用它 |
| `singletonFactories`    | 儲存生成早期引用的工廠。只有真的需要早期引用時才呼叫         |

假設 A、B 都透過 Setter 裝配。Spring 先例項化 A，將其早期引用工廠放入第三層，再建立 B。B 裝配 A 時，A 在第一層、第二層都還沒有對應條目，於是呼叫第三層工廠，生成引用後暫存到第二層。B 完成建立後可以給 A 使用。A 完成初始化時，容器檢查是否應沿用已交給 B 的早期引用，並將最終單例正式釋出，清理其早期條目。

圖中 A 的建立先暫停，等 B 注入 A 的早期引用並建立完成後，A 才繼續。這個順序要求容器允許迴圈引用，並且 A、B 都是示例中的 Setter 注入單例。

```mermaid
sequenceDiagram
    accTitle: Spring 通过早期引用处理单例属性注入环
    participant A as 创建 A
    participant Cache as 单例缓存
    participant B as 创建 B
    A->>Cache: A 实例化后登记第 3 层工厂
    A->>B: 装配时需要 B
    B->>Cache: 装配时反查 A
    Cache-->>B: 调用第 3 层工厂，保存并返回第 2 层早期引用
    B-->>A: B 初始化完成，供 A 注入
    A->>Cache: A 初始化完成，发布到第 1 层
```

這裡最容易誤解的是第三層。工廠可能返回原始物件，也可能經後處理器返回早期代理。把這個工作延遲到有人需要時，可以避免沒有迴圈的 Bean 都提前生成代理。

## 哪些環會失敗？

- **構造階段互相等待。** A 的構造器需要 B，B 的構造器又需要 A，這時 A 尚未完成例項化。若一邊用構造器、一邊用 Setter，結果依賴實際建立路徑。應檢查哪一邊先進入、回查時有沒有可暴露的單例引用。
- **原型例項形成直接建立環。** 原型 Bean 每次請求通常新建例項，無法依賴單例快取返回正在建立的那一個。直接的原型建立環需要從依賴結構上拆開。
- **早期引用不能充當最終引用。** 例如依賴方已經拿到原始物件，它後來卻被後處理器包裝成另一個代理。在預設不允許這種原始注入的情況下，容器會拒絕繼續。構造未完成、早期引用可取和業務物件可安全呼叫也是不同階段。
- **容器禁止迴圈引用。** Spring Boot 2.6 開始預設禁止。允許迴圈的配置只能恢復部分可處理的路徑，對構造環等情況仍無效。

## 常見追問

**專案遇到迴圈報錯怎麼改？** 先從異常的依賴鏈定位兩條相反的邊，然後把確實需要對方的業務放到一個上層協調器，或把兩邊共同使用的能力抽成第三個元件。例如訂單服務和庫存服務不互相持有，由下單流程協調呼叫兩者。確實需要延後解析的可選依賴，可以評估 `ObjectProvider` 等方案，同時確保初始化階段沒有立即取回同一個依賴。

## 參考資料

- 國內：[JavaGuide：Spring 常見知識與面試題](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/system-design/framework/spring/spring-knowledge-and-questions-summary.md)：參考迴圈依賴小節中三個快取的職責和 A、B 裝配過程。
- 國內：[魚皮程式設計導航：Spring 如何解決迴圈依賴？](https://github.com/liyupi/codefather/blob/24587506abdee3f4257a873fed8e18163d925670/%E9%AB%98%E9%A2%91%E9%9D%A2%E8%AF%95%E9%A2%98/26%20%E5%B1%8A%E6%98%A5%E6%8B%9B%20Java%20%E7%83%AD%E9%A2%98/Spring%20%E5%A6%82%E4%BD%95%E8%A7%A3%E5%86%B3%E5%BE%AA%E7%8E%AF%E4%BE%9D%E8%B5%96%EF%BC%9F.md)：採用構造器與 Setter 混合的對照，用於說明早期引用能否獲得取決於建立路徑。
- 國內：[Ethan：Spring 迴圈依賴工程實踐](https://dev.roydon.fun/posts/spring-circular-dependency-three-level-cache.html)：使用關於早期代理與最終身份的分析，解釋原物件注入和切面一致性風險。
- 國內：[騰訊雲開發者社群：Spring Bean 解決迴圈依賴](https://developer.cloud.tencent.com/article/2378365)：參考正在建立的單例怎樣從工廠生成早期引用並儲存供後續複用。
- 國外：[Spring Framework：Dependency Injection](https://docs.spring.io/spring-framework/reference/core/beans/dependencies/factory-collaborators.html)：核對構造器迴圈錯誤及 Setter 注入時物件可能未完全初始化的限制。
- 國外：[Spring Framework 6.2.0：DefaultSingletonBeanRegistry](https://github.com/spring-projects/spring-framework/blob/v6.2.0/spring-beans/src/main/java/org/springframework/beans/factory/support/DefaultSingletonBeanRegistry.java)：核對三個容器的查詢次序和單例釋出時的快取清理。
- 國外：[Spring Boot 2.6 Release Notes](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-2.6-Release-Notes#circular-references-prohibited-by-default)：用於區分 Spring Framework 的能力與 Spring Boot 的預設配置。

---

## [Q-9510] Spring Bean 預設為什麼是單例，怎樣選擇作用域並保證併發安全？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-9510
- **考點聚焦**：例項共享與請求狀態。解釋容器作用域和預設共享例項的收益，區分無狀態服務與可變請求資料，說明多執行緒訪問的風險及規避方法。

## 核心回答

Spring 的預設作用域是 `singleton`，**同一個容器中的同一份 Bean 定義複用一個例項**。無狀態的 Controller、Service 和 DAO 可以讓每個請求呼叫同一個物件，省掉反覆建立、注入和初始化的開銷。同一個類可以註冊為兩份不同的 Bean 定義，分別得到兩個例項。

**作用域決定哪些呼叫共用物件，執行緒安全取決於這些呼叫怎樣訪問狀態。** 例如訂單服務把當前訂單號放在例項欄位裡，請求 A 還沒處理完，請求 B 就可能覆蓋它。只在一次呼叫中使用的資料放在引數和區域性變數裡。需要由 Spring 管理、每次使用都應獨立的物件用 `prototype`。需要在一次 HTTP 請求的多個元件之間共享的物件，可以用 `request`。確實要在多個請求之間共享的可變資料，則按業務約束做併發控制。

## 怎樣選擇作用域？

| 資料或元件                                         | 做法                                                                                   | 要注意什麼                                                                                         |
| -------------------------------------------------- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 無狀態業務服務、可安全共享的連線池或客戶端         | 保持 `singleton`                                                                       | `final` 只能固定引用。引用指向的物件和服務使用的依賴也要能安全地併發訪問                           |
| 每次任務都有一份可變資料                           | 普通物件在方法中建立。有容器注入需求時，用 `prototype`，在每次任務開始時向容器獲取     | 將例項儲存在區域性變數。同一個例項如果又被多個執行緒共享，仍可能競爭。持有資源時由使用方負責銷燬       |
| 請求內共享的審計上下文                             | Servlet Web 應用使用 `@RequestScope`，向長生命週期的服務提供作用域代理或按需獲取的入口 | 同一個請求內複用。非同步切到其他執行緒時，應顯式傳遞需要的資料，請求上下文不會自動跟著任意執行緒切換傳播 |
| 同一會話的偏好、整站 Web 配置或 WebSocket 會話狀態 | 分別考慮 `session`、`application`、`websocket`                                         | `application` 對應 `ServletContext`。同一會話可能同時收到兩個請求，共享狀態仍需保護                |

一個計數可以用 `AtomicLong`。多個欄位必須一起校驗和更新時，應給整個操作加鎖，或把不變數交給資料庫事務等機制維護。即使給“設定當前訂單”操作加鎖，B 也可能在 A 寫完後、下一步讀取前插入。這個訂單號的歸屬仍然是單次請求。

## 原型 Bean 直接注入單例，兩個請求會用不同例項嗎？

直接構造器注入時，Spring 在建立單例服務時解析一次原型依賴。服務隨後一直持有那一個物件。注入 `ObjectProvider<Work>` 則可以在每次任務開始時呼叫一次 `getObject()`，這時容器才按目標 Bean 的作用域解析。目標是 `prototype` 就得到新物件，目標是 `singleton` 則仍然複用。

下面用兩個執行緒模擬同時進入同一個服務的請求。兩組呼叫都固定為 A 先寫、B 再寫、A 最後讀，方便復現欄位覆蓋。把程式碼儲存為 `BeanScopeDemo.java`，用 JDK 21 和 Spring Framework 6.2 的 `spring-context` 及其依賴編譯執行。

```java
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Scope;

public class BeanScopeDemo {
    static class Work {
        String order;
    }

    record OrderService(Work direct, ObjectProvider<Work> provider) {
        String handle(boolean fresh, String order,
                      CountDownLatch aWritten, CountDownLatch bWritten) throws Exception {
            Work work = fresh ? provider.getObject() : direct;
            if (order.equals("A")) {
                work.order = order;
                aWritten.countDown();
                await(bWritten);
            } else {
                await(aWritten);
                work.order = order;
                bWritten.countDown();
            }
            return work.order;
        }
    }

    @Configuration(proxyBeanMethods = false)
    static class Config {
        @Bean @Scope("prototype")
        Work work() { return new Work(); }

        @Bean
        OrderService orderService(Work work, ObjectProvider<Work> provider) {
            return new OrderService(work, provider);
        }
    }

    static void await(CountDownLatch latch) throws Exception {
        if (!latch.await(5, TimeUnit.SECONDS)) {
            throw new IllegalStateException("request timed out");
        }
    }

    static void run(OrderService service, boolean fresh) throws Exception {
        var aWritten = new CountDownLatch(1);
        var bWritten = new CountDownLatch(1);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var a = pool.submit(() -> service.handle(fresh, "A", aWritten, bWritten));
            var b = pool.submit(() -> service.handle(fresh, "B", aWritten, bWritten));
            System.out.printf("%s => A reads %s, B reads %s%n",
                fresh ? "provider" : "direct", a.get(), b.get());
        }
    }

    public static void main(String[] args) throws Exception {
        try (var context = new AnnotationConfigApplicationContext(Config.class)) {
            var service = context.getBean(OrderService.class);
            System.out.println("same service: " + (service == context.getBean(OrderService.class)));
            run(service, false);
            run(service, true);
        }
    }
}
```

```text
same service: true
direct => A reads B, B reads B
provider => A reads A, B reads B
```

這裡的閂鎖把讀寫排成了確定的順序。錯誤來自兩個請求持有同一份工作資料，即使讀寫可見、順序確定，A 仍然可能讀錯訂單。對於這麼簡單的資料，直接用引數和區域性物件就能隔離。按需獲取原型適合工作物件本身還有其他容器依賴的場景。

## 參考資料

- 國內：[JavaGuide：Spring 常見知識點與面試題](https://raw.githubusercontent.com/Snailclimb/JavaGuide/main/docs/system-design/framework/spring/spring-knowledge-and-questions-summary.md)：正文采用無狀態服務的預設選擇，以及原型例項重新共享後仍有競爭的邊界。
- 國內：[adaandy：@Scope("prototype") 的正確用法](https://www.cnblogs.com/heyanan/p/12054840.html)：正文采用單例接收可變業務資料、直接注入或按次取得服務的對照。
- 國內：[夏爾_717：Spring Bean 作用域與併發安全](https://www.cnblogs.com/ciel717/p/16190707.html)：正文采用縮短外層 Bean 生命週期仍可能共享其他依賴的例子，以及單例持有原型例項的驗證思路。
- 國內：[守株閣：深入 Spring 10，作用域、物件身份與銷燬責任](https://magicliang.github.io/2026/10/02/%E6%B7%B1%E5%85%A5-Spring-10-%E4%BD%9C%E7%94%A8%E5%9F%9F%E5%AF%B9%E8%B1%A1%E8%BA%AB%E4%BB%BD%E4%B8%8E%E9%94%80%E6%AF%81%E8%B4%A3%E4%BB%BB/)：正文采用按需獲取時仍遵守目標作用域，以及原型物件的銷燬由呼叫方負責。
- 國外：[Spring Framework 6.2：Bean Scopes](https://raw.githubusercontent.com/spring-projects/spring-framework/v6.2.19/framework-docs/modules/ROOT/pages/core/beans/factory-scopes.adoc)：核對單例的容器和定義邊界、六種作用域、作用域代理以及原型依賴何時解析。
- 國外：[Spring Framework 6.2：ObjectProvider API](https://docs.spring.io/spring-framework/docs/6.2.x/javadoc-api/org/springframework/beans/factory/ObjectProvider.html)：正文采用 `getObject()` 透過所屬 BeanFactory 按需解析目標的語義。
- 國外：[Oracle Java SE 21 語言規範：Threads and Locks](https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.4.1)：核對例項欄位、區域性變數和區域性引用指向的共享物件之間的區別。

---

## [Q-2874] Spring IoC 容器如何啟動？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2874
- **考點聚焦**：定義載入、擴充套件與例項生命週期。容器讀取配置與Bean定義，執行工廠擴充套件，再例項化、注入和初始化Bean；後處理器可包裝代理，最後釋出容器就緒事件。

## 核心回答

**Spring IoC 容器以 `ApplicationContext.refresh()` 為主線。它先收集並完善 Bean 的定義，準備好作用於例項的後處理器，再建立剩餘的非懶載入單例，最後釋出 `ContextRefreshedEvent`。**

以 Spring Framework 6.2 的 `AnnotationConfigApplicationContext` 為例：

1. **註冊配置，準備工廠。** `register(AppConfig.class)` 把配置類本身註冊為 `BeanDefinition`，定義描述類或工廠方法、作用域和依賴等資訊。`refresh()` 準備環境、校驗必需屬性並配置底層 `BeanFactory`。
2. **處理和補充定義。** `invokeBeanFactoryPostProcessors` 先給登錄檔後處理器補充定義的機會。這裡的 `ConfigurationClassPostProcessor` 會解析 `@Configuration` 及其中的 `@ComponentScan`、`@Import`、`@Bean` 等配置。工廠後處理器 `BeanFactoryPostProcessor` 還能調整定義，例如修改屬性值。
3. **註冊例項後處理器。** `registerBeanPostProcessors` 建立並安裝 `BeanPostProcessor` 例項。這些處理器參與後續 Bean 的建立流程，例如在初始化前後執行回撥，或用代理包裝物件。隨後容器準備事件廣播器等基礎設施並註冊監聽器。
4. **建立單例，完成重新整理。** `finishBeanFactoryInitialization` 觸發剩餘非懶載入單例的預例項化。容器會建立物件、注入依賴並完成初始化，後處理器在相應階段介入。`finishRefresh` 呼叫生命週期處理器併發布 `ContextRefreshedEvent`。

記這兩個擴充套件點時，可以問要改什麼。改**建立物件所用的定義**用工廠後處理器，改**已經建立出來的物件**用例項後處理器。在工廠後處理器裡呼叫 `getBean()` 可能提前建立業務物件，使該物件錯過尚未註冊的處理器，例如負責生成代理的處理器。

## 用日誌觀察重新整理順序

示例使用 Spring Framework 6.2.19 的 `org.springframework:spring-context` 及其傳遞依賴。工廠後處理器修改 `message` 的屬性定義，例項後處理器在初始化前看到注入後的值。

```java
import org.springframework.beans.factory.config.BeanFactoryPostProcessor;
import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Lazy;
import org.springframework.context.event.ContextRefreshedEvent;

public class RefreshDemo {
    public static void main(String[] args) {
        try (var context = new AnnotationConfigApplicationContext()) {
            context.register(Config.class);
            context.addApplicationListener(event -> {
                if (event instanceof ContextRefreshedEvent) {
                    System.out.println("refreshed");
                }
            });
            context.refresh();
            System.out.println("refresh returned");
            context.getBean("lazyMessage");
        }
    }

    @Configuration(proxyBeanMethods = false)
    static class Config {
        @Bean
        static BeanFactoryPostProcessor customizeDefinition() {
            return factory -> {
                factory.getBeanDefinition("message")
                        .getPropertyValues().add("text", "configured");
                System.out.println("definition changed");
            };
        }

        @Bean
        static BeanPostProcessor inspectInstance() {
            return new BeanPostProcessor() {
                @Override
                public Object postProcessBeforeInitialization(Object bean, String name) {
                    if (bean instanceof Message message) {
                        System.out.println("before init: " + message.text);
                    }
                    return bean;
                }
            };
        }

        @Bean
        Message message() {
            System.out.println("create message");
            return new Message();
        }

        @Bean
        @Lazy
        String lazyMessage() {
            System.out.println("create lazy message");
            return "later";
        }
    }

    public static class Message {
        private String text;

        public void setText(String text) {
            this.text = text;
        }
    }
}
```

執行輸出如下。

```text
definition changed
create message
before init: configured
refreshed
refresh returned
create lazy message
```

示例中的懶載入 Bean 第一次被請求時才建立。如果一個非懶載入單例在啟動時直接依賴它，容器仍可能在重新整理階段提前建立它。`ContextRefreshedEvent` 表示這個 Spring 上下文完成了本輪重新整理。

## 參考資料

- 國內：[浪子敗天：Spring 零配置原始碼解析](https://www.cnblogs.com/kuange/articles/17005946.html)：正文采用登錄檔後處理器委託配置類解析，以及識別配置類後處理 `@Import` 的流程。
- 國內：[守株閣：refresh 如何組織容器啟動](https://magicliang.github.io/2026/10/02/%E6%B7%B1%E5%85%A5-Spring-03-refresh%E5%A6%82%E4%BD%95%E7%BB%84%E7%BB%87%E5%AE%B9%E5%99%A8%E5%90%AF%E5%8A%A8/)：正文采用定義與例項的處理時點，以及用事件和日誌核對它們的順序。
- 國內：[清華大學出版社：貫穿設計模式](https://www.tup.tsinghua.edu.cn/upload/books/yz/100529-01.pdf#page=16)：正文采用書中 `refresh()` 對擴充套件點、事件基礎設施與單例建立順序的原始碼導讀。
- 國內：[廖雪峰：實現 BeanPostProcessor](https://liaoxuefeng.com/books/summerframework/ioc/bean-post-processor/index.html)：正文采用例項後處理器可觀察或替換 Bean 例項的用法。
- 國外：[Spring Framework 6.2.19：AbstractApplicationContext 原始碼](https://raw.githubusercontent.com/spring-projects/spring-framework/v6.2.19/spring-context/src/main/java/org/springframework/context/support/AbstractApplicationContext.java)：正文采用 `refresh`、`finishBeanFactoryInitialization` 與 `finishRefresh` 的呼叫次序。
- 國外：[Spring Framework 6.2.19：容器擴充套件點](https://raw.githubusercontent.com/spring-projects/spring-framework/v6.2.19/framework-docs/modules/ROOT/pages/core/beans/factory-extension.adoc)：正文采用兩種後處理器的作用範圍、提前例項化風險，以及 `static @Bean` 的宣告示例。
- 國外：[Spring Framework 6.2.19：懶初始化](https://raw.githubusercontent.com/spring-projects/spring-framework/v6.2.19/framework-docs/modules/ROOT/pages/core/beans/dependencies/factory-lazy-init.adoc)：正文采用非懶單例直接依賴懶載入 Bean 時的建立邊界。

---

## [Q-1004] Spring Boot 的啟動過程是什麼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1004
- **考點聚焦**：容器重新整理與服務就緒。準備環境與引數，建立重新整理 ApplicationContext，發現自動配置/Bean 並啟動嵌入伺服器，執行 runners 後就緒。

## 核心回答

常見的 Web 應用從 `main` 呼叫 `SpringApplication.run` 開始。Boot **先準備配置和環境，再建立並重新整理 Spring 容器，最後執行啟動任務併發布就緒狀態**。嵌入式 Web 伺服器會在重新整理期間啟動。資料庫連線檢查或快取預熱等 `Runner` 任務，可以在容器重新整理後、Boot 宣佈就緒前執行。

| 階段         | 主要動作                                                                                                           | 可以觀察到的事件                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| 準備環境     | 確定應用型別，準備命令列引數、配置檔案、環境變數、Profile 等                                                       | `ApplicationStartingEvent`、`ApplicationEnvironmentPreparedEvent`                                   |
| 準備上下文   | 建立對應型別的 `ApplicationContext`，設定環境，執行初始化器並登記啟動類等配置源                                    | `ApplicationContextInitializedEvent`、`ApplicationPreparedEvent`                                    |
| 重新整理上下文   | 解析配置、元件掃描和條件自動配置，註冊 Bean 定義、建立非懶載入的單例。Web 應用還會在這一階段建立並啟動嵌入式伺服器 | Web 專案的 `WebServerInitializedEvent`，以及重新整理之後的 `ApplicationStartedEvent`                    |
| 完成啟動任務 | 呼叫 `ApplicationRunner` 和 `CommandLineRunner`，完成後釋出應用就緒事件，再發布接受流量狀態                        | `ApplicationReadyEvent`，隨後是包含 `ReadinessState.ACCEPTING_TRAFFIC` 的 `AvailabilityChangeEvent` |

舉個例子，日誌顯示 Tomcat 已啟動，快取預熱的 Runner 仍可能在執行。應用可以使用 Actuator 暴露 readiness 探針，並由部署平臺根據探針決定何時轉入流量。已經開啟監聽埠的應用可能直接收到請求，流量是否放行還取決於部署平臺或閘道器。

## 用事件日誌驗證先後順序

把這個類放在含 `spring-boot-starter-web` 的 Spring Boot 3.5 專案中執行。監聽器在 `run` 之前註冊，才能收到上下文建立前的事件。這段程式碼只監聽本機的隨機埠，列印後關閉應用。

```java
package example.bootprobe;

import java.util.Map;
import java.util.Set;

import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.Banner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.availability.AvailabilityChangeEvent;
import org.springframework.boot.availability.ReadinessState;
import org.springframework.context.ApplicationEvent;
import org.springframework.context.ApplicationListener;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
public class StartupDemo {
    private static final Set<String> EVENTS = Set.of(
        "ApplicationStartingEvent", "ApplicationEnvironmentPreparedEvent",
        "ApplicationPreparedEvent", "ServletWebServerInitializedEvent",
        "ApplicationStartedEvent", "ApplicationReadyEvent"
    );

    public static void main(String[] args) {
        SpringApplication app = new SpringApplication(StartupDemo.class);
        app.setBannerMode(Banner.Mode.OFF);
        app.setDefaultProperties(Map.of(
            "server.address", "127.0.0.1",
            "server.port", "0",
            "logging.level.root", "ERROR"
        ));
        app.addListeners((ApplicationListener<ApplicationEvent>) event -> {
            String name = event.getClass().getSimpleName();
            if (EVENTS.contains(name)) {
                System.out.println(name);
            }
            if (event instanceof AvailabilityChangeEvent<?> change
                    && change.getState() == ReadinessState.ACCEPTING_TRAFFIC) {
                System.out.println(change.getState());
            }
        });
        app.run(args).close();
    }

    @Bean
    ApplicationRunner warmUp() {
        return args -> System.out.println("ApplicationRunner");
    }
}
```

```text
ApplicationStartingEvent
ApplicationEnvironmentPreparedEvent
ApplicationPreparedEvent
ServletWebServerInitializedEvent
ApplicationStartedEvent
ApplicationRunner
ApplicationReadyEvent
ACCEPTING_TRAFFIC
```

## 參考資料

- 國內：[芋道原始碼：一文看懂 Spring Boot 啟動流程](https://www.iocoder.cn/Fight/Article-read-SpringBoot-start-the-process/)：採用環境、上下文建立、上下文準備與重新整理的主要步驟。
- 國內：[月圓吖：SpringApplication 啟動類的啟動過程](https://www.cnblogs.com/lifullmoon/p/14957434.html)：採用 Servlet 應用上下文在重新整理期間建立嵌入式伺服器的原始碼解讀。
- 國內：[chen_hao：Spring Boot 啟動流程原始碼分析](https://www.cnblogs.com/java-chen-hao/p/11829344.html)：採用早期事件由啟動監聽器廣播、上下文就緒後可由容器釋出事件的對照。
- 國內：[阿里雲開發者社群：Spring Boot 啟動流程各階段擴充套件點](https://developer.aliyun.com/article/1669547)：採用 Started、Runner 與 Ready 的時序及存活、就緒狀態之分。
- 國外：[Spring Boot 3.5 參考文件：Application Events and Listeners](https://docs.spring.io/spring-boot/3.5/reference/features/spring-application.html#features.spring-application.application-events-and-listeners)：核對事件順序、早期監聽註冊和應用接收流量的狀態。
- 國外：[Spring Boot 3.5.0 原始碼：SpringApplication](https://github.com/spring-projects/spring-boot/blob/v3.5.0/spring-boot-project/spring-boot/src/main/java/org/springframework/boot/SpringApplication.java)：核對實測版本中準備環境、重新整理、執行 Runner 和發出 Ready 的呼叫次序。

---

## [Q-8800] Java 泛型擦除是什麼，會帶來哪些限制與影響？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-8800
- **考點聚焦**：編譯期型別與執行時表示。說明擦除後的位元組碼行為，結合反射、過載和型別檢查分析限制。

## 核心回答

**Java 編譯器先用泛型做型別檢查，再把引數化型別擦除成執行時使用的型別。** 比如 `List<String>` 在 JVM 的欄位或方法描述符裡是 `List`。型別變數取最左上界的擦除，沒寫上界時就是 `Object`。遇到從 `List<String>` 讀出元素這種情況，編譯器會在需要的地方補上到 `String` 的轉換。

它讓不同型別實參共用同一個執行時類，也支援和舊程式碼互操作。執行時無法從普通列表物件檢查它最初是按 `List<String>` 還是 `List<Integer>` 建立的，方法也無法只靠這兩個引數型別形成過載。類檔案仍可在 `Signature` 屬性裡保留宣告中的泛型資訊，反射可以讀取這些宣告。

## 位元組碼和反射分別能看到什麼？

把下面的程式儲存為 `ErasureDemo.java`，編譯後執行。

```java
import java.util.ArrayList;
import java.util.List;

public class ErasureDemo {
    private final List<String> names = List.of("Ada");

    String firstName() {
        return names.get(0);
    }

    interface Slot<T> {
        void put(T value);
    }

    static final class TextSlot implements Slot<String> {
        @Override
        public void put(String value) {
            System.out.println("saved " + value);
        }
    }

    public static void main(String[] args) throws NoSuchFieldException {
        var example = new ErasureDemo();
        System.out.println(example.firstName());

        var namesField = ErasureDemo.class.getDeclaredField("names");
        System.out.println(namesField.getType().getTypeName());
        System.out.println(namesField.getGenericType().getTypeName());

        var names = new ArrayList<String>();
        var numbers = new ArrayList<Integer>();
        System.out.println(names.getClass().equals(numbers.getClass()));

        Slot<String> slot = new TextSlot();
        slot.put("Ada");
    }
}
```

兩次反射分別輸出 `java.util.List` 和 `java.util.List<java.lang.String>`，兩個 `ArrayList` 物件的執行時類比較結果為 `true`。用 `javap -p -v ErasureDemo 'ErasureDemo$TextSlot'` 檢視時，可以分辨三件事。

- **欄位。** `names` 的描述符只寫 `List`，`Signature` 另記了宣告中的 `String`。
- **讀取。** `List.get` 在位元組碼裡返回 `Object`，呼叫方的 `checkcast` 把它轉為 `String`。
- **重寫。** `Slot<T>.put(T)` 擦除後接收 `Object`，而子類寫的是 `put(String)`。編譯器給子類生成橋接方法 `put(Object)`，轉型後呼叫 `put(String)`，所以透過介面也能正確分派。

## 哪些限制最常遇到？

| 場景           | 影響                                                                                                                                                                                                                                                                              |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 過載           | 同時宣告 `show(List<String>)` 和 `show(List<Integer>)` 會編譯失敗，因為擦除後簽名衝突。                                                                                                                                                                                           |
| 執行時判斷     | 對一個靜態型別為 `Object` 的變數，可以用 `instanceof List<?>` 檢查它是否為列表。用 `instanceof List<String>` 來驗證其中元素的型別會編譯失敗。Java 16 起已有泛型靜態資訊時允許部分引數化檢查，例如對 `List<String>` 檢查其實現類是不是 `ArrayList<String>`，執行時仍只檢查實現類。 |
| 建立例項或陣列 | 不能寫 `new T()`、`new T[n]` 或 `new List<String>[n]`。確實需要建立元素時，可顯式接收構造工廠，或由呼叫方傳入 `Class<T>`。                                                                                                                                                        |
| 與舊介面互動   | 用原始型別或未檢查轉換寫入錯誤型別，可能把問題拖到讀取時。原本應返回字串的讀取執行 `checkcast` 時，如果元素實際是整數，就會丟擲 `ClassCastException`。                                                                                                                          |

## 參考資料

- 國內：[JavaGuide：泛型與萬用字元詳解](https://javaguide.cn/java/basis/generics-and-wildcards.html)：核對向後相容、擦除後同名方法衝突和原始型別繞開編譯期檢查的後果。
- 國內：[廖雪峰：擦拭法](https://liaoxuefeng.com/books/java/generics/type-erasure/index.html)：參考 `new T()` 的限制，以及顯式傳入 `Class<T>` 提供執行時型別。
- 國內：[kikcat：Java 泛型的型別擦除始末](https://wiyi.org/type-erasure.html)：參考對照類檔案描述符與 `Signature`，以及反射只讀取已經記錄的泛型宣告。
- 國內：[Coding 101：Java 泛型](https://coding101.linsama.com/docs/basic-knowledge/java/language/generics/)：核對 Java 16 起部分引數化 `instanceof` 合法的條件。
- 國外：[Oracle：Java 語言規範 §4.6](https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html#jls-4.6)：核對引數化型別和型別變數的擦除規則，以及可在執行時檢查的型別範圍。
- 國外：[Oracle：Java 虛擬機器規範 §4.7.9](https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-4.html#jvms-4.7.9)：核對宣告級 `Signature` 的儲存位置和反射用途。
- 國外：[Angelika Langer：Java Generics FAQs](https://angelikalanger.com/GenericsFAQ/FAQSections/TechnicalDetails.html)：參考橋接方法如何先轉換引數再轉發，維持泛型介面的重寫和分派。

---

## [Q-9511] Spring Boot 開發中常用哪些註解，分別如何生效？

- **難度**：進階 ｜ **題型**：概念解釋 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-9511
- **考點聚焦**：宣告配置與框架處理機制。按元件註冊、依賴注入和介面對映列出實際使用的註解，說明處理階段與作用，並用配置或請求驗證效果。

## 核心回答

**我會順著應用的啟動過程講。** `@SpringBootApplication` 啟用元件掃描和自動配置，並把啟動類作為配置來源。容器掃描 `@Component`、`@Service`、`@Repository` 等元件，或者處理由 `@Configuration`、`@Bean` 顯式提供的物件。元件建立時透過構造器取得依賴。Web 層再把 `@RestController` 中的 `@GetMapping`、`@PostMapping` 等方法註冊為路由。收到請求後，Spring MVC 才按 `@PathVariable`、`@RequestParam` 或 `@RequestBody` 解析本次呼叫引數。

| 什麼時候生效       | 常用註解及處理方式                                                                                                                                                                                   |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 讀取應用配置       | `@SpringBootApplication` 合成 `@SpringBootConfiguration`、`@EnableAutoConfiguration`、`@ComponentScan`。常規情況下掃描啟動類所在包及其子包。自動配置候選是否生效還要看依賴、配置和已有 Bean 等條件。 |
| 註冊元件、建立依賴 | 業務類常用 `@Service`，第三方物件常用配置類裡的 `@Bean` 方法。受容器管理的類只有一個構造器時，可省略 `@Autowired`。同型別 Bean 有多個時，可以用 `@Qualifier` 明確要注入哪一個。                      |
| 繫結成組配置       | `@ConfigurationProperties` 定義字首和屬性型別。使用 `@EnableConfigurationProperties` 註冊指定的屬性類，或用 `@ConfigurationPropertiesScan` 註冊掃描到的屬性類。                                      |
| 註冊路由、處理請求 | `@RestController` 組合 `@Controller` 和 `@ResponseBody`。MVC 查詢對映方法並註冊路由，按請求解析輸入，透過訊息轉換器寫出方法返回值。                                                                  |

## 用一個請求核對哪些環節生效

以下程式碼放在 `demo` 包的 `Application.java`，使用 Spring Boot 3.5 與 `spring-boot-starter-web`。

```java
package demo;

import java.util.Map;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@SpringBootApplication
@EnableConfigurationProperties(GreetingSettings.class)
public class Application {
    public static void main(String[] args) {
        SpringApplication.run(Application.class, args);
    }
}

@ConfigurationProperties("greeting")
record GreetingSettings(String prefix) {}

@Service
class GreetingService {
    private final GreetingSettings settings;

    GreetingService(GreetingSettings settings) {
        this.settings = settings;
    }

    String greet(String name) {
        return settings.prefix() + " " + name;
    }
}

@RestController
class GreetingController {
    private final GreetingService service;

    GreetingController(GreetingService service) {
        this.service = service;
    }

    @GetMapping("/greet")
    Map<String, String> greet(@RequestParam("name") String name) {
        return Map.of("message", service.greet(name));
    }
}
```

在 `application.properties` 寫 `greeting.prefix=Hi`，請求 `GET /greet?name=Lin`，響應為 `{"message":"Hi Lin"}`。將字首改為 `Hello` 再啟動，響應隨配置變化。省略必填的 `name`，MVC 返回 HTTP 400。排查時也可以按階段定位。路由 404 先看控制器是否掃描到、路徑是否匹配。應用啟動時報依賴不存在，檢視元件註冊，或確認配置類是否已啟用。

## 參考資料

- 國內：[JavaGuide：Spring、Spring MVC 與 Spring Boot 常用註解總結](https://www.javaguide.cn/system-design/framework/spring/spring-common-annotations.html)：核對註解職責與查詢引數繫結示例。
- 國內：[Spring 中文文件：使用 Spring Boot 進行開發](https://springdoc.cn/spring-boot/using.html)：參考啟動類所在包對元件掃描範圍的影響。
- 國內：[阿里雲開發者社群：Spring 生態及 Lombok 常用註解按功能分類詳解](https://developer.aliyun.com/article/1338018)：參考顯式註冊屬性類的入口及 Bean 配置示例。
- 國內：[廖雪峰：實現 MVC](https://liaoxuefeng.com/books/summerframework/web/mvc/index.html)：以手寫框架為例，理解如何將路由方法登記和請求引數解析分開。
- 國外：[Spring Boot：Using the @SpringBootApplication Annotation](https://docs.spring.io/spring-boot/reference/using/using-the-springbootapplication-annotation.html)：核對三個組成註解及各自的職責。
- 國外：[Spring Boot 3.5：Externalized Configuration](https://docs.spring.io/spring-boot/3.5/reference/features/external-config.html)：核對屬性類顯式啟用以及 record 的構造器繫結。
- 國外：[Spring Framework：Mapping Requests](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-requestmapping.html)：核對請求對映和按 HTTP 方法限定路由。

---

## [Q-35123] AQS 的基本原理是什麼，獨佔和共享模式有什麼區別？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-35123
- **考點聚焦**：說明同步狀態、等待佇列及喚醒條件。

## 核心回答

**AQS 讓子類決定何時能獲取和釋放資源，框架負責競爭失敗後的排隊、阻塞和喚醒。** 子類用 `state` 表示同步狀態。獨佔模式通常只允許一個執行緒持有，例如 `ReentrantLock`。共享模式允許多個獲取請求按狀態規則成功，例如 `Semaphore` 按許可數量放行，`CountDownLatch` 在計數歸零後允許所有等待者透過。

## 兩種模式怎樣告訴 AQS 是否放行？

| 判斷點   | 獨佔模式                                                                                                | 共享模式                                                                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| 獲取鉤子 | `tryAcquire` 返回 `true` 表示獲得，`false` 表示失敗。                                                   | `tryAcquireShared` 返回負數表示失敗，`0` 表示本次成功但當時已不能繼續共享獲取，正數表示本次成功且後續共享請求還有可能成功。                 |
| 釋放鉤子 | `tryRelease` 返回 `true` 表示資源已完全釋放，等待者可以再試。例如可重入鎖只釋放一層後，鎖仍屬於原執行緒。 | `tryReleaseShared` 返回 `true` 表示這次狀態變化可能讓等待請求成功。倒計時器從 2 減到 1 已修改狀態，但仍返回 `false`，減到 0 才返回 `true`。 |

採用阻塞獲取時，執行緒先嚐試修改或檢查狀態。條件不滿足時加入同步佇列，在適當時機掛起，喚醒後再次檢查。**喚醒只給執行緒一次重新嘗試的機會。** 佇列按順序組織等待者，具體是否允許新執行緒搶先獲取由同步器的獲取策略決定。

共享獲取的返回值表達資源規則，具體傳播由 AQS 實現。以 OpenJDK 21 為例，共享獲取的返回值非負就算成功。一個共享節點成功併成為隊首後，AQS 可以喚醒緊隨其後的共享節點，由後者重新判斷狀態。即便上一位耗盡許可並返回 `0`，後繼仍可能被喚醒後發現資源不足，繼續等待。

## 同一次釋放能放過幾個等待者？

假設兩個任務都在等兩個初始化步驟完成。用 `CountDownLatch(2)` 時，第一次 `countDown()` 只更新計數，第二次才改變放行條件。閂鎖開啟後，等待者透過時無需消耗新許可。

```java
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

public class LatchDemo {
    public static void main(String[] args) throws Exception {
        var gate = new CountDownLatch(2);
        var started = new CountDownLatch(2);

        try (var pool = Executors.newFixedThreadPool(2)) {
            var first = pool.submit(() -> {
                started.countDown();
                return gate.await(5, TimeUnit.SECONDS);
            });
            var second = pool.submit(() -> {
                started.countDown();
                return gate.await(5, TimeUnit.SECONDS);
            });
            if (!started.await(5, TimeUnit.SECONDS)) {
                throw new IllegalStateException("workers did not start");
            }

            gate.countDown();
            System.out.println(gate.await(0, TimeUnit.SECONDS));

            gate.countDown();
            System.out.println(first.get() + " " + second.get());
        }
    }
}
```

輸出 `false` 和 `true true`。第一次扣減後即時檢查沒有透過，第二次扣減後兩個任務都透過。若換成只歸還一份許可的 `Semaphore`，這一份許可只能被其中一個請求取走。

## 參考資料

- 國內：[美團技術團隊：從 ReentrantLock 的實現看 AQS 的原理及應用](https://tech.meituan.com/2019/12/05/AQS.html)：參考獨佔模式的狀態、持有者與完全釋放的界線。
- 國內：[JavaGuide：AQS 詳解](https://raw.githubusercontent.com/Snailclimb/JavaGuide/main/docs/java/concurrent/aqs.md)：參考 `CountDownLatch` 的減計數、歸零和放行多等待者的例子。
- 國內：[bytedepth：AQS 同步狀態、佇列與條件變數](https://bytedepth.cn/posts/aqs-internals)：參考 OpenJDK 21 的嘗試、掛起、重試，以及子類與同步佇列的分工。
- 國內：[PlumePHP：共享模式與傳播機制](https://www.plumephp.com/java-conc-juc-01-3-shared-propagation/)：參考共享返回值的三種含義和不同 JDK 的傳播實現邊界。
- 國外：[Java SE 21 API：AbstractQueuedSynchronizer](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/locks/AbstractQueuedSynchronizer.html)：核對四個模板方法的返回值及等待規則。
- 國外：[OpenJDK 21：AbstractQueuedSynchronizer 原始碼](https://raw.githubusercontent.com/openjdk/jdk/jdk-21%2B35/src/java.base/share/classes/java/util/concurrent/locks/AbstractQueuedSynchronizer.java)：核對共享獲取條件和 `signalNextIfShared` 呼叫位置。
- 國外：[Java SE 21 API：CountDownLatch](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/CountDownLatch.html)：核對計數歸零後的放行和限時等待。

---

## [Q-6185] Java 物件從建立到回收經歷哪些階段？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6185
- **考點聚焦**：物件分配與可達回收。類載入檢查後分配空間、設定物件頭並初始化欄位與構造；物件不可達後才具備回收條件，回收時機由 GC 決定。

## 核心回答

以 Java 21 執行 `new Job()` 為例，JVM 先解析類引用，需要時完成類初始化，然後為例項分配空間，把欄位設為預設值。隨後執行構造方法。父類構造先進行，接著執行當前類的例項欄位初始化器和初始化塊，最後執行當前類的構造方法體。構造正常結束後，`new` 表示式把物件引用交給呼叫方。

物件使用期間，只要還能透過強引用鏈從 GC Roots 到達，垃圾收集器就會保留它。以後強引用鏈都斷開時，要按物件剩下的可達性和引用型別處理。什麼時候發現、處理和回收它，由垃圾收集器決定。

## 分配空間和構造物件有什麼區別？

首次主動使用一個尚未初始化的類時，會涉及類的靜態欄位賦值和靜態初始化塊。例項的欄位預設值與每次建立物件有關，例如 `int` 為 `0`、引用為 `null`。顯式寫在類裡的例項欄位初值會在構造流程中生效。

以啟用 TLAB 的 HotSpot 為例，許多小物件可在當前執行緒的堆內分配緩衝區內透過移動分配指標取得空間。當前緩衝區無法分配時，可能申請新的 TLAB 或走堆上的其他分配路徑。HotSpot 會設定管理物件所需的頭部資訊。TLAB、物件頭具體佈局以及 JIT 是否能消除某些分配屬於實現細節，Java 程式碼依賴的是物件及欄位的語義。

下面把分配、構造和弱引用處理放在同一次執行裡觀察。

```java
import java.lang.ref.Reference;
import java.lang.ref.ReferenceQueue;
import java.lang.ref.WeakReference;

public class LifecycleDemo {
    static class Parent {
        int ordinary;

        Parent() {
            System.out.println("parent sees default: " + ordinary);
        }
    }

    static final class Job extends Parent {
        static {
            System.out.println("class initialized");
        }

        int status = 7;

        Job() {
            System.out.println("constructor sees initializer: " + status);
            status = 42;
        }
    }

    private static WeakReference<Job> createJob(ReferenceQueue<Job> queue) {
        Job job = new Job();
        System.out.println("after constructor: " + job.status);
        WeakReference<Job> weak = new WeakReference<>(job, queue);
        Reference.reachabilityFence(job);
        return weak;
    }

    public static void main(String[] args) throws InterruptedException {
        ReferenceQueue<Job> queue = new ReferenceQueue<>();
        WeakReference<Job> weak = createJob(queue);
        System.gc();
        boolean enqueued = queue.remove(1500) == weak;
        System.out.println("weak reference cleared: " + weak.refersTo(null));
        System.out.println("same reference enqueued: " + enqueued);
    }
}
```

用 JDK 21 編譯，再用 `javap -c -p LifecycleDemo` 檢視 `createJob`。能看到相鄰的 `new`、`dup`、`invokespecial Job.<init>`。其中 `new` 分配例項並設定欄位預設值，`dup` 保留引用副本，`invokespecial` 用其中一份引用呼叫構造方法。構造完成後，剩下的引用賦給 `job`。

在限制堆大小並使用 Serial GC 的 OpenJDK 21.0.12.1 上，程式的輸出如下。

```text
class initialized
parent sees default: 0
constructor sees initializer: 7
after constructor: 42
weak reference cleared: true
same reference enqueued: true
```

## 弱引用入隊能說明什麼？

`Reference.reachabilityFence(job)` 保證物件保持強可達，直到這次呼叫結束。離開方法後，示例只保留指向它的弱引用。垃圾收集器確認為弱可達後會清除弱引用，已註冊的弱引用物件會在當時或稍後進入引用佇列，佇列中的元素是引用本身。樣例觀察的是清除和入隊時機，無法據此確定那塊記憶體何時重新用於分配。

把區域性變數設為 `null` 只會去掉一條引用。如果靜態集合、活動執行緒或其他活物件還透過強引用持有例項，它仍然活著。反過來，兩個物件即使互相引用，只要整個物件組從 GC Roots 不再強可達，也可以被處理。示例呼叫 `System.gc()` 只是請求垃圾收集，從業務邏輯中主動關閉檔案或連線要用相應的資源管理介面。

## 參考資料

- 國內：[JavaGuide《Java 記憶體區域詳解》](https://javaguide.cn/java/jvm/memory-area.html)：正文采用 HotSpot 物件的分配、TLAB 與物件頭的實現視角，並區分欄位預設值和構造方法初始化。
- 國內：[CatJujube《說說 new 一個 Java 物件這件事兒》](https://jishuzhan.net/article/1742378661392158721)：正文采用檢視 `new`、`dup` 和 `invokespecial` 的位元組碼觀察方法。
- 國內：[沉默王二《深入理解 JVM 的垃圾回收機制》](https://javabetter.cn/jvm/gc.html)：正文采用從 GC Roots 跟蹤引用鏈、用迴圈引用檢驗可回收條件的解釋。
- 國內：[王金龍《探究 Java 中的引用》](https://developer.cloud.tencent.com/article/1594877)：正文采用弱引用與引用佇列配合來觀察可達性變化，並區分入隊的引用物件和它原來指向的例項。
- 國外：[Java SE 21 語言規範第 12 章](https://docs.oracle.com/javase/specs/jls/se21/html/jls-12.html)：正文采用類初始化的觸發條件以及物件欄位預設值、父類構造和當前類初始化順序。
- 國外：[Java SE 21 虛擬機器規範 new 指令](https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-6.html#jvms-6.5.new)：正文采用在堆分配併產出引用的位元組碼語義，以及呼叫例項初始化方法後才完成建立的邊界。
- 國外：[Oracle Java SE 21 WeakReference](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ref/WeakReference.html)：正文采用收集器確定弱可達後清除弱引用，以及清除和入隊的時間關係。

---

## [Q-11230] 新生代與老年代為什麼採用不同的垃圾回收演算法？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-11230
- **考點聚焦**：物件存活特徵與回收代價。結合分代假設說明覆制、標記整理等選擇，並比較空間、吞吐和暫停目標。

## 核心回答

**兩代的物件通常有不同的存活比例，回收時需要付出的代價也不同。** 用 HotSpot 的 Serial GC 舉例，新生代經常出現一批物件很快變得不可達的情況。回收時只把少量存活物件搬到 Survivor 或老年代，就可以整塊騰出原區域。老年代往往有更多存活物件。如果也按半區複製來處理，就得預留能容納大量存活物件的目標空間。Serial 的整堆回收採用標記整理，在原有堆空間內集中存活物件，換取連續的空閒區，代價是標記、整理和更新引用的工作。

分代還讓收集器可以頻繁回收新生代，把較貴的整堆回收留到需要時再做。物件活多久取決於業務，存活率變高時，年輕代的搬運和晉升都會變貴。

## 複製和整理分別節省什麼？

- **新生代用複製，主要省下逐個處理垃圾物件的工作。** Serial GC 從根與相關引用找到存活物件，把 Eden 和當前 Survivor 裡的存活物件搬到另一個 Survivor，符合晉升條件或目標 Survivor 容納不下的物件可進入老年代。回收結束後複用原區域。例如 10 MiB 的回收範圍只剩 0.5 MiB 存活，要搬的主要是這 0.5 MiB，另外還要掃描有關的引用並修正地址。
- **老年代用標記整理，主要節省大塊疏散空間並減少碎片。** 假設同樣 10 MiB 還有 8 MiB 存活，對這塊區域做整塊複製就得為 8 MiB 的物件安排目標空間。滑動整理在原有空間內重排存活物件，也要更新指向它們的引用。只做標記清除可以少做搬運，但會留下分散的空閒塊。
- **跨代引用需要額外記錄。** 比如老年代快取儲存了一項剛建立的物件，只回收年輕代時需要找到這條引用。寫屏障可以把相關區域記錄到卡表中，回收年輕代時檢查這些區域，而無需遍歷整個老年代。這用應用寫引用時的少量工作換取較小的回收掃描範圍。

這是 Serial 的實現方式。G1 也會疏散部分老年代區域，它先挑選回收收益較高的一批，再與年輕代一起回收。實際用哪種方式取決於收集器和回收範圍。

## 物件多活一會兒，會怎樣影響回收？

下面在 JDK 21 中固定 Serial GC 和堆大小。兩次都分配 1024 個 64 KiB 的陣列，分配量相同。兩組都透過靜態欄位保留最新分配的陣列。其中一組另外用迴圈視窗保留最近 128 個陣列。儲存為 `LifetimeDemo.java`。

```java
public final class LifetimeDemo {
    private static volatile byte[] latest;

    public static void main(String[] args) {
        int retained = Integer.parseInt(args[0]);
        byte[][] window = new byte[retained][];
        for (int i = 0; i < 1024; i++) {
            byte[] block = new byte[64 * 1024];
            block[0] = (byte) i;
            latest = block;
            if (retained != 0) {
                window[i % retained] = block;
            }
        }
        System.gc();
        int retainedBytes = 0;
        for (byte[] block : window) {
            retainedBytes += block.length;
        }
        System.out.println("retained payload: " + retainedBytes);
    }
}
```

```sh
javac LifetimeDemo.java
for n in 0 128; do
  java -XX:+UseSerialGC -XX:ActiveProcessorCount=2 \
    -Xms48m -Xmx48m -Xmn16m -XX:MaxTenuringThreshold=2 \
    -Xlog:gc,gc+heap=debug,gc+age=trace:file=run-$n.log LifetimeDemo "$n"
done
```

| 觀察第一輪 Young GC                     |  只保留最新陣列 | 迴圈視窗保留 128 個陣列 |
| --------------------------------------- | --------------: | ----------------------: |
| 回收後仍在新生代的佔用（日誌 `DefNew`） |      約 130 KiB |             約 1599 KiB |
| 老年代佔用（日誌 `Tenured`）            | 1056 → 1056 KiB |         1056 → 7719 KiB |
| 日誌計算的下一輪晉升閾值                |               2 |                       1 |

在視窗較大的這一組，後續還有一次由分配壓力觸發的 Full GC。迴圈視窗會不斷覆蓋舊引用，之前晉升的某些陣列後來也會變成垃圾。所以只看到老年代因晉升而增長，還需要看整堆回收後能降到哪裡。程式碼尾部還主動請求了一次 GC，日誌裡的 `Pause Full (System.gc())` 可與分配壓力觸發的記錄分開看。這組數字只用於觀察物件存活和晉升。

## 參考資料

- 國內：[小小工匠：JVM 垃圾收集演算法](https://developer.cloud.tencent.com/article/1862925)：正文采用複製需要目標空間、標記整理得到連續空閒區的對照。
- 國內：[JavaGuide：JVM 垃圾回收詳解](https://javaguide.cn/java/jvm/jvm-garbage-collection.html)：正文采用從 GC 日誌觀察 Survivor 溢位及動態晉升年齡的辦法。
- 國內：[汪紀丞等：《面向大資料處理框架的 JVM 最佳化技術綜述》](https://rjxb.alljournals.cn/jos/article/pdf/6502#page=4)：正文采用按物件生命週期分代，以及 G1 按 Region 選擇回收範圍的描述。
- 國內：[阿里雲開發者社群：排查並解決 G1GC 因物件提前晉升導致的老年代記憶體告警](https://developer.aliyun.com/article/1679483)：正文采用區分新生代暫時的存活壓力、提前晉升和後續可回收物件的判斷方法。
- 國外：[Oracle JDK 21：HotSpot GC 調優指南](https://docs.oracle.com/en/java/javase/21/gctuning/hotspot-virtual-machine-garbage-collection-tuning-guide.pdf#page=16)：核對 Serial 的分代佈局、兩塊 Survivor 的角色和年輕代成本通常隨存活量增加的解釋。
- 國外：[OpenJDK 21u：DefNewGeneration 原始碼](https://raw.githubusercontent.com/openjdk/jdk21u/master/src/hotspot/share/gc/serial/defNewGeneration.cpp)：核對複製到 Survivor、空間不足時嘗試晉升、年齡記錄，以及回收後交換 Survivor 空間。
- 國外：[OpenJDK 21u：GenMarkSweep 原始碼](https://raw.githubusercontent.com/openjdk/jdk21u/master/src/hotspot/share/gc/serial/genMarkSweep.cpp)：核對整堆標記、計算新地址、調整引用和實地整理階段。

---

## [Q-7935] JVM 哪些執行時記憶體區域可能出現 OOM，分別是什麼情形？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-7935
- **考點聚焦**：區域上限與分配失敗。按執行時資料區域說明存放內容和擴充套件限制，區分堆、後設資料及棧相關失敗，並辨別棧深度溢位與記憶體耗盡。

## 核心回答

**按 JVM 規範，堆、方法區、執行時常量池的分配都可能因空間不足丟擲 `OutOfMemoryError`。棧要分兩種情況：呼叫太深、超過允許的棧容量是 `StackOverflowError`，動態擴棧或建立新執行緒的初始棧時分配不到記憶體才可能是 `OutOfMemoryError`。程式計數器沒有單獨規定 OOM 情形。** 在 HotSpot 中，元空間和 NIO 直接緩衝區也有各自的分配限制。

| 區域或資源                    | 哪種情況會觸發錯誤                                                                                                                                                                                                                                                          |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Java 堆**                   | 存放物件例項和陣列。物件分配時，即使回收後仍湊不出所需空間、堆也無法繼續增長，會報 `Java heap space`。例如快取持續留住物件，或者一次批次分配的峰值太大。HotSpot 中請求的陣列長度超過實現上限時，還可能直接報 `Requested array size exceeds VM limit`。                      |
| **方法區與執行時常量池**      | 規範中存放類級結構，執行時常量池歸屬於方法區。相應分配無法滿足會報 OOM。HotSpot JDK 8 及以後，類後設資料主要在本地記憶體的 Metaspace，持續生成類或舊類載入器仍被持有時，可能報 `Metaspace`。啟用壓縮類指標時，其類空間還有獨立限制，耗盡可報 `Compressed class space`。         |
| **Java 虛擬機器棧與本地方法棧** | Java 方法呼叫需要棧幀。無終止的遞迴會不斷增加幀，超出容量報 `StackOverflowError`。若實現允許動態擴棧，擴充套件分配失敗也可報 OOM。實現所需的本地方法棧有相應的規則。HotSpot 建立平臺執行緒失敗時，可能看到 `unable to create native thread`，原因也可能是程序或系統的執行緒數限制。 |
| **程式計數器**                | 每執行緒記錄執行位置，規範這節沒有定義計數器自身分配失敗的 OOM。                                                                                                                                                                                                              |
| **NIO 直接緩衝區**            | `ByteBuffer.allocateDirect()` 的緩衝資料可在堆外，緩衝區物件在堆上。大量緩衝區仍被引用、可用容量達到 `-XX:MaxDirectMemorySize` 時，可能報 `Cannot reserve ... bytes of direct buffer memory`，即使堆仍有餘量。該引數約束 NIO 直接緩衝區容量，本地庫其他分配有各自的限制。   |

## 三種常見錯誤怎樣對照？

在 OpenJDK 21 分別啟動受限的子程序，可以看到要求增加的是什麼資源。

- 堆上限設為 `-Xmx16m`，不斷申請並保留 1 MiB 的陣列，產生 `OutOfMemoryError: Java heap space`。
- 堆上限設為 `-Xmx24m`，直接緩衝區上限設為 `-XX:MaxDirectMemorySize=8m`，保留八個 1 MiB 的直接緩衝區，再申請一個，產生 `OutOfMemoryError: Cannot reserve 1048576 bytes of direct buffer memory (allocated: 8388608, limit: 8388608)`。
- 用 `-Xss256k` 限制執行緒棧，單執行緒遞迴累積棧幀，產生 `StackOverflowError`。

`-Xmx`、`-XX:MaxMetaspaceSize`、`-XX:MaxDirectMemorySize` 和 `-Xss` 分別約束不同資源。面試中看到報錯字尾，可先判斷這次失敗要分配的是物件、類後設資料、直接緩衝區還是執行緒資源。

## 參考資料

- 國內：[阿里雲開發者社群：JVM 記憶體區域的劃分](https://developer.aliyun.com/article/1095411)：採用遞迴超出棧容量和棧擴充套件分配失敗的對照。
- 國內：[阿里雲：定位並診斷 Java 應用 OOM](https://help.aliyun.com/zh/cms/cloudmonitor-2-0/introduction-to-java-application-oom-troubleshooting)：參考大量動態代理類和類載入器滯留擠佔 Metaspace 的例子。
- 國內：[美團技術團隊：Java 魔法類 Unsafe 應用解析](https://tech.meituan.com/2019/02/14/talk-about-java-magic-class-unsafe.html)：參考直接緩衝區的堆內物件、堆外資料和生命週期的區別。
- 國內：[紀兵：Spring Boot 引起的堆外記憶體洩漏排查](https://tech.meituan.com/2019/01/03/spring-boot-native-memory-leak.html)：參考 Java 堆、直接緩衝區和 native 庫分配各自佔用不同記憶體的例項。
- 國外：[Java 虛擬機器規範 SE 21 §2.5](https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-2.html#jvms-2.5)：核對程式計數器、執行時常量池和兩類棧的異常條件。
- 國外：[Oracle JDK 21：Troubleshoot Memory Leaks](https://docs.oracle.com/en/java/javase/21/troubleshoot/troubleshooting-memory-leaks.html)：核對 Java 堆、超大陣列、Metaspace 和壓縮類空間的報錯含義。
- 國外：[OpenJDK 21u：NIO Bits 原始碼](https://github.com/openjdk/jdk21u/blob/master/src/java.base/share/classes/java/nio/Bits.java)：核對直接緩衝區的容量記錄、限制和失敗提示。

---

## [Q-1460] Java 有協程嗎，虛擬執行緒是什麼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1460
- **考點聚焦**：虛擬執行緒與阻塞 I/O。Java21虛擬執行緒由JVM排程掛載平臺執行緒，適合大量阻塞I/O，不讓CPU計算自動變快；舊協程庫與其區分。

## 核心回答

如果面試官把協程泛指可以掛起和恢復的輕量執行單元，Java 可以用虛擬執行緒覆蓋很多這類場景。**虛擬執行緒是由 JVM 排程的 `java.lang.Thread`，從 JDK 21 起正式支援。** 它執行時掛載到一個平臺執行緒上。碰到支援解除安裝的阻塞操作時，JVM 儲存它的執行狀態，讓平臺執行緒先執行其他虛擬執行緒。條件滿足後，原虛擬執行緒重新掛載並從等待處繼續，恢復時可能換一條平臺執行緒。

業務程式碼可以繼續寫普通的同步方法，用現有的執行緒、異常和中斷 API。某些協程庫則提供自己的掛起函式、排程器和取消 API。兩者都能組織大量併發任務，使用的程式設計介面和排程方式有區別。

## 什麼負載適合用虛擬執行緒？

| 負載                              | 判斷                                                                                 |
| --------------------------------- | ------------------------------------------------------------------------------------ |
| 大量任務在等待 HTTP、資料庫等 I/O | 執行緒能解除安裝時，等待期間可把載體留給其他任務，減少平臺執行緒佔用，有機會提高併發和吞吐。 |
| 主要耗時是計算                    | 計算仍需要載體和 CPU。更多虛擬執行緒不會增加處理器算力。                               |
| 下游連線數或吞吐有上限            | 可以每任務一個虛擬執行緒，在訪問下游時單獨用連線池、訊號量或限流器約束併發。           |

每任務新建虛擬執行緒即可，執行器可以用 `Executors.newVirtualThreadPerTaskExecutor()`。虛擬執行緒同樣會佔用記憶體和業務資源，仍要控制請求積壓、超時和取消。

## Java 21 怎樣觀察解除安裝？

下面的測試把 HotSpot 排程器限制為一個載體，使用 `-Djdk.virtualThreadScheduler.parallelism=1 -Djdk.virtualThreadScheduler.maxPoolSize=1` 啟動。先讓一個虛擬執行緒等訊號，再由另一個虛擬執行緒傳送訊號。

```java
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

public class VirtualThreadDemo {
    public static void main(String[] args) throws Exception {
        var waiting = new CountDownLatch(1);
        var delivered = new CountDownLatch(1);

        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            var consumer = executor.submit(() -> {
                waiting.countDown();
                if (!delivered.await(5, TimeUnit.SECONDS)) {
                    throw new IllegalStateException("signal timed out");
                }
                return Thread.currentThread().isVirtual();
            });

            if (!waiting.await(5, TimeUnit.SECONDS)) {
                throw new IllegalStateException("consumer did not start");
            }
            var provider = executor.submit(() -> {
                delivered.countDown();
                return Thread.currentThread().isVirtual();
            });

            System.out.println(consumer.get(5, TimeUnit.SECONDS)
                    + " " + provider.get(5, TimeUnit.SECONDS));
        }
    }
}
```

輸出 `true true`。等待中的虛擬執行緒釋放了載體，傳送訊號的虛擬執行緒才有機會在同一載體上執行。這裡驗證的是排程行為。

**`synchronized` 會影響解除安裝嗎？** JDK 21 到 23 中，持有監視器時執行可掛起的阻塞操作可能固定載體，這叫 pinning。JDK 24 的 JEP 491 改進了同步相關的排程，持鎖等待時通常可以解除安裝。同一把鎖仍然互斥，涉及本地呼叫的阻塞也可能固定載體。

## 參考資料

- 國內：[JavaGuide：Java 虛擬執行緒詳解](https://github.com/Snailclimb/JavaGuide/blob/main/docs/java/concurrent/virtual-thread.md)：核對掛載、解除安裝、與協程的 API 邊界及 JDK 21 到 24 的 pinning 區別。
- 國內：[鈍悟：Java 併發面試一](https://dunwu.github.io/waterdrop/pages/37e2c2f3/)：參考版本演進、每任務一個執行緒和另行限制下游併發的講解。
- 國內：[阿里雲開發者社群：AJDK 21 虛擬執行緒實踐指南](https://developer.aliyun.com/article/1655891)：參考用單載體實驗觀察同步阻塞，正文用標準 OpenJDK 做驗證。
- 國內：[阿里雲開發者社群：JDK 21 虛擬執行緒協作式排程原理與 IO 密集型應用](https://developer.aliyun.com/article/1535549)：參考平臺執行緒承載與等待型、計算型負載的區分。
- 國外：[OpenJDK：JEP 444 Virtual Threads](https://openjdk.org/jeps/444)：核對正式版本、載體排程、阻塞解除安裝和吞吐設計目標。
- 國外：[OpenJDK：JEP 491 Synchronize Virtual Threads without Pinning](https://openjdk.org/jeps/491)：核對 JDK 24 監視器改進及仍可能發生 pinning 的邊界。
- 國外：[Oracle Java SE 21：Virtual Threads](https://docs.oracle.com/en/java/javase/21/core/virtual-threads.html)：核對每任務啟動、適用負載及用訊號量限制併發。

---

## [Q-13870] Java 常見異常有哪些，NullPointerException 與 OutOfMemoryError 分別屬於哪一類？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-13870
- **考點聚焦**：可丟擲型別與處理義務。沿 Throwable、Exception、RuntimeException 和 Error 區分型別，結合實際異常說明觸發原因及處理範圍。

## 核心回答

Java 的 `Throwable` 有 `Exception` 和 `Error` 兩個常用分支。`NullPointerException` 繼承 `RuntimeException`，屬於 `Exception` 分支的不受檢異常。`OutOfMemoryError` 經 `VirtualMachineError` 繼承 `Error`，也不受編譯器檢查。對受檢異常，編譯器要求呼叫方捕獲或者用 `throws` 繼續宣告。**`catch (Exception e)` 能接住空指標異常，記憶體不足錯誤會繼續向外傳播。**

## 常見型別和觸發條件

| 分類                 | 常見型別                                                                                              | 可能遇到的場景                                                         |
| -------------------- | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 受檢異常             | `IOException`、`SQLException`、`InterruptedException`                                                 | 檔案讀取失敗、JDBC 呼叫報錯、等待中的執行緒被中斷                        |
| 不受檢的 `Exception` | `NullPointerException`、`IllegalArgumentException`、`IndexOutOfBoundsException`、`ClassCastException` | 對 `null` 調例項方法，實參不滿足契約，索引超出範圍，強制型別轉換不相容 |
| `Error`              | `OutOfMemoryError`、`StackOverflowError`、`NoClassDefFoundError`                                      | JVM 無法滿足分配需求、呼叫棧空間不足、執行時無法獲得類定義等           |

`NullPointerException` 常見於對空引用取欄位、調例項方法或拆箱。排查時先看異常位置和輸入中哪個引用可能為空，再修復初始化、缺失值處理或方法契約。`OutOfMemoryError` 常見診斷訊息包括 `Java heap space` 和 `Metaspace`。先保留錯誤明細和監控證據，確認哪種資源受限。普通請求程式碼通常應讓它向外傳播，由服務的程序管理策略決定健康檢查、摘流或恢復。

## `catch (Exception)` 實際會接到什麼？

```java
public class CatchDemo {
    static void run(Runnable task) {
        try {
            task.run();
        } catch (Exception e) {
            System.out.println("Exception: " + e.getClass().getSimpleName());
        }
    }

    public static void main(String[] args) {
        run(() -> {
            String name = null;
            System.out.println(name.length());
        });
        try {
            run(() -> { throw new OutOfMemoryError("只演示继承关系"); });
        } catch (OutOfMemoryError e) {
            System.out.println("Error: " + e.getClass().getSimpleName());
        }
    }
}
```

依次列印 `Exception: NullPointerException` 和 `Error: OutOfMemoryError`。第二次呼叫顯式構造了錯誤，驗證的是捕獲範圍。真正發生記憶體分配失敗時，即使外層能捕獲，錯誤處理程式碼也可能需要分配記憶體，服務是否能安全繼續執行仍要按實際狀態判斷。

## 為什麼叫“不受檢”？

這裡的檢查指編譯階段的異常檢查。`Files.readString(path)` 宣告可能丟擲 `IOException`，呼叫方應就地捕獲或者在方法簽名上宣告。對 `RuntimeException` 或 `Error`，編譯器沒有這項強制要求。異常發生時仍沿呼叫棧尋找匹配的處理器。

## 參考資料

- 國內：[JavaGuide：Java 基礎常見面試題總結（下）](https://javaguide.cn/java/basis/java-basic-questions-03.html)：依據異常一節核對常見型別、受檢規則和 `Error` 的兩個例子。
- 國內：[廖雪峰：Java 的異常](https://liaoxuefeng.com/books/java/exception/java-exception/index.html)：參考繼承結構與示例，說明受檢異常可由呼叫方捕獲或宣告。
- 國內：[沉默王二：Java 異常處理](https://tobebetterjavaer.com/exception/gailan.html)：參考執行時異常例項及捕獲後改變控制流的做法。
- 國內：[騰訊雲開發者社群：Java 異常詳解](https://developer.cloud.tencent.com/article/2611221)：參考棧耗盡和類載入失敗例項，錯誤可否捕獲以語言規範為準。
- 國外：[Java 語言規範 SE 21：異常](https://docs.oracle.com/javase/specs/jls/se21/html/jls-11.html#jls-11.1.1)：核對 `RuntimeException` 與 `Error` 都免於編譯時檢查，以及兩條繼承分支。
- 國外：[Oracle JDK 21：NullPointerException](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/NullPointerException.html)：核對 `RuntimeException` 繼承關係和空引用觸發條件。
- 國外：[Oracle JDK 21：排查記憶體洩漏](https://docs.oracle.com/en/java/javase/21/troubleshoot/troubleshooting-memory-leaks.html)：參考錯誤詳情及不同資源限制，說明為什麼需要根據訊息區分診斷方向。

---

## [Q-1078] Java 中如何實現執行緒安全？

- **難度**：基礎 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1078
- **考點聚焦**：共享可變狀態與完整不變數。先找共享可變狀態，能不共享或不可變優先，否則用鎖/原子/併發容器保護完整業務不變數。

## 核心回答

`Java` 執行緒安全的目標是：多個執行緒按照約定併發使用一份狀態時，仍能保持業務結果和狀態約束正確。實現時先找出共享的可變狀態及必須一起成立的條件，再選擇保護方式：**能不共享就做執行緒封閉，能不變就用不可變物件；必須共享修改時，用鎖保護完整業務操作，或使用原子類、併發容器提供的適當原子操作，並保證正確的釋出與可見性。**

`volatile`、`synchronized`、原子類和併發集合解決的範圍不同，不能只看某個欄位或方法是否“執行緒安全”，就認為組合起來的整個流程也安全。

## 先判斷需要保護什麼

一個計數器的 `count++` 包含讀取、計算、寫回。兩個執行緒可能都讀到 100，再各自寫回 101，丟失一次更新；把 `count` 改成 `volatile` 也不會把這組操作合成原子操作。

更復雜的例子是“檢查庫存足夠，再扣庫存”。即使讀取和扣減各自是原子方法，兩者之間仍可能被其他執行緒插入操作。真正需要保護的是“檢查與扣減共同成立，且庫存不為負”的業務約束。

因此要同時考慮原子性、可見性和相關的執行順序：寫入能否被正確讀取，是否可能讀到不一致的欄位組合，以及整個讀改寫過程是否允許交錯。

## 常見實現方式及適用範圍

### 減少共享和修改

方法內建立、不會逃逸給其他執行緒的可變物件，可以由當前執行緒獨佔使用。區域性變數本身線上程內，不代表它引用的物件也一定私有；多個執行緒仍可能透過不同引用操作同一物件。

不可變物件適合共享讀取，但要真正封住可變部分：`final` 引用只限制重新賦值，不會自動讓它指向的陣列、集合及元素不可變。構造期間也不應把尚未初始化完成的物件暴露出去。需要更新配置快照時，可以構造一個完整的新快照，再透過具有正確釋出語義的引用交給讀執行緒。

### 用鎖保護完整的狀態約束

`synchronized` 或 `Lock` 可以保護涉及多個欄位、多個步驟的臨界區。所有相關訪問必須遵守同一套鎖規則：寫入加鎖，讀取卻繞過鎖，仍可能存在可見性或快照不一致問題；兩個執行緒各鎖一個不同物件，也沒有互斥效果。

`synchronized` 例項方法鎖當前例項，靜態同步方法鎖對應的 `Class` 物件。顯式鎖適合需要定時獲取、可中斷等待等能力的場景，取得鎖後要在適當的 `finally` 中釋放。選擇哪一種取決於控制需求，不能籠統認為某一種始終更安全或更快。

鎖內完成必要的判斷和更新，注意多鎖的獲取順序。鎖釋放能讓其他執行緒繼續訪問，卻不會自動回滾異常發生前已經修改的欄位，所以異常路徑也要維護業務約束。

### 用原子類完成相應的單項原子操作

獨立計數可用 `AtomicInteger` 等原子類的增量操作；條件替換可用 `CAS`。它們適合能表達為相應原子更新的狀態，不應把分別更新兩個原子變數當作一個事務。

若多個值必須一起變更，可以把它們組成不可變狀態，透過一個原子引用替換，或統一加鎖。`CAS` 失敗後的重試要重新讀取和判斷；也要考慮 `ABA`、競爭成本以及重試時重複執行外部副作用的問題。

### 使用併發容器，但檢查組合操作

共享 Map 可以考慮 `ConcurrentHashMap`；需要“存在則更新”或“缺失則計算”時，使用它提供的條件更新、`compute` 或 `computeIfAbsent` 等對應能力，而不是自己拆成先 `containsKey` 再 `put`。

這些能力有具體邊界：Map 安全不等於存入的可變物件也安全；某個鍵的原子更新不等於跨兩個鍵的轉賬原子；遍歷結果也未必是整個 Map 的同一時刻快照。計算函式應短小，不應在其中再隨意修改同一 Map 或執行難以恢復的慢業務。

### `volatile` 適合可見性和釋出，不承擔所有同步

對同一個 `volatile` 變數的寫與後續讀之間建立相應的 `happens-before` 關係，可用於簡單狀態標誌或完整快照引用的釋出。它不會給任意程式碼塊加互斥，也不會讓引用物件內部之後發生的任意修改自動安全。

鎖的解鎖與之後對同一監視器的加鎖、執行緒啟動和成功等待執行緒結束等，也能建立相應關係。正確性應建立在這些語義上，而不是靠 `sleep`、多打幾行日誌或假設某個 CPU 執行順序。

## 如何驗證設計是否成立

先明確可檢查的結果，例如總增量不丟失、庫存不為負、兩個相關欄位始終屬於同一版本。然後針對同一共享物件製造併發呼叫，覆蓋檢查與更新交錯、異常退出、鎖獲取失敗和容器內可變值更新等路徑。

測試可以暴露錯誤，但一次甚至多次執行沒錯，都不能證明所有排程下正確。還需要從共享範圍、原子邊界與 `happens-before` 關係說明設計為何成立。`synchronized` 等 `JVM` 內同步也只覆蓋相應程序內的共享狀態；多個服務例項同時修改資料庫訂單時，還需要資料庫事務、約束或相應的跨例項協調。

## 常見追問

**只讀操作是否天然安全？**

如果物件已正確構造併發布，且之後沒有併發修改，共享讀取通常不需要額外互斥。但若其他執行緒還在改，讀取也必須遵守可見性和一致快照的協議。

**`ThreadLocal` 能否替代鎖？**

它用於把資料關聯到執行緒，適合隔離各執行緒自己的狀態，不會保護所有執行緒共同修改的同一業務物件。執行緒池複用執行緒時，還要管理資料的初始化和清理，避免狀態串用。

**選型時先考慮效能還是正確性？**

先確定最小且完整的業務約束和同步範圍，再根據真實爭用、讀寫比例與等待成本最佳化。鎖太大影響並行，鎖太碎或原子步驟拆得太細則可能直接破壞正確性。

## 參考資料

- 國內：[JavaGuide：Java 記憶體模型](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/jmm.md)：參考共享變數、happens-before、原子性與可見性，解釋正文中正確更新邊界與讀寫同步關係為何都不可缺。
- 國內：[JavaGuide：Java 併發容器總結](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/concurrent/java-concurrent-collections.md)：借鑑併發 Map、寫時複製與阻塞佇列的分工，區分正文中容器單方法的保證與業務複合操作的原子範圍。
- 國內：[廖雪峰：執行緒同步](https://liaoxuefeng.com/books/java/threading/synchronize/)：採用計數器交錯與共享鎖的例子，解釋正文中的丟失更新及同一鎖協議為何要覆蓋完整共享狀態。
- 國外：[Java SE 25 語言規範：Threads and Locks](https://docs.oracle.com/javase/specs/jls/se25/html/jls-17.html)：同步、happens-before 和 `final` 欄位語義，是判斷鎖、`volatile` 與物件初始化釋出邊界的規範依據；單次賦值原子不代表可以忽略可見性。
- 國外：[Java SE 25：ConcurrentHashMap](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/ConcurrentHashMap.html)：依據條件更新、計算方法與 Map 整體觀察的契約，解釋正文中併發容器的方法安全為何不能替代跨鍵業務事務。

---

## [Q-11150] 頻繁 Full GC 時，如何排查原因並驗證改進？

- **難度**：進階 ｜ **題型**：故障排查 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-11150
- **考點聚焦**：回收日誌與物件存活。結合 GC 日誌、堆佔用和分配速率定位觸發原因，檢查長期存活與大物件，再用相同負載比較停頓和頻率。

## 核心回答

**先從日誌確認 Full GC 的觸發原因，再看每次回收後還剩多少活物件。** 以 HotSpot JDK 21 的 G1 為例，我會把 `Pause Full` 的時間、觸發原因、回收前後堆使用量和停頓時長，與流量、延遲及釋出變更對齊。若同等負載下，Full GC 後的堆基線持續上漲，優先查物件被誰持有。若每次能回收很多、堆卻很快再次填滿，優先查分配速率、大物件和 G1 回收是否跟得上。改動後，用相同負載和可比的採集視窗驗證 Full GC 頻率、停頓和業務指標。

## 怎樣從日誌決定往哪查？

JDK 21 可以在啟動時配置滾動日誌。統計頻率時，按 GC 事件計數，用帶回收量和耗時的結束行，避免把同一事件的起止兩行算成兩次。

```text
-Xlog:gc*:file=gc.log:time,uptime,level,tags:filecount=3,filesize=10m
```

| 日誌或指標                                                                         | 如何確認原因                                                                                                   | 改動方向                                                   |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| `Pause Full (System.gc())`，堆還有餘量                                             | 對照定時任務、元件和顯式 GC 的呼叫來源。若看到 `Heap Inspection Initiated GC` 等診斷原因，再對齊運維操作記錄。 | 去掉無必要的顯式呼叫，核對呼叫方原先依賴它做什麼。         |
| `Pause Full (G1 Compaction Pause)`，前面出現疏散失敗，或 Humongous Region 數量較多 | 回看 Full GC 之前的年輕代停頓、標記進度、堆佔用和大物件分配。繼續找產生批次陣列、緩衝區或大響應的呼叫路徑。    | 優先減少熱點路徑的臨時分配，評估分頁、流式處理或縮小批次。 |
| Full GC 後的堆基線仍在漲                                                           | 先確認負載、快取預熱和資料量可比。用物件統計縮小到增長類，再從堆轉儲的引用路徑查無界快取、靜態集合或積壓佇列。 | 給集合或快取設容量和生命週期，或修正任務消費和物件釋放。   |
| 堆回收後較穩定，同時反覆見到後設資料閾值及元空間上升                                 | 單獨檢查已載入類、類載入器數量和類解除安裝情況。                                                                   | 排查類載入器被意外持有、動態生成類失控或元空間配置偏小。   |

`G1 Humongous Allocation` 也可能出現在年輕代停頓行。應繼續看事件型別及前後日誌。`jcmd <pid> GC.class_histogram` 可輔助找佔用量大的類。本命令有較高開銷，預設統計存活物件時還可能觸發 Full GC，我會把診斷動作單獨記到時間線上。堆轉儲進一步回答物件由誰保留，適合在可控例項取樣。

## 怎樣確認改動有效？

例如懷疑本地快取隨請求累積，就保持相同的請求資料、併發、JDK、收集器和堆上限，先比較預熱結束後的 Full GC 後堆基線。用本地 32 MiB G1 堆試驗，每輪寫入相同數量的緩衝區，並在每輪結束顯式發起 GC 讀取基線。這個實驗中，累計保留的那組回收後堆使用量從約 5 MiB 漲到 21 MiB，固定容量的那組一直在約 5 MiB。

回到應用壓測，用自然執行日誌對比單位時間的 Full GC 次數、停頓總量和長停頓，同時核對吞吐、P99、錯誤率及記憶體使用。對於快取改動也檢查命中率和下游請求量，避免靠降低業務吞吐或增加下游開銷換取較少的停頓。

## 參考資料

- 國內：[美團技術團隊：Java 中 9 種常見的 CMS GC 問題分析與解決](https://tech.meituan.com/2020/11/12/Java-9-CMS-GC.html)： GC Cause 和顯式回收案例用於區分觸發原因及呼叫方依賴。
- 國內：[阿里雲開發者社群：排查並解決 G1GC 因物件提前晉升導致的老年代記憶體告警](https://developer.aliyun.com/article/1679483)：前後堆轉儲用於核對短期堆高與持續存活量增長的區別。
- 國內：[鄭天祺：JVM GC 日誌分析實戰](https://zhengtianqi.github.io/posts/%E5%9F%BA%E7%A1%80%E7%9F%A5%E8%AF%86/java/jvm/JVM%20GC%20%E6%97%A5%E5%BF%97%E5%88%86%E6%9E%90%E5%AE%9E%E6%88%98%EF%BC%9A%E4%BB%8E%E6%97%A5%E5%BF%97%E5%88%B0%E8%B0%83%E4%BC%98%E5%86%B3%E7%AD%96.html)： Full GC 日誌示例用於分讀觸發原因、回收前後佔用和耗時。
- 國內：[Kyrie17：頻繁 Full GC 問題排查](https://kyrie17.github.io/2023/08/02/%E9%A2%91%E7%B9%81FullGC%E9%97%AE%E9%A2%98%E6%8E%92%E6%9F%A5/)：表示式編譯不斷生成類和類載入器的實際案例用於補充元空間排查方向。
- 國外：[Oracle JDK 21：G1 調優指南](https://docs.oracle.com/en/java/javase/21/gctuning/garbage-first-garbage-collector-tuning.html)：用於核對疏散失敗、顯式回收、堆壓力和 Humongous 物件的日誌線索。
- 國外：[Oracle JDK 21：記憶體洩漏排查](https://docs.oracle.com/en/java/javase/21/troubleshoot/troubleshooting-memory-leaks.html)：用於核對穩定負載下的回收後存活集和引用鏈證據。
- 國外：[Oracle JDK 21：jcmd 命令](https://docs.oracle.com/en/java/javase/21/docs/specs/man/jcmd.html)：用於核對物件統計的篩選引數和開銷。

---

## [Q-15836] CMS 與 G1 垃圾收集器有什麼區別？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-15836
- **考點聚焦**：併發回收與區域化管理。比較堆組織、回收階段、停頓目標和碎片處理，結合應用負載說明取捨。

## 核心回答

**以兩個收集器都可用的 HotSpot JDK 8 為例，CMS 主要併發標記和清理老年代，通常原地回收，可能留下碎片。G1 把堆劃成 Region，在停頓中把選中區域的存活物件疏散到其他區域，從而整塊回收，並按預測的成本控制每次收集範圍。** 兩者都有併發階段，也都會暫停應用執行緒。JDK 9 棄用 CMS，並在典型服務端配置中預設選 G1。JDK 14 移除了 CMS。

| 對比點         | CMS                                                                                                                                          | G1                                                                                                                                        |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 堆和回收範圍   | CMS 負責老年代，JDK 8 常與負責新生代的 ParNew 搭配。                                                                                         | 新生代和老年代由不同角色的 Region 組成。年輕代回收處理年輕區，Mixed 回收還處理一部分老區。                                                |
| 併發與暫停     | 初始標記、重新標記會暫停應用。大部分標記和清理與應用併發。                                                                                   | 全堆存活情況的大部分標記與應用併發。Young 和 Mixed 在暫停裡搬運選中區域的存活物件，重新標記也會暫停。                                     |
| 碎片與額外開銷 | 常規清理把死亡物件的空間放回空閒連結串列。存活物件留在原處，因此可能出現空閒總量夠、單塊卻不夠大的情況。                                         | 疏散成功後整個 Region 可複用，減少普通回收中的分散空洞。需要預留疏散空間，也有為跨區引用維護記憶集的開銷。超大物件還可能需要連續 Region。 |
| 停頓與退化     | 老年代要有餘量撐過併發回收。如果回收還沒結束空間就不足，或者分配找不到合適的空閒塊，可能出現 `concurrent mode failure`，進入停頓更長的回收。 | 依據歷史成本、回收價值和 `MaxGCPauseMillis` 軟目標來選擇回收範圍。疏散跟不上、堆空間壓力過高時，仍可能出現長停頓或觸發 Full GC。          |

## 舊服務從 CMS 切到 G1，要看哪些現象？

CMS 併發期間，應用還會讓一些已被標記為存活的物件變成不可達。這些浮動垃圾通常留到後續週期處理，老年代需要留出餘量。若 CMS 日誌經常出現 `promotion failed` 或 `concurrent mode failure`，可以結合老年代空間、物件晉升速度和長停頓一起看。G1 的疏散能緩解普通回收留下的分散空洞，但也需要看疏散失敗、Full GC 和維護跨區引用的成本。

即使堆上限是 16 GB，也要看分配速率、長壽命物件佔比、CPU 餘量和延遲目標。對仍能使用 CMS 的舊 JDK，若遷移是為了處理長尾，可先固定同一 JDK、堆上限、CPU 配額和請求負載，只換收集器及必要引數。對比應用 P99、吞吐、CPU、GC 暫停分佈和長暫停發生原因，再決定是否切換。升級到 JDK 14 及以後時，需從啟動配置移除 CMS 選項。

在 Zulu HotSpot 8u492 上用同一小堆分配程式切換收集器，CMS 日誌出現 `CMS Initial Mark`、`CMS Final Remark` 和 `CMS-concurrent-sweep`，G1 日誌出現 `G1 Evacuation Pause` 及 `(mixed)`。其中 G1 還記錄了 `to-space exhausted`，表示疏散時可用目標空間不足。

## 參考資料

- 國內：[美團技術團隊：Java 中 9 種常見的 CMS GC 問題分析與解決](https://tech.meituan.com/2020/11/12/Java-9-CMS-GC.html)：採用用碎片、晉升失敗和併發回收跟不上解釋長停頓的判據。
- 國內：[美團小亮：Java HotSpot G1 GC 的一些關鍵技術](https://tech.meituan.com/2016/09/23/g1.html)：採用記憶集開銷和基於成本選擇回收範圍的解釋。
- 國內：[JavaGuide：JVM 垃圾回收詳解](https://github.com/Snailclimb/JavaGuide/blob/main/docs/java/jvm/jvm-garbage-collection.md)：採用 CMS 併發標記清除與 G1 區域化疏散的基本對照。
- 國內：[架構驛站：Java 虛擬機器 G1 GC 調優解析](https://developer.volcengine.com/articles/7392435614862049319)：參考老服務切換收集器需要以業務負載驗證的決策方法。
- 國外：[Oracle JDK 8：Concurrent Mark Sweep Collector](https://docs.oracle.com/javase/8/docs/technotes/guides/vm/gctuning/cms.html)：核對 CMS 浮動垃圾、兩處典型暫停和併發模式失敗的條件。
- 國外：[Oracle JDK 8：Garbage-First Garbage Collector](https://docs.oracle.com/javase/8/docs/technotes/guides/vm/gctuning/g1_gc.html)：核對當時的 Region、Young/Mixed、回收集和暫停目標。
- 國外：[Oracle：從 JDK 8 遷移到後續版本](https://docs.oracle.com/en/java/javase/19/migrate/migrating-jdk-8-later-jdk-releases.html)：核對 G1 在 JDK 9 的預設變更和 CMS 在 JDK 14 的移除。

---

## [Q-3210] Spring MVC 的請求處理流程是什麼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3210
- **考點聚焦**：請求對映、適配與響應處理。DispatcherServlet按對映選Handler，經介面卡呼叫並執行引數繫結，處理返回值或檢視再寫響應；攔截器與異常解析貫穿相應階段。

## 核心回答

以 Servlet 棧的一次同步請求為例，**`DispatcherServlet` 負責排程，`HandlerMapping` 找處理器，`HandlerAdapter` 準備引數、執行處理器並處理返回值。** Spring MVC 根據返回值決定怎樣生成響應。有邏輯檢視名時，解析為 `View` 並用模型渲染頁面。標註 `@ResponseBody` 的普通返回值會透過合適的訊息轉換器寫入響應體。處理器執行前後可以執行攔截器，對映或處理過程中丟擲的異常通常交給 `HandlerExceptionResolver` 鏈處理。

## 一條請求如何到達 Controller？

1. Servlet 容器把匹配的請求交給 `DispatcherServlet`。它依次詢問 `HandlerMapping`，在註解式控制器中通常用 `RequestMappingHandlerMapping` 按路徑、HTTP 方法等條件找到方法及關聯攔截器。
2. `DispatcherServlet` 為找到的處理器選擇介面卡。鏈上的 `preHandle` 在呼叫控制器前執行。任何一個返回 `false`，後續攔截器和控制器都會跳過。
3. 對註解方法，`RequestMappingHandlerAdapter` 透過引數解析器準備入參。例如從路徑讀取 `@PathVariable`，從請求引數讀取 `@RequestParam`，再轉換成目標型別。它呼叫控制器方法，隨後由返回值處理器處理結果。
4. 正常同步呼叫完成後，`postHandle` 執行。對於有待渲染的 `ModelAndView`，`DispatcherServlet` 用 `ViewResolver` 解析邏輯檢視名，再由 `View` 結合模型渲染。若介面卡已經寫出響應體，就跳過檢視渲染。處理結束後，前置檢查成功的攔截器會收到 `afterCompletion`。

如果引數解析或控制器執行時丟擲異常，就會跳過正常的 `postHandle`。異常解析器可以呼叫匹配的 `@ExceptionHandler`，也能處理為錯誤狀態或檢視。`@ResponseBody` 的響應可能在 `postHandle` 前已經提交，需要統一包裝響應體時可在相應的 `ResponseBodyAdvice` 裡處理。

## 同樣返回字串，結果有什麼區別？

下面的方法可以放在已啟用 Spring MVC 的應用中。

```java
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseBody;

@Controller
public class ItemController {
    @GetMapping("/items/{id}")
    @ResponseBody
    public String detail(@PathVariable("id") long id, @RequestParam("limit") int limit) {
        return id + "/" + limit;
    }

    @GetMapping("/items/page")
    public String page(Model model) {
        model.addAttribute("count", 2);
        return "items";
    }
}
```

`GET /items/7?limit=2` 把路徑和查詢引數轉換為 `long` 和 `int`，響應體是 `7/2`。`GET /items/page` 則由框架把 `items` 當作邏輯檢視名，檢視使用模型中的 `count` 渲染頁面。後一個分支需要應用有相應的檢視配置。

## 參考資料

- 國內：[廖雪峰：手寫 Spring · 實現 MVC](https://liaoxuefeng.com/books/summerframework/web/mvc/index.html)：參考簡化框架裡按返回結果區分響應體和檢視，以及用 Servlet 模擬物件驗證流程。
- 國內：[星空與滄海：Spring Boot 2 學習筆記](https://www.cnblogs.com/xingkongcanghai/p/15196585.html)：參考介面卡解析引數、執行方法，以及處理異常時遍歷解析器的流程。
- 國內：[路人甲 Java：Spring MVC 原始碼解析](https://cloud.tencent.com/developer/article/1885277)：參考引數從不同請求位置提取、訊息轉換器寫響應和邏輯檢視渲染。
- 國內：[聞說社：Spring MVC 前端控制器處理流程](https://cloud.tencent.com/developer/article/2011795)：參考對映返回處理器執行鏈，以及 `preHandle` 短路和結果渲染位置。
- 國外：[Spring Framework 6.2.19：DispatcherServlet 原始碼](https://raw.githubusercontent.com/spring-projects/spring-framework/v6.2.19/spring-webmvc/src/main/java/org/springframework/web/servlet/DispatcherServlet.java)：核對同步呼叫中的分派、異常流程、檢視渲染和完成回撥。
- 國外：[Spring Framework 6.2.19：Return Values](https://raw.githubusercontent.com/spring-projects/spring-framework/v6.2.19/framework-docs/modules/ROOT/pages/web/webmvc/mvc-controller/ann-methods/return-types.adoc)：核對 `String` 檢視名、`@ResponseBody` 與訊息轉換器的處理。
- 國外：[Spring Framework 6.2.19：Interception](https://raw.githubusercontent.com/spring-projects/spring-framework/v6.2.19/framework-docs/modules/ROOT/pages/web/webmvc/mvc-servlet/handlermapping-interceptor.adoc)：核對三個攔截時點、響應提交和 `ResponseBodyAdvice`。

---

## [Q-41016] Java 建立執行緒有哪些方式？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-41016
- **考點聚焦**：區分執行緒抽象和任務提交。

## 核心回答

**`Thread` 代表執行執行緒，`Runnable` 和 `Callable` 描述執行緒執行的任務。** 直接啟動平臺執行緒，常用 `new Thread(task).start()`，也可以繼承 `Thread`、重寫 `run()` 後呼叫 `start()`。把任務提交給執行器時，執行緒的建立、複用和排程由執行器實現負責。

## 直接啟動執行緒

- **把任務傳給執行緒。** 用 `new Thread(runnable)` 建立平臺執行緒物件，再呼叫 `start()` 排程執行。任務也可以用 lambda 表達，把業務邏輯留在 `Runnable` 裡。
- **繼承 `Thread`。** 需要自定義執行緒子類時，可以重寫 `run()`，例項化後呼叫 `start()`。一個執行緒物件最多啟動一次。
- **建立虛擬執行緒。** Java 21 起可以用 `Thread.startVirtualThread(runnable)` 建立並啟動，或用 `Thread.ofVirtual().unstarted(runnable)` 先建立物件，再決定何時啟動。

對於由 `new Thread(runnable)` 建立的平臺執行緒，直接呼叫它的 `run()` 會在呼叫方當前執行緒執行任務。`start()` 則安排新的執行執行緒來執行任務。

## 交給執行器並取得結果

`Runnable.run()` 沒有返回值。`Callable<V>.call()` 可以返回 `V` 並宣告受檢異常。透過 `ExecutorService.submit(callable)` 提交後，呼叫方可以用 `Future.get()` 等待並取回結果，任務異常會由 `ExecutionException` 帶回。需要讓一個手動建立的執行緒執行 `Callable`，也可以用實現了 `Runnable` 的 `FutureTask` 包裝它。

固定大小的執行緒池可以讓同一工作執行緒執行多個任務。Java 21 的 `Executors.newVirtualThreadPerTaskExecutor()` 則為每個提交的任務啟動一個新虛擬執行緒。兩種執行器的提交方式相同，承載任務的執行緒策略不同。

## Java 21 示例

```java
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class ThreadDemo {
    public static void main(String[] args) throws InterruptedException, ExecutionException {
        Thread caller = Thread.currentThread();
        Thread worker = new Thread(() -> {
            String where = Thread.currentThread() == caller ? "caller" : "worker";
            System.out.println(where);
        });

        worker.run();
        worker.start();
        worker.join();

        try (ExecutorService executor = Executors.newSingleThreadExecutor()) {
            Callable<Integer> countTasks = () -> List.of("review", "ship").size();
            Future<Integer> result = executor.submit(countTasks);
            System.out.println(result.get());
        }
    }
}
```

依次輸出 `caller`、`worker` 和 `2`。前兩行來自同一個任務，分別由呼叫方執行緒和新執行緒執行。第三行是執行器透過 `Future` 返回的任務結果。

## 參考資料

- 國內：[廖雪峰：Java 多執行緒設計模式](https://liaoxuefeng.com/blogs/all/2008-10-10-java-multi-thread/index.html)：採用構造時傳入 `Runnable`、繼承 `Thread` 及直接呼叫 `run()` 的對照。
- 國內：[北京大學裘宗燕：執行緒的建立形式](https://math.pku.edu.cn/teachers/qiuzy/plan/slides/plan09-1.pdf#page=13)：借鑑 `start()`、`join()` 與把作業交給執行器的區別。
- 國內：[JavaGuide：Java 執行緒池詳解](https://github.com/Snailclimb/JavaGuide/blob/main/docs/java/concurrent/java-thread-pool-summary.md)：採用任務、執行器和 `Future` 的關係，說明如何取得返回值及使用 `FutureTask`。
- 國內：[aneasystone：Java 21 新特性筆記](https://github.com/aneasystone/weekly-practice/blob/main/notes/week055-java-21-notes-2/README.md)：參考 Java 21 虛擬執行緒建立和啟動的兩個入口。
- 國外：[Java SE 21：Thread](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Thread.html)：核對構造、啟動、直接呼叫平臺執行緒的 `run()` 和虛擬執行緒的入口。
- 國外：[Java SE 21：ExecutorService](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/ExecutorService.html)：核對 `submit()`、`Future` 和執行器的關閉。
- 國外：[Java SE 21：Executors](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/Executors.html)：核對執行緒複用和每任務新虛擬執行緒的策略。

---

## [Q-0454] ArrayList 與 LinkedList 的基礎機制。

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0454
- **考點聚焦**：連續儲存、節點連結與訪問成本。ArrayList 連續陣列隨機訪問快、擴容搬遷；LinkedList 節點連結插刪需先定位且額外指標多，不能籠統說插刪總更快。

## 核心回答

**`ArrayList` 用可擴容的引用陣列，按下標訪問快。`LinkedList` 用雙向連結串列，已經定位到節點時，插入和刪除只需修改相鄰連結。** 如果新增或刪除前仍要按下標走到連結串列中間，定位已經花了線性時間。儲存經常展示、按下標讀取或在尾部追加的任務列表，通常用 `ArrayList`。

| 操作                            | `ArrayList`                                                | `LinkedList`                                                  |
| ------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------- |
| `get(i)`、`set(i, value)`       | $O(1)$，直接按下標訪問。                                   | 最壞 $O(n)$，從較近的一端沿節點找過去。                       |
| 尾部追加                        | 攤銷 $O(1)$。擴容時要複製原陣列中的引用，單次可達 $O(n)$。 | $O(1)$，直接接到尾節點。                                      |
| 在中間按下標插入、刪除          | $O(n)$，位置確定後還要搬動後半段引用。                     | 最壞 $O(n)$，先定位節點，再用 $O(1)$ 修改連結。               |
| 已拿到對應位置的 `ListIterator` | 編輯中間位置仍需搬動後續引用。                             | 在當前迭代位置插入或刪除上次訪問的元素時，連結更新是 $O(1)$。 |

兩種實現都儲存元素引用。`ArrayList` 的陣列槽連續，元素物件本身可以散在堆裡。`LinkedList` 每個節點還要儲存前驅和後繼連結。順序遍歷都可用迭代器線上性時間內完成。對 `LinkedList` 從 0 到 $n-1$ 反覆呼叫 `get(i)`，總代價是 $O(n^2)$。

## ArrayList 怎樣擴容？

以 OpenJDK 21 為例，無參建立時使用共享的空陣列，第一次逐項新增時分配 10 個槽位。裝滿後再新增，常規增長優先增加約一半容量。批次加入需要更多空間時，新容量至少要滿足本次需求。擴容複製的是引用。Java API 保證尾部追加的攤銷複雜度，具體增長比例取決於實現。

已知會匯入一批任務時，可以用帶初始容量的構造器，或在追加前用 `ensureCapacity(n)` 預留空間。`size()` 仍是已經加入的元素個數。

## 任務插隊與取隊首

若業務需要沿列表遍歷並在當前位置反覆編輯，可以用 `LinkedList` 的 `ListIterator`。直接呼叫 `listIterator(i)` 跳到連結串列中間，也要先定位。若任務只需入隊、取隊首，可使用 `Deque` 介面配合 `ArrayDeque`。它的兩端操作通常是攤銷 $O(1)$，元素須為非空。

```java
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.LinkedList;
import java.util.List;
import java.util.ListIterator;

public class TaskLists {
    public static void main(String[] args) {
        List<String> tasks = new LinkedList<>(List.of("review", "ship"));
        ListIterator<String> editor = tasks.listIterator();
        editor.next();
        editor.add("triage");
        System.out.println(tasks);

        Deque<String> queue = new ArrayDeque<>(tasks);
        System.out.println(queue.pollFirst());
    }
}
```

先輸出 `[review, triage, ship]`，再輸出 `review`。第一步在迭代器所在位置插入，第二步按佇列順序取出最前面的任務。

## 參考資料

- 國內：[卡碼筆記：ArrayList 擴容機制](https://notes.kamacoder.com/java/arraylist-resize.html)：借鑑無參構造延遲分配與優先增長量、最少增長量的說明。
- 國內：[Jitwxs：Java 集合框架](https://github.com/jitwxs/jitwxs.github.io/blob/master/b2a8247c.html)：借鑑先估計容量來減少陣列複製的用法。
- 國內：[Baakarshan：List 實現](https://baakarshan.github.io/language-core/java-collection/list/)：參考把按下標定位和已經定位後的連結更新分別計入複雜度。
- 國內：[鄧俊輝：《資料結構與演算法》（Java 描述）](https://dsa.cs.tsinghua.edu.cn/~deng/ds/dsaj/dsaj.pdf#page=112)：採用 `ListIterator` 像游標一樣停在兩個元素之間的解釋。
- 國外：[OpenJDK 21：ArrayList 原始碼](https://github.com/openjdk/jdk21u/blob/master/src/java.base/share/classes/java/util/ArrayList.java)：核對 `ensureCapacity()`、陣列複製和按下標的操作。
- 國外：[OpenJDK 21：LinkedList 原始碼](https://github.com/openjdk/jdk21u/blob/master/src/java.base/share/classes/java/util/LinkedList.java)：核對從較近端遍歷、迭代器持有節點及修改連結。
- 國外：[Java SE 21：ArrayDeque](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/ArrayDeque.html)：核對佇列介面、兩端操作複雜度以及空值邊界。

---

## [Q-0068] Spring Bean 的生命週期是什麼？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0068
- **考點聚焦**：Bean 建立、擴充套件與銷燬。例項化、注入依賴後執行初始化回撥和後處理，容器管理使用與銷燬；代理可能由後處理器產生。

## 核心回答

`Spring Bean` 的生命週期，可以概括為**建立例項 → 注入依賴 → 初始化及後處理 → 使用 → 銷燬回撥**。要區分“物件已經建立”和“`Bean` 已經初始化完成、可以交給業務使用”。

以 `Spring Framework` 6.2 中普通 `Bean` 的建立流程為例：

1. **建立例項**：根據 `Bean` 定義，透過構造方法、工廠方法等建立物件。構造器注入的依賴在這一階段解析並傳入。
2. **填充屬性**：處理欄位、`Setter` 等位置的依賴注入及配置值。
3. **初始化及後處理**：呼叫適用的 `Aware` 回撥，執行初始化前置處理鏈，再執行初始化方法，最後執行初始化後置處理鏈。常見初始化回撥順序是 `@PostConstruct` → `InitializingBean.afterPropertiesSet()` → 自定義 `initMethod`。
4. **交給業務使用**：容器暴露最終 `Bean`；如果需要 `AOP`，最終得到的可能是代理物件。單例通常會被快取，後續獲取時複用。
5. **銷燬回撥**：對於容器負責銷燬的 `Bean`，在正常關閉容器等相應時機，依次執行適用的 `@PreDestroy` → `DisposableBean.destroy()` → 自定義 `destroyMethod`，釋放連線、執行緒等資源。

這些回撥只有實現介面或作了相應配置時才會執行。`prototype` `Bean` 也會經歷建立和初始化，但交給呼叫方後，`Spring` 不再負責呼叫它的銷燬回撥。

## 進一步解釋

### 初始化前後都做了什麼？

`Aware` 介面用於向 `Bean` 提供容器資訊，例如 `BeanNameAware` 獲得名稱，`BeanFactoryAware` 獲得所屬工廠。它們與業務依賴注入的目的不同，不必為了普通依賴都實現 `Aware`。

`BeanPostProcessor` 是容器擴充套件點，可以檢查、修改甚至包裝處理到的 `Bean`。它的 before/after 指的是初始化方法前後，不是構造方法前後；例項化階段還有其他擴充套件介面。

**`@PostConstruct` 本身就在初始化前置處理鏈中被觸發**，通常由 `CommonAnnotationBeanPostProcessor` 處理，不能把它畫成“所有前置處理器執行完後的固定獨立階段”。`ApplicationContextAware` 等回撥同樣由相應後處理器觸發，各處理器的相對順序還取決於註冊和排序規則。

配置了多種初始化或銷燬機制，且它們指向不同方法時，才按上述順序分別呼叫；同一方法被重複配置時會避免重複呼叫。業務通常選擇一種清晰的回撥方式即可，不需要為了完整展示而把所有介面都實現一遍。`Spring` 6 使用的是 `jakarta.annotation.PostConstruct`、`jakarta.annotation.PreDestroy`。

### 構造方法裡和初始化方法裡，各適合做什麼？

構造方法適合接收必需依賴、建立物件自身不變條件。欄位和 `Setter` 注入此時尚未完成，因此不能在構造方法裡假定這些欄位已經可用。

初始化回撥適合在依賴注入後做必要校驗及有限的準備工作。例如一個參考服務透過構造器接收 DAO，隨後在初始化回撥中檢查配置、建立少量只讀對映；如果它持有自己建立的客戶端或執行器，則在銷燬回撥中關閉。這是生命週期的使用示例，不代表每個 `Bean` 都需要預載入或建立執行緒。

普通初始化回撥作用於正在初始化的目標物件。不要因為類上有事務註解，就認為 `@PostConstruct` 內部呼叫本類方法一定會經過事務代理；需要代理能力的業務應放到合適的呼叫邊界。

## 常見追問

**`Bean` 生命週期和 `Spring` 容器啟動流程是一回事嗎？**

`Bean` 生命週期關注一個例項如何從建立走到可用、再釋放資源；容器啟動還包括讀取和註冊 `Bean` 定義、執行工廠後處理器、註冊 `Bean` 後處理器、建立非懶載入單例等。

`BeanFactoryPostProcessor` 主要處理 `Bean` 定義等配置後設資料，`BeanPostProcessor` 主要處理 `Bean` 例項。不能把前者當成每建立一個普通 `Bean` 都必須執行的一步。

**所有 `Bean` 都在容器啟動時建立、關閉時銷燬嗎？**

不是。常規非懶載入單例通常在容器啟動時建立；懶載入單例一般在需要時建立，也可能因其他 `Bean` 的依賴而提前建立。`prototype` 按請求建立並由使用方處理後續資源清理；`request`、`session` 等作用域則有自己的結束時機。銷燬回撥是資源清理機制，也不等於立即觸發 `JVM` 垃圾回收。

## 參考資料

- 國內：[JavaGuide：Spring 常見面試題總結](https://javaguide.cn/system-design/framework/spring/spring-knowledge-and-questions-summary.html)：採用例項化、屬性填充、初始化和註冊銷燬回撥的主線，幫助區分物件建立與 Bean 初始化完成。
- 國內：[pdai：Spring IOC 實現原理詳解之 Bean 例項化](https://www.cnblogs.com/pengdai/p/16421879.html)：採用從 Bean 定義取得例項、單例與 prototype 管理範圍的分析，說明 Bean 生命週期與容器啟動、作用域之間的關係。
- 國內：[尋覓 beyond：Spring Bean 生命週期的各階段介紹](https://www.cnblogs.com/-beyond/p/13188675.html)：採用 Aware 與 BeanPostProcessor 的分步示例，解釋 Bean 自身回撥與容器後處理器的作用物件。
- 國外：[Spring Framework 6.2：Customizing the Nature of a Bean](https://docs.spring.io/spring-framework/reference/6.2/core/beans/factory-nature.html)：依據初始化與銷燬回撥的順序、同名方法去重和目標物件初始化，說明正文中回撥組合及 AOP 代理的邊界。
- 國外：[Spring Framework 6.2：Container Extension Points](https://docs.spring.io/spring-framework/reference/6.2/core/beans/factory-extension.html)：依據 BPP 的前後處理、代理包裝與 BFPP 的職責，說明正文中例項後處理和容器配置準備不能混為固定生命週期步驟的原因。

---

## [Q-2443] JVM 類載入完整過程與雙親委派核心邏輯是什麼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2443
- **考點聚焦**：類載入階段與父級委派。類依次經歷載入、驗證、準備、解析和初始化；載入請求優先委派父載入器，父無法載入再由當前載入器嘗試。

## 核心回答

**類從位元組資料變成可用的執行時型別，要經過載入、連結和初始化。雙親委派主要決定載入這一步由誰來完成。**

載入時，類載入器根據二進位制類名取得位元組，JVM 建立對應的執行時型別。連結包括驗證、準備和解析。驗證檢查類檔案及位元組碼是否符合約束，準備為類變數建立儲存並設定預設值，解析把符號引用定位到實際的類、欄位或方法。解析可以按需發生。初始化再按規定執行靜態欄位賦值和靜態程式碼塊。普通靜態整數顯式寫了 8080，準備階段先是 0，初始化完成後才是 8080。

預設 `ClassLoader.loadClass()` 會先查當前載入器是否已有該名稱的載入記錄，沒有就委託父載入器，再由父載入器繼續處理。父級找不到時，當前載入器才呼叫自己的 `findClass()`。這樣，同一委派鏈上的程式碼可以複用父載入器定義的公共型別。

## 用配置類區分各個階段

假設有一個類 `Flags`，包含普通靜態欄位 `static int port = 8080;`，以及一個載入配置的靜態程式碼塊。

| 階段   | JVM 此時做什麼                                                                                                        |
| ------ | --------------------------------------------------------------------------------------------------------------------- |
| 載入   | 按名稱找到類的二進位制資料，建立執行時型別，自定義載入器通常透過 `defineClass()` 定義它                                 |
| 驗證   | 檢查類檔案格式、位元組碼及型別約束，拒絕不符合要求的表示                                                                |
| 準備   | 為類變數建立儲存，給 `port` 賦預設值 0，此時沒有執行它的賦值表示式                                                    |
| 解析   | 例如位元組碼透過名稱和描述符引用另一個類的方法，JVM 在解析時確定對應目標                                                |
| 初始化 | 在首次主動使用需要初始化的類時，執行類初始化流程。先處理應先初始化的父類，再讓 `Flags.port` 變為 8080，執行靜態程式碼塊 |

可以讓程式先透過 `Class.forName(name, false, loader)` 得到 `Class` 物件。這個呼叫不會主動要求初始化，所以拿到物件時不應依賴靜態程式碼塊已經執行。隨後首次讀取 `Flags.port` 這種非編譯期常量的靜態欄位時，才會觸發所需的初始化。讀取已內聯的編譯期常量則可能完全不觸發宣告類的初始化。

## 父級委派實際解決什麼？

先看預設 `loadClass()` 的搜尋路徑。父級找到類時直接返回，當前載入器只在父級找不到時才嘗試自己定義。

```mermaid
flowchart TB
    accTitle: 默认 loadClass 的父级委派顺序
    A["当前加载器收到类加载请求"] --> B{"已有加载记录？"}
    B -->|"有"| F["返回已找到的类"]
    B -->|"没有"| C["委托父加载器；无父级时查引导加载器"]
    C --> D{"父级找到？"}
    D -->|"找到"| F
    D -->|"找不到"| E["当前加载器调用 findClass"]
```

例如宿主應用與兩個外掛共享介面 `example.Renderer`。外掛的載入器先委託父載入器，公共介面由同一個父載入器定義，因此宿主可以把外掛物件當作自己的 `Renderer` 使用。外掛內部依賴仍可由各自載入器定義，得到彼此獨立的型別。

在 JVM 中，類身份由**二進位制類名與定義它的類載入器**共同決定。同名介面如果被兩個隔離的載入器各定義一遍，就可能在強制轉換時出現 `ClassCastException`。排查時除了列印類名，還可以列印兩邊的定義載入器。

## 常見追問

**只重寫 `findClass()` 能改變委派順序嗎？** 預設 `loadClass()` 仍先委派。只重寫 `findClass()` 可以改位元組來源，例如從外掛包取資料。確實需要按包實現子優先時，容器才會設計自己的載入策略。

## 參考資料

- 國內：[JavaGuide：類載入過程詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/jvm/class-loading-process.md)：參考驗證、準備、解析和初始化的階段劃分，用普通靜態欄位區分預設值和顯式賦值。
- 國內：[JavaGuide：類載入器詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/jvm/classloader.md)：借鑑共享父載入器和外掛隔離的說明，解釋同名類轉換為何可能失敗。
- 國內：[卡碼筆記：類載入機制](https://notes.kamacoder.com/java/class-loading.html)：採用解析可在真正使用符號引用時進行的追問，說明五個階段並非必須以固定時間點完成。
- 國內：[程式設計進階網：類載入與雙親委派](https://yccoding.com/pages/051910/)：參考其中的已有記錄、父級委託、再由本級查詢的分支，核對重寫 `findClass()` 的用途。
- 國外：[Oracle：Java SE 25 JVM 規範第 5 章](https://docs.oracle.com/javase/specs/jvms/se25/html/jvms-5.html)：核對執行時型別身份、預設初始化、解析的時機和主動使用觸發條件。
- 國外：[Oracle：Java SE 25 ClassLoader API](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/ClassLoader.html)：核對預設 `loadClass()` 的搜尋順序與 `findClass()` 的擴充套件位置。

---

## [Q-2822] 方法過載與重寫有什麼區別？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2822
- **考點聚焦**：引數繫結與動態分派。過載在同一方法名下以引數列表區分、通常編譯期選擇；重寫在子類提供父方法的新實現，動態分派按實際物件型別決定。

## 核心回答

以 Java 為例，**過載解決呼叫哪個方法簽名，重寫解決執行這個例項方法的哪個實現。** 多個方法同名但引數列表不同，就能形成過載。編譯器依據接收者與參數列達式的編譯期型別，從可用的方法中選出適用的簽名。子類可以重寫繼承關係中的例項方法。對普通動態分派呼叫，簽名已經選定，執行時再根據接收者物件的實際型別選擇實現。

| 判斷點   | 過載（overload）                                                 | 重寫（override）                                                                                                                         |
| -------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| 宣告關係 | 同名，引數型別、個數或順序有區別，可來自同一個類或它繼承的方法。 | 子類提供父類或介面例項方法的實現，常見寫法是方法名和引數型別一致，並加 `@Override` 檢查。                                                |
| 返回值   | 單獨改返回型別無法構成過載。                                     | 引用返回值可改為相容的更具體型別，例如從 `Number` 改成 `Integer`。                                                                       |
| 其他限制 | 編譯器按引數匹配選擇適用的方法。候選無法區分時會報歧義。         | 訪問許可權不能縮小，也不能新增父方法約定之外的受檢異常。`static` 同簽名方法屬於隱藏，`final` 方法禁止重寫，父類的 `private` 方法不被繼承。 |

## 同一次呼叫能遇到兩者嗎？

可以。讓接收者的宣告型別和實際型別不同，再用同一個實參物件切換它的編譯期型別。

```java
public class DispatchDemo {
    static class Parent {
        String format(Object x) { return "Parent:Object"; }
        String format(String x) { return "Parent:String"; }
    }

    static class Child extends Parent {
        @Override
        String format(Object x) { return "Child:Object"; }
    }

    public static void main(String[] args) {
        Parent receiver = new Child();
        Object argument = "hello";

        System.out.println(receiver.format(argument));
        System.out.println(receiver.format((String) argument));
    }
}
```

第一行輸出 `Child:Object`。編譯器看到實參的型別是 `Object`，選中 `format(Object)`。執行時接收者是 `Child`，所以執行它的重寫。第二行輸出 `Parent:String`。顯式轉換使實參表示式的型別成為 `String`，編譯器選擇 `format(String)`。`Child` 沒有重寫這個簽名，因此執行繼承來的實現。

這兩次呼叫接收者和實參的實際物件都相同。改變實參的編譯期型別可以改變所選過載。執行時只沿著已經選定的簽名尋找實現。

## 參考資料

- 國內：[JavaGuide：Java 基礎面試題總結](https://github.com/Snailclimb/JavaGuide-Interview/blob/master/docs/java/java-basis.md)：過載與重寫章節用於核對宣告約束及返回值特例。
- 國內：[廖雪峰：多型](https://liaoxuefeng.com/books/java/oop/basic/polymorphic/index.html)：父類引用指向子類物件示例用於解釋動態分派。
- 國內：[清華大學出版社：設計模式教材試讀](https://www.tup.tsinghua.edu.cn/upload/books/yz/100529-01.pdf#page=10)：父子類同名方法案例用於核對改變引數型別對過載選擇的影響。
- 國內：[Dunwu：Java 基礎（一）](https://github.com/dunwu/waterdrop/blob/main/docs/01.Java/JavaCore/%E9%9D%A2%E8%AF%95/%5BJavaCore%5D%5B%E9%9D%A2%E8%AF%95%5D%E5%9F%BA%E7%A1%80%EF%BC%88%E4%B8%80%EF%BC%89.md)：重寫示例與擴充套件說明用於核對方法呼叫的兩階段選擇及靜態方法隱藏。
- 國外：[Java SE 21 語言規範：重寫與隱藏](https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html#jls-8.4.8)：用於核對返回型別、訪問許可權、受檢異常和靜態方法。
- 國外：[Java SE 21 語言規範：方法呼叫表示式](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.12)：用於核對先解析簽名、再按實際接收者尋找實現的順序。
- 國外：[Java SE 21 虛擬機器規範：invokevirtual](https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-6.html#jvms-6.5.invokevirtual)：用於核對位元組碼中的方法描述符及執行時選擇方式。

---

## [Q-17842] Java 的 String、StringBuilder 與 StringBuffer 有什麼區別？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-17842
- **考點聚焦**：可變性、拼接與同步。比較字串不可變和可變緩衝的行為，結合單執行緒與併發使用說明選擇及複合操作邊界。

## 核心回答

**`String` 是不可變的字串。`StringBuilder` 和 `StringBuffer` 都是可變的字元序列，區別在於對同一個例項的併發訪問。** 單個執行緒內反覆拼接，通常用 `StringBuilder`。多個執行緒必須共用一個可變緩衝區、每次操作可以獨立完成時，可以用 `StringBuffer`。最終需要返回或傳遞文字，就用 `String`。

| 型別            | 內容能否改變                                             | 使用場景                                                                       |
| --------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `String`        | 建立後內容固定。拼接得到一個結果，原物件的內容保持原樣。 | 普通文字、返回值或跨執行緒共享的字串值。少量拼接直接寫 `+` 通常更清楚。        |
| `StringBuilder` | `append()`、`insert()` 等修改當前例項。呼叫不自帶同步。  | 在一個方法或執行緒內累積結果，例如迴圈拼接報告的各行，結束後呼叫 `toString()`。  |
| `StringBuffer`  | 同樣修改當前例項，對單個例項的方法操作提供必要的同步。   | 多個執行緒確實要訪問同一個字元緩衝區，每次 `append()` 等呼叫可以獨立處理的場合。 |

## 為什麼迴圈裡經常用 StringBuilder？

在迴圈外建立一個緩衝區，每輪把新內容追加進去，積累結束後轉成 `String`。用 `result += part` 逐輪拼接時，每輪都要得到包含此前全部內容的結果，字首越長，反覆處理的字元通常越多。一條短的 `+` 表示式可以直接保留。例如 JDK 21 的 `javac` 會為非常量字串拼接使用 `invokedynamic` 呼叫點，實際策略由執行時選擇。

```java
public class BuildReport {
    public static void main(String[] args) {
        String prefix = "job";
        String label = prefix + "-42";
        System.out.println(prefix + " / " + label);

        StringBuilder report = new StringBuilder();
        report.append("queued");
        String snapshot = report.toString();
        report.append(" -> running");
        System.out.println(snapshot);
        System.out.println(report);
    }
}
```

依次輸出 `job / job-42`、`queued`、`queued -> running`。第一次轉換得到的字串保有當時的內容，可以繼續修改緩衝區來生成下一份結果。

## StringBuffer 的同步能保護哪些操作？

同步範圍是對**同一個緩衝區的一次方法呼叫**。比如要求“緩衝區為空才追加標題”，執行緒 A 和 B 都可能在 `length()` 讀到零，然後各自完成 `append()`，結果追加兩次。需要把檢查和修改放進同一個 `synchronized (buffer)` 塊。類似地，`buffer.append(a).append(b)` 是兩次呼叫，其他執行緒可能在中間插入內容。

如果追加的來源本身也是另一份被多個執行緒修改的可變字元序列，呼叫者還要保證讀取時來源穩定，例如由來源先生成一個 `String` 快照。常見的日誌或報告場景可以讓每個任務用自己的 `StringBuilder` 拼完一整條，再交付不可變的 `String`。

## 參考資料

- 國內：[JavaGuide：Java 基礎常見面試題](https://github.com/Snailclimb/JavaGuide/blob/main/docs/java/basis/java-basic-questions-02.md)：採用從可變性、同步行為和適用場景比較三個型別的思路。
- 國內：[阿里巴巴 Java 開發手冊](https://techforum-img.cn-hangzhou.oss-pub.aliyun-inc.com/1528269849853/Java_manual.pdf#page=11)：採用迴圈外準備緩衝區、迴圈內呼叫 `append()` 的實踐。
- 國內：[廖雪峰：StringBuilder](https://liaoxuefeng.com/books/java/oop/core/string-builder/index.html)：採用連續追加後透過 `toString()` 取得結果，以及保留簡短 `+` 表示式的說明。
- 國內：[清華大學出版社：常用 Java 類樣章](https://www.tup.tsinghua.edu.cn/upload/books/yz/097226-01.pdf#page=5)：參考用逐項拼接展示可變緩衝區及兩種緩衝區的同步差別。
- 國外：[Java SE 21：String](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html)：核對不可變、共享物件和拼接實現由編譯器選擇的語義。
- 國外：[Java SE 21：StringBuilder](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/StringBuilder.html)：核對無同步保證、原位追加與轉換後內容獨立的行為。
- 國外：[Java SE 21：StringBuffer](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/StringBuffer.html)：核對同一例項的單次同步和呼叫者須保證可變來源穩定的邊界。

---

## [Q-3451] AOP 有哪些具體使用場景？

- **難度**：基礎 ｜ **題型**：專案深挖 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3451
- **考點聚焦**：橫切邏輯與切點、異常語義。事務、審計、計時等橫切邏輯可由切面統一包圍方法；說明切點與異常路徑，並檢查自呼叫或代理邊界是否讓切面失效。

## 核心回答

AOP 適合在多個方法周圍統一執行的邏輯。Spring 專案中常見的是用 `@Transactional` 管理事務，用操作註解記錄審計，用環繞通知採集耗時和異常。切點定義哪些呼叫需要處理，通知定義前後做什麼。例如訂單服務的計時切面只匹配標記過的方法，正常返回時保留業務結果，丟擲異常時也記錄耗時，並讓原異常繼續向外傳播。

## 哪些邏輯放在哪裡？

| 場景       | 放置位置                                             | 要驗證的結果                                                             |
| ---------- | ---------------------------------------------------- | ------------------------------------------------------------------------ |
| 宣告式事務 | 在一個業務用例的服務入口標記 `@Transactional`        | 扣庫存和建立訂單在預定事務中提交。滿足回滾規則的異常會撤銷該事務修改     |
| 操作審計   | 用明確的操作註解選中改價或取消訂單等入口             | 儲存操作人、動作、目標及結果。需要記錄已提交的狀態時，以真實事務提交為準 |
| 方法計時   | 在關鍵同步業務方法外包一層環繞通知                   | 成功和異常路徑各計一次。指標標籤用有限的操作名和結果型別                 |
| 許可權校驗   | 用方法級授權保護受限入口，並在資料訪問層檢查資源範圍 | 拒絕後方法未執行。資源歸屬校驗覆蓋其他呼叫入口                           |

以美團公開的配送操作日誌為例，它用方法註解指定需要留痕的行為，結合模板生成操作記錄。診斷日誌可以描述呼叫經過了哪一步，審計則要回答誰對哪個物件做了什麼。訂單編號可以進入有訪問控制的審計記錄，放進指標標籤會為每筆訂單產生新的時間序列。涉及隱私的欄位應按審計欄位範圍和脫敏策略處理。

## 訂單提交方法怎樣計時？

假設同步的 `CheckoutService.submit()` 由另一個 Bean 呼叫，並標記 `@TrackCheckout`。環繞通知只呼叫一次 `proceed()`。下例中的 `stats` 是注入的計時元件，耗時單位是納秒。

```java
@Around("@annotation(example.checkout.TrackCheckout)")
public Object timeCheckout(ProceedingJoinPoint call) throws Throwable {
    long start = System.nanoTime();
    boolean returned = false;
    try {
        Object result = call.proceed();
        returned = true;
        return result;
    } finally {
        stats.record("checkout.submit", returned ? "returned" : "thrown", System.nanoTime() - start);
    }
}
```

`returned` 只表示方法正常返回。若業務用返回值表達拒絕，需要為這類結果另做分類。計時元件應為輕量、失敗可隔離的統計路徑，避免採集故障覆蓋業務結果。若方法返回 `CompletableFuture` 或響應式物件，這個切面只量到方法返回，需要在任務完成或訊號終止時採集最終耗時。

## 怎樣確認切面和業務語義都生效？

透過容器拿到服務代理，從另一個 Bean 發起呼叫，分別檢查正常與異常路徑。對 Spring AOP 代理，同類方法透過 `this` 呼叫標記過的方法時，內部呼叫繞過代理，可把被切入的方法移到單獨的 Bean。多個切面同時匹配時，要明確計時是否包含事務提交，以及業務審計要求的是嘗試記錄還是提交完成記錄。已提交審計若要求可靠落盤，可在同一事務寫入審計記錄或待交付事件，避免把方法正常返回當成持久化證據。

## 參考資料

- 國內：[美團技術團隊：如何優雅地記錄操作日誌？](https://tech.meituan.com/2021/09/16/operational-logbook.html)：參考配送場景、操作物件和註解模板的職責。
- 國內：[JavaGuide：IoC 與 AOP](https://javaguide.cn/system-design/framework/spring/ioc-and-aop.html)：參考把多個方法重複承擔的記錄工作集中到切點與通知。
- 國內：[騰訊雲開發者社群：透過開發日誌記錄來學習 AOP](https://developer.cloud.tencent.com/article/2316029)：參考介面場景中按註解選取方法，以及執行前後採集資訊的結構。
- 國內：[騰訊雲開發者社群：Micrometer 與 MeterRegistry 的整合實踐](https://cloud.tencent.com/developer/article/2560717)：參考有限指標標籤和通用指標記錄方式。
- 國外：[Spring Framework：Declaring Advice](https://docs.spring.io/spring-framework/reference/core/aop/ataspectj/advice.html)：核對環繞通知如何呼叫目標、保留返回值，以及通知順序。
- 國外：[Spring Framework 6.2.19：Proxying Mechanisms](https://github.com/spring-projects/spring-framework/blob/v6.2.19/framework-docs/modules/ROOT/pages/core/aop/proxying.adoc)：核對外部呼叫與內部自呼叫能否經過代理。
- 國外：[Micrometer：Timers](https://docs.micrometer.io/micrometer/reference/concepts/timers.html)：參考耗時的計量單位、次數及呈現方式。

---

## [Q-0338] 事務註解在哪些情況下失效？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0338
- **考點聚焦**：代理生效條件與回滾語義。檢查是否經 Spring 代理、回滾異常是否匹配、資料庫操作是否在同一事務資源內；自呼叫和吞異常是常見原因。

## 核心回答

以 **`Spring Framework` 6.2、預設代理模式、普通 `JDBC`/`JPA` 本地事務**為例，事務註解“失效”通常要分成三類：**呼叫沒經過事務增強、回滾條件沒滿足、操作不在這筆事務的資源範圍內**。

常見場景有：

1. **沒有透過 `Spring` 的事務代理呼叫**：物件由自己 `new` 出來、未啟用事務基礎設施，或者同一個物件內部直接呼叫另一個事務方法。自呼叫繞過代理，被呼叫方法上的事務屬性不會得到這次增強。
2. **方法不能被當前代理正確攔截**：介面代理要求事務方法是代理介面中定義的 `public` 方法；`Spring` 6 的類代理預設還能支援 `protected`、包可見方法，但 `private` 方法無法這樣增強，`final` 方法也不能被類代理重寫增強。不能把“非 `public` 都失效”套到所有版本和代理型別。
3. **異常與回滾規則不匹配**：預設規則對 `RuntimeException`、`Error` 回滾，受檢異常預設不回滾；異常被內部捕獲並正常返回，攔截器也可能看不到失敗。還要檢查 `rollbackFor`、`noRollbackFor` 和全域性預設規則。
4. **執行緒或資源邊界變了**：新執行緒、非同步任務不會自動繼承呼叫執行緒的本地事務；多資料來源時選錯事務管理器，或資料庫訪問沒有使用其管理的資源，也不會獲得預期的整體回滾。
5. **傳播行為與預期不同**：例如 `SUPPORTS` 在沒有外層事務時可以不建立事務，`NOT_SUPPORTED` 會掛起已有事務。這是配置語義，不能一律當成註解故障。

## 自呼叫為什麼最容易誤判？

假設 `placeOrder` 直接呼叫同一物件的 `saveOrder`，只有後者標了 `@Transactional`。呼叫走的是目標物件的 `this`，不會重新經過代理，因此不會因後者的註解開啟事務。更清楚的做法是把完整的事務工作放到獨立服務，由呼叫方透過注入的代理進入，或明確使用程式設計式事務邊界。

但如果 `placeOrder` 已經透過代理開啟事務，`saveOrder` 使用同一受管理資源時，資料庫操作仍可能參與外層事務。此時失去的是 **`saveOrder` 上單獨宣告的事務語義**，例如它宣告的 `REQUIRES_NEW` 不會透過這次自呼叫生效，不能說裡面所有 `SQL` 必然沒有事務。

代理還需要完成初始化，因此不應依賴同一 Bean 的 `@PostConstruct` 呼叫觸發事務增強。`AspectJ` 位元組碼織入模式則不受同樣的自呼叫代理限制，需要與這裡討論的預設模式分開。

## 為什麼拋異常了仍可能不回滾？

先看異常是否越過事務攔截邊界，再看匹配到的回滾規則。

預設配置下，業務丟擲受檢異常，不會僅因為“拋了 `Exception`”就自動回滾。可以按業務語義配置具體的 `rollbackFor`；`Spring` 6.2 也支援把全域性預設回滾行為改成 `ALL_EXCEPTIONS`。因此排查時要看實際配置，不能只背預設值。

如果方法 `catch` 住異常、返回失敗碼，且事務沒有被標記為 `rollback-only`，事務可能正常提交。反過來，若內層已把共同事務標為 `rollback-only`，外層吞掉異常也不代表可以提交，提交時可能收到 `UnexpectedRollbackException`。**`catch` 與“不回滾”沒有無條件對應關係。**

## 執行緒和事務管理器要怎麼查？

普通 `PlatformTransactionManager` 事務主要繫結當前執行執行緒。把一部分寫入丟給執行緒池後，原執行緒回滾不會自動撤銷新執行緒的寫入；新執行緒若透過合適的事務代理進入，可以開啟自己的事務，但那是另一筆事務。響應式事務使用 `Reactor` 上下文，不能直接套用執行緒繫結的解釋。

多資料來源場景要確認 `transactionManager` 指定的管理器、實際執行 `SQL` 的資料來源和連線是否對應。一個普通本地事務也不會自動覆蓋另一資料庫、`HTTP` 呼叫或訊息傳送。

實際定位可以沿著“呼叫引用與代理→方法屬性→異常經過的邊界→所用執行緒和資料資源”檢查，再檢視事務開啟、參與、提交或回滾日誌。驗證回滾時，應從事務結束後的獨立查詢確認資料結果；只看方法返回失敗或日誌列印異常並不夠。

## 參考資料

- 國內：[JavaGuide：Spring 事務詳解](https://javaguide.cn/system-design/framework/spring/spring-transaction.html)：採用事務代理、自呼叫和註解引數部分，解釋事務增強在哪個呼叫邊界發生，以及 rollbackFor、傳播行為為什麼會影響結果。
- 國內：[碼力全開：全面解析 Spring 事務的失效以及如何避免](https://javaup.chat/hmdp-plus/tech-essentials/spring-transaction-failure/)：採用自呼叫、事務管理器和 Bean 建立場景，解釋正文中註解存在卻未經過事務基礎設施的幾類原因。
- 國內：[美團技術團隊·明輝：快取那些事](https://tech.meituan.com/2017/03/17/cache-about.html)：借鑑 Spring AOP 代理與 this 內部呼叫的解釋，說明正文中自呼叫繞過代理、事務屬性無法獲得本次增強的原因。
- 國外：[Spring Framework 6.2：Using @Transactional](https://docs.spring.io/spring-framework/reference/6.2/data-access/transaction/declarative/annotations.html)：採用代理模式、方法可見性、多事務管理器和 6.2 預設回滾配置，明確這些行為各自的版本與配置條件。
- 國外：[Spring Framework 6.2：Rolling Back a Declarative Transaction](https://docs.spring.io/spring-framework/reference/6.2/data-access/transaction/declarative/rolling-back.html)：採用異常到達事務基礎設施後的回滾判斷、規則匹配和 rollback-only 說明，解釋“有異常”為什麼不必然等於按預期回滾。

---

## [Q-0339] 垃圾回收演算法有哪些，如何實現？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0339
- **考點聚焦**：可達性判定與空間回收。先從根判斷可達物件，再標記清除、複製或整理空間；分別比較碎片、搬遷和額外記憶體成本。

## 核心回答

在 `Java` 面試語境下，常見的垃圾回收演算法有**標記—清除、複製和標記—整理**。回答時先分兩步：先判斷哪些物件需要保留，再決定怎樣回收空間。分代收集是在物件壽命不同的前提下組織回收的策略，`G1` 等垃圾收集器則是這些機制的具體實現。

判斷物件存活時，`HotSpot` 主要採用可達性分析：從執行緒棧、`JNI` 等位置持有的 `GC Roots` 引用出發，沿引用關係遍歷，找出仍然可達的物件。兩個物件即使互相引用，只要整體已經無法從根到達，也可以被回收；單純的引用計數則難以獨立處理這種迴圈引用。這裡討論普通物件的強可達性，軟、弱引用等還有各自的處理規則。

三種演算法分別透過清理死亡物件留下的空閒塊、複製存活物件到目標區域、移動整理存活物件來回收空間。取捨主要在碎片、預留空間與物件搬遷成本；分代和併發機制可以與它們組合，具體策略由收集器和負載決定。

## 三種回收演算法怎樣實現

三種回收演算法的主要區別是：

- **標記—清除**：先標記存活物件，再掃描待回收區域，把未標記物件佔用的空間交還給分配器，例如加入空閒塊管理結構。它不搬動存活物件，但空閒空間可能散落在多個位置，出現“總空閒空間夠，連續空間不夠”的碎片問題。清除不等於逐位元組把記憶體寫成零，也不等於立即歸還給作業系統。
- **複製**：把存活物件搬到另一片空間，修正指向這些物件的引用，然後整體回收原空間。複製過程中需要記錄物件的新位置，避免同一個物件被重複複製。回收後的空間較規整，對存活物件少的區域很合適；代價是需要目標空間，而且存活物件越多，搬遷工作通常越多。經典的半區複製會預留另一半空間，但不能據此說所有采用複製的收集器都只能使用一半堆。
- **標記—整理**：先標記存活物件，再確定新位置、搬遷物件並修正引用，使存活物件集中，釋放整理後的空閒空間。它能減少碎片，也不要求像經典半區複製那樣預留等大的另一半空間，但需要付出地址計算、物件移動和引用調整的成本，具體過程取決於實現。

例如，假設一個待回收區域中大部分物件都已死亡，複製少量存活物件就能整體釋放原區域；如果區域中大部分物件都還活著，搬遷成本就可能很高。演算法的成本要結合存活物件、引用關係和空間佈局判斷，不能簡單排一個永遠適用的效率順序。

## 分代收集如何組合這些演算法

分代收集利用的是“很多物件很快死亡，部分物件會存活很久”的經驗規律。常見做法是更頻繁地回收年輕物件，存活較久的物件再晉升到老年代，減少每次都處理整個堆的工作。

經典年輕代回收中，`Eden` 和一個 `Survivor` 區的存活物件可以複製到另一個 `Survivor` 區，必要時晉升老年代，隨後交換 `Survivor` 的角色。實際晉升受年齡、目標空間和收集器策略等因素影響，不能說所有物件都固定經過 15 次回收。

只回收年輕代時，還必須處理老年代指向年輕代的引用，否則可能誤回收仍被使用的物件。收集器會藉助寫屏障、卡表或記憶集等機制記錄相關資訊，避免每次都完整掃描老年代。這裡的寫屏障是 `GC` 跟蹤引用變化的機制。

老年代也並非只能採用清除或整理。例如，以 `JDK` 25 的 `G1` 為例，它將堆劃分為 `Region`，先獲取存活資訊，再在回收暫停中把選定 `Region` 的存活物件疏散到其他 `Region`，修正引用並釋放原區域；`Mixed GC` 還會包含部分老年代 `Region`。這說明“分代”與“複製”可以組合，不能把年輕代、老年代和某一種演算法永久繫結。

## 併發回收為什麼還需要停頓

併發標記期間，應用也在改變物件引用，收集器必須保證不會漏掉仍然存活的物件。`G1` 使用 `SATB` 等機制維護標記正確性，並在部分階段暫停應用執行緒完成必要工作。

因此，**併發 `GC` 不等於全程沒有停頓，`STW` 也不等於只用一個 `GC` 執行緒**。以 `G1` 為例，併發標記、並行疏散和短暫停頓會一起工作，停頓目標是盡力滿足的目標，不能當作每次回收的硬保證。

## 常見追問

**有垃圾回收，為什麼還會記憶體洩漏？**

`GC` 判斷的是物件是否仍然可達，不知道業務是否還需要它。長期存活的集合、快取或執行緒上下文如果一直持有不再需要的物件，這些物件仍然可達，`GC` 就不能隨意清除。處理時要找到並解除不必要的引用，而不是隻增加回收頻率。

**實際專案怎麼選擇？**

通常選擇和調優的是收集器，而不是自己指定某一步使用清除還是複製。要先確認 `JDK` 版本和實際收集器，再結合分配速率、存活資料量、堆與 CPU 預算，以及吞吐量和尾延遲目標觀察 `GC` 日誌。更低停頓可能需要更多併發工作或預留空間，沒有適合所有負載的固定選擇。

## 參考資料

- 國內：[JavaGuide：JVM 垃圾回收詳解](https://javaguide.cn/java/jvm/jvm-garbage-collection.html)：參考引用計數、可達性分析和三種基礎演算法的講解，組織正文中物件存活判斷、空間回收及分代組織的區別。
- 國內：[沉默王二：深入理解 JVM 的垃圾回收機制](https://javabetter.cn/jvm/gc.html)：借鑑清除、複製和整理的過程，比較正文中的碎片、目標空間與物件搬遷、引用調整成本。
- 國內：[美團小亮：Java Hotspot G1 GC 的一些關鍵技術](https://tech.meituan.com/2016/09/23/g1.html)：參考 SATB、寫屏障和跨 Region 引用記錄，解釋正文中併發標記與區域性回收的正確性條件；涉及版本的實現細節仍以文中限定的 G1 為例。
- 國外：[Oracle JDK 25：Garbage Collector Implementation](https://docs.oracle.com/en/java/javase/25/gctuning/garbage-collector-implementation.html)：借鑑物件可達性、壽命分佈和經典 Survivor 複製的說明，解釋正文中分代的經驗依據及半區複製的適用範圍。
- 國外：[Oracle JDK 25：Garbage-First Garbage Collector](https://docs.oracle.com/en/java/javase/25/gctuning/garbage-first-g1-garbage-collector1.html)：疏散、引用修正和 Mixed GC 的定義說明老年代 Region 也可以參與搬遷回收；SATB 與停頓目標部分進一步解釋併發和暫停怎樣配合。

---

## [Q-1057] 如何理解面試中所說的 JVM 記憶體模型？

- **難度**：基礎 ｜ **題型**：概念解釋 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1057
- **考點聚焦**：執行時區域與併發記憶體語義。若指區域講堆疊方法區，若指 JMM 講可見性/原子/有序與 happens-before；先確認物件再展開。

## 核心回答

我會先確認面試官想問的是**JVM 的執行時資料區，還是 Java 記憶體模型 JMM**。執行時資料區講程式執行時有哪些邏輯空間，例如堆儲存物件，虛擬機器棧儲存方法呼叫的棧幀。JMM 講執行緒怎樣讀寫共享變數，以及哪些同步操作能讓一個執行緒看到另一個執行緒的結果。以普通欄位為例，它所在物件可以被兩個執行緒訪問，是否能保證後一個執行緒讀到寫入值，要繼續看兩次訪問之間的 happens-before 關係。

## 怎樣在面試裡分開回答？

| 對方關心的現象                           | 從哪一層回答            | 應講到什麼                                                                                                                            |
| ---------------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| 物件和陣列放在哪裡，方法裡有哪些區域性變數 | 執行時資料區            | 堆和方法區屬於共享區域。程式計數器和 Java 虛擬機器棧按執行緒劃分，呼叫一次方法就關聯一個棧幀。還可按實現談本地方法棧                      |
| 多個執行緒會不會讀到舊值                   | Java 記憶體模型           | 分析衝突讀寫之間是否有 happens-before。啟動和等待執行緒結束、同一監視器的釋放與獲取、對同一 `volatile` 欄位的寫和後續讀可以建立相關關係 |
| `count++` 偶爾少算                       | Java 記憶體模型與同步設計 | 自增包含讀、計算和寫回。保證一次讀的可見性仍允許兩次更新互相覆蓋，需要鎖保護整個操作，或採用原子自增                                  |

JMM 約束程式能觀察到的行為。happens-before 可以把同一個執行緒裡的程式順序和跨執行緒的同步關係連起來，也具有傳遞性。兩次訪問衝突且沒有排在這種關係上，也可能恰好讀到想要的值。一次執行的輸出無法替代同步保證。

## 一個堆中物件怎樣線上程之間傳值？

```java
public class MemoryModelDemo {
    static class Job {
        int quantity;
        int total;
    }

    public static void main(String[] args) throws InterruptedException {
        Job work = new Job();
        work.quantity = 6;
        Thread worker = new Thread(() -> work.total = work.quantity * 7);
        worker.start();
        worker.join();
        if (work.total != 42) {
            throw new AssertionError(work.total);
        }
        System.out.println(work.total);
    }
}
```

按執行時資料區理解，`Job` 物件屬於堆上的共享物件，主執行緒方法的區域性變數 `work` 儲存對它的引用。工作執行緒拿到的引用也指向這個物件。

按 JMM 理解，主執行緒對 `quantity` 的賦值發生在 `start()` 之前。`start()` 與工作執行緒的操作間有同步關係，所以它讀到 `6`。工作執行緒寫 `total` 後結束，主執行緒從無超時的 `join()` 正常返回後再讀，能看到 `42`。這兩個普通欄位在這個流程裡有明確的同步保證。如果把 `join()` 換成 `sleep()`，等待一段時間本身無法建立同樣的關係。

## 參考資料

- 國內：[JavaGuide：JMM（Java 記憶體模型）詳解](https://javaguide.cn/java/concurrent/jmm.html)：參考 Java 記憶體區域與 JMM 的問題邊界及執行緒可見性說明。
- 國內：[沉默王二：深入理解 JVM 的執行時資料區](https://javabetter.cn/jvm/neicun-jiegou.html)：參考虛擬機器棧、區域性變數與堆物件在一次方法呼叫中的關係。
- 國內：[鈍悟：Java 併發程式設計實戰筆記](https://dunwu.github.io/waterdrop/pages/ed3f0c85/)：參考程式次序、執行緒啟動與終止的關係，以及用傳遞性分析讀寫。
- 國內：[阿里雲開發者社群：JMM 原理及併發三大問題](https://developer.aliyun.com/article/1684871)：參考共享自增的讀改寫和 happens-before 條目，具體保證以語言規範為準。
- 國外：[Java 虛擬機器規範 SE 21：執行時資料區](https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-2.html#jvms-2.5)：核對共享區域、執行緒專屬區域與其職責。
- 國外：[Java 語言規範 SE 21：Happens-before Order](https://docs.oracle.com/javase/specs/jls/se21/html/jls-17.html#jls-17.4.5)：核對資料競爭定義以及 `start()` 和 `join()` 提供的同步關係。

---

## [Q-3227] =、==、equals 有什麼區別？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3227
- **考點聚焦**：賦值、值比較與邏輯相等。=做賦值，==比較基本值或引用身份，equals由類定義邏輯相等；重寫equals時需與hashCode一致，String內容比較通常用equals。

## 核心回答

**在 Java 裡，`=` 用來賦值，`==` 是比較運算子，`equals()` 是物件的方法。** 把一個引用賦給另一個變數，兩個變數就可以指向同一個物件。用 `==` 比較兩個引用，問的是它們是否指向同一個物件。呼叫 `equals()`，問的是該類定義的兩個物件是否相等。

| 寫法          | Java 中的行為                                                                                                |
| ------------- | ------------------------------------------------------------------------------------------------------------ |
| `a = b`       | 把 `b` 的值賦給 `a`。如果 `b` 是引用，複製的是引用，物件仍由兩個變數指向。                                   |
| `a == b`      | 兩個數值基本型別按數值比較，兩個 `boolean` 按真假比較。兩個引用則在指向同一物件或同為 `null` 時返回 `true`。 |
| `a.equals(b)` | 由 `a` 的實際類決定。`Object` 的預設實現按物件身份比較，`String` 重寫後按字元內容比較。                      |

## 兩個 `new String` 為什麼 `==` 為假？

```java
import java.util.Objects;

public class CompareValues {
    public static void main(String[] args) {
        String first = new String("task-42");
        String second = new String("task-42");
        String alias;
        alias = first;

        System.out.println(alias == first);          // true
        System.out.println(first == second);         // false
        System.out.println(first.equals(second));    // true
        System.out.println(Objects.equals(null, second)); // false
    }
}
```

兩次 `new` 分別建立物件，字元內容相同。`alias = first` 讓 `alias` 指向第一次 `new` 的物件。比較兩個可能為 `null` 的引用時，可以用 `Objects.equals(a, b)`。同為 `null` 返回 `true`，只有一邊為空返回 `false`，兩個非空物件由 `a.equals(b)` 判斷。

`==` 的規則取決於運算元的型別。比如 `Integer value = 42`，`value == 42` 會先拆箱再比較數值，如果 `value` 是 `null` 就會丟擲 `NullPointerException`。兩個 `Integer` 引用用 `==` 仍比較物件身份。

如果一個類按業務欄位重寫 `equals()`，也要讓 `hashCode()` 遵循同一套相等規則。兩個物件 `equals()` 返回 `true` 時，它們的雜湊值必須相同，雜湊值相同則允許碰撞。`HashSet` 和 `HashMap` 的鍵都依賴這項約定。

## 參考資料

- 國內：[JavaGuide：Java 基礎常見面試題](https://github.com/Snailclimb/JavaGuide/blob/main/docs/java/basis/java-basic-questions-02.md)：採用引用比較和字串內容比較這一組對照。
- 國內：[廖雪峰：編寫 equals 方法](https://liaoxuefeng.com/books/java/collection/equals/index.html)：採用比較可空引用時呼叫 `Objects.equals()` 的做法。
- 國內：[清華大學出版社：常用 Java 類樣章](https://www.tup.tsinghua.edu.cn/upload/books/yz/097226-01.pdf#page=40)：採用在集合場景里根據業務欄位定義物件相等的解釋。
- 國內：[阿里巴巴 Java 開發手冊](https://techforum-img.cn-hangzhou.oss-pub.aliyun-inc.com/1528269849853/Java_manual.pdf#page=12)：採用重寫 `equals()` 時同時考慮 `hashCode()` 的規則。
- 國外：[Java 語言規範 §15.21 和 §15.26.1](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html#jls-15.21)：核對賦值及 `==` 的數值、布林和引用比較規則。
- 國外：[Java SE 21：Object](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html)：核對預設身份比較及等值物件必須有相同雜湊值的契約。
- 國外：[Java SE 21：Objects](<https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Objects.html#equals(java.lang.Object,java.lang.Object)>)：核對 `Objects.equals()` 對 `null` 的處理。

---

## [Q-2873] Java 動態代理有哪些實現方式？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2873
- **考點聚焦**：介面代理與子類攔截。JDK動態代理圍繞介面生成代理，常見CGLIB方式透過子類攔截可覆蓋方法；說明final/private與自呼叫等限制，按代理實現核對。

## 核心回答

**Java 常見的兩種動態代理是 JDK 介面代理和 CGLIB 子類代理。** JDK 的 `Proxy` 在執行時生成實現給定介面的代理，入口統一交給 `InvocationHandler`。攔截器可以呼叫真實物件，也可以自己實現行為，例如將介面方法轉成一次 RPC 請求。

CGLIB 在執行時生成目標類的子類，透過覆蓋可覆蓋的方法把呼叫引到 `MethodInterceptor`。它可以代理沒有介面的普通類，但無法繼承 `final` 類，也無法用覆蓋攔截 `final`、`private` 或 `static` 方法。選擇時先看呼叫方持有介面還是具體型別，再看要攔截的方法是否經過代理。

## 同一個方法如何加日誌？

假設希望在查詢商品前記錄 `find` 方法名。下面是完整的 JDK 代理例子，其中目標實現類本身可以是 `final`，因為代理實現的是介面。

```java
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Proxy;

public class ProxyExample {
    interface ProductLookup {
        String find(String id);
    }

    static final class InMemoryLookup implements ProductLookup {
        @Override
        public String find(String id) {
            return "product-" + id;
        }
    }

    public static void main(String[] args) {
        ProductLookup target = new InMemoryLookup();
        ProductLookup lookup = (ProductLookup) Proxy.newProxyInstance(
            ProductLookup.class.getClassLoader(),
            new Class<?>[] {ProductLookup.class},
            (proxy, method, arguments) -> {
                System.out.println("call " + method.getName());
                try {
                    return method.invoke(target, arguments);
                } catch (InvocationTargetException failure) {
                    throw failure.getCause();
                }
            });
        System.out.println(lookup.find("42"));
    }
}
```

這個例子依次輸出 `call find` 和 `product-42`。呼叫發生在代理 `lookup` 上，處理器透過 `target` 執行業務方法。把 `target` 替換成引數裡的 `proxy` 再反射呼叫同一個代理方法，會重新進入處理器。

如果 `find` 定義在一個沒有介面、允許繼承的類上，可以用 CGLIB 的 `Enhancer` 生成子類。攔截方法先記錄日誌，再呼叫 `MethodProxy.invokeSuper` 執行該子類物件上的父類實現。只存在於具體類的方法不會因為啟用了 JDK 介面代理，就出現在該代理的介面呼叫面上。

## Spring AOP 的自呼叫有什麼影響？

在常見的 Spring 代理模式裡，外部透過代理調 `find()` 才有機會執行通知。若目標物件的 `find()` 內部用 `this.load()` 調另一個目標方法，這次呼叫沒有從代理入口經過，即使 `load()` 上匹配了切面也可能不會觸發。這裡說的是 Spring 的代理呼叫鏈。直接用 CGLIB 在增強子類上執行父類方法時，父類程式碼對 `this` 上其他可覆蓋方法的呼叫仍可能被子類接管。

## 參考資料

- 國內：[JavaGuide：Java 代理模式詳解](https://javaguide.cn/java/basis/proxy.html)：參考 JDK 介面代理與 CGLIB 子類代理的兩條呼叫鏈。
- 國內：[阿里雲開發者社群：JDK 和 CGLIB 動態代理原理詳解](https://developer.aliyun.com/article/640031)：對照生成子類的覆蓋方法、攔截器和父類呼叫入口。
- 國內：[RGB：Java 動態代理的簡單使用和理解](https://rgb-24bit.github.io/blog/2020/java-dynamic-proxy.html)：參考透過方法覆蓋實現 CGLIB 轉發的示例。
- 國內：[阿里雲開發者社群：Spring AOP 動態代理原理](https://developer.aliyun.com/article/1678497)：參考 Spring 為目標物件選取介面或類代理的流程。
- 國外：[Oracle Java SE 21：Proxy](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/reflect/Proxy.html)：核對代理介面與 `InvocationHandler` 的分發契約。
- 國外：[Spring Framework：Proxying Mechanisms](https://docs.spring.io/spring-framework/reference/core/aop/proxying.html)：核對不可覆蓋方法和 Spring 目標自呼叫的限制。

---

## [Q-8139] Spring Cloud 微服務平臺通常由哪些元件組成？

- **難度**：進階 ｜ **題型**：概念解釋 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-8139
- **考點聚焦**：服務治理與元件職責。沿一次跨服務請求說明註冊發現、閘道器、呼叫、配置和故障治理各由誰負責，區分必需能力與所用實現。

## 核心回答

我會沿一次跨服務請求來講。**Gateway 決定請求路由到哪個服務，註冊發現提供這個服務的例項列表，LoadBalancer 選具體例項，HTTP 客戶端完成呼叫。** 配置中心集中管理環境配置。限流和熔斷保護呼叫鏈，指標和追蹤幫助定位故障。這些能力有不同的實現，可以按部署環境選擇。

例如一套 Spring Cloud Alibaba 應用可以用 Spring Cloud Gateway 做入口、Nacos 做註冊發現和配置、OpenFeign 做宣告式呼叫、Spring Cloud LoadBalancer 做客戶端負載均衡、Sentinel 做限流熔斷。如果平臺已經提供了發現、路由或配置服務，應用可以接入平臺能力，無需再部署一套同類元件。

## 按職責理解元件

| 職責             | 常見實現                                              | 解決的問題                                                                             |
| ---------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------- |
| 閘道器             | Spring Cloud Gateway                                  | 匹配請求路徑等條件，執行路由、統一鑑權或請求過濾，將流量轉發給下游                     |
| 註冊發現         | Nacos、Eureka                                         | 服務例項註冊自己的地址，呼叫方按服務名獲取候選例項                                     |
| 請求呼叫與選例項 | OpenFeign、Spring Cloud LoadBalancer                  | OpenFeign 將 Java 介面方法對映成 HTTP 呼叫；接入 LoadBalancer 後可從候選例項中選擇目標 |
| 集中配置         | Spring Cloud Config、Nacos Config                     | 將配置集中在外部管理，按應用和環境載入，按選定方式應用變更                             |
| 穩定性           | Sentinel、Spring Cloud CircuitBreaker 與 Resilience4j | 按場景限流、識別異常下游並暫時阻斷呼叫，配合超時預算和降級策略                         |
| 可觀測性         | Micrometer、OpenTelemetry 等                          | 採集延遲、錯誤率、流量和鏈路片段，定位請求在哪個服務失敗或等待                         |

## 用訂單與庫存服務走一遍

閘道器把 `/orders` 轉給訂單服務。訂單服務用 Feign 請求 `inventory`，發現客戶端提供可選庫存例項，LoadBalancer 選一臺再發 HTTP 請求。若庫存一直超時，呼叫端的保護邏輯可以限制繼續請求，並返回稍後重試或進入明確的待確認狀態，不能把呼叫失敗當成庫存扣減成功。

服務上線前還要核對 Spring Boot、Spring Cloud 發行列車及所用擴充套件的相容關係。訊息佇列、分散式事務和集中任務排程則按場景增加，例如非同步通知可以透過訊息系統傳送，是否需要跨服務事務應由業務一致性要求決定。

## 參考資料

- 國內：[Spring Cloud Alibaba：元件與版本對應](https://github.com/alibaba/spring-cloud-alibaba/blob/2025.1.x/README-zh.md)：核對 Nacos、Sentinel 及擴充套件元件的分工和依賴版本關係。
- 國內：[阿里雲：Spring Cloud Alibaba 整合示例](https://sca.aliyun.com/docs/2023/best-practice/integrated-example/)：參考一次請求在閘道器、呼叫端、業務服務中的傳遞過程。
- 國內：[華為雲微服務引擎：最佳實踐](https://support.huaweicloud.com/bestpractice-cse/bestpractice-cse-pdf.pdf#page=13)：參考獨立部署元件與複用平臺治理能力的差別。
- 國內：[超炫之家：微服務](https://www.caochaochao.cn/views/cloud/microservices.html)：參考閘道器、註冊、配置、呼叫和追蹤的角色劃分。
- 國外：[Spring：Spring Cloud](https://spring.io/projects/spring-cloud/)：核對各專案的能力範圍及發行列車與 Spring Boot 的相容性。
- 國外：[Spring Cloud OpenFeign：參考文件](https://docs.spring.io/spring-cloud-openfeign/reference/spring-cloud-openfeign.html)：核對宣告式 HTTP 呼叫和可選的負載均衡整合。
- 國外：[Spring Cloud Commons：LoadBalancer](https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/loadbalancer.html)：核對例項列表與例項選擇元件的邊界。

---

## [Q-4081] Java final 關鍵字修飾類、方法、變數和引用時分別有什麼含義？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-4081
- **考點聚焦**：繫結不可變與物件內容可變。final 類不能繼承、方法不能重寫、變數不能重新賦值；final 引用指向的列表仍可增刪內容。

## 核心回答

**`final` 修飾類時禁止繼承，修飾例項方法時禁止重寫，修飾變數時要求賦值後保持原值。** 基本型別變數保持的是數值或布林值，引用變數保持的是同一個引用。一個 `final List` 能不能 `add`，取決於它指向的集合。`ArrayList` 允許增刪元素，`List.of(...)` 建立的列表不允許。

| `final` 放在哪裡 | 有什麼約束                                                                                                                                |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 類               | 不能宣告子類。`final` 類的例項仍可以有可修改的欄位。                                                                                      |
| 方法             | 子類不能重寫同簽名的 `final` 例項方法，也不能隱藏同簽名的 `final static` 方法。子類仍可繼承並呼叫可訪問的方法，或用不同引數列表提供過載。 |
| 基本型別變數     | 賦值後不能再改。欄位也可以先宣告、在合適的初始化路徑賦值，例如在構造器中設定每個例項的 `final` 欄位。                                     |
| 引用變數         | 賦值後不能讓變數再指向另一個物件，但可透過引用呼叫物件提供的修改操作。                                                                    |

## 怎樣看出引用和集合內容是兩件事？

```java
import java.util.ArrayList;
import java.util.List;

public class FinalDemo {
    public static void main(String[] args) {
        final List<String> names = new ArrayList<>();
        names.add("Li");

        List<String> snapshot = List.copyOf(names);
        names.add("Wang");
        System.out.println(names);
        System.out.println(snapshot);

        // names = new ArrayList<>();  // 取消注释后，编译失败
    }
}
```

輸出依次是 `[Li, Wang]` 和 `[Li]`。兩次 `add` 修改的是同一個 `ArrayList`。`List.copyOf` 返回不可修改的列表，源集合後續增刪不會反映到結果裡。如果列表元素本身是可變物件，`List.copyOf` 仍保留原來的元素引用，想保護元素狀態還要考慮元素的所有權和複製方式。

還有一個常見追問。`static final List<String> NAMES = new ArrayList<>()` 宣告的是類級固定引用。Java 規範中能作為編譯期常量變數的是用常量表示式初始化的 `final` 基本型別或 `String` 變數。

## 參考資料

- 國內：[廖雪峰：多型](https://liaoxuefeng.com/books/java/oop/basic/polymorphic/index.html)：參考 `final` 類、方法和構造器初始化例項欄位的示例。
- 國內：[沉默王二：一文徹底搞懂 Java final 關鍵字](https://www.javabetter.cn/oo/final.html)：參考透過固定引用呼叫物件的修改方法，以及 `final` 類仍可含可變欄位的例子。
- 國內：[清華大學出版社：Java 程式設計教程（第 3 版）](https://www.tup.tsinghua.edu.cn/upload/books/yz/039157-01.pdf#page=32)：參考 §3.6.3 中類、成員域和成員方法的約束及 `System` 的宣告示例。
- 國內：[程式設計師 Sunday：Java 的 final 有什麼作用？](https://note.lgdsunday.club/backend/q310-java-final-immutability/)：參考 `final List` 的追問和不可變配置物件的集合邊界。
- 國外：[Java SE 21 語言規範：final 變數](https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html#jls-4.12.4)：核對單次賦值、引用與物件狀態、空白 `final`、常量變數定義。
- 國外：[Java SE 21 語言規範：類與成員宣告](https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html)：核對禁止派生、禁止重寫或隱藏，以及欄位初始化的規則。
- 國外：[Java SE 21 API：List.copyOf](<https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/List.html#copyOf(java.util.Collection)>)：核對不可修改列表、源集合後續修改和元素引用的邊界。

---

## [Q-2875] @Autowired 與 @Resource 有什麼區別？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2875
- **考點聚焦**：型別、名稱與限定符解析。@Autowired通常按型別解析，可配Qualifier等消歧；@Resource按名稱語義為主再結合型別規則，具體回退行為依容器與版本。

## 核心回答

以 Spring Framework 6.2 的預設註解處理為例，`@Autowired` 先按依賴型別找候選，可以用 `@Qualifier` 縮小範圍，單值依賴也可由 `@Primary` 等規則擇優。`@Resource` 先看 Bean 名稱。顯式寫了 `name` 就找指定名稱。省略 `name` 時先用欄位名或屬性名，按預設設定，在同名 Bean 不存在時才回退到按型別解析。前者支援構造器、方法和欄位，後者在 Spring 的注入用法裡支援欄位和單引數的屬性 setter。

## 同一型別有兩個實現時會選誰？

假設有兩個 `Exporter` Bean，分別叫 `csv` 和 `json`，其中 `json` 標記為 `@Primary`。把這段欄位宣告放進容器管理的類裡。

```java
@Autowired Exporter defaultExporter;
@Autowired @Qualifier("csv") Exporter qualifiedExporter;
@Resource Exporter csv;
@Resource Exporter missing;
@Resource(name = "csv") Exporter namedExporter;
```

| 注入點              | 結果   | 依據                                            |
| ------------------- | ------ | ----------------------------------------------- |
| `defaultExporter`   | `json` | 型別命中兩個，唯一 `@Primary` 優先              |
| `qualifiedExporter` | `csv`  | 在型別候選中用限定符收窄，匹配到該 Bean         |
| `csv`               | `csv`  | `@Resource` 先按預設的欄位名匹配                |
| `missing`           | `json` | 找不到同名 Bean，按型別回退，此時 `json` 為首選 |
| `namedExporter`     | `csv`  | 按顯式名稱定位 Bean，並要求它能賦給依賴型別     |

若寫成 `@Resource(name = "missing")`，容器會報找不到該 Bean。這裡的名稱是明確指定的目標。再去掉 `@Primary` 後，`defaultExporter` 和依賴型別回退的 `missing` 都不能從兩個候選裡自動選出唯一結果。`@Autowired` 在無更高優先候選規則時，也可能借助注入點名稱選擇同名候選。

## 專案裡怎樣選？

構造器注入適合表達業務元件的必需依賴。Spring 管理的類只有一個構造器時，通常可以省略 `@Autowired`。存在多個實現時，可以在引數上寫有業務含義的限定符，避免僅靠欄位名猜測實現。明確依賴某個由配置約定名稱的 Bean 時，用 `@Resource(name = "…")` 可直接表達契約。

`@Autowired` 由 Spring 定義。Spring 6 專案通常引入 `jakarta.annotation.Resource`，較早的 Spring 5 專案常見 `javax.annotation.Resource`。排查注入錯誤時，先確認元件被同一個容器管理，再區分候選為空、同型別有多個、指定名稱不存在或型別不相容。

## 參考資料

- 國內：[JavaGuide：Spring 常見面試題](https://github.com/Snailclimb/JavaGuide/blob/main/docs/system-design/framework/spring/spring-knowledge-and-questions-summary.md)：參考兩種註解的常用方式、多個候選，以及 Spring 5/6 包名區別。
- 國內：[阿里雲開發者社群：Spring IoC 的註解管理](https://developer.aliyun.com/article/1416393)：參考 Spring 6 中指定名稱、同名欄位和預設名稱回退的實驗結構。
- 國內：[騰訊雲開發者社群：Spring 依賴注入及註解處理](https://developer.cloud.tencent.com.cn/article/1445720)：參考容器處理注入點和 Java 配置類的職責。
- 國內：[騰訊雲開發者社群：@Autowired 和 @Resource 的區別](https://developer.cloud.tencent.cn/article/2411762)：參考兩種註解的來源及名字和型別兩類選擇，失敗語義按框架與實測核對。
- 國外：[Spring Framework 6.2.19：Injection with @Resource](https://github.com/spring-projects/spring-framework/blob/v6.2.19/framework-docs/modules/ROOT/pages/core/beans/annotation-config/resource.adoc)：核對 `name` 引數、回退條件和支援的注入點。
- 國外：[Spring Framework 6.2.19：Fine-tuning Annotation-based Autowiring with Qualifiers](https://github.com/spring-projects/spring-framework/blob/v6.2.19/framework-docs/modules/ROOT/pages/core/beans/annotation-config/autowired-qualifiers.adoc)：核對限定符屬於型別候選過濾，以及預設名稱的補充作用。

---

## [Q-0659] HashMap 與 ConcurrentHashMap 有什麼區別？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0659
- **考點聚焦**：併發訪問與複合操作原子性。HashMap 不保證併發安全，ConcurrentHashMap 支援併發操作；複合讀改仍用 compute 等原子介面，迭代語義也不同。

## 核心回答

`HashMap` 是普通的雜湊對映，適合執行緒內使用，或由外部統一保證同步的場景；`ConcurrentHashMap` 是為共享併發訪問設計的對映，提供執行緒安全的查詢、更新及部分原子複合操作。下面以 `Java` 25 的行為為準。

主要區別有四點：

- **併發保證不同。** `HashMap` 自身不做同步，併發讀寫可能丟失更新、讀取不一致；`ConcurrentHashMap` 對容器操作提供相應的併發保證，普通查詢一般不阻塞，可以與更新重疊進行。
- **實現方式不同。** 兩者都使用雜湊桶，並可用連結串列或樹處理衝突，但 `ConcurrentHashMap` 還透過具有可見性保證的訪問、`CAS`、桶級同步及協作擴容協調併發，而不是給所有操作加一把全域性鎖。
- **`null` 約定不同。** `HashMap` 允許 `null` 鍵和 `null` 值；`ConcurrentHashMap` 都不允許，使查詢返回 `null` 可以明確表示沒有對映。
- **遍歷語義不同。** `HashMap` 的迭代器對違規結構修改採用盡力而為的 `fail-fast` 檢測；`ConcurrentHashMap` 的迭代器弱一致，允許遍歷期間發生更新，不提供整張表的同一時刻快照。

多執行緒共享且需要頻繁獨立讀寫時，通常選 `ConcurrentHashMap`；執行緒內臨時資料用 `HashMap` 更直接。但容器執行緒安全不等於整個業務操作自動原子。

## ConcurrentHashMap 為什麼能支援併發

普通 `HashMap` 的插入、連結串列修改、計數和擴容沒有併發協調。以 `OpenJDK` 25 實現為例，`ConcurrentHashMap` 對空桶插入嘗試 `CAS`，有衝突的普通更新在桶首節點上同步，並在獲得鎖後重新檢查桶狀態。不同桶的更新因此可以並行推進，同一桶內仍可能競爭。

節點欄位及桶位訪問的記憶體語義保證了必要的釋出與可見性。某個鍵的更新，與讀取到該更新值的查詢之間存在 `happens-before` 關係；這不代表一次遍歷或多次 `get` 能看到全表統一快照。

版本也要區分：`JDK` 7 的 `ConcurrentHashMap` 使用 Segment 分段鎖；`JDK` 8 已改為桶陣列、`CAS` 和桶級同步等機制，不能把 Segment 模型套到後續版本，也不能因為有 `CAS` 就稱整個容器“無鎖”。

## 為什麼 get 後再 put 仍可能出錯

假設兩個執行緒都讀取某商品瀏覽數為 10，各自加一後寫回 11。每次 `get`、`put` 都安全，最終仍只增加了一次，因為“讀、計算、寫”不是一個原子操作。可以根據語義使用 `merge`、`compute` 或專門的併發計數器；“不存在才建立”可以使用 `putIfAbsent`、`computeIfAbsent`。

這類原子操作也有範圍。`computeIfAbsent` 的計算函式應短小，不能在其中遞迴修改這張表；長時間遠端呼叫可能阻塞其他相關更新。某個鍵被刪除、計算返回 `null` 或失敗後，後續仍可能重新計算，不能把它當成業務動作終身只執行一次的保證。

如果值是可變的 `ArrayList`，把它放進 `ConcurrentHashMap` 並不會讓列表自身變成執行緒安全；拿到列表後併發修改仍需另行協調。轉賬等跨多個鍵的不變數也需要更大範圍的同步或事務設計。

## 追問：能不能給 HashMap 加鎖

可以，例如使用 `Collections.synchronizedMap`，或者讓所有相關讀寫遵循同一把外部鎖；遍歷同步包裝後的 `Map` 也要按其約定持鎖。只鎖寫入、查詢卻繞過同步，不能普遍保證安全。初始化後不再修改且安全釋出的只讀 `HashMap`，則可以供多個執行緒讀取。

如果需要在同一把鎖下原子檢查多項狀態，統一加鎖有其價值；如果大量操作只涉及獨立鍵，`ConcurrentHashMap` 通常提供更細的併發粒度。兩者的選擇取決於業務原子性和競爭形態，不能用固定效能倍數判斷。

## 參考資料

- 國內：[JavaGuide：Java 集合常見面試題（下）](https://javaguide.cn/java/collection/java-collection-questions-02.html)：用於比較併發控制、null 與複合操作，解釋單次容器操作安全為何不等於業務步驟原子。
- 國內：[JavaGuide：ConcurrentHashMap 原始碼分析](https://javaguide.cn/java/collection/concurrent-hash-map-source-code.html)：借鑑空桶 CAS、桶內同步和讀取路徑的說明，解釋正文中的 JDK 8 併發協調，並區分 JDK 7 的 Segment 實現。
- 國內：[美團技術團隊：Java 8 系列之重新認識 HashMap](https://tech.meituan.com/2016/06/24/java-hashmap.html)：用於說明普通 HashMap 的桶結構、結構修改和併發使用風險，歷史環鏈例子限定在文中 JDK 7 背景。
- 國外：[Oracle：HashMap，Java SE 25](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/HashMap.html)：用於核對外部同步要求、null 支援及 fail-fast 僅用於診斷的邊界。
- 國外：[Oracle：ConcurrentHashMap，Java SE 25](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/ConcurrentHashMap.html)：用於核對讀取的可見性、弱一致遍歷、聚合狀態限制，以及 computeIfAbsent 的原子範圍與計算函式要求。

---

## [Q-24370] Java 執行緒有哪些狀態，怎樣發生轉換？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-24370
- **考點聚焦**：解釋可執行、等待、阻塞等狀態。

## 核心回答

**`Thread.State` 有六種狀態。** 新執行緒未啟動是 `NEW`，啟動後進入可執行的 `RUNNABLE`，執行結束是 `TERMINATED`。中途獲取 Java 監視器失敗會進入 `BLOCKED`。等另一個執行緒做某件事時可能進入 `WAITING`，有明確等待期限則可能進入 `TIMED_WAITING`。這套列舉描述 Java 執行緒，可執行不等於當前正在佔用一個 CPU 核。

| 狀態            | 典型進入場景                                                             | 怎樣離開                                                 |
| --------------- | ------------------------------------------------------------------------ | -------------------------------------------------------- |
| `NEW`           | 構造了 Thread，還未呼叫 `start()`                                        | 呼叫 `start()` 後由排程器安排執行                        |
| `RUNNABLE`      | 正在執行，或處於可以執行的狀態                                           | 可能遇到鎖競爭、等待，或結束                             |
| `BLOCKED`       | 進入 `synchronized` 時監視器被持有，或從 `wait()` 返回前要重新取得監視器 | 取得該監視器後繼續                                       |
| `WAITING`       | 無超時的 `Object.wait()`、`join()` 或 `LockSupport.park()` 等            | 依呼叫而定，由通知、被等待執行緒結束、解除停放或中斷等推動 |
| `TIMED_WAITING` | `Thread.sleep(...)`，或帶正超時時間的等待呼叫                            | 時間到，或按呼叫語義提前喚醒、中斷                       |
| `TERMINATED`    | `run()` 正常返回或因未捕獲異常結束                                       | 執行緒例項不能再次啟動                                     |

## 為什麼 notify 了，等待執行緒還是停著？

執行緒 A 進入 `synchronized (lock)` 後呼叫 `lock.wait()`，它釋放該物件的監視器並進入等待。執行緒 B 隨後取得同一個監視器，修改共享狀態，然後呼叫 `lock.notifyAll()`。如果 B 還留在同步塊內，A 可能已變成 `BLOCKED`。A 只有重新獲得監視器，才可以從 `wait()` 返回並繼續。寫等待邏輯時應迴圈檢查共享條件，因為被喚醒也可能尚不滿足繼續執行的條件。

可以觀察到這樣的過程：A 先為 `WAITING`，B 發通知但仍持鎖時 A 為 `BLOCKED`，A 取得鎖後能執行，方法返回後為 `TERMINATED`。對比 `Thread.sleep(...)`，它可以讓當前執行緒定時等待，卻不會釋放當前執行緒持有的監視器。

排查執行緒堆疊時還要看呼叫位置。競爭 `ReentrantLock` 的執行緒常透過停放等待，可能顯示為 `WAITING` 或 `TIMED_WAITING`。看到這兩個狀態時，可以結合棧幀、執行緒池佔用和鎖持有者判斷具體原因。

## 參考資料

- 國內：[鈍悟：Java 併發面試一](https://dunwu.github.io/waterdrop/pages/37e2c2f3/)：參考執行緒狀態、sleep 與 wait 的區別，以及狀態與執行緒棧的聯絡。
- 國內：[美團技術團隊：一文講清多執行緒和多執行緒同步](https://tech.meituan.com/2024/07/19/multi-threading-and-multi-thread-synchronization.html)：參考作業系統的執行緒排程與等待資源的背景。
- 國內：[JavaGuide：Java 併發常見面試題總結（上）](https://www.javaguide.cn/java/concurrent/java-concurrent-questions-01.html)：參考執行緒生命週期和執行緒啟動操作。
- 國內：[阿里雲 ARMS：JVM 監控](https://www.alibabacloud.com/help/zh/arms/application-monitoring/user-guide/jvm-monitoring)：參考線上如何觀察各類執行緒狀態和執行緒總量。
- 國外：[Oracle：Java SE 21 Thread.State](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Thread.State.html)：核對六種狀態及其觸發方式。
- 國外：[Oracle：Java SE 21 Object.wait](<https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Object.html#wait()>)：核對釋放及重新取得監視器的行為和等待條件迴圈。

---

## [Q-0455] Spring 自動裝配機制。

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0455
- **考點聚焦**：條件裝配與預設配置退讓。按 Spring Boot 版本發現自動配置，條件判斷類、Bean 和配置是否滿足；使用者自定義 Bean 可使相應預設配置退讓。

## 核心回答

**Spring Boot 自動裝配會發現依賴提供的配置類，再根據應用環境選擇要註冊的預設 Bean。** 以 Spring Boot 3.x 為例，`@SpringBootApplication` 包含 `@EnableAutoConfiguration`，後者透過 `AutoConfigurationImportSelector` 從類路徑上的 `AutoConfiguration.imports` 資源中發現候選配置類。

候選類和其中的 `@Bean` 方法可以宣告條件，例如某個類在類路徑上、某個配置項開啟、或者還沒有指定型別的 Bean。條件透過後才註冊對應定義。應用提供自己的實現時，帶有 `@ConditionalOnMissingBean` 的預設項可以退讓，讓應用保留自定義入口。

## 一個預設 Bean 怎樣生效？

假設庫預設提供 `Greeting`，但希望業務方可以替換。庫中宣告以下自動配置，在 `META-INF/spring/org.springframework.boot.autoconfigure.AutoConfiguration.imports` 中登記配置類全名 `example.GreetingAutoConfiguration`。

```java
package example;

import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;

@AutoConfiguration
public class GreetingAutoConfiguration {
    public record Greeting(String message) {}

    @Bean
    @ConditionalOnMissingBean(Greeting.class)
    Greeting defaultGreeting() {
        return new Greeting("default");
    }
}
```

只有依賴提供這條自動配置時，應用從容器能取到訊息為 `default` 的 `Greeting`。應用自己的配置先宣告一個同型別 Bean，例如值為 `custom`，這個預設方法就因條件不成立而跳過，即使兩個 Bean 的名字不同。條件針對能被容器識別到的 Bean 定義，所以自定義 `@Bean` 方法應暴露足夠具體的返回型別。

## 常見追問

- **Starter、元件掃描和自動裝配分別在做什麼？** Starter 通常聚合依賴。元件掃描找應用包裡的元件。自動裝配透過登記檔案發現候選配置，再評估它們的類、屬性和 Bean 條件。
- **為什麼有的教程講 `spring.factories`？** Spring Boot 2.6 及更早版本透過 `spring.factories` 的 `EnableAutoConfiguration` 條目登記自動配置類。2.7 同時相容舊條目和新資源。3.x 要用 `AutoConfiguration.imports` 登記，`spring.factories` 仍可承擔其他擴充套件用途。
- **依賴引入了但 Bean 沒出現，怎麼排查？** 先檢查打包後的登記檔案和類名，再看 `--debug` 的條件評估報告，確認是依賴類缺失、開關關閉、已有 Bean 導致退讓，還是被顯式排除。依賴其他自動配置定義時，還需核對條件的評估順序。定義處理順序和 Bean 初始化順序由不同機制決定。

## 參考資料

- 國內：[JavaGuide：Spring Boot 自動裝配原理詳解](https://javaguide.cn/system-design/framework/spring/spring-boot-auto-assembly-principles.html)：參考啟用註解、候選選擇器和條件篩選的主線。
- 國內：[劉進浩：Spring Boot 自動裝配機制解析](https://liujinhao.site/posts/springboot-autoconfiguration/)：參考配置類註冊包、預設 Bean 退讓與消費方排查流程。
- 國內：[CodeWolffy：Spring Boot 自動配置到底如何工作](https://codewolffy.github.io/blog/spring-boot-auto-configuration/)：核對定義處理順序、返回型別和可選類條件的實際影響。
- 國內：[江南一點雨：自定義 Starter](https://docs.javaboy.org/springboot/starter.html)：對照早期版本透過 `spring.factories` 登記時，Starter 與自動配置程式碼承擔的職責。
- 國外：[Spring Boot 3.5：Creating Your Own Auto-configuration](https://docs.spring.io/spring-boot/3.5/reference/features/developing-auto-configuration.html)：核對登記檔案、自動配置順序和 Bean 條件的使用契約。
- 國外：[Spring Boot 3.0 Migration Guide](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-3.0-Migration-Guide#auto-configuration-files)：核對 2.7 到 3.0 對舊登記方式的相容範圍。

---

## [Q-12268] Spring 的事務傳播行為有哪些，巢狀呼叫時如何生效？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-12268
- **考點聚焦**：事務邊界與呼叫鏈。比較加入、建立、掛起和巢狀等傳播語義，結合代理呼叫、異常及回滾規則解釋實際執行。

## 核心回答

**事務傳播行為決定被呼叫的方法遇到已有事務時如何執行。** 最常見的是預設的 `REQUIRED`，有事務就加入，沒有就建立。需要讓一段工作獨立提交時可用 `REQUIRES_NEW`。希望多段工作一起提交，但允許某段失敗後區域性撤銷，可以用支援儲存點的 `NESTED`。

## 七種傳播行為

以同一資料來源和支援掛起、儲存點的 JDBC 事務管理器為例。

| 傳播行為        | 進入方法時已有事務     | 當前沒有事務 |
| --------------- | ---------------------- | ------------ |
| `REQUIRED`      | 加入已有事務           | 建立事務     |
| `REQUIRES_NEW`  | 掛起外層，建立獨立事務 | 建立事務     |
| `NESTED`        | 在當前事務中建立儲存點 | 建立事務     |
| `SUPPORTS`      | 加入已有事務           | 無事務執行   |
| `MANDATORY`     | 加入已有事務           | 丟擲異常     |
| `NOT_SUPPORTED` | 掛起外層，無事務執行   | 無事務執行   |
| `NEVER`         | 丟擲異常               | 無事務執行   |

## 內外兩層各寫一條記錄會怎樣

假設外層用 `REQUIRED`，內層經事務代理被呼叫。異常符合回滾規則，內外兩層各插入一條互不依賴的記錄。

| 內層方式       | 內層拋異常，外層捕獲後正常返回                                                           | 內層成功，隨後外層拋異常         |
| -------------- | ---------------------------------------------------------------------------------------- | -------------------------------- |
| `REQUIRED`     | 內層把共用事務標成只回滾，外層嘗試提交時收到 `UnexpectedRollbackException`。兩條都撤銷。 | 兩條都撤銷。                     |
| `REQUIRES_NEW` | 內層回滾，外層記錄可提交。                                                               | 內層已經提交，最終留下內層記錄。 |
| `NESTED`       | 回滾到內層儲存點，外層記錄可提交。                                                       | 外層回滾整個事務，兩條都撤銷。   |

如果內層異常繼續傳出外層，也可能觸發外層自己的回滾規則。在預設代理模式中，呼叫需要經過 Spring 代理才會應用這次方法上的傳播宣告。同一個物件內透過 `this` 呼叫時，內層宣告不會透過代理執行，若已開啟外層事務，內層的資料庫操作仍可能參與該事務。使用 `REQUIRES_NEW` 時，外層連線仍被佔用，也要考慮併發下連線池能否為內層提供新連線。

## 參考資料

- 國內：[JavaGuide / SnailClimb：Spring 事務詳解](https://www.javaguide.cn/system-design/framework/spring/spring-transaction.html)：採用傳播行為定義和內外事務的回滾場景。
- 國內：[Java微觀世界：Spring 原始碼解析 · TransactionInterceptor 事務攔截器](https://cloud.tencent.com/developer/article/2488676)：對照代理獲得事務定義、儲存點回滾與設定只回滾的呼叫路徑。
- 國內：[故里：What？天天用 Spring 你竟然不知道事務的傳播性？](https://cloud.tencent.com/developer/article/1851478)：參考兩個服務透過代理呼叫，以及掛起和異常的示例。
- 國內：[沉默王二：Spring Boot 如何開啟事務支援？](https://javabetter.cn/springboot/transaction.html)：核對加入、掛起和拒絕的條件，以及常用回滾規則。
- 國外：[Spring Framework：Transaction Propagation](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/tx-propagation.html)：核對物理事務、儲存點、只回滾標記和新連線開銷。
- 國外：[Spring Framework 6.2.18：TransactionDefinition](https://www.springframework.org/spring/docs/6.2.18/javadoc-api/org/springframework/transaction/TransactionDefinition.html)：核對七種方式在有無外層事務時的語義和限制。
- 國外：[Spring Framework：Using @Transactional](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html)：核對預設代理、同一物件內呼叫和回滾配置。

---

## [Q-1383] 執行緒池有哪些拒絕策略？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1383
- **考點聚焦**：飽和處理與背壓行為。Abort拋異常、CallerRuns呼叫方執行、Discard丟新、DiscardOldest棄隊頭再試；選法需匹配任務可丟性與背壓。

## 核心回答

以 `Java` `ThreadPoolExecutor` 為例，執行緒池關閉，或者執行時佇列無法接收新任務、又無法繼續增加工作執行緒時，會呼叫 `RejectedExecutionHandler`。`JDK` 提供四種內建策略，預設是 `AbortPolicy`：

1. **`AbortPolicy`：** 向提交任務的執行緒丟擲 `RejectedExecutionException`，讓呼叫方知道這次提交失敗，適合需要明確失敗反饋的場景。
2. **`CallerRunsPolicy`：** 線上程池尚未關閉時，由提交任務的執行緒直接執行；提交者被佔住，有機會減慢後續提交速度。執行緒池已經關閉時會丟棄任務，並非任何情況下都保證執行。
3. **`DiscardPolicy`：** 靜默丟棄當前被拒絕的任務。只適合確實允許丟棄、且不依賴該任務完成結果的工作。
4. **`DiscardOldestPolicy`：** 執行緒池未關閉時，移除工作佇列頭部任務，再嘗試提交當前任務；關閉時丟棄當前任務。它丟的是排隊任務，不是已經執行最久的任務，重試也不保證成功。

還可以自定義 `RejectedExecutionHandler`，按業務返回失敗、登記可靠待處理記錄或做受控降級。策略的選擇要回答兩個問題：任務能否丟，提交者能否承受同步執行的延遲。

## CallerRuns 什麼情況下能形成背壓

例如批處理執行緒不斷提交任務，當池飽和後，它被迫自己執行一項任務，下一次提交就推遲了，可能自然降低上游速度。

但如果提交者是 Web 請求執行緒或事件迴圈，長任務會佔住入口執行資源，擴大介面延遲；若提交者已經持有鎖或資料庫事務，還會延長這些資源的佔用。上游如果由大量獨立提交者持續灌入，單個提交者變慢也未必能控制總體流量。

因此，`CallerRuns` 是一種有條件的反饋機制，不等於可靠佇列、自動限流或“不丟任務”的承諾。執行執行緒改變後，執行緒上下文和呼叫耗時也可能與原來的非同步路徑不同。

## 為什麼靜默丟棄可能導致 Future 一直等

`submit` 通常先把任務包裝成 `FutureTask`，再交給 `execute`。如果拒絕處理只是丟棄這個包裝任務，既沒有執行，也沒有把它標記為完成或取消，返回的 `Future` 就可能一直未完成，無限等待的 get 也可能一直不返回。

`DiscardOldest` 丟掉的排隊任務也可能存在同樣問題。依賴結果的業務應獲得明確的拒絕反饋；自定義處理若選擇丟棄，需要按約定取消相應 `Future`、記錄結果並通知等待方。呼叫 get 的等待超時本身不會自動取消任務，仍需根據業務處理後續狀態。

## DiscardOldest 的“最老”如何理解

內建實現呼叫的是佇列的 `poll`，再執行一次 `execute`。對於普通 `FIFO` 佇列，隊首通常是最早等待的任務；對於優先順序佇列，隊首可能是優先順序最高的任務，所以不能不看佇列語義就使用。

而且重試期間其他執行緒仍可能提交任務，重試可以再次觸發拒絕，不能理解為騰出一個位置後新任務就一定成功。自定義策略也不宜無限重試，或在同一個已飽和的執行緒池裡再排一個“處理拒絕”的任務；阻塞等待佇列空位還可能與池內任務互相等待。

## 怎樣結合業務選擇

需要明確結果的線上請求，可以用快速失敗配合上遊限流、可控重試；不可丟失的後臺工作，應先可靠登記任務，再由可恢復流程處理，不能只靠程序內佇列和拒絕回撥。

過期取樣、可覆蓋的重新整理等允許丟棄的任務，可以設計丟棄或合併，但仍應統計拒絕數、佇列等待時間和任務失敗。無界佇列通常不會因隊滿觸發飽和拒絕，卻可能長期堆積到記憶體不足；改大佇列不等於解決容量問題。

四種策略都是 `ThreadPoolExecutor` 的靜態內部類，實現 `RejectedExecutionHandler` 介面。業務自定義策略實現的是這個介面的 `rejectedExecution` 方法，不需要修改執行緒池原始碼。

## 參考資料

- 國內：[JavaGuide：Java 執行緒池詳解](https://javaguide.cn/java/concurrent/java-thread-pool-summary.html)：用於說明拒絕的觸發條件、四種策略及預設處理方式，並連線執行緒數、佇列和生命週期。
- 國內：[JavaGuide：Java 執行緒池最佳實踐](https://javaguide.cn/java/concurrent/java-thread-pool-best-practices.html)：用於分析 CallerRuns 的提交者差異、下游容量、排隊時效和拒絕監控，解釋策略選擇的實際代價。
- 國內：[美團技術團隊：Java 執行緒池實現原理及其在美團業務中的實踐](https://tech.meituan.com/2020/04/02/java-pooling-pratice-in-meituan.html)：用於說明任務拒絕在排程保護中的位置，以及透過 RejectedExecutionHandler 定製行為的介面。
- 國外：[Oracle：ThreadPoolExecutor，Java SE 25](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/ThreadPoolExecutor.html)：用於核對四種內建策略、隊首丟棄後重試，以及自定義策略需與佇列語義匹配的條件。
- 國外：[Oracle：Future，Java SE 25](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/concurrent/Future.html)：用於區分完成、取消與等待超時，解釋被靜默丟棄的包裝任務為何可能讓結果等待無法結束。

---

## [Q-0070] Java 如何查詢和載入類，如何載入來自網路的位元組碼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0070
- **考點聚焦**：類載入過程與位元組碼定義。類載入器查詢位元組碼後定義、連結和初始化類；網路位元組碼先取得並驗證來源，再由自定義載入器定義。

## 核心回答

**`Java` 查詢類不是掃描整塊磁碟，而是由相應類載入器根據類的二進位制名稱，在自己的查詢範圍內找到或生成位元組碼，再交給 `JVM` 定義類。** 位元組碼可以來自目錄、`JAR`、模組，也可以來自網路或執行時生成的資料。

以普通應用載入 `com.example.Plugin` 為例，預設的 `ClassLoader.loadClass` 大致按以下順序處理：

1. 檢查當前載入器是否已經是這個名稱對應類的發起載入器，是則返回已有的 `Class`。
2. 嘗試交給父載入器載入；父載入器引用為 `null` 時，嘗試虛擬機器內建的啟動載入器。
3. 父載入器找不到時，再呼叫自己的 `findClass`。普通 `classpath` 場景可以把類名對映為 `com/example/Plugin.class`，在配置的目錄或 `JAR` 中查詢；自定義載入器也可以採用別的來源。
4. 得到位元組碼後，透過 `defineClass` 交給 `JVM` 建立對應的類；後續還涉及連結，並在需要時初始化。

**從網路載入，通常只需要自定義 `ClassLoader`，重寫 `findClass` 來獲取位元組陣列，再呼叫帶類名的 `defineClass`，不必因此打破雙親委派。**

## 載入、連結、初始化和雙親委派是什麼關係？

它們描述的是不同問題：

- **載入**：取得定義類的二進位制資料，在 `JVM` 中建立相應的執行時類和 `Class` 物件。
- **連結**：包括驗證、準備、解析。驗證檢查結構與位元組碼約束；準備建立靜態欄位並設定預設值；解析把符號引用確定為具體的類、欄位、方法等目標。解析可以按需進行，不要求所有引用都在初始化前一次性解析完。
- **初始化**：執行類的靜態初始化邏輯，例如靜態欄位的顯式初始化、靜態程式碼塊對應的 `<clinit>`。載入成功並不表示已經執行這些邏輯，`loadClass` 本身也不等於初始化。
- **雙親委派**：回答“優先讓哪個載入器尋找和定義這個類”，是預設類載入器的協作策略，不是上述階段中的一個階段。

以 `Java` SE 25 的內建載入器為例，有啟動、平臺和應用載入器。`JDK` 9 引入模組系統後，不能繼續把 `JDK` 8 的 `rt.jar`、擴充套件目錄和擴充套件載入器結構原樣套用；普通 `classpath` 查詢也不能代表所有模組載入過程。

## 網路位元組碼怎樣落到這個流程中？

假設應用需要從外掛倉庫載入 `com.example.Plugin`，可以這樣設計：

1. 入口仍呼叫載入器的 `loadClass`，讓已載入檢查和預設委派規則先工作。
2. 在自定義 `findClass` 中，將允許的類名對映到倉庫資源地址，獲取完整位元組陣列，並處理下載失敗、超時和內容版本。
3. 對收到的資料核對來源與完整性，再交給 `defineClass`。傳入的類名需要與位元組碼宣告匹配，Class 格式、版本和後續驗證也必須滿足執行時要求。
4. 後續由 `JVM` 按需要完成連結與初始化。外掛引用的其他類，也需要透過適當的載入器找到；載入主類並不等於所有依賴都已齊全。

因此，`HTTP` 請求拿到 200 或檔名以 `.class` 結尾，都不足以說明載入成功。反過來，位元組碼驗證透過主要說明滿足 `JVM` 的相應約束，也不表示其中的業務邏輯可以無條件信任。

這裡的 `loadClass` 負責組織流程，`findClass` 負責擴充套件查詢，`defineClass` 負責從位元組建立類。通常重寫 `findClass` 就夠了；只有需要改變父優先等委派規則時，才考慮定製 `loadClass`。

## 常見追問：同名類一定是同一個型別嗎？

不是。**執行時型別身份由“二進位制名稱 + 定義它的類載入器”共同確定。** 兩個獨立載入器分別定義相同位元組、相同名稱的類，仍可能是兩個不同型別，不能直接互相強制轉換。

外掛系統中通常讓公共介面由雙方都能委派到的公共載入器定義，再由各外掛載入器定義自己的實現。這樣既能隔離外掛實現，又能透過共同介面互動。僅僅讓兩個介面檔案的內容相同，不能代替共享同一個執行時型別。

## 參考資料

- 國內：[JavaGuide：類載入器詳解](https://javaguide.cn/java/jvm/classloader.html)：採用載入器職責、已載入檢查和雙親委派部分，解釋查詢順序以及為什麼通常擴充套件 findClass，而不是直接改 loadClass。
- 國內：[JavaGuide：類載入過程詳解](https://javaguide.cn/java/jvm/class-loading-process.html)：採用載入、連結、初始化的職責劃分，說明取得位元組碼與執行靜態初始化邏輯是兩件事。
- 國內：[JavaGuide：類檔案結構詳解](https://javaguide.cn/java/jvm/class-file-structure.html)：採用 Class 格式、類名和版本資訊部分，解釋網路下載成功後為什麼仍需檢查格式與執行時相容性。
- 國外：[Oracle：Java SE 25 ClassLoader API](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/ClassLoader.html)：採用預設 loadClass 順序、自定義網路載入器說明與 defineClass 約束，明確三個方法各自承擔的工作。
- 國外：[Oracle：Java SE 25 虛擬機器規範第 5 章](https://docs.oracle.com/javase/specs/jvms/se25/html/jvms-5.html)：採用類建立、型別身份、連結時機和初始化規定，說明定義載入器的作用及解析可以延後發生的邊界。

---

## [Q-17868] JVM 常見垃圾收集器有哪些，分別適用於什麼場景？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-17868
- **考點聚焦**：吞吐、停頓與記憶體目標。結合具體 JDK 說明收集器特徵，按負載、堆規模和延遲要求比較，並用執行日誌驗證配置。

## 核心回答

以 HotSpot 的 JDK 21 為例，**小堆和少核可以試 Serial，吞吐優先的批處理可以試 Parallel，線上服務通常從 G1 開始。** 如果已經確認 GC 停頓是尾延遲的主要來源，可以用同樣的負載對比分代 ZGC。選擇時一起看吞吐、尾延遲、CPU 和記憶體餘量。

| 收集器     | 機制與適用場景                                                                                                                                                 |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Serial     | 用一條 GC 執行緒完成回收，回收期間暫停應用。適合堆較小、CPU 核數少、對停頓要求寬鬆的小工具或服務。                                                               |
| Parallel   | 多條 GC 執行緒並行回收，應用在回收期間暫停。適合多核機器上的批處理和離線任務，可以用整批任務耗時衡量收益。                                                       |
| G1         | 按 Region 管理堆，標記階段可與應用併發，跨 Region 搬運存活物件時有停頓。JDK 21 的 HotSpot 在多數服務端配置上預設選擇 G1，適合作為線上服務的對照基線。          |
| ZGC        | 把大部分回收工作與應用併發執行，目標是縮短 GC 停頓。適合對尾延遲敏感且能留出 CPU 和堆餘量的服務。JDK 21 下可用 `-XX:+UseZGC -XX:+ZGenerational` 開啟分代模式。 |
| Shenandoah | 也以低停頓為目標，併發做標記和物件疏散。支援的平臺和發行版有差異，選型前先用目標執行環境確認是否可啟用。                                                       |

老專案還可能使用 CMS。它主要用併發標記清除回收老年代，可能積累碎片，已在 JDK 14 移除。

## 怎樣比較？

先確認實際執行的 JDK 和收集器。HotSpot JDK 21 可以在應用啟動引數中加 `-Xlog:gc`。只確認本機這套 JDK 的預設選擇，也可以執行

```bash
java -Xlog:gc -version
```

例如有一行 `Using G1`。對比候選時，固定 JDK、堆上限、CPU 配額和請求負載，先預熱，再統計業務吞吐、P99 延遲、CPU、回收後堆佔用以及 GC 停頓的分佈。若賬單批處理能容忍暫停，就看 Parallel 是否讓整批更早完成。如果是線上介面，先對齊 GC 日誌和請求尖峰，再看改用低停頓收集器後 P99 是否改善，以及高負載下併發回收能否跟上分配速度。

## 參考資料

- 國內：[JavaGuide：JVM 垃圾回收詳解](https://github.com/Snailclimb/JavaGuide/blob/main/docs/java/jvm/jvm-garbage-collection.md)：採用 Serial、Parallel 的單執行緒和多執行緒區別，以及並行與併發回收的術語。
- 國內：[汪紀丞等：《面向大資料處理框架的 JVM 最佳化技術綜述》](https://rjxb.alljournals.cn/jos/article/pdf/6502#page=5)：參考並行回收的停頓與併發回收的 CPU 成本，解釋為何要測整批耗時。
- 國內：[美團技術團隊：ZGC 的探索與實踐](https://tech.meituan.com/2020/08/06/ZGC-in-Meituan.html)：採用把流量毛刺時點與 GC 日誌對齊、檢查分配停頓的驗證方式。
- 國內：[codesphere：G1 與 ZGC](https://domaindrivenkit.com/java/g1-and-zgc)：參考同一負載下並列比較吞吐、尾延遲、CPU 和堆餘量的實驗方法。
- 國外：[Oracle JDK 21：Available Collectors](https://docs.oracle.com/en/java/javase/21/gctuning/available-collectors.html)：核對 HotSpot 的候選、G1 預設選擇的範圍與選型條件。
- 國外：[Oracle JDK 14：Release Notes](https://www.oracle.com/java/technologies/javase/14all-relnotes.html)：核對 CMS 移除的版本。
- 國外：[Red Hat build of OpenJDK 21：Shenandoah](https://docs.redhat.com/en/documentation/red_hat_build_of_openjdk/21/html/using_shenandoah_garbage_collector_with_red_hat_build_of_openjdk_21/shenandoah-gc-overview)：參考併發疏散及低停頓目標。

---

## [Q-0803] volatile 能保證什麼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0803
- **考點聚焦**：可見性、有序性與原子性。volatile 保可見性和有序性，i++ 仍非原子；複合更新用鎖或原子類。

## 核心回答

`Java` 的 `volatile` 主要保證共享欄位讀寫的**可見性，以及 `Java` 記憶體模型要求的有序性**。它不提供互斥，不能把 `i++`、先檢查再修改等複合操作變成一個原子操作。以下依據 `Java` SE 25 規範說明。

- **可見性**：對一個 `volatile` 欄位的寫，`happens-before` 於同步順序中後續對同一欄位的讀。結合程式順序和傳遞性，寫執行緒在這次釋出之前的普通寫，也能對讀執行緒隨後執行的讀取可見。
- **有序性**：編譯器和處理器不能透過重排序破壞上述同步效果。它約束的是相關操作的可觀察行為，並非讓所有程式碼都禁止重排，也不是把兩個執行緒強制排成先後執行。
- **原子性邊界**：單次 `volatile` 讀或寫是原子的，包括 `volatile long` 和 `volatile double`；但“讀、計算、寫”組合起來仍可被其他執行緒穿插。

所以它適合狀態標誌和安全釋出等場景。多個執行緒同時累加計數，可以用 `AtomicInteger.incrementAndGet()`；若要一起維護多個欄位的業務約束，通常需要鎖或其他完整的同步方案。

## 進一步解釋

### 為什麼可見性仍解決不了 i++？

假設計數器當前為 0，兩個執行緒都執行自增。它們可能先後讀到 0，各自在本地算出 1，然後分別寫回 1。每次讀寫都符合 `volatile` 規則，最後仍只增加了 1。

問題是兩次自增的步驟發生了交錯，不是“另一個執行緒沒有及時重新整理快取”。需要保證整次自增不可分割，而不只是分別保證讀取和寫入。類似地，把餘額宣告為 `volatile`，也不能讓“餘額足夠就扣款”自動成為原子操作。

### volatile 怎樣連帶釋出普通資料？

以一次性初始化為例：`ready` 初始為 `false`，唯一的釋出執行緒先準備好普通欄位中的資料，再把 `volatile ready` 置為 `true`。讀執行緒讀到這個 `true` 後，才去讀取那些資料；在沒有後續併發改寫的前提下，就能看到釋出前完成的初始化。

原因是：準備資料先於寫 `ready`，寫 `ready` 又先於相應的讀，讀執行緒再讀取資料，透過 `happens-before` 的傳遞性把這些操作連線起來。

關鍵是讀寫**同一個** `volatile` 欄位，並遵守先準備、後釋出、先觀察釋出、後使用資料的順序。寫一個欄位、讀另一個無關欄位，不能僅憑“它們都有 `volatile`”建立這種關係。

### 底層是不是每次都直接讀寫主記憶體？

這只是容易誤導的簡化說法。`JMM` 定義的是程式允許觀察到的結果；`JVM` 會結合目標處理器的記憶體模型、記憶體屏障和快取一致性機制實現這些保證。具體指令和屏障能否合併、省略，取決於 `JVM`、處理器和最佳化結果，不能把某種架構的實現寫成 `Java` 的統一指令規則。

`volatile` 也不提供執行緒排程或通知機制。用它作停止標誌，工作執行緒仍要繼續執行並再次檢查標誌；它不會自動喚醒一個阻塞中的執行緒。

## 常見追問

**引用是 `volatile`，物件裡的欄位也都執行緒安全嗎？**

不會。透過 `volatile` 引用釋出一個已經初始化好的物件，可以讓讀到該引用的執行緒看到釋出前的初始化結果；釋出後多個執行緒繼續修改物件內部的普通欄位，仍需要合適的同步。`volatile` 陣列引用也不會讓每個陣列元素自動具有 `volatile` 讀寫語義。常見做法是釋出不可變配置快照，更新時整體替換引用。

**雙重檢查鎖的單例為什麼還需要 `volatile`？**

外層檢查和快速返回沒有持有初始化使用的鎖，例項引用需要安全釋出，避免另一個執行緒看到非空引用卻看不到完整初始化結果。`volatile` 解決釋出可見性和順序，鎖與內層檢查負責協調多個初始化執行緒；只加 `volatile` 仍不能讓“檢查為空再建立”成為原子操作。

## 參考資料

- 國內：[JavaGuide：Java 併發常見面試題（二）](https://javaguide.cn/java/concurrent/java-concurrent-questions-02.html)：採用 volatile、happens-before 和自增交錯部分，解釋它能釋出什麼，以及可見性為什麼不能替代複合操作的原子性。
- 國內：[JavaGuide：Java 記憶體模型詳解](https://javaguide.cn/java/concurrent/jmm.html)：採用程式順序、volatile 與傳遞規則，把普通資料經標誌欄位釋出的保證串起來，並區分 JMM 抽象和實體記憶體。
- 國內：[沉默王二：Java volatile 關鍵字解析](https://javabetter.cn/thread/volatile.html)：採用狀態釋出和自增交錯的例子，說明適用場景；具體重排序邊界以語言規範為準。
- 國外：[Java SE 25 語言規範：Threads and Locks](https://docs.oracle.com/javase/specs/jls/se25/html/jls-17.html)：依據 §17.4.4–§17.4.5 核對同步順序、同一欄位和 happens-before，依據 §17.7 核對 volatile long、double 單次讀寫的原子性。
- 國外：[Jeremy Manson、Brian Goetz：JSR-133 FAQ](https://www.cs.umd.edu/~pugh/java/memoryModel/jsr-133-faq.html)：採用 volatile 的釋出與獲取、匹配同一欄位及雙重檢查鎖解釋，補充普通資料安全釋出的條件。

---

## [Q-2823] Java 反射是什麼，如何使用？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2823
- **考點聚焦**：執行時型別資訊與成員訪問。反射在執行時取得Class並檢查或呼叫成員，可用於框架注入與序列化；注意訪問限制、型別檢查與異常開銷。

## 核心回答

**Java 反射讓程式在執行時讀取型別資訊，並按這些資訊訪問類成員。** 我拿到 `Class<?>` 後，可以查詢構造器、方法、欄位和註解，在訪問規則允許的範圍內建立物件、呼叫方法或讀寫欄位。典型用途是框架啟動時掃描註解，找到構造器和處理方法，再根據配置建立物件或註冊路由。

使用時分三步。先從 `类型.class`、`obj.getClass()` 或 `Class.forName(...)` 拿到 `Class`。再用名字和引數型別定位成員。最後在目標物件上呼叫，把查詢失敗、訪問失敗和業務方法丟擲的異常分別處理。程式碼已經知道類和方法時，直接呼叫更易維護，編譯器也能提前檢查型別和簽名。

## 查詢、構造和呼叫示例

下面的程式在執行時匹配 `apply(int)`，用選定的構造器建立物件，再傳入 `20`，結果為 `17`。

```java
import java.lang.reflect.Method;

public class ReflectionExample {
    public static class Discount {
        private final int amount;

        public Discount(int amount) {
            this.amount = amount;
        }

        public int apply(int price) {
            return price - amount;
        }
    }

    public static void main(String[] args) throws ReflectiveOperationException {
        Class<?> type = Class.forName("ReflectionExample$Discount");
        Object target = type.getConstructor(int.class).newInstance(3);
        Method method = type.getMethod("apply", int.class);
        System.out.println(method.invoke(target, 20));
    }
}
```

`getMethod` 查詢公開方法，也能找到繼承的公開方法。`getDeclaredMethod` 查詢當前類或介面宣告的方法，包括非公開方法，但不沿繼承關係查詢。例子按形參 `int.class` 定位過載，換成 `Integer.class` 會找不到這個簽名。

## 找得到成員，為什麼仍可能呼叫失敗？

- **簽名不匹配。** 查詢階段可能拋 `NoSuchMethodException`。已經找到方法，呼叫時目標物件或實參不合要求，則可能拋 `IllegalArgumentException`。
- **訪問受限。** 能查到私有方法不表示有訪問許可權。跨命名模組做深層反射還要看目標包是否向呼叫方開放。`trySetAccessible()` 可以用來探測是否能開啟相應訪問，失敗時應處理返回值，不能直接假設可呼叫。
- **目標方法拋異常。** `Method.invoke` 會用 `InvocationTargetException` 包裝目標方法丟擲的異常，可透過 `getCause()` 讀取具體原因。排障時要區分框架的呼叫錯誤和業務方法內部出錯。

頻繁使用同一個成員時，可以在適當生命週期內複用解析結果。反射的具體成本受 JDK 版本和呼叫方式影響，JDK 18 起核心反射改用方法控制代碼實現。工程中結合實際呼叫路徑測量，並避免在能直接呼叫的熱點路徑反覆查詢成員。

## 參考資料

- 國內：[JavaGuide：Java 反射機制詳解](https://javaguide.cn/java/basis/reflection.html)：對應執行時型別資訊、構造器和欄位的用途。
- 國內：[陳樹義：大白話說 Java 反射](https://www.cnblogs.com/chanshuyi/p/head_first_of_reflection.html)：參考知道類名後取得型別、構造物件和呼叫方法的分步組織。
- 國內：[Java.li：Java 升到 17 後，反射怎麼突然報錯了](https://java.li/archives/java17-reflection-inaccessible-object)：參考模組包開放與普通公開訪問的排查差別。
- 國內：[騰訊雲開發者社群：Java 18 新功能介紹](https://cloud.tencent.com/developer/article/1983985)：參考核心反射實現切換的版本背景和基準測試的條件差異。
- 國外：[Oracle Java SE 21：Class](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/Class.html)：核對成員查詢是否包括繼承的方法和引數型別要求。
- 國外：[Oracle Java SE 21：Method](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/reflect/Method.html)：核對呼叫引數、訪問檢查和異常包裝契約。
- 國外：[OpenJDK：JEP 416](https://openjdk.org/jeps/416)：核對方法控制代碼重寫的版本，以及改動保留原有反射 API 的範圍。

---

## [Q-39117] JVM 中哪些物件可以作為 GC Roots？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-39117
- **考點聚焦**：列出執行緒棧、靜態引用等來源並解釋。

## 核心回答

**GC Roots 是垃圾收集器追蹤物件引用的起點。** 以 HotSpot 為例，常見來源是執行緒棧裡仍然有效的物件引用、原生代碼持有的 JNI 引用，以及 JVM 自己維護的引用。仍然可達的類透過靜態欄位持有的物件，也是面試中常說的存活來源。從這些起點沿強引用找到的物件需要保留，引用鏈上的中間物件和鏈尾物件雖然存活，但通常只是從根可達。

## 常見的來源有哪些？

| 來源         | 例子                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 執行緒和棧幀   | 正在使用的物件引數、區域性引用，以及 JVM 管理的活動執行緒。基本型別區域性變數不是物件引用。                                                                  |
| 類與靜態欄位 | JVM 持有的系統類可以作為根。仍存活的類透過 `static` 引用欄位持有的集合或快取會繼續可達。                                                               |
| JNI          | native 呼叫期間的區域性引用，以及透過 `NewGlobalRef` 建立的全域性強引用。後者可跨呼叫，直到透過 `DeleteGlobalRef` 釋放。JNI 弱全域性引用不會阻止物件被回收。 |
| JVM 內部引用 | 例如某些由 JVM 管理的監視器物件。診斷工具會按具體來源標註不同的根型別。                                                                                |

靜態欄位可以長期儲存物件。對支援類解除安裝的 JVM，如果一個自定義類載入器已經可以被回收，它定義的類也可能被解除安裝，此時要重新判斷靜態欄位所引用物件的可達性。部分回收還要考慮回收範圍外指向範圍內的引用，例如 G1 用記憶集幫助找到這類引用。

## 如何在排查時區分根和保留路徑？

比如類的靜態欄位 `CACHE` 引用一個 `Map`，其中的條目又引用一批業務物件。業務物件仍然可達，排查要找到它們是被哪一個欄位和容器保留。堆分析工具裡可以從物件檢視到 GC Roots 的路徑，確認是棧幀正在使用它，還是它在長壽命快取的引用鏈上。

在本地 HotSpot 21 用 JVM TI 檢視引用關係時，同一個快照中，工作執行緒用區域性變數持有的物件被標為 Java 棧區域性引用，透過 `NewGlobalRef` 保留的物件被標為 JNI 全域性根，而快取物件的入口被標為從類到物件的靜態欄位引用。快取內部的物件則沿例項欄位找到。用這些標記能區分物件本身是根，還是透過一段路徑存活。

## 參考資料

- 國內：[JavaGuide：JVM 垃圾回收詳解](https://raw.githubusercontent.com/Snailclimb/JavaGuide/main/docs/java/jvm/jvm-garbage-collection.md)：參考可達性分析、常見根來源和相互引用的物件仍可能不可達的例子。
- 國內：[CHEN川：深入理解 JVM 垃圾回收機制 · GC Roots 列舉](https://cloud.tencent.com/developer/news/688469)：參考 Java 活躍棧幀、JNI 區域性和全域性控制代碼及堆轉儲中的分類。
- 國內：[美團技術團隊：Java HotSpot G1 GC 的一些關鍵技術](https://tech.meituan.com/2016/09/23/g1.html)：參考 Remembered Set 對從其他區域指向回收區域的引用的記錄。
- 國內：[阿里雲開發者社群：使用 MAT 分析 JVM 堆轉儲](https://developer.aliyun.com/article/1005495)：參考從被保留物件往回追蹤容器欄位和當前執行緒的排查過程。
- 國外：[Java SE 21：JVM Tool Interface](https://docs.oracle.com/en/java/javase/21/docs/specs/jvmti.html#jvmtiHeapReferenceKind)：核對根引用類別與靜態欄位、例項欄位引用的區別。
- 國外：[Java SE 21：JNI Functions](https://docs.oracle.com/en/java/javase/21/docs/specs/jni/functions.html#global-and-local-references)：核對 JNI 強全域性、區域性及弱全域性引用的生命週期。
- 國外：[Java SE 21 語言規範：類和介面的解除安裝](https://docs.oracle.com/javase/specs/jls/se21/html/jls-12.html#jls-12.7)：核對與自定義類載入器可回收性的關係，以及引導類載入器定義類的邊界。

---

## [Q-0687] JVM 如何進行調優？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0687
- **考點聚焦**：停頓目標與記憶體分配壓力。先看吞吐、停頓、分配和 GC 日誌，定位堆壓力或物件生命週期；再調堆/收集器並用相同負載驗證。

## 核心回答

**先把業務目標和瓶頸找準，再改 JVM 引數。** 我會先固定 JDK、收集器、CPU 和記憶體配額、預熱時間及流量模型，記錄錯誤率、吞吐、P99、程序記憶體和 CPU。對齊應用呼叫、GC 和安全點的時間戳，區分請求慢在 JVM 內部，還是在鎖、執行緒池、下游或外部資源。只有證據指向某個 JVM 機制，才調整對應配置或程式碼，並按同樣負載複測。

| 看到的現象                             | 下一步看什麼                                           | 可能的改動                                               |
| -------------------------------------- | ------------------------------------------------------ | -------------------------------------------------------- |
| P99 毛刺與長 GC 停頓對齊               | 看停頓的原因和階段，區分停頓時間與併發回收週期總時長   | 檢查高分配路徑和大物件，再評估堆預算或收集器             |
| 頻繁 Young GC，回收後的使用量較穩定    | 看分配速率與 JFR 的物件分配取樣，查最常產生物件的方法  | 減少熱點路徑中的臨時分配。若記憶體有餘量，再對照調整堆預算 |
| 同等負載下，老年代回收後的佔用繼續爬升 | 比較可比回收後的堆基線，必要時找主要保留物件及其引用鏈 | 修復無界快取、未釋放的引用等問題                         |
| RSS 上升，Java 堆卻穩定                | 核對直接記憶體、執行緒數及棧、元空間、JVM 之外的本地分配   | 查對應的記憶體來源。增加 Java 堆可能進一步擠壓容器記憶體預算 |

## 怎樣用 GC 日誌和 JFR 驗證假設？

例如某個介面高峰期變慢，懷疑是臨時物件分配過多。以 HotSpot JDK 21 為例，可以開啟滾動 GC 和安全點日誌：

```text
-Xlog:gc*,safepoint:file=gc.log:time,uptime,level,tags:filecount=3,filesize=10m
```

在相同負載的診斷例項上採一段 JFR：

```sh
jcmd "$pid" JFR.start name=tuning settings=profile duration=60s filename=/tmp/tuning.jfr
jfr summary /tmp/tuning.jfr
```

用日誌把暫停與請求毛刺對上，再用 JFR 的分配樣本查詢高頻分配呼叫點。取樣可以輔助定位，不能拿樣本條數充當全部分配次數。一個本地 G1 分配樣例中，日誌報告一次年輕代回收從 23 MiB 降到 5 MiB，5 秒的 JFR 抓到了 GC 停頓和物件分配樣本。這個對照說明能採到兩類證據，實際介面還要看穩定負載下的趨勢。

每輪儘量只改一個主要變數。修改後對比 P99、吞吐、錯誤率、GC 停頓和資源總量。比如擴大堆減少回收次數，但觸碰了程序記憶體預算，就不能僅按 GC 次數判斷收益。

## 參考資料

- 國內：[美團技術團隊：新一代垃圾回收器 ZGC 的探索與實踐](https://tech.meituan.com/2020/08/06/ZGC-in-Meituan.html)：參考應用延遲與分配阻塞按時間對齊的真實排查過程。
- 國內：[美團技術團隊：JDK 高版本特性總結與 ZGC 實踐](https://tech.meituan.com/2025/06/20/JDK17-ZGC.html)：參考升級和更換收集器時核對版本、日誌與業務觀測。
- 國內：[阿里雲 ARMS：JVM 監控](https://www.alibabacloud.com/help/zh/arms/application-monitoring/user-guide/jvm-monitoring)：參考暫停、GC 週期及記憶體組成的不同指標口徑。
- 國內：[阿里雲 ARMS：使用 Arthas 診斷 Java 領域線上問題](https://www.alibabacloud.com/help/zh/arms/application-monitoring/user-guide/arthas-diagnosis)：參考透過執行緒棧和呼叫詳情區分程式碼熱點、等待與記憶體問題。
- 國外：[Oracle：Introduction to Garbage Collection Tuning](https://docs.oracle.com/en/java/javase/21/gctuning/introduction-garbage-collection-tuning.html)：核對不同負載與調優目標對應不同的收集器和選項。
- 國外：[Oracle：Java 21 的 java 命令](https://docs.oracle.com/en/java/javase/21/docs/specs/man/java.html)：核對統一日誌標籤、輪轉檔案和裝飾欄位。
- 國外：[Oracle：Java 21 的 jcmd 命令](https://docs.oracle.com/en/java/javase/21/docs/specs/man/jcmd.html)：核對 JFR.start 的持續時間、配置和輸出檔案引數。

---

## [Q-1005] Spring 的事務註解如何實現？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1005
- **考點聚焦**：代理攔截與事務傳播。代理攔 @Transactional 方法，按傳播規則開/加入事務，呼叫後提交或按異常規則回滾；自呼叫繞過代理需注意。

## 核心回答

**`@Transactional` 提供事務配置，由 Spring AOP 的事務攔截器在方法呼叫前後應用這些配置。** 容器啟用宣告式事務後，會把事務增強應用到符合條件的 Bean。呼叫經過代理時，`TransactionInterceptor` 查詢該方法的傳播方式、回滾規則等事務屬性，選出相應的事務管理器。事務管理器根據當前上下文和傳播方式開啟事務、加入已有事務，或按規則處理無事務呼叫。隨後才執行業務方法，最後根據結果和事務狀態提交或回滾。

## 誰處理註解，誰處理資料庫連線？

1. **容器讀取註解並建立代理。** 預設代理模式下，`@EnableTransactionManagement` 啟用事務所需的基礎設施。事務增強器透過 `TransactionAttributeSource` 讀取型別和方法上的配置，並決定哪些方法匹配事務增強。代理把匹配的呼叫交給事務攔截器處理。
2. **攔截器選擇事務邊界。** 以預設的 `REQUIRED` 為例，已有可參與的事務就加入，否則新建事務。兩個採用 `REQUIRED` 的方法可以共享同一個物理事務，內層正常返回時不會單獨提交這筆事務。
3. **事務管理器操作資源。** 以同步 JDBC 和單個資料來源為例，`DataSourceTransactionManager` 開啟本地事務時禁用連線的自動提交，並將連線繫結到當前執行緒和資料來源。`JdbcTemplate` 從同一個資料來源取得受事務管理的連線，所以業務裡連續執行的 SQL 可以共享事務。
4. **呼叫結束時處理結果。** 正常返回時走提交處理，但事務已被標記為只回滾時會回滾。異常離開業務方法時，攔截器按配置判斷是否回滾。預設對 `RuntimeException` 和 `Error` 回滾。新建的外層事務結束時還會釋放或歸還連線，並清理繫結。

## 怎樣驗證兩個寫入在同一筆事務內？

例如同一資料庫里扣減一個錢包和增加另一個錢包。`WalletService` 由 Spring 管理，兩個錢包存在，呼叫方從容器取得服務代理，`jdbc` 使用事務管理器對應的資料來源。

```java
@Transactional
public void transfer(boolean failAfterDebit) {
    jdbc.update("update wallet set balance = balance - 10 where id = 1");
    if (failAfterDebit) {
        throw new IllegalStateException("second write failed");
    }
    jdbc.update("update wallet set balance = balance + 10 where id = 2");
}
```

兩邊開始各有 100。測試先呼叫 `transfer(true)`，在事務結束後用另外一次查詢讀餘額，應為 `100, 100`。再呼叫 `transfer(false)`，應為 `90, 110`。兩個分支一起驗，可以確認方法可提交，且異常也確實回滾了已經執行的扣減。測試呼叫者不要把整個測試再包進同一個事務，否則查詢可能看到尚未提交的結果。

## 參考資料

- 國內：[JavaGuide：Spring 事務詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/system-design/framework/spring/spring-transaction.md)：參考宣告式事務、傳播方式以及事務代理的職責。
- 國內：[阿里雲開發者社群：Spring 事務原始碼解析](https://developer.aliyun.com/article/1786398)：參考事務配置來源、匹配器和攔截器的安裝過程。
- 國內：[阿里雲開發者社群：Spring 原始碼剖析之 Transactional 事務執行流程](https://developer.aliyun.com/article/1288249)：參考 JDBC 事務開始和業務呼叫前後的處理流程。
- 國內：[阿里雲開發者社群：深入解析事務管理的切面本質](https://developer.aliyun.com/article/1640631)：參考透過事務管理器區分事務邊界和業務程式碼的用法。
- 國外：[Spring Framework 6.2.7：TransactionAspectSupport 原始碼](https://github.com/spring-projects/spring-framework/blob/v6.2.7/spring-tx/src/main/java/org/springframework/transaction/interceptor/TransactionAspectSupport.java)：核對同步事務屬性處理、目標呼叫及提交和異常分支。
- 國外：[Spring Framework 6.2.7：DataSourceTransactionManager](https://docs.spring.io/spring-framework/docs/6.2.7/javadoc-api/org/springframework/jdbc/datasource/DataSourceTransactionManager.html)：核對 JDBC 連線繫結和 JdbcTemplate 使用同一連線的條件。

---

## [Q-1904] 介紹 Java 的集合體系。

- **難度**：基礎 ｜ **題型**：概念解釋 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1904
- **考點聚焦**：集合契約與訪問操作。Collection下List/Set/Queue，Map獨立鍵值；ArrayList/HashSet/Deque/HashMap按有序、去重與訪問操作舉例。

## 核心回答

**Java 集合框架主要有兩個入口。** `Collection<E>` 面向一組元素，常見用途對應 `List`、`Set`、`Queue` 和雙端的 `Deque`。`Map<K,V>` 表示鍵到值的對映，是獨立介面，每個鍵最多關聯一個值。需要遍歷對映，可以透過 `entrySet()` 取得鍵值對的集合檢視。

專案裡先選介面表達需要的操作，再選實現。比如用 `List<Order>` 表示需要保持順序的結果列表，用 `Set<Long>` 表示出現過的訂單 ID，用 `Map<Long,Order>` 表示按 ID 找訂單，選擇時還要看排序、併發和是否允許修改。

| 介面              | 契約                                   | 常見實現和選擇                                                                                                   |
| ----------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `List`            | 按位置訪問，可以有重複元素             | `ArrayList` 適合按下標讀和尾部追加。                                                                             |
| `Set`             | 元素去重                               | `HashSet` 不承諾遍歷順序，`LinkedHashSet` 預設保留插入次序，`TreeSet` 按自然順序或比較器排序。                   |
| `Queue` / `Deque` | 按策略取待處理元素，Deque 支援兩端操作 | 簡單先進先出佇列可用 `ArrayDeque`。要優先取比較規則下排在隊首的元素，可用 `PriorityQueue`。                      |
| `Map`             | 按鍵查詢或更新值                       | `HashMap` 常用於不依賴順序的索引。需要按鍵排序時可用 `TreeMap`，有共享併發讀寫時按語義考慮 `ConcurrentHashMap`。 |

## 同樣是有順序，List 和佇列有什麼區別？

對依次到達的任務 `A、B、A`，用 `List` 可以保留三次到達，並隨時按下標讀取。用 `LinkedHashSet` 得到 `A、B`，適合只看已出現的任務 ID，又想保留第一次出現的次序。用 `Deque` 做先進先出佇列，依次取出 `A、B、A`，每次取都會移除隊首。若要知道各任務累計出現次數，可以使用 `Map` 儲存 `A → 2，B → 1`。

`Collection` 是介面，`Collections` 是提供集合相關演算法和包裝的工具類。Java 21 還增加了 `SequencedCollection`、`SequencedSet`、`SequencedMap`，用來表達明確的遍歷順序並提供首尾訪問和反向檢視。需要這種契約時，不能從一個 `Set` 或 `Map` 型別本身推斷它有固定順序。

## 參考資料

- 國內：[JavaGuide：Java 集合面試題總結](https://interview.javaguide.cn/java/java-collection.html)：參考兩大介面和常用實現的分工。
- 國內：[廖雪峰：Java 集合簡介](https://liaoxuefeng.com/books/java/collection/quick-start/index.html)：參考介面、實現和泛型如何分開。
- 國內：[沉默王二：Java 集合框架全面解析](https://javabetter.cn/collection/gailan.html)：參考 Queue、Deque、優先順序佇列和典型 Map 實現。
- 國內：[美團技術團隊：Java 8 系列之重新認識 HashMap](https://tech.meituan.com/2016/06/24/java-hashmap.html)：參考 HashMap 面向按鍵操作以及與其他對映在順序和併發上的區別。
- 國外：[Oracle：Java SE 21 Collections Framework Overview](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/doc-files/coll-overview.html)：核對介面樹的主要分類和不同實現。
- 國外：[Oracle：Creating Sequenced Collections, Sets, and Maps](https://docs.oracle.com/en/java/javase/21/core/creating-sequenced-collections-sets-and-maps.html)：核對 Java 21 新增的明確順序、首尾訪問與反向檢視能力。

---

## [Q-3426] G1 垃圾收集器的機制是什麼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3426
- **考點聚焦**：Region、疏散與回收收益。G1把堆分Region，年輕代疏散與併發標記協作，按收益選擇部分老年代做Mixed回收；目標暫停可調但不是嚴格時延保證。

## 核心回答

**G1 把堆分成等大的 Region。年輕代回收會把選中區域的存活物件搬走。老年代則先併發標記，再透過幾次 Mixed GC，逐批迴收一部分收益較高的 Region。** 在 HotSpot JDK 21 中，G1 會根據歷史停頓估算本次能做多少工作。物件疏散、Remark 等階段仍需要暫停應用執行緒。

## 從 Young 到 Mixed

1. **年輕代回收。** Region 可以承擔 Eden、Survivor 或老年代的角色。一個年代由多個 Region 組成，空間可以不連續。普通新物件在 Eden 分配。Young GC 暫停應用，把年輕代的存活物件疏散到新的 Survivor 或老年代 Region，回收成功疏散的源區域。
2. **啟動併發標記。** 當老年代佔用達到啟動閾值，G1 會在一次 `Concurrent Start` 的 Young GC 暫停中啟動標記。後續主要標記工作和應用併發，期間還能發生普通 Young GC。G1 預設會依據老年代分配速度和歷史標記用時自適應調整啟動閾值。
3. **完成標記並準備候選。** `Remark` 停頓完成標記，隨後 G1 準備老年代候選區域的資訊。`Cleanup` 停頓再確定是否進入混合回收。標記用來找出存活物件和估計回收收益。
4. **混合回收。** 一次 Mixed GC 在停頓裡同時疏散年輕代存活物件和一部分老年代 Region 的存活物件。G1 會優先挑出可釋放空間多、疏散成本低的老年代區域，分批把它們加入回收集合。

## 為什麼只回收一部分也可以？

回收集合外的物件可能引用集合內的物件。G1 用記憶集（Remembered Set）記錄這些引用可能來自哪些小塊（Card），回收時到對應位置掃描，搬動目標後更新引用。寫後屏障記錄跨 Region 的引用更新，幫助維護記憶集。

併發標記還要處理另一類變化。應用寫入新引用時，舊引用可能被覆蓋。G1 的 SATB（Snapshot at the Beginning）用寫前屏障記錄舊引用，保住標記開始時可達物件的邏輯快照。

## 日誌裡怎樣辨認？

在 OpenJDK 21 上持續分配陣列並釋放部分舊陣列，一次 `-Xlog:gc` 的記錄中選取了下面幾行。省略了時間戳、用時和穿插的普通 Young GC。

```text
GC(1) Pause Young (Concurrent Start) (G1 Evacuation Pause) 34M->27M(64M)
GC(2) Concurrent Mark Cycle
GC(2) Pause Remark 56M->56M(64M)
GC(2) Pause Cleanup 36M->36M(64M)
GC(5) Pause Young (Prepare Mixed) (G1 Evacuation Pause) 57M->27M(64M)
GC(6) Pause Young (Mixed) (G1 Evacuation Pause) 57M->27M(64M)
```

`Pause Young (Mixed)` 的括號說明此次疏散包含選中的老年代 Region。`-XX:MaxGCPauseMillis` 是預測使用的目標，實際停頓可以超過它。若空間緊張，導致疏散失敗且後續仍無法及時騰出足夠空間，G1 還可能進入停頓的整堆壓縮（Full GC）。

## 參考資料

- 國內：[美團技術團隊：Java HotSpot G1 GC 的一些關鍵技術](https://tech.meituan.com/2016/09/23/g1.html)：採用記憶集記錄指向回收區域的外部引用位置的說明。
- 國內：[汪紀丞等：《面向大資料處理框架的 JVM 最佳化技術綜述》](https://rjxb.alljournals.cn/jos/article/pdf/6502#page=5)：參考等大 Region 的角色可以改變及分批處理老年代的解釋。
- 國內：[JavaGuide：JVM 垃圾回收詳解](https://github.com/Snailclimb/JavaGuide/blob/main/docs/java/jvm/jvm-garbage-collection.md)：採用根據回收價值和停頓目標選 Region 的解釋。
- 國內：[codesphere：G1 與 ZGC](https://domaindrivenkit.com/java/g1-and-zgc)：借鑑從日誌把併發標記與後續 Mixed 暫停串起來的讀法。
- 國外：[Oracle JDK 21：Garbage-First (G1) Garbage Collector](https://docs.oracle.com/en/java/javase/21/gctuning/garbage-first-g1-garbage-collector1.html)：核對 Region、Young 與 Mixed 疏散、併發標記、記憶集、SATB 和自適應 IHOP。
- 國外：[Oracle JDK 21：Garbage-First Garbage Collector Tuning](https://docs.oracle.com/en/java/javase/21/gctuning/garbage-first-garbage-collector-tuning.html)：核對停頓目標和疏散失敗可能進一步觸發 Full GC 的條件。

---

## [Q-0899] JVM 的記憶體結構如何劃分？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0899
- **考點聚焦**：執行緒私有與共享執行時區域。執行緒私有PC/棧，共享堆方法區，常量池屬方法區，規範區域與實現佈局分開。

## 核心回答

按《`Java`虛擬機器規範》的執行時資料區來講，可以先分成兩組：**每個執行緒自己的程式計數器、`Java` 虛擬機器棧，以及實現所需的本地方法棧；各執行緒共享的堆和方法區**。執行時常量池屬於方法區的一部分。

各區域的職責是：

- **程式計數器**：記錄當前執行緒正在執行的 `JVM` 指令位置；執行 `native` 方法時，其值在規範中未定義。
- **`Java` 虛擬機器棧**：儲存方法呼叫的棧幀。棧幀包含區域性變數表、運算元棧，以及動態連結和方法返回等所需資訊；方法正常返回或異常退出時，對應棧幀結束。
- **本地方法棧**：支援 `native` 方法等本地執行。它的具體結構和是否單獨實現由虛擬機器決定，不能直接套用 `Java` 棧幀的全部結構。
- **堆**：在規範抽象中，為類例項和陣列分配空間，由各執行緒共享，是垃圾收集管理的重要區域。
- **方法區**：儲存類級結構，例如欄位和方法資料、方法程式碼、執行時常量池。規範規定職責，具體儲存佈局由虛擬機器實現決定。

這裡討論的是**執行時記憶體區域**；`JMM` 則主要回答執行緒間共享變數的可見性、有序性等併發規則，兩者需要區分。

## 堆和棧怎樣配合？

假設一個方法建立了使用者物件，並把引用儲存在區域性變數中。可以理解為：當前呼叫的棧幀儲存區域性引用，物件本身在堆中；另一個執行緒也可能持有指向同一個物件的引用。

因此，“棧是執行緒私有的”並不能推出“區域性變數引用的物件一定不會被其他執行緒訪問”。方法返回後，棧幀結束；若物件仍被其他可達引用持有，它也不會因為這個方法返回就立即回收。`JIT` 還可能消除部分物件的實際分配，不能把原始碼中的每次 `new` 都直接等同於一次實際堆分配。

## 方法區、永久代和元空間是什麼關係？

**方法區是規範中的邏輯區域，永久代和元空間是討論 `HotSpot` 實現時使用的概念。**

`HotSpot` 在 `JDK` 8 移除了永久代，類後設資料改由使用本地記憶體的元空間等設施儲存；方法區所代表的職責仍然存在。不能把這理解成“規範刪掉了方法區”，也不能把所有與類相關的資料和所有堆外記憶體都統稱為元空間。

元空間同樣有容量風險。以 `JDK` 25 的引數定義為例，`-XX:MaxMetaspaceSize` 可以限制類後設資料使用的本地記憶體；未設定這個上限，也仍受可用本地記憶體和程序環境約束，並不代表不會溢位。

## JVM 程序的記憶體只有這些嗎？

執行時資料區是邏輯分類，排查程序記憶體時還需要看具體實現的物理佔用，例如執行緒棧、元空間、`JIT` 程式碼快取、`NIO` 直接緩衝區和其他本地庫分配。

所以，**`-Xmx` 限制 `Java` 堆，不能拿它當作整個 `Java` 程序的記憶體上限**。直接記憶體也不是規範另外規定的一個執行時資料區；`-XX:MaxDirectMemorySize` 主要約束 `NIO` 直接緩衝區分配，不覆蓋任意本地庫的全部記憶體。

## 常見追問

**哪些區域可能報記憶體相關錯誤？** 棧所需深度超過允許範圍可能拋 `StackOverflowError`；規範允許動態擴充套件的棧在擴充套件失敗，或新執行緒初始棧無法分配時，可能拋 `OutOfMemoryError`。堆和方法區無法滿足分配也可能 `OOM`。程式計數器則沒有規範規定的 `OOM` 情形。

**堆是否一定分為 `Eden`、兩個 `Survivor` 和老年代？** 這些是具體垃圾收集器的組織方式，不是所有 `JVM` 實現都必須採用的物理佈局。回答執行時資料區時先說明堆的職責，再結合實際收集器討論分代和 Region。

## 參考資料

- 國內：[JavaGuide：Java記憶體區域詳解](https://javaguide.cn/java/jvm/memory-area.html)：執行緒私有與共享區域、棧幀和方法區演進部分用於梳理各區域職責，並解釋物件引用、物件本身和實際分配最佳化的區別。
- 國內：[沉默王二：深入理解JVM的執行時資料區](https://javabetter.cn/jvm/neicun-jiegou.html)：方法呼叫對應棧幀、堆中物件生命週期和元空間的討論，用於把區域劃分連線到一次方法呼叫的執行過程。
- 國內：[紀兵 / 美團：Spring Boot引起的“堆外記憶體洩漏”排查及經驗總結](https://tech.meituan.com/2019/01/03/spring-boot-native-memory-leak.html)：對堆、程式碼區域和本地分配分別排查的過程，說明為什麼堆使用量不能代表整個程序的記憶體佔用。
- 國外：[Java虛擬機器規範 SE 25：執行時資料區與棧幀](https://docs.oracle.com/javase/specs/jvms/se25/html/jvms-2.html#jvms-2.5)：第2.5、2.6節定義各區域的歸屬、用途、棧幀生命週期和異常條件，是邏輯劃分與實現自由度的依據。
- 國外：[JDK 25：java命令說明](https://docs.oracle.com/en/java/javase/25/docs/specs/man/java.html)：堆、執行緒棧、元空間與直接緩衝區引數的說明，用於核對各上限具體限制哪類記憶體，避免把堆上限擴大為程序上限。

---

## [Q-24555] Java 物件導向的封裝、繼承和多型各是什麼，實際如何使用？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-24555
- **考點聚焦**：分別用實際類和方法呼叫舉例。

## 核心回答

**封裝**把狀態和修改它的規則放在同一個物件裡，呼叫方只能透過公開方法使用。**繼承**讓一個更具體的類沿用父類的型別約定和通用實現，同時可以重寫允許變化的步驟。**多型**讓呼叫方用同一個父類或介面呼叫例項方法，Java 在執行時根據物件的實際型別選擇實現。例如多個配送方式都接受重量並給出報價，基礎校驗一致，費用規則隨配送方式變化。

## 同一個配送入口怎樣支援兩種報價？

下面用教學整數表示費用。基礎類只對外開放 `quote`，內部儲存重量上限。兩個子類都接受這份契約，僅重寫計算費用的方法。

```java
abstract class Delivery {
    private final int maxKg;

    Delivery(int maxKg) {
        if (maxKg <= 0) {
            throw new IllegalArgumentException("maxKg");
        }
        this.maxKg = maxKg;
    }

    public final int quote(int kg) {
        if (kg <= 0 || kg > maxKg) {
            throw new IllegalArgumentException("kg");
        }
        return price(kg);
    }

    protected abstract int price(int kg);
}

final class StandardDelivery extends Delivery {
    StandardDelivery() { super(20); }
    @Override protected int price(int kg) { return 5 + kg; }
}

final class ExpressDelivery extends Delivery {
    ExpressDelivery() { super(10); }
    @Override protected int price(int kg) { return 10 + 2 * kg; }
}

public class DeliveryExample {
    public static void main(String[] args) {
        Delivery[] options = {new StandardDelivery(), new ExpressDelivery()};
        for (Delivery option : options) {
            System.out.println(option.quote(3));
        }
    }
}
```

輸出依次是 `8` 和 `16`。外部程式碼無法直接修改 `maxKg`。子類繼承共同校驗，同一個 `Delivery` 型別的變數可以引用兩種物件，`quote` 內部的 `price` 會分派到當前實際型別。若加入新配送方式，只要遵守報價契約，原來的呼叫程式碼就能使用它。

## 什麼時候用介面或組合更清楚？

父類適合表達穩定的「是一種」關係，讓子類保持相同的呼叫約定。若變化的是折扣規則，配送物件可以接收一個 `DiscountPolicy` 介面來委託計算。同一種配送方式就能搭配不同折扣，避免為每種搭配都建子類。介面也能提供多型。執行時分派說的是可重寫的例項方法，靜態方法和欄位遵循各自的查詢規則，過載則由編譯器先確定適用簽名。

## 參考資料

- 國內：[廖雪峰 Java 教程：多型](https://liaoxuefeng.com/books/java/oop/basic/polymorphic/index.html)：參考父類引用呼叫子類重寫方法的示例。
- 國內：[騰訊雲開發者社群：《Java 程式設計》繼承與多型](https://cloud.tencent.com/developer/article/2621371)：核對訪問修飾符、私有欄位和公開方法在封裝中的分工。
- 國內：[碼出高效：Java 開發手冊](https://developer.aliyun.com/article/811088)：參考 Java 方法覆寫、過載及多型機制的區分。
- 國內：[清華大學出版社：Java 程式設計案例教程](https://www.tup.tsinghua.edu.cn/upload/books/yz/101518-01.pdf#page=9)：核對方法重寫時簽名及訪問許可權的約束。
- 國外：[Dev.java：Polymorphism](https://dev.java/learn/language/oop/inheritance/polymorphism/)：核對同一個宣告型別引用不同實際物件時的虛方法分派。
- 國外：[Java 語言規範第 8 章：Classes](https://docs.oracle.com/javase/specs/jls/se21/html/jls-8.html)：核對單類繼承、可重寫例項方法及 `final` 擴充套件限制。

---

## [Q-0988] HashMap 的 put 完整流程和擴容條件是什麼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0988
- **考點聚焦**：桶定位、衝突處理與擴容。hash 定桶、桶內查重更新/插入，必要時樹化，計數過閾值擴容；按具體 JDK 核容量與遷移。

## 核心回答

以 `OpenJDK` 8u412 的 `HashMap` 為例，`put` 的主線是**計算 `hash`、定位桶、查重或插入、必要時調整桶結構，最後更新計數並檢查擴容**：

1. 對鍵的 `hashCode` 做擾動；`null` 鍵的內部 `hash` 為 0。表尚未分配時，先透過 `resize` 完成初始化。
2. 用“內部 `hash` 與陣列長度減一按位與”定位桶。空桶直接放新節點。
3. 桶非空時，先檢查首節點是否為同一個鍵；是樹桶則走樹插入，否則遍歷連結串列。找到相等鍵就更新值並返回舊值；沒有相等鍵才追加新節點。
4. 連結串列新增節點後達到相應條件，會嘗試樹化；表容量不足時優先擴容。
5. 新增對映才增加 `size` 等計數；如果新增後的 `size` 大於 `threshold`，再執行擴容。已有鍵的普通值替換不會增加 `size`，也不會因此觸發這一負載閾值檢查。

因此，擴容既可能來自元素數量超過閾值，也可能來自長衝突鏈在小表上的處理；首次分配陣列同樣複用了 `resize` 方法，不能把這些情況都理解成“原表已經裝滿”。

## 相等鍵怎樣判斷

`HashMap` 不是隻比較桶位置，也不是隻比較 `hash`。普通節點會先比較內部 `hash`，再檢查鍵是否為同一引用，或滿足 `equals`。不同鍵可能同桶，也可能具有相同 `hash`，所以仍要判斷鍵的相等性。

查到已有鍵時替換的是值，鍵值對映數量不變。`put` 返回舊值；返回 `null` 既可能表示此前沒有這個鍵，也可能表示舊值就是 `null`，因為 `HashMap` 允許 `null` 值。

鍵在存入後若改變了影響 `hashCode`、`equals` 的欄位，可能無法按預期定位或匹配原節點。通常應選擇等價關係穩定的鍵，不能指望擴容修復可變鍵造成的問題。

## 擴容閾值和樹化條件怎樣配合

`size` 是對映條數，`capacity` 是桶陣列長度，二者不同。`threshold` 通常與容量、負載因子有關；預設負載因子是 0.75。例如容量為 16 時，常規閾值為 12，在沒有提前因衝突觸發擴容的情況下，插入第 13 個不同鍵後超過閾值，擴為 32。

樹化針對的是單個桶的衝突程度，不是全表的 `size`。長鏈達到嘗試樹化的條件時，如果桶陣列還小，擴容可能先把衝突分散到兩個桶，所以優先擴容；容量足夠時才轉換為樹。不能把“連結串列長”和“全表裝載率高”當成同一條件，也不應只背一個節點數就斷言一定樹化。

預設構造時還沒有實際分配桶陣列，第一次 `put` 才進行分配。容量達到實現的最大限制後，也不會無限翻倍。

## 擴容具體搬哪些資料

`resize` 分配更大的桶陣列，遍歷舊桶並遷移節點。對容量翻倍時的普通連結串列，只需檢查節點內部 `hash` 與舊容量按位與的結果：為 0 的留在原下標，非 0 的移動到“原下標加舊容量”；兩個分組內部保持相對順序。樹桶則透過相應拆分邏輯處理，必要時恢復為連結串列。

例如內部 `hash` 為 3、19，在容量 16 時都落在下標 3；擴為 32 後分別落在 3、19。這是利用節點儲存的 `hash` 重新定位，不是重新呼叫每個鍵的 `hashCode`。擴容仍要處理舊節點和桶陣列，會有時間與空間成本，不能認為這條位運算讓整個擴容變成 O(1)。

## 追問：put 的流程完整，為什麼仍不支援併發

這些檢查、指標修改、計數和遷移沒有為多個執行緒建立完整同步協議。兩個執行緒都發現同一桶為空後寫入，就可能覆蓋入口；替換值、遍歷、擴容也要遵守同步要求。需要共享更新時使用適合的併發容器或統一外部同步，不能把尾插、紅黑樹或 `fail-fast` 當成執行緒安全機制。

## 參考資料

- 國內：[JavaGuide：HashMap 原始碼分析](https://javaguide.cn/java/collection/hashmap-source-code.html)：用於串聯 putVal 的各分支，以及新增計數、閾值判斷、樹化和 resize 的呼叫關係。
- 國內：[美團技術團隊：Java 8 系列之重新認識 HashMap](https://tech.meituan.com/2016/06/24/java-hashmap.html)：用於解釋已有鍵更新與新鍵插入的區別，以及擴容時按新增位拆分舊桶的過程。
- 國內：[沉默王二：Java HashMap 詳解](https://javabetter.cn/collection/hashmap.html)：用於解釋內部 hash、桶下標和裝載率，並用容量變化說明衝突節點怎樣重新分佈。
- 國外：[OpenJDK：JEP 180](https://openjdk.org/jeps/180)：用於解釋長衝突鏈樹化的目標，以及為什麼不能將實現最佳化理解為介面和遍歷順序保證的改變。
- 國外：[Oracle：HashMap，Java SE 8](https://docs.oracle.com/javase/8/docs/api/java/util/HashMap.html)：用於核對 null、負載因子、外部同步與 fail-fast 的契約，限定原始碼流程的使用條件。

---

## [Q-0403] 介面與抽象類有什麼區別，真實業務中如何選擇？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0403
- **考點聚焦**：能力契約與實現複用。介面定義可替換能力，抽象類共享狀態和實現骨架；多種不相關實現用介面，一組強關聯實現再考慮抽象基類。

## 核心回答

**介面適合定義可替換的能力約定，抽象類適合為一組相關實現提供共同的狀態、約束和實現骨架。** 選擇時不能只背“單繼承、多實現”，也不能再把介面理解成“只能宣告沒有方法體的方法”。

以現代 `Java`（這裡按 `Java` SE 25 規則）比較：

- **型別關係**：類只能直接繼承一個類，但可以實現多個介面；介面也可以繼承多個介面。介面便於讓不同繼承體系中的類遵守同一約定，抽象類則佔用了實現類的父類位置。
- **狀態和構造**：抽象類可以有例項欄位、構造器和不同可見性的成員，用於初始化和維護公共狀態。介面沒有例項欄位或構造器，欄位隱含為 `public static final`，不能用來儲存每個物件獨立的可變狀態；`final` 引用也不等於其指向的物件不可變。
- **方法實現**：抽象類可以同時有抽象方法和具體方法。`Java` 8 起，介面可以有 `default`、`static` 方法；`Java` 9 起，可以有 `private` 方法，在介面內部複用實現。介面並非完全不能複用程式碼。
- **例項化**：兩者都不能直接例項化，但都可以作為變數、引數和返回值型別。抽象類不要求一定含有抽象方法，具體子類則必須補齊尚未實現的抽象方法。

## 真實業務中怎麼選擇？

以接入多個支付渠道為參考例子，呼叫方需要的是發起支付、查詢結果等能力，而不是依賴某個渠道的實現細節。可以先定義 `PaymentGateway` 介面，讓不同渠道分別實現，呼叫方透過這個約定使用它們。這樣實現類仍能繼承自己需要的其他父類，也方便替換實現和測試替身。

如果其中幾種實現確實共享穩定的狀態與流程，例如都要依次完成引數校驗、請求構造、傳送、響應轉換，而且流程約束相同，可以再提供實現該介面的抽象基類：儲存公共依賴或配置，實現公共步驟，讓子類補充渠道差異。必要時把不允許改變的流程入口定義為 `final`，保留明確的擴充套件點。

因此，**介面和抽象類可以同時使用**：呼叫方依賴介面，部分實現選擇複用抽象基類，其他實現直接實現介面。

也不要為了減少幾行重複程式碼就建立繼承關係。若公共部分只是日誌、簽名或序列化等獨立能力，可以把它們做成被組合的協作物件。否則基類很容易堆滿條件分支，某個子類每次都要繞過或覆蓋公共行為，反而增加修改成本。

## 有 default 方法，為什麼還需要抽象類？

`default` 適合基於介面已有能力提供一個合理的預設行為；介面的 `private` 方法可幫助這些預設行為複用內部程式碼。但介面不能像抽象類那樣，透過構造器建立每個例項的狀態和約束，也不能提供 `protected` 例項擴充套件點。

此外，介面宣告的 `static` 方法不由實現類繼承為例項行為，`private` 方法也不會成為實現類可覆蓋的擴充套件點。它們不能直接替代抽象類中的狀態和繼承結構。

給現有介面增加 `default` 方法，也不代表一定沒有相容問題。如果多個無明確優先關係的介面提供了衝突的預設實現，子型別需要顯式解決衝突；預設行為是否符合每個實現的業務語義，也要單獨判斷。

## 面試中怎麼把取捨講具體？

可以回答三個問題：**呼叫方需要穩定的什麼能力；實現之間是否確實存在共同狀態和流程；這些共同部分是否穩定到值得用繼承繫結。**

如果主要是隔離不同實現，介面通常更合適；如果相關實現需要共享受約束的狀態和流程，抽象類有價值；如果只是複用獨立工具能力，組合通常更靈活。設計不要求每個類都配一個介面或抽象父類，應由實際變化點決定。

## 參考資料

- 國內：[JavaGuide：Java 基礎常見面試題——介面和抽象類](https://javaguide.cn/java/basis/java-basic-questions-02.html)：借鑑設計目的、狀態、繼承關係與 Java 8/9 介面方法的比較，組織正文中介面和抽象類的區別及業務選型依據。
- 國內：[沉默王二：Java 抽象類](https://javabetter.cn/oo/abstract.html)：採用公共實現複用與“固定流程、子類補差異”的例子，說明什麼樣的實現骨架適合抽象類。
- 國內：[沉默王二：Java 介面](https://javabetter.cn/oo/interface.html)：採用能力約定、介面欄位與預設方法部分，解釋介面怎樣讓不同實現遵循統一使用方式，以及為什麼不宜把它當常量容器。
- 國外：[Oracle：Java SE 25 語言規範第 9 章 Interfaces](https://docs.oracle.com/javase/specs/jls/se25/html/jls-9.html)：採用介面成員、欄位和方法繼承規定，明確 default、private、static 的職責與預設實現衝突的處理邊界。
- 國外：[Oracle：Java SE 25 語言規範第 8 章 Classes](https://docs.oracle.com/javase/specs/jls/se25/html/jls-8.html)：採用抽象類、父類和構造器規定，說明不能直接例項化、可以參與子類構造，以及單繼承帶來的設計約束。

---

## [Q-0874] HashMap 在 JDK 1.8 相比 1.7 有哪些最佳化，為什麼改變插入方式？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0874
- **考點聚焦**：桶結構與擴容遷移變化。JDK 8 增加長桶樹化，擴容時按舊容量位將節點分成兩組並保持組內順序；結合原始碼解釋它如何區別於 JDK 7 的遷移方式。

## 核心回答

`JDK` 8 的 `HashMap` 相比 `JDK` 7，主要最佳化了**衝突桶結構、擴容遷移和雜湊擾動**。以下對比以 `OpenJDK` `7u80` 與 `8u412` 的實現為例：

1. **長衝突鏈可以轉成紅黑樹。** `JDK` 7 主要使用陣列加連結串列；`JDK` 8 在滿足條件時樹化，減少大量衝突下長鏈掃描的代價。表容量較小時會優先擴容，並非一發生碰撞就建樹。
2. **擴容按新增的一位拆分。** 容量翻倍後，節點留在原桶，或移動到“原桶下標加舊容量”的位置，可以依據節點已儲存的 `hash` 直接拆成兩個目標組，簡化重新定位。
3. **連結串列插入與遷移不再依靠頭插反轉。** `JDK` 8 普通連結串列追加新鍵時使用尾插，擴容也保持拆分後各組的相對順序，避開了 `JDK` 7 頭插遷移反轉連結串列所關聯的經典環鏈競爭路徑。
4. **雜湊擾動更簡潔。** `JDK` 8 用原始 `hashCode` 與其高 16 位異或，使高位參與桶定位，配合樹化等機制處理碰撞。

這些改變改善了衝突和遷移處理，**沒有把 `HashMap` 改成執行緒安全容器**，也沒有增加遍歷順序保證。

## 頭插與尾插要分清兩處操作

第一處是普通 `put`：`JDK` 7 新增衝突節點時可直接放到桶首；`JDK` 8 在檢查連結串列是否已有相等鍵的過程中，未找到則追加到尾部。已有鍵仍是更新其值，並不是每次 `put` 都追加新節點；樹桶也走自己的插入邏輯。

第二處是擴容遷移，也是歷史併發環鏈的關鍵。`JDK` 7 遍歷舊鏈，把當前節點頭插到新桶，會改變 `next` 指向並反轉同一目標桶內的順序。多個執行緒無同步地交錯遷移同一批節點，可能利用已被另一個執行緒改動的連結形成環。

`JDK` 8 對普通連結串列維護低位組和高位組的頭尾指標，按舊鏈順序追加到相應組，再分別接到新表，避免這種反轉過程。不過“尾插”不是同步手段：兩個執行緒同時插入仍可能覆蓋桶入口、丟失計數或產生其他不一致。不能將“換尾插”解釋成所有併發問題已經解決。

## 擴容為什麼只看一位

桶容量是 2 的冪，定位使用“內部 `hash` 與容量減一按位與”。例如容量從 16 變為 32，掩碼從 15 變為 31，只多考慮值為 16 的那一位：

- 該位為 0，節點仍在原下標；
- 該位為 1，節點移到原下標加 16。

例如內部 `hash` 為 3 和 19，舊錶中都在下標 3；擴容後分別在 3 和 19。這裡使用的是節點儲存的內部 `hash`，不是說重新呼叫每個鍵的 `hashCode`。

`JDK` 7 遷移會逐節點按新容量計算目標下標，部分路徑還可能因替代雜湊機制變化重新計算 `hash`；不能籠統說 `JDK` 7 每次擴容都重新呼叫所有鍵的 `hashCode`。`JDK` 8 的最佳化在於直接按這個新增位把舊桶拆成兩組，擴容仍需遍歷和處理舊節點，並非 O(1)。

## 樹化為什麼不能只背一個閾值

樹節點比普通連結串列節點更復雜、佔用更多空間，所以只在衝突足夠多且表容量合適時使用；表太小，擴容可能已經能把碰撞節點分開。樹化改善的是衝突桶的處理，良好的 `hashCode` 和正確的 `equals` 仍然重要，不能承諾任意鍵、任意操作都獲得同一種複雜度。

“保持拆分後各組的相對順序”也不等於保持整張 `Map` 的遍歷順序。`HashMap` 的迭代順序始終沒有契約保證，需要順序時應選擇滿足相應順序語義的容器。

## 參考資料

- 國內：[JavaGuide：HashMap 原始碼分析](https://javaguide.cn/java/collection/hashmap-source-code.html)：參考 JDK 7/8 桶結構、雜湊擾動、插入和擴容的比較，組織正文中的版本變化及樹化與擴容的配合條件。
- 國內：[美團技術團隊：Java 8 系列之重新認識 HashMap](https://tech.meituan.com/2016/06/24/java-hashmap.html)：用於比較頭插遷移和 JDK 8 的高低位拆分，解釋擴容後節點位置及順序變化。
- 國內：[沉默王二：Java HashMap 詳解](https://javabetter.cn/collection/hashmap.html)：用於說明內部 hash、桶下標和容量翻倍的關係，幫助區分重新定位與重新計算鍵的雜湊。
- 國外：[OpenJDK：JEP 180，Handle Frequent HashMap Collisions with Balanced Trees](https://openjdk.org/jeps/180)：用於說明 JDK 8 引入樹化的目標、管理樹結構的代價及迭代順序仍受原有契約約束。
- 國外：[Oracle：HashMap，Java SE 8](https://docs.oracle.com/javase/8/docs/api/java/util/HashMap.html)：用於核對 JDK 8 仍需外部同步、遍歷順序不受保證，以及 fail-fast 不能作為併發安全機制。

---

## [Q-1313] HashMap 頭尾插和併發環鏈問題如何理解？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1313
- **考點聚焦**：遷移交錯與併發安全。JDK7 併發擴容交錯改 next 可成環，頭插本身不必然成環；JDK8變遷移方式仍不執行緒安全。

## 核心回答

`HashMap` 的頭插、尾插是連結串列連線方式；併發環鏈則是**多個執行緒無同步遷移同一批節點，交錯改寫 `next` 指標**造成的結構破壞。正常的單執行緒頭插本身不會把無環連結串列變成環。

以 `OpenJDK` `7u80` 為例，普通新增節點採用桶首插入，擴容遷移也把舊節點頭插到新桶，可能反轉同一目標桶的連結串列。多個執行緒併發擴容時，一個執行緒儲存的“下一個節點”可能已被另一個執行緒重新連線，最終形成環，某些沿該桶遍歷的查詢便可能無法結束。

`OpenJDK` `8u412` 的普通連結串列新增使用尾部追加，擴容則按新增的一位拆成兩組，並保持各組相對順序，避開了這條經典的頭插反轉路徑。但 `HashMap` 仍非執行緒安全，尾插不會防止丟條目、計數競爭或讀取不一致；共享更新應使用併發容器或統一同步。

## 一個兩節點交錯，環是怎樣形成的

假設舊桶為 A→B→`null`，A、B 是不同鍵，擴容後仍落在同一個目標桶。兩個執行緒各有自己的新陣列，但遷移操作複用了同一批舊節點：

1. 執行緒一處理 A，先儲存“下一個是 B”，隨後暫停。
2. 執行緒二完整遷移這個桶。先把 A 接到自己的空桶，再把 B 插到 A 前面，舊節點關係變為 B→A→`null`。
3. 執行緒一恢復，把 A 接到自己的空桶，然後沿之前儲存的 B 繼續。此時從 B 讀到的 `next` 已經是執行緒二寫入的 A。
4. 執行緒一處理 B 時，儲存“下一個是 A”，把 B 放到 A 前面。接著又處理了一次 A，將 A 的 `next` 接到當前桶首 B。
5. 執行緒一的新桶因此變成 A→B→A，形成環。

關鍵在於：**新陣列是各執行緒的，節點物件卻是共享的**；執行緒一儲存的區域性引用，並沒有儲存一份不會變化的連結串列快照。查詢一個落在該桶但不存在的鍵時，若遍歷邏輯一直沿 `next`，就可能在環中無限迴圈。並不是每次併發 `put` 都必然形成環，命中首節點的查詢也未必表現為卡死。

## JDK 8 為什麼不能簡化成“尾插就安全”

普通插入和擴容遷移是兩處不同邏輯。`JDK` 8 普通 `put` 會先檢查是否存在相等鍵，已有鍵更新值，只有新鍵才追加節點；樹桶走樹的處理路徑。擴容時維護高低兩組的頭尾指標，分別接到新表，而不是把所有節點簡單接到一個新尾部。

保持分組內順序減少了舊反轉遷移相關的問題，但這些操作本身仍沒有 `CAS` 或完整加鎖協議。兩個執行緒都判斷同一桶為空後賦值，仍可能覆蓋入口；`size` 的遞增也不是併發原子計數。甚至自行寫一套尾插遷移，只要沒有解決共享指標競爭，就不能據此宣稱執行緒安全。

此外，分組內相對順序不是 `HashMap` 的全域性迭代順序契約。擴容會改變桶分佈，程式不能依賴偶然觀察到的遍歷順序。

## 追問：線上出現卡死或丟資料，怎麼判斷

先確認實際 `JDK` 版本和具體訪問路徑，檢查是否有共享 `HashMap` 被無同步修改。歷史版本若出現長時間卡在桶鏈遍歷、CPU 持續忙等現象，執行緒棧和結構證據可以幫助判斷是否涉及環鏈；不能只憑 CPU 高就斷言是這個問題。

修復應消除無保護共享修改，例如使用 `ConcurrentHashMap`，或者讓所有相關讀寫遵守同一同步協議。`fail-fast` 僅是盡力發現某些違規修改，不保證檢測這種結構問題。升級 `JDK` 有價值，但不能代替修正併發訪問方式。

## 參考資料

- 國內：[JavaGuide：Java 集合常見面試題（下）](https://javaguide.cn/java/collection/java-collection-questions-02.html)：用於定位 JDK 7 擴容環鏈的版本範圍，並說明 JDK 8 仍存在非執行緒安全訪問風險。
- 國內：[美團技術團隊：Java 8 系列之重新認識 HashMap](https://tech.meituan.com/2016/06/24/java-hashmap.html)：採用舊 transfer 頭插反轉及執行緒暫停恢復的節點變化，解釋正文中 JDK 7 併發擴容形成環鏈的交錯過程。
- 國內：[沉默王二：Java HashMap 詳解](https://javabetter.cn/collection/hashmap.html)：用於區分環鏈、併發 put 丟資料等問題，並解釋擴容中的共享節點和區域性 next 引用。
- 國外：[Oracle：HashMap，Java SE 8](https://docs.oracle.com/javase/8/docs/api/java/util/HashMap.html)：用於核對 JDK 8 的外部同步要求、無迭代順序保證，以及 fail-fast 只能用於診斷的邊界。
- 國外：[Java 語言規範第 17 章：Threads and Locks](https://docs.oracle.com/javase/specs/jls/se25/html/jls-17.html)：用於說明無 happens-before 約束的共享讀寫構成資料競爭，以及為什麼需要完整的同步協議。

---

## [Q-1006] 哪些情況會導致事務註解失效？

- **難度**：進階 ｜ **題型**：故障排查 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1006
- **考點聚焦**：代理路徑與異常、資源邊界。先核呼叫是否經代理，再查回滾異常、傳播和資源邊界，自呼叫或吞異常常使行為不符預期。

## 核心回答

先區分兩類現象：事務增強根本沒有生效，或者事務已經建立，但回滾規則、傳播方式和資源範圍不符合預期。以 `Spring Framework` 6.2 的代理式事務為例，重點檢查是否經過代理、方法能否被代理、異常是否觸發回滾，以及操作是否真的加入同一個事務。

## 沒有進入事務增強

**繞過代理**：同類內用 `this` 自呼叫，不會重新經過代理；直接 `new` 的物件或沒有交給 `Spring` 管理的物件，也不會自動獲得事務增強。應把需要獨立事務邊界的行為放在明確的 `Bean` 呼叫邊界中，並確認呼叫者拿到的是代理。

**代理與方法限制**：類代理不能透過覆蓋增強 `private`、`final` 方法，`final` 類也受限制；介面代理要求事務方法是代理介面中的 public 方法。但不能籠統說“非 public 全失效”：`Spring` 6 的類代理預設也可支援 protected 和包可見方法，仍需結合具體代理配置判斷。

**基礎設施未啟用**：只有註解不夠，還需要事務管理配置、合適的事務管理器以及正確的資料訪問資源。多資料來源下選擇錯管理器，可能只保護了另一套連線。

## 有事務但結果不符合預期

預設規則通常對 `RuntimeException` 和 `Error` 回滾，對受檢異常不自動回滾；可以配置具體回滾規則。`Spring` 6.2 還支援調整全域性預設規則，因此排查時要看專案實際設定。方法內部捕獲異常並正常返回時，攔截器可能看不到需要回滾的異常；但底層已把事務標為 rollback-only 的情況又可能在提交時失敗。

傳播行為也會改變邊界。例如 `REQUIRES_NEW` 是獨立事務，外層回滾不自動撤銷已提交的內層；`NOT_SUPPORTED` 暫停事務。它們可能是配置符合定義，卻與業務預期不一致，不能一概稱為註解沒起作用。

普通執行緒繫結事務不會自動覆蓋新建執行緒或執行緒池裡的工作；響應式事務使用另一種上下文模型，也不能混用。資料庫和儲存引擎必須支援相關事務，連線還需正確參與其中。上傳物件儲存、傳送外部請求等動作，通常不在本地資料庫事務的原子範圍內。

## 怎樣定位

檢查代理型別、事務管理器、呼叫邊界和實際連線，開啟有範圍的事務診斷；在真實資料來源整合測試中製造異常，確認寫入和回滾結果。測試也要覆蓋提交路徑，防止測試框架自己的事務回滾掩蓋應用邊界問題。

資料庫事務之外的訂單、積分、訊息等一致性，還需根據邊界選擇可靠事件、冪等或補償。

## 參考資料

- 國內：[JavaGuide / Snailclimb：Spring 事務詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/system-design/framework/spring/spring-transaction.md)：參考事務使用注意事項，按代理、異常和資源範圍組織正文的事務失效排查。
- 國內：[JavaGuide / Snailclimb：IoC 與 AOP 詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/system-design/framework/spring/ioc-and-aop.md)：借鑑代理機制，解釋正文中繞過 Bean 代理的自呼叫為何不會重新應用事務增強。
- 國內：[JavaGuide / Snailclimb：Spring 常見註解：事務](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/system-design/framework/spring/spring-common-annotations.md)：參考事務註解作用範圍與方法級配置覆蓋，說明正文中實際生效的回滾屬性需要按呼叫和配置判斷。
- 國外：[Spring：Using @Transactional, Spring6.2](https://docs.spring.io/spring-framework/reference/6.2/data-access/transaction/declarative/annotations.html)：官方說明核准Spring6類代理對非public方法的支援，並交代多事務管理器和全域性回滾配置。
- 國外：[Spring：Rolling Back a Declarative Transaction, Spring6.2](https://docs.spring.io/spring-framework/reference/6.2/data-access/transaction/declarative/rolling-back.html)：依據異常與回滾規則的定義，區分正文中增強未執行和增強執行後按配置提交的情況。

---

## [Q-0550] HashMap 如何擴容？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0550
- **考點聚焦**：擴容閾值與桶節點重分佈。超過負載閾值後擴大桶陣列並重分節點；以 JDK8 為例容量翻倍，節點按舊容量位留原桶或移到高位桶。

## 核心回答

以 `JDK` 8 的 `HashMap` 實現為例，擴容通常是申請更大的桶陣列，再把原有節點分配到新桶中。常見觸發條件是新增對映後元素數量超過閾值，閾值通常為容量乘負載因子；正常擴容時容量變為原來的兩倍。首次分配陣列，以及陣列較小時為緩解長鏈而觸發的擴容，也會走相關邏輯。

預設容量為 16、負載因子為 0.75 時，陣列分配後的閾值通常是 12；插入第 13 個不同鍵值對映會觸發常規擴容。替換已有鍵的值不增加 `size`，不能把每次 `put` 都算作新增。

## 元素為什麼只會留在原位或移動一箇舊容量

桶位置按 `(n - 1) & hash` 計算，容量 `n` 是 2 的冪。容量翻倍後，參與取桶的掩碼只多出一個有效位，也就是舊容量 `oldCap` 對應的位。

因此，`JDK` 8 遷移連結串列時檢查 `(hash & oldCap)`：

- 結果為 0，節點仍放在舊下標 `j`。
- 結果非 0，節點放到 `j + oldCap`。

例如容量從 8 變 16，快取雜湊值為 4 和 12 的節點原先都在下標 4；新陣列中前者仍在 4，後者到 12。遷移使用節點儲存的雜湊值，無須對每個鍵重新呼叫一次 `hashCode()`。這裡的“`rehash`”是內部結構重建，不能理解為所有版本都必然重新執行鍵的雜湊函式。

單節點直接定位，連結串列拆成低位和高位兩條鏈；樹桶有專門的拆分處理。`JDK` 8 連結串列拆分保留組內順序，不應套用 `JDK` 7 頭插遷移的過程。

把容量從 8 翻到 16 時新增的掩碼位單獨展開：

> 📎 圖解說明：HashMap擴容時雜湊值4和12從同一桶按新增位分別留在4或移動到12（原圖見 GitHub：`assets/questions/Q-0550/hashmap-resize-bit-cc09059cc3.svg`）

圖中的 4、12 是節點已儲存的雜湊值，容量 8 是便於演示的配置。新增位決定去向，遷移不需要重新呼叫鍵的 `hashCode()`。

## 擴容的代價與使用建議

一次遷移需要掃描舊桶和已有節點，存在時間與額外陣列記憶體開銷；普通插入的均攤成本較低，不代表單次插入沒有延遲尖峰。已知元素規模時可以合理預估初始容量，並把負載因子算進去，但過大的空桶陣列也會浪費空間並增加遍歷成本。

`HashMap` 本身不支援無保護的併發結構修改。`JDK` 8 修改遷移演算法並不使它成為執行緒安全容器；共享併發讀寫應使用合適的同步或併發容器。

## 常見追問

**為什麼容量用 2 的冪？** 便於透過位與取桶，並支援擴容時按一個新增位拆分，代價是對雜湊質量有要求。

**連結串列長了就一定轉紅黑樹嗎？** 不一定。`JDK` 8 在陣列容量不足相應門檻時會優先擴容；達到條件才考慮樹化。具體閾值和實現應說明所依據的 `JDK` 版本。

## 參考資料

- 國內：[JavaGuide / Snailclimb：HashMap 原始碼分析](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/collection/hashmap-source-code.md)：借鑑原始碼對閾值觸發、容量翻倍和高低位鏈拆分的展開，組織正文中的 JDK 8 擴容流程。
- 國內：[JavaGuide / Snailclimb：Java 集合常見問題（二）](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/collection/java-collection-questions-02.md)：參考容量與位運算的分析，解釋正文中容量翻倍後為何只需檢查 oldCap 對應的新增位。
- 國內：[沉默王二 / 二哥的 Java 進階之路：HashMap 詳解](https://javabetter.cn/collection/hashmap.html)：借鑑兩個版本遷移方式的對照，區分正文中的 JDK 7 頭插遷移與 JDK 8 高低鏈拆分；具體實現以 OpenJDK 原始碼為依據。
- 國外：[Oracle：HashMap API, Java SE 21](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html)：官方效能契約說明初始容量、負載因子與重建成本的關係，並交代遍歷成本及併發修改限制。
- 國外：[OpenJDK：OpenJDK 8u HashMap.java](https://github.com/openjdk/jdk8u/blob/master/jdk/src/share/classes/java/util/HashMap.java)：實際遷移程式碼用於核驗 oldCap 位判斷、組內順序與陣列較小時優先擴容的條件。

---

## [Q-32390] Java 的八種基本資料型別是什麼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-32390
- **考點聚焦**：按整數、浮點、字元與布林分類說明。

## 核心回答

Java 有八種基本型別。**整數用 `byte`、`short`、`int`、`long`，浮點數用 `float`、`double`，UTF-16 碼元用 `char`，邏輯值用 `boolean`。** 要注意三點：`char` 的範圍覆蓋一個 16 位碼元，有些 Unicode 碼點需要兩個碼元。浮點數是二進位制近似值，需要精確十進位制時應考慮 `BigDecimal`。變數宣告為 `long` 也可能接到已溢位的計算結果，表示式的運算型別由運算元決定。

| 型別      | 表示範圍或格式                            | 欄位預設值 |
| --------- | ----------------------------------------- | ---------- |
| `byte`    | 有符號 8 位整數，−128 到 127              | 0          |
| `short`   | 有符號 16 位整數，−32,768 到 32,767       | 0          |
| `int`     | 有符號 32 位整數，−2³¹ 到 2³¹−1           | 0          |
| `long`    | 有符號 64 位整數，−2⁶³ 到 2⁶³−1           | 0L         |
| `float`   | IEEE 754 binary32                         | 0.0f       |
| `double`  | IEEE 754 binary64                         | 0.0d       |
| `char`    | 無符號 16 位 UTF-16 碼元，0 到 65,535     | 碼元 0     |
| `boolean` | `true`、`false`，語言規範不規定佔幾個位元組 | false      |

欄位和陣列元素在沒有顯式初始化時有預設值。方法裡的區域性變數在讀取前必須明確賦值。每個基本型別都有包裝類，例如 `int` 對應 `Integer`。若將為 `null` 的包裝物件自動拆箱，會丟擲 `NullPointerException`。

## 三個容易算錯的例子

- **計算結果再轉大型別，可能已經來不及。** `long wrong = 50_000 * 50_000;` 得到 `-1794967296`，乘法先按 `int` 做。寫成 `long correct = 50_000L * 50_000;` 則得到 `2500000000`。同理兩個 `byte` 預設先提升為 `int` 再相加。
- **字串長度代表 UTF-16 碼元數。** `"🙂".length()` 返回 2，而 `"🙂".codePointCount(0, 2)` 返回 1。需要按碼點遍歷時，可以用 `codePoints()`。
- **二進位制浮點數不能精確表示許多十進位制小數。** `0.1 + 0.2` 在 Java 中通常顯示為 `0.30000000000000004`。確定金額的小數位和舍入方式後，可用最小貨幣單位的整數，或者從十進位制字串構造 `BigDecimal`。

## 參考資料

- 國內：[廖雪峰 Java 教程：變數和資料型別](https://liaoxuefeng.com/books/java/quick-start/basic/var-type/index.html)：核對有符號整數範圍、字面量字尾和賦值示例。
- 國內：[JavaGuide：Java 基礎常見面試題](https://javaguide.cn/java/basis/java-basic-questions-01.html)：核對八種基本型別與包裝類對應關係和空值差異。
- 國內：[阿里巴巴 Java 開發手冊：基本型別和浮點精度](https://developer.aliyun.com/article/848824)：核對精確十進位制應從字串構造以及自動拆箱空值的實際風險。
- 國內：[上海交通大學出版社：資料結構](https://www.sjhtbook.com/upload/file/2022/08/61d89935c1f64eef8b84f22ad3de2db7.pdf#page=10)：核對入門型別分類中的有符號整數位寬和取值範圍。
- 國外：[Java 語言規範第 4 章：Types, Values, and Variables](https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html)：核對各型別值域、浮點格式、預設初始化和整數運算提升。
- 國外：[Unicode Consortium：UTF 編碼 FAQ](https://www.unicode.org/faq/utf_bom.html)：核對 UTF-16 對補充平面碼點使用一對代理碼元。

---

## [Q-0660] Spring AOP 的實現原理是什麼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0660
- **考點聚焦**：代理通知鏈與呼叫邊界。容器為匹配 Bean 建代理，呼叫時經通知鏈再到目標；自呼叫繞過代理，事務等增強不會自動生效。

## 核心回答

`Spring AOP` 主要透過執行時代理實現：容器為符合切面條件的 Bean 建立代理，呼叫先進入代理，代理根據當前方法匹配通知鏈，在合適的位置執行增強邏輯，再呼叫目標方法。日誌、事務、指標等橫切邏輯因此可以從業務方法中抽出。

這裡討論 `Spring Framework` 6.2 的代理式 `AOP`。使用 `@Aspect` 註解並不意味著已經採用 `AspectJ` 的位元組碼織入；`Spring AOP` 仍然可以只是解析其註解和切點表示式，然後透過代理增強方法執行。

## 代理與通知鏈怎樣工作

切面描述一組橫切邏輯；切點決定哪些方法執行需要匹配；通知定義在執行前、返回後、拋異常時或整個呼叫周圍做什麼。`Spring` 根據相關配置和 Bean 資訊組織這些規則，建立代理並攔截外部呼叫。多個增強形成攔截器鏈，環繞通知可在呼叫 `proceed()` 前後執行邏輯，甚至決定是否繼續。

代理主要有兩種方式：

- **`JDK` 動態代理**：基於介面生成代理，客戶端透過介面呼叫時進入處理邏輯。
- **`CGLIB` 類代理**：透過生成目標型別的子類實現增強，適合沒有可用介面等情況，也可以透過配置強制使用。

具體採用哪種代理還受 `Spring` 配置與上層框架預設值影響，因此不能只憑“類實現了介面”就斷言當前應用一定生成 `JDK` 代理。

## 哪些呼叫會繞過增強

最典型的是自呼叫：方法 `a` 內部用 `this.b()` 呼叫方法 `b`，呼叫沒有重新經過代理，因此 `b` 上匹配的事務、快取等增強不會因這次內部呼叫自動生效。常見改法是把需要獨立增強的行為拆到另一個 Bean，由代理邊界發起呼叫；也可以根據確切場景考慮其他織入方式。

類代理依賴繼承和覆蓋，所以不能用它增強 `final` 類或覆蓋 `final` 方法；`private` 方法也不是可覆蓋的增強點。直接 `new` 出來的普通物件、拿到原始目標物件後直接呼叫，也不會天然經過 `Spring` 代理。

## 常見追問

**`Spring AOP` 和 `AspectJ` 有何區別？** `Spring AOP` 主要增強方法執行，依賴代理邊界；`AspectJ` 可透過編譯期或載入期等方式織入位元組碼，支援更豐富的連線點。應根據需要的增強範圍和構建執行成本選擇。

**環繞通知裡忘記 `proceed()` 會怎樣？** 目標方法可能根本不執行。如果目標方法應該執行，增強必須正確傳遞引數、返回值和異常，否則會改變業務語義。

## 參考資料

- 國內：[JavaGuide / Snailclimb：IoC 與 AOP 詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/system-design/framework/spring/ioc-and-aop.md)：借鑑切面、切點與通知的分工，解釋正文中代理如何匹配並執行增強。
- 國內：[JavaGuide / Snailclimb：Java 代理模式詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/basis/proxy.md)：代理物件與目標物件的關係解釋呼叫如何被攔截，以及介面代理和子類代理的區別。
- 國內：[JavaGuide / Snailclimb：Spring 中的設計模式：代理模式](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/system-design/framework/spring/spring-design-patterns-summary.md)：參考事務、日誌等代理應用場景，將正文的攔截器鏈與專案中的橫切功能聯絡起來。
- 國外：[Spring：Proxying Mechanisms, Spring 6.2](https://docs.spring.io/spring-framework/reference/6.2/core/aop/proxying.html)：官方代理規則核對自呼叫為何繞過增強，以及類代理受繼承和可見性約束的原因。
- 國外：[Spring：Declaring Advice, Spring 6.2](https://docs.spring.io/spring-framework/reference/6.2/core/aop/ataspectj/advice.html)：環繞通知部分解釋增強如何控制目標呼叫，並幫助檢查遺漏 proceed 或返回值時的行為變化。

---

## [Q-0800] HashMap 在併發環境下可能出現哪些問題？

- **難度**：進階 ｜ **題型**：故障排查 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0800
- **考點聚焦**：併發寫衝突與中間狀態。無協調併發寫會丟更新、計數不準或讀到中間狀態，遍歷也可能異常；共享訪問換併發容器或統一同步。

## 核心回答

`HashMap` 自身不提供同步。如果多個執行緒無協調地併發讀寫，可能發生**條目丟失、計數不準確、讀取舊值或中間狀態，以及遍歷異常**。根本原因是插入、連結串列修改、擴容和計數等步驟沒有形成一個受保護的操作，也缺少必要的執行緒間可見性保證。

還要區分版本：`JDK` 7 的併發擴容存在頭插遷移形成環鏈、導致查詢無法結束的經典風險；`JDK` 8 改變了連結串列遷移方式，但 `HashMap` 仍不是執行緒安全容器，不能因為這個歷史問題得到緩解就併發使用。

實際選擇是讓 `Map` 限於單執行緒、將構建好的只讀 `Map` 安全釋出，或對相關訪問統一同步；需要共享併發更新時通常使用 `ConcurrentHashMap`。換成併發容器後，“先查再改”等業務複合操作仍要另外保證原子性。

## 不同鍵也可能互相覆蓋

以 `OpenJDK` 25 的空桶插入路徑作簡化推演：鍵 A、B 不相等，但對映到同一個桶。兩個執行緒都讀取到桶為空，各自建立節點，隨後先後把自己的節點賦給這個桶。後一次賦值可能覆蓋前一次的入口，造成一條對映不可達。

這與單執行緒正常覆蓋“同一個鍵的舊值”不同：這裡即使是不同鍵，也會因共享桶的檢查與修改沒有同步而丟資料。類似競爭還可能發生在連結串列尾部修改和擴容遷移中。

計數也有獨立問題。兩個執行緒各新增一條對映，`size` 的遞增卻不是原子讀改寫，可能只增加一次。因此不能根據最終 `size` 判斷所有插入都完整，也不能把“壓測時數量剛好正確”當成執行緒安全證明。以上是操作交錯的機制推演，具體故障是否出現取決於版本與執行時序。

## 為什麼 get 和遍歷也不能忽略

併發寫入而讀取方沒有建立必要的 happens-before 關係時，不保證能看到期望的更新；擴容期間還涉及舊錶、新表和節點遷移，普通 `HashMap` 沒有為併發讀取設計完整協議。

`HashMap` 迭代器在發現不符合約定的結構修改時，可能丟擲 `ConcurrentModificationException`。但 fail-fast 是盡力診斷，既不是鎖，也不保證每次競爭都被發現；沒有拋異常並不表示結果正確。即使單執行緒在遍歷期間直接向 `Map` 新增對映，也可能觸發它，因此該異常本身也不能證明一定存在多個執行緒。

## 追問：只給引用加 volatile，或者只鎖 put 行不行

把 `Map` 引用宣告為 volatile，可以參與物件的釋出和引用替換，但不會讓後續對同一個 `HashMap` 的桶、連結串列和 `size` 修改自動變成原子操作。

只讓寫執行緒使用一把鎖，而讀執行緒仍無同步訪問，也不普遍成立。應讓相關訪問遵循同一同步協議，例如統一使用同步包裝並按要求持鎖遍歷；或者使用 `ConcurrentHashMap`，並用其原子方法完成單鍵的條件更新。多個鍵之間的業務不變數仍需要更大範圍的協調。

如果資料在釋出後確實不再修改，完成構建後透過合適方式安全釋出的 `HashMap` 可以供多執行緒讀取；“只讀”的前提不能由“這個方法只呼叫 get”替代，仍需確認其他路徑不會修改同一例項。

## 參考資料

- 國內：[JavaGuide：Java 集合常見面試題（下）](https://javaguide.cn/java/collection/java-collection-questions-02.html)：用於解釋空桶插入競爭和 size 丟失更新，並將 JDK 7 環鏈問題與後續版本區分。
- 國內：[JavaGuide：Java 記憶體模型](https://javaguide.cn/java/concurrent/jmm.html)：用於解釋沒有同步關係時的可見性問題，以及 volatile 引用無法替代容器內部併發協調的原因。
- 國內：[美團技術團隊：Java 8 系列之重新認識 HashMap](https://tech.meituan.com/2016/06/24/java-hashmap.html)：參考普通桶結構、結構修改和擴容，解釋正文中 HashMap 缺少併發協調的風險；環鏈場景仍限定在 JDK 7。
- 國外：[Oracle：HashMap，Java SE 25](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/HashMap.html)：用於核對外部同步要求及 fail-fast 無法保證每次檢測到併發修改的邊界。
- 國外：[Java 語言規範第 17 章：Threads and Locks](https://docs.oracle.com/javase/specs/jls/se25/html/jls-17.html)：用於核對資料競爭、鎖和 volatile 的 happens-before 規則，區分可見性與複合操作原子性。

---

## [Q-2361] JVM 垃圾回收過程和核心機制是什麼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2361
- **考點聚焦**：物件可達性、回收方式與停頓。GC從根物件追蹤可達物件，再按收集器執行標記、複製或整理；分代利用物件壽命差異，說明哪些階段會暫停業務執行緒。
- **別名關鍵詞**：Q-2535

## 核心回答

`JVM` 垃圾回收主要完成三件事：**判斷物件是否仍被需要、選擇回收範圍、回收並整理記憶體**。`HotSpot` 通常從 `GC Roots` 出發做可達性分析；無法透過相關引用鏈到達的物件才可能被回收，不是看到兩個物件互相引用就認定存活。

回收時可採用標記清除、複製或標記整理，並按物件壽命與收集器設計組織分代或分割槽。部分階段需要暫停應用執行緒（`STW`），部分工作可與應用併發。具體過程取決於`JDK`版本和收集器，不能把一個固定“`Minor GC`→`Full GC`”順序當作全部`JVM`的共同流程。

## 各機制怎樣配合

`GC Roots`包括棧中活躍引用、相關靜態引用和`JNI`引用等。應用執行時引用還會變化，併發收集器需要寫屏障、記憶集等機制追蹤變化，保證標記與回收正確；這些機制會帶來額外CPU和記憶體成本。

標記清除直接釋放不可達物件空間，但可能留下碎片；複製把存活物件搬到其他空間，便於連續分配，但需要目標空間；標記整理移動存活物件，減少碎片，也有移動和更新引用的開銷。

分代利用“多數物件壽命短”的經驗，讓年輕代回收不必每次掃描整個堆。以`JDK21`的`G1`為例，堆劃成`Region`，年輕代和老年代是邏輯角色；回收選定區域時轉移存活物件，整堆標記的一部分可與應用併發，關鍵階段仍有`STW`。

## 追問

- **為什麼不能完全沒有暫停？** 收集器需要在某些階段建立一致的觀察點或完成引用處理；低延遲收集器縮短暫停，不代表完全不暫停。
- **`GC`後還有`OOM`？** 可能是存活物件過多、記憶體洩漏、分配速度過快、堆或其他記憶體區域不足，應結合日誌、分配率和物件保留路徑定位。
- **自動`GC`能替代關閉檔案嗎？** 不能。檔案、連線和鎖應按資源生命週期及時釋放，不能依賴物件何時被回收。

## 參考資料

- 國內：[JavaGuide / Snailclimb：JVM 垃圾回收詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/jvm/jvm-garbage-collection.md)：借鑑可達性與複製、清除、整理的比較，組織正文中從存活判斷到空間回收的主線。
- 國內：[JavaGuide / Snailclimb：Java 記憶體區域詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/jvm/memory-area.md)：參考執行時記憶體區域，區分正文中堆物件回收、棧幀退出與元空間問題。
- 國內：[說出你的願望吧丷 / JavaGuide收錄：大白話帶你認識JVM](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/jvm/jvm-intro.md)：參考類載入到執行的簡介，交代正文中 GC 在 JVM 執行和儲存管理中的職責。
- 國外：[Oracle：Garbage-First (G1) Garbage Collector — JDK 21](https://docs.oracle.com/en/java/javase/21/gctuning/garbage-first-g1-garbage-collector1.html)：G1的分割槽、轉移和併發標記解釋分代並不等於固定連續記憶體佈局，暫停目標也不是硬實時保證。
- 國外：[Oracle：JVM Specification SE21 — Runtime Data Areas](https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-2.html#jvms-2.5)：堆與自動儲存管理的規範說明GC演算法屬於具體虛擬機器實現，而非所有JVM必須採用同一流程。

---

## [Q-0799] HashMap 何時擴容，何時把連結串列轉換為紅黑樹？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0799
- **考點聚焦**：擴容、樹化與容量條件。以具體 JDK 版本說閾值：新增超過容量×負載因子會擴容，長桶滿足容量條件才樹化，否則可能先擴容。

## 核心回答

以 OpenJDK 21 中普通 `put` 為例，**擴容看整張表的負載，也可能由某個桶衝突過多觸發。樹化則同時看桶內衝突與陣列容量。** 成功插入新對映後，若 `size` 超過擴容閾值，通常將陣列容量翻倍。預設容量 16、負載因子 0.75，閾值為 12，插入第 13 個分散對映時觸發擴容。覆蓋已有鍵的值不會增加 `size`。

桶已經是連結串列時，若在已有至少 8 個節點的桶中追加新節點，`put` 會嘗試樹化。如果此時陣列容量小於 64，先做擴容，讓不同雜湊值的鍵有機會分開。如果陣列容量至少為 64，則把該桶轉換成紅黑樹。`8` 是實現的樹化閾值常量，不能簡單背成普通 `put` 插到第 8 個立即變成樹。

## 同一批衝突鍵，為什麼會有兩種結果？

假設每次 `put` 的鍵互不相等，但是 `hashCode()` 都返回 1，所以擴容後它們仍落在同一個桶。對照兩張對映的內部陣列和桶型別：

| 已插入的鍵數 | 初始容量 16   | 初始容量 64   |
| ------------ | ------------- | ------------- |
| 8            | 容量 16，連結串列 | 容量 64，連結串列 |
| 9            | 容量 32，連結串列 | 容量 64，樹   |
| 10           | 容量 64，連結串列 | 容量 64，樹   |
| 11           | 容量 64，樹   | 容量 64，樹   |

這個例子前兩次擴容由長桶觸發。一般情況下，如果兩個不同的雜湊原先恰好落在同一桶，容量從 `n` 翻倍時，它們可能按雜湊值的 `n` 位留在舊下標或移動到舊下標加 `n` 的位置。雜湊能分開時，擴容就可能縮短鏈。

**擴容後會退回連結串列嗎？** 會。樹桶拆分時，某一側節點數不超過 6，可將這一側轉換回連結串列。這個閾值用於擴容拆分，日常刪除還會按樹結構判斷，不能套用成刪到第 6 個就必然退化。容量、節點型別和閾值是具體 JDK 的實現細節。

## 參考資料

- 國內：[美團技術團隊：Java 8 系列之重新認識 HashMap](https://tech.meituan.com/2016/06/24/java-hashmap.html)：參考新對映與已有鍵覆蓋的路徑，以及容量翻倍後劃分桶的方法。
- 國內：[JavaGuide：HashMap 原始碼分析](https://www.javaguide.cn/java/collection/hashmap-source-code.html)：參考連結串列追加時的計數和最小樹化容量判斷。
- 國內：[沉默王二：Java HashMap 詳解](https://javabetter.cn/collection/hashmap.html)：參考容量、負載因子及擴容遷移之間的關係。
- 國內：[壹塵：JDK8 原始碼解析之 HashMap](https://www.cnblogs.com/javJoker/p/12080122.html)：參考把樹化常量與普通 put 路徑中實際追加的節點數區分開。
- 國外：[OpenJDK 21u：HashMap.java](https://github.com/openjdk/jdk21u/blob/jdk-21.0.9%2B10/src/java.base/share/classes/java/util/HashMap.java)：核對 putVal、treeifyBin、resize、樹桶拆分和刪除相關程式碼。
- 國外：[Oracle：Java SE 21 HashMap](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashMap.html)：核對預設初始容量和負載因子，並區分類庫行為與具體實現。

---

## [Q-0340] 如何打破雙親委派機制？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0340
- **考點聚焦**：委派順序與自定義載入。自定義 loadClass 對指定業務包改為先自找後委派；只重寫 findClass 通常仍保留父優先邏輯。

## 核心回答

預設`ClassLoader`通常先檢查是否已經載入，再委託父載入器，父級找不到時才呼叫自己的`findClass`。改變這種順序，可以自定義`loadClass`，對特定業務包採用“先自己找、再向父級委託”的策略；只重寫`findClass`來改變位元組碼來源，通常仍保留雙親委派。

另外，執行緒上下文類載入器可讓框架顯式使用呼叫方提供的載入器尋找實現，這常用於SPI。它是選擇另一條載入入口，不等於所有類都改成子優先。

## 為什麼需要改變規則

外掛容器或Web應用可能依賴同名但不同版本的類，需要不同載入器隔離。可讓公共介面與平臺類由共同父載入器提供，外掛自己的實現和依賴由外掛載入器處理；不能對所有包無差別子優先。

實現時仍需處理已載入檢查、併發載入同步和失敗回退，避免重複定義同名類。解除安裝外掛還要釋放執行緒、快取和其他強引用，否則丟掉載入器變數不代表其類能立刻被解除安裝。

## 核心類同名能否替換

自定義`java.lang.String`不會因為改變委派順序就替換系統`String`。預設情況下先返回平臺已定義的核心類；普通自定義載入器嘗試自行定義`java.`包類時，還會受到`defineClass`等機制的限制。雙親委派是保護的一部分，不能把核心類完整性完全歸因於一段父優先程式碼。

## 追問

兩個載入器載入相同二進位制名稱，可能得到不同型別。外掛物件要轉換為公共介面時，雙方應共享同一個介面型別的定義；否則即使類名相同，也可能發生`ClassCastException`或連結約束問題。

## 參考資料

- 國內：[JavaGuide / Snailclimb：類載入器詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/jvm/classloader.md)：借鑑預設委派與自定義規則的對比，解釋正文中重寫 findClass 與改變 loadClass 查詢順序的區別。
- 國內：[JavaGuide / Snailclimb：類載入過程詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/jvm/class-loading-process.md)：載入和驗證的分工說明改變位元組來源不代表改變委派規則，也不代表繞過型別約束。
- 國內：[說出你的願望吧丷 / JavaGuide收錄：大白話帶你認識JVM](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/jvm/jvm-intro.md)：參考 Java 檔案執行流程與類載入器的職責，交代正文中載入位元組碼與載入器委派的關係。
- 國外：[Oracle：ClassLoader — Java SE21](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/ClassLoader.html)：預設查詢順序和java包定義限制說明自定義載入器為什麼不能任意替換核心類。
- 國外：[Oracle：JVM Specification SE21 — Creation and Loading](https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-5.html#jvms-5.3)：二進位制名稱與定義載入器共同標識型別的規則說明隔離載入後為何可能出現型別轉換問題。

---

## [Q-0456] JVM 基礎機制。

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0456
- **考點聚焦**：執行時記憶體與位元組碼執行。類載入建立可執行類，棧幀記錄方法呼叫、堆放物件，直譯器/JIT 執行位元組碼，GC 回收不可達物件。

## 核心回答

`JVM`是執行`Java`位元組碼的執行環境，基礎機制可沿著**類載入、執行時記憶體、執行引擎和記憶體回收**理解：類載入器把類定義引入虛擬機器，連線與初始化建立可執行狀態；執行時資料區儲存棧幀、物件和類資訊；直譯器及`JIT`執行程式碼；`GC`管理可回收的物件空間。

`JVM`規範規定可觀察語義和結構，`HotSpot`等實現決定具體編譯、分配與回收策略。`JVM`也不等於`Java`語言本身，其他語言也可以生成`JVM`可執行的位元組碼。

## 四部分怎樣連線

類經過載入、驗證、準備、解析和初始化，解析可按實現與規範要求延遲進行。預設類載入通常父優先，但自定義載入器可按受控規則改變委派。

程式計數器、虛擬機器棧等主要服務執行緒執行；棧幀儲存區域性變數、運算元棧和呼叫資訊。堆主要存放物件與陣列，方法區是規範概念；現代`HotSpot`的類後設資料主要使用元空間，不能把`JDK7`永久代原樣搬到`JDK8`之後。

執行引擎可先解釋位元組碼，對熱點程式碼進行即時編譯最佳化。`JIT`最佳化和`GC`都會消耗資源，因此響應時延不能只看業務方法本身。`GC`從可達性等機制判斷物件是否可回收，具體演算法與暫停特徵取決於收集器。

## 基礎排障怎樣落地

執行緒棧溢位關注呼叫深度和遞迴，堆OOM關注分配與物件保留，元空間問題關注類載入與載入器生命週期。CPU高則結合執行緒狀態、熱點呼叫和`GC`佔比定位，不能把所有記憶體異常統稱“堆不夠”。

面試繼續追問時，再圍繞具體版本和收集器展開，而不是一開始羅列所有引數。

## 參考資料

- 國內：[JavaGuide / Snailclimb：JVM 垃圾回收詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/jvm/jvm-garbage-collection.md)：參考可達性判斷與複製、清除、整理的比較，組織正文從物件存活判斷到回收空間的解釋。
- 國內：[JavaGuide / Snailclimb：Java 記憶體區域詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/jvm/memory-area.md)：參考執行時記憶體區域的劃分，區分正文中的堆物件、執行緒棧幀與元空間。
- 國內：[JavaGuide / Snailclimb：類載入器詳解](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/java/jvm/classloader.md)：借鑑預設委派與自定義規則的對比，說明正文中父優先載入與受控改變委派的關係。
- 國外：[Oracle：JVM Specification SE21 — Runtime Data Areas](https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-2.html#jvms-2.5)：堆與自動儲存管理的規範說明GC演算法屬於具體虛擬機器實現，而非所有JVM必須採用同一流程。
- 國外：[Oracle：JVM Specification SE21 — Creation and Loading](https://docs.oracle.com/javase/specs/jvms/se21/html/jvms-5.html#jvms-5.3)：依據類建立與載入的規範，校核正文中類載入器把類定義引入虛擬機器的過程說明。

---

## [Q-7917] Spring 的 IoC 與 AOP 有什麼區別，各解決什麼問題？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-7917
- **考點聚焦**：物件依賴與橫切邏輯。分別說明容器管理物件和依賴、代理織入通用行為的職責，再解釋兩者如何在同一業務物件上配合。

## 核心回答

**IoC 管物件怎樣建立和裝配，AOP 管一次呼叫要附加哪些通用行為。** Spring 容器根據 Bean 定義建立物件、解析依賴並管理生命週期。業務類可以把依賴宣告為構造器引數，由容器把實現傳進來。這樣業務類只需依賴介面，換實現或測試替身時可以改變裝配方式。

AOP 把多個業務方法都需要的事務、審計、計時等行為集中起來。切入點決定匹配哪些方法，通知決定在匹配的方法執行之前、之後或環繞執行什麼邏輯。常見的 Spring AOP 在執行時透過代理把這些行為加到呼叫鏈上。

## 用訂單服務看兩者怎樣配合

假設 `OrderService` 的構造器要求一個 `OrderRepository`。

1. **裝配時**，容器根據配置找到 `OrderRepository` 的實際 Bean，再構造 `OrderService` 並傳入這個依賴。測試時也可以用支援固定初始狀態的倉庫實現，驗證訂單邏輯。
2. **配置事務時**，事務基礎設施給符合條件的訂單服務建立代理。呼叫者獲得代理引用後，執行 `placeOrder()` 會先進入事務攔截器。攔截器讓業務方法在相應事務上下文中執行，再按配置提交或回滾。
3. **業務方法內部**，`OrderService` 仍透過之前注入的倉庫執行資料操作。替換倉庫和修改事務切入點是兩項不同的改動，分別影響物件依賴和方法執行過程。

只要應用宣告好物件定義，IoC 就能完成裝配。配置了切面還要檢查呼叫是否經過代理。比如同一目標物件裡的 `this.placeOrder()` 直接呼叫通常會繞過代理，原本期待由內層方法觸發的事務通知不會因此執行。

## 參考資料

- 國內：[JavaGuide：IoC 與 AOP 詳解](https://javaguide.cn/system-design/framework/spring/ioc-and-aop.html)：參考依賴裝配與橫切職責的對照。
- 國內：[廖雪峰：裝配 AOP](https://liaoxuefeng.com/books/java/spring/aop/basic/index.html)：參考切入點匹配和方法前後執行通知的示例。
- 國內：[廖雪峰：AOP 避坑指南](https://liaoxuefeng.com/books/java/spring/aop/notice/index.html)：參考業務物件被注入後，呼叫方持有代理所帶來的行為差別。
- 國內：[騰訊雲開發者社群：Spring IoC 與 AOP 的實現原理](https://cloud.tencent.com/developer/article/2595536)：參考構造器注入、Bean 後設資料和物件生命週期。
- 國外：[Spring Framework：IoC Container Introduction](https://docs.spring.io/spring-framework/reference/core/beans/introduction.html)：核對容器為何在建立 Bean 時完成依賴注入。
- 國外：[Spring Framework：AOP Concepts](https://docs.spring.io/spring-framework/reference/core/aop/introduction-defn.html)：核對切入點、連線點、通知和代理的定義。
- 國外：[Spring Framework：Proxying Mechanisms](https://docs.spring.io/spring-framework/reference/core/aop/proxying.html)：核對 Spring 代理的呼叫入口及自呼叫邊界。

