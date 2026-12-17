import { expect, test } from "@playwright/test";

test("question entry keeps its primary content centered and composer anchored", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "從已有資料中獲得可追溯的答案" })).toBeVisible();
  const layout = await page.evaluate(() => {
    const bounds = (selector: string) => {
      const rect = document.querySelector(selector)!.getBoundingClientRect();
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height, center: rect.x + rect.width / 2 };
    };
    return {
      workspace: bounds(".workspace"),
      scroll: bounds(".chat-scroll"),
      welcome: bounds(".chat-welcome"),
      composer: bounds(".composer"),
    };
  });
  const workspaceCenter = layout.workspace.x + layout.workspace.width / 2;
  console.log(JSON.stringify(layout));
  expect(Math.abs(layout.welcome.center - workspaceCenter)).toBeLessThan(12);
  expect(Math.abs(layout.composer.center - workspaceCenter)).toBeLessThan(12);
  expect(layout.composer.y + layout.composer.height).toBeGreaterThan(850);
  await page.screenshot({ path: "test-results/question-entry.png", fullPage: true });
});
