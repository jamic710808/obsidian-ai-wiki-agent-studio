---
title: "軟體工程基礎｜前端與 Web"
category: "software"
topic: "前端與 Web"
questionCount: 42
source: "https://github.com/didilili/mianstack"
---

# 軟體工程基礎｜前端與 Web

本原件完整彙整面棧 MianStack「**軟體工程基礎 → 前端與 Web**」專題下全部 **42 篇已作答精華題解**（繁體中文版）。

---

## [Q-41649] 前端如何讀取 Fetch 的 ReadableStream 並做出打字機效果？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-41649
- **考點聚焦**：說明流讀取、解碼和增量渲染。

## 核心回答

我會把讀取、解碼和顯示分開。先檢查 `response.ok`，從 `response.body.getReader()` 迴圈讀取位元組塊。網路塊可能從一個漢字或 emoji 中間截斷，所以整條流複用同一個 `TextDecoder`，每塊用 `decode(value, { stream: true })`，讀完再呼叫一次 `decode()` 收尾。

顯示時也不按網路塊一次全貼，而是每一幀最多追加幾個字元。這樣即使服務端一次發來一大段，頁面也會逐步顯示。使用者停止時用 `AbortController` 中斷請求和等待中的動畫幀，最後釋放 reader 的鎖。

## JavaScript 實現

示例約定 `/api/stream` 返回 UTF-8 純文字，用 `<pre id="output"></pre>` 作輸出區。這裡每幀最多追加兩個 Unicode 碼點，避免把一個由代理對錶示的 emoji 從中間切開。

```js
function nextFrame(signal) {
  signal?.throwIfAborted();

  return new Promise((resolve, reject) => {
    const frameId = requestAnimationFrame(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    });

    function onAbort() {
      cancelAnimationFrame(frameId);
      reject(signal.reason);
    }

    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

async function typeResponse(url, append, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    await response.body?.cancel().catch(() => {});
    throw new Error(`HTTP ${response.status}`);
  }
  if (!response.body) throw new Error("响应没有正文");

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let ended = false;

  async function paint(text) {
    let batch = [];
    for (const character of text) {
      batch.push(character);
      if (batch.length === 2) {
        await show(batch.join(""));
        batch = [];
      }
    }
    if (batch.length) await show(batch.join(""));
  }

  async function show(text) {
    await nextFrame(signal);
    signal?.throwIfAborted();
    append(text);
  }

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) {
        ended = true;
        await paint(decoder.decode());
        return;
      }
      await paint(decoder.decode(value, { stream: true }));
    }
  } finally {
    if (!ended) await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
```

```js
const output = document.querySelector("#output");
const controller = new AbortController();

typeResponse("/api/stream", (text) => output.append(text), controller.signal).catch((error) => {
  if (error.name !== "AbortError") console.error(error);
});

// 在停止按钮的点击回调里调用 controller.abort()。
```

## 如果服務端返回 SSE 或者總是一次性顯示呢？

收到 `text/event-stream` 時，要先緩衝並按 SSE 的事件邊界拆包，再把訊息裡的文字增量交給顯示邏輯。一個 `read()` 可能讀到半條訊息，也可能讀到多條，不能直接對每塊呼叫 `JSON.parse`。

如果遲遲收不到首塊，先確認後端有沒有及時傳送、閘道器或代理是否在緩衝。上例畫完當前塊才繼續讀取，所以顯示速度會影響消費速度。長回答也可以持續讀取，把待顯示文字放入有容量上限的佇列，讓動畫按幀消費。

## 對應教程

- [電商問數第 15 章：API 介面基礎與 FastAPI 入門](https://didilili.github.io/ai-agents-from-zero/#/实战项目-电商问数/15-API接口基础与FastAPI入门)：用逐條輸出的示例觀察響應何時到達，並對照 SSE 的事件邊界。
- [電商問數示例：前端的 streamQuery](https://github.com/didilili/shopkeeper-agent/blob/main/frontend/src/lib/agentApi.ts#L18-L56)：沿現有程式碼看位元組如何流式解碼、怎樣按事件邊界派發給頁面。

## 參考資料

- 國內：[阮一峰：Fetch API 教程](https://www.ruanyifeng.com/blog/2020/12/fetch-tutorial.html)：用於核對 Fetch 的 HTTP 狀態檢查及 `response.body.getReader()` 讀塊方式。
- 國內：[Flittly：Spring AI Alibaba 流式輸出與響應式程式設計](https://developer.aliyun.com/article/1721109)：用於核對前端透過 Fetch 讀取增量並流式解碼的鏈路。
- 國內：[HaoKW：Streaming 流式輸出](https://haokw.github.io/posts/2026-08-10-ch1-lecture-02-streaming/)：用於區分文字接收與打字機的播放節奏，並核對 SSE 需要保留未讀全的行。
- 國內：[linong：Fetch ReadableStream 與 React 打字機最佳化](https://www.lilnong.top/demos/fetch-readablestream-typewriter-react/)：用於核對按動畫幀更新介面、停止生成時用 AbortController 停流的做法。
- 國外：[MDN：Using readable streams](https://developer.mozilla.org/en-US/docs/Web/API/Streams_API/Using_readable_streams)：用於核對 reader 對流的獨佔鎖、`done` 結束條件，以及提前停止時取消尚未讀取的資料。
- 國外：[WHATWG：Encoding Standard](https://encoding.spec.whatwg.org/#dom-textdecoder-decode)：用於核對同一個解碼器透過 `stream: true` 處理跨塊位元組，並在輸入結束時執行最後一次解碼。

---

## [Q-2619] Promise 有哪些方法，各起什麼作用？

- **難度**：基礎 ｜ **題型**：概念解釋 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2619
- **考點聚焦**：非同步鏈式處理與聚合策略。then處理結果並返回新Promise，catch接錯誤，finally做清理；all要求全成功，allSettled收全部結果，race看先落定，any看先成功。

## 核心回答

Promise 的常用方法分為兩層。**例項方法 `then`、`catch`、`finally` 負責一條非同步鏈怎樣繼續，靜態方法 `all`、`allSettled`、`race`、`any` 負責根據多個輸入決定彙總結果。** 選組合方式時要先問業務想等全部成功、想收齊每個結果、想要最快的結果，還是只要有一個成功。

## 一條鏈上的三個方法

| 方法                            | 作用                                                         | 後續鏈條怎麼走                                                                                         |
| ------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| `then(onFulfilled, onRejected)` | 註冊成功和失敗回撥，返回新的 Promise。                       | 回撥返回普通值時，新 Promise 以該值成功。返回 Promise 或 thenable 時跟隨它的結果，拋錯則進入拒絕分支。 |
| `catch(onRejected)`             | 處理前面傳下來的拒絕，相當於 `then(undefined, onRejected)`。 | 返回兜底值會讓後續繼續走成功分支。需要保留失敗則重新拋錯或返回拒絕的 Promise。                         |
| `finally(onFinally)`            | 無論成功或失敗都執行，適合關閉 loading、釋放資源。           | 回撥不接收原值或錯誤。通常透傳原結果，清理拋錯或返回拒絕時，新 Promise 會以清理錯誤失敗。              |

`then` 的回撥中啟動下一項非同步操作時，要把它返回。否則鏈條會把該回撥的結果當成 `undefined`，後面的步驟可以提前執行，內部操作的失敗也未必會沿原鏈傳遞。

## 四種組合怎樣選？

| 方法                       | 對正常輸入怎樣返回                                                               | 空輸入                          |
| -------------------------- | -------------------------------------------------------------------------------- | ------------------------------- |
| `Promise.all(list)`        | 都成功時按輸入順序返回值陣列，遇到第一個拒絕就讓彙總結果拒絕。適合全部為必需項。 | 成功，值為 `[]`。               |
| `Promise.allSettled(list)` | 等每項落定，按輸入順序給出狀態和值或失敗原因。適合逐項顯示批次任務結果。         | 成功，值為 `[]`。               |
| `Promise.race(list)`       | 採用第一個落定項的結果，成功或失敗都可以先到。                                   | 保持待定。                      |
| `Promise.any(list)`        | 採用第一個成功值。全失敗才拒絕，錯誤為 `AggregateError`。                        | 拒絕，錯誤為 `AggregateError`。 |

例如有兩個備選資料來源，一個先報錯，一個稍後成功。兩種組合面對的是同一對 Promise。

```js
async function compare() {
  const first = Promise.reject(new Error("数据源 A 不可用"));
  const second = Promise.resolve().then(() => "数据源 B 的结果");
  const tasks = [first, second];

  const race = Promise.race(tasks).catch((error) => error.message);
  const any = Promise.any(tasks);
  console.log(await race); // 数据源 A 不可用
  console.log(await any); // 数据源 B 的结果
  console.log((await Promise.allSettled(tasks)).map((row) => row.status));
  // ["rejected", "fulfilled"]
}

compare().catch(console.error);
```

這些方法只管理彙總 Promise 的狀態。其餘操作即使輸了競速也會繼續，除非底層 API 自己支援取消，例如用 `AbortController` 取消對應的 `fetch`。同樣，傳入一組函式也不會自動呼叫這些函式。要控制一次發起多少工作，應在啟動操作的地方做併發控制。

`Promise.resolve(value)` 把普通值轉換為成功的 Promise，或接管 thenable 的最終狀態。`Promise.reject(reason)` 建立一個拒絕的 Promise。支援較新方法的執行時裡，`Promise.withResolvers()` 會同時返回待定 Promise 及其兩個完成函式。`Promise.try(fn)` 會立即呼叫函式，把返回值、返回的 Promise 或同步拋錯統一接入 Promise 鏈。

## 參考資料

- 國內：[阮一峰《ECMAScript 6 入門》：Promise 物件](https://github.com/ruanyf/es6tutorial/blob/gh-pages/docs/promise.md)：核對 `then`、`catch`、`finally` 的鏈式語義及返回值如何繼續傳播。
- 國內：[Coding 101：Promise](https://coding101.linsama.com/docs/basic-knowledge/javascript/promise/)：對照組合方法的空輸入、陣列順序及任務一直待定的情況。
- 國內：[程式碼工匠：ES2021 與 Promise.any](https://suijf.site/blog/articles/frontend-es6-practice-2021/)：參考備選資料來源中先失敗和先成功的區分。
- 國內：[海洋大學 Uedu CodeLab：Promise](https://ntou.uedu.tw/codelab/javascript/j24-promise)：參考輸入次序和實際完成次序的不同，並核對四種組合的基本用途。
- 國外：[TC39：ECMAScript 的 Promise Objects](https://tc39.es/ecma262/multipage/control-abstraction-objects.html#sec-promise-objects)：依據標準演算法核對空輸入、聚合失敗及 `try`、`withResolvers` 的語義。
- 國外：[MDN：Promise](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise)：核對鏈式回撥、`finally` 和底層取消需要顯式控制的邊界。

---

## [Q-0389] 全棧開發中如何解決跨域問題？

- **難度**：進階 ｜ **題型**：故障排查 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0389
- **考點聚焦**：同源策略與跨域響應配置。後端 CORS 允許可信來源或反向代理統一同源；帶憑證需匹配來源和憑證配置，不能靠前端關閉瀏覽器限制。

## 核心回答

全棧開發中，常用兩種方式解決瀏覽器跨域訪問介面的問題：**服務端配置 `CORS`，允許受信任的前端來源；或者透過反向代理，讓頁面和 API 對瀏覽器呈現為同源。** 開發環境可以使用開發伺服器代理，生產環境可以在閘道器統一轉發和管理。

先明確什麼是跨域：普通 `HTTP` URL 的源由**協議、主機和埠**組成。例如頁面在 `http://localhost:5173`，介面在 `http://localhost:8000`，埠不同就是跨源；只改變路徑則不會改變源。

同源策略主要限制網頁尾本讀取跨源響應等能力，並不是所有跨源請求都發不出去。部分請求可以直接到達服務端，只是響應不能被指令碼讀取；需要預檢的請求則會先發 `OPTIONS`，預檢未透過時，實際請求通常不會發出。因此，遇到問題要看瀏覽器控制檯和 Network，區分是預檢失敗、響應頭不匹配，還是介面本身報錯。

## 兩種方案如何落地

**服務端 `CORS`**適合前後端確實需要使用不同來源的場景。伺服器根據請求的 `Origin` 匹配允許列表，在響應中返回相應的 `Access-Control-Allow-Origin`，並允許實際需要的方法和請求頭。如果配置了多個允許來源，應匹配後返回本次允許的一個來源，不能把多個域名直接拼成該響應頭，也不能無條件回顯任意 `Origin`。

例如跨源提交 `JSON`，或者攜帶 `Authorization` 請求頭時，瀏覽器通常需要預檢。伺服器應正確處理 `OPTIONS`，核對來源、目標方法和請求頭，返回成功狀態及對應 `CORS` 響應頭。預檢透過後，實際響應仍然需要正確的 `CORS` 頭；只給 `OPTIONS` 加頭不夠。需要讓指令碼讀取自定義響應頭時，再透過 `Access-Control-Expose-Headers` 暴露。

如果按不同 `Origin` 動態返回不同響應頭，應同時正確設定 `Vary: Origin`，讓快取區分來源。`CORS` 可以由應用中介軟體或閘道器負責，但應明確由哪一層統一處理，避免代理和應用重複新增後產生衝突。

**同源反向代理**適合統一入口的部署。比如瀏覽器始終訪問 `https://app.example.com/api/...`，由閘道器把 `/api` 轉發給內部後端；頁面與介面在瀏覽器看來協議、主機和埠都相同。伺服器之間的轉發不受瀏覽器同源策略限制。

開發時也是同樣思路：前端向當前開發伺服器的 `/api` 發請求，再由開發伺服器轉發。前端如果仍然直接請求另一個埠，就沒有經過這個代理。開發代理配置也不會自動變成生產閘道器配置，上線時仍需安排對應的入口和路由。

## 帶登入 Cookie 時要額外檢查什麼

跨源請求需要攜帶 `Cookie` 時，前端要啟用相應的憑據選項，例如 `Fetch` 的 `credentials: "include"`；服務端返回匹配的具體來源和 `Access-Control-Allow-Credentials: true`。此時 `Access-Control-Allow-Origin: *` 不能滿足瀏覽器的校驗，即使這次恰好沒有可傳送的 `Cookie`，也不能用通配來源配合 `include` 模式。

`CORS` 放行後，`Cookie` 是否實際傳送，還受 `Domain`、`Path`、`SameSite`、`Secure` 和瀏覽器第三方 `Cookie` 策略等約束。跨源與跨站也不是同一個判斷，不能看到跨域報錯就一律修改 `SameSite`。

正常的 `CORS` 預檢不攜帶業務登入 `Cookie`，因此鑑權鏈路不能簡單地把預檢當作需要登入的業務呼叫而直接攔掉；實際業務請求仍然需要鑑權。手動新增 `Bearer Token` 到 `Authorization`，則還要允許這個請求頭，不能把它與瀏覽器自動攜帶 `Cookie` 混為一談。

深度研搜教程的 `FastAPI` 服務使用 `CORSMiddleware` 支援前後端分埠聯調。對於帶 `Cookie` 的正式站點，應明確列出允許的前端來源，並按實際請求配置方法、請求頭和憑據選項，不能把寬泛的本地聯調配置直接當作完整登入方案。

## 跨域報錯怎麼排查

1. **核對實際地址。** 看頁面 `Origin`、最終請求 URL、埠、協議和重定向目標，確認是否經過預期代理。`DNS`、證書、混合內容和網路失敗也可能伴隨類似的請求錯誤，先看具體報錯。
2. **看預檢。** 如果有 `OPTIONS`，檢查是否被路由、閘道器或鑑權攔截，狀態是否成功，允許的來源、方法和請求頭是否匹配。預檢結果可能被瀏覽器快取，不一定每次都有 `OPTIONS`。
3. **看實際響應。** 檢查成功及 401、403、500 等錯誤響應是否帶有正確的 `CORS` 頭，是否被代理覆蓋或重複新增。否則後端的真實錯誤可能被瀏覽器表現為 `CORS` 失敗。
4. **再看登入與快取。** 核對憑據模式、`Cookie` 的傳送條件，以及按 `Origin` 變化的響應是否正確區分快取。

## 常見追問

**為什麼 `Postman` 或後端呼叫正常，瀏覽器卻失敗？**

瀏覽器會執行同源策略和 `CORS` 校驗，普通服務端 `HTTP` 客戶端不替瀏覽器執行這些規則。命令列請求可以幫助核對響應頭，但介面可呼叫不代表網頁尾本一定可讀取響應。

**前端設定 `no-cors` 能解決嗎？**

不能把它當作讀取跨源 API 的方案。跨源請求在 `no-cors` 模式下還會受到方法和請求頭限制，成功返回的通常是不透明響應，指令碼無法按正常 API 響應讀取狀態、頭和正文。正確做法仍是配置 `CORS` 或透過同源入口轉發。

**`CORS` 能代替鑑權或防 `CSRF` 嗎？**

不能。`CORS` 控制瀏覽器向網頁尾本共享響應的條件，不負責證明呼叫者有業務許可權，也不能阻止所有跨站請求到達服務端。介面仍需鑑權，涉及 `Cookie` 登入和狀態變更時仍需設計相應的 `CSRF` 防護。

## 對應教程

- [深度研搜：FastAPI 介面與專案閉環](https://didilili.github.io/ai-agents-from-zero/#/实战项目-深度研搜/14-FastAPI接口与项目闭环) §2.2：回看前後端分埠時怎樣使用 `CORSMiddleware` 配置跨域；本文進一步解釋來源匹配、預檢、Cookie 與閘道器排查。

## 參考資料

- 國內：[阮一峰：瀏覽器同源政策及其規避方法](https://www.ruanyifeng.com/blog/2016/04/same-origin-policy.html)：採用協議、主機和埠的示例，解釋正文中同源判斷的三個要素以及路徑變化為何不改變源。
- 國內：[阮一峰：跨域資源共享 CORS 詳解](https://www.ruanyifeng.com/blog/2016/04/cors.html)：參考簡單請求、預檢與正式響應的互動，說明正文中 Origin、允許來源、方法和請求頭如何匹配；採用範圍以當前標準核對的規則為準。
- 國內：[阿里雲 API 閘道器：配置跨域策略](https://help.aliyun.com/zh/api-gateway/cloud-native-api-gateway/user-guide/configure-a-cross-domain-resource-sharing-policy-1)：借鑑路由級策略及配置項，解釋正文中閘道器的來源匹配、允許請求頭、暴露響應頭與憑據選項的區別。
- 國外：[MDN：Cross-Origin Resource Sharing](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS)：參考請求分類、憑據、第三方 Cookie 與響應頭的說明，展開正文對預檢、Cookie 未傳送和按來源變化的快取問題的排查。
- 國外：[WHATWG：Fetch Standard](https://fetch.spec.whatwg.org/#http-cors-protocol)：CORS 協議、憑據組合、預檢響應、不透明響應和 HTTP 快取規則，核驗通配來源、實際錯誤響應及 no-cors 的行為邊界。

---

## [Q-1152] 事件迴圈如何工作？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1152
- **考點聚焦**：任務、微任務與渲染時機。同步棧先執行，任務完成做微任務檢查點，再取後續任務/渲染機會；長同步任務會擋互動和計時器。

## 核心回答

事件迴圈由執行環境協調任務的執行，讓 `JavaScript` 在等待網路、定時器等操作時，不必一直阻塞著等待結果。以**瀏覽器視窗主執行緒**為例，當前 `JavaScript` 先執行；非同步操作到達可處理的時機後，相關回撥再被排程。

理解順序時，要分清**當前呼叫棧、任務（常稱宏任務）和微任務**。`Promise` 的反應回撥、`queueMicrotask` 等進入微任務佇列，在微任務檢查點處理；定時器等任務則由事件迴圈排程。一次微任務執行時新加入的微任務，也會在這次檢查點繼續處理，直到佇列清空。

不能簡單記成“非同步程式碼都在另一條執行緒裡執行”，也不能認為“執行完一個任務就一定重新整理一幀”。網路工作、回撥執行和頁面渲染分別由宿主機制協調。

## 任務、微任務分別是什麼？

- **當前同步程式碼**：函式呼叫會進入執行棧，普通程式碼、`Promise` 構造器裡的執行函式都會立即執行。註冊回撥不等於回撥已經執行。
- **任務**：定時器到期後的回撥、使用者互動、網路相關的處理等，可以透過相應任務來源排程。瀏覽器可能維護多個任務佇列，不能假設所有來源都在同一個全域性 FIFO 佇列中。
- **微任務**：`Promise` 的 `then`、`catch` 等反應回撥、`queueMicrotask`，以及 `MutationObserver` 的通知處理等。它們在指定檢查點執行，不會搶佔當前正在執行的同步程式碼。

一個典型過程是：執行當前任務中的程式碼，在相應檢查點清空微任務，再繼續排程可執行的任務。檢查點不應機械理解成“只有整頁尾本最後才發生”；宿主呼叫指令碼結束等位置，也有對應規則。

## 看一段輸出順序

在瀏覽器中執行下面程式碼：

```javascript
console.log("A");

setTimeout(() => {
  console.log("T");
  Promise.resolve().then(() => console.log("P2"));
}, 0);

new Promise((resolve) => {
  console.log("E");
  resolve();
}).then(() => {
  console.log("P1");
  queueMicrotask(() => console.log("M2"));
});

queueMicrotask(() => console.log("M1"));
console.log("B");
```

輸出為：`A → E → B → P1 → M1 → M2 → T → P2`。

1. 先執行同步部分，輸出 A、E、B。`Promise` 構造器中的 E 是同步執行的；定時器只是註冊，`then` 的回撥也還沒執行。
2. 此時已經排入的微任務依次是 P1、M1。執行 P1 時，M2 加到隊尾，因此接著輸出 M1、M2。
3. 微任務清空後，定時器回撥有機會執行，輸出 T。它又加入 P2 微任務，所以隨後輸出 P2。

關鍵是按**回撥實際入隊的時機**推導。並不是原始碼裡出現 `Promise` 這個詞，就把整個構造過程都丟到微任務中。

## setTimeout 的 0 毫秒為什麼不等於立即執行？

延遲值表達的是達到可以排程的時間條件，不是精確執行時刻。即使設成 0，也要等當前程式碼和相應微任務處理，再受任務排程、瀏覽器限頻等因素影響。

如果主執行緒正在執行一個很長的計算，計時已經到期也不能打斷它去執行回撥。因此，將長計算包進 `setTimeout` 只是推遲開始；回撥一旦開始執行，仍可能阻塞頁面。

## 微任務與頁面渲染有什麼關係？

瀏覽器根據渲染機會和頁面狀態安排更新，不承諾每執行一次任務就繪製一次。微任務檢查點會持續處理新增微任務，因此遞迴加入微任務，可能讓後續任務和渲染遲遲得不到機會。

所以 `await Promise.resolve()` 或反覆 `queueMicrotask` 不能自動把大量計算變得不阻塞，也不能保證介面已經繪製。重計算可以考慮移到 Worker，或拆成有界工作並適當地讓出執行機會；需要與繪製節奏協調的介面更新可使用 `requestAnimationFrame`，其回撥本身也不應執行很長的計算。

Worker 有自己的執行環境與事件迴圈，不會直接操作視窗 `DOM`。這與主執行緒安排非同步回撥是不同的併發方式。

## Node.js 也是同一套規則嗎？

“同步執行、非同步回撥由宿主排程”的基本思想相通，但 `Node.js` 還有 `libuv` 的階段，例如 `poll` 處理 I/O、`check` 執行 `setImmediate`，以及 `process.nextTick` 等機制。它沒有瀏覽器頁面渲染這一環，不能把瀏覽器的全部順序原樣套過去。

具體順序還要看執行位置、模組形式和版本。例如 Node 官方文件說明，`libuv` 1.45.0（`Node.js` 20）調整了每輪事件迴圈中 `timers` 相對 `poll` 的位置；不能據此背一個跨版本、跨場景的 `setTimeout(0)` 與 `setImmediate` 固定先後順序。

## 常見追問

**`JavaScript` 單執行緒，為什麼網路請求不會把頁面完全卡住？**

非同步網路操作由宿主的網路機制處理，等待期間不需要主執行緒一直執行等待程式碼。完成後的回撥仍要排程到相應環境執行；若回撥本身計算很久，頁面照樣可能卡頓。

**async/`await` 會新開執行緒嗎？**

不會。非同步函式在遇到 `await` 前仍同步執行；`await` 後的繼續執行透過 `Promise` 等機制安排，不會自動把 CPU 密集計算移到後臺執行緒。

**微任務優先順序更高，是不是應該把任務都放進去？**

不應該。它適合在當前處理結束後及時整理狀態，但長微任務或不斷新增微任務會推遲輸入響應和繪製。應根據任務性質與耗時選擇排程方式。

## 參考資料

- 國內：[阮一峰：JavaScript 執行機制詳解，再談 Event Loop](https://www.ruanyifeng.com/blog/2014/10/event-loop.html)：借鑑執行棧、非同步等待與回撥的介紹，區分正文中宿主等待與回撥執行；微任務和現代宿主規則按規範限定。
- 國內：[網道：定時器](https://wangdoc.com/javascript/async/timer)：採用同步長任務與定時器的例子，解釋正文中延遲值不是精確執行時刻，以及 0 毫秒定時器仍需等待排程。
- 國內：[阮一峰：ES6 入門，Promise 物件](https://es6.ruanyifeng.com/#docs/promise)：借鑑 Promise 構造器與反應回撥的執行時機，解釋正文示例的輸出順序。
- 國外：[WHATWG HTML：Event loops](https://html.spec.whatwg.org/multipage/webappapis.html#event-loops)：依據任務來源、多個任務佇列、微任務檢查點和渲染排程，解釋正文中為何不能假定只有一個全域性佇列或每輪必繪製。
- 國外：[Node.js：The Node.js Event Loop](https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick)：介紹 libuv 階段及定時器、I/O、nextTick 的執行背景，說明瀏覽器與 Node 的宿主規則為何需要分開討論。

---

## [Q-8902] React 常用 Hooks 有哪些，分別解決什麼問題？

- **難度**：基礎 ｜ **題型**：概念解釋 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-8902
- **考點聚焦**：狀態、副作用與邏輯複用。說明主要 Hooks 的職責和呼叫規則，結合元件更新解釋使用。

## 核心回答

我會按要解決的問題來選。元件要記住會影響頁面的值，用 `useState`，多個操作共享一套狀態轉換規則時用 `useReducer`。需要和瀏覽器事件、定時器或第三方元件同步時用 `useEffect`，需要儲存 DOM 引用或定時器 ID 時用 `useRef`。要讀取祖先提供的主題之類的值，用 `useContext`。效能上，`useMemo` 快取計算結果，`useCallback` 快取函式引用。

## 怎麼在元件裡選？

| Hook          | 適合的場景                                                                                                 |
| ------------- | ---------------------------------------------------------------------------------------------------------- |
| `useState`    | 儲存輸入框內容、當前頁等介面狀態。新值依賴舊值時可以用 `setCount(count => count + 1)`                      |
| `useReducer`  | 元件有多種動作，例如表單的編輯、重置和提交，用 `dispatch(action)` 將狀態更新規則集中到 reducer             |
| `useEffect`   | 訂閱瀏覽器事件、連線外部系統。安裝訂閱時返回清理函式，依賴變化後先清理舊訂閱，再建立新訂閱，解除安裝時也會清理 |
| `useRef`      | 用 `.current` 持有輸入框節點、計時器 ID 等。修改 `.current` 本身不會觸發重新渲染                           |
| `useContext`  | 從最近的祖先 Provider 讀取並訂閱上下文，例如主題或語言                                                     |
| `useMemo`     | 依賴不變時複用昂貴純計算的結果，例如大列表的篩選結果                                                       |
| `useCallback` | 依賴不變時複用回撥引用，例如把回撥傳給用 `memo` 最佳化的子元件                                               |

這些 Hook 應在函式元件或自定義 Hook 的頂層呼叫，放在條件返回之前。元件如果只需根據現有資料計算一個展示值，可以在渲染時直接算。只有計算開銷或引用變化帶來可觀影響時，再考慮手動快取。

## 讀取視窗寬度並聚焦輸入框

把下面的元件放進支援 JSX 的 React 專案。視窗寬度需要展示，所以用狀態儲存，並透過自定義 Hook 封裝視窗事件的訂閱和清理。按鈕點選時只需定位輸入框節點，用 ref 直接呼叫 `focus()`。

```jsx
import { useEffect, useRef, useState } from "react";

function useWindowWidth() {
  const [width, setWidth] = useState(null);

  useEffect(() => {
    function syncWidth() {
      setWidth(window.innerWidth);
    }

    syncWidth();
    window.addEventListener("resize", syncWidth);
    return () => window.removeEventListener("resize", syncWidth);
  }, []);

  return width;
}

export default function WindowPanel() {
  const width = useWindowWidth();
  const input = useRef(null);

  return (
    <section>
      <p>窗口宽度：{width === null ? "读取中" : `${width}px`}</p>
      <label>
        搜索
        <input ref={input} />
      </label>
      <button type="button" onClick={() => input.current?.focus()}>
        聚焦搜索框
      </button>
    </section>
  );
}
```

這裡的 Effect 不讀取變化的 props 或 state，因此依賴陣列為空。開發模式下，如果根節點啟用 `StrictMode`，React 會額外執行一次設定與清理來檢查對稱性，最終仍只保留一份有效訂閱。其他元件也可以呼叫同一個自定義 Hook 來複用邏輯，各次呼叫擁有獨立的狀態和訂閱。

## 參考資料

- 國內：[阮一峰：輕鬆學會 React 鉤子，以 useEffect 為例](https://www.ruanyifeng.com/blog/2020/09/react-hooks-useeffect-tutorial.html)：用於核對外部操作和清理成對編寫，以及 Effect 根據實際依賴組織的做法。
- 國內：[楊藝韜：Hooks 的實現原理](https://www.yangyitao.com/books/react18/chapters/07-hooks)：用於核對 reducer 集中狀態轉換、修改 ref 不排程更新，以及兩種快取的物件。
- 國內：[xiaofeng123aa：React Hook 最佳實踐](https://cloud.tencent.com/developer/article/2136941)：用於核對 `useCallback` 配合 `memo` 複用子元件的回撥引用。
- 國內：[阿里巴巴 ahooks：useEventListener](https://github.com/alibaba/hooks/blob/master/packages/hooks/src/useEventListener/index.zh-CN.md)：用於核對把事件監聽封裝成自定義 Hook、讓元件複用訂閱邏輯的做法。
- 國外：[React 官方：Built-in React Hooks](https://react.dev/reference/react/hooks)：用於核對常用內建 Hook 的職責及狀態、引用、上下文和快取的使用邊界。
- 國外：[React 官方：useEffect](https://react.dev/reference/react/useEffect)：用於核對同步外部系統、依賴變化時清理及開發環境的額外設定與清理。
- 國外：[React 官方：Rules of Hooks](https://react.dev/reference/rules/rules-of-hooks)：用於核對在 React 函式元件和自定義 Hook 頂層呼叫的規則。

---

## [Q-6629] Vue 2 與 Vue 3 有哪些核心區別？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6629
- **考點聚焦**：響應實現與元件機制。Vue2常以Object.defineProperty追蹤屬性，Vue3改用Proxy並增強組合式API與型別支援；結合專案說明狀態複用與遷移影響，注意部分API已回移到Vue2.7。

## 核心回答

`Vue 3` 把響應式物件從屬性級的 getter/setter 改成了物件級的 `Proxy`，仍然會按元件渲染實際讀取的狀態收集依賴。開發方式上，`Vue 3` 可以繼續寫選項式 API，也可以用組合式 API 按功能組織和複用邏輯。遷移時還要檢查應用入口、元件雙向繫結和第三方外掛。這些介面的變化會直接影響現有元件怎麼執行。

| 對比點                 | Vue 2                                                                                                                                                    | Vue 3                                                                                                                          |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| 響應式物件             | 用 `Object.defineProperty` 處理已有屬性。給響應式巢狀物件新增屬性時用 `Vue.set()` 或 `this.$set()`。陣列按索引直接賦值需要用 `Vue.set()` 或 `splice()`。 | `reactive()` 返回 `Proxy`。透過代理新增、刪除物件屬性或修改陣列索引時，也能觸發依賴更新。                                      |
| 邏輯組織               | 常用選項式 API，把 `data`、`methods`、生命週期等按選項組織。`Vue 2.7` 已回移組合式 API，底層仍是 `Vue 2` 的 getter/setter。                              | 支援選項式 API 和組合式 API。可以把同一功能的狀態、計算和副作用放入一個可複用函式，通常也更便於 `TypeScript` 推斷。            |
| 應用與元件             | 用 `new Vue()` 建立根例項，常用 `Vue.use()` 註冊外掛。普通元件模板要求單根節點。                                                                         | 用 `createApp()` 建立應用，用 `app.use()` 在應用上註冊外掛。元件模板支援多根節點，多根情況下要明確透傳屬性應該繫結到哪個節點。 |
| 自定義元件的 `v-model` | 預設接收 `value`，透過 `input` 事件通知外部更新。                                                                                                        | 預設接收 `modelValue`，傳送 `update:modelValue`；也可以用帶引數的 `v-model` 繫結多個值。                                       |

## 遷移時最容易遇到什麼

例如表單裡的響應式物件初始為空，模板讀取其中的 `status`。在 `Vue 2` 中，首次新增這個鍵應使用 `this.$set(form, 'status', '已保存')`，或者在初始化時宣告它。到了 `Vue 3`，如果 `form` 是 `reactive()` 返回的代理，直接寫 `form.status = '已保存'` 就能觸發依賴此屬性的模板更新。

遷移舊專案時，可以先讓原有選項式元件在新應用裡執行。優先核對路由、元件庫及外掛支援的版本，再改啟動時的註冊方式和元件介面。例如輸入框只改了父元件的 `v-model` 用法，子元件仍然發出 `input`，值就不會按新約定回寫。篩選、分頁、請求等原本分散在多處的邏輯，可以隨後提取為組合函式。

## 參考資料

- 國內：[張廷杭：《Vue.js 3.0 原始碼解析》響應式 API 樣章](https://www.tup.tsinghua.edu.cn/upload/books/yz/097169-01.pdf#page=1)：借鑑已有屬性的訪問器與物件代理的對照，說明新增鍵為什麼需要不同寫法。
- 國內：[下北沢研究院：從 Vue2 到 Vue3](https://blog.van.ac.cn/wiki/%E4%BB%8EVue2%E5%88%B0Vue3/)：參考多根節點及屬性透傳，整理遷移後模板的具體變化。
- 國內：[fruge365：Vue3 與 Vue2 核心差異](https://developer.cloud.tencent.com/article/2601241)：參考應用建立、資料和元件介面的對比，解釋啟動入口與元件繫結的變化。
- 國內：[樂聖：三年專案升級 Vue3 的踩坑經歷](https://cloud.tencent.com/developer/article/2169296)：借鑑遷移時先查依賴、再排查程式碼和介面變化的做法。
- 國外：[Vue.js：Vue 2 Reactivity in Depth](https://v2.vuejs.org/v2/guide/reactivity.html)：核對巢狀屬性的新增、陣列索引賦值和舊版更新方式。
- 國外：[Vue.js：Vue 2.7 “Naruto” Released](https://blog.vuejs.org/posts/vue-2-7-naruto.html)：核對組合式 API 回移及 getter/setter 仍然適用的邊界。
- 國外：[Vue.js：Vue 3 Migration Guide，v-model](https://v3-migration.vuejs.org/breaking-changes/v-model.html)：核對自定義元件預設屬性、更新事件和多值繫結。

---

## [Q-26183] Vue 元件之間有哪些通訊方式？

- **難度**：進階 ｜ **題型**：概念解釋 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-26183
- **考點聚焦**：區分父子、跨層以及全域性狀態場景。

## 核心回答

以 Vue 3 為例，先判斷**誰擁有狀態、哪些元件需要讀寫**。直接父子元件用 `props` 向下傳值，子元件用 `emit` 向父元件發事件。表單控制元件之類的值同步可以寫成元件 `v-model`。兄弟元件如果共用一份狀態，可以先把它放到最近的共同父元件。只在一個元件子樹裡共享的能力可用 `provide/inject`，多個頁面複用的業務狀態則適合集中到 Pinia 等 store。

## 不同關係怎麼選？

| 關係或需求                 | 寫法                   | 狀態或行為由誰負責                                                                                         |
| -------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------- |
| 父元件控制子元件           | `props`、`emit`        | 父級持有值，子級透過事件請求修改。元件自定義事件不會像 DOM 事件一樣冒泡。                                  |
| 輸入框、彈窗的值同步       | 元件 `v-model`         | 預設是 `modelValue` 屬性和 `update:modelValue` 事件。Vue 3.4 起可以在子元件用 `defineModel` 宣告這一協議。 |
| 同一頁面的兄弟元件         | 提升狀態到最近共同祖先 | 每個元件從父級讀所需狀態，更新動作回到父級，避免儲存兩份需要手動同步的值。                                 |
| 表單、主題等區域性子樹       | `provide/inject`       | 祖先提供上下文，後代按鍵注入。需要同步變化時，可以提供 `ref` 或 `computed`，由提供方統一開放更新方法。     |
| 多個頁面或模組共享業務狀態 | Pinia store            | 將購物車等跨頁面狀態、派生值及更新操作集中。臨時輸入、區域性展開狀態等通常繼續由元件自己管理。               |

如果主要需求是讓父元件決定一塊內容怎樣渲染，可以用作用域插槽，子元件把渲染所需的資料交給插槽。父級需要命令式完成聚焦、清空這類具體動作時，可以透過模板 ref 呼叫子元件顯式暴露的方法。跨元件事件匯流排更適合短暫通知，使用時要處理取消訂閱及元件解除安裝。

## 用搜尋框和結果區說明資料流

父級儲存關鍵詞。搜尋框負責發出新值，結果區讀取父級的值。下面採用顯式的 `modelValue` 與 `update:modelValue` 寫法，使元件間的約定可直接看到。頁面先有 `<div id="app"></div>`，並載入包含模板編譯器的 Vue 3 全域性構建。

```js
const { createApp, ref } = Vue;

const SearchBox = {
  props: ["modelValue"],
  emits: ["update:modelValue"],
  template: `
        <input
            :value="modelValue"
            @input="$emit('update:modelValue', $event.target.value)"
        >
    `
};

const SearchSummary = {
  props: ["query"],
  template: '<p>{{ query ? "当前搜索：" + query : "请输入关键词" }}</p>'
};

createApp({
  components: { SearchBox, SearchSummary },
  setup() {
    const query = ref("");
    return { query };
  },
  template: `
        <SearchBox v-model="query" />
        <SearchSummary :query="query" />
    `
}).mount("#app");
```

輸入「鍵盤」後，搜尋框發出更新，父元件的 `query` 改變，摘要元件隨下一次渲染顯示新值。如果以後這個關鍵詞需要跨路由保留，再考慮提取到 store 或放進路由引數。

## 參考資料

- 國內：[阿里雲開發者社群：Vue 3 父子元件通訊](https://developer.aliyun.com/article/1611080)：對照透過屬性、元件事件和祖先依賴分別傳遞資料。
- 國內：[騰訊雲開發者社群：Vue 3 元件通訊](https://cloud.tencent.cn/developer/article/2144222)：參考區域性元件樹、跨元件通知與共享業務狀態的用途。
- 國內：[前端知識：元件通訊](https://yulilong.cn/doc/vue/vue3/005-vue3%E7%BB%84%E4%BB%B6%E9%80%9A%E4%BF%A1.html)：用於區分模板 ref 的命令式動作與作用域插槽的渲染引數。
- 國內：[Tsejx《Vue 進階指南》：元件通訊](https://tsejx.github.io/vue-guidebook/overview/component/communication/)：參考按元件層級選擇顯式傳參或注入，以及共享狀態集中管理的適用場景。
- 國外：[Vue.js：Component v-model](https://vuejs.org/guide/components/v-model.html)：核對 Vue 3.4 起的 `defineModel`、預設屬性與更新事件如何展開。
- 國外：[Pinia：Introduction](https://pinia.vuejs.org/introduction.html)：核對 store 如何在元件和頁面之間共享狀態以及狀態組織的用途。

---

## [Q-6028] Vue 的 reactive 與 ref 如何選擇，解構和整體替換有什麼影響？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6028
- **考點聚焦**：響應引用與物件替換。物件連續原地修改可用 reactive，原始值或需整體替換常用 ref 並透過 value 更新；從響應物件直接解構基本值可能失去聯絡，可用 toRefs 等保引用，細節按 Vue 版本核驗。

## 核心回答

Vue 3 裡，表單這類需要保留同一物件、逐欄位修改的狀態，可以用 `reactive`。數字、布林值用 `ref`，介面結果、列表這類可能整份替換的狀態也適合用 `ref`，透過 `result.value = nextResult` 更新。普通 `ref` 也能儲存物件，預設會把內部物件轉成深層響應式代理。

`reactive` 透過代理追蹤屬性讀寫。直接解構 `const { name } = form`，拿到的是當時的字串，之後讀 `name` 不會再訪問 `form.name`。需要獨立變數又要跟著源欄位更新，可以用 `toRef(form, 'name')` 或 `const { name } = toRefs(form)`。整體替換時，給普通變數重新賦一個代理不會通知已經訂閱舊代理的計算。把物件放進 `ref` 後，賦值經過被追蹤的 `.value`，依賴它的計算會重新讀取新物件。

## 用 Vue 3 驗證

下面的程式碼可以在安裝了 Vue 3 的專案中作為 ES 模組執行。先對比字串快照與欄位 ref，再對比普通變數賦值和透過 `.value` 替換整份物件。

```js
import { nextTick, reactive, ref, toRefs, watchEffect } from "vue";

const form = reactive({ name: "初始" });
const { name: snapshot } = form;
const { name: linkedName } = toRefs(form);
linkedName.value = "改名";
console.log(snapshot, form.name); // 初始 改名

let current = reactive({ total: 0 });
const result = ref({ total: 0 });
const seenCurrent = [];
const seenResult = [];
const stopCurrent = watchEffect(() => seenCurrent.push(current.total));
const stopResult = watchEffect(() => seenResult.push(result.value.total));

current = reactive({ total: 1 });
current.total = 2;
result.value = { total: 1 };
await nextTick();

result.value.total = 2;
await nextTick();
console.log(seenCurrent, seenResult); // [0] [0, 1, 2]

stopCurrent();
stopResult();
```

## 解構巢狀物件也會失去響應性嗎？

假如 `state.profile` 本身是巢狀代理，`const { profile } = state` 取到的仍是這個代理，讀寫 `profile.name` 仍可被追蹤。後來把 `state.profile` 換成新物件，區域性變數 `profile` 繼續指向原來的代理。用 `toRef(state, 'profile')` 可以追蹤該欄位的替換，因為每次讀 `.value` 都會訪問源物件的 `profile`。如果換掉的是整個源物件，已有的欄位 ref 仍連著原來的源物件。

希望保留表單代理，只合並傳入欄位時，可以用 `Object.assign(form, patch)`。如果新資料少了某個欄位，原欄位會保留。另一個容易混淆的場景是 Vue 3.5 起，`<script setup>` 預設會把對直接解構自 `defineProps()` 的變數的訪問編譯成對 props 屬性的讀取。這是編譯器處理 props 的規則，普通 JavaScript 裡從 `reactive` 解構的行為仍如上例。

## 參考資料

- 國內：[張廷杭：《Vue.js 3.0 原始碼解析》響應式 API 樣章](https://www.tup.tsinghua.edu.cn/upload/books/yz/097169-01.pdf#page=1)：用於核對 Vue 3 透過代理和副作用函式實現物件屬性的依賴收集與通知。
- 國內：[尚矽谷：Vue 3 入門到實戰](https://github.com/shuhongfan/atguigu_vue3)：用於核對 JavaScript 透過 `.value` 訪問 ref，以及 `reactive` 和 `ref` 可接收的資料範圍。
- 國內：[LinSama：Vue 響應式](https://coding101.linsama.com/docs/tools-and-frameworks/vue/reactivity/)：用於核對巢狀代理解構後仍能追蹤內部欄位，以及合併欄位與替換物件的區別。
- 國內：[FANDEX：響應式系統](https://fanquanpp.github.io/FANDEX/vue3/050-ReactiveSystem/)：用於核對解構出的普通值只保留當時的值，以及重新給代理變數賦值時如何保留響應入口。
- 國外：[Vue 官方：Reactivity Fundamentals](https://vuejs.org/guide/essentials/reactivity-fundamentals.html#limitations-of-reactive)：用於核對普通 ref 對物件的深層響應和重新繫結代理變數的限制。
- 國外：[Vue 官方：Reactivity API – Utilities](https://vuejs.org/api/reactivity-utilities.html#torefs)：用於核對 `toRef` 和 `toRefs` 返回的欄位 ref 如何與源屬性同步。
- 國外：[Vue 官方：Reactive Props Destructure](https://vuejs.org/api/sfc-script-setup.html#reactive-props-destructure)：用於核對 Vue 3.5 預設啟用的 `defineProps` 解構編譯規則。

---

## [Q-11192] React 或 Vue 中非父子元件有哪些通訊方式，如何選擇？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-11192
- **考點聚焦**：狀態歸屬與訂閱關係。結合元件層級和共享範圍比較狀態提升、上下文、事件及狀態庫，並處理更新和清理。

## 核心回答

先看這份狀態該由誰持有。以 React 為例，同一頁面的兄弟元件需要同步，就把狀態提升到最近的共同祖先，向下傳資料和修改回撥。如果很多中間元件只負責轉發，而資料又只屬於某棵子樹，可以用 Context 從共同祖先傳下去。如果多個路由或業務模組都要共享同一份狀態，可以考慮外部 store，把狀態和更新規則集中起來，元件訂閱自己需要的部分。

例如商品列表裡的按鈕和頁面角落的購物車數量都用同一份資料。它們在一個頁面裡時，由頁面持有狀態即可。如果結算頁和導航欄切換路由後也要讀寫這份購物車，可以把它放在能跨這些路由存活的共享層，更新入口仍然保持統一。

## Context 如何讓不同分支讀寫同一份狀態？

下面的 React 示例將數量和“加入”操作交給共同祖先 `CartPanel`。按鈕與數量顯示位於不同分支，中間的容器無需轉發屬性。兩個面板各有自己的 Provider，用相同的 Context 型別也可以各自持有一份數量。

```jsx
import { createContext, useContext, useState } from "react";

const CartContext = createContext(null);

function AddButton() {
  const { addItem } = useContext(CartContext);
  return (
    <button type="button" onClick={addItem}>
      加入购物车
    </button>
  );
}

function Quantity() {
  const { quantity } = useContext(CartContext);
  return <p>数量：{quantity}</p>;
}

function CartPanel({ label }) {
  const [quantity, setQuantity] = useState(0);

  function addItem() {
    setQuantity((value) => value + 1);
  }

  return (
    <section aria-label={label}>
      <h2>{label}</h2>
      <CartContext.Provider value={{ quantity, addItem }}>
        <div>
          <AddButton />
        </div>
        <aside>
          <Quantity />
        </aside>
      </CartContext.Provider>
    </section>
  );
}

export default function App() {
  return (
    <>
      <CartPanel label="门店 A" />
      <CartPanel label="门店 B" />
    </>
  );
}
```

點選門店 A 的按鈕，只會改變門店 A 持有的數量。每個 `useContext` 讀取上方最近的 Provider。React 用 `Object.is` 比較同一個 Provider 的新舊 `value`。如果整個物件變了，只讀取其中某個欄位的消費者也會收到 Context 更新。

## 什麼時候擴到 store 或用事件？

當購物車要跨多個分支儲存，且不同元件需要訂閱不同部分時，外部 store 比較容易組織更新和訂閱。例如 React Redux 的 `useSelector` 可以只讀取購物車數量，其他欄位變化後，只要選擇結果按比較規則仍相等，這次 store 更新就不會觸發該元件渲染。若只需讓另一處彈一次提示，事件匯流排也能傳遞這種短暫通知，記得在元件解除安裝時清理訂閱。

Vue 3 的選擇順序類似。附近元件可以由共同祖先持有狀態，再透過 `props` 和事件協調更新。子樹中跨層級共享時用 `provide/inject`，可以傳入 `ref` 讓後代讀到變化。多頁面共享的業務狀態可以放在 Pinia。

## 參考資料

- 國內：[阮一峰：React Hooks 入門教程](https://www.ruanyifeng.com/blog/2019/09/react-hooks.html)：用於核對同一 Provider 下不同分支可以讀取共享值。
- 國內：[Coding 101：React 狀態管理](https://coding101.linsama.com/docs/tools-and-frameworks/react/state-management/)：用於區分狀態歸屬、Context 更新粒度和 store 的選擇器訂閱。
- 國內：[格致：React 狀態管理 · Context、Zustand 與 TanStack Query](https://huangtiany.github.io/knowledge-base/front/react/02-react-state/)：用於核對購物車屬於多元件共享的客戶端業務狀態，選型應考慮資料生命週期。
- 國內：[騰訊雲開發者社群：React 元件通訊](https://developer.cloud.tencent.com.cn/techpedia/2638)：用於核對兄弟元件先提升狀態到共同祖先，再傳資料和回撥。
- 國外：[React 文件：useContext](https://react.dev/reference/react/useContext)：用於核對最近 Provider 的讀取規則與 `Object.is` 比較語義。
- 國外：[React Redux 文件：Hooks](https://redux.js.org/react-redux/api/hooks)：用於核對 `useSelector` 在 store 更新後怎樣按選擇結果決定是否觸發渲染。
- 國外：[Vue 文件：State Management](https://vuejs.org/guide/scaling-up/state-management.html)：用於核對 Vue 中狀態提升的適用範圍和 Pinia 管理共享狀態的用途。

---

## [Q-3056] 箭頭函式和普通函式有什麼區別？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3056
- **考點聚焦**：詞法 this 與構造語義。箭頭函式繼承外層this且不能作建構函式，普通函式this取決於呼叫方式並有自己的arguments；回撥適用性要結合是否需要動態this。

## 核心回答

在 `JavaScript` 中，**箭頭函式沿用外層作用域的 `this`，普通函式的 `this` 通常由呼叫方式決定。** 所以需要保留外層方法的接收者時，箭頭函式很適合寫回撥。物件的方法若需要透過誰來呼叫它決定 `this`，可以用普通函式或方法簡寫。

| 對比項 | 箭頭函式                                                                                                        | 普通函式                                                                                             |
| ------ | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `this` | 沒有自己的繫結，沿定義處的外層作用域查詢。用 `call()`、`apply()` 或 `bind()` 傳引數時，這個 `this` 仍來自外層。 | `obj.fn()` 呼叫時通常使用 `obj`。也可以在呼叫時用 `call()`、`apply()` 指定，或用 `bind()` 預先繫結。 |
| 實參   | 沒有自己的 `arguments`。若讀取到 `arguments`，它來自外層；要接收本次呼叫的全部實參，可以寫 `(...args) => …`。   | 有自己的 `arguments`，也可以宣告剩餘引數。                                                           |
| 構造   | 用 `new` 呼叫會拋 `TypeError`。                                                                                 | 常規的同步 `function` 宣告或表示式可以用 `new` 構造例項。                                            |

## 用一個呼叫看出區別

```javascript
const item = {
  name: "甲",
  read() {
    return this.name;
  },
  makeReader() {
    return () => this.name;
  }
};

const other = { name: "乙" };
const reader = item.makeReader();

console.log(item.read.call(other)); // 乙
console.log(reader.call(other)); // 甲
```

`read` 是普通方法，這次透過 `call(other)` 呼叫，讀的是「乙」。`reader` 在執行 `item.makeReader()` 時建立，沿用這次外層呼叫裡的 `this`，所以仍讀「甲」。

在實際程式碼裡，像 `items.map(item => item.id)` 只需要引數，箭頭函式通常更簡潔。物件方法如果要讀它當前接收者的屬性，就用方法簡寫。物件字面量本身不會建立一層新的 `this`，把箭頭函式直接寫在物件屬性裡也不會讓它拿到這個物件。

## 參考資料

- 國內：[阮一峰：ECMAScript 6 入門，函式的擴充套件](https://github.com/ruanyf/es6tutorial/blob/gh-pages/docs/function.md)：參考箭頭函式的構造限制、外層 `this` 和剩餘引數。
- 國內：[青見春山：ES6](https://www.gljworld.live/docs/front-end/notes/notes-es6)：借鑑呼叫外層方法後建立箭頭函式的解釋，區分物件屬性與詞法作用域。
- 國內：[liuyib：JS 基礎知識點 1](https://github.com/liuyib/note/blob/main/JavaScript/JS%20%E5%9F%BA%E7%A1%80%E7%9F%A5%E8%AF%86%E7%82%B91.md)：參考方法呼叫和外層函式保留 `this` 的對照，組織示例。
- 國內：[以樂之名：前端進擊的巨人，知否知否，須知 this](https://www.cnblogs.com/kenz520/p/10335231.html)：參考顯式呼叫接收者和普通方法接收者的判斷。
- 國外：[MDN：Arrow function expressions](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/Arrow_functions)：核對箭頭函式的實參、構造行為和物件方法的限制。
- 國外：[MDN：this](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/this)：核對普通函式呼叫的接收者、顯式繫結與箭頭函式的不同。
- 國外：[Ecma International：ECMAScript Language Specification](https://tc39.es/ecma262/multipage/ecmascript-language-functions-and-classes.html#sec-runtime-semantics-instantiatearrowfunctionexpression)：核對箭頭函式本地繫結的規範定義。

---

## [Q-10664] CORS 在哪些情況下會觸發預檢請求？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-10664
- **考點聚焦**：跨源請求條件與預檢驗證。按方法、請求頭及內容型別判斷是否屬於安全列出的請求，說明瀏覽器如何透過 OPTIONS 確認服務端允許的請求。

## 核心回答

瀏覽器指令碼用 `fetch` 或 `XMLHttpRequest` 發起跨源請求時，如果請求的方法、請求頭或頭值超出 CORS 安全列表，且沒有匹配的預檢快取，瀏覽器通常會先發一個 `OPTIONS`，確認目標服務允許之後再發實際請求。常見觸發條件是使用 `PUT`、`PATCH` 或 `DELETE`，傳送 `Content-Type: application/json`，或者設定 `Authorization` 等不在安全列表裡的請求頭。

## 怎樣看出哪個條件觸發了預檢？

`GET`、`HEAD`、`POST` 是安全列表中的方法。請求頭還要滿足對應取值規則。比如指令碼設定的 `Content-Type`，媒體型別可以是 `application/x-www-form-urlencoded`、`multipart/form-data` 或 `text/plain`。`Accept` 等安全列表內的頭同樣有取值限制。非同步的跨源 `XMLHttpRequest` 如果有請求體，並且在 `xhr.upload` 上註冊了上傳進度監聽，也會觸發預檢，即使使用的是表單格式。

以沒有預檢快取的首次請求為例，同一個頁面請求自己有許可權訪問的另一個埠時，可以看到這些差別。

| 跨源請求                                                   | 服務端收到的順序     |
| ---------------------------------------------------------- | -------------------- |
| 普通 `GET`，或僅設定 `credentials: "include"` 的普通 `GET` | 直接收到 `GET`       |
| 表單格式 `POST`，無額外請求頭                              | 直接收到 `POST`      |
| `application/json` 的 `POST`                               | `OPTIONS` → `POST`   |
| 帶 `X-Demo-Tag` 的 `GET`，或普通 `PATCH`                   | `OPTIONS` → 實際請求 |
| 帶上傳進度監聽的跨源非同步表單 `XMLHttpRequest`              | `OPTIONS` → `POST`   |

## OPTIONS 請求裡看什麼？

以 JSON 請求為例，瀏覽器會在 `OPTIONS` 中帶上 `Origin`、`Access-Control-Request-Method: POST` 和 `Access-Control-Request-Headers: content-type`。這三個欄位分別說明來自哪裡、實際方法是什麼、哪些額外請求頭需要授權。伺服器按配置核對後返回成功狀態，例如 `204`，並透過 `Access-Control-Allow-Origin`、`Access-Control-Allow-Methods` 與 `Access-Control-Allow-Headers` 表明相應許可。若服務端未允許請求中的自定義頭，即使 `OPTIONS` 返回 `204`，瀏覽器也會終止，服務端收不到實際請求。

`Access-Control-Max-Age` 允許瀏覽器在一段時間內複用匹配的預檢結果，所以 Network 偶爾只出現實際請求。實際響應仍要返回匹配的 CORS 響應頭，瀏覽器才會把內容交給指令碼。帶憑證的請求還需用明確的來源和 `Access-Control-Allow-Credentials: true`，預檢本身通常不傳送跨源業務 Cookie。

## 參考資料

- 國內：[阮一峰：跨域資源共享 CORS 詳解](https://www.ruanyifeng.com/blog/2016/04/cors.html)：參考簡單請求和預檢互動的對照，新版安全列表按 Fetch 標準核對。
- 國內：[阿里雲 OSS：配置 CORS 規則允許網站跨域訪問 OSS 資源](https://help.aliyun.com/zh/oss/user-guide/configure-cross-origin-resource-sharing)：參考表單與 JSON、普通方法與其他方法的條件對照。
- 國內：[華為雲 API 閘道器：跨域呼叫 APIG 開放的 API](https://support.huaweicloud.com/usermanual-apig/apig_03_0011.html)：參考閘道器接收 OPTIONS 以及允許指定請求頭的配置。
- 國內：[火山引擎 CDN：跨域資源共享配置實踐](https://docs.volcengine.com/docs/information-delivery-network/best-practices-for-cdn-cross-domain-cors-configuration?lang=en)：參考預檢的三個請求欄位和驗證不透過時的請求路徑。
- 國外：[WHATWG：Fetch Standard](https://fetch.spec.whatwg.org/#http-cors-protocol)：核對預檢發起條件、安全列表、憑證模式和預檢快取。
- 國外：[WHATWG：XMLHttpRequest Standard](https://xhr.spec.whatwg.org/#request)：核對有請求體的非同步 XHR 中上傳事件監聽觸發預檢的規則。
- 國外：[MDN：Cross-Origin Resource Sharing](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS)：參考實際響應仍需經過 CORS 校驗，以及不預檢的請求可以先到達服務端。

---

## [Q-2107] Vue 與 React 有什麼區別？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2107
- **考點聚焦**：響應模型與元件表達。Vue細粒度響應追依賴，React以元件渲染與狀態更新模型組織，比較模板/JSX、生態與團隊，不能簡化成絕對效能。

## 核心回答

`Vue` 和 `React` 都用元件宣告介面，**主要區別是狀態改變後，框架怎樣決定重新計算哪些介面。** `Vue` 3 跟蹤元件渲染時讀到的響應式資料，相關資料變化後安排更新。函式元件寫法下的 `React` 把狀態作為每次渲染的快照，呼叫狀態更新函式後，安排用下一次狀態重新渲染。提交頁面時，渲染結果有變化的 DOM 才需要更新。

寫法上，`Vue` 專案常用單檔案元件和模板，`React` 專案常用函式元件和 `JSX`。兩邊都能把狀態邏輯抽出來複用，`Vue` 常見寫法是組合式函式，`React` 常見寫法是自定義 Hook。選型主要看團隊熟練度、現有元件和專案需要的配套能力。

## 用「給購物車加一行」理解狀態更新

在 `Vue` 3 裡，假設購物車陣列用 `ref()` 儲存。元件讀陣列生成列表時，框架會跟蹤相關讀取。透過響應式引用追加一行後，依賴列表的渲染被安排重新計算。模板編譯器還能給部分動態繫結加標記，幫助執行時跳過不需要檢查的部分。

在 `React` 裡，元件每次渲染拿到當時的購物車狀態。新增時呼叫 setter，根據舊陣列返回一個包含新行的陣列。當前事件處理函式仍看到這次渲染的舊狀態，下一次渲染拿到新陣列再描述頁面；最終提交時，只把結果中的實際差異應用到 DOM。若元件重新執行但返回內容一樣，頁面可以完全沒有變化。

## 工程上怎麼選

| 維度     | Vue 常見做法                                                                     | React 常見做法                                                                  |
| -------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| 寫檢視   | 單檔案元件內組織模板、邏輯和樣式。常用指令處理條件和列表，也支援渲染函式和 JSX。 | 函式元件返回 JSX，用 JavaScript 表示式處理條件和列表，用 props 和回撥組合元件。 |
| 複用邏輯 | 寫組合式函式，返回響應式狀態以及對它的操作。                                     | 寫自定義 Hook，在不同元件中複用狀態與副作用的組織方式。                         |
| 專案配套 | 例如用 Vue Router 和 Pinia 配置路由及共享狀態。                                  | 根據專案選擇框架和配套庫，例如選擇已提供路由、資料載入或服務端渲染能力的框架。  |

已有 `Vue` 元件庫和熟悉模板的團隊開發新管理頁，沿用 `Vue` 往往可以少重做基礎設施。已有 `React` 元件、設計系統和路由框架的團隊也能從複用中受益。若主要訴求是提升效能，可以用同一份資料和同一段使用者操作比較渲染及互動耗時。列表規模、元件切分和更新範圍都會影響結果。

## 參考資料

- 國內：[peace-free：Vue 3 和 React 的狀態模型](https://developer.cloud.tencent.com/article/2669678)：參考響應式資料和狀態快照的對照，解釋同一次更新如何觸發兩邊的元件渲染。
- 國內：[前端歐陽：Vue 和 React 的區別](https://cloud.tencent.com/developer/article/2498545)：採用單檔案元件與函式元件的寫法對照，說明檢視在兩套框架裡的表達方式。
- 國內：[阮一峰：React Hooks 入門教程](https://www.ruanyifeng.com/blog/2019/09/react-hooks.html)：參考函式元件使用狀態及封裝自定義 Hook 的部分，說明可複用的邏輯放在哪裡。
- 國內：[李鐘意：Vue 與 React 的區別](https://docs.ffffee.com/vuejs/202506/Vue%E4%B8%8EReact%E7%9A%84%E5%8C%BA%E5%88%AB.html)：參考路由、狀態管理與配套框架的比較，用於說明專案選型要考慮已有設施。
- 國內：[HuangBingQuan：深入 Vue 3 模板編譯器](https://www.cnblogs.com/bingquan1/p/23250081)：參考動態標記的例子，解釋模板怎樣為執行時檢查提供提示。
- 國外：[Vue.js：Reactivity in Depth](https://vuejs.org/guide/extras/reactivity-in-depth.html)：核對響應式屬性訪問、依賴追蹤和元件更新的關係。
- 國外：[Vue.js：Rendering Mechanism](https://vuejs.org/guide/extras/rendering-mechanism.html)：核對模板編譯和動態繫結標記的作用。
- 國外：[React：State as a Snapshot](https://react.dev/learn/state-as-a-snapshot)：核對 setter 請求下一次渲染以及事件處理函式看到的狀態快照。
- 國外：[React：Render and Commit](https://react.dev/learn/render-and-commit)：核對元件函式重新執行、計算差異和實際提交 DOM 的區別。

---

## [Q-18510] 長列表有哪些渲染效能最佳化方式，怎樣確認實際收益？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-18510
- **考點聚焦**：渲染規模與更新開銷。按節點、佈局和狀態更新定位瓶頸，比較分批載入、視窗化及快取的作用，以滾動幀率、記憶體和互動驗證改動。

## 核心回答

長列表要分別看**拿到多少資料、同時掛載多少行，以及一次操作更新多少行**。資料遲遲到不了，先分頁請求。首批資料已經到齊，但一次建立大量行阻塞了主執行緒，可以分批渲染。若使用者需要連續滾動，節點數仍隨滾動持續增長，就用虛擬列表控制同時掛載的行數。如果頁面只顯示幾十行，改一條訊息卻讓整窗都更新，則先縮小更新範圍。改動後在同資料、同裝置上錄製同一段操作，比較對應的渲染和互動指標。

## 三種慢法怎麼選方案？

| 觀察到的現象                             | 改法與邊界                                                                                                                                                     |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 開啟列表一直等待，首個請求就拉回大量資料 | 後端分頁，首屏先取需要的幾條，接近底部時預取下一頁。傳統分頁可以換頁時解除安裝舊行，滾動追加如果一直保留舊行，最終仍會堆積節點。                                   |
| 資料已在記憶體，首次掛載所有行時出現長任務 | 可先渲染第一屏，其餘按批加入並讓主執行緒有機會處理互動。使用者最終要瀏覽大量內容時，分批仍然會不斷累積節點。                                                       |
| 滾到深處越來越卡，樣式計算和佈局變重     | 用虛擬列表，只掛載視口及前後一小段緩衝。緩衝越大，快速滑動越不易露白，也要多保留一些行。複用節點時用資料項 ID 管理選中或編輯狀態，滾回來仍應對應原來的資料項。 |
| 掛載行已經很少，改單行仍耗時             | 用穩定的行標識和細粒度更新，減少無關行重算。對昂貴且輸入穩定的格式化結果可做有上限的快取，資料改變時及時更新。                                                 |

## 怎樣證明改動有收益？

用相同資料量、行模板、視口、裝置和快取條件重複跑首屏、連續滾動和單行更新。首屏看可見內容出現的時間。滾動在瀏覽器效能錄製裡看長幀和丟幀，結合 DOM 行數、樣式計算和佈局耗時定位原因。單行更新看操作到繪製的延遲。多次往返滾動後，觀察記憶體和節點數是否還在增長，也要檢查快速滑動、滾到末尾和滾回後的選中狀態。

一次本地 Chrome 對照裡，把同樣的 1 萬條文字資料放進 480 畫素高的視口，行高 24 畫素。全量版本在測試的四個位置始終掛載 1 萬行，視窗化版本掛載 28 到 37 行，兩者的可滾動內容高度都是 24 萬畫素。這組資料驗證了掛載規模確實受控。要判斷真實裝置上的滑動是否更順，還要對照連續滾動的幀記錄。

## 參考資料

- 國內：[騰訊 VTeam 技術團隊：一種 TreeView 元件分頁非同步載入的方法](https://cloud.tencent.com/developer/article/1717108)：參考資料分頁與可見行渲染解決不同開銷，以及複雜長列表追加節點的成本。
- 國內：[桃翁：高效能渲染十萬條資料（虛擬列表）](https://cloud.tencent.com/developer/article/1533206)：參考用效能記錄區分 JS、樣式計算和佈局，比較分批處理和虛擬列表。
- 國內：[Ant Design：虛擬表格來了！](https://ant.design/docs/blog/virtual-table-cn/)：參考虛擬表格仍要為展開、行列合併及固定列處理邊界，以及減少重複分配的實作。
- 國內：[華為開發者：長列表載入效能最佳化](https://developer.huawei.com/consumer/cn/doc/best-practices-V14/bpta-best-practices-long-list-V14/)：參考同資料規模下對照首次顯示、丟幀、記憶體，並觀察緩衝與複用代價的測試方法。
- 國外：[Jeremy Wagner：How large DOM sizes affect interactivity, and what you can do about it](https://web.dev/articles/dom-size-and-interactivity)：核對節點規模、樣式計算及互動延遲之間的關係。
- 國外：[Chrome DevTools：Performance features reference](https://developer.chrome.com/docs/devtools/performance/reference)：參考幀軌、主執行緒和互動軌的觀察方式，判斷視窗化是否改善實際滾動。
- 國外：[TanStack Virtual：Virtualizer](https://tanstack.com/virtual/latest/docs/api/virtualizer#overscan)：參考預渲染緩衝行對快速滾動可見性與渲染成本的取捨。

---

## [Q-4092] 前端路由懶載入和元件按需載入分別如何實現？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-4092
- **考點聚焦**：動態匯入與打包分塊。路由用動態 import 生成獨立分塊，進入時再下載；元件提供獨立匯出，讓構建器只保留已使用模組與樣式。

## 核心回答

路由懶載入決定**何時下載頁面程式碼**。把路由表中的同步匯入改成返回動態 `import()` 的函式。構建器據此識別分塊邊界，路由命中時再載入頁面模組。把圖表、編輯器等非首屏內容做成非同步元件，可以在同一路由內按渲染時機再延遲一次。

元件庫按需引入決定**生產產物保留哪些元件**。從支援獨立匯出的包選用具體元件，或用構建外掛自動生成同樣的匯入。構建器可以移除未使用且可安全消除的模組，並保留對應樣式。靜態匯入的元件仍會隨當前入口或分塊載入。

## 一個報表頁怎樣設定這兩層？

用 Vue Router 時，報表頁路由用普通的模組載入函式：

```js
const reportsRoute = {
  path: "/reports",
  component: () => import("./Reports.js")
};
```

在 `Reports.js` 中，匯出面板用 Vue 的非同步元件。直到頁面首次實際渲染這個面板，才呼叫載入函式：

```js
import { defineAsyncComponent, h, ref } from "vue";

const ExportPanel = defineAsyncComponent(() => import("./ExportPanel.js"));

export default {
  setup() {
    const open = ref(false);
    return () =>
      h("main", [
        h(
          "button",
          {
            onClick: () => {
              open.value = true;
            }
          },
          "打开导出"
        ),
        open.value ? h(ExportPanel) : null
      ]);
  }
};
```

路由自己的載入函式交給 Router，頁面內的非同步元件交給 Vue。這裡用條件渲染控制掛載。如果只用 `v-show` 隱藏面板，元件仍可能已掛載並觸發載入。實際頁面也可以給非同步元件配置載入、超時和失敗狀態。

## 元件庫怎樣只保留需要的內容？

假設入口只用 `import { LinkLabel } from "./ui/index.js"`。庫中每個元件透過 ESM 單獨匯出，未使用的元件沒有必須執行的初始化，構建器就有機會刪掉它。全量註冊、全量 CSS、頂層副作用或難以靜態分析的模組都會影響結果。元件需要的樣式應透過庫支援的入口或按需匯入方案帶上，不能僅看 JS 檔案大小。

## 如何確認它真的按需載入？

用 Vite 7.2.2、Vue 3.5.25 和 Vue Router 4.6.3 構建一個本地例子。產物清單中 `Reports.js`、`ExportPanel.js` 是兩個動態入口，後者附有一個 CSS 檔案。用 Chrome 從首頁開始，首頁只請求主入口。進入報表頁後新增報表 JS，請求匯出面板時才新增面板 JS 和 CSS。構建產物中的生效程式碼保留了 `LinkLabel`，沒有未使用元件的檢測標記。

實際專案可以同樣對照構建清單與生產產物的 Network 記錄。路由可由使用者直接開啟時，也要檢查直接訪問對應頁面。如果同一個模組已經被入口靜態引用、多個路由共用分塊，或團隊做了預取，其請求時點可能變化。

## 參考資料

- 國內：[Element Plus：快速開始](https://element-plus.org/zh-CN/guide/quickstart.html)：參考命名匯入、自動按需匯入及引入樣式的方式。
- 國內：[StellaCode98：SPA 首屏最佳化落地實錄](https://stellacode98.github.io/2026/09/10/spa-first-screen-practice/)：參考頁面動態分塊、面板延遲掛載和圖示按需註冊的組合。
- 國內：[illegalCreed：非同步元件與分塊入門](https://illegalcreed.github.io/zh/frontend-develop-tools/optimization/performance/async-components/getting-started)：參考路由和獨立元件的兩個載入時點。
- 國內：[騰訊雲開發者社群：Vue3 + Vite 工程實踐](https://cloud.tencent.com/developer/article/2601239)：參考路由懶載入、元件庫按需引入及排查未載入樣式。
- 國外：[Vue Router：Lazy Loading Routes](https://router.vuejs.org/guide/advanced/lazy-loading.html)：核對動態路由載入函式和頁面內非同步元件的不同使用方式。
- 國外：[Vite 7：Backend Integration](https://v7.vite.dev/guide/backend-integration)：核對動態入口、動態依賴與 CSS 在產物清單中的欄位。
- 國外：[webpack：Tree Shaking](https://webpack.js.org/guides/tree-shaking/)：核對獨立匯出、未使用的模組與應保留的 CSS 副作用。

---

## [Q-8462] Vue 中 computed 與 watch 有什麼區別，分別適合什麼場景？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-8462
- **考點聚焦**：派生狀態與副作用。比較快取計算屬性和偵聽變化觸發操作的職責，結合依賴追蹤、非同步處理和迴圈更新風險說明選擇。

## 核心回答

`computed` 用來**派生一個供模板或其他邏輯讀取的值**。它自動追蹤計算中讀到的響應式依賴，會快取結果。購物車小計、輸入值去空格、根據篩選條件生成可見列表，都可以寫成計算屬性。

`watch` 用來**在指定資料變化後做一件事**，例如發請求、儲存草稿或同步位址列。它接收明確的資料來源，回撥可以獲得新值、舊值和清理函式。普通 `watch` 預設不會在註冊時執行回撥，需要初始載入時可以傳 `immediate: true`。

## 同一個搜尋框怎樣用到兩者？

整理搜尋詞是計算，搜尋請求是副作用。可以先把輸入派生為去掉首尾空白的詞，再偵聽這個詞。這樣只改首尾空格不會重複發請求。

```js
import { computed, ref, watch } from "vue";

function useSearch(load) {
  const input = ref("");
  const term = computed(() => input.value.trim());
  const results = ref([]);
  const error = ref("");

  const stop = watch(term, async (value, _oldValue, onCleanup) => {
    let active = true;
    onCleanup(() => {
      active = false;
    });
    results.value = [];
    error.value = "";
    if (value === "") return;

    try {
      const items = await load(value);
      if (active && term.value === value) results.value = items;
    } catch {
      if (active && term.value === value) error.value = "搜索失败";
    }
  });

  return { input, term, results, error, stop };
}
```

在 Vue 3 的本地測試中，先輸入 A，再輸入 B，模擬 B 先返回、A 後返回，最終結果仍為 B。清理標記可以遮蔽過期完成結果，如果底層 HTTP 請求支援取消，也可以在清理函式里用 `AbortController` 停掉舊請求。示例的初始搜尋詞為空，所以等輸入改變後再查。

## 快取和監聽值有哪些容易混淆的地方？

- **快取依賴響應式資料。** 一次讀取後再次讀取，依賴沒變時複用值。在 getter 裡只有 `Date.now()` 時，時間流逝不會自己成為響應式依賴。要做自動更新的時鐘，可以用定時器更新一個 `ref`。
- **回撥可能批次執行。** 同一輪裡連續改幾次資料，預設排程會批次處理。驗收輸入更新時按需要等待 `nextTick`。需要讀取元件更新後的 DOM，可以用 `flush: "post"`。
- **只需要另一個值時，用 computed 表達關係。** 例如 `count * price`，直接派生小計可以略去手動維護第二份狀態。需要為小計變化觸發儲存或上報時，可以繼續 `watch` 該計算屬性。

## 參考資料

- 國內：[清華大學出版社：Vue.js 基礎](https://www.tup.tsinghua.edu.cn/upload/books/yz/103153-01.pdf#page=23)：參考用價格和折扣推導值，以及使用監聽器處理請求的場景。
- 國內：[騰訊雲開發者社群：前端一面常見 Vue 面試題合集](https://developer.cloud.tencent.com/article/2229934)：參考依賴變化後重新計算及偵聽器新舊值，具體執行邊界以 Vue 3 為準。
- 國內：[騰訊雲開發者社群：VueJS 基礎知識](https://developer.cloud.tencent.com/article/2369518)：參考計算屬性快取、偵聽器即時回撥及兩類用途。
- 國內：[Anthony Fu：Watch with @vue/reactivity](https://antfu.me/posts/watch-with-reactivity)：參考計算與觀察生命週期的不同職責，以當前官方文件核對公開介面。
- 國外：[Vue 文件：Computed Properties](https://vuejs.org/guide/essentials/computed.html)：核對快取依賴、純 getter 與 `Date.now()` 的例子。
- 國外：[Vue 文件：Watchers](https://vuejs.org/guide/essentials/watchers.html)：核對資料來源、懶執行、清理函式與回撥時機。
- 國外：[Upshard：Watchers with watch and watchEffect](https://upshard.com/roadmaps/vue/watchers-with-watch-and-watcheffect)：參考把獨立副作用和派生狀態分開，以及失效時清理非同步工作。

---

## [Q-3339] Axios 如何封裝，錯誤碼如何處理？

- **難度**：進階 ｜ **題型**：專案深挖 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3339
- **考點聚焦**：請求約定、攔截與錯誤分層。封裝baseURL、超時與請求響應攔截，統一鑑權和錯誤分類；登入失效集中處理，業務錯誤交給呼叫方，重試只對可恢復且冪等請求。

## 核心回答

我會給業務 API 建一個 `Axios` 例項，集中配置 `baseURL`、超時和通用請求頭。請求攔截器在傳送前補上當前登入憑據或鏈路標識，響應攔截器按介面約定提取資料，並把失敗整理成業務層能判斷的錯誤。頁面呼叫 `getOrder(id)` 這類介面方法，負責本頁面的載入狀態、表單提示和下一步操作。

**先分清 HTTP 狀態碼、響應體裡的業務碼，以及沒有收到響應時的客戶端錯誤。** Axios 預設把 HTTP 2xx 交給成功回撥，可以透過 `validateStatus` 改變這個判定。成功回撥仍要檢查業務碼。例如介面約定 `code === 0` 才成功，那麼 `HTTP 200` 加 `ORDER_CLOSED` 應繼續以業務失敗返回給頁面。

## 哪些錯誤適合集中處理？

| 收到的結果                             | 常見處理                                                                                        |
| -------------------------------------- | ----------------------------------------------------------------------------------------------- |
| HTTP 401，登入態失效                   | 進入統一的會話恢復邏輯。專案支援重新整理時，讓併發的 401 等待同一次重新整理。重新整理失敗統一通知重新登入。 |
| HTTP 403，無訪問許可權                   | 展示許可權提示或讓頁面切換到無許可權狀態。                                                          |
| HTTP 200，響應體是業務失敗碼           | 把業務碼和必要的上下文傳給呼叫方。例如訂單關閉時讓頁面退出編輯態。                              |
| 超時、收到響應前連線失敗、使用者主動取消 | 保留不同錯誤類別。頁面切換引發的取消通常靜默處理，臨時失敗則按介面策略提示或重試。              |

錯誤物件可以保留 `status`、`businessCode`、`requestId` 和原始原因，避免一條提示丟掉故障資訊。返回檔案、空響應或需要讀取響應頭的介面，可以顯式使用返回原始響應的模式。通用網路失敗重試只針對可恢復且具有冪等語義的請求，並限制次數。比如查詢訂單可以重試，提交訂單需要服務端冪等保障或確認原請求未生效。

## 專案中怎麼體現？

以開源的 Vben Admin 5.7.0 為例。Ant Design Vue 應用把公共請求配置集中在 `src/api/request.ts`。例項傳送前加入認證和語言請求頭，響應的 `code` 等於專案約定的 0 時提取 `data`，過期認證和通用錯誤提示由單獨的攔截器處理。這樣的組織方式讓具體頁面集中處理訂單關閉、引數不合法等需要結合頁面狀態判斷的業務錯誤。

## 參考資料

- 國內：[Vben Admin 5.7.0：Ant Design Vue 請求例項](https://github.com/vbenjs/vue-vben-admin/blob/v5.7.0/apps/web-antd/src/api/request.ts)：核對例項建立、認證與語言請求頭、業務解包和認證處理的掛接位置。
- 國內：[PanJiaChen / vue-element-admin：和服務端進行互動](https://panjiachen.github.io/vue-element-admin-site/zh/guide/essentials/server.html)：參考頁面、按領域拆分的介面函式與公共 Axios 例項分工。
- 國內：[Umi：請求](https://umijs.org/docs/max/request/)：參考業務響應錯誤、HTTP 錯誤和無響應錯誤的處理分支。
- 國內：[王心宇：Axios 請求攔截器與響應攔截器](https://www.cnblogs.com/xinnuozhishui/articles/23341705)：參考實際請求路徑與 HTTP 結果、業務碼的分層說明。
- 國外：[Axios：Error handling](https://axios.rest/pages/advanced/error-handling)：核對錯誤結構和預設 HTTP 狀態碼判定，以及 `validateStatus` 的作用。
- 國外：[Axios：Cancellation](https://axios.rest/pages/advanced/cancellation)：核對 `AbortController` 和請求取消工具。
- 國外：[IETF RFC 9110 §9.2.2：Idempotent Methods](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2)：參考通訊失敗和非冪等操作的自動重試約束。

---

## [Q-7446] 前端效能的核心指標有哪些，專案中怎樣觀測？

- **難度**：進階 ｜ **題型**：效果評估 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-7446
- **考點聚焦**：載入、互動與視覺穩定。說明各指標對應的使用者等待或頁面變化，區分實驗測量與真實使用者資料，並按頁面和裝置定位主要瓶頸。

## 核心回答

核心網頁指標（`Core Web Vitals`）從三個方面衡量瀏覽體驗：**主要內容什麼時候出現、使用者操作多久能看到反饋、頁面會不會意外跳動。** 對應指標是 `LCP`、`INP` 和 `CLS`。

| 指標                      | 衡量什麼                                                                                                       | 良好閾值   |
| ------------------------- | -------------------------------------------------------------------------------------------------------------- | ---------- |
| `LCP`（最大內容繪製）     | 從開始導航到視口內最大的合格圖片或文字塊呈現的時間。                                                           | ≤ 2.5 秒   |
| `INP`（互動到下一次繪製） | 觀察點選、輕觸、按鍵等操作，從互動開始到瀏覽器繪出下一幀有多慢。通常取最慢的一次，互動很多時會忽略部分極端值。 | ≤ 200 毫秒 |
| `CLS`（累積佈局偏移）     | 觀察預期之外的佈局跳動，取偏移累積得分最高的一段連續時間視窗。分數無單位。                                     | ≤ 0.1      |

閾值按真實訪問的第 75 百分位（`p75`）判斷，移動端和桌面端分開看。比如在移動端，`INP p75` 為 180 毫秒，表示約四分之三的有效樣本不超過這個值。頁面沒有發生符合條件的互動時，沒有 `INP` 樣本。

## 專案裡怎樣採集和定位

**線上先找受影響的訪問。** 在瀏覽器裡用 `web-vitals` 之類的庫採集三項指標。上報指標名、數值、測量 ID、頁面型別、版本和裝置型別。如果同一個測量 ID 多次上報，彙總時對每項指標保留最後一次值。按頁面和裝置看分位數及樣本量，再比較釋出前後的同類訪問。單頁應用還要明確指標屬於整次文件訪問還是某個單獨定義的路由測量。

**本地復現找到原因。** 用 `Chrome DevTools` 的 Performance 面板，在相近的裝置條件和資料規模下錄製對應操作。實驗記錄能區分網路等待、主執行緒任務和佈局繪製，線上資料則顯示問題影響了哪些使用者。服務端介面響應很快時，瀏覽器仍可能因為主執行緒忙而出現慢互動。只跑一次靜態載入的 `Lighthouse`，很難復現需要使用者操作才出現的問題。

以商品詳情頁為例，假設移動端的 `LCP p75` 是 2.2 秒、`CLS p75` 是 0.04，但 `INP p75` 是 310 毫秒，就先找慢操作。若樣本集中在選擇商品規格，可以錄這一段，區分事件處理前的排隊、回撥處理和下一幀的繪製等待。如果回撥每次都重新計算全量規格組合，可以提前建好索引，選擇時只查對應組合，然後按相同操作複測，並跟蹤同類訪問的 `INP`。

## 參考資料

- 國內：[Coding 101：Web 效能指標](https://coding101.linsama.com/docs/frontend/performance/metrics/)：參考三個指標的觀測範圍、佈局偏移視窗和裝置分組閾值。
- 國內：[阿里雲：配置網頁監測分析網站效能資料](https://help.aliyun.com/zh/edge-security-acceleration/esa/user-guide/page-monitoring)：借鑑網頁觀測面板和使用者體驗指標，說明指標怎樣用於篩選慢頁面。
- 國內：[騰訊雲可觀測平臺：效能](https://cloud.tencent.com.cn/document/product/248/128382)：參考效能分佈、上報量及訪問檢視方式，說明定位之前為何要先看樣本。
- 國內：[觀測雲編輯部：RUM 工具怎麼選](https://www.guance.com/learn/articles/rum-platform-selection-2026)：借鑑真實使用者監控與固定條件撥測的分工，區分單次互動資料和每次訪問的指標。
- 國外：[Google web.dev：Web Vitals](https://web.dev/articles/vitals)：核對三項核心網頁指標、良好閾值和移動端、桌面端的第 75 百分位口徑。
- 國外：[Google Chrome：web-vitals](https://github.com/GoogleChrome/web-vitals/blob/v4.2.4/README.md)：核對三項指標的採集回撥、測量 ID 和同一指標可能多次上報的處理。
- 國外：[Google web.dev：Optimize Interaction to Next Paint](https://web.dev/articles/optimize-inp)：借鑑把慢互動拆成輸入延遲、處理時間和呈現延遲的方法。

---

## [Q-18641] CSS 的 BFC 是什麼，怎樣建立，它會影響哪些佈局行為？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-18641
- **考點聚焦**：獨立塊級格式化與佈局邊界。說明建立條件及內部普通流、浮動和邊距的表現，以包含浮動、避免重疊及邊距示例驗證。

## 核心回答

BFC 是塊級格式化上下文。它定義了塊盒按塊軸排列的方式，也界定了浮動和外邊距摺疊的作用範圍。普通塊盒可以沿用上層的 BFC。需要給容器建立一個新的 BFC 時，可以直接設 `display: flow-root`。

新建 BFC 有三個常見效果。容器的自動高度會計入同一 BFC 內的浮動子元素。常規流中建立新 BFC 的盒子會避開同一外層 BFC 中的浮動盒，空間不足時可以下移。容器與內部子元素的塊軸外邊距不再跨這個邊界摺疊，但同一 BFC 中符合條件的兄弟塊仍然可能摺疊。

## 常見觸發方式

- 文件根元素建立初始的 BFC。普通容器需要新建 BFC 時，可用 `display: flow-root`。
- 浮動元素、絕對定位元素（包括 `position: fixed`）、`inline-block` 和表格單元格也會建立 BFC。
- 普通塊盒使用 `overflow: hidden`、`auto` 或 `scroll` 可以建立 BFC，也會帶來對應的裁切或滾動行為。單用 `overflow: clip` 只負責裁切。既要裁切又要建立 BFC，可以同時加上 `display: flow-root`。

`display: flex` 和 `display: grid` 會分別為子項建立彈性和網格格式化上下文。只想讓容器包住原有浮動時，用 `flow-root` 可以保留內部的常規流排版方式。

## 一個可直接開啟的對照

兩隻容器各有一個高 `40px` 的浮動子元素，邊框都是 `1px`。普通容器只剩兩條邊框，高度為 `2px`。第二個容器建立新的 BFC，邊框會包住浮動框，高度為 `42px`。

```html
<!doctype html>
<meta charset="utf-8" />
<style>
  .sample {
    border: 1px solid;
  }

  .sample + .sample {
    margin-top: 50px;
  }

  .contained {
    display: flow-root;
  }

  .floated {
    float: left;
    width: 60px;
    height: 40px;
    background: lightblue;
  }
</style>

<div class="sample"><div class="floated"></div></div>
<div class="sample contained"><div class="floated"></div></div>
```

## 為什麼兄弟容器的外邊距仍然可能摺疊？

`flow-root` 建立的是**容器內部**的新 BFC。兩個容器自身如果仍是同一個外層 BFC 中相鄰的常規流塊盒，兩者的外邊距仍可能摺疊。比如一個容器的下外邊距為 `20px`、下一個容器的上外邊距為 `30px`，在滿足摺疊條件時，間距仍是 `30px`。

## 參考資料

- 國內：[林瓏：HTML 5 移動 Web 開發實戰詳解 · 初探 CSS 3](https://www.tup.tsinghua.edu.cn/upload/books/yz/059438-01.pdf#page=14)：用於核對容器包住浮動以及新 BFC 對外部浮動盒的避讓。
- 國內：[前端下午茶：CSS 中重要的 BFC 概念](https://developer.cloud.tencent.com/article/1724068)：用於核對容器內容與容器本身屬於不同層級，以及包裹浮動的佈局效果。
- 國內：[安木夕：CSS 佈局秘籍 · BFC 與 IFC](https://www.cnblogs.com/anding/p/16852112.html)：用於核對只含浮動的父容器高度變化，以及用包裝層分隔外邊距摺疊的場景。
- 國內：[銀安：CSS 排版佈局篇 · 文件流](https://jishuzhan.net/article/1977200281604653058)：用於核對普通巢狀塊盒可以延續同一 BFC，以及元素的外部排列與內部排版要分開看。
- 國外：[MDN：Block Formatting Context](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Display/Block_formatting_context)：用於核對常見建立條件、包含內部浮動、避讓外部浮動和邊距摺疊。
- 國外：[W3C：CSS Display Module Level 3](https://www.w3.org/TR/css-display-3/#valdef-display-flow-root)：用於核對 `flow-root`、`flex` 和 `grid` 為內容建立的佈局型別。
- 國外：[W3C：CSS Overflow Module Level 3](https://www.w3.org/TR/css-overflow-3/#valdef-overflow-clip)：用於核對 `overflow: clip` 的裁切語義及與 `display: flow-root` 的組合。

---

## [Q-4264] 瀏覽器渲染中的重排、重繪和合成分別是什麼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-4264
- **考點聚焦**：佈局、畫素繪製與層合成。幾何變化觸釋出局，顏色變化通常只需重繪；合成可複用已有圖層，transform 動畫需結合效能記錄確認實際路徑。

## 核心回答

**重排重新計算元素佔多大空間、排在哪裡。重繪更新哪些內容要畫、畫成什麼樣。合成把已準備好的圖層按位置、透明度和疊放順序組合成最終畫面。** 比如卡片變寬，旁邊的卡片在正常佈局中可能要移動，這需要重排。只換背景色，通常要重繪，但盒子的幾何尺寸沒有變化。若卡片內容已可獨立合成，只用 `transform` 移動它，就有機會複用原來的畫素，直接更新畫面。

## 三個階段分別在做什麼？

- **佈局重算（`Layout` 或 `Reflow`）**根據樣式、文字和容器約束計算盒子的寬高與位置。修改 `width` 或字號，有時會改變相鄰元素的位置或父容器的高度。瀏覽器會根據受影響的範圍重新計算佈局，後續可能還要更新繪製。
- **重繪（`Paint`）**把變化後的外觀轉成繪製指令，例如畫某個矩形的新背景色。光柵化（`Raster`）再把繪製指令轉成可用於合成的畫素或紋理。相同大小的盒子換個背景色，佈局結果仍可複用。
- **合成（`Composite`）**使用已準備好的圖層內容生成畫面。圖層的畫素可複用時，位移或透明度變化可以只更新合成引數。是否能走這條路徑取決於瀏覽器的圖層劃分、動畫是否符合條件，以及有沒有同時改變圖層內容。

## 同一個元素改三個屬性，會看到什麼？

在本地 `Chrome` 中，讓同一個卡片依次做三種動畫，記錄每段的佈局、繪製和出幀事件。為位移動畫提前設定 `will-change: transform`。

| 改動                                 | 本次記錄                                             |
| ------------------------------------ | ---------------------------------------------------- |
| 動畫改變 `width`                     | 有佈局、有繪製，持續出幀                             |
| 動畫改變 `background-color`          | 有繪製，未出現佈局事件，持續出幀                     |
| 用 `transform: translateX(...)` 位移 | 持續出幀，未出現佈局和繪製事件，也未出現新的光柵任務 |

判斷手頭的動畫先看 `Performance` 記錄裡的 `Layout`、`Paint` 和幀軌道，再用 `Layers` 看有沒有可複用的合成層。`will-change` 只是提示，多建圖層也會佔更多記憶體。卡片若真的需要把旁邊的元素推開，仍要更新佈局空間，單純用 `transform` 移動只改變視覺位置。

## 為什麼讀取寬度也可能引起重排？

指令碼先修改了寬度，隨後立即讀取 `offsetWidth`，瀏覽器可能需要提前完成還沒處理的佈局，才能返回新尺寸。在迴圈裡反覆交替讀寫，就可能多次強制同步佈局。如果後面的計算只依賴改動前的尺寸，可以先集中讀取，再集中修改，讓瀏覽器批次處理佈局。

## 參考資料

- 國內：[赤藍紫：瀏覽器渲染流程（下）](https://cloud.tencent.com/developer/article/2240677)：參考背景色變化與位移動畫的分工，對照三種屬性實驗。
- 國內：[前端私教年年：硬體加速中的層和層疊上下文中的層](https://cloud.tencent.com/developer/article/2062329)：參考合成層和圖層記憶體的討論，解釋為什麼要確認實際分層。
- 國內：[Airing：Chromium 渲染流水線全景](https://ursb.me/immersive/chromium-renderer/)：參考圖層內容的光柵化、複用與圖層判讀，解釋位移怎樣跳過本次繪製。
- 國內：[掘金：前端階梯之瀏覽器工作原理](https://juejin.cn/post/7703859346182324274)：參考幾何屬性變化與迴圈讀寫的示例，解釋強制同步佈局的條件。
- 國外：[Chrome for Developers：RenderingNG architecture](https://developer.chrome.com/docs/chromium/renderingng-architecture)：核對繪製指令、光柵化和合成的職責，以及哪些階段可跳過。
- 國外：[web.dev：Avoid large, complex layouts and layout thrashing](https://web.dev/articles/avoid-large-complex-layouts-and-layout-thrashing)：核對待處理佈局、幾何讀取與讀寫分批的關係。
- 國外：[web.dev：How to create high-performance CSS animations](https://web.dev/articles/animations-guide)：參考可合成動畫、圖層提示的代價以及在效能工具中複核的方法。

---

## [Q-1207] Flex 佈局如何工作？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1207
- **考點聚焦**：軸向佈局與彈性空間分配。容器定主軸/交叉軸，專案按 basis、grow/shrink 分配可用空間，align/justify控制對齊，注意最小尺寸限制。

## 核心回答

給容器設定 `display: flex` 後，它的直接子元素成為彈性專案。**容器決定排列方向、是否換行和對齊方式，專案決定從多大開始、還能長多少或縮多少。** 瀏覽器先根據 `flex-direction` 確定主軸，再對每條彈性行分配主軸空間，最後處理主軸上剩下的空間和交叉軸上的對齊。

## 容器怎麼排專案？

`flex-direction` 決定主軸，交叉軸與它垂直。常見橫排是 `row`，豎排是 `column`，具體方向還受書寫模式和文字方向影響。`flex-wrap: wrap` 允許專案排成多行，各行獨立分配伸縮空間。專案之間的固定間隔可以用 `gap`。

`justify-content` 管主軸對齊，`align-items` 管同一行上各專案的交叉軸對齊，`align-self` 可為單個專案覆蓋後者。如需對整個多行佈局在交叉軸上分配空間，用 `align-content`，前提是容器在交叉方向留有可分配空間。若專案已經透過伸長佔滿主軸，`justify-content: space-between` 通常也沒有額外空間可以分。

## Flex 三個值分別算什麼？

- `flex-basis` 是伸縮前的主軸基準尺寸。`auto` 通常取已設定的主軸尺寸，取不到時再由內容決定。
- `flex-grow` 為正時可以分配剩餘空間。其餘條件相同且未碰到尺寸上限時，按 grow 權重增加尺寸。
- `flex-shrink` 為正時可以分攤不足空間。**收縮權重還要乘以基準尺寸**。兩個專案都設定 shrink 1，基準較大的專案通常會縮掉更多畫素。最小或最大尺寸生效時，瀏覽器會按約束調整分配。

下面兩個元素沒有邊框、內邊距或間距，便於直接算寬度。

```html
<div class="line">
  <div class="left">A</div>
  <div class="right">B</div>
</div>
```

```css
.line {
  display: flex;
  width: 400px;
}

.left {
  flex: 1 1 300px;
  min-width: 0;
}

.right {
  flex: 2 1 200px;
  min-width: 0;
}
```

兩項的基準寬度合計 500px，容器只有 400px，要縮掉 100px。兩項的 shrink 都是 1，實際按 300:200 分攤，分別減 60px 和 40px，結果是 **240px 與 160px**。若容器改成 600px，多出來的 100px 按 grow 的 1:2 分配，得到約 **333.33px 與 266.67px**。兩軸對齊只決定放置位置，不能替代伸縮計算。

## 為什麼寫了 shrink 還是溢位？

常見原因是專案的自動最小尺寸受內容限制，長單詞、表格或不換行的文字會撐住寬度。橫排場景可以給**需要允許收縮的那個彈性專案**設定 `min-width: 0`，再按業務選擇換行、截斷或滾動。縱排且主軸在垂直方向時，對應的是 `min-height: 0`。如果 A 明確要求 `min-width: 280px`，上述 400px 的行就會調整到 A 為 280px、B 為 120px。兩項的最小尺寸之和超過容器時，仍需要換行、滾動或改變佈局。

## 參考資料

- 國內：[阮一峰：Flex 佈局教程語法篇](https://www.ruanyifeng.com/blog/2015/07/flex-grammar.html)：用於梳理主軸、交叉軸和容器屬性的職責。
- 國內：[張鑫旭：display: flex 佈局教程](https://www.zhangxinxu.com/wordpress/2018/10/display-flex-css3-css/)：參考可調示例中容器寬度和對齊對佈局的影響。
- 國內：[掘金：深入理解 Flex 彈性佈局](https://juejin.cn/post/7521651808587956276)：核對收縮與基準寬度聯合計算的示例。
- 國內：[illegalCreed：flex 三值與計算](https://illegalcreed.github.io/zh/base/language/css/css-flexbox/guide-line/flex-grow-shrink-basis)：參考自動最小尺寸影響收縮，以及橫豎軸分別調整最小寬高的做法。
- 國外：[CSS Working Group：Flexbox Level 1](https://www.w3.org/TR/css-flexbox/#resolve-flexible-lengths)：核對伸縮分配演算法、按基準折算縮放權重以及碰到最小最大尺寸時的處理。
- 國外：[MDN：Basic concepts of flexbox](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Flexible_box_layout/Basic_concepts)：對照容器和專案屬性，以及多行佈局與對齊的適用範圍。

---

## [Q-13946] TypeScript 泛型是什麼，怎樣用於型別安全的複用？

- **難度**：進階 ｜ **題型**：概念解釋 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-13946
- **考點聚焦**：型別引數與輸入輸出關係。用函式或容器示例說明型別推導和約束，區分保留具體型別關係與直接使用寬泛型別，並說明執行時仍需校驗。

## 核心回答

泛型就是**把型別作為引數傳給函式、介面或型別別名**。同一段邏輯可以處理多種資料型別，每次使用仍能保留輸入和輸出的關係。例如列表元件根據列名取值，取 `name` 得到字串陣列，取 `price` 得到數字陣列，寫錯列名時編譯器會報錯。這裡不需要複製兩個函式，也不必用 `any` 丟掉型別資訊。

## 怎樣把列名和返回值關聯起來？

假設前端表格要匯出某一列，把行型別定義為 `Row`，把列名的型別定義為 `Key`。`Key extends keyof Row` 要求列名屬於行物件的鍵，`Row[Key]` 取得該列對應的值型別。用只讀陣列接收行，函式體無需改動輸入。

```ts
function columnValues<Row extends object, Key extends keyof Row>(
  rows: readonly Row[],
  key: Key
): Array<Row[Key]> {
  return rows.map((row) => row[key]);
}

const products = [
  { name: "圆珠笔", price: 3 },
  { name: "笔记本", price: 12 }
];

const names: string[] = columnValues(products, "name");
const prices: number[] = columnValues(products, "price");
console.log(
  names.join("、"),
  prices.reduce((sum, price) => sum + price, 0)
);

// columnValues(products, "stock"); // 编译报错：stock 不是商品的列名。
```

這裡編譯器會從 `products` 推導行結構，從第二個實參推導具體的鍵。若只寫成 `key: keyof Row`、返回 `Array<Row[keyof Row]>`，呼叫合法，返回型別卻只能是所有可能欄位值的聯合型別。單獨用一個型別參數列示本次選中的列，才能讓返回型別隨實參變窄。空陣列會返回空結果。如果行型別中的欄位是可選的，該列的元素型別也會保留 `undefined`。

## 什麼地方值得用泛型？

- **輸入和輸出需要保持關聯。** 例如框架的列表讀取、佇列的入隊出隊、分頁結構 `Page<Order>`。容器和包裹結構通用，內部元素型別保持具體。
- **函式體需要用到參與者的共同能力。** 例如根據 `id` 取資料，可用 `T extends { id: string }` 保證讀得到字串 ID。約束只寫實現真正使用的欄位，讓呼叫方仍可傳帶有額外資訊的物件。
- **外部資料要在執行時校驗。** `fetchJson<Order>()` 裡的 `Order` 在編譯後會被擦除，伺服器返回的 JSON 可能缺欄位或型別不符。先按 `unknown` 接收並校驗，再返回具體型別。泛型可以複用「讀取並用呼叫方提供的校驗函式解析」的流程。

寫簽名時，可以檢查每個型別引數是否確實把輸入、輸出或其他引數聯絡起來。僅僅給一個值換個型別名字時，直接宣告它需要的型別通常更易讀。

## 參考資料

- 國內：[阮一峰《TypeScript 教程》：泛型](https://wangdoc.com/typescript/generics)：對照用型別引數保留輸入和輸出關係，並核對型別推導與顯式傳參。
- 國內：[xcatliu《TypeScript 入門教程》：泛型](https://ts.xcatliu.com/advanced/generics.html)：核對函式、介面及型別約束的用法，說明覆用同一邏輯時如何限定所需能力。
- 國內：[PlumePHP《TypeScript 程式設計入門》：泛型約束](https://www.plumephp.com/ts-intro-08-1-generic-constraints/)：對照 `keyof` 和索引訪問組合，以及型別引數之間的依賴。
- 國內：[騰訊雲開發者社群：全面解析 TypeScript 泛型](https://developer.cloud.tencent.com/article/2434591)：參考物件形狀約束與 `T[P]` 屬性取值型別，靜態檢查與型別擦除以官方手冊為準。
- 國外：[TypeScript Handbook：More on Functions](https://www.typescriptlang.org/docs/handbook/2/functions.html#generic-functions)：核對呼叫推導、約束和兩個型別位置之間的聯絡。
- 國外：[Dan Vanderkam：The Golden Rule of Generics](https://effectivetypescript.com/2020/08/12/generics-golden-rule/)：核對只在返回位置出現的型別引數為何可能是未經檢查的斷言。

---

## [Q-2106] Vue 資料雙向繫結和頁面響應更新的底層原理是什麼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2106
- **考點聚焦**：依賴追蹤與狀態更新排程。Vue依賴追蹤讀狀態、寫入觸發更新，排程批次渲染，v-model是值與更新事件協約，版本實現分開。

## 核心回答

以 `Vue 3` 為例，**響應式讓資料變化能更新頁面，`v-model` 約定介面怎樣把新值寫回狀態。** 元件渲染時會登記自己讀過的響應式屬性。屬性變化時，框架通知依賴它的元件，把更新任務排進佇列，隨後批次重渲染並更新實際變動的 DOM。自定義輸入元件用 `modelValue` 接收當前值。使用者輸入後，子元件發出 `update:modelValue`，由父元件寫回它管理的狀態。

## 從讀狀態到更新頁面，經過哪些步驟？

1. **讀取時收集依賴。** 假設父元件渲染時訪問 `state.query`，`reactive()` 建立的 `Proxy` 在攔截讀取時，把這次元件渲染的響應式副作用（`effect`）和 `query` 關聯起來。普通屬性讀取按物件和屬性鍵記錄，所以另一個渲染中從未讀過的 `state.unread` 變化，通常不會觸發這個元件更新。
2. **寫入時通知並排隊。** `state.query` 變更後，響應式系統找到這個屬性的訂閱者。元件的排程器將它的更新任務入隊，同一次待重新整理的佇列裡，相同元件任務會去重。
3. **批次重渲染並提交 DOM。** 佇列重新整理時，元件用最新狀態生成新的渲染結果，執行時再把差異應用到 DOM。比如同步先把 query 改成「甲」，再改成「乙」，JavaScript 此刻已能讀到「乙」，旁邊的預覽仍可能顯示舊值。此時 `await nextTick()` 後讀取預覽，會看到這次重新整理提交的「乙」。

## 使用者輸入怎樣走回這條鏈路？

父元件的 `<SearchInput v-model="state.query" />` 可以按下面的等價關係理解。

```vue
<SearchInput :model-value="state.query" @update:model-value="state.query = $event" />
```

子元件把 `modelValue` 用作輸入框的值，從原生輸入事件獲取新文字，再發出 `update:modelValue`。父元件監聽事件並寫入 `state.query`，這次寫入就走上面的依賴通知、排隊和重渲染。父元件主動清空搜尋詞時，也會把新值隨 `prop` 傳回輸入框。普通文字框上的 `v-model` 則由 Vue 的表單指令同步 DOM 的 `value`，並監聽相應的原生事件。

`Vue 2` 的物件響應式主要用 `Object.defineProperty` 給已有屬性加 getter/setter，元件 `v-model` 預設用 `value` 和 `input`。`Vue 3` 的物件用 `Proxy`，`ref` 的 `.value` 透過 getter/setter 跟蹤。在 `Vue 3.4+`，子元件可以用 `defineModel()` 表達同一個值和更新事件約定。

## 參考資料

- 國內：[木燃不歇：Vue 3 響應式總結](https://www.cnblogs.com/is-DW/p/18706129)：採用元件渲染讀取屬性時建立依賴，以及按物件和屬性鍵追蹤的講解。
- 國內：[zhangdi：排程器 scheduler](https://zdzhangdi.cn/article/vue3-scheduler)：參考元件更新任務的入隊去重和批次重新整理的時序。
- 國內：[前端歐陽：在原生 input 上使用 v-model，和元件上使用有什麼區別？](https://cloud.tencent.com/developer/article/2411955)：核對普通文字輸入與元件的編譯路徑及執行時事件來源。
- 國內：[馮雅秋等：老年期痴呆評估系統的設計與實現](https://computing.hit.edu.cn/_upload/article/files/af/64/bae5b67d4d0eba4f36b1ad0efe75/e2ad56d6-c3d0-4fc8-a1b2-7584ac69dfda.pdf#page=4)：參考 §2.1.2 中輸入元件收到模型值和把介面變更回傳的實際需求。
- 國外：[Vue.js：Reactivity in Depth](https://vuejs.org/guide/extras/reactivity-in-depth.html)：核對物件代理、ref getter/setter 和元件渲染副作用的關係。
- 國外：[Vue.js：Component v-model](https://vuejs.org/guide/components/v-model.html)：核對 prop 與更新事件的展開方式和 Vue 3.4 新增的 defineModel 宏。
- 國外：[Vue.js：Vue 3 Migration Guide，v-model](https://v3-migration.vuejs.org/breaking-changes/v-model.html)：核對 Vue 2、Vue 3 自定義元件的預設值屬性與事件。

---

## [Q-1343] 如何從發現前端效能問題到完成最佳化？

- **難度**：進階 ｜ **題型**：專案深挖 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1343
- **考點聚焦**：效能記錄與同環境複測。復現並錄效能，分網路/指令碼/佈局繪製，改最大瓶頸後同裝置負載比較互動延遲與幀率。

## 核心回答

**先把「感覺慢」變成可復現的使用者操作，再根據記錄找耗時最大的階段，改完用同一條件複測。** 先明確是頁面主要內容出來晚、點選後很久才有反饋，還是滾動掉幀。首屏可以看最大內容繪製（LCP），點選或鍵盤輸入可以看互動到下一次繪製（INP）及具體慢互動，滾動則直接看幀耗時和掉幀。

復現時固定頁面、操作、資料量、裝置和網路，錄製瀏覽器的請求與主執行緒活動，先區分資源沒回來、指令碼執行慢，還是樣式計算、佈局和繪製費時。根據證據改對應環節。複測主要指標，同時確認頁面功能、互動狀態和別的關鍵路徑都符合預期。上線再按相同頁面和裝置分組看真實使用者資料。

## 錄下來後先看什麼

| 記錄裡的現象                                     | 根據證據選擇的改動                                                                                                                                |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| 首屏關鍵圖片或資料來得晚                         | 在 Network 瀑布圖看請求什麼時候發出，分辨是序列依賴、服務端響應還是傳輸。若關鍵圖被非關鍵資源擠在後面，就調整載入順序，驗證關鍵內容是否更早繪製。 |
| 點選後事件處理遲遲沒有開始，或回撥佔用主執行緒太久 | 在 Performance 的互動軌道和主執行緒看等待、處理和呈現各段，用呼叫棧找出阻塞工作。若重複計算佔大頭，就減少重複工作或調整執行時機。                   |
| 事件很快執行完，但佈局、繪製和幀耗時高           | 對照渲染範圍、DOM 節點和樣式變化。若大列表一次渲染全部行，可以考慮分頁或虛擬滾動，讓瀏覽器只繪製有限範圍。                                        |

## 用長表格說明一次完整過程

以訂單列表篩選為例。復現時保留同一份大量訂單的資料，用同一臺裝置分別記錄篩選和隨後滾動。若記錄顯示資料已經到達、篩選回撥本身也很快，但結果更新後掛載了大量行，接著出現長時間佈局和掉幀，就把最佳化重點放在渲染範圍。採用虛擬滾動時，只渲染可見區域和少量緩衝行，同時保留原有的篩選、勾選和鍵盤操作。

改完在相同資料量、視口、裝置和快取條件下重複上述操作。對比篩選點選到下一次繪製耗時、主執行緒里布局耗時和滾動長幀的數量。再確認滾動到列表底部、切換篩選、保留選中行和鍵盤焦點都正常。頁面級 INP 可以幫助確認線上互動變化。滾動主要用幀記錄判斷，避免用一次點選的耗時代表整段滾動體驗。

## 參考資料

- 國內：[阿里雲 ESA：網頁效能監測](https://help.aliyun.com/zh/edge-security-acceleration/esa/user-guide/page-monitoring)：參考真實使用者監測中的 LCP、INP 與裝置劃分，解釋怎樣確認慢發生在哪類頁面和裝置上。
- 國內：[神說要有光zxg：Performance 效能分析案例](https://cloud.tencent.com/developer/article/1926956)：採用錄製主執行緒並沿呼叫棧定位耗時函式的步驟。
- 國內：[美團技術團隊：網頁首幀最佳化實踐](https://tech.meituan.com/2018/11/15/first-contentful-paint-practice.html)：參考資源返回、指令碼解析與首屏繪製的時間順序，說明負載應按關鍵路徑定位。
- 國內：[Ant Design：虛擬表格來了](https://ant.design/docs/blog/virtual-table-cn/?locale=zh-CN)：參考虛擬滾動與表格功能的相容問題，確定縮小渲染範圍之後還需驗證哪些互動。
- 國外：[Chrome DevTools：Performance 功能參考](https://developer.chrome.com/docs/devtools/performance/reference)：核對網路、主執行緒、互動和幀軌道的用途。
- 國外：[web.dev：Optimize Interaction to Next Paint](https://web.dev/articles/optimize-inp)：參考真實使用者發現與本地復現的銜接，以及輸入等待、事件處理、呈現延遲三段的歸因。

---

## [Q-13897] TypeScript 中 any 與 unknown 有什麼區別？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-13897
- **考點聚焦**：型別檢查與安全收窄。比較賦值、屬性訪問和函式呼叫的限制，用輸入校驗與型別收窄說明未知值怎樣安全參與後續操作。

## 核心回答

`any` 和 `unknown` 都可以接收任意型別的值。差別在**拿到值以後能做什麼**。`any` 允許直接讀屬性、呼叫方法或賦給具體型別，錯誤可能留到執行時。`unknown` 會保留檢查，通常先用 `typeof`、`instanceof` 或結構校驗把值縮小到具體型別，再使用它。

例如介面返回值還沒檢查時，可以先記為 `unknown`，在入口校驗欄位後返回明確的業務型別。`any` 可用於難以一次遷完的舊程式碼，把它限定在過渡適配層內，再逐步補型別。

## 同一份 JSON 怎樣暴露差別？

```ts
function uncheckedSku(text: string): string {
  const input: any = JSON.parse(text);
  return input.sku.trim();
}

function readSku(text: string): string | undefined {
  const input: unknown = JSON.parse(text);
  if (
    typeof input === "object" &&
    input !== null &&
    "sku" in input &&
    typeof input.sku === "string"
  ) {
    return input.sku.trim();
  }
  return undefined;
}
```

拿到 `{"sku":" A12 "}` 時，兩種實現都返回 `"A12"`。拿到 `{"sku":42}` 時，第一種在執行時丟擲 `TypeError`，第二種返回 `undefined`。第二種對缺欄位、`null` 或其他合法 JSON 標量也返回 `undefined`。如果輸入本身不是合法 JSON，兩種都可能在 `JSON.parse` 丟擲 `SyntaxError`。真實入口可按約定把語法錯誤和欄位錯誤分別返回。

第二種依賴 TypeScript 4.9 起支援的屬性存在性收窄。`"sku" in input` 檢查屬性可訪問，讀取後仍要檢查值是否為字串。示例只處理 JSON 物件中的一個欄位，欄位較多時可以統一校驗，再構造業務物件。

## 常見追問

- **能否直接賦給 string？** 按靜態型別 `unknown` 直接賦值會報錯。使用 `any` 或 `as string` 可以透過編譯，但二者都沒有新增執行時校驗。安全做法是從分支條件獲得字串型別。
- **開啟 strict 是否會禁用 any？** `noImplicitAny` 會報告一些被隱式推斷為 `any` 的位置。它允許顯式標註 `any`，來自現有庫宣告的 `any` 也能繼續流入。限制顯式標註和不安全使用，需要對應的程式碼規範或型別感知規則。

## 參考資料

- 國內：[網道 TypeScript 教程：any、unknown 和 never](https://wangdoc.com/typescript/any)：核對接受任意值、向外賦值及使用前縮小的差別。
- 國內：[Semlinker：了不起的 TypeScript 入門教程](https://developer.cloud.tencent.cn/article/1641493)：參考任意屬性訪問、呼叫與轉換的編譯檢查對照。
- 國內：[淘寶店鋪 TypeScript 研發規約落地實踐](https://developer.cloud.tencent.com/article/1961606)：參考遺留專案中限制 `any` 擴散的背景與取捨。
- 國內：[TNotes TypeScript：unknown 型別](https://tnotesjs.github.io/TNotes.typescript/notes/15)：參考從未知值縮小到字串或數字的例子。
- 國外：[TypeScript 3.0：New unknown top type](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-3-0.html#new-unknown-top-type)：核對 `unknown` 的賦值及屬性、呼叫約束。
- 國外：[typescript-eslint：no-explicit-any](https://typescript-eslint.io/rules/no-explicit-any/)：核對顯式標註和 `noImplicitAny` 的不同作用範圍。
- 國外：[Google TypeScript Style Guide：any Type](https://google.github.io/styleguide/tsguide.html#any)：參考邊界值優先宣告 `unknown`，並將型別檢查留在實際消費點。

---

## [Q-3344] 什麼是閉包？

- **難度**：基礎 ｜ **題型**：概念解釋 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3344
- **考點聚焦**：詞法環境保留與變數捕獲。閉包是函式與其可訪問的詞法環境一起被保留，即使外層呼叫已結束仍可讀變數；可用於封裝計數，也需避免意外長期持有大物件。

## 核心回答

**閉包是函式和它能夠訪問的詞法環境。** 用 JavaScript 舉例，函式中的識別符號按函式定義的位置向外查詢。內層函式如果引用了外層變數，即使外層函式已經返回，之後呼叫內層函式仍能讀取或修改那個變數。常見用途是儲存回撥需要的狀態，或者封裝外部只能透過特定方法讀寫的資料。

## 用計數器看外層變數如何保留

```javascript
function createCounter(initial = 0) {
  let count = initial;

  return {
    increment() {
      count += 1;
      return count;
    },
    getCount() {
      return count;
    }
  };
}

const first = createCounter();
const second = createCounter(10);

console.log(first.increment(), first.increment()); // 1 2
console.log(first.getCount(), second.getCount()); // 2 10
console.log(second.increment(), first.getCount()); // 11 2
```

同一次建立的兩個方法訪問同一個 `count` 繫結，所以一個方法更新後，另一個方法會讀到變化。再次呼叫工廠函式會建立新的繫結，兩組狀態彼此獨立。類似地，防抖函式可以用閉包儲存當前定時器編號，每次觸發都能取消前一次還沒執行的呼叫。

## 為什麼迴圈裡有時會讀到同一個值？

```javascript
const shared = [];
const perIteration = [];

for (var i = 0; i < 3; i += 1) {
  shared.push(() => i);
}

for (let j = 0; j < 3; j += 1) {
  perIteration.push(() => j);
}

console.log(shared.map((read) => read())); // [3, 3, 3]
console.log(perIteration.map((read) => read())); // [0, 1, 2]
```

第一組回撥讀取同一個 `i`，執行時迴圈已結束，`i` 的當前值是 3。第二組在 `for (let …)` 的每一輪使用各自的繫結，回撥會讀到各輪的 0、1、2。這裡的區別可以在同步程式碼中復現。

## 什麼時候需要注意記憶體佔用？

回撥被長壽命物件持有時，它引用的資料也可能繼續可達。例如頁面註冊的監聽器引用一份大報表，頁面解除安裝時應解除已用完的監聽器。是否需要清理，取決於誰還持有回撥、它引用了什麼，以及這些資料是否還要使用。

## 參考資料

- 國內：[阮一峰：網道 JavaScript 教程·函式](https://wangdoc.com/javascript/types/function#闭包)：參考閉包一節的詞法查詢和計數器示例，核對變數能在多次呼叫之間保留狀態。
- 國內：[廖雪峰：閉包](https://liaoxuefeng.com/books/javascript/function/closure/index.html)：參考函式返回後再次呼叫及迴圈繫結示例，核對回撥讀取的是執行時的繫結值。
- 國內：[冴羽：JavaScript 深入之閉包](https://github.com/mqyqingfeng/Blog/issues/9)：參考自由變數與作用域鏈的說明，核對閉包查詢外部變數依據函式定義位置。
- 國內：[騰訊雲開發者社群：深入理解 JavaScript 閉包之閉包的使用場景](https://developer.cloud.tencent.com/article/1673151)：參考外部方法讀寫函式內變數的方式，說明閉包如何把內部狀態封裝起來。
- 國外：[MDN：Closures](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures)：核對函式工廠的獨立作用域、同一環境中的多個方法及活躍回撥的記憶體成本。
- 國外：[ECMAScript 規範：CreatePerIterationEnvironment](https://tc39.es/ecma262/multipage/ecmascript-language-statements-and-declarations.html#sec-createperiterationenvironment)：核對 `for (let …)` 每輪建立獨立詞法繫結的語義。

---

## [Q-17994] 圖片懶載入是什麼，如何實現並處理載入時機？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-17994
- **考點聚焦**：可見區域與資源觸發。根據視口或業務條件延遲請求，保留佔位尺寸，處理滾動、失敗和首屏重要圖片。

## 核心回答

**圖片懶載入是把暫時看不到的圖片請求推遲到快要用到時。** 商品詳情頁的首屏主圖直接載入，下方評價圖可以給 `<img>` 加 `loading="lazy"`。瀏覽器決定圖片離視口多遠時開始載入，距離會隨瀏覽器和環境變化。首屏可能成為最大內容繪製（LCP）的圖片應儘早讓瀏覽器發現。

```html
<img src="/reviews/photo.jpg" loading="lazy" width="320" height="240" alt="买家上传的实物照片" />
```

## 需要控制提前量時怎麼寫？

如果圖片在一個可單獨滾動的盒子裡，而且希望在接近盒子底部時提前發請求，可以用 `IntersectionObserver`。先把真實地址放進 `data-src`，用容器或 CSS 為圖片留出固定尺寸或寬高比，再觀察它與滾動盒子的交叉情況。

```js
const root = document.querySelector("#reviews");
const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const image = entry.target;
      image.src = image.dataset.src;
      observer.unobserve(image);
    }
  },
  { root, rootMargin: "0px 0px 120px 0px" }
);

for (const image of root.querySelectorAll("img[data-src]")) {
  observer.observe(image);
}
```

這裡的 `120px` 擴充套件了滾動盒子下方的觀察範圍，是可調整的提前量。快速滾動、網速慢時可以適當增大，首屏發出的非關鍵請求過多時可以收小。動態追加圖片時登記新的元素，元件銷燬時呼叫 `disconnect()`。載入失敗可保留同尺寸佔位，換一次兜底圖或提供重試入口。

驗證時可以在關閉快取後看網路面板，確認首屏主圖及時發起、遠處圖片延後、滑近時開始請求，同時核對圖片載入前後位置有沒有跳動。萬張圖片的列表還要處理資料分頁或虛擬列表，降低初始 DOM 數量。圖片懶載入本身減少的是提前發出的圖片請求。

## 參考資料

- 國內：[阮一峰：IntersectionObserver API 使用教程](https://www.ruanyifeng.com/blog/2016/11/intersectionobserver_api.html)：參考觀察根容器、擴充套件交叉範圍和解除觀察的例子。
- 國內：[HZFEStudio：多圖站點效能最佳化](https://developer.cloud.tencent.com/article/1884847?from=15425&frompage=seopage)：參考原生屬性、觀察器、滾動監聽三種實現及佔位策略。
- 國內：[美團技術團隊：重塑站外體驗 · 大眾點評 M 站基於 Qwik.js 的重構實踐](https://tech.meituan.com/2026/03/13/Qwik-practice-in-dianping.html)：參考頭圖儘早載入與非首屏圖片延後請求的實際取捨。
- 國內：[WecTeam：京喜首頁（微信購物入口）跨端開發與最佳化實踐](https://developer.cloud.tencent.com/article/1554190)：參考電商長列表中圖片的按需載入，以及列表節點規模要另外控制。
- 國外：[WHATWG：HTML · Lazy loading attributes](https://html.spec.whatwg.org/multipage/urls-and-fetching.html#lazy-loading-attributes)：核對原生懶載入狀態的含義和瀏覽器確定距離的條件。
- 國外：[MDN：Intersection Observer API](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API)：核對容器作為觀察根、rootMargin 和交叉狀態的行為。
- 國外：[web.dev：Browser-level image lazy loading for the web](https://web.dev/articles/browser-level-image-lazy-loading)：核對圖片寬高預留、首屏 LCP 圖和延後請求的關係。

---

## [Q-10662] 如何最佳化 Web 頁面的首屏展示速度？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-10662
- **考點聚焦**：關鍵資源與首屏渲染。先測首屏等待發生在哪一階段，再圍繞文件響應、關鍵資源、指令碼執行和渲染路徑減少使用者看到內容前的工作量。

## 核心回答

**先找使用者正在等的主內容，再按瀑布圖定位它在哪段變慢。** 用真實訪問資料按頁面、裝置和網路切分，觀察 LCP（最大內容繪製）的第 75 百分位，再用 Chrome 的 Performance 和 Network 在相似條件下復現。文件響應慢就看服務端和網路，關鍵資源發現晚就縮短依賴鏈，下載慢就減少傳輸量，資源到了還畫不出來就查 CSS、字型和主執行緒。一次驗證一條因果鏈，看主內容是否真的提前可見。

## 一張首屏主圖要等多久？

假設 LCP 元素是一張首頁主圖。沿導航開始、HTML 首位元組、圖片請求開始、圖片下載完成、圖片繪製這幾個時間點拆開看。

| 慢在哪段             | 先確認什麼                                       | 可以怎麼改                                                   |
| -------------------- | ------------------------------------------------ | ------------------------------------------------------------ |
| 等 HTML 首位元組       | 區分重定向、連線建立、CDN 未命中和源站計算       | 去除跳轉，按內容的快取條件用邊緣快取，縮短源站取數和模板生成 |
| 首位元組到圖片請求     | 看請求是否依賴 JS 執行、樣式解析或後續介面才出現 | 在初始 HTML 宣告關鍵圖片，必要時為間接發現的資源做精確預載入 |
| 圖片傳輸             | 核對響應大小、候選尺寸、裝置網路和同時間競爭請求 | 用響應式尺寸和適合內容的壓縮格式，把首屏外競爭資源推遲       |
| 圖片已下載但尚未繪製 | 查阻塞渲染的樣式、DOM 插入時機、字型和長任務     | 讓首屏內容儘早進入文件，先交付關鍵樣式，推遲非關鍵指令碼       |

關鍵圖片適合直接寫在 HTML 中，必要時為少數關鍵圖片提供 `fetchpriority="high"`。首屏圖片已經有明確的優先順序時，繼續給其他請求加同樣標記會帶來競爭。圖片尺寸和比例可用於提前佔位。若 LCP 是標題且不需要額外資源，優先找伺服器、字型和渲染阻塞，圖片壓縮很可能改變不了標題出現的時間。

## 怎樣證明改對了？

用相同視口、網路和快取狀態做前後對照。本機用 Chrome 測了兩個頁面，使用同一張主圖、相同的服務端圖片響應延時。一個等配置指令碼再插入圖片，另一個在初始 HTML 宣告圖片。兩邊圖片下載都約 96 ms，圖片請求從第 465 ms 提前到第 108 ms，LCP 從 572 ms 到 240 ms。這組實驗只驗證提前發現資源的效果。如果請求提前後繪製仍晚，就要回到 Performance 檢視渲染阻塞。上線觀察同類真實使用者的 LCP 分佈，並檢視 CLS 和 INP，防止提前展示帶來了佈局跳動或互動變慢。

## 參考資料

- 國內：[美團技術團隊 · 美團效能分析框架和效能監控平臺](https://tech.meituan.com/2014/10/29/performance-framework-and-platform.html)：參考用秒級瀑布把文件、關鍵 CSS、圖片與其他指令碼分開。
- 國內：[騰訊雲 · 如何根據效能資料最佳化應用](https://cloud.tencent.com/document/product/248/87246)：參考資源載入耗時下降和首屏耗時下降幅度不同的實際對照。
- 國內：[火山引擎 · 如何計算 LCP 指標](https://docs.volcengine.com/docs/apmplus/how-to-calculate-the-lcp-metric?lang=zh)：核對視口內候選、分階段繪製和按頁面追蹤。
- 國內：[位元組前端監控團隊 · SDK 體積與效能最佳化實踐](https://juejin.cn/post/7158707413858648077)：參考同條件空白組和實驗組，以及定位首屏前主執行緒開銷的辦法。
- 國外：[web.dev · Optimize Largest Contentful Paint](https://web.dev/articles/optimize-lcp)：核對四段拆分，以及下載提前但渲染時間未變的反例。
- 國外：[MDN · Critical rendering path](https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Critical_rendering_path)：核對 HTML、樣式、佈局和繪製的依賴關係。

---

## [Q-12345] Flex 與 Grid 佈局分別適合哪些場景，如何選擇？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-12345
- **考點聚焦**：一維與二維佈局約束。結合排列方向、行列對齊和內容尺寸說明兩類模型的特點，用實際佈局解釋選擇。

## 核心回答

**沿一條軸排列並分配空間，用 Flexbox。多行需要共享列寬，或者元素要跨行跨列，用 Grid。** 比如工具欄是一組沿主軸排列的按鈕，標籤換行後每行可以獨立填滿，用 Flex 很順手。商品卡片要上下對齊，同一列在每行都有相同的起點和寬度，交給 Grid 管理列軌道更直接。

Flex 和 Grid 可以在不同層組合。外層用 Grid 排卡片，卡片內部用縱向 Flex 排標題、說明和按鈕，按鈕組再橫向排列。先確定哪一層負責對齊，父容器只控制它的直接子項。

## 都可以換行，效果為什麼不同？

四張卡片的最小列寬設成約 180px，間隔是 12px。下面兩種容器放入相同的四個直接子項即可對照。

```css
.flex-cards {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.flex-cards > * {
  flex: 1 1 180px;
  min-inline-size: 0;
}

.grid-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
  gap: 12px;
}
```

在 Chrome 的空白樣例中，容器寬 620px 時，兩種佈局的首行各有三張卡片，每張約 198.7px。Flex 的第四張獨佔一行並伸到 620px。Grid 的第四張佔第二行的第一列，仍約 198.7px，因為首行已經用到三列，這些列要由所有行共享。容器變成 390px 時，兩種寫法都排成兩列。縮到 136px 時，兩種寫法都能排成一列，空卡片的寬度仍為 136px。

這段 Flex 的 180px 是彈性基準，在窄容器可能被壓縮。Grid 中的 `min(100%, 180px)` 則允許單列在容器本身比 180px 窄時縮到容器寬度。卡片有長連結等不可斷內容時，仍要依據設計處理斷行或溢位。

## 如何決定最後一行的效果？

- **讓剩下的專案吃滿各自行的空間。** 例如響應式篩選欄，使用帶伸展的 Flex。
- **保留一列的寬度。** 例如最後一個商品需要與首行卡片對齊，使用 Grid 的共享列軌道。
- **從頭到尾只有一兩項。** Grid 的 `auto-fit` 會摺疊完全未使用的列，剩餘列可以隨 `1fr` 變寬。如果設計希望預留空列，用 `auto-fill`。
- **需要改變視覺位置。** Grid 可以顯式指定佔位，Flex 也可用 `order` 改視覺順序。互動控制元件仍要保持自然的 DOM 順序，分別檢查視覺位置、閱讀順序與鍵盤焦點。

## 參考資料

- 國內：[佈局實驗室：Flexbox 與 Grid](https://wangling1206.github.io/layout-lab-course/chapters/flexgrid.html)：參考比較同一組卡片的末行，並核對空軌道摺疊。
- 國內：[Coding 101：CSS 佈局](https://coding101.linsama.com/docs/frontend/css/layout/)：參考在佈局需求中區分共享列軌道、單行分配和視覺順序。
- 國內：[騰訊雲開發者社群：Flex 和 Grid 詳細使用指南](https://developer.cloud.tencent.com/article/2639396?from=15425&frompage=seopage)：參考卡片外層網格與內部操作區彈性佈局的組合。
- 國內：[程式設計獅：CSS grid 與 flex 怎麼選](https://www.w3cschool.cn/article/74598275.html?headopt=&nocache=0&pf=&tpl=)：參考導航條和規整卡片區對齊要求的不同。
- 國外：[W3C：CSS Flexible Box Layout Module Level 1](https://www.w3.org/TR/css-flexbox-1/#flex-lines)：核對換行後各 Flex 行分別分配可用空間。
- 國外：[W3C：CSS Grid Layout Module Level 2](https://www.w3.org/TR/css-grid-2/#auto-repeat)：核對重複軌道與 `auto-fit` 的空軌道摺疊。
- 國外：[MDN：Grid 與其他佈局方法之間的關係](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout/Relationship_with_other_layout_methods)：對照同一組元素換行後的 Flex 和 Grid 行為。

---

## [Q-28724] 什麼是防抖和節流，常在何種前端場景使用？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-28724
- **考點聚焦**：比較觸發規則、實現和互動場景。

## 核心回答

**防抖等連續事件安靜下來再做，節流讓連續事件發生時仍能定期響應。** 以後緣防抖為例，每次觸發都重新計時，停滿一段時間後只執行最後一次，適合輸入停下來才查詢聯想詞。以前緣節流為例，首次觸發立即執行，之後至少隔一段時間才允許再次執行，適合滾動過程中定期更新進度或讀取位置。

## 同一組觸發，結果有什麼區別？

假設間隔設為 100 ms，操作分別在 0、30、60、120 ms 時發生。以理想計時看，後緣防抖每次都重新計時，最終只在 220 ms 執行一次，使用 120 ms 那次的引數。前緣節流在 0 和 120 ms 執行，30 和 60 ms 的觸發被跳過。節流到了下一個可執行時間後，也要有新事件才會執行。

| 場景                     | 選擇     | 觸發要求                   |
| ------------------------ | -------- | -------------------------- |
| 輸入關鍵詞查詢建議       | 後緣防抖 | 停一下再發，取最後的關鍵詞 |
| 滾動中更新閱讀進度       | 節流     | 連續滾動時仍間隔更新       |
| 使用者拖動後才重算最終佈局 | 後緣防抖 | 等拖動結束後計算一次       |

防抖和節流都可以提供前緣、後緣等選項。比如滾動後還要同步最終位置，就要在選用的節流實現裡保留後緣呼叫，或者另行處理滾動結束。

## JavaScript 實現

以下實現分別保留後緣防抖和前緣節流，`wait` 為非負的毫秒數。

```javascript
function debounceTrailing(fn, wait) {
  let timer;

  function wrapped(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      fn.apply(this, args);
    }, wait);
  }

  wrapped.cancel = function () {
    clearTimeout(timer);
    timer = undefined;
  };

  return wrapped;
}

function throttleLeading(fn, wait) {
  let nextAllowedTime = -Infinity;

  return function (...args) {
    const now = performance.now();
    if (now < nextAllowedTime) return;

    nextAllowedTime = now + wait;
    fn.apply(this, args);
  };
}
```

兩個包裝函式都透傳呼叫時的 `this` 和引數。防抖可以在元件解除安裝時呼叫 `cancel()` 清掉待執行任務。對於已經發出的搜尋請求，舊響應晚到時仍需用請求標識校驗或取消請求，防止覆蓋新結果。

## 參考資料

- 國內：[冴羽：JavaScript 專題之跟著 Underscore 學防抖](https://github.com/mqyqingfeng/Blog/issues/22)：核對重複觸發時調整定時器，以及包裝函式傳參與取消待執行呼叫。
- 國內：[冴羽：JavaScript 專題之跟著 Underscore 學節流](https://github.com/mqyqingfeng/Blog/issues/26)：參考時間戳實現和前緣、後緣配置，核對只保留前緣時的行為。
- 國內：[騰訊雲開發者社群：JS 實用技巧·函式防抖與節流](https://developer.cloud.tencent.com/article/2163970)：參考文字輸入與滾動事件的差別，說明什麼時候要等停頓，什麼時候要持續反饋。
- 國內：[阿里雲開發者社群：用吃巧克力來理解防抖和節流](https://developer.aliyun.com/article/1140249)：參考以固定呼叫序列觀察擱置執行和間隔放行，採用自寫時間線。
- 國外：[MDN：Debounce](https://developer.mozilla.org/en-US/docs/Glossary/Debounce)：核對將相鄰呼叫合成一批、後緣使用最後一次觸發的規則。
- 國外：[MDN：Throttle](https://developer.mozilla.org/en-US/docs/Glossary/Throttle)：核對有限頻率和滾動場景中的前緣、後緣選擇。

---

## [Q-9556] Vue nextTick 有什麼作用，如何與非同步 DOM 更新配合？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-9556
- **考點聚焦**：狀態變更與 DOM 更新批次。解釋為何賦值後不能立刻讀取新 DOM，說明 nextTick 的等待邊界，並用測量或焦點操作驗證呼叫時機。

## 核心回答

**Vue 3 的 `nextTick()` 用來等這一批響應式變更更新到 DOM。** 例如按鈕點選後把 `v-if` 對應的開關設為 `true`，狀態賦值立刻生效，輸入框要等元件更新後才插入。需要呼叫 `focus()` 或讀取新節點尺寸時，我會先改狀態，再 `await nextTick()`，最後操作節點。

```vue
<script setup>
import { nextTick, ref } from "vue";

const visible = ref(false);
const searchField = ref(null);

async function openSearch() {
  visible.value = true;
  await nextTick();
  searchField.value?.focus();
}
</script>

<template>
  <button type="button" @click="openSearch">打开搜索</button>
  <input v-if="visible" ref="searchField" aria-label="搜索关键词" />
</template>
```

## 等待的是哪一段？

Vue 把元件更新放進排程佇列，同一段同步程式碼裡多次修改同一個元件依賴的狀態，可以合併成一次渲染更新。在 Vue 3.5 的原始碼裡，排程器透過 Promise 微任務重新整理佇列。狀態已觸發重新整理時，`nextTick()` 等待當前的重新整理 Promise。排程器先處理這一輪元件更新以及對應的後置回撥，接著 `await` 後面的程式碼才繼續執行。

若要在每次某項狀態變動時讀取**所屬元件**更新後的 DOM，我會用 `watch(source, callback, { flush: 'post' })`。預設的 watcher 在所屬元件自身 DOM 更新前執行，讀到的可能還是舊結果。一次點選裡的順序操作，用事件處理函式里的 `await nextTick()` 就夠了。

在本地 Vue 3.5.45 和 Chrome 中，同步把計數從 0 連續設為 1、2，同時開啟條件渲染的輸入框。同步程式碼和預設 watcher 看到計數文字仍是 0，輸入框還未建立。後置 watcher 和 `await nextTick()` 後都看到 2 和新輸入框，隨後聚焦成功。

DOM 已提交時可以透過 `getBoundingClientRect()` 讀取當前佈局。瀏覽器何時繪製到螢幕、圖片何時載入、過渡何時完成，各有自己的時機。若尺寸取決於圖片資源，我會根據圖片的載入或解碼結果再量。若動作依賴過渡完成，就監聽對應的結束事件。

## 參考資料

- 國內：[LH_S：Vue3 nextTick 排程分析](https://segmentfault.com/a/1190000042414187)：參考由重新整理 Promise 關聯 `nextTick` 回撥的原始碼閱讀路線。
- 國內：[街角小林：一文看完 Vue3 的渲染過程](https://segmentfault.com/a/1190000043913192)：參考重新整理狀態與後置回撥的關係。
- 國內：[zhangdi：Vue 3 排程器 scheduler](https://zdzhangdi.cn/article/vue3-scheduler)：參考同步連改與預設、後置 watcher 的時點對照。
- 國內：[fruge365：解析 Vue3 的 nextTick 原理](https://developer.cloud.tencent.com/article/2601193)：參考顯示錶單再聚焦的用例和資源載入邊界。
- 國外：[Vue.js：Watchers](https://vuejs.org/guide/essentials/watchers.html#callback-flush-timing)：核對預設 watcher 與 `flush: 'post'` 對所屬元件 DOM 的先後。
- 國外：[Vue Core：3.5.45 Scheduler](https://raw.githubusercontent.com/vuejs/core/v3.5.45/packages/runtime-core/src/scheduler.ts)：核對當前重新整理 Promise 和重新整理後置回撥的具體實現。
- 國外：[WHATWG：HTML Event Loops](https://html.spec.whatwg.org/multipage/webappapis.html#event-loops)：核對瀏覽器渲染步驟和微任務處理的邊界。

---

## [Q-41081] 怎樣實現響應式佈局？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-41081
- **考點聚焦**：說明斷點、彈性網格與驗證。

## 核心回答

我會先做窄屏下能完整使用的一列布局，再讓內容隨可用空間增減列數。頁面主欄和側欄是否並排，用 `@media` 根據視口寬度判斷。可複用卡片內部是否橫排，用 `@container` 根據它所在容器的寬度判斷。一臺寬屏電腦上的側欄也可能很窄，需要保留窄版卡片的佈局。

## 先解決內容怎麼排，再決定在哪切換

移動端先設定 `width=device-width, initial-scale=1`，保留使用者縮放。頁面限制最大寬度，並用 Grid 或 Flex 讓卡片伸縮、換行。斷點由內容能否放下決定。例如四張卡片各至少需要 160 CSS 畫素，間距 16 畫素，四列就需要 688 畫素的可用內容寬度，計算視口斷點時還要把外側留白和側欄算進去。已有 24 柵格系統的話，窄屏每張卡佔 24 格，足夠寬時每張佔 6 格，也能實現一列到四列的變化。

卡片複用時，可以給它的外層宣告查詢容器，窄版作為基礎佈局。下面的卡片到容器寬 480 畫素才將資訊和操作按鈕排成兩列。

```css
.panel {
  container: panel / inline-size;
  min-inline-size: 0;
}

.card {
  display: grid;
  gap: 0.5rem;
  grid-template-columns: minmax(0, 1fr);
}

@container panel (min-width: 480px) {
  .card {
    grid-template-columns: minmax(0, 1fr) 8rem;
  }
}
```

圖片的顯示尺寸和下載尺寸也要分別考慮。用 `width`、`height` 預留正確比例，用 CSS 讓圖片隨容器寬度縮放，`srcset` 列出不同畫素寬度的資源，`sizes` 描述不同視口條件下圖片預計佔多寬。瀏覽器還會考慮畫素密度等因素。如果手機上要換成不同裁切的畫面，可以用 `picture` 按媒體條件切圖。

## 怎麼驗證修改保留了內容和操作

一個商品列表在本機 Chrome 中實測，320 CSS 畫素視口排一列，640 排三列，1280 排四列。同一個 1280 畫素視口下，主欄 952 畫素，卡片內兩列，側欄 280 畫素，卡片內一列。在 320 畫素視口下把裝置畫素比從 1 改為 2，頁面仍是一列，圖片候選從 320 畫素換成 640 畫素。

實際驗收還要拖動視窗越過斷點，檢查長標題和高倍率縮放時主體能重排、關鍵內容仍可讀，鍵盤焦點可見且順序與閱讀順序一致。寬表格確實需要橫向滾動時，可以讓它在自己的區域內滾動，周圍的正文和按鈕仍可隨容器重排。

## 參考資料

- 國內：[張鑫旭：介紹 2022 年最期待的 CSS container 容器查詢](https://www.zhangxinxu.com/wordpress/2022/09/css-container-rule/)：參考容器與視口尺寸的分工，以及命名容器和查詢內部元素的示例。
- 國內：[阮一峰：響應式影象教程](https://www.ruanyifeng.com/blog/2019/06/responsive-images.html)：參考寬度候選、預計顯示區域，以及不同構圖的資源選擇。
- 國內：[Ant Design：柵格 Grid](https://ant.design/components/grid-cn/)：參考 24 柵格按各響應區間設定列跨距的方法。
- 國內：[前端開發者學堂：移動端上的設計和適配](https://fedev.cn/mobile/mobile-design-and-adapter.html)：參考移動瀏覽器的視口和 CSS 畫素寬度設定。
- 國外：[MDN：CSS container queries](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Containment/Container_queries)：核對尺寸容器的宣告和按祖先容器為後代匹配樣式。
- 國外：[WHATWG：HTML Standard · Images](https://html.spec.whatwg.org/multipage/images.html)：核對瀏覽器按 `sizes`、畫素密度和資源候選選圖，以及 `picture` 的裁切場景。
- 國外：[W3C WAI：Understanding Success Criterion 1.4.10 Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)：核對 320 CSS 畫素下的資訊與功能保留，以及確有二維需求的內容例外。

---

## [Q-13874] JavaScript 的原型與原型鏈是什麼，屬性查詢怎樣進行？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-13874
- **考點聚焦**：物件原型與繼承查詢。沿物件自身及其原型說明屬性解析，區分建構函式的 prototype 與例項的原型關聯，並用示例驗證遮蔽和鏈的終點。

## 核心回答

**原型是物件可向上查詢屬性的另一個物件。** 普通物件的內部 `[[Prototype]]` 指向另一個物件或 `null`；沿著這個引用逐層向上就是原型鏈。讀取 `obj.key` 時，引擎先找 `obj` 自身，再找它的原型，命中第一處屬性即停止。一直找不到併到達 `null` 時，讀取結果為 `undefined`。

`Object.getPrototypeOf(obj)` 返回物件當前的直接原型。`Constructor.prototype` 是典型建構函式上的一個屬性。通常用 `new Constructor()` 構造例項時，這個屬性裡的物件會成為新例項的原型。已有例項保留原來的引用，所以之後把建構函式的 `prototype` 屬性換成新物件，已有例項的原型也不會隨之切換。

## 自有屬性值為 undefined，還會沿原型鏈查嗎？

不會。查詢過程中檢查的是屬性是否存在，而值可以是 `undefined`。例如一個主題配置可以共享預設字型，同時顯式覆蓋預設主題顏色。

```js
const defaults = {
  theme: "light",
  fontSize: 14,
  get label() {
    return this.name + "/" + this.fontSize;
  }
};

const settings = Object.create(defaults);
settings.name = "reader";
settings.theme = undefined;

console.log(settings.theme, Object.hasOwn(settings, "theme"));
// undefined true
console.log(settings.fontSize, Object.hasOwn(settings, "fontSize"), "fontSize" in settings);
// 14 false true
console.log(settings.label);
// reader/14

delete settings.theme;
console.log(settings.theme);
// light
```

`settings.theme` 最初命中自有屬性。刪除後再次讀取，就會沿鏈找到預設值。`Object.hasOwn` 只檢查物件自己，`in` 同時檢查原型鏈。繼承來的 `label` 是 getter，讀取時 `this` 仍是最初的接收者 `settings`，所以取到的是 `reader/14`。

字面量物件通常沿鏈到達 `Object.prototype`，其原型為 `null`。`Object.create(null)` 可以讓物件的直接原型就是 `null`，因此讀取缺失屬性時沒有下一層可查。

## 參考資料

- 國內：[阮一峰：物件的繼承](https://wangdoc.com/javascript/oop/prototype)：參考原型上的共享屬性與例項同名屬性優先的例子。
- 國內：[廖雪峰：建立物件](https://liaoxuefeng.com/books/javascript/oop/create-object/index.html)：參考陣列例項和普通函式沿不同原型路徑查詢的過程。
- 國內：[冴羽：JavaScript 深入之從原型到原型鏈](https://github.com/mqyqingfeng/Blog/issues/2)：參考構造器的 prototype 與例項原型之間的聯絡，以及刪除自有屬性後的查詢。
- 國內：[illegalCreed：原型鏈](https://illegalcreed.github.io/zh/base/language/javascript/js-objects-prototype/guide-line/prototype-chain)：參考內部原型引用、構造器的 prototype 屬性和 null 終點的區別。
- 國外：[ECMA-262：OrdinaryGet](https://tc39.es/ecma262/#sec-ordinaryget)：核對自有屬性描述符、向上查詢和呼叫 getter 時保留接收者的順序。
- 國外：[MDN：Object.hasOwn()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/hasOwn)：核對自有屬性值為 undefined 時的返回結果，以及與 in 的區別。

---

## [Q-14242] CSS 盒模型包含哪些部分，box-sizing 怎樣影響元素尺寸？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-14242
- **考點聚焦**：內容區與外部佔位。區分內容、內邊距、邊框和外邊距，用明確寬高比較 content-box 與 border-box 的計算結果。

## 核心回答

CSS 盒模型從裡到外是**內容、內邊距、邊框、外邊距**。內容區域放文字或圖片，內邊距 `padding` 留出內容和邊框之間的空間，`border` 包住前兩層，`margin` 在邊框外面，影響元素與周圍內容的距離。

`box-sizing` 決定寫下的 `width` 和 `height` 對應哪一層。預設值 `content-box` 對應內容盒，邊框盒要再加兩側的內邊距和邊框。選 `border-box` 時，指定尺寸包含這些內邊距和邊框，剩下的空間才是內容區。兩種取值的 `width` 和 `height` 都排除外邊距。

## 用一個固定寬高的卡片算一遍

給兩個普通塊元素相同的樣式，只有 `box-sizing` 取值不同。

```css
.card {
  width: 240px;
  height: 96px;
  padding: 12px;
  border: 3px solid;
  margin: 8px;
}
.content-size {
  box-sizing: content-box;
}
.border-size {
  box-sizing: border-box;
}
```

每個方向合計有 `2 × (12 + 3) = 30px` 的內邊距和邊框。

| 取值          | 內容盒寬 × 高 | 邊框盒寬 × 高 | 加左右外邊距後的水平佔位 |
| ------------- | ------------- | ------------- | ------------------------ |
| `content-box` | 240 × 96      | 270 × 126     | 286                      |
| `border-box`  | 210 × 66      | 240 × 96      | 256                      |

這些數值都以 CSS 畫素計。用 Chrome 檢查這兩個無變換的卡片，`getBoundingClientRect()` 測得的寬度是 270 和 240，測量範圍到邊框。若設計稿給的是卡片外輪廓寬度 240，我會用 `border-box`，調整內邊距時通常只改變可用的內容寬度。若只把這個卡片的 `width` 改成 20，內邊距和邊框本身已有 30，內容寬度會歸零，實際邊框盒仍寬 30。這個邊界在同一瀏覽器實驗裡也能復現。

排查兩個塊之間的空隙時還要看佈局。兩個普通文件流裡的相鄰塊，下外邊距 24，上外邊距 16，在沒有間隔且符合摺疊條件時實際相距 24。實際開發中我會先在開發者工具裡看盒模型的四層，再單獨量相鄰元素之間的距離。

## 參考資料

- 國內：[清華大學出版社：使用 CSS3 樣式表](https://www.tup.com.cn/upload/books/yz/110826-01.pdf#page=10)：核對獨立計算四層尺寸以及開發者工具讀數方法。
- 國內：[猿友：CSS 的兩種盒模型](https://www.w3cschool.cn/article/26426039.html)：核對固定寬高與雙側內邊距、邊框的演示。
- 國內：[啊理八八：CSS 盒模型以及 margin 負值、塌陷重疊](https://developer.aliyun.com/article/1353660)：核對切換取值和瀏覽器實測寬度的例子。
- 國內：[illegalCreed：盒模型與 box-sizing](https://illegalcreed.github.io/zh/base/language/css/css-box-sizing/guide-line/box-model)：核對內邊距與邊框對內容盒的擠佔，以及零寬時的下限。
- 國外：[CSS Working Group：CSS Box Model Level 3](https://drafts.csswg.org/css-box-3/#box-model)：核對從內容到外邊距的四層邊界。
- 國外：[CSS Working Group：CSS Box Sizing Level 3](https://drafts.csswg.org/css-sizing-3/#box-sizing)：核對兩種取值和內容尺寸下限為零。
- 國外：[CSS Working Group：CSSOM View](https://drafts.csswg.org/cssom-view/#dom-element-getboundingclientrect)：核對無變換單盒測量以邊框邊界為準。

---

## [Q-2607] 父子元件如何通訊？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2607
- **考點聚焦**：單向資料傳遞與變更上報。父元件透過props傳資料，子元件透過事件或回撥上報變化；需要多方共享的狀態提升到共同父級或專用狀態容器。

## 核心回答

**父元件透過 `props` 把資料傳給子元件，子元件把使用者的操作通知父元件，由持有狀態的父元件決定是否更新。** Vue 常用元件事件通知，React 常用父元件透過 `props` 傳入的回撥。父元件更新後，新的值再透過 `props` 傳下來。

比如頁面控制當前選中的標籤頁 `activeId`，子元件拿到它來渲染選中態。當使用者點選另一個標籤時，子元件把目標 ID 告訴父元件。父元件可以根據可用性決定是否切換，也可以在重置頁面時主動把值傳回初始標籤。

## Vue 3 怎麼寫？

父元件把 `activeId` 繫結成子元件屬性，並監聽子元件的 `select` 事件。

```vue
<TabBar :active-id="activeId" @select="selectTab" />
```

子元件可以在 `<script setup>` 中用 `defineProps({ activeId: Number })` 接收屬性，用 `const emit = defineEmits(['select'])` 宣告事件。點選第二個標籤時呼叫 `emit('select', 2)`，父元件的 `selectTab(2)` 就會收到請求。Vue 的元件自定義事件只通知直接監聽它的父元件，祖先需要經顯式轉發才能收到這個事件。

把 `props` 當作只讀輸入。傳入物件或陣列時，子元件在執行時可能改得到其內部成員，仍應透過事件讓父元件處理變更，讓修改的入口清楚可查。

## React 怎麼寫？

父元件透過 `props` 同時傳入當前值和回撥。子元件可以讀取 `activeId`，在使用者點選時呼叫 `onSelect(2)`。

```jsx
function TabBar({ activeId, onSelect }) {
  return (
    <button aria-pressed={activeId === 2} onClick={() => onSelect(2)}>
      标签 2
    </button>
  );
}

function Page() {
  const [activeId, setActiveId] = useState(1);
  return <TabBar activeId={activeId} onSelect={setActiveId} />;
}
```

當選中項由父元件控制時，子元件直接根據傳入值顯示。這樣父元件主動重置或拒絕切換時，顯示就能和父元件的狀態保持一致。多個子元件需要共享同一狀態時，可以把它放在共同父元件，再傳給每個使用它的子元件。

## 參考資料

- 國內：[芙妤：Vue3 元件通訊方式](https://www.cnblogs.com/wuhuang1313113/p/23237968)：參考父元件繫結屬性、子元件宣告事件和父元件監聽的最小寫法。
- 國內：[使用者12278826：Vue3 父子元件通訊全攻略](https://cloud.tencent.com/developer/article/2650447)：參考 Vue 3 的 props 宣告與自定義事件攜帶引數的示例。
- 國內：[程式設計獅：React 元件通訊到底怎麼寫](https://www.w3cschool.cn/article/85176975.html)：參考函式元件用回撥上報以及共同父級持有狀態的示例。
- 國內：[越陌度阡：資料是如何在 React 元件之間流動的](https://developer.cloud.tencent.com/article/1892158?from=15425&frompage=seopage)：參考父元件下發狀態和子元件在點選時呼叫傳入函式的過程。
- 國外：[Vue：Props](https://vuejs.org/guide/components/props.html#one-way-data-flow)：核對單向下傳及物件、陣列成員的可變邊界。
- 國外：[Vue：Component Events](https://vuejs.org/guide/components/events.html)：核對自定義事件、事件引數和元件事件不冒泡。
- 國外：[React：Sharing State Between Components](https://react.dev/learn/sharing-state-between-components)：核對受控元件、回撥與共享狀態的歸屬。

---

## [Q-10663] 前端出現記憶體洩漏時，你會如何排查？

- **難度**：進階 ｜ **題型**：故障排查 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-10663
- **考點聚焦**：存活物件與引用鏈。穩定復現頁面操作並比較堆快照，定位持續保留的物件及其引用，檢查監聽器、定時器、閉包和脫離文件的節點後複測。

## 核心回答

我會先復現一組可以反覆做完並退回初始狀態的操作，比如開啟報表再關閉。每輪迴到同一頁面、等待請求結束後，比較 GC 後的記憶體基線。**如果同類物件每輪都多留一批，就去查是誰在持有這些本該銷燬的物件。** 在 Chrome DevTools 裡用堆快照的 `Comparison` 找增長物件，再用 `Retainers` 順著引用找到監聽器、定時器或快取。

## 從記憶體曲線找到程式碼

1. **固定復現條件。** 用同一瀏覽器和相同資料，先熱身一次，讓程式碼和正常快取載入完。重複開啟與關閉彈窗、進入與離開頁面等操作，每輪都回到相同狀態。Performance 面板可以初步看 JS 堆、DOM 節點或監聽器數量的增長情況。若頁面的程序記憶體漲而 JS 堆穩定，也要查圖片解碼、Canvas 等堆外資源。
2. **比較快照和存活物件。** 記錄操作前、兩批操作後的堆快照。在 `Comparison` 找連續增長的構造器或分離的 DOM 節點。物件數量和 `Retained size` 可以幫助決定先查誰，保留大小反映該物件和隨它失去可達性的物件能夠釋放多少空間。確認物件應該隨頁面關閉銷燬，再從 `Retainers` 往上跟，找到生命週期比它更長的持有者。取樣期間避免把待查物件輸出到控制檯或用除錯變數儲存，以免工具側的引用干擾結論。
3. **按資源生命週期修復並複測。** 在元件解除安裝時移除全域性監聽，登出訂閱、清定時器、斷開觀察者，並按庫的要求銷燬圖表等例項。如果保留鏈來自快取，就核對容量、淘汰策略和失效條件。如果快照裡同類物件難以區分，可以錄製一段 `Allocation instrumentation on timeline`，看這些仍存活的物件在哪裡分配。修復後用相同操作、相同批次重拍，確認上次定位到的那組物件停止累積。

## 一次實際對照

本機 Chrome 開啟和關閉一個測試面板，每輪做 8 次。面板 DOM 已移出文件，第一次、第二次操作後，快照仍分別保留 8、16 個面板物件。沿著引用發現，瀏覽器的視窗事件監聽器持有回撥，回撥閉包又持有面板及其 DOM。關閉時用原來的回撥和相同的捕獲設定解綁，再跑兩輪，快照裡的存留計數都是 0。這個對照把原因定位到具體的監聽註冊與清理路徑。

## 參考資料

- 國內：[呂萌萌（攜程）：攜程桌面應用的前端記憶體最佳化與監控](https://developer.cloud.tencent.com.cn/news/689765)：參考透過關鍵操作復現、排除偵錯程式干擾和重複自動化驗證的實際過程。
- 國內：[米花丶：如何使用 Chrome 工具排查記憶體洩露問題](https://jishuzhan.net/article/1977916728056283137)：參考反覆切換頁面、辨別正常增長和定位分離圖表 DOM 的流程。
- 國內：[fruge365：大型前端專案效能瓶頸：記憶體洩漏排查與解決方案](https://developer.cloud.tencent.com/article/2600768)：參考將監聽器、觀察者、連線和快取的清理對齊到元件生命週期。
- 國內：[阿里巴巴 Beidou：Node 應用記憶體洩漏分析方法論與實戰](https://github.com/alibaba/beidou/blob/master/packages/beidou-docs/articles/node-memory-leak.md)：參考在快照中由存活物件回查長壽命定時器的同構應用案例。
- 國外：[Chrome DevTools：Record heap snapshots](https://developer.chrome.com/docs/devtools/memory-problems/heap-snapshots)：核對堆快照對比、保留大小以及 Retainers 所顯示的引用。
- 國外：[MDN：EventTarget.removeEventListener()](https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/removeEventListener)：核對解綁時事件名稱、原回撥和捕獲設定的匹配條件。
- 國外：[Engineering at Meta：MemLab](https://engineering.fb.com/2022/09/12/open-source/memlab/)：參考固定瀏覽器操作、返回基線狀態後尋找仍存活物件的驗證方法。

---

## [Q-2517] 虛擬 DOM diff 演算法如何工作？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2517
- **考點聚焦**：節點複用、key 與列表移動。按同層節點比較型別與key，能複用則更新屬性和子節點，否則替換；列表用穩定key識別移動與新增，具體最小移動策略依框架。

## 核心回答

虛擬 `DOM` 是介面的記憶體描述。狀態變化後，渲染器拿到新的節點描述，與上一次的描述比較，然後執行需要的掛載、更新、刪除或移動。**比較的第一步是判斷節點能否複用。** 以 `Vue 3` 為例，在更新的對應位置或同一組兄弟節點中，節點型別和 `key` 一致時可以複用，再更新屬性和子節點。型別不同，即使 `key` 相同，仍會解除安裝舊節點、掛載新節點。

列表中，穩定的 `key` 幫渲染器識別哪些項是原來的物件、哪些是新增或刪除。至於怎樣找到這些項、怎樣安排移動，不同框架和不同版本有各自的實現。

## Vue 3 如何更新帶 key 的列表

以 `Vue 3.5` 的常見虛擬 `DOM` 更新路徑為例：

1. **先比較相同的頭和尾。** 從兩端向中間匹配一段已經同位置、同型別、同 `key` 的節點，就地更新。若某一側列表已經遍歷完，剩下的節點只需插入或刪除。
2. **再匹配中間段。** 建立新列表的 `key` 到位置對映，遍歷舊列表。舊項在新列表裡找不到就解除安裝。找到後比較並更新，同時記錄「新位置對應哪個舊位置」。沒有舊位置的槽留給新項。
3. **確認需要移動時，儘量留住相對順序一致的項。** `Vue` 對上述舊位置序列求最長遞增子序列。序列裡的節點在新舊列表中的相對順序一致，可以保留。再從後往前遍歷新列表，用已經確認的後一個節點作插入錨點，掛載新節點並移動需要調整的舊節點。

例如舊列表是 `A B C D E`，新列表是 `A D B X C E`，假設同名項的型別也一致。先處理頭尾的 A、E。中間段裡，D、B、C 在舊列表的位置依次是第 4、2、3 位，X 是新項。B、C 的順序可以保留，最終把 D 移到 B 前，並在 B、C 之間插入 X。

## 為什麼通常用業務 ID 當 key

例如一行編輯框裡有尚未提交的內容。若用陣列下標作 `key`，在頭部插入一行後，原來的第 1 個元件可能被複用給新條目，編輯狀態就會留在位置上。用穩定且同級唯一的業務 ID，元件狀態可以跟著對應條目移動。`React` 也用 `key` 幫助識別兄弟節點和保留狀態，具體的子節點比較和移動策略要按 `React` 的實現解釋。

## 參考資料

- 國內：[StellaCode98：虛擬 DOM diff 演算法與 key 的正確用法](https://stellacode98.github.io/2026/09/09/vue-diff-and-key/)：參考頭尾處理與中間亂序分支，組織 Vue 3 列表推演。
- 國內：[青見春山：Vue Diff 演算法](https://www.gljworld.live/docs/front-end/interview/theory/vue/02-Vue%20Diff%20%E7%AE%97%E6%B3%95)：採用節點型別和 `key` 共同決定複用的解釋，說明 `key` 的作用範圍。
- 國內：[Coding 101：Vue 渲染機制](https://coding101.linsama.com/docs/tools-and-frameworks/vue/rendering/)：參考中間段儲存舊位置和從後往前選擇錨點，解釋插入與移動什麼時候執行。
- 國內：[HuangBingQuan：深入 Vue 3 模板編譯器](https://www.cnblogs.com/bingquan1/p/23250081)：參考需要比較的動態節點與屬性的區分，說明覆用節點後仍要比較變動部分。
- 國外：[Vue.js：Rendering Mechanism](https://vuejs.org/guide/extras/rendering-mechanism.html)：核對初次掛載、產生新樹與應用補丁的過程。
- 國外：[Vue.js：3.5.24 渲染器原始碼](https://github.com/vuejs/core/blob/v3.5.24/packages/runtime-core/src/renderer.ts)：核對 `patchKeyedChildren` 中頭尾同步、位置對映、最長遞增子序列和倒序插入。
- 國外：[React：Preserving and Resetting State](https://react.dev/learn/preserving-and-resetting-state)：核對同父節點下的 `key` 與元件狀態保留。

---

## [Q-13877] 如何用 CSS 讓一個元素水平和垂直居中？

- **難度**：基礎 ｜ **題型**：操作實踐 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-13877
- **考點聚焦**：雙軸對齊與容器約束。結合 Flex、Grid 或定位說明實現方式，交代容器高度、元素尺寸及溢位時的表現。

## 核心回答

最常見的方式是在父容器上設定 `display: flex`，再用 `justify-content: center` 和 `align-items: center` 分別對齊主軸和交叉軸。**父容器要有足夠的可用空間，子元素的寬高可以由內容決定。**

```css
.box {
  display: flex;
  min-block-size: 16rem;
  justify-content: center;
  align-items: center;
}
```

預設 `flex-direction: row`，在常見的橫排頁面裡，主軸是水平方向，交叉軸是垂直方向。改為 `column` 時，兩條軸對應的方向會交換。兩個對齊屬性都設為 `center`，仍然可以雙軸居中。

## 還有哪些實現

- **單個內容塊也可以用 Grid。** 把父容器設為 `display: grid; place-items: center;`。在單元格中，`place-items` 同時設定塊軸和行內軸的對齊。在 Flex 容器中，主軸仍由 `justify-content` 控制。
- **浮層可以用絕對定位。** 父容器設為 `position: relative`，子元素用 `position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);`。前兩個百分比把子元素左上角移到包含塊的中心，平移再按子元素自身寬高減去一半。絕對定位元素脫離正常文件流，父容器要由其他內容或尺寸約束撐開。

## 元素沒居中或裝不下時怎麼查

先檢查父容器實際多高。如果父容器的高度剛好就是內容高度，上下沒有多出的空間，自然看不到居中效果。可以用 `min-block-size` 留出最低高度，讓較長內容還能撐開容器。

如果容器高度必須固定，例如彈層內部的滾動區，雙軸居中可能讓過大的內容從起始方向溢位。一種做法是讓容器滾動，並在對應軸上用 `safe center`，讓放得下的內容居中，放不下時靠起始端顯示。比如縱向佈局的 `Flex` 容器可以用 `justify-content: safe center`，確保長內容的頂部可滾到。

## 參考資料

- 國內：[阮一峰：Flex 佈局教程，例項篇](https://www.ruanyifeng.com/blog/2015/07/flex-examples.html)：借鑑主軸對齊和交叉軸對齊的示例，說明兩個屬性各管哪條軸。
- 國內：[青見春山：CSS 佈局](https://www.gljworld.live/docs/front-end/interview/theory/html-css/04-CSS%20%E5%B8%83%E5%B1%80)：參考絕對定位和平移的居中方式，說明卡片尺寸可以隨內容變化。
- 國內：[半顆白菜：CSS 水平垂直居中](https://devcxl.cn/wiki/front-end/patterns/css-center-alignment/)：參考定位位移的兩種百分比基準和 Grid 對齊的寫法。
- 國內：[Coding 101：CSS 佈局](https://coding101.linsama.com/docs/frontend/css/layout/)：參考未知尺寸和居中溢位，解釋何時需要起始位置可滾到。
- 國外：[MDN：Center an element](https://developer.mozilla.org/en-US/docs/Web/CSS/How_to/Layout_cookbook/Center_an_element)：核對 Flex 和 Grid 的完整居中寫法，以及容器高度為何影響居中效果。
- 國外：[W3C：CSS Box Alignment Module Level 3](https://www.w3.org/TR/css-align-3/)：核對 `safe center` 的回退行為及 Flex 主軸與交叉軸對齊屬性。
- 國外：[W3C：CSS Transforms Module Level 1](https://www.w3.org/TR/css-transforms-1/)：核對水平、垂直平移中的百分比分別以變換參考盒的寬、高計算。

---

## [Q-10523] useEffect 與 useLayoutEffect 有什麼區別，分別在何時執行？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-10523
- **考點聚焦**：提交階段與繪製阻塞。沿 React 提交和瀏覽器繪製說明兩類 Effect 的時機及清理，結合佈局讀取和非阻塞副作用選擇。

## 核心回答

React 把更新寫入 DOM 後才執行這兩種 Effect 的 setup。區別在於瀏覽器什麼時候可以把這次更新畫到螢幕上。**`useLayoutEffect` 在相關 DOM 更新後、下一次繪製前同步執行。`useEffect` 是被動 Effect，常規的非互動更新通常可以先繪製，再執行它。**

## 提交和繪製之間發生了什麼

React 的渲染階段計算元件的輸出，提交階段把變化寫到真實 DOM。一次提交中，如果這兩類 Effect 都需要執行，React 先執行 `useLayoutEffect` 的 setup，再處理 `useEffect` 的 setup。佈局 Effect 此時可以讀取剛更新的 DOM，回撥及其中排程的狀態更新會延後繪製，所以佈局測量和位置計算應儘量短。

點選等互動引起的更新中，`useEffect` 也可能在繪製前執行。如果 `useLayoutEffect` 觸發了狀態更新，React 還會立即處理待執行的 Effect，包括 `useEffect`。面試裡把“同步”說具體，就是佈局 Effect 的回撥和它觸發的更新要在繪製前處理完。兩種 Hook 的 setup 都是 React 呼叫的函式，需要非同步工作時，可以從 setup 發起，setup 本身只返回清理函式或不返回值。

## 清理和選型

兩種 Hook 都可返回 cleanup。依賴變化時，同一個 Effect 先用上一次的值清理，再用新值執行 setup。元件解除安裝時也會清理。應用在開發環境從根啟用 Strict Mode 時，初次掛載會多經歷一次 setup 和 cleanup，用來檢驗清理是否與建立操作對稱。

例如浮層開啟時，要量出它的實際高度，判斷按鈕上方是否放得下。React 先提交浮層 DOM，`useLayoutEffect` 再用 `getBoundingClientRect()` 測量並更新位置，讓下一次繪製直接顯示調整後的浮層。如果只是訂閱訊息源，可以在 `useEffect` 裡連線，並在 cleanup 裡斷開舊連線。選型時就看這項工作是否必須在畫面顯示前完成。

## 參考資料

- 國內：[Starry（清秋髮布）：〖React Hooks 專題〗useEffect 使用指南](https://cloud.tencent.com/developer/article/2112445)：採用訂閱和取消訂閱的例子，核對依賴變化時的清理。
- 國內：[楊藝韜：Commit 階段：從虛擬到真實](https://www.yangyitao.com/books/react18/chapters/06-commit)：採用佈局階段和被動 Effect 的時序，核對繪製前執行的例外。
- 國內：[王思傑：commit 階段](https://simonwong.github.io/docs/advanced/react-deep/stage-commit/)：採用 DOM 變更、佈局 setup 和被動 Effect 清理之間的階段劃分。
- 國內：[Ant Design · zombieJ：Suspense 引發的樣式丟失問題](https://ant.design/docs/blog/suspense-cn/)：核對開發環境 Strict Mode 的額外清理，並參考佈局 Effect 讀取實際元素尺寸的案例。
- 國外：[React：useEffect](https://react.dev/reference/react/useEffect)：核對 setup、cleanup、依賴規則和互動更新可能提前執行的情況。
- 國外：[React：useLayoutEffect](https://react.dev/reference/react/useLayoutEffect)：核對阻塞繪製、同步更新時處理待執行 Effect 的行為，以及浮層測量示例。
- 國外：[React：Render and Commit](https://react.dev/learn/render-and-commit)：核對計算元件輸出、寫入 DOM 和瀏覽器繪製的順序。

---

## [Q-13996] React 為什麼引入 Fiber 架構？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-13996
- **考點聚焦**：更新任務切分與排程。說明同步遞迴渲染的限制，解釋 Fiber 怎樣儲存工作進度並支援排程、暫停和恢復，區分渲染與提交階段。

## 核心回答

`React` 引入 `Fiber`，是為了讓一次較長的渲染可以被拆開排程。以前的協調器沿 `JavaScript` 呼叫棧同步遞迴處理元件樹，一次更新涉及很多元件時，使用者輸入和瀏覽器繪製都要等主執行緒空出來。**`Fiber` 把渲染進度儲存到節點和工作指標裡，併發渲染可以在工作單元之間讓出主執行緒，之後繼續，或按更新的狀態重新計算。**

## 進度存在哪裡

一個 `Fiber` 節點記錄當前處理的物件、狀態和更新等資訊，也用 `child`、`sibling`、`return` 指向孩子、兄弟和父節點。協調器手裡有一個當前工作指標，處理完一個單元就能找到下一個工作位置。讓出主執行緒時，這個位置和已完成的工作還在，遍歷不用靠保留一整串函式呼叫才能接著走。

`React` 會區分當前已經提交的樹和正在準備的工作樹。正在準備的更新如果被更緊急的更新打斷，可以繼續處理，或者根據最新狀態重新開始。同步更新仍可能一次做完；就算進入併發渲染，一個特別重的元件函式也會佔住主執行緒，直到它所在的工作單元返回。

## 哪些工作可以打斷

**渲染階段**計算元件輸出，找出需要更新的位置。併發路徑可以暫停、恢復或放棄這次結果，過程中不會把尚未完成的工作樹逐步顯示出來。**提交階段**把已完成的結果應用到頁面。此時實際的 `DOM` 更新整體執行，因此提交很重時依然可能影響互動。

例如輸入關鍵詞時，輸入框要優先反映當前值，搜尋結果列表可以使用 `useDeferredValue()` 得到的延後值，並用 `memo()` 讓引數未變的列表跳過這次緊急渲染。使用者繼續輸入時，`React` 可以中斷舊關鍵詞對應的後臺渲染，隨後為最新關鍵詞重新準備列表。這樣能先響應輸入，列表計算本身的耗時仍取決於它做了多少工作。

## 參考資料

- 國內：[一席之地：從 Stack Reconciler 到 Fiber](https://ximing.ren/post/2021/06-08-React18%E8%BF%BD%E8%B8%AAFiber%E6%95%B0%E6%8D%AE%E7%BB%93%E6%9E%84/)：借鑑舊呼叫棧與顯式節點的對照，說明渲染進度為何能保留。
- 國內：[楊藝韜：React 19 核心探秘，Fiber 架構](https://www.yangyitao.com/books/react18/chapters/03-fiber)：參考工作迴圈和渲染、提交分工，解釋可以讓出的工作範圍。
- 國內：[林健：React 深度，Fiber、Hooks 與 Concurrent 渲染](https://lovanya.github.io/blog/react-fiber-hooks-concurrent/)：參考當前樹和工作樹的區分，說明工作中的樹怎樣在完成後切換。
- 國內：[神說要有光zxg：徹底搞懂 React 18 併發機制的原理](https://developer.cloud.tencent.com/article/2212247)：借鑑輸入與列表相互牽制的場景，說明先響應輸入的實際價值。
- 國外：[Andrew Clark：React Fiber Architecture](https://github.com/acdlite/react-fiber-architecture)：參考 Fiber 原始設計中的工作單元、暫停和排程目標。
- 國外：[React：19.2.0 ReactFiberWorkLoop 原始碼](https://github.com/react/react/blob/v19.2.0/packages/react-reconciler/src/ReactFiberWorkLoop.js)：核對併發迴圈的讓出檢測、工作單元和提交入口。
- 國外：[React：useDeferredValue](https://react.dev/reference/react/useDeferredValue)：核對首次用舊值渲染、後臺重新計算以及新輸入可以打斷舊計算的表現。

---

## [Q-41201] 虛擬列表的渲染原理是什麼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-41201
- **考點聚焦**：說明可視範圍、位置計算和複用。

## 核心回答

虛擬列表把整個列表的高度留出來，讓捲軸仍然對應完整內容，但只掛載**視口內的條目和前後少量緩衝條目**。滾動時，根據滾動位置算出新的索引範圍，再把這一小段放到它在完整列表裡的位置。移出視窗的節點可以解除安裝或複用，所以同時掛載的 `DOM` 節點數主要取決於視窗大小。

## 固定行高時怎麼算

假設列表從索引 0 開始，行之間沒有額外間距，每行高 `h`，一共 `N` 行。

1. 給滾動內容保留 `N × h` 的高度。
2. 讀取滾動偏移 `scrollTop` 和視口高度 `H`。起始索引用 `floor(scrollTop / h)`，結束索引上界用 `ceil((scrollTop + H) / h)`。結束索引本身不渲染，因此視口底部恰好落在行邊界時不會多算一行。
3. 把範圍向前、向後擴幾行作為滾動緩衝，並約束在 0 到 `N` 之間。最終從渲染範圍的起始索引乘以行高的位置開始擺放條目。

比如有 1 萬行，每行高 40 畫素。視口高 120 畫素，滾動到 95 畫素時，可視範圍是索引 2 到 5，包含頭尾各一條部分可見的行。若前後各多渲染一條，就實際掛載索引 1 到 6，從 40 畫素處開始擺放，完整滾動區域仍高 40 萬畫素。

## 行高變化或節點複用時要處理什麼

不定高列表可以先用估算高度，記錄每行前面的累計高度，再根據已掛載條目的實測值更新。例如用 `ResizeObserver` 發現圖片載入後行高發生變化，再重算受影響的行位置。累計高度有序，滾動時可用二分查詢定位與視口相交的首尾行。若視口上方的行變高，更新位置時可以保留第一條可見記錄及其行內偏移，避免內容突然跳動。

節點移出視窗後可能解除安裝，也可能被複用給下一條記錄。需要保留的勾選和輸入狀態應按穩定的記錄 ID 管理，滾回來時再恢復對應狀態。緩衝區越大，快速滾動時越不容易看到空白，但也會增加掛載量。表格有跨行合併時，還要渲染影響可視行的合併單元格，即使它的起始行在視窗之外。虛擬列表控制掛載量，分頁和按需請求則控制資料何時載入，兩種做法可以組合。

## 參考資料

- 國內：[Maic：瞭解虛擬列表背後原理，輕鬆實現虛擬列表](https://cloud.tencent.com/developer/article/2059801)：借鑑外層視口、完整滾動高度和當前行位置的組織方式。
- 國內：[桃翁：前端進階，高效能渲染十萬條資料](https://cloud.tencent.com/developer/article/1533206)：參考起始索引、位移和二分定位的機制，並按視口真實邊界計算結束索引。
- 國內：[西維：深入虛擬列表，動態高度、緩衝與非同步載入](https://juejin.cn/post/7168645862296879117)：參考估算、實測與高度快取，說明不定高列表怎樣維護位置。
- 國內：[Ant Design：虛擬表格來了](https://ant.design/docs/blog/virtual-table-cn/)：借鑑合併單元格的渲染範圍，說明表格視窗外也可能需要掛載內容。
- 國外：[web.dev：Virtualize large lists with react-window](https://web.dev/articles/virtualize-long-lists-react-window)：視窗隨滾動變化，離開視窗的元素可複用或替換，支援節點數量和視窗大小的說明。
- 國外：[TanStack：Virtualizer API](https://tanstack.com/virtual/latest/docs/api/virtualizer)：用緩衝、尺寸測量和滾動位置校正的行為核對實際實現裡的取捨。
- 國外：[MDN：ResizeObserver](https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver)：尺寸變化通知可用於在已掛載的條目變高後更新測量結果。

---

## [Q-18539] React useEffect 的依賴陣列有哪些寫法，依賴項怎樣影響執行？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-18539
- **考點聚焦**：依賴比較與副作用生命週期。區分未提供、空陣列和顯式依賴，說明比較、清理及重新執行，檢查物件函式引用和遺漏依賴的影響。

## 核心回答

**省略依賴陣列，元件每次提交後都會執行 setup。傳 `[]`，正常掛載提交後執行一次。傳 `[a, b]`，首次提交以及任一依賴變化的提交後執行。** React 逐項用 `Object.is` 比較新舊值。需要重新執行時，先執行上一輪 setup 返回的清理函式，再用這次提交的值執行新 setup，解除安裝時清理最後一輪。

渲染可能重新計算或被中斷，Effect 以實際提交為準。React 在開發環境下從應用根啟用 Strict Mode 時，初次掛載會額外做一次 setup、cleanup，再做正式 setup。元件解除安裝後重新掛載也會執行，因此 `[]` 表示這輪掛載期間沒有響應式依賴。

## 一次訂閱怎樣跟著房間切換？

```jsx
import { useEffect } from "react";

function RoomSubscription({ roomId, subscribe }) {
  useEffect(() => {
    return subscribe(roomId);
  }, [roomId, subscribe]);

  return null;
}
```

這裡約定 `subscribe` 返回取消訂閱函式。假設它的引用保持穩定，元件先用房間 A 提交，父元件隨後變更了一個無關屬性，最後切到 B。依賴陣列使訂閱只經歷 `订阅 A → 取消 A → 订阅 B`。省略依賴陣列時，無關更新也會斷開再連線 A。如果錯誤地傳 `[]`，訂閱和清理函式都持有第一次提交的 A，切到 B 後仍聽 A。

- **遺漏依賴**。setup 裡的函式閉包讀取建立它的那次渲染中的值。把實際讀取的 props、state 或元件體內的派生值列出來，讓連線按業務依賴重新建立。定時器如果只需要基於最新計數加一，可以改用 `setCount(current => current + 1)`，讓回撥不再讀取外層計數。
- **依賴每次都變**。元件體內每次新建的物件和函式會得到不同引用，即使內容相同也會觸發重跑。只供 Effect 使用時，在 Effect 內根據必要的輸入建立它，例如依賴 `roomId`，在 setup 裡再建立連線引數。上面的 `subscribe` 是屬性，如果呼叫者真的傳了不同的訂閱函式，重新同步是預期行為。

## 參考資料

- 國內：[清秋 · useEffect 使用指南](https://cloud.tencent.com/developer/article/2112445)：對照省略依賴、宣告訂閱源和取消訂閱的例子。
- 國內：[掘金 · 關於 React 副作用你必須知道的三兩事](https://juejin.cn/post/7347140662657581092)：參考物件、函式作為依賴時的引用變化和提取標量方法。
- 國內：[Ant Design · Suspense 引發的樣式丟失問題](https://ant.design/docs/blog/suspense-cn/)：核對開發環境中空依賴的 setup、cleanup、setup 實際日誌。
- 國內：[王思傑 · commit 階段](https://simonwong.github.io/docs/advanced/react-deep/stage-commit/)：核對提交和被動 Effect 的處理關係。
- 國外：[React · useEffect](https://react.dev/reference/react/useEffect)：核對三種寫法、Object.is 比較和開發環境額外執行。
- 國外：[Dan Abramov · A Complete Guide to useEffect](https://overreacted.io/a-complete-guide-to-useeffect/)：參考每輪渲染的閉包，以及函式式更新移除計數讀取。

---

## [Q-4265] 移動端頁面有哪些樣式適配方案，根元素尺寸如何確定？

- **難度**：進階 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-4265
- **考點聚焦**：響應佈局與相對尺寸。用彈性佈局和媒體查詢隨可用寬度重排；採用rem縮放時可設根字號=視口寬度/設計稿寬度×基準字號，並限制上下界，另處理安全區與文字可讀性。

## 核心回答

移動端 H5 通常先做**響應式重排**。用 Flex 或 Grid 讓內容隨可用寬度伸縮、換行，再用媒體查詢調整列數和間距。需要讓活動圖示、卡片間距等跟設計稿等比變化時，可以用 `vw` 直接表達視口比例，也可以把比例統一放在根元素的字號上，元件用 `rem` 引用這個尺寸。

頁面通常設定 `width=device-width, initial-scale=1`，讓初始佈局使用裝置的 CSS 畫素寬度，並保留使用者縮放。斷點可以選在兩列內容剛好放不下的位置。就算頁面整體採用 `rem`，也可以用 Grid 對內容重排，例如商詳頁在窄屏把圖片和說明排成一列，寬屏再分成兩列。

## 根字號怎麼算

用設計稿寬度作為參照，約定稿寬 375 CSS px 時 `1rem = 16px`。根字號就是 `视口宽度 ÷ 375 × 16px`，稿上的 24px 間距對應 `1.5rem`。用 CSS 寫就是 `4.2667vw`，同時可以設定上下限。

```css
html {
  font-size: clamp(87.5%, 4.2667vw, 125%);
}
```

假設瀏覽器初始字號是 16px。視口寬 320px 時根字號被下限託到 14px，375px 時約為 16px，430px 時約為 18.35px，800px 時受上限約束為 20px。基準字號和上下限是設計約定。正文頁可以保持根字號跟隨瀏覽器預設值，把隨視口變化的尺寸放在元件上，避免窄屏把正文一起縮小。

全屏頁面若設定了 `viewport-fit=cover`，還要給關鍵內容留安全區。例如吸底按鈕欄可在原有 12px 內邊距上加 `env(safe-area-inset-bottom, 0px)`，讓按鈕避開系統手勢區域。橫屏時也要檢查兩側安全區、換行和長文案溢位。

## 參考資料

- 國內：[阮一峰：自適應網頁設計](https://www.ruanyifeng.com/blog/2012/05/responsive_web_design.html)：參考內容隨寬度流動、用媒體查詢切換佈局的思路。
- 國內：[vivo 悟空中臺研發團隊：基於行為預設的動態佈局方案](https://developer.aliyun.com/article/764170)：參考等比縮放還原活動頁設計稿，以及高寬比變化時需要單獨處理的場景。
- 國內：[前端開發者學堂：移動端上的設計和適配](https://fedev.cn/mobile/mobile-design-and-adapter.html)：參考覆蓋視口後給吸底按鈕欄預留內邊距的示例。
- 國內：[ChokCoco：前端基礎知識概述 · 移動端開發的螢幕、影象、字型與佈局的相容適配](https://www.cnblogs.com/coco1s/p/11463599.html)：對照按佈局寬度更新根字號，與歷史方案調整縮放比例的區別。
- 國外：[W3C：CSS Values and Units Module Level 4](https://www.w3.org/TR/css-values-4/)：核對 `rem`、視口單位和 `clamp()` 的定義。
- 國外：[MDN：meta viewport](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/viewport)：核對移動端 CSS 畫素視口、初始縮放和保留縮放操作。
- 國外：[WebKit：Designing Websites for iPhone X](https://webkit.org/blog/7929/designing-websites-for-iphone-x/)：核對鋪滿螢幕後使用安全區內邊距保護內容的方式。

