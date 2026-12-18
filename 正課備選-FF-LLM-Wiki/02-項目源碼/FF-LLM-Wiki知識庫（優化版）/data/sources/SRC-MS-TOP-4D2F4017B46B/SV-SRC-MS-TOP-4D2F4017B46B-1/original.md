---
title: "模型基礎與推理｜Transformer 與注意力"
category: "llm"
topic: "Transformer 與注意力"
questionCount: 15
source: "https://github.com/didilili/mianstack"
---

# 模型基礎與推理｜Transformer 與注意力

本原件完整彙整面棧 MianStack「**模型基礎與推理 → Transformer 與注意力**」專題下全部 **15 篇已作答精華題解**（繁體中文版）。

---

## [Q-0036] Transformer 中的 Attention 如何計算？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0036
- **考點聚焦**：注意力分數與加權聚合。把輸入投影成 Q、K、V，用 QKᵀ/√dₖ 得到分數，加入需要的 mask 後做 softmax，再對 V 加權求和。

## 核心回答

**`Transformer` 常用縮放點積注意力：先計算當前位置與各位置的匹配分數，再轉成權重，對相應位置的資訊加權求和，得到當前位置的新表示。** 單個注意力頭的計算分五步：

1. **生成 Q、K、V**：輸入分別乘以三組可學習的投影矩陣。Query（Q）表示當前位置的查詢，Key（K）提供各位置用於匹配的特徵，Value（V）提供各位置被彙總的內容。
2. **計算並縮放分數**：用每個 Q 和所有 K 做點積，再除以 √d_k；d_k 是這個頭中 Q、K 向量的維度。
3. **加入可見範圍約束**：按任務需要加入 mask。例如自迴歸生成時，遮住未來位置，使當前位置只能讀取自身及此前的資訊。
4. **歸一化得到權重**：對每個 Q 的分數沿 Key 位置做 `softmax`，得到它對各可見位置的權重，權重之和為 1。
5. **加權彙總 V**：用這些權重對相應的 Value 加權求和，得到這個頭的輸出。

公式為 `Attention(Q,K,V) = softmax(QKᵀ/√d_k + M)V`。這裡 M 是加性 mask，可見位置為 0，被遮擋位置為負無窮。`Self-Attention` 的 Q、K、V 來自同一段輸入；多頭注意力使用不同的投影並行完成上述計算，再拼接各頭輸出、投影回模型需要的維度。

## Q、K、V 為什麼分開

把每個 token 看成一份帶內容的記錄：Q 是當前位置發出的查詢條件，K 是每份記錄用來參與匹配的特徵，V 是記錄能提供的資訊。這只是理解分工的類比；它們實際都是模型學出來的向量，不是人手寫的關鍵詞。

一次注意力計算要解決兩件事：“該看哪裡”和“從那裡拿什麼”。前者由 Q、K 決定，後者由 V 提供，所以匹配用的表示與被彙總的內容可以不同。即使它們來自同一輸入，三組投影也通常不同，Q、K、V 不會因此自動相等。得到的新向量繼續交給後續網路，並不直接等於最終生成的詞。

用第一行 Q 走一遍數值計算：先與各行 K 求匹配分數，縮放並做 `softmax`，再用得到的權重彙總 V。圖中還對比了遮蔽第二個位置後，權重與輸出怎樣變化。

> 📎 圖解說明：Attention資訊工作坊：Q匹配成對的K和V，點積縮放後沿Key做softmax，兩路Value按權重彙總，並對比mask後的結果（原圖見 GitHub：`assets/questions/Q-0036/q-0036-2f9530acb215.webp`）

## 用兩個 token 走一遍計算

先用兩個 token 的小例子走一遍。下面的數值已經經過投影，只用來說明計算，不代表某兩個詞的真實向量：

```text
Q = K = [[1, 0], [0, 1]]    V = [[2, 0], [0, 4]]
d_k = 2

不加 mask：
A ≈ [[0.6698, 0.3302], [0.3302, 0.6698]]
O ≈ [[1.3395, 1.3210], [0.6605, 2.6790]]

加因果 mask：第一行 A 变成 [1, 0]，第一行 O 变成 [2, 0]。
```

只跟蹤第一個 Query，打分、權重與 Value 的關係如下：

> 📎 圖解說明：第一個 Query 從 QK 打分、softmax 權重到 Value 加權彙總的數值計算（原圖見 GitHub：`assets/questions/Q-0036/q-0036-848591d302fb.svg`）

圖示參考 [Attention 原論文 Figure 2](https://arxiv.org/html/1706.03762v7)的計算結構，按上述數值重繪。Q、K 決定權重，V 只在最後參與加權彙總。

看第一行，也就是計算第一個位置的新表示：

- `q₁=[1,0]` 與兩個 Key 的點積分別為 1、0，除以 √2 後約為 0.7071、0。
- `softmax` 得到 `exp(0.7071)/(exp(0.7071)+exp(0)) ≈ 0.6698`，另一個權重約為 0.3302。
- 彙總兩份 Value：`0.6698 × [2,0] + 0.3302 × [0,4] ≈ [1.3395,1.3210]`。最終數值按未舍入權重計算。

第二個位置的匹配分數雖然較低，資訊仍參與了輸出。注意力通常是不同程度地讀取多個位置，並非只挑分數最高的那個。

如果是從左到右生成，第一個位置還不能看第二個位置。把第二個打分遮住後，權重就是 `[1, 0]`，輸出只剩自己的 Value `[2, 0]`。這就是因果 mask 起作用的位置。

**mask 會改變歸一化時的分母。** 如果先得到 `[0.6698, 0.3302]`，再只把第二個權重置零，剩下的權重不會自動變成 1，輸出會約為 `[1.3395, 0]`，而不是 `[2, 0]`。在 `softmax` 前遮擋，等於讓可見位置重新分配全部權重。

## 把公式和維度說清楚

先看單頭 `Self-Attention`，省略 batch、偏置和 dropout。設輸入有 n 個 token，每個 token 的表示維度為 d_model：

```text
X   : [n, d_model]
W_Q : [d_model, d_k]    Q = X W_Q : [n, d_k]
W_K : [d_model, d_k]    K = X W_K : [n, d_k]
W_V : [d_model, d_v]    V = X W_V : [n, d_v]

S = Q Kᵀ / √d_k + M              : [n, n]
A = softmax(S, axis=最后一维)      : [n, n]
O = A V                           : [n, d_v]
```

同一層、同一頭的 W_Q、W_K、W_V 分別在所有 token 位置間共享；不同位置的輸入不同，因此得到的 Q、K、V 也可以不同。Q 和 K 的末維必須相同才能做點積，V 的維度 d_v 可以不同，輸出的末維由 d_v 決定。

S 的第 i 行、第 j 列表示第 i 個 Query 對第 j 個 Key 的打分。**`softmax` 沿 Key 位置計算**，在至少有一個可見 Key 時，每個 Query 對可見 Key 的權重之和為 1。這些權重對應輸入位置；生成下一個 token 時的詞表機率，由後續輸出層另行計算。

M 是這裡採用的加性 mask：允許關注的位置為 0，禁止的位置為負無窮。`softmax` 後，被遮住的位置權重為 0。因果 `Self-Attention` 中，j > i 的位置被遮住；padding mask 則遮住填充位置。普通編碼器 `Self-Attention` 不需要因果 mask。

## 常見追問

**為什麼要除以 √d_k，不直接 `softmax`？**

維度越多，點積的波動通常越大。很大的分數差會讓 `softmax` 權重接近 0 或 1，梯度變小，訓練更難。若假設 Q、K 的各分量相互獨立、均值為 0、方差為 1，點積方差是 d_k，除以 √d_k 後回到 1。這是縮放的動機，不是對實際資料分佈的嚴格保證。

**多頭為什麼不是把同一份結果複製幾遍？**

各頭使用不同的可學習投影，因此可以形成不同的匹配方式。h 個頭各輸出 `[n, d_v]`，拼接成 `[n, h·d_v]`，再乘輸出矩陣對映回 `[n, d_model]`。常用 `d_k = d_v = d_model/h`，但並非公式的硬性要求；也不能規定某個頭一定學會語法、另一個一定學會語義。

**如果 Q 和 K、V 來自不同序列呢？**

這就是 `Cross-Attention`。例如解碼器當前表示作為 Q，編碼器輸出作為 K、V，讓生成端按需要讀取輸入內容。打分矩陣變成 `[n_query, n_key]`，仍對每個 Query 的全部可見 Key 做 `softmax`。

**有因果 mask，為什麼訓練仍能平行計算？**

標準的下一 token 預測訓練已經拿到了完整訓練序列，可以一次計算各位置的 Q、K、V，再用因果 mask 限制每個位置讀取的資訊。各位置平行計算，不代表它們能看到未來內容。自迴歸生成時，下一個 token 還沒產生，要先選出它，才能繼續生成後面的 token；這是訓練與逐步生成的區別。

下圖用“我喜歡 AI”的示意序列對照這兩種過程。訓練部分的三個位置可以一起計算，但每個位置只讀取自身和此前的輸入；生成部分則要先選出下一個 token，再把它追加到輸入中。

```mermaid
%%{init: {"themeVariables":{"fontSize":"16px"},"flowchart":{"nodeSpacing":12,"rankSpacing":24,"padding":10}}}%%
flowchart TB
    subgraph TRAIN["训练：输入与目标已知"]
        direction TB
        X["输入：[BOS] 我 喜欢<br/>目标：我 喜欢 AI"]
        X --> P0["位置 0 → 预测我<br/>可见：[BOS]"]
        X --> P1["位置 1 → 预测喜欢<br/>可见：[BOS] 我"]
        X --> P2["位置 2 → 预测AI<br/>可见：[BOS] 我 喜欢"]
    end
    subgraph GENERATE["自回归生成：逐步追加"]
        direction TB
        G0["[BOS]"] -->|选出我| G1["[BOS] 我"]
        G1 -->|选出喜欢| G2["[BOS] 我 喜欢"]
        G2 -->|选出AI| G3["[BOS] 我 喜欢 AI"]
    end
    TRAIN ~~~ GENERATE
```

因果約束限制的是每個位置能讀取什麼，訓練時多個位置仍可在一次前向中平行計算。圖中詞元劃分僅作示意；示例借鑑 [WeThinkIn 的因果掩碼圖](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/%E5%A4%A7%E6%A8%A1%E5%9E%8B%E5%9F%BA%E7%A1%80/imgs/02-5.png)的訓練與生成對照方式，按本題重新繪製。

**實現時最容易錯在哪裡？**

先檢查 `softmax` 是否沿 Key 軸、mask 是否在 `softmax` 之前加入。這裡用的是加性 mask；框架的布林 mask 約定可能不同，例如 `PyTorch` 的 `scaled_dot_product_attention` 用 `True` 表示允許參與注意力，而 `MultiheadAttention` 的 `key_padding_mask` 用 `True` 表示遮擋。為避免指數溢位，`softmax` 通常先減每行最大值；手寫實現還要處理整行都被遮住的情況，不能讓負無窮相減產生 `NaN`。位置順序則由位置編碼等機制提供，Q/K/V 投影本身不等於位置編碼。

## 對應教程

- [第 1-1 章：大模型認知與工程概覽](https://didilili.github.io/ai-agents-from-zero/#/1-1-大模型认知与工程概览) §1.2.4：回看從順序傳遞資訊到直接關注關鍵位置的變化；本文進一步展開 Q/K/V 計算、矩陣維度和數值示例。

## 參考資料

- 國內：[卡碼筆記：Transformer 大廠面試題彙總](https://notes.kamacoder.com/interview/llm/transformer_interview.html) §3：借鑑 Q 發起查詢、K 參與匹配、V 提供內容的分工，解釋正文中“該看哪裡”和“從那裡拿什麼”為什麼需要不同的投影。
- 國內：[WeThinkIn：模型架構與工作原理](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/%E5%A4%A7%E6%A8%A1%E5%9E%8B%E5%9F%BA%E7%A1%80/02_%E6%A8%A1%E5%9E%8B%E6%9E%B6%E6%9E%84%E4%B8%8E%E5%B7%A5%E4%BD%9C%E5%8E%9F%E7%90%86.md#architecture-section-8-question-02) §8.2——參考因果掩碼的講解，解釋為何訓練時可以平行計算多個位置，而自迴歸生成仍需逐步進行。
- 國內：[Datawhale：第二章 Transformer 架構](https://github.com/datawhalechina/happy-llm/blob/main/docs/chapter2/第二章%20Transformer架构.md) §2.1——借鑑從匹配分數到加權彙總的講解順序，串起 Q/K/V、mask 和多頭注意力的計算過程。
- 國內：[puppylpg：從 Attention 到 KV Cache](https://puppylpg.github.io/posts/2026/06/12/transformer-inference-01-attention-kv-cache/)中 Attention 與 Q/K/V 部分——參考 Q/K/V 分工及投影引數跨位置共享的解釋，說明同一套引數如何處理不同 token，以及輸出為何是多個 Value 的加權組合。
- 國外：[Vaswani 等：Attention Is All You Need](https://arxiv.org/html/1706.03762v7) §3.2–§3.5——依據原論文的注意力公式、多頭投影與輸出層定義，說明縮放、各頭拼接和因果可見範圍，並區分輸入位置上的注意力權重與輸出詞表機率。
- 國外：[PyTorch：scaled_dot_product_attention](https://docs.pytorch.org/docs/2.14/generated/torch.nn.functional.scaled_dot_product_attention.html)——依據文件虛擬碼的張量形狀、softmax 軸和布林 mask 約定，說明正文中注意力實現最容易混淆的維度與掩碼含義。
- 國外：[PyTorch：MultiheadAttention](https://docs.pytorch.org/docs/2.14/generated/torch.nn.MultiheadAttention.html) `forward` 引數：依據 `key_padding_mask` 的定義，與正文中 `scaled_dot_product_attention` 的布林 mask 作對照，說明為什麼同樣的 `True` 在兩個介面裡含義相反。

---

## [Q-0575] 手寫 Multi-Head Attention。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0575
- **考點聚焦**：多頭張量形狀與掩碼計算。Q/K/V投影后拆頭，用QKᵀ/√dₖ加需要的mask並做softmax，再乘V、拼頭和輸出投影；核對形狀與全掩碼處理。

## 核心回答

`MHA`先將輸入分別投影為Q、K、V，拆成多個頭；每個頭計算softmax(QKᵀ/√d_k)V，再拼接各頭並透過輸出投影。下面用`PyTorch`實現batch-first自注意力，包含布林注意力掩碼和key padding掩碼；為突出機制，省略dropout、KV快取及殘差/歸一化。

## PyTorch實現

輸入x形狀為[B,T,D]，D必須能被頭數H整除。這裡兩類掩碼都約定`True`表示禁止關注：`attn_mask`為[T,T]，`key_padding_mask`為[B,T]。每個query至少保留一個可見key，全遮蔽行明確報錯。

```python
import math
import torch
from torch import nn

class MultiHeadSelfAttention(nn.Module):
    def __init__(self, d_model: int, num_heads: int):
        super().__init__()
        if d_model <= 0 or num_heads <= 0 or d_model % num_heads:
            raise ValueError("d_model必须为正且能被正num_heads整除")
        self.d_model = d_model
        self.num_heads = num_heads
        self.head_dim = d_model // num_heads
        self.qkv = nn.Linear(d_model, 3 * d_model)
        self.out = nn.Linear(d_model, d_model)

    def forward(self, x, attn_mask=None, key_padding_mask=None):
        if x.ndim != 3 or x.shape[-1] != self.d_model or x.shape[1] == 0:
            raise ValueError("x应为非空序列[B,T,D]")
        batch, length, _ = x.shape
        q, k, v = self.qkv(x).chunk(3, dim=-1)
        def split(t):
            return t.reshape(batch, length, self.num_heads,
                             self.head_dim).transpose(1, 2)
        q, k, v = split(q), split(k), split(v)
        scores = q @ k.transpose(-2, -1) / math.sqrt(self.head_dim)
        blocked = torch.zeros((batch, 1, length, length),
                              dtype=torch.bool, device=x.device)
        if attn_mask is not None:
            if attn_mask.dtype != torch.bool or attn_mask.shape != (length, length):
                raise ValueError("attn_mask须为布尔[T,T]")
            blocked = blocked | attn_mask.to(x.device)[None, None]
        if key_padding_mask is not None:
            if (key_padding_mask.dtype != torch.bool or
                    key_padding_mask.shape != (batch, length)):
                raise ValueError("key_padding_mask须为布尔[B,T]")
            blocked = blocked | key_padding_mask.to(x.device)[:, None, None, :]
        if blocked.all(dim=-1).any():
            raise ValueError("每个query至少需要一个可见key")
        weights = scores.masked_fill(blocked, float("-inf")).softmax(dim=-1)
        heads = weights @ v
        merged = heads.transpose(1, 2).contiguous().reshape(batch, length, self.d_model)
        return self.out(merged), weights
```

## 維度與容易寫錯的位置

投影后Q/K/V各為[B,T,D]，分頭變成[B,H,T,D/H]，分數和權重為[B,H,T,T]。`softmax`沿最後的key維做；加權V後回到[B,H,T,D/H]，再還原[B,T,D]，最後仍需輸出投影W_O。

例如B=2、T=5、D=12、H=3，每頭維度4，縮放除以2，分數形狀是[2,3,5,5]。拼頭時先交換回T和H的次序，再整理記憶體，不能直接把原[B,H,T,d]按[B,T,D]解釋。

因果掩碼把主對角線上方設為`True`，禁止讀取未來。key padding掩碼遮蔽的是被關注的key列，不會自動把padding query的輸出清零；訓練時還需相應損失掩碼。不同`PyTorch` API對布林掩碼的約定可能不同，不能機械複用。

## 複雜度與擴充套件

對長度T、隱藏維度D，線性投影約O(BTD²)，注意力約O(BT²D)；顯式權重佔O(BHT²)空間。交叉注意力改為從一組輸入產生Q、另一組輸入產生K/V，並允許query與key長度不同。生產中通常使用已驗證的融合實現；這段程式碼用於展示機制，不代表最快核心。

## 對應教程

- [1-1-大模型認知與工程概覽](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/1-1-%E5%A4%A7%E6%A8%A1%E5%9E%8B%E8%AE%A4%E7%9F%A5%E4%B8%8E%E5%B7%A5%E7%A8%8B%E6%A6%82%E8%A7%88.md)：先理解Q/K/V和多頭的作用，再跟蹤程式碼中的維度變化。

## 參考資料

- 國內：[wdndev：Attention與Transformer](https://github.com/wdndev/llm_interview_note/blob/581d54dd9a72e1d0a4eb28ae50859db83901b783/02.大语言模型架构/1.attention/1.attention.md)：借鑑投影、分頭、注意力與拼接的流程，組織正文中 MHA 的形狀轉換和實現。
- 國內：[WeThinkIn：模型架構與工作原理](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/大模型基础/02_模型架构与工作原理.md)：依據各頭 Q/K/V 與合併後的輸出投影，說明正文中 W_O 仍不可省略的計算步驟。
- 國內：[Datawhale：第三章 大語言模型基礎](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter3/第三章%20大语言模型基础.md)：參考多頭注意力和掩碼機制，說明正文中因果掩碼與 padding key 列遮蔽的作用。
- 國外：[Vaswani等 / Google：Attention Is All You Need](https://arxiv.org/html/1706.03762v7)：依據原始 MHA 定義與頭維度縮放，說明正文中的每頭大小、縮放因子和輸出矩陣。
- 國外：[PyTorch：MultiheadAttention](https://docs.pytorch.org/docs/2.9/generated/torch.nn.MultiheadAttention.html)：依據 PyTorch 模組的維度與掩碼契約，說明正文實現採用 True 為禁止關注時不能機械複用其他 API 掩碼的原因。

---

## [Q-0625] Transformer 的整體原理是什麼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0625
- **考點聚焦**：上下文互動與逐層表示變換。Token 加位置資訊後經多層注意力交換上下文、前饋變換，殘差和歸一化穩定訓練，輸出頭預測任務結果。

## 核心回答

**`Transformer` 用注意力在序列位置之間交換資訊，再用逐位置前饋網路變換特徵，透過殘差連線、歸一化和多層堆疊形成上下文表示。** Token Embedding 提供內容表示，位置機制提供順序資訊；模型再按任務將最終表示對映為分類結果、向量或下一個 Token 的機率。

原始 `Transformer` 是 Encoder–Decoder：編碼器理解輸入，解碼器對已有輸出做因果自注意力，並透過交叉注意力讀取編碼器結果，逐步生成目標序列。現代生成式 LLM 常採用 `Decoder-only`，把提示詞與已有輸出放進同一序列，使用因果注意力預測下一個 Token，選出後繼續生成。

因此，整體原理不能只停在 Q/K/V 公式：還要說明輸入怎樣變成表示、Block 怎樣加工、輸出怎樣生成，以及訓練時的平行計算為何不等於生成時一次得到全部 Token。

## 輸入怎樣進入模型

文字先經 Tokenizer 轉成 Token ID，再透過 Embedding 查表得到向量。Token 不一定對應一個漢字或一個單詞，具體劃分由分詞器決定。

模型還需要位置機制。原始論文把正餘弦位置編碼加到輸入向量；現代模型也可能在注意力計算中引入位置關係，例如 `RoPE`。它們解決的是順序和相對位置的表達，不應把所有位置機制都理解為“在詞向量上加一個編號”。

## 一個 Transformer Block 做什麼

**注意力負責跨位置讀取資訊。** `Self-Attention` 將同一序列的表示投影為 Q、K、V，用 Q 與 K 的匹配形成權重，再彙總 V；多頭使用不同投影分別計算，拼接後對映回所需維度。因果 mask 限制每個位置只能讀取自身及此前資訊，padding mask 則處理填充位置。具體計算見[Attention 如何計算](/question/q-0036/)。

**`FFN` 負責逐位置的非線性變換。** 同一層對不同位置使用同一組前饋引數，不直接把位置之間混在一起；不同層通常有各自的引數。原始方案是兩層線性變換加啟用，現代模型也常採用門控結構。

**殘差連線保留直接的資訊與梯度通路，歸一化幫助控制特徵尺度與深層訓練。** 原始論文在子層殘差相加後做 `LayerNorm`，其他架構也可採用 `Pre-Norm` 等組織方式。歸一化不會把任意輸入變成標準正態分佈，也不能單獨保證模型一定訓練成功。

多層堆疊讓一個位置反覆讀取上下文並加工表示。層數、維度和頭數是模型設計引數，不是所有 `Transformer` 都固定六層、八個頭；模型能力還取決於訓練資料和目標。

## 編碼器與解碼器如何協作

原始編碼器的每層包含自注意力與 `FFN`，輸入各位置可以讀取整段輸入中允許的位置。解碼器除了因果自注意力和 `FFN`，還包含 `Cross-Attention`：Q 來自解碼器當前表示，K、V 來自編碼器輸出，讓生成端按需要讀取輸入。

例如機器翻譯中，編碼器先處理源句，解碼器根據已生成譯文與源句表示預測下一個譯文 Token。源句編碼結果可以複用，不需要每生成一個 Token 都重新編碼源句。

`Decoder-only` 通常不保留這條獨立的文字編碼器交叉注意力鏈路，而將提示詞和已生成內容串在同一序列中。`Encoder-only` 則更常用於雙向表示和理解任務。這些是不同的輸入輸出與訓練組織方式，並不意味著某一種架構完全沒有理解或生成能力。

## 從表示到逐 Token 生成

下面簡化展示常見 `Decoder-only` 語言模型的主線，位置機制、殘差與歸一化歸入解碼器塊，未展開其具體先後順序。

```mermaid
flowchart TD
    T[当前上下文的 Token ID] --> E[Token Embedding]
    E --> B[多层解码器块<br/>因果注意力与 FFN<br/>位置机制、残差和归一化]
    B --> H[输出投影与 softmax]
    H --> N[选择下一个 Token]
```

模型將用於預測下一 Token 的最終表示投影到詞表，得到 logits，再經 softmax 形成機率分佈。生成策略可以選擇最大機率項，或按溫度等設定取樣；未遇到結束條件時，將新 Token 追加到序列，繼續下一步。圖示借鑑[配套教程的 Decoder-only 生成圖](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/images/1-1/1-1-1-2-7.png)的縱向結構，補充位置、殘差、歸一化與 softmax 的職責後重繪。

推理可以快取歷史 K、V，減少後續步驟重複計算已知字首的工作；快取的是中間表示，並非詞表權重或最終答案。新增 Token 仍需經過相應計算，`KV Cache` 沒有消除自迴歸依賴。

## 訓練為什麼可以並行

標準下一 Token 預測訓練已經擁有完整序列。把目標相對輸入錯開一位，各位置就都有自己的預測目標，可以在一次前向中平行計算，並用因果 mask 防止讀取未來答案。按任務與掩碼，對需要訓練的位置計算損失，再反向傳播更新引數。

生成時未來 Token 尚未確定，需要先選出下一個，再據此處理後續位置。長序列的普通稠密注意力還涉及大量位置兩兩匹配；高效運算元可以降低中間儲存與訪存開銷，但不能據此說所有注意力計算都變成線性複雜度。

## 常見追問

**有 Attention，為什麼還需要 `FFN`？** Attention 側重根據上下文聚合資訊，`FFN` 提供逐位置的非線性變換容量。兩者協作完成表示更新，模型知識也不是隻存放在某一個元件中。

**`PyTorch` 的 `Transformer` 模組可以直接收文字嗎？** `nn.Transformer` 是基礎編碼器–解碼器結構的參考實現，輸入通常已經是向量表示；Tokenizer、Token Embedding、位置機制和麵向具體任務的輸出處理，需要在完整應用中正確連線。也不能將它的預設配置當成現代所有 LLM 的實現。

## 對應教程

- [大模型認知與工程概覽](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/1-1-大模型认知与工程概览.md)：§1.2.4～§1.2.5 介紹 Transformer 與三類架構、Decoder-only 的下一 Token 生成主線；本文進一步展開 Block 的分工和編碼器–解碼器資訊流。

## 參考資料

- 國內：[Datawhale：第二章 Transformer 架構](https://github.com/datawhalechina/happy-llm/blob/main/docs/chapter2/第二章%20Transformer架构.md)：借鑑 §2.2～§2.3 對 FFN、殘差、編碼器和解碼器的連線，組織正文完整結構，並區分原始歸一化順序與示例實現。
- 國內：[WeThinkIn：模型架構與工作原理](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/大模型基础/02_模型架构与工作原理.md)：依據總體架構和 Block 的分工，說明正文中三類結構的資訊組織，以及 Attention、FFN 和殘差的不同職責。
- 國內：[puppylpg：從 Attention 到 KV Cache](https://puppylpg.github.io/posts/2026/06/12/transformer-inference-01-attention-kv-cache/)：依據 Q/K/V 與歷史中間狀態快取的解釋，說明正文中生成階段可複用什麼以及快取為何不是答案。
- 國外：[Vaswani 等：Attention Is All You Need](https://arxiv.org/html/1706.03762v7)：依據原論文 §3 的編碼器—解碼器、注意力和前饋結構，說明正文中各元件的資訊來源與輸出機率形成過程。
- 國外：[PyTorch：Transformer](https://docs.pytorch.org/docs/2.14/generated/torch.nn.Transformer.html)：依據參考實現的向量輸入、mask 與 norm_first 約定，說明正文中 PyTorch 模組與完整文字應用的區別及歸一化位置的實現差異。

---

## [Q-4801] Encoder-only、Decoder-only 與 Encoder-Decoder 架構有什麼區別？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-4801
- **考點聚焦**：注意力可見範圍與資訊流。Encoder-only 通常雙向看輸入並提取表示；Decoder-only 用因果掩碼預測下一 token；Encoder-Decoder 先編碼輸入，再由解碼器自迴歸生成並透過交叉注意力讀取輸入。

## 核心回答

三種架構的關鍵區別是**誰能看見什麼，以及輸入如何交給輸出**：

| 架構              | 資訊流                                                                   | 常見訓練目標             | 典型模型與任務                                    |
| ----------------- | ------------------------------------------------------------------------ | ------------------------ | ------------------------------------------------- |
| `Encoder-only`    | 輸入 token 通常雙向互相讀取，得到整段輸入的表示                          | 掩碼語言建模等           | `BERT`；分類、抽取、檢索編碼                      |
| `Decoder-only`    | 在統一序列上做因果自注意力，每個位置只看自身及之前的輸入                 | 下一 token 預測          | `GPT`、`Llama`、`Qwen`；續寫、對話、程式碼          |
| `Encoder-Decoder` | Encoder 雙向編碼源輸入；Decoder 因果讀取已有目標，再用交叉注意力讀源表示 | 條件序列生成、去噪重建等 | 原始`Transformer`、`T5`、`BART`；翻譯、摘要、轉換 |

`Decoder-only` 的目標和介面統一，容易利用海量文字訓練並擴充套件到多種生成任務，因此在通用生成式模型中廣泛採用；這不意味著另外兩種架構失去價值，也不能由架構名字直接判斷哪款模型質量最好。

## 用翻譯任務比較一次資訊流

把“我喜歡這本書”翻成英文：

1. **`Encoder-only`**：每個中文位置都可以讀取全句，得到上下文化表示。接分類或抽取頭很自然，但標準 `BERT` 並沒有一個現成的自迴歸英文解碼器。
2. **`Encoder-Decoder`**：Encoder 一次編碼中文，Decoder 輸入起始標記及已生成的英文。預測下一詞時，既用因果自注意力讀已有英文，也用交叉注意力選擇相關中文。交叉注意力的 Q 來自解碼端，K/V 來自編碼器輸出。
3. **`Decoder-only`**：將翻譯指令、中文、回答起始標記和已有英文串成一個序列。預測下一個英文 token 時，透過同一套因果注意力讀取此前輸入，不需要獨立的Encoder和`Cross-Attention`。

`Encoder-Decoder` 的源表示可複用，`Cross-Attention` 的源端K/V也可快取，不是每生成一個token都重新跑一遍Encoder。`Decoder-only`則快取統一字首中各層K/V。

## 訓練目標和掩碼不能混為一談

`BERT` 用“遮住部分詞後還原”構造訓練訊號。被預測位置仍能讀取左右兩側的其他可見詞，這與生成時“未來詞還不存在”的條件不同。`T5`把文字破壞後重建缺失內容，`BART`使用去噪重建；它們並非都使用完全相同的監督目標。

因果模型訓練時已拿到完整參考序列，可以一次計算多個位置，再用mask阻止每個位置讀取未來資訊。推理時必須先確定一個輸出token才能生成後一個，所以自迴歸生成仍逐步進行。**並行訓練不等於可以越過因果約束。**

架構與目標也不是一一繫結的自然法則。表中列的是典型組合；改變mask、訓練資料或輸出頭，會得到新的任務形式。討論實際模型應核對其配置與訓練方式。

## 怎樣按任務取捨

- 需要為大量文件建立固定向量、做序列標註或分類時，先比較適配的Encoder模型：整段雙向表示與任務頭通常更直接。向量質量還取決於專門的表示學習訓練。
- 輸入輸出邊界清晰、重視條件轉換時，`Encoder-Decoder`是一條自然路線；輸入單獨編碼，生成端按需讀取。
- 通用聊天、長任務指令、程式碼和工具呼叫需要統一生成介面時，`Decoder-only`生態成熟，易把多種任務表示為同一序列。但大模型延遲與KV開銷仍需評估。

**常見追問：`Decoder-only`沒有理解能力嗎？** 它仍會對字首形成上下文化表示，並能用生成方式完成分類和抽取。因果可見範圍影響表示方法，不等於“只能機械續寫”。反過來，Encoder也不是絕對不能生成文字，而是標準結構和目標通常不直接提供自迴歸生成流程。

**原始`Transformer`的Decoder和`GPT`一樣嗎？** 不完全一樣。原始Decoder既有因果自注意力又有讀取Encoder的交叉注意力；常見`Decoder-only`模型去掉了獨立Encoder及這一路交叉注意力。

## 對應教程

- [第1-1章：大模型認知與工程概覽](https://didilili.github.io/ai-agents-from-zero/#/1-1-大模型认知与工程概览)：回看Transformer、訓練與推理的整體關係，本文進一步展開計算機制。

## 參考資料

- 國內：[小林：Transformer架構基本原理](https://xiaolinnote.com/ai/llm/transformer_architecture.html)：借鑑按注意力可見範圍區分Encoder與Decoder的講解，組織三種資訊流。
- 國內：[卡碼筆記：Transformer面試題](https://notes.kamacoder.com/interview/llm/transformer_interview.html)：參考BERT、T5、GPT對應任務的比較，構建按表示、條件生成和通用生成選型的說明。
- 國內：[WeThinkIn：模型架構與工作原理](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/大模型基础/02_模型架构与工作原理.md)：採用Encoder-Decoder中源表示複用與Decoder-only統一序列的機制，解釋翻譯例子。
- 國內：[Datawhale：第二章Transformer架構](https://raw.githubusercontent.com/datawhalechina/happy-llm/main/docs/chapter2/第二章%20Transformer架构.md)：參考mask自注意力的訓練過程，解釋已知序列平行計算與因果約束可以同時成立。
- 國外：[Vaswani等：Attention Is All You Need](https://arxiv.org/html/1706.03762v7)：依據§3.1與§3.2.3核對原始Decoder的自注意力和交叉注意力、Q/K/V來源。
- 國外：[Hugging Face：Transformer Architectures](https://huggingface.co/learn/llm-course/chapter1/6)：依據三類架構的訓練目標與任務用途，保留典型組合而非絕對能力排名。

---

## [Q-2781] 多頭注意力機制如何工作？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2781
- **考點聚焦**：多頭投影、獨立聚合與融合。各頭用不同Q/K/V投影計算注意力，拼接後再對映回模型維度；固定總維度時投影引數不隨頭數成倍增長。
- **別名關鍵詞**：Q-3648

## 核心回答

多頭注意力把輸入透過**多組不同的可學習投影**變成各頭的 Q、K、V，各頭獨立計算匹配分數和加權聚合，再把輸出拼接、線性投影回模型維度。它讓同一位置同時利用不同表示子空間中的資訊，頭的分工由訓練形成，並非預設“某頭專管語法”。

第 i 頭為 `headᵢ = softmax(QᵢKᵢᵀ/√dₖ + M)Vᵢ`，總輸出為 `Concat(head₁,…,headₕ)Wₒ`。Q 決定查詢，K 參與匹配，V 提供被聚合內容；M 限制可見位置。標準 `MHA` 每頭有自己的 Q/K/V，`GQA`、`MQA` 則共享部分或全部 KV 頭以降低快取開銷。

## 從投影到融合，維度怎樣變化

以自注意力為例，輸入 `X:[B,T,d]`，B 是批次，T 是序列長度，d 是隱藏維度。通常設 h 個頭、每頭維度 `dₕ=d/h`：

```text
Q = XWq，K = XWk，V = XWv    各为 [B,T,d]
拆头并交换轴                  各为 [B,h,T,dₕ]
QKᵀ/√dₕ + M                 [B,h,T,T]
沿最后的Key轴softmax，再乘V   [B,h,T,dₕ]
交换轴并拼接                  [B,T,h·dₕ]=[B,T,d]
乘输出矩阵Wo                  [B,T,d]
```

把三種投影合成一次矩陣乘法是實現最佳化，不改變各投影學習不同引數的含義。“拆頭”只是重排投影結果；如果直接複製同一份 Q/K/V，便失去了各頭獨立學習投影的主要作用。不同 token 共用同一層引數，輸入內容不同使計算結果不同。

## 用兩個頭看出融合的作用

忽略 batch，設兩個 token、兩個頭、每頭一維。只看某個 Query：

- 頭1對兩個 Key 的打分是 `[ln 3,0]`，`softmax` 權重為 `[0.75,0.25]`；對應 V 為 `[2,6]`，輸出 `0.75×2+0.25×6=3`。
- 頭2打分是 `[0,0]`，權重為 `[0.5,0.5]`；對應 V 為 `[10,0]`，輸出5。
- 拼接得到 `[3,5]`。若教學例中 `Wₒ=[[1,1],[0,1]]`，用行向量相乘，最終得到 `[3,8]`。

兩頭保留了不同聚合結果，輸出投影再學習怎樣組合它們。例中數值是人工設定，不表示真實模型中有固定語義對應。

因果生成時必須先遮蔽未來 Key，再做 `softmax`；padding 則遮蔽填充位置。每頭都要遵守相同任務的可見範圍。

## 多頭的代價與常見追問

**頭數增加，引數量一定成倍增加嗎？**

不一定。固定 d 且令 `dₕ=d/h`，忽略偏置，標準 `MHA` 的 Q/K/V/輸出投影合計約 `4d²` 引數，與 h 無關；注意力兩次矩陣乘法的主量級約 `O(BT²d)`。顯式儲存每頭注意力權重時卻需 `O(BhT²)` 空間，頭更細也可能改變kernel效率。不能把“複製 h 份完整 d 維注意力”與常見拆維實現混為一談。

**為什麼推理常改成 `GQA`？**

`MHA` 的每個頭都快取歷史 K/V。若32個Query頭分8組共享8個KV頭，在層數、長度和頭維不變時，KV容量為對應`MHA`的1/4。注意力仍有32個Query視角；共享KV影響表達與頻寬，應按具體模型驗證。`MQA`是隻保留1個KV頭的極端情況。

**`Self-Attention`、`Cross-Attention`與多頭是什麼關係？**

前兩者區分資料來源：`Self-Attention` 的 Q/K/V 來自同一序列，`Cross-Attention` 的 Q 來自目標端、K/V 來自源端。多頭是組織多個投影和聚合的方式，兩種注意力都可使用。

## 對應教程

- [第1-1章：大模型認知與工程概覽](https://didilili.github.io/ai-agents-from-zero/#/1-1-大模型认知与工程概览)：回看Transformer、訓練與推理的整體關係，本文進一步展開計算機制。

## 參考資料

- 國內：[小林：Transformer架構基本原理](https://xiaolinnote.com/ai/llm/transformer_architecture.html)：採用獨立Q/K/V投影與縮放點積的解釋，作為各頭計算的基礎。
- 國內：[wdndev：MHA、MQA與GQA](https://github.com/wdndev/llm_interview_note/blob/581d54dd9a72e1d0a4eb28ae50859db83901b783/02.大语言模型架构/MHA_MQA_GQA/MHA_MQA_GQA.md)：採用MHA、MQA、GQA的KV共享關係，解釋32個Query頭配8個KV頭時快取為何縮為1/4。
- 國內：[WeThinkIn：模型架構與工作原理](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/大模型基础/02_模型架构与工作原理.md)：參考各頭張量與拼接形狀，把拆頭、獨立計算和融合串成完整過程。
- 國內：[Datawhale：第二章Transformer架構](https://raw.githubusercontent.com/datawhalechina/happy-llm/main/docs/chapter2/第二章%20Transformer架构.md)：參考自注意力和因果掩碼的說明，明確各頭資料來源與可見範圍。
- 國外：[Vaswani等：Attention Is All You Need](https://arxiv.org/html/1706.03762v7)：依照§3.2.2的投影與輸出矩陣定義，核對拼頭公式和固定總維度時的引數量。
- 國外：[Hugging Face：Transformer Architectures](https://huggingface.co/learn/llm-course/chapter1/6)：採用自注意力與源端表示讀取的架構區別，解釋Self/Cross-Attention都可採用多頭。

---

## [Q-3657] GQA 的原理是什麼，如何在效果、速度和視訊記憶體之間折中？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3657
- **考點聚焦**：分組共享 KV 與質量、視訊記憶體取捨。一組 Query 頭共享一組 K/V：相較 MHA 減少快取，相較 MQA 保留更多 KV 組，用任務效果與解碼吞吐確定組數。

## 核心回答

`GQA` 把多個查詢頭分成若干組，**一組查詢頭共享一組 K、V 頭**。查詢頭仍各自計算注意力，但需要生成和快取的 K、V 更少，因此能減少生成階段的快取容量與讀取頻寬。它介於每個查詢頭都有獨立 K、V 的 `MHA`，以及全部查詢頭共享一組 K、V 的 `MQA` 之間。

折中點是 K、V 的組數：共享越多，快取越小，但表示能力和任務質量可能受影響。組數應結合模型訓練後的任務效果、實際解碼吞吐和視訊記憶體來選，不能把快取減少四倍直接說成整機推理快四倍。

## 三種結構怎樣對應

以32個查詢頭、各頭維度相同為例：

| 結構  | 查詢頭數 | K、V 各自的頭數 | 共享方式                 |
| ----- | -------: | --------------: | ------------------------ |
| `MHA` |       32 |              32 | 每個查詢頭獨立使用 K、V  |
| `GQA` |       32 |               8 | 每4個查詢頭共享一組 K、V |
| `MQA` |       32 |               1 | 全部查詢頭共享一組 K、V  |

均勻分組通常要求查詢頭數能被 K、V 頭數整除。運算元也要支援相應佈局，例如 `MindSpore` 的增量注意力介面分別接收 `num_heads` 與 `num_key_value_heads`，並對整除關係做限制；這只是一個具體實現的約束說明，不表示所有推理後端的支援範圍相同。

`Qwen3` 的稠密模型採用了這種結構，但某個模型使用 `GQA`，並不能推出所有組數都能保持同樣質量。

## 快取到底能省多少

只計算各層歷史 K、V 的裸儲存，假設不量化、不復制，且所有層和請求長度相同：

```text
缓存字节数 = 2 × 批量 × 层数 × 序列长度 × KV头数 × 单头维度 × 每元素字节数
```

其中2來自 K 和 V。假設批次為1、32層、序列長度4096、單頭128維，每元素2位元組：

| 結構  | KV頭數 | 理論快取 |
| ----- | -----: | -------: |
| `MHA` |     32 |  2048MiB |
| `GQA` |      8 |   512MiB |
| `MQA` |      1 |    64MiB |

該例中 `GQA` 的裸快取是 `MHA` 的四分之一。實際佔用還會受到分頁預留、並行複製、量化後設資料和實現緩衝影響，這不是模型總視訊記憶體或訓練峰值。

## 為什麼速度和質量還要實測

查詢頭仍要計算與歷史鍵的匹配，前饋網路等部分也沒有按相同比例減少。長序列解碼常受快取頻寬影響，快取縮小可能明顯受益；具體收益還依賴批次、硬體和核心。

把已訓練的 `MHA` 模型改成 `GQA`，也不是隻改配置。原論文將組內 K、V 頭的權重取均值，並繼續訓練來恢復質量；這是其轉換實驗的方法，不是所有模型都能無損套用的保證。比較方案時，應在相同任務、生成設定和負載下同時看質量、延遲、吞吐與快取佔用。

## 參考資料

- 國內：[WeThinkIn：模型架構與工作原理](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/%E5%A4%A7%E6%A8%A1%E5%9E%8B%E5%9F%BA%E7%A1%80/02_%E6%A8%A1%E5%9E%8B%E6%9E%B6%E6%9E%84%E4%B8%8E%E5%B7%A5%E4%BD%9C%E5%8E%9F%E7%90%86.md)：採用查詢頭數量與 K、V 共享方式的比較，說明三種結構的差異以及權重需要隨結構調整。
- 國內：[WeThinkIn：大模型部署技術](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/%E6%A8%A1%E5%9E%8B%E9%83%A8%E7%BD%B2%E5%9F%BA%E7%A1%80%EF%BC%88%E7%B2%BE%E5%8D%8E%E7%89%88%EF%BC%89/6.3%E5%A4%A7%E6%A8%A1%E5%9E%8B%E9%83%A8%E7%BD%B2%E6%8A%80%E6%9C%AF.md)：採用快取隨 KV 頭數變化的儲存分析，展開視訊記憶體和頻寬收益及其與總推理開銷的區別。
- 國內：[Qwen 團隊：Qwen3 Technical Report](https://arxiv.org/html/2505.09388v1)：採用第2節的稠密模型架構，給出分組查詢注意力的真實模型應用。
- 國內：[MindSpore：incre_flash_attention](https://www.mindspore.cn/docs/en/r2.6.0rc1/api_python/ops/mindspore.ops.incre_flash_attention.html)：採用查詢頭、KV 頭和張量佈局的介面約束，說明均勻分組需要相容實際運算元。
- 國外：[Ainslie 等：GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints](https://arxiv.org/html/2305.13245v3)：採用分組定義、權重取均值及繼續訓練的方法，限定快取、質量和轉換成本的權衡。
- 國外：[Hugging Face：Caching](https://huggingface.co/docs/transformers/main/en/cache_explanation)：採用各層儲存歷史鍵和值以及快取張量維度的說明，構造只計算裸快取的容量例子。

---

## [Q-14271] MHA、MQA、GQA 與 MLA 的結構和計算方式有哪些差異？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-14271
- **考點聚焦**：查詢頭、KV 共享與潛變數。沿投影、注意力及快取比較四類結構，說明各自的張量關係和計算步驟，用維度及資源核算解釋取捨。

## 核心回答

四種結構都讓多個 Query 頭計算注意力，區別在於**歷史 token 的 Key 和 Value 怎樣表示，以及解碼時快取哪一部分**。MHA 為每個 Query 頭儲存獨立 K/V。MQA 讓全部 Query 頭共享一組 K/V，GQA 則按組共享。DeepSeek-V2 的 MLA 將內容 K/V 共同投影到較小的潛在向量，再加一條獨立的位置 Key 分量。每個頭仍可透過各自的投影使用潛在資訊。

## 頭和快取分別怎麼分配？

假設有 $H$ 個 Query 頭，K/V 的每頭維度都為 $d$，GQA 有 $G$ 個 KV 頭。下表按一層、每個歷史 token 的快取元素數計算。Query 只用於當前計算，通常不隨歷史 token 儲存在 KV Cache 中。

| 結構 | Query 和 K/V 的關係                                                 | 快取元素                                       |
| ---- | ------------------------------------------------------------------- | ---------------------------------------------- |
| MHA  | 一個 Query 頭對應一套獨立 K/V。                                     | $2Hd$                                          |
| MQA  | 所有 Query 頭共用一套 K/V，仍用各自的 Query 得到各自的權重。        | $2d$                                           |
| GQA  | Query 頭分組，每組共用一套 K/V。組數等於 KV 頭數。                  | $2Gd$                                          |
| MLA  | 每個 token 儲存內容潛在向量及獨立的 RoPE Key，內容 K/V 可按頭對映。 | $d_c+d_r$，分別是內容潛在維度與位置 Key 維度。 |

前三種之間改變的是 KV 頭數，GQA 取 $G=H$ 時與 MHA 的對應方式相同，取 $G=1$ 時與 MQA 相同。每個 Query 頭仍要與歷史位置計算相關性。少幾組 K/V 主要節省投影輸出、歷史快取和讀取量，不能直接按同樣比例減少注意力點積。

## MLA 為什麼可以不逐個快取完整 K/V？

以一個內容 Key 為例，令 $k_i=W_i c$，其中 $c$ 是歷史 token 的內容潛在向量，$W_i$ 是第 $i$ 個頭的展開矩陣。打分裡的 $q_i^{\mathsf T}(W_i c)$ 可寫成 $(W_i^{\mathsf T}q_i)^{\mathsf T}c$。實現可以把展開計算轉到當前 Query 一側。Value 的線性對映也能和加權求和交換順序，或併入輸出投影。這樣歷史快取保持潛在表示，有些實現就不必為每個歷史位置先重新生成全部 K/V。

RoPE 與位置有關。若旋轉直接夾在內容 Key 的展開裡，相關矩陣會隨歷史位置變化，難以統一挪到 Query 一側。DeepSeek-V2 把位置分量與內容分開處理，因此快取裡還有獨立的位置 Key。計算視訊記憶體時要把這部分也加上。

## 用同一口徑算一次

假定 $H=32$、$d=128$、$G=8$，MLA 的 $d_c=512$、$d_r=64$，每個值 2 位元組。按單層單 token 原始資料算，MHA 為 16 KiB，MQA 為 0.5 KiB，GQA 為 4 KiB，MLA 為 1.125 KiB。這個例子裡的 MLA 比 MHA 和 GQA 省，但 MQA 的原始快取還能更小。選擇時還要測模型效果、核心支援、並行方式和實際解碼延遲。以上四個數不包括視訊記憶體分配、塊對齊、複製和運算元工作區。

## 參考資料

- 國內：[DeepSeek-AI：DeepSeek-V2 技術報告](https://arxiv.org/html/2405.04434v5#S2.SS1)：核對 MLA 的聯合壓縮、移動線性投影、解耦 RoPE 與快取公式。
- 國內：[北京大學機器學習組：DeepSeek 技術分享](https://pku-ml-group.github.io/ppt/20250221-Deepseek.pdf#page=20)：參考四種機制的 Query 與 KV 對映圖。
- 國內：[華為雲：AI-Native 技術架構](https://res-static.hc-cdn.cn/cloudbu-site/china/zh-cn/about/download/whitepapers/AI-Native.pdf#page=110)：對照獨立 KV 頭、分組共享和聯合壓縮三種資料組織。
- 國內：[《中興通訊技術》：新架構大模型推理的存算特徵演變](https://www.zte.com.cn/content/dam/zte-site/res-www-zte-com-cn/mediares/magazine/publication/com_cn/pdf/202604.pdf#page=29)：核對位置分量的快取開銷，以及快取壓縮和執行吞吐的區別。
- 國外：[Noam Shazeer：Fast Transformer Decoding](https://arxiv.org/html/1911.02150)：核對多查詢注意力共享 K/V 以減少解碼訪存的原始設計。
- 國外：[Ainslie 等：GQA](https://arxiv.org/html/2305.13245)：核對 GQA 可採用中間數量 KV 頭，以及組數極端值和 MHA、MQA 的關係。

---

## [Q-3656] Self-Attention 的時間複雜度是多少，如何推導？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3656
- **考點聚焦**：注意力矩陣與投影複雜度。令長度n、維度d，QKᵀ及權重乘V主項O(n²d)，投影另有O(nd²)；區分Prefill全序列與快取下單步Decode。

## 核心回答

對單個樣本，設序列長度為 $n$、模型隱藏寬度為 $d$。**標準全連線 Self-Attention 的兩次注意力矩陣乘法都是 $O(n^2d)$**。如果把生成 Q/K/V 和最終輸出的四次線性投影也計入，多頭注意力子層的前向計算量為 $O(n^2d + nd^2)$。下面假設 $h$ 個等寬的頭，每個頭的寬度為 $d_h=d/h$。

| 操作                      | 一個頭怎樣計算                                                               | 所有頭的計算量       |
| ------------------------- | ---------------------------------------------------------------------------- | -------------------- |
| 計算分數 $QK^{\mathsf T}$ | $[n,d_h]$ 乘 $[d_h,n]$。共有 $n^2$ 個點積，每個點積長度為 $d_h$。            | $O(hn^2d_h)=O(n^2d)$ |
| 縮放、掩碼和 Softmax      | 沿每個查詢的 $n$ 個鍵歸一化。                                                | $O(hn^2)$            |
| 加權聚合得到 $AV$         | $[n,n]$ 乘 $[n,d_h]$。每個查詢有 $d_h$ 個輸出分量，每個分量對 $n$ 個值加權。 | $O(hn^2d_h)=O(n^2d)$ |
| Q/K/V 和輸出投影          | 按標準多頭實現，合在一起看是四次 $[n,d]$ 乘 $[d,d]$。                        | $O(nd^2)$            |

因此分頭增加了獨立的分數矩陣數量，同時縮小了每頭的寬度。在總寬度固定時，點積主項裡 $h$ 與 $d_h$ 合併成 $d$。前饋網路、歸一化等整層成本可以另算。

## 因果掩碼和 KV Cache 分別改變什麼？

**預填充或訓練的前向。** 整段有 $n$ 條查詢。因果掩碼下，第 $i$ 條查詢能看到前 $i$ 個鍵，所以有效查詢–鍵對為 $n(n+1)/2$。如果核心跳過上三角，兩次乘法合計約 $n(n+1)d$ 次乘加。按完整矩陣先算再掩碼則仍執行稠密運算。二者對長度的增長階數均為二次。

**帶快取的單步生成。** 若快取中已有 $L$ 條 K/V，新詞元只產生一條查詢和自己的 K/V。新查詢要對 $L+1$ 個鍵算分數併合並同樣多的值，因此注意力乘法為 $O((L+1)d)$，當前詞元投影為 $O(d^2)$。例如 $d=8$，因果預填充長度從 4 增到 8，有效位置的兩次乘法從 160 次乘加增到 576 次。已有 8 條 K/V 後處理一枚新詞元，這次注意力需要 144 次乘加。計數只包括兩次注意力矩陣乘法。

如果提示已有 $n$ 條，隨後依次計算 $m$ 個新位置，快取模式要為每一步讀更長的歷史，注意力乘法合計為 $O((mn+m^2)d)$。KV Cache 的收益來自複用歷史已經算好的投影和中間狀態，單步繼續讀取可見的歷史 K/V。實際耗時還受 KV 資料搬運、併發和硬體影響。

## 常見追問

**FlashAttention 是否把全連線注意力變成線性計算？** FlashAttention 把同一批查詢和鍵分塊處理，在片上完成歸一化和加權累積，減少完整分數矩陣在視訊記憶體中的讀寫。全連線情況下，參與運算的查詢–鍵對數量仍隨長度平方增長。固定視窗 $w$ 才會把每個查詢的可見鍵數限制在約 $w$，此時注意力部分的運算量約為 $O(nwd)$。

## 參考資料

- 國內：[Datawhale：第三章 大語言模型基礎](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter3/%E7%AC%AC%E4%B8%89%E7%AB%A0%20%E5%A4%A7%E8%AF%AD%E8%A8%80%E6%A8%A1%E5%9E%8B%E5%9F%BA%E7%A1%80.md)：核對點積、權重乘 V 和多頭拆分的處理過程。
- 國內：[Li Xiang：理解 KV Cache](https://lixiangcog.github.io/homepage/blog/kv-cache.html)：核對預填充、快取追加和單詞元查詢使用歷史 K/V 的過程。
- 國內：[昇騰社群：vLLM Ascend 上下文並行](https://docs.vllm.ai/projects/vllm-ascend-cn/zh-cn/latest/user_guide/feature_guide/context_parallel.html)：參考預填充與解碼採用不同並行方式，說明兩階段的工作負載有別。
- 國內：[Research Atlas：FlashAttention 精讀](https://suckl.github.io/research-atlas/papers/flashattention.html)：參考分塊計算、視訊記憶體與片上儲存之間的資料搬運，解釋耗時變化。
- 國外：[Vaswani 等：Attention Is All You Need](https://arxiv.org/html/1706.03762v7)：核對縮放點積、多頭公式以及全連線和區域性注意力的複雜度表。
- 國外：[Dao 等：FlashAttention](https://arxiv.org/html/2205.14135)：核對精確注意力的分塊和 IO 複雜度分析。

---

## [Q-4595] Transformer 中逐位置前饋網路 FFN 有什麼作用？

- **難度**：基礎 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-4595
- **考點聚焦**：逐 Token 非線性特徵轉換。基礎FFN對每個token獨立執行線性升維→非線性→線性投影回原維，位置間共享引數，補充特徵變換；token間資訊混合主要來自Attention，門控FFN是另需說明的變體。

## 核心回答

`FFN` 對每個詞元的隱藏向量獨立做非線性特徵變換。原始 `Transformer` 中，它由“線性升維→非線性啟用→線性投影回原維”組成，同一層中所有位置共享這套引數。它為模型補充特徵加工能力，輸出回到模型維度後，便於與殘差分支相加。

注意力主要負責在不同位置之間交換資訊，`FFN` 主要在單個位置的特徵維度上加工。這裡的“獨立”指該層不直接讀取其他位置，不代表輸入沒有上下文：前面的注意力已經把上下文資訊融入了隱藏向量。

## 逐位置計算的維度是什麼

把一個詞元寫成行向量 x，輸入維度為 d，中間維度為 m：

```text
FFN(x) = activation(xW1 + b1)W2 + b2

x：       d
W1：      d × m
中间结果：m
W2：      m × d
输出：    d
```

原論文采用 `ReLU`，並以512→2048→512為具體配置；四倍中間維度是這套配置，不是所有模型的固定要求。`MindSpore` 的編碼器層也將輸入維度、中間維度和啟用函式分別暴露為配置。

“位置共享引數”是說這一層處理第1、第2個詞元時使用相同的 W1、W2；**不同層通常有各自的前饋引數**，不能理解成所有層共享一套權重。多個位置可以平行計算，等價於對每個位置應用同一個函式。

## 中間的非線性為什麼重要

如果去掉啟用，兩次仿射變換可以合併成一次仿射變換，額外的中間層便失去了這部分非線性表達能力。啟用使模型能根據輸入組合特徵，再投影回原空間。

這不意味著整個注意力模組是線性的，也不意味著模型知識只存放在前饋層。這裡討論的是 `FFN` 自身增加的變換能力。

## 現代門控版本有什麼不同

`SwiGLU` 使用兩個輸入投影，其中一支經過 `SiLU`，再逐元素相乘，最後投影回輸出維度。省略偏置，按行向量寫為：

```text
SwiGLU(x) = (SiLU(xW_gate) ⊙ xW_up)W_down
```

它有三個權重矩陣；相同 d、m 下，權重引數量從基礎兩層結構的2dm變成3dm。若希望保持近似相同的引數預算，可以相應縮小門控結構的中間維度，而不能只看兩者是否都叫“升維”。具體中間維度、啟用與偏置，以實際模型為準。

## 參考資料

- 國內：[WeThinkIn：模型架構與工作原理](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/%E5%A4%A7%E6%A8%A1%E5%9E%8B%E5%9F%BA%E7%A1%80/02_%E6%A8%A1%E5%9E%8B%E6%9E%B6%E6%9E%84%E4%B8%8E%E5%B7%A5%E4%BD%9C%E5%8E%9F%E7%90%86.md)：採用跨位置通訊與逐位置加工的分工，以及門控前饋的三個投影，組織基礎結構和變體的比較。
- 國內：[WeThinkIn：深度學習網路架構](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/%E6%B7%B1%E5%BA%A6%E5%AD%A6%E4%B9%A0%E5%9F%BA%E7%A1%80%EF%BC%88%E7%B2%BE%E5%8D%8E%E7%89%88%EF%BC%89/03_%E6%B7%B1%E5%BA%A6%E5%AD%A6%E4%B9%A0%E7%BD%91%E7%BB%9C%E6%9E%B6%E6%9E%84.md)：採用逐詞元的特徵升降維和門控比較，說明前饋層的非線性加工能力。
- 國內：[Datawhale：第二章 Transformer架構](https://github.com/datawhalechina/happy-llm/blob/main/docs/chapter2/%E7%AC%AC%E4%BA%8C%E7%AB%A0%20Transformer%E6%9E%B6%E6%9E%84.md)：採用前饋層程式碼中的兩個線性層及啟用順序，說明同一函式如何處理不同位置。
- 國內：[MindSpore：TransformerEncoderLayer](https://www.mindspore.cn/docs/zh-CN/r2.9.0/api_python/nn/mindspore.nn.TransformerEncoderLayer.html)：採用輸入維度、中間維度和啟用函式分別配置的約定，說明四倍寬度和某一種啟用都不是結構的強制要求。
- 國外：[Vaswani 等：Attention Is All You Need](https://arxiv.org/html/1706.03762v7)：採用第3.3節逐位置、位置間共享而層間不同的定義，以及原始模型的維度例子。
- 國外：[Shazeer：GLU Variants Improve Transformer](https://arxiv.org/html/2002.05202v1)：採用門控乘積與三矩陣結構，以及透過調整中間維度比較引數預算的方法，解釋門控版本的區別。

---

## [Q-0666] Transformer 有哪些優劣勢，與其他架構相比如何？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0666
- **考點聚焦**：長距依賴與計算成本。Attention 短路徑連遠距離、訓練易並行；全注意力長序列成本高，自迴歸生成仍逐 token，按任務比較 RNN/其他架構。

## 核心回答

`Transformer`的優勢是用內容相關的注意力直接連線序列位置，在訓練時平行計算各位置，適合大規模矩陣運算與統一建模；代價是標準全注意力隨長度平方增長，生成時還受自迴歸依賴、KV快取與頻寬約束。它改善了`RNN`長路徑和序列序列、`CNN`區域性感受野的問題，但不是讓其他架構“無法解決”的任務突然變得可解。

從設計上理解，它把固定的區域性連線改成隨輸入內容變化的資訊路由，再用共享的投影和`FFN`加工表示。獲得靈活互動的同時，需要支付更多計算、快取和資料學習成本。

## 與RNN、CNN比較

**對`RNN`**：標準`RNN`沿時間逐步更新狀態，遠距離資訊經過較長鏈路；全注意力層讓兩個可見位置直接互動，路徑更短。訓練時整段已知的Q/K/V可平行計算，但decoder生成下一個token仍依賴前面取樣結果，不能說所有推理步驟並行。

`RNN`及其門控變體用固定大小狀態壓縮歷史，流式推理記憶體可較穩定；注意力保留更顯式的歷史表示，讀取靈活但快取隨長度增長。`LSTM`緩解長依賴困難，並非完全不能處理長文字。

**對`CNN`**：卷積具備區域性性和引數共享，適合影象等任務的區域性結構；遠距離關係通常需要堆疊、擴張卷積等方式擴大感受野。注意力可直接按內容選擇遠處資訊，但較弱的區域性先驗常需要資料、位置設計或混合結構補足。`CNN`也能並行，不應把並行化當`Transformer`相對所有架構的獨有優勢。

## 主要成本和限制

標準稠密`Transformer`每層通常包含約O(nD²)的投影/`FFN`和O(n²D)的注意力計算；顯式注意力矩陣佔O(n²)序列空間，具體還受batch與頭數影響。`FlashAttention`減少矩陣儲存與訪存，並不取消一般全注意力的平方算術量。

位置與順序需要位置編碼等機制表達；視窗上限及訓練分佈也限制長文字泛化。模型能把兩處內容連線起來，不保證一定檢索到正確事實或完成推理。規模增大可以改善能力，也會增加訓練、推理和除錯成本。

## 其他架構值得關注什麼

選擇性狀態空間模型如`Mamba`，讓狀態更新依賴輸入，利用緊湊狀態與掃描實現，使固定模型尺寸下序列計算可線性擴充套件、增量狀態不必儲存全部歷史KV。它與全注意力在狀態壓縮、精確內容讀取和硬體實現上有不同取捨，不能只憑漸近複雜度推斷所有任務更好。

線性/稀疏注意力、迴圈模型和注意力混合等方案，也都在調整保留多少歷史、怎樣讀取和如何並行。選型需要比較真實任務質量、長度泛化、吞吐、尾延遲與狀態成本；沒有一種架構只靠名稱就能成為普遍最優。

## 對應教程

- [1-1-大模型認知與工程概覽](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/1-1-%E5%A4%A7%E6%A8%A1%E5%9E%8B%E8%AE%A4%E7%9F%A5%E4%B8%8E%E5%B7%A5%E7%A8%8B%E6%A6%82%E8%A7%88.md)：理解結構、訓練與生成的關係，再比較不同資訊路徑的收益和成本。

## 參考資料

- 國內：[wdndev：Attention與Transformer](https://github.com/wdndev/llm_interview_note/blob/581d54dd9a72e1d0a4eb28ae50859db83901b783/02.大语言模型架构/1.attention/1.attention.md)：依據注意力與迴圈結構的資訊路徑和遞推依賴，說明正文中長距離互動與訓練並行性的差別。
- 國內：[WeThinkIn：模型架構與工作原理](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/大模型基础/02_模型架构与工作原理.md)：參考全域性內容互動、位置機制與資源關係，說明正文中注意力靈活性仍受位置、訓練和成本限制。
- 國內：[Datawhale：第三章 大語言模型基礎](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter3/第三章%20大语言模型基础.md)：依據訓練與推理的不同已知輸入條件，解釋正文中位置並行不消除自迴歸生成順序依賴的原因。
- 國外：[Vaswani等 / Google：Attention Is All You Need](https://arxiv.org/html/1706.03762v7)：依據原論文對 RNN、CNN 的路徑與複雜度比較，說明正文中直接互動的優勢及稠密注意力平方成本。
- 國外：[Gu、Dao / CMU、Princeton：Mamba](https://arxiv.org/html/2312.00752v2)：依據 SSM 用緊湊狀態壓縮歷史的機制，說明正文中 Mamba 與顯式注意力在狀態成本和精確內容讀取上的取捨。

---

## [Q-0572] Self-Attention 為什麼需要 Scaling？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0572
- **考點聚焦**：點積方差與 softmax 飽和。Q/K 各維獨立近似單位方差時點積方差隨 d 增長，除√d 穩定尺度，避免 softmax 過飽和導致梯度變小。

## 核心回答

`Scaled Dot-Product Attention`在softmax前將QKᵀ除以√d_k，主要為了控制點積logits的尺度。維度增加時，未縮放點積的方差會增大，softmax更容易接近one-hot，使其Jacobian中的許多項很小，影響最佳化。這裡d_k是每個注意力頭中Q/K的維度，不是token長度，也不一定等於模型隱藏維度。

```text
Attention(Q,K,V) = softmax(QKᵀ / √d_k)V
```

## 為什麼是平方根

在常見的簡化假設下，q、k的分量相互獨立、均值0、方差1，且各維乘積不相關：

```text
q·k = Σ q_i k_i
E[q·k] = 0
Var(q·k) = d_k
Var((q·k)/√d_k) = 1
```

除以√d_k控制的是標準差；若除以d_k，方差會變成1/d_k，維度越大反而把logits壓得越小。實際模型的分量不完全滿足這些假設，因此這是解釋設計動機的尺度分析，不是聲稱每一層實測方差恆為1。

## 對softmax有什麼影響

softmax輸出p的導數為：

```text
∂p_i/∂z_j = p_i(δ_ij - p_j)
```

例如d_k=64，一行未縮放logits為[8,0]，softmax約為[0.999665,0.000335]；除以8後是[1,0]，機率約[0.731059,0.268941]。前者較大機率項的對角導數約0.000335，後者約0.196612，說明分佈過尖時softmax本身對logits變化可能不敏感。

但不能據此聲稱“沒有Scaling，整個網路梯度一定消失”。最終梯度還經過損失、縮放及Q/K投影等鏈路；上例只比較softmax的區域性導數。

## 常見追問

**多頭為什麼用頭維度？** 每個頭獨立做點積，它的求和項數就是該頭d_k。比如模型隱藏維度512、8個等寬頭，通常每頭64，縮放因子為8，而不是√512。

**減最大值能替代Scaling嗎？** 不能。softmax(z−max(z))與softmax(z)數學相同，只是防止指數溢位；除以√d_k會改變logits差距及機率分佈。Q/K歸一化、可學習溫度等變體也在調整尺度，但要依具體模型設計，不能隨意替換檢查點的計算方式。

## 對應教程

- [1-1-大模型認知與工程概覽](https://github.com/didilili/ai-agents-from-zero/blob/c05fb5979cf0aa3b6b4ed8c29f450f640fb9c18f/1-1-%E5%A4%A7%E6%A8%A1%E5%9E%8B%E8%AE%A4%E7%9F%A5%E4%B8%8E%E5%B7%A5%E7%A8%8B%E6%A6%82%E8%A7%88.md)：把注意力logits尺度與反向傳播中的區域性梯度聯絡起來。

## 參考資料

- 國內：[wdndev：Attention與Transformer](https://github.com/wdndev/llm_interview_note/blob/581d54dd9a72e1d0a4eb28ae50859db83901b783/02.大语言模型架构/1.attention/1.attention.md)：依據注意力縮放位置與頭維度，說明正文中縮放因子應按每頭 d_k 而非整個隱藏維度計算。
- 國內：[WeThinkIn：模型架構與工作原理](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/大模型基础/02_模型架构与工作原理.md)：依據 Q、K 投影與點積分數的關係，說明正文中 Scaling 調整的是 softmax 之前的 logits。
- 國內：[Datawhale：第三章 大語言模型基礎](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter3/第三章%20大语言模型基础.md)：參考 Self-Attention 公式中 softmax 的作用，解釋正文中分數尺度如何改變注意力分佈及區域性導數。
- 國外：[Vaswani等 / Google：Attention Is All You Need](https://arxiv.org/html/1706.03762v7)：依據方差假設和 sqrt(d_k) 推導，解釋正文中控制標準差以避免 softmax 過尖的設計動機。
- 國外：[PyTorch：Softmax](https://docs.pytorch.org/docs/2.9/generated/torch.nn.Softmax.html)：依據 softmax 公式，解釋正文中除以 sqrt(d_k) 與減最大值分別改變分佈和改善數值穩定性的區別。

---

## [Q-28817] Transformer 為什麼需要位置編碼，正弦和餘弦編碼如何表示位置？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-28817
- **考點聚焦**：說明位置順序、頻率設計與相對距離表達。

## 核心回答

在沒有位置相關資訊的全可見自注意力中，輸入 Token 換序，輸出只會隨之換序。模型缺少一個表示「誰在前、相隔多遠」的座標。原始 Transformer 在詞元向量上加一個同維的位置向量。向量每兩維用同一頻率的正弦和餘弦表示位置，不同維度對用不同頻率。固定偏移量對每組正餘弦都等價於一次固定旋轉，所以模型有機會利用相對位移。

## 每一維怎麼計算？

以從 0 開始的位置 $p$ 和偶數維度 $d$ 為例。第 $i$ 對維度的角頻率是 $\omega_i=10000^{-2i/d}$：

$$
PE(p,2i)=\sin(p\omega_i),\qquad
PE(p,2i+1)=\cos(p\omega_i),\qquad 0\le i<d/2.
$$

$i$ 越大，角頻率越低，週期 $2\pi/\omega_i$ 越長。高頻分量在相鄰位置間變化較快，低頻分量跨更長的位置範圍才完成一圈。原始做法把同一個位置對應的整行 $PE$ 加到該位置的詞元向量。

當 $d=4$ 時，兩組角頻率是 $1$ 和 $0.01$。位置 0 的編碼是 $[0,1,0,1]$。位置 1 的編碼約為 $[0.84147,0.54030,0.01000,0.99995]$，前一對轉過 1 弧度，後一對只轉過 0.01 弧度。

## 兩個絕對位置之間為什麼能表達相對位移？

把第 $i$ 對寫成列向量 $u_i(p)=(\sin(p\omega_i),\cos(p\omega_i))^\top$。同一頻率先知道一個位置上的正弦和餘弦，就能用和角公式算出向前或向後 $\Delta$ 個位置的這兩個值。設 $\alpha=\Delta\omega_i$，則：

$$
u_i(p+\Delta)=
\begin{bmatrix}
\cos\alpha & \sin\alpha\\
-\sin\alpha & \cos\alpha
\end{bmatrix} u_i(p).
$$

矩陣只取決於 $\Delta$ 和該組的頻率，和出發位置 $p$ 無關。例如第 0 對從位置 1 前進一步，對 $(0.84147,0.54030)$ 應用同樣的矩陣，會得到約 $(0.90930,-0.41615)$，即位置 2 的這一對編碼。

純位置向量的點積也有一個簡潔的性質。每對維度的貢獻是 $\cos(\Delta\omega_i)$，所有組相加仍只依賴位移。餘弦對正負位移給出相同值，點積也未必隨距離單調變化。

## 這個性質是否意味著注意力只看相對距離？

輸入相加後，注意力點積包含內容與內容、內容與位置、位置與內容，以及位置與位置四類項。學習到的 Q/K 投影也會作用於位置向量，純位置點積的性質無法直接搬到全部注意力分數上。例如投影只保留第一維的正弦值時，位置 0 和 1 的乘積為 0，位置 1 和 2 的乘積約為 0.76515。兩組相鄰位置在投影后也能得到不同分數。RoPE 則把旋轉施加在 Q、K 上，固定內容向量時可在點積裡直接化成相對旋轉。

固定正餘弦函式可以計算訓練時沒見過的位置。模型能否在這些位置可靠檢索和推理，仍要用目標長度的任務驗證。

## 參考資料

- 國內：[卡碼筆記：位置編碼詳解](https://notes.kamacoder.com/llm/transformer/pos_encode.html)：採用詞元向量與位置向量同維相加、不同維度對採用不同角頻率的講法。
- 國內：[Datawhale：Happy-LLM · Transformer 架構](https://github.com/datawhalechina/happy-llm/blob/main/docs/chapter2/%E7%AC%AC%E4%BA%8C%E7%AB%A0%20Transformer%E6%9E%B6%E6%9E%84.md)：§2.3.2 核對位置矩陣的形狀和和角公式。
- 國內：[楊嘉樂：Attention 與 Transformer 逐步精講](https://teddy-yangjiale.github.io/notes/vision-11-attention-transformer/)：§37 核對按先 sin 後 cos 排列時旋轉矩陣的符號。
- 國內：[Yan 等：TENER](https://arxiv.org/html/1911.04474)：§3.2.1 核對純位置點積的正負位移對稱性，以及經過 Q/K 投影的條件差異。
- 國外：[Vaswani 等：Attention Is All You Need](https://arxiv.org/html/1706.03762v7#S3.SS5)：§3.5 核對固定編碼原式、注入位置和固定偏移的設計動機。
- 國外：[Dufter 等：Position Information in Transformers](https://aclanthology.org/2022.cl-3.7.pdf#page=16)：§4.2 區分相加的正弦編碼和後續應用於注意力的旋轉。

---

## [Q-0268] Self-Attention 為何利於並行訓練，與 RNN 相比有哪些侷限？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0268
- **考點聚焦**：並行依賴與長序列代價。Attention 的各位置可矩陣平行計算，RNN 依賴前一隱藏狀態；代價是密集注意力的長序列計算和視訊記憶體壓力。

## 核心回答

`Self-Attention`在同一層內，可以把所有位置的Q、K、V及相關性計算寫成矩陣運算，訓練時沿序列維並行。普通`RNN`的隱藏狀態滿足h_t=f(h_{t-1},x_t)，當前位置必須等待上一步，序列內有遞推依賴，因此難以獲得同樣的並行度。

`Self-Attention`還讓相距很遠的位置直接互動，縮簡訊息傳遞路徑；代價是密集注意力的計算隨序列長度平方增長，長文字的狀態和訪存也很重。流式、固定記憶體或端側場景仍可能適合迴圈或狀態空間結構，不能只憑訓練並行性斷言所有任務更優。

## 因果掩碼為何不破壞訓練並行

教師強制訓練時，完整正確序列已知。例如輸入[BOS,A,B]，不同位置可以在同一前向裡分別預測A、B、C；因果掩碼把各位置的未來分數設為負無窮，`softmax`後權重為0，阻止標籤洩漏。

掩碼規定“允許看哪些資訊”，並不要求按時間逐位置執行。同層各位置都使用上一層的表示，能同時計算；不同網路層之間仍有依賴，不能把整個模型理解為一次無依賴運算。

生成時則不同：C尚未選出，就不能把它作為下一步輸入。因此普通自迴歸解碼仍逐token推進，`KV Cache`減少字首重算，卻不會消除生成順序依賴。批處理和投機解碼可以改善效率，但屬於不同層面的最佳化。

## 複雜度和適用邊界

長度N、隱藏維度d的標準密集注意力，其token兩兩互動約O(N²d)，樸素實現會存N×N分數矩陣；投影和前饋還有約O(Nd²)等成本。`RNN`常見單層序列計算約O(Nd²)，但包含N步遞推。哪種實際更快，還受N、d、硬體和實現影響。

`FlashAttention`可避免儲存完整注意力矩陣，降低視訊記憶體讀寫，卻通常不改變密集兩兩互動的二次計算階數。普通`Transformer`流式解碼還需要隨上下文增長的KV，迴圈模型則可用固定維度狀態壓縮過去資訊，代價是歷史細節可能丟失。

## 追問：一跳連線就一定學得到長依賴嗎？

不是。一跳降低了架構上的路徑長度，但能否利用遠處證據仍取決於訓練資料、位置機制、注意力分配和任務難度；長上下文裡找到資訊與正確使用資訊也不同。

## 參考資料

- 國內：[wdndev：Attention與Transformer](https://github.com/wdndev/llm_interview_note/blob/581d54dd9a72e1d0a4eb28ae50859db83901b783/02.大语言模型架构/1.attention/1.attention.md)：參考序列資訊傳遞與並行性的區分，說明正文中訓練可並行但自迴歸解碼仍逐 token 推進的原因。
- 國內：[WeThinkIn：模型架構與工作原理](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/大模型基础/02_模型架构与工作原理.md)：用已知訓練序列解釋因果掩碼為何不妨礙位置並行。
- 國內：[Datawhale：第三章 大語言模型基礎](https://github.com/datawhalechina/hello-agents/blob/36f583c233ea5cee4537ef93455702b55053af18/docs/chapter3/第三章%20大语言模型基础.md)：對照RNN隱藏狀態遞推與注意力矩陣計算，解釋長距離依賴。
- 國外：[Vaswani等 / Google：Attention Is All You Need](https://arxiv.org/html/1706.03762v7)：依據序列依賴、路徑長度與單層複雜度的比較，解釋正文中 Self-Attention 相對 RNN 的並行收益和長序列開銷。
- 國外：[Hugging Face：Caching v4.57.1](https://huggingface.co/docs/transformers/v4.57.1/cache_explanation)：依據增量生成對歷史 KV 的依賴，說明正文中長上下文解碼狀態增長及其與迴圈固定狀態的取捨。

---

## [Q-2965] 為什麼使用多頭注意力而不換成單頭？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2965
- **考點聚焦**：多子空間關係與容量對照。多頭在不同投影子空間分別建關係，再合併資訊；單頭未必覆蓋相同模式，但收益應控制引數和算力做對照，不能保證頭數越多越好。

## 核心回答

對於同一個 Query，單頭先算出**一組位置權重**，再用這組權重聚合所有 Value 通道。多頭允許不同子空間各自決定側重哪些位置，然後把結果合起來。把單頭加寬，可以存下更多 Value 特徵，但這些特徵仍要經過同一次位置聚合。固定總投影寬度時，多頭把維度分給各個頭，主要矩陣乘法的量級保持相近。實際要用多少個頭，需要比較任務效果和真實的執行成本。

## 同一個位置為什麼會需要兩套權重？

假設一個 Query 需要同時讀兩個位置。Value 投影后，位置 A 是 `[1,1]`，位置 B 是 `[0,0]`。把輸出投影暫設為恆等對映。單頭無論分給 A 多大的權重 `p`，兩維聚合結果都是 `[p,p]`。兩個一維的頭則可以分別以 0.9、0.1 的權重讀取 A，拼接結果是 `[0.9,0.1]`。這是固定 Value 的區域性算例，說明各個通道怎樣按不同位置權重取資訊。完整網路還可以調整投影、層數或其他模組。

## 頭數翻倍，怎麼算才公平？

在標準多頭配置中，固定模型寬度 512，1 頭時每頭 512 維，8 頭時每頭 64 維。兩邊都讓 Q、K、V 的總輸出寬度保持 512，加上輸出投影，都是四個 512 × 512 的權重矩陣。多頭產生更多套位置權重，顯式儲存這些矩陣會增加中間記憶體。硬體效率還受到頭維、注意力核心、序列長度和批大小影響，最好按實際負載比較時延和峰值記憶體。

原始 Transformer 論文在大致固定計算量和總寬度的設定下，對同一英德翻譯開發集做過消融。1、8、16、32 頭的 BLEU 分別是 24.9、25.8、25.8、25.4。該實驗包含從頭訓練不同頭數的模型。另一種實驗是對同一個訓練好的多頭模型遮蔽或剪掉已有的頭，觀察哪些層可以減少計算。剪掉的頭對當前模型影響小，說明這個已訓練模型有壓縮空間，至於一開始只訓練單頭能否達到同樣效果，需要單獨對照。

## 參考資料

- 國內：[動手學深度學習：多頭注意力](https://zh.d2l.ai/chapter_attention/multihead-attention.html)：核對不同投影子空間的獨立權重和拼接機制。
- 國內：[昇思 MindSpore 1.9：MultiHeadAttention](https://www.mindspore.cn/docs/zh-CN/r1.9/api_python/mindspore.nn.transformer.html)：核對固定輸入輸出寬度時各頭維度的實現關係。
- 國內：[深圳大學：Transformer 課程講義](https://csse.szu.edu.cn/staff/panwk/recommendation/IRT-Ch07-SOCCF-Slides/Transformer.pdf#page=7)：核對單個位置的向量結構、各頭權重及合併後的輸出形態。
- 國內：[飛槳：MultiHeadAttention](https://paddlepaddle-static.cdn.bcebos.com/documentation/api/paddle/nn/MultiHeadAttention_cn.html)：核對輸入寬度和頭數獨立設定，以及掩碼與返回權重的維度。
- 國外：[Vaswani 等：Attention Is All You Need](https://arxiv.org/pdf/1706.03762)：核對第 3.2.2 節的投影成本及表 3(A) 控制計算量的頭數實驗。
- 國外：[Michel 等：Are Sixteen Heads Really Better than One?](https://arxiv.org/pdf/1905.10650)：核對固定訓練結果後做剪枝與變更訓練結構測量的區別，以及不同層對剪枝的敏感度。

---

## [Q-7192] Pre-Norm 與 Post-Norm 有什麼區別？

- **難度**：進階 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-7192
- **考點聚焦**：歸一化位置與殘差路徑。對照子層前歸一化和殘差相加後歸一化的計算順序，再說明梯度傳播、訓練穩定性和最終輸出歸一化的差異。

## 核心回答

**兩者的區別是歸一化放在殘差分支裡，還是殘差相加之後。** 令 `F` 是注意力或前饋子層，Pre-Norm 先歸一化子層的輸入，計算 `x + F(Norm(x))`。Post-Norm 先運算元層並與輸入相加，再把整個和做歸一化，得到 `Norm(x + F(x))`。Pre-Norm 的恆等殘差路徑更直接，深層堆疊通常更易訓練。Post-Norm 的層輸出每次都經過歸一化，常需要更精細地設計初始化、學習率與 warmup。

## 梯度為什麼不同？

設 `J_F` 和 `J_N` 為子層和歸一化的雅可比矩陣。忽略 dropout 時，Pre-Norm 對輸入的導數有一項獨立的單位陣 `I`，對應 `x` 直接加到輸出。Post-Norm 的導數是 `J_N × (I + J_F)`，直接相加的路徑也要過歸一化。堆疊很多層時，這兩個結構會導致不同的梯度傳播規律。Xiong 等在給定初始化假設下發現，原始 Post-LN 的靠近輸出層引數梯度偏大，解釋了 warmup 為何能幫助訓練。這個結論取決於初始化和訓練設定。

一個可手算的對照是令子層始終輸出零向量。輸入 `[1, 3]`，忽略很小的 epsilon，令 LayerNorm 的仿射引數為預設值。Pre-Norm 的單個塊仍輸出 `[1, 3]`，Post-Norm 的單個塊輸出 `[-1, 1]`。Pre-Norm 模型常在所有塊之後再做一次最終歸一化，再送輸出頭。這個算例用來觀察塊內的訊號路徑，完整模型還要把最後的歸一化算上。

## 面試如何回答選型？

原始 Transformer 採用 Post-LN。深模型會經常選擇 Pre-Norm，實踐也可能用 RMSNorm 替代 LayerNorm。選型時明確拿相同層數、初始化配置和訓練預算對照，既看訓練損失、梯度異常和收斂穩定性，也看最終任務效果。可調殘差係數與初始化的 Post-Norm 變體同樣能夠訓練很深的模型。

## 參考資料

- 國內：[Xiong 等 · On Layer Normalization in the Transformer Architecture](https://proceedings.mlr.press/v119/xiong20b/xiong20b.pdf)：核對 Pre-LN/Post-LN 的定義和特定初始化下的梯度結論。
- 國內：[騰訊雲開發者社群 · Transformer 中殘差連線和層歸一化原理](https://developer.cloud.tencent.com/article/2654760)：對照兩條殘差路徑的次序及其梯度解釋。
- 國內：[技術棧 · 從零實現 Transformer 的兩種殘差連線](https://jishuzhan.net/article/2054798005429702658)：參考兩種子層公式及可對照的實現。
- 國內：[技術棧 · PostNorm 和 PreNorm 優缺點及適用場景](https://jishuzhan.net/article/2062012101207601154)：參考依初始化穩定性的比較和 DeepNorm 等擴充套件。
- 國外：[Vaswani 等 · Attention Is All You Need](https://arxiv.org/pdf/1706.03762)：核對初代結構在殘差相加後歸一化。
- 國外：[Nguyen 與 Salazar · Transformers without Tears](https://arxiv.org/pdf/1910.05895)：對照 PreNorm 和初始化、預熱之間的實驗關係。

