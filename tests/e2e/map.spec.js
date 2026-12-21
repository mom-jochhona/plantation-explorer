import { expect, test } from "./fixtures.js";

const mapSelector = '[data-test="map"]';

async function readViewBox(map) {
  return map.evaluate((svg) =>
    svg.getAttribute("viewBox").split(/\s+/).map(Number),
  );
}

async function svgPointAt(map, clientX, clientY) {
  return map.evaluate(
    (svg, point) => {
      const screenPoint = svg.createSVGPoint();
      screenPoint.x = point.x;
      screenPoint.y = point.y;
      const localPoint = screenPoint.matrixTransform(
        svg.getScreenCTM().inverse(),
      );

      return { x: localPoint.x, y: localPoint.y };
    },
    { x: clientX, y: clientY },
  );
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(mapSelector)).toBeVisible();
  await expect(page.locator('[data-test="pit-marker"]').first()).toBeVisible();
});

test("renders the library attribution as a fixed map overlay", async ({
  page,
}) => {
  const attribution = page.getByText("mom-jochhona/plantation-explorer", {
    exact: true,
  });
  const mapComponent = page.locator("map-component");

  await expect(attribution).toBeVisible();
  await expect(attribution).toHaveAttribute(
    "href",
    "https://github.com/mom-jochhona/plantation-explorer",
  );
  await expect(page.locator('[data-test="code-attribution"]')).toContainText(
    "powered by",
  );
  await expect(page.locator(".site-footer")).toHaveCount(0);

  const initialBounds = await mapComponent
    .locator(".map-attribution")
    .boundingBox();

  await page.getByRole("button", { name: "Zoom in" }).click();

  const zoomedBounds = await mapComponent
    .locator(".map-attribution")
    .boundingBox();

  expect(zoomedBounds.x).toBe(initialBounds.x);
  expect(zoomedBounds.y).toBe(initialBounds.y);
});

test("renders accessible SVG pit markers", async ({ page }) => {
  const markers = page.locator('[data-test="pit-marker"]');

  await expect(markers).not.toHaveCount(0);
  await expect(markers.first()).toHaveAttribute("role", "button");
  await expect(markers.first()).toHaveAttribute("aria-label", /^Open pit .+/);
  await expect(markers.first()).toHaveAttribute("data-index", "0");
});

test("zoom controls change the SVG viewBox and reset restores the initial view", async ({
  page,
}) => {
  const map = page.locator(mapSelector);
  const initialViewBox = await readViewBox(map);

  await page.getByRole("button", { name: "Zoom in" }).click();
  expect((await readViewBox(map))[2]).toBeLessThan(initialViewBox[2]);

  await page.getByRole("button", { name: "Zoom out" }).click();
  await page.getByRole("button", { name: "Reset zoom" }).click();

  expect(await readViewBox(map)).toEqual(initialViewBox);
});

test("pointer dragging pans the map using real browser SVG geometry", async ({
  page,
}) => {
  const map = page.locator(mapSelector);
  const bounds = await map.boundingBox();
  const initialViewBox = await readViewBox(map);
  const start = {
    x: bounds.x + bounds.width * 0.7,
    y: bounds.y + bounds.height * 0.7,
  };

  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 80, start.y + 45, { steps: 5 });
  await page.mouse.up();

  const nextViewBox = await readViewBox(map);
  expect(
    nextViewBox.some((value, index) => value !== initialViewBox[index]),
  ).toBe(true);
});

test("Ctrl-wheel zoom keeps the SVG point beneath the pointer stationary", async ({
  page,
}) => {
  const map = page.locator(mapSelector);
  const bounds = await map.boundingBox();
  const pointer = {
    x: bounds.x + bounds.width * 0.37,
    y: bounds.y + bounds.height * 0.43,
  };
  const pointBefore = await svgPointAt(map, pointer.x, pointer.y);

  await map.evaluate((svg, point) => {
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

  const pointAfter = await svgPointAt(map, pointer.x, pointer.y);
  // SVG viewBox values are serialized as decimal attributes, so allow
  // less than half an SVG unit of rounding error in the inverse transform.
  expect(pointAfter.x).toBeCloseTo(pointBefore.x, 0);
  expect(pointAfter.y).toBeCloseTo(pointBefore.y, 0);
});

test("ordinary wheel events do not zoom the map", async ({ page }) => {
  const map = page.locator(mapSelector);
  const initialViewBox = await readViewBox(map);
  const bounds = await map.boundingBox();

  await map.evaluate((svg, bounds) => {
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

  expect(await readViewBox(map)).toEqual(initialViewBox);
});

test("activating a marker opens the pit dialog", async ({ page }) => {
  await page.locator('[data-test="pit-marker"]').first().click();

  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("button", { name: "Close" })).toBeFocused();
});

test("pit markers can be activated from the keyboard", async ({ page }) => {
  await page.locator('[data-test="pit-marker"]').first().focus();
  await page.keyboard.press("Enter");

  await expect(page.getByRole("dialog")).toBeVisible();
});

test("renders marker styles and names from the actual plantation data", async ({
  page,
}) => {
  const healthyMarker = page.locator(
    '[data-test="pit-marker"][aria-label*="AVENUE-1"]',
  );
  const emptyMarker = page
    .locator('[data-test="pit-marker"][aria-label*="empty pit"]')
    .first();

  await expect(healthyMarker).toHaveAttribute("fill", "#32b900");
  await expect(healthyMarker).toHaveAttribute("stroke", "#17212b");
  await expect(emptyMarker).toHaveAttribute("fill", "#ffffff");
  await expect(emptyMarker).toHaveAttribute("aria-label", /status empty/);
});

test("zoom controls are exposed as an accessible control group", async ({
  page,
}) => {
  const zoomControls = page.getByRole("group", { name: "Map zoom controls" });

  await expect(zoomControls).toBeVisible();
  await expect(zoomControls.getByRole("button")).toHaveCount(3);
});

test("zoom controls enforce their minimum and maximum levels", async ({
  page,
}) => {
  const map = page.locator(mapSelector);
  const initialViewBox = await readViewBox(map);

  for (let index = 0; index < 30; index += 1) {
    await page.locator('[data-test="zoom-in"]').click();
  }

  expect((await readViewBox(map))[2]).toBeCloseTo(initialViewBox[2] / 10);

  for (let index = 0; index < 60; index += 1) {
    await page.locator('[data-test="zoom-out"]').click();
  }

  expect((await readViewBox(map))[2]).toBeCloseTo(initialViewBox[2] / 0.5);
});
