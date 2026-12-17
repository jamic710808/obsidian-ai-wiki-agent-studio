import { expect, test } from "@playwright/test";

test("default entry exposes real cited-question workflow", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("FF - LLM Wiki知識庫", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "從已有資料中獲得可追溯的答案" })).toBeVisible();
  await expect(page.getByRole("button", { name: /推薦問題/ }).first()).toBeVisible();
  await expect(page.getByText("@2026 賦範空間 獨家自研")).toBeVisible();
});

test("source reader and knowledge reader share the working application shell", async ({ page }) => {
  await page.goto("/sources");
  await expect(page.getByRole("heading", { name: "資料與知識生成" })).toBeVisible();
  const firstSource = page.locator(".data-table__row").first();
  await expect(firstSource).toBeVisible();
  await firstSource.click();
  await expect(page.getByText("原始資料 · 唯讀")).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByRole("link", { name: "知識頁面" }).click();
  await expect(page.getByRole("heading", { name: "知識目錄" })).toBeVisible();
  await expect(page.locator(".knowledge-article")).toBeVisible();
  await expect(page.getByText("來源依據").first()).toBeVisible();
});

test("graph and theme controls are available in both color modes", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("button", { name: /深色/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("link", { name: "知識圖譜" }).click();
  await expect(page.getByRole("heading", { name: "知識關係全景" })).toBeVisible();
  await expect(page.locator("canvas")).toBeVisible();
  await expect(page.getByText(/個節點/)).toBeVisible();

  await page.getByRole("link", { name: "設定" }).click();
  await page.getByRole("button", { name: /淺色/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});
