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
  // 1. 截 /settings 兩張獨立卡片
  await page.goto(`${BASE}/settings`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  const secs = page.locator('main section');
  const sc = await secs.count();
  for (let i = 0; i < sc; i++) {
    const txt = await secs.nth(i).innerText();
    if (txt.includes('管理或新建工作區')) {
      await secs.nth(i).scrollIntoViewIfNeeded();
      await secs.nth(i).screenshot({ path: join(OUT_DIR, 'workspaces_card.png') });
      console.log('Captured workspaces_card.png');
    }
    if (txt.includes('Agent 接取') && txt.includes('即時測試 MCP 連線')) {
      await secs.nth(i).scrollIntoViewIfNeeded();
      await secs.nth(i).screenshot({ path: join(OUT_DIR, 'mcp_card.png') });
      console.log('Captured mcp_card.png');
    }
  }

  // 2. 點開面棧工作區側邊欄最近對話，拍出含 [1] 與「沉澱為知識」按鈕實拍畫面
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  const recentBtn = page.locator('aside a, aside button').filter({ hasText: /向量|RAG|多輪/ }).first();
  if (await recentBtn.count()) {
    await recentBtn.click();
    await page.waitForTimeout(900);
    const distillBtn = page.getByRole('button', { name: /沉澱為知識/ }).first();
    if (await distillBtn.count()) {
      await distillBtn.scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      console.log('Distill button visible!');
    }
    await page.locator('.chat-workspace').screenshot({ path: join(OUT_DIR, 'chat_distill_clean.png') });
    console.log('Captured chat_distill_clean.png');
  } else {
    console.log('No recent conversation item found');
  }
} finally {
  await browser.close();
}
