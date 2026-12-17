# 視覺 token 表 · 正經產品級（與星圖館炫酷系相對）

> 目錄：明暗兩套精確 hex · 字體 · craft 底線 · 用法紀律。
> 事實源 = assets/shared.css 的 `:root`（淺色）與 `[data-theme="dark"]`（深色）。
> 新頁視覺一律走 `var(--x)`，不寫裸 hex；深色是**單獨調的灰階，不是反色**。

## 明暗兩套精確 hex

| token | 淺色 `:root` | 深色 `[data-theme="dark"]` | 用途 |
|---|---|---|---|
| `--bg` | `#f7f7f8` | `#131316` | 頁面底 |
| `--surface` | `#ffffff` | `#1b1b1f` | 卡片/面板面 |
| `--surface-2` | `#f1f1f3` | `#232328` | 次級面（用戶氣泡/代碼塊底） |
| `--surface-3` | `#ececee` | `#2b2b31` | 三級面（hover/選中） |
| `--border` | `#e4e4e8` | `#2a2a31` | 常規描邊 |
| `--border-hi` | `#d0d0d6` | `#3a3a42` | 強描邊/hover |
| `--ink` | `#18181b` | `#ececf1` | 主文字 |
| `--dim` | `#6e6e78` | `#9d9da8` | 次要文字 |
| `--faint` | `#a5a5af` | `#5e5e68` | 最弱文字/佔位 |
| `--accent` | `#0d9488`（teal） | `#2dd4bf` | **唯一強調色**：發送鍵/引用/高亮 |
| `--accent-ink` | `#ffffff` | `#06211d` | 強調色上的文字 |
| `--warn` | `#d97706` | `#fbbf24` | 警告 pill |
| `--err` | `#dc2626` | `#f87171` | 錯誤 pill |
| `--ok` | `#16a34a` | `#4ade80` | 成功 pill/在線點 |

透明衍生色用 `--accent-soft` / `--accent-line` / `--warn-soft` 等（shared.css 已定義），
或 `color-mix(in srgb, var(--x) N%, transparent)`——別用 `rgba` 硬編碼（換主題會失配，見坑 4）。

## 字體

- 界面：`Instrument Sans`（避免 Inter / Roboto 的均值臉）。
- 數據 / 時間戳 / 角標：`IBM Plex Mono`——**數字與時間戳一律 mono**。
- 中文回落：`PingFang SC` / `Microsoft YaHei`。
- CSS 變量：`--sans` / `--mono`（shared.css 已定義）。

## 強調色紀律

**強調色只給一個（`--accent`），只用在"最該點的東西"上**：發送鍵、引用角標、高亮、當前項左條。
不到處撒——撒了就從"產品級"滑向"演示館"。

## craft 底線（每頁交付前過一遍）

1. 空態有引導不留白屏（用 `.empty` 給引導 + 建議芯片）。
2. hover 全部有態變（`.item` / 按鈕 / 卡片都有 hover 反饋）。
3. 操作有即時反饋（toast / 流式 / 狀態翻轉，無死按鈕）。
4. 數字與時間戳一律 mono。
5. **區塊間距 > 區塊內間距**（`.thread` gap 26px 之類，讓結構一眼可讀）。

## 圓角與尺寸 token

`--r-lg 14px` / `--r-md 9px` / `--r-sm 5px`；`--sidebar-w 248px`；`--thread-w 780px`。

---

來源：賦範空間 · 對話產品模板（視覺系統 §五 · shared.css token）。
