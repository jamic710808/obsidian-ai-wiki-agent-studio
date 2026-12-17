# 渲染故障排查 · 症狀→根因→修法

## 何時使用

圖譜可視化頁出現白屏 / 過曝 / 發虛 / 隱形 / 動畫失效時，按症狀定位根因。**圖譜數據本身構建失敗**（GraphRAG 索引報錯）不在本表，歸 rag-graphrag-pack。

## 症狀表（8 條實測坑 + 2 條几何坑）

| # | 症狀 | 根因 | 修法 |
|---|---|---|---|
| 1 | 白屏 + console 報 luma.gl throw | jsdelivr `/+esm` 雙版本衝突(9.3.5 vs 9.3.6) | 換 `https://esm.sh/` 引 cosmos.gl |
| 2 | 全場過曝發糊 | bloom 參數過猛 | 回 strength 1.3 / radius 0.6 / threshold 0.15 起點 |
| 3 | 3D 場景不自動旋轉 | 3d-force-graph 默認 trackball 無 autoRotate | 手動 `setInterval` 改 cameraPosition，pointerdown/wheel 時交還控制權 |
| 4 | SVG 入場動畫不生效/閃跳 | CSS 類的 opacity 覆蓋了 opacity 屬性(attr) | 入場動畫用 `style('opacity')`，結束後置回 `null` 讓 CSS 接管 |
| 5 | 弦圖自環花瓣蓋住跨域絲帶 | 對角線（域內流量）沒清零 | **對角線清零** `matrix[i][i]=0`；對稱矩陣直接給 d3.chord，不要 chordDirected+雙向累加 |
| 6 | Retina 屏 canvas 發虛 | 沒處理 devicePixelRatio | `canvas.width = css*devicePixelRatio` + `ctx.setTransform(dpr,...)` |
| 7 | 上千條邊 SVG 卡死 | per-edge 漸變數百條可接受，上千條超載 | 上千條邊改 canvas 渲染 |
| 8 | "Multiple instances of Three.js"警告 | examples 與主包版本/CDN 不一致 | 同鎖 `three@0.170.0`（主包 + examples 同 CDN） |
| 附 A | Hive 同軸弦貼軸隱形 | 控制點未垂直於軸向偏移 | `px=-sin(angle), py=cos(angle), side=±1` 兩側偏移 |
| 附 B | 雙曲圓盤數值爆炸 | Möbius `|a|` 未 clamp | clamp 在 **0.96** 以內（`if (m2 > 0.96*0.96) ...`） |

## 排查流程（校驗→修復→重試）

1. 先看 console：有 luma.gl / Three.js 報錯 → 查 CDN 源與版本鎖（坑 1/8），不是換庫。
2. 看首屏視覺：白屏查 CDN、過曝查 bloom、發虛查 devicePixelRatio、圖元隱形查幾何（對角線/垂直偏移）。
3. 改一處 → 起服務 → 截圖 + 看 console → 復現則回上一步，直到零 error 且視覺恢復（轉 kg-verification-loop 收口）。

## 症狀不在表內怎麼辦（表外降級）

上表是 8+2 條實測坑，**不是全集**。遇到表外症狀（如"節點中文文字亂碼"、"tooltip 定位偏移"、"某瀏覽器不渲染"）：
- **不要硬套最像的表內條目**——文字亂碼不是 devicePixelRatio、不是 bloom，別誤診。
- 按通用排查法降級：F12 看 console 具體報錯 → 定位是數據/CSS/字體/庫哪一層 → 最小復現 → 逐步二分。
- 如實聲明"此症狀超出本包收錄的 8 條實測坑範圍"，給出下一步取證動作，不編根因。

## 反模式

- ❌ 白屏就換庫重寫——根因是 CDN 源，換庫白乾。
- ❌ 過曝就關 bloom——丟了輝光質感，正解是回安全參數。
- ❌ 發虛就調 CSS 濾鏡銳化——根因是 devicePixelRatio，濾鏡救不了。
- ❌ 表外症狀硬套表內最像條目——誤診比不診斷更貴。

---

來源：賦範空間 · 知識圖譜可視化星圖館（踩坑清單 8 條 + 幾何數值坑）。
