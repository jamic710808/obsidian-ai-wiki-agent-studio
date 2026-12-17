---
name: compiled-rag-pack
description: >
  編譯式 RAG、LLM Wiki、GBrain、第二大腦、知識圖譜建庫與運維。把零散資料編譯成可讀可互鏈可治理的
  wiki / 知識圖譜的開發能力包（區別於把資料塞進向量庫當機器索引）。當用戶要把筆記文檔編譯成
  第二大腦、搭 cron/launchd 自動化增量編譯管線、做編譯 wiki + 向量 RAG 混合架構、部署多人團隊大腦
  按 OAuth source 隔離、排查"改了源卻答舊值 / wikilink 少邊 / sync 不增量 / 調度器被殺 / 隔離洩漏"、
  或在傳統向量 RAG、編譯式 wiki、GBrain 圖譜之間選型時使用。不適用於：圖文混排 PDF 解析與 OCR 表格抽取、
  Text-to-SQL 結構化查詢優化（屬其他 RAG 場景包）。
---

# 編譯式 RAG 包

把資料"編譯"成可讀知識網絡的能力包。本文件是入口路由：判斷當前任務屬於哪類，讀取對應能力文件執行，不要一次全讀。

## 能力地圖（按需讀取）

**把事做對（方法）**
- 搭三層編譯閉環 + self-wiring 建圖：見 [capabilities/compiled-rag-wiki-compilation.md](capabilities/compiled-rag-wiki-compilation.md)
- 搭多源自動化增量編譯管線（cron/launchd）：見 [capabilities/compiled-rag-incremental-pipeline.md](capabilities/compiled-rag-incremental-pipeline.md)

**不做錯事（約束）** ——本場景任何編譯/查詢/團隊部署任務動手前先讀，全程遵守：
- 源不可變 + 源變必重編譯 + wikilink 前綴紅線：見 [capabilities/compiled-rag-source-immutability.md](capabilities/compiled-rag-source-immutability.md)
- 團隊大腦多租戶隔離（訪問控制落 DB 層，不靠大模型自覺）：見 [capabilities/compiled-rag-team-isolation.md](capabilities/compiled-rag-team-isolation.md)

**排查故障（診斷）** ——命令 EXIT:0 卻結果不對時按症狀定位：
- GBrain 靜默失敗排錯（查不到 / 缺邊 / sync 不增量 / 被殺 / 維度不匹配 / 隔離失效）：見 [capabilities/compiled-rag-silent-failure-diagnostics.md](capabilities/compiled-rag-silent-failure-diagnostics.md)

**知道做沒做好（驗收）** ——任務完成後必過：
- 源不可變自檢：Run `scripts/verify_source_immutability.py <wiki 項目目錄>`（校驗 raw/ 相對基線零改動 + wikilink 前綴齊全，紅項先修再交付）
- 管線健康判讀：Run `scripts/check_pipeline_health.py <doctor.json>`（斷言 embeddings 100% + 0 stale，區分"優化空間"與"真故障"）
- 隔離零洩漏核驗：Run `scripts/verify_source_isolation.py <results.json> --authorized <source 集>`（每條命中 source_id 必屬授權集，越界即 FAIL）

**選得對（決策）**
- 傳統 RAG / 編譯式 wiki / GBrain 三元選型：見 [capabilities/compiled-rag-paradigm-selection.md](capabilities/compiled-rag-paradigm-selection.md)
- 混合架構選型與落地（編譯 wiki + 向量 RAG 並用）：見 [capabilities/compiled-rag-hybrid-architecture.md](capabilities/compiled-rag-hybrid-architecture.md)

**速查（漸進披露）**
- GBrain CLI 命令 · 靜默失敗症狀表 · 配置默認值 · 實測數字：見 [references/gbrain-cli-and-pitfalls.md](references/gbrain-cli-and-pitfalls.md)
- 配置模板：cron 腳本 / launchd plist / thin-client config，見 `assets/`

## 使用原則

1. 約束紅線常在：編譯/查詢/團隊部署動手前先讀約束文件，源層 raw/ 永遠只讀，訪問控制永遠落 DB 層。
2. 完成必過驗收：交付前 Run 對應驗收腳本（源不可變 / 管線健康 / 隔離零洩漏），紅項先修再交付。
3. 腳本執行不閱讀：Run 驗收腳本只看輸出結論；命令 EXIT:0 不等於成功，核驗實際產物（邊數 / source_id / 覆蓋率）。
4. 症狀不對先查診斷：這類失敗多靜默不報錯，按診斷能力的"症狀→根因→修復"表定位，別歸咎玄學或版本 bug。
5. 深度原理不在本包：需要"為什麼"時引導用戶查課程知識庫對應頁（見各能力文件尾部標註）。
