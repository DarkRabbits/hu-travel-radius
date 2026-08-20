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

test("flight mode shows global destinations with a complete time bill", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop-only interaction");
  await page.goto("/");

  await page.getByRole("button", { name: "飞机" }).click();
  await page.getByRole("button", { name: "3天" }).click();
  await expect(page.getByText("航空参考模型")).toBeVisible();
  await expect(page.locator(".travel-map__country")).toHaveCount(177);
  await expect(page.locator(".travel-map__admin1-lines")).toHaveAttribute("data-coverage", "global");
  const map = page.getByTestId("travel-map");
  await expect(map).toHaveAttribute("data-zoom", "1");
  await expect(map).toHaveAttribute("data-camera", "globe");
  await expect(map).toHaveAttribute("data-projection", "orthographic");
  await expect(map.locator(".travel-map__globe-surface")).toHaveAttribute("d", /M/);
  await expect(map.getByText("3D 地球", { exact: true })).toBeVisible();

  const tokyoRow = page.locator(".city-row").filter({ hasText: "东京" }).first();
  await expect(tokyoRow).toBeVisible();
  await tokyoRow.click();
  await expect(page.getByRole("heading", { name: "东京" })).toBeVisible();
  await expect(page.getByText("航空估算")).toBeVisible();
  await expect(page.getByText("值机、安检与候机").first()).toBeVisible();
  await expect(page.getByRole("link", { name: /上海机场核验航班/ })).toBeVisible();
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

test("map renders administrative boundaries and scopes trackpad gestures to the map", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "desktop-only interaction");
  await page.goto("/");

  const map = page.getByTestId("travel-map");
  const svg = map.locator(":scope > svg");
  await expect(map.locator(".travel-map__country")).toHaveCount(177);
  const admin1Boundaries = map.locator(".travel-map__admin1-lines");
  await expect(admin1Boundaries).toHaveCount(1);
  await expect(admin1Boundaries).toHaveAttribute("data-coverage", "global");
  await expect(admin1Boundaries).toHaveAttribute("d", /M/);
  expect(Number(await admin1Boundaries.getAttribute("data-admin1-units"))).toBeGreaterThan(4500);
  expect(Number(await admin1Boundaries.getAttribute("data-admin0-units"))).toBeGreaterThan(190);
  await expect(map.locator(".travel-map__province")).toHaveCount(7);
  await expect(map.getByText("江苏")).toBeVisible();

  const bounds = await svg.boundingBox();
  expect(bounds).not.toBeNull();
  const centerX = bounds!.x + bounds!.width * 0.55;
  const centerY = bounds!.y + bounds!.height * 0.48;
  const initialZoom = Number(await map.getAttribute("data-zoom"));
  const pinchPrevented = await svg.evaluate((element, coordinates) => {
    const event = new WheelEvent("wheel", {
      bubbles: true,
      cancelable: true,
      clientX: coordinates.x,
      clientY: coordinates.y,
      ctrlKey: true,
      deltaY: -24,
    });
    element.dispatchEvent(event);
    return event.defaultPrevented;
  }, { x: centerX, y: centerY });
  expect(pinchPrevented).toBe(true);
  await expect.poll(async () => Number(await map.getAttribute("data-zoom"))).toBeGreaterThan(initialZoom);
  await expect(map).toHaveAttribute("data-navigation", "geographic-pan");

  const rotationBeforeTrackpad = Number(await map.getAttribute("data-rotation-lng"));
  const panBeforeTrackpad = Number(await map.getAttribute("data-pan-x"));
  const verticalPanBeforeTrackpad = Number(await map.getAttribute("data-pan-y"));
  const panPrevented = await svg.evaluate((element, coordinates) => {
    const event = new WheelEvent("wheel", {
      bubbles: true,
      cancelable: true,
      clientX: coordinates.x,
      clientY: coordinates.y,
      deltaX: 36,
      deltaY: 18,
    });
    element.dispatchEvent(event);
    return event.defaultPrevented;
  }, { x: centerX, y: centerY });
  expect(panPrevented).toBe(true);
  await expect.poll(async () => Number(await map.getAttribute("data-rotation-lng"))).not.toBe(rotationBeforeTrackpad);
  await expect(map).toHaveAttribute("data-pan-x", String(panBeforeTrackpad));
  await expect(map).toHaveAttribute("data-pan-y", String(verticalPanBeforeTrackpad));
  await expect.poll(async () => admin1Boundaries.getAttribute("d")).toMatch(/M/);

  const outsidePinchPrevented = await page.locator(".control-panel").evaluate((element) => {
    const event = new WheelEvent("wheel", {
      bubbles: true,
      cancelable: true,
      ctrlKey: true,
      deltaY: -24,
    });
    element.dispatchEvent(event);
    return event.defaultPrevented;
  });
  expect(outsidePinchPrevented).toBe(false);

  const rotationBeforeDrag = Number(await map.getAttribute("data-rotation-lng"));
  const panBeforeDrag = Number(await map.getAttribute("data-pan-x"));
  await page.mouse.move(bounds!.x + bounds!.width * 0.72, bounds!.y + bounds!.height * 0.68);
  await page.mouse.down();
  await page.mouse.move(bounds!.x + bounds!.width * 0.78, bounds!.y + bounds!.height * 0.68, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => Number(await map.getAttribute("data-rotation-lng"))).not.toBe(rotationBeforeDrag);
  await expect(map).toHaveAttribute("data-pan-x", String(panBeforeDrag));

  await page.getByRole("button", { name: "查看全球" }).click();
  await expect(map).toHaveAttribute("data-zoom", "1");
  await expect(map).toHaveAttribute("data-camera", "globe");
  await expect(map).toHaveAttribute("data-globe", "true");
  await expect(map).toHaveAttribute("data-navigation", "rotate");
  await expect(admin1Boundaries).toBeVisible();
  expect(await admin1Boundaries.getAttribute("data-detailed")).toBeNull();

  const globalRotationBefore = Number(await map.getAttribute("data-rotation-lng"));
  const globalPanBefore = Number(await map.getAttribute("data-pan-x"));
  const globeWheelPrevented = await svg.evaluate((element, coordinates) => {
    const event = new WheelEvent("wheel", {
      bubbles: true,
      cancelable: true,
      clientX: coordinates.x,
      clientY: coordinates.y,
      deltaX: 30,
      deltaY: 0,
    });
    element.dispatchEvent(event);
    return event.defaultPrevented;
  }, { x: centerX, y: centerY });
  expect(globeWheelPrevented).toBe(true);
  await expect.poll(async () => Number(await map.getAttribute("data-rotation-lng"))).not.toBe(globalRotationBefore);
  await expect(map).toHaveAttribute("data-pan-x", String(globalPanBefore));
  await expect.poll(async () => admin1Boundaries.getAttribute("d")).toMatch(/M/);

  const dragRotationBefore = Number(await map.getAttribute("data-rotation-lng"));
  const globeDragX = bounds!.x + bounds!.width * 0.24;
  const globeDragY = bounds!.y + bounds!.height * 0.54;
  await page.mouse.move(globeDragX, globeDragY);
  await page.mouse.down();
  await page.mouse.move(globeDragX + 70, globeDragY + 12, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => Number(await map.getAttribute("data-rotation-lng"))).not.toBe(dragRotationBefore);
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
