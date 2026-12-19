import { createRequire } from 'node:module';
import { join } from 'node:path';

const FRONTEND_PKG =
  'E:/課件資料/【加餐】Obsidian AI知識庫搭建與Agent上下文複用/正課備選-FF-LLM-Wiki/02-項目源碼/FF-LLM-Wiki知識庫（優化版）/frontend/package.json';
const OUT_DIR =
  'E:/課件資料/【加餐】Obsidian AI知識庫搭建與Agent上下文複用/FF-LLM-Wiki_四階段升級介紹影片/assets/screens';
const BASE = 'http://127.0.0.1:8765';
const { chromium } = createRequire(FRONTEND_PKG)('@playwright/test');

const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

try {
  // 1. 擷取 /settings 的 MCP 卡片（切換到 Streamable HTTP 分頁，完全不截斷長路徑且完整顯示 7 項工具）
  await page.goto(`${BASE}/settings`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  const httpTab = page.getByRole('button', { name: /Streamable HTTP/ }).first();
  if (await httpTab.count()) {
    await httpTab.scrollIntoViewIfNeeded();
    await httpTab.click();
    await page.waitForTimeout(300);
  }
  const secs = page.locator('main section');
  const sc = await secs.count();
  for (let i = 0; i < sc; i++) {
    const txt = await secs.nth(i).innerText();
    if (txt.includes('Agent 接取') && txt.includes('即時測試 MCP 連線')) {
      await secs.nth(i).scrollIntoViewIfNeeded();
      await secs.nth(i).screenshot({ path: join(OUT_DIR, 'mcp_card.png') });
      console.log('Captured clean mcp_card.png (Streamable HTTP)');
    }
  }

  // 2. 切至「大模型與 Agent 技術題庫」，開啟已完成的知識生成評估抽屜（1:1 銳利高清）
  await page.request.post(`${BASE}/api/v1/workspaces/PROJECT-WS-1C918DEC5B17/activate`);
  await page.goto(`${BASE}/sources`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  const historyTab = page.getByRole('button', { name: /處理紀錄/ }).first();
  if (await historyTab.count()) {
    await historyTab.click();
    await page.waitForTimeout(500);
  }
  const evalBtn = page.getByRole('button', { name: /檢視評估/ }).first();
  if (await evalBtn.count()) {
    await evalBtn.click();
    await page.waitForTimeout(600);
    await page.locator('.side-panel').screenshot({ path: join(OUT_DIR, 'review_clean_panel.png') });
    console.log('Captured sharp review_clean_panel.png');
  }
} finally {
  await page.request.post(`${BASE}/api/v1/workspaces/PROJECT-WS-MIANSTACK/activate`).catch(() => {});
  await browser.close();
}
