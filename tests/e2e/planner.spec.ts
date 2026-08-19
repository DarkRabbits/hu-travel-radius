import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("desktop main flow keeps map, list and detail in sync", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop-only interaction");
  await page.goto("/");

  await expect(page).toHaveTitle(/沪的周边游/);
  await expect(page.getByTestId("travel-map")).toBeVisible();
  await expect(page.locator(".city-results__count")).toBeVisible();
  await expect(page.getByRole("slider", { name: /一共能安排多久/ })).toHaveValue("12");

  const suzhouRow = page.locator(".city-row").filter({ hasText: "苏州" }).first();
  await expect(suzhouRow).toBeVisible();
  await suzhouRow.click();

  await expect(page.getByRole("heading", { name: "苏州" })).toBeVisible();
  await expect(page.getByText("预计往返")).toBeVisible();
  await expect(page.getByText("目的地可停留")).toBeVisible();
  await expect(page.getByRole("link", { name: /高德核验路线/ })).toBeVisible();

  await page.getByRole("button", { name: "返回城市列表" }).click();
  await expect(page.locator(".city-row").filter({ hasText: "苏州" }).first()).toBeVisible();
});

test("changing the time budget and transport mode recalculates results", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop-only interaction");
  await page.goto("/");

  const initialText = await page.locator(".city-results__count").textContent();
  const initialCount = Number(initialText?.match(/\d+/)?.[0] ?? 0);
  await page.getByRole("button", { name: "6h" }).click();
  await expect(page.getByRole("slider", { name: /一共能安排多久/ })).toHaveValue("6");
  const shorterText = await page.locator(".city-results__count").textContent();
  const shorterCount = Number(shorterText?.match(/\d+/)?.[0] ?? 0);
  expect(shorterCount).toBeLessThan(initialCount);

  await page.getByRole("button", { name: "高铁·动车" }).click();
  await expect(page.getByLabel("计划出发")).toBeVisible();
  await expect(page.getByText("铁路参考时长")).toBeVisible();
});

test("mobile controls and result sheet remain operable", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "mobile-only interaction");
  await page.goto("/");

  const filterButton = page.getByRole("button", { name: "调整出行条件" });
  await expect(filterButton).toBeVisible();
  await filterButton.click();
  await expect(page.getByLabel("上海出发点")).toBeVisible();

  await page.getByRole("button", { name: "收起出行条件" }).click();
  const sheetButton = page.getByRole("button", { name: "展开城市结果" });
  await sheetButton.click();
  await expect(page.getByRole("button", { name: "收起城市结果" })).toBeVisible();
  await expect(page.locator(".city-row").first()).toBeVisible();
});

test("custom coordinates can be saved as a favorite origin", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop-only interaction");
  await page.goto("/");

  const originInput = page.getByRole("combobox", { name: "上海出发点" });
  await originInput.fill("121.4997, 31.2397");
  await page.getByRole("button", { name: "定位出发点" }).click();
  await expect(page.getByText("从自定义出发点出发，至少停留2小时")).toBeVisible();

  await page.getByRole("button", { name: "收藏自定义出发点为常用地点" }).click();
  await expect(page.getByRole("status").filter({ hasText: "已将自定义出发点收藏" })).toBeVisible();

  await page.reload();
  const favorites = page.getByLabel("常用出发点");
  await expect(favorites.getByRole("button", { name: "自定义出发点" })).toBeVisible();
  await favorites.getByRole("button", { name: "自定义出发点" }).click();
  await expect(page.getByText("从自定义出发点出发，至少停留2小时")).toBeVisible();
});

test("map renders administrative boundaries and supports trackpad gestures", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop-only interaction");
  await page.goto("/");

  const map = page.getByTestId("travel-map");
  const svg = map.locator(":scope > svg");
  await expect(map.locator(".travel-map__province")).toHaveCount(7);
  await expect(map.getByText("江苏")).toBeVisible();

  const bounds = await svg.boundingBox();
  expect(bounds).not.toBeNull();
  const centerX = bounds!.x + bounds!.width * 0.55;
  const centerY = bounds!.y + bounds!.height * 0.48;
  const initialZoom = Number(await map.getAttribute("data-zoom"));
  await svg.dispatchEvent("wheel", { deltaY: -24, ctrlKey: true, clientX: centerX, clientY: centerY });
  await expect.poll(async () => Number(await map.getAttribute("data-zoom"))).toBeGreaterThan(initialZoom);

  const panBeforeTrackpad = Number(await map.getAttribute("data-pan-x"));
  await svg.dispatchEvent("wheel", { deltaX: 36, deltaY: 18, clientX: centerX, clientY: centerY });
  await expect.poll(async () => Number(await map.getAttribute("data-pan-x"))).not.toBe(panBeforeTrackpad);

  const panBeforeDrag = Number(await map.getAttribute("data-pan-x"));
  await page.mouse.move(bounds!.x + bounds!.width * 0.72, bounds!.y + bounds!.height * 0.68);
  await page.mouse.down();
  await page.mouse.move(bounds!.x + bounds!.width * 0.78, bounds!.y + bounds!.height * 0.68, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => Number(await map.getAttribute("data-pan-x"))).not.toBe(panBeforeDrag);
});

test("default view has no serious accessibility violations", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "single accessibility scan");
  await page.goto("/");

  const scan = await new AxeBuilder({ page }).analyze();
  const serious = scan.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(serious).toEqual([]);
});
