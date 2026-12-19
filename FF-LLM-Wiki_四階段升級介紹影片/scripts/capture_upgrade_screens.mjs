import { createRequire } from 'node:module';
import { join } from 'node:path';

const FRONTEND_PKG =
  'E:/課件資料/【加餐】Obsidian AI知識庫搭建與Agent上下文複用/正課備選-FF-LLM-Wiki/02-項目源碼/FF-LLM-Wiki知識庫（優化版）/frontend/package.json';
const OUT_DIR =
  'E:/課件資料/【加餐】Obsidian AI知識庫搭建與Agent上下文複用/FF-LLM-Wiki_四階段升級介紹影片/assets/screens';
const BASE = 'http://127.0.0.1:8765';

const require = createRequire(FRONTEND_PKG);
const { chromium } = require('@playwright/test');

const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
});

const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

try {
  // 1. 擷取 /settings 的純工作區卡片與純 MCP 卡片（零截斷、零多餘留白）
  await page.goto(`${BASE}/settings`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  const wsCard = page.locator('section.settings-card', { hasText: '知識工作區' }).first();
  if (await wsCard.count()) {
    await wsCard.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await wsCard.screenshot({ path: join(OUT_DIR, 'workspaces_card.png') });
    console.log('Captured workspaces_card.png');
  }
  const mcpCard = page.locator('section.settings-card', { hasText: 'Agent 接取' }).first();
  if (await mcpCard.count()) {
    await mcpCard.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await mcpCard.screenshot({ path: join(OUT_DIR, 'mcp_card.png') });
    console.log('Captured mcp_card.png');
  }

  // 2. 擷取 /sources 的「匯入資料（網頁 URL 擷取）」純抽屜 DOM（0 模糊背景）
  await page.goto(`${BASE}/sources`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: /匯入資料/ }).click();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: /網頁 URL 擷取/ }).click();
  await page.waitForTimeout(400);
  await page.locator('.side-panel').screenshot({ path: join(OUT_DIR, 'url_import_panel.png') });
  console.log('Captured url_import_panel.png');

  // 3. 擷取 /knowledge（面棧）的「健康體檢（Lint）」純抽屜 DOM（0 模糊背景）
  await page.goto(`${BASE}/knowledge`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: '知識庫體檢與版本' }).click();
  await page.waitForTimeout(500);
  await page.locator('.side-panel').screenshot({ path: join(OUT_DIR, 'governance_lint_panel.png') });
  console.log('Captured governance_lint_panel.png');

  // 4. 擷取 /graph（面棧）純圖譜區（先收合側欄並只截 main，徹底消除白邊與「係圖譜」切字）
  await page.goto(`${BASE}/graph`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1600);
  const collapseBtn = page.getByRole('button', { name: /收合側邊欄/ });
  if (await collapseBtn.count()) {
    await collapseBtn.click();
    await page.waitForTimeout(900);
  }
  const graphArea = page.locator('.graph-page, main').first();
  await graphArea.screenshot({ path: join(OUT_DIR, 'mianstack_graph_clean.png') });
  console.log('Captured mianstack_graph_clean.png');

  // 5. 切至內置零售工作區：
  //    (a) 擷取帶真實引用 [1] 與「沉澱為知識」按鈕的真實問答畫面
  //    (b) 擷取「歷史快照與回滾 Diff (v1.0 -> v1.1)」純抽屜 DOM
  await page.request.post(`${BASE}/api/v1/workspaces/PROJECT-RETAIL-SERVICE-KNOWLEDGE/activate`);
  const convRes = await page.request.get(`${BASE}/api/v1/conversations`);
  const convJson = await convRes.json();
  const firstConv = convJson.items?.[0];
  if (firstConv) {
    await page.goto(`${BASE}/chat/${firstConv.conversationId}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(800);
    // 確保捲動到回答底部以清晰展示 [1] 引用與「沉澱為知識」按鈕
    const distillBtn = page.getByRole('button', { name: /沉澱為知識/ }).first();
    if (await distillBtn.count()) {
      await distillBtn.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
    }
    const chatMain = page.locator('.chat-workspace, main').first();
    await chatMain.screenshot({ path: join(OUT_DIR, 'chat_distill_clean.png') });
    console.log('Captured chat_distill_clean.png');
  }

  await page.goto(`${BASE}/knowledge`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: '知識庫體檢與版本' }).click();
  await page.waitForTimeout(500);
  const snapTab = page.getByRole('button', { name: /歷史快照與回滾/ });
  await snapTab.click();
  await page.waitForTimeout(600);
  const diffVisible = await page.getByText('版本差異對比').isVisible().catch(() => false);
  if (!diffVisible) {
    await snapTab.click();
    await page.waitForTimeout(600);
  }
  await page.locator('.side-panel').screenshot({ path: join(OUT_DIR, 'snapshot_diff_panel.png') });
  console.log('Captured snapshot_diff_panel.png');
} finally {
  // 還原啟用工作區為面棧 MianStack
  await page.request.post(`${BASE}/api/v1/workspaces/PROJECT-WS-MIANSTACK/activate`).catch(() => {});
  await browser.close();
}
