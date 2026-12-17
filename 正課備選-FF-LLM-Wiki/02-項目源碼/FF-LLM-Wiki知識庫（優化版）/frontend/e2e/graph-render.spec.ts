import { expect, test } from "@playwright/test";

test("knowledge graph renders visible WebGL content without runtime errors", async ({ page }) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  for (const themePreference of ["light", "dark"] as const) {
    await page.request.put("/api/v1/settings/appearance", {
      data: { themePreference, reduceMotion: false },
    });
    await page.goto("/graph");
    await expect(page.getByRole("heading", { name: "知識關係圖譜" })).toBeVisible();
    await expect(page.locator("canvas")).toBeVisible();
    await page.waitForTimeout(4000);

    const renderState = await page.locator(".graph-stage").evaluate((element) => ({
      ready: element.getAttribute("data-ready"),
      nodeCount: Number(element.getAttribute("data-node-count")),
      linkCount: Number(element.getAttribute("data-link-count")),
      sceneObjects: Number(element.getAttribute("data-scene-objects")),
      sceneVisible: element.getAttribute("data-scene-visible"),
      meshObjects: Number(element.getAttribute("data-mesh-objects")),
      visibleMeshObjects: Number(element.getAttribute("data-visible-mesh-objects")),
      sceneChildren: element.getAttribute("data-scene-children"),
      positionedNodes: Number(element.getAttribute("data-positioned-nodes")),
      onScreenNodes: Number(element.getAttribute("data-on-screen-nodes")),
      nodesInFrustum: Number(element.getAttribute("data-nodes-in-frustum")),
      maxNodeRadius: Number(element.getAttribute("data-max-node-radius")),
      cameraDistance: Number(element.getAttribute("data-camera-distance")),
      cameraTarget: element.getAttribute("data-camera-target"),
      renderCalls: Number(element.getAttribute("data-render-calls")),
      renderTriangles: Number(element.getAttribute("data-render-triangles")),
      contextLost: element.getAttribute("data-context-lost"),
    }));
    expect(renderState.ready, `${themePreference}: ${JSON.stringify(renderState)}`).toBe("true");
    expect(renderState.nodeCount, `${themePreference}: ${JSON.stringify(renderState)}`).toBe(150);
    expect(renderState.linkCount, `${themePreference}: ${JSON.stringify(renderState)}`).toBe(450);
    expect(renderState.sceneObjects, `${themePreference}: ${JSON.stringify(renderState)}`).toBeGreaterThan(150);
    expect(renderState.positionedNodes, `${themePreference}: ${JSON.stringify(renderState)}`).toBe(150);
    expect(renderState.renderCalls, `${themePreference}: ${JSON.stringify(renderState)}`).toBeGreaterThan(0);
    expect(renderState.renderTriangles, `${themePreference}: ${JSON.stringify(renderState)}`).toBeGreaterThan(10_000);
    expect(renderState.contextLost, `${themePreference}: ${JSON.stringify(renderState)}`).toBe("false");
    await page.screenshot({ path: `test-results/graph-${themePreference}.png`, fullPage: true });

    const orbitButton = page.getByRole("button", { name: "停止旋轉" });
    await orbitButton.click();
    await expect(page.getByRole("button", { name: "自動旋轉" })).toBeVisible();
    const particlesButton = page.getByRole("button", { name: "關係流動" });
    await particlesButton.click();
    await expect(particlesButton).not.toHaveClass(/is-active/);
    await particlesButton.click();
    await expect(particlesButton).toHaveClass(/is-active/);

    await page.getByRole("button", { name: /商品與庫存 19/ }).click();
    await expect.poll(async () => Number(await page.locator(".graph-stage").getAttribute("data-node-count"))).toBe(19);
    await page.getByRole("button", { name: /全部 150/ }).click();
    await expect.poll(async () => Number(await page.locator(".graph-stage").getAttribute("data-node-count"))).toBe(150);
    await page.getByRole("button", { name: "適應畫布" }).click();
  }

  expect(errors, errors.join("\n")).toEqual([]);
  await page.request.put("/api/v1/settings/appearance", {
    data: { themePreference: "light", reduceMotion: false },
  });
});
