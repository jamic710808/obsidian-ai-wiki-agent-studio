# 視覺紅線 · 配色必機檢 · CDN 源 · 發光安全起點

## 何時使用

改配色、引第三方庫（cosmos.gl / three.js）、調發光（bloom）參數之前——動手前先讀，這些是白屏/過曝級返工的紅線。

## 紅線清單（逐條硬約束）

1. **配色必過機檢，不許目測**：新配色交付前必須跑隨包校驗器，四項檢查=亮度帶 / 色度下限 / 相鄰色 CVD 分離(≥12) / 與底色對比。
   ```bash
   node scripts/validate_palette.js "#0891b2,#d97706,#d946ef,#65a30d,#3b82f6,#ea580c,#0d9488,#f43f5e" --mode dark --surface "#04060d"
   ```
   本項目最終通過的 8 色（dark, surface #04060d）即上例，全過。**霓虹亮色（#22d3ee 級）會超亮度帶**——發光感靠 shadowBlur/bloom 疊加，不靠提高基色亮度。校驗器可 `node scripts/validate_palette.js --selftest` 自證可靠（內置綠例全過 + 紅例報超亮度帶）。

2. **cosmos.gl 只用 esm.sh 源**：`import { Graph } from 'https://esm.sh/@cosmos.gl/graph'`。**禁用 jsdelivr 的 `/+esm`**——會 luma.gl 雙版本衝突（9.3.5 vs 9.3.6）直接 throw、頁面白屏。

3. **UnrealBloomPass 安全起點 strength 1.3 / radius 0.6 / threshold 0.15**（2.8 會全場過曝糊掉）。數值調優鐵律：先給保守值再往上加，過曝/過密比不夠炫更毀效果。

4. **three.js 主包與 examples 同版本同 CDN**：`https://esm.sh/three@0.170.0` 與 `https://esm.sh/three@0.170.0/examples/...` 一起鎖——混版本報"Multiple instances of Three.js"。

5. **底色 #04060d 是默認深空主題的基線，不是枷鎖**：按用戶項目視覺基調做主題落地時可以換
   surface / 主色（見 kg-data-contract-adaptation 第 5 步的決策點），但**換主題不豁免機檢**——
   `validate_palette.js` 的 `--surface` 參數同步換成新底色重跑，四項全過才落地；bloom 仍從安全起點調。
   分類色**跟實體（領域）走，不跟排名走**；圖例永遠在場——這兩條不隨主題變。

## 落地流程（校驗→修復→重試）

1. 動配色前：先把候選色跑 `validate_palette.js`，紅項（超亮度帶/灰泥色/CVD 太近/對比不足）先改到全過再落進 data.js 的 DOMAINS。
2. 引庫前：核對 CDN 源與版本鎖——cosmos.gl 走 esm.sh，three 主包+examples 同鎖 three@0.170.0。
3. 調 bloom 前：從 1.3 / 0.6 / 0.15 起，逐步往上試，過曝立即回退。
4. 改完進 kg-verification-loop 截圖確認非白屏/非過曝。

## 反模式

- ❌ 目測挑"好看的霓虹色"——必超亮度帶，validate_palette 直接抓。
- ❌ bloom 一步拉到 2.8 追求炫——全場過曝糊掉，正解是回 1.3 / 0.6 / 0.15。
- ❌ jsdelivr `/+esm` 引 cosmos.gl——luma.gl 9.3.5 vs 9.3.6 雙版本 throw、頁面白屏。
- ❌ three 主包走 esm.sh、examples 走 jsdelivr——"Multiple instances of Three.js"警告。
- ❌ 換了項目主題卻沿用舊 surface 跑機檢（或乾脆不重跑）——對比度/亮度帶全部失真，機檢等於沒跑。

---

來源：賦範空間 · 知識圖譜可視化星圖館（視覺系統紅線 · 踩坑清單 · validate_palette 四項機檢）。
