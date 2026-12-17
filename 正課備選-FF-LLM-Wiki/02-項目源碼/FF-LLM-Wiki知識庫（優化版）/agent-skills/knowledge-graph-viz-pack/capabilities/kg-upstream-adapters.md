# 上游圖譜產物 → data.js 適配配方

## 何時使用

用戶項目裡已經有圖譜產物（GraphRAG 跑出的 JSON、GBrain 的 wiki 互鏈、通用邊表），要把它接進星圖館時。識別形態 → 按映射配方生成 data.js，再回到 kg-data-contract-adaptation 套模板。

> 單向耦合原則：適配知識只存在於本包。上游包（compiled-rag-pack / rag-graphrag-pack …）對本包保持零感知，不把本包引用寫回上游。

## 核心流程

先識別用戶項目裡圖譜產物的形態，再按對應配方映射。按適配優先級（從最規整到兜底）：

1. **rag-graphrag 自建線（最規整）**：`output/kg_nodes.json` + `kg_edges.json`
   - 節點 `{id,name,type,source_doc,char_start,char_end,confidence,page}`
   - 邊 `{source,target,relation:CO_OCCURS_IN,doc_id,page}`（無向共現，src<tgt 去重）
   - 映射：`type` → DOMAINS（≤8 個，超出把長尾合併為 `other`）、`name` → node.name、邊直轉 links。

2. **MS GraphRAG 官方 CLI**：`output/*.parquet` 五表
   - `entities` → 節點、`relationships` → 邊、`communities` 可作 DOMAINS 分類來源。

3. **compiled-rag / GBrain**：`wiki/*.md`（frontmatter `title/type/sources/updated`）
   - 邊 = 正則解析 `[[目錄/slug]]` wikilink（有向）；或用 `gbrain graph-query` / `backlinks` 取邊。
   - 映射：`type` → DOMAINS、頁 → 節點、wikilink → links。

4. **通用兜底**：任意 JSON/CSV 邊表 `source,target[,weight]` + 可選節點表。

5. **對賬收口**：映射後 `nodes.length` / `links.length` 與源產物計數一致；補 degree 與 byId.index；DOMAINS 超 8 先合併再落 data.js。
6. **校驗→修復→重試**：接入起服務看圖；圖例撞色/爆表→DOMAINS 未合併到 ≤8；節點大小失真→weight 全置 1 或沒預計算 degree，回上一步補齊。

## 不是圖譜來源（要明說）

**multimodal-ocr 的版面產物不是圖譜數據源**：它是 block / bbox / 向量 chunk，沒有節點-邊結構。遇到這類產物直接告訴用戶"這不是圖譜數據，星圖館需要節點+邊"，**不無中生有硬造**。

## 反模式

- ❌ 把 OCR block / 向量 chunk 硬造成"圖譜"——上游沒有節點-邊結構就明說，不無中生有。
- ❌ DOMAINS 超過 8 個不合並——調色板只有 8 色，超出即撞色、圖例爆表。
- ❌ 丟 weight / degree：邊權重直接置 1、不預計算度數——節點大小失真。
- ❌ 把本包引用寫回上游包——適配知識只留在本包，上游對本包零感知。

---

來源：賦範空間 · 知識圖譜可視化星圖館（上游產物適配 · GraphRAG / GBrain / 通用邊表映射配方）。
