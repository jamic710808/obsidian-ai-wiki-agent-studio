# 連鎖零售企業客戶服務與知識運營項目資料集

這是 FF - LLM Wiki知識庫內置的一套企業客戶服務與知識運營資料，用於產品初始內容、開發和迴歸驗收。

`raw/` 是來源真相；`reference/wiki/` 是 Codex 從這些來源編譯出的可讀知識頁；
`preset/` 是同一次編譯產生的正式對象快照和圖譜投影。預置數據用於首次進入時提供完整知識內容，
但不能替代後續上傳資料時的真實模型編譯。

數據集的完整約束見：
`docs/specs/0002-enterprise-customer-service-built-in-data/spec.md`。

## 重要邊界

- 不直接編輯 `raw/` 中已經登記到 `corpus-manifest.json` 的文件；變更通過新來源版本表達。
- 不直接編輯生成的 Wiki、快照或圖譜投影；應修改 authoring blueprint 後重新生成並完整校驗。
- 產品初始化時先通過正式後端來源服務導入 66 個邏輯來源和 72 個 Markdown 來源版本，
  使其可在資料管理中列出、查看版本和閱讀正文；頁面不得繞過後端直接加載本目錄文件。
- 默認知識快照和圖譜投影在來源導入後通過同一正式數據邊界導入，不能替代來源入庫或成為圖譜專用真相。
- `evaluation/` 中的標準答案僅用於自動化比對，不允許在問答產品中按問題文本直接返回。
- 所有內置內容均不包含現實客戶、訂單、聯繫方式、密鑰或個人身份信息。

## 數據校驗與重新生成

日常只運行校驗：

```bash
node fixtures/enterprise-customer-service/tools/validate-fixture.mjs
```

生成工具只使用 Node.js 標準庫，不引入產品依賴，並且默認拒絕覆蓋現有文件。
只有明確重新生成整套來源與派生產物時才運行：

```bash
node fixtures/enterprise-customer-service/tools/build-fixture.mjs --force
node fixtures/enterprise-customer-service/tools/validate-fixture.mjs
```

重新生成會產生新的凍結清單，必須作為一次完整數據集變更評審，不能在編譯或查詢過程中執行。
