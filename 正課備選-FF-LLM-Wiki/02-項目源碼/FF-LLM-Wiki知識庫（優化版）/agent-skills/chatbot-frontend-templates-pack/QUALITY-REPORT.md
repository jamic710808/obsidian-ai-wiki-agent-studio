# 出廠質檢單 · chatbot-frontend-templates-pack

> 本包按《賦範課程 Skills 製作規範》全流程製作，以下為出廠檢驗記錄。
> 質檢單生成日期：2026-07-15

| 檢驗項 | 結果 |
|---|---|
| 結構校驗（OpenAI / Anthropic 官方規則） | ✅ 全綠 |
| 評估用例 | 12 項（覆蓋 7 項能力） |
| 觸發測試 | 應觸發 6 條 · 不應觸發 4 條 |
| 實測評級 | **A**（出廠線 ≥A） |
| 行為命中率 | 34/37 = 92% |
| 觸發準確率 | 10/10 = 100% |
| 紀律檢查（反模式零出現 · 按需路由） | ✅ 全過 |
| 獨立實例實測（乾淨環境裝包實跑） | ✅ 通過（2026-07-15 · 實測模型：Claude 子實例（乾淨環境裝包實測）） |
| 老師終審 | ⏳ 終審通過後更新 |

## 本包能力清單

- chat-backend-wiring
- chat-build-workflow
- chat-dual-theme-acceptance
- chat-gallery-troubleshooting
- chat-product-redlines
- chat-shared-layer-contract
- chat-template-selection

## 檢驗方法說明

- **結構校驗**：按 OpenAI 與 Anthropic 官方 Skill 規範逐項機檢（命名、觸發描述、行數、引用深度、路徑規範）
- **評估用例**：每項能力配真實任務用例，以可觀察行為判定，不接受模型自我聲稱
- **觸發測試**：驗證該觸發時觸發、不該觸發時不觸發
- **獨立實例實測**：Runner 與 Judge 雙子實例分離——乾淨環境裝包實跑全部用例，由獨立評委逐條判定命中，評級 ≥A 方可出廠
