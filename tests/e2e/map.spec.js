import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('[data-test="map"]')).toBeVisible();
  await expect(
    page.locator('[data-test="pit-marker"][data-test-id="AVENUE-1"]'),
  ).toBeVisible();
});

test("renders the library attribution as a fixed map overlay", async ({
  page,
}) => {
  await expect(page.locator('[data-test="library-attribution"]')).toBeVisible();
  await expect(
    page.locator('[data-test="library-attribution-link"]'),
  ).toHaveAttribute(
    "href",
    "https://github.com/mom-jochhona/plantation-explorer",
  );
  await expect(page.locator('[data-test="library-attribution"]')).toContainText(
    "Powered by",
  );

  const initialBounds = await page
    .locator('[data-test="library-attribution"]')
    .boundingBox();

  await page.locator('[data-test="zoom-in"]').click();

  const zoomedBounds = await page
    .locator('[data-test="library-attribution"]')
    .boundingBox();

  expect(zoomedBounds.x).toBe(initialBounds.x);
  expect(zoomedBounds.y).toBe(initialBounds.y);
});

test("renders accessible SVG pit markers", async ({ page }) => {
  await expect(page.locator('[data-test="pit-marker"]')).not.toHaveCount(0);
  await expect(
    page.locator('[data-test="pit-marker"][data-test-id="AVENUE-1"]'),
  ).toHaveAttribute("role", "button");
  await expect(
    page.locator('[data-test="pit-marker"][data-test-id="AVENUE-1"]'),
  ).toHaveAttribute("aria-label", /^Open pit .+/);
  await expect(
    page.locator('[data-test="pit-marker"][data-test-id="AVENUE-1"]'),
  ).toHaveAttribute("data-index", "0");
});

test("zooming in reduces the SVG viewBox", async ({ page }) => {
  const initialViewBox = await page
    .locator('[data-test="map"]')
    .evaluate((svg) => svg.getAttribute("viewBox").split(/\s+/).map(Number));

  await page.locator('[data-test="zoom-in"]').click();

  const zoomedViewBox = await page
    .locator('[data-test="map"]')
    .evaluate((svg) => svg.getAttribute("viewBox").split(/\s+/).map(Number));

  expect(zoomedViewBox[2]).toBeLessThan(initialViewBox[2]);
});

test("zooming out increases the SVG viewBox", async ({ page }) => {
  const initialViewBox = await page
    .locator('[data-test="map"]')
    .evaluate((svg) => svg.getAttribute("viewBox").split(/\s+/).map(Number));

  await page.locator('[data-test="zoom-out"]').click();

  const zoomedOutViewBox = await page
    .locator('[data-test="map"]')
    .evaluate((svg) => svg.getAttribute("viewBox").split(/\s+/).map(Number));

  expect(zoomedOutViewBox[2]).toBeGreaterThan(initialViewBox[2]);
});

test("resetting zoom restores the initial SVG viewBox", async ({ page }) => {
  const initialViewBox = await page
    .locator('[data-test="map"]')
    .evaluate((svg) => svg.getAttribute("viewBox").split(/\s+/).map(Number));

  await page.locator('[data-test="zoom-in"]').click();
  await page.locator('[data-test="zoom-reset"]').click();

  const resetViewBox = await page
    .locator('[data-test="map"]')
    .evaluate((svg) => svg.getAttribute("viewBox").split(/\s+/).map(Number));

  expect(resetViewBox).toEqual(initialViewBox);
});

test("pointer dragging pans the map using real browser SVG geometry", async ({
  page,
}) => {
  const bounds = await page.locator('[data-test="map"]').boundingBox();
  const initialViewBox = await page
    .locator('[data-test="map"]')
    .evaluate((svg) => svg.getAttribute("viewBox").split(/\s+/).map(Number));
  const start = {
    x: bounds.x + bounds.width * 0.7,
    y: bounds.y + bounds.height * 0.7,
  };

  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 80, start.y + 45, { steps: 5 });
  await page.mouse.up();

  const nextViewBox = await page
    .locator('[data-test="map"]')
    .evaluate((svg) => svg.getAttribute("viewBox").split(/\s+/).map(Number));
  expect(
    nextViewBox.some((value, index) => value !== initialViewBox[index]),
  ).toBe(true);
});

test("Ctrl-wheel zoom keeps the SVG point beneath the pointer stationary", async ({
  page,
}) => {
  const bounds = await page.locator('[data-test="map"]').boundingBox();
  const pointer = {
    x: bounds.x + bounds.width * 0.37,
    y: bounds.y + bounds.height * 0.43,
  };
  const pointBefore = await page
    .locator('[data-test="map"]')
    .evaluate((svg, point) => {
      const screenPoint = svg.createSVGPoint();
      screenPoint.x = point.x;
      screenPoint.y = point.y;
      const localPoint = screenPoint.matrixTransform(
        svg.getScreenCTM().inverse(),
      );

      return { x: localPoint.x, y: localPoint.y };
    }, pointer);

  await page.locator('[data-test="map"]').evaluate((svg, point) => {
    svg.dispatchEvent(
      new svg.ownerDocument.defaultView.WheelEvent("wheel", {
        bubbles: true,
        cancelable: true,
        ctrlKey: true,
        deltaY: -120,
        clientX: point.x,
        clientY: point.y,
      }),
    );
  }, pointer);

  const pointAfter = await page
    .locator('[data-test="map"]')
    .evaluate((svg, point) => {
      const screenPoint = svg.createSVGPoint();
      screenPoint.x = point.x;
      screenPoint.y = point.y;
      const localPoint = screenPoint.matrixTransform(
        svg.getScreenCTM().inverse(),
      );

      return { x: localPoint.x, y: localPoint.y };
    }, pointer);

  // SVG viewBox values are serialized as decimal attributes, so allow
  // less than half an SVG unit of rounding error in the inverse transform.
  expect(pointAfter.x).toBeCloseTo(pointBefore.x, 0);
  expect(pointAfter.y).toBeCloseTo(pointBefore.y, 0);
});

test("ordinary wheel events do not zoom the map", async ({ page }) => {
  const initialViewBox = await page
    .locator('[data-test="map"]')
    .evaluate((svg) => svg.getAttribute("viewBox").split(/\s+/).map(Number));
  const bounds = await page.locator('[data-test="map"]').boundingBox();

  await page.locator('[data-test="map"]').evaluate((svg, bounds) => {
    svg.dispatchEvent(
      new svg.ownerDocument.defaultView.WheelEvent("wheel", {
        bubbles: true,
        cancelable: true,
        deltaY: -120,
        clientX: bounds.x + bounds.width / 2,
        clientY: bounds.y + bounds.height / 2,
      }),
    );
  }, bounds);

  const nextViewBox = await page
    .locator('[data-test="map"]')
    .evaluate((svg) => svg.getAttribute("viewBox").split(/\s+/).map(Number));
  expect(nextViewBox).toEqual(initialViewBox);
});

test("activating a marker opens the pit dialog", async ({ page }) => {
  await page
    .locator('[data-test="pit-marker"][data-test-id="AVENUE-1"]')
    .click();

  await expect(page.locator('[data-test="pit-dialog"]')).toBeVisible();
  await expect(page.locator('[data-test="modal-close"]')).toBeFocused();
});

test("pit markers can be activated from the keyboard", async ({ page }) => {
  await page
    .locator('[data-test="pit-marker"][data-test-id="AVENUE-1"]')
    .focus();
  await page.keyboard.press("Enter");

  await expect(page.locator('[data-test="pit-dialog"]')).toBeVisible();
});

test("renders healthy marker styles from the plantation data", async ({
  page,
}) => {
  const healthyMarker = page.locator(
    '[data-test="pit-marker"][aria-label^="Open pit AVENUE-1"]',
  );

  await expect(healthyMarker).toHaveAttribute("data-status", "healthy");
  await expect(healthyMarker).toHaveAttribute("fill", "#32b900");
  await expect(healthyMarker).toHaveAttribute("stroke", "#17212b");
});

test("renders empty markers from the plantation data", async ({ page }) => {
  const emptyMarker = page.locator(
    '[data-test="pit-marker"][aria-label^="Open pit R4-2"]',
  );

  await expect(emptyMarker).toHaveAttribute("data-status", "empty");
  await expect(emptyMarker).toHaveAttribute("fill", "#ffffff");
  await expect(emptyMarker).toHaveAttribute("aria-label", /status empty/);
});

test("zoom controls are exposed as an accessible control group", async ({
  page,
}) => {
  await expect(page.locator('[data-test="zoom-controls"]')).toBeVisible();
  await expect(
    page.locator(
      '[data-test="zoom-in"], [data-test="zoom-out"], [data-test="zoom-reset"]',
    ),
  ).toHaveCount(3);
});

test("zoom controls enforce their minimum and maximum levels", async ({
  page,
}) => {
  const initialViewBox = await page
    .locator('[data-test="map"]')
    .evaluate((svg) => svg.getAttribute("viewBox").split(/\s+/).map(Number));

  for (let index = 0; index < 30; index += 1) {
    await page.locator('[data-test="zoom-in"]').click();
  }

  const minimumViewBox = await page
    .locator('[data-test="map"]')
    .evaluate((svg) => svg.getAttribute("viewBox").split(/\s+/).map(Number));
  expect(minimumViewBox[2]).toBeCloseTo(initialViewBox[2] / 10);

  for (let index = 0; index < 60; index += 1) {
    await page.locator('[data-test="zoom-out"]').click();
  }

  const maximumViewBox = await page
    .locator('[data-test="map"]')
    .evaluate((svg) => svg.getAttribute("viewBox").split(/\s+/).map(Number));
  expect(maximumViewBox[2]).toBeCloseTo(initialViewBox[2] / 0.5);
});
