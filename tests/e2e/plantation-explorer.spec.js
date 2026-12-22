import { expect, test } from "@playwright/test";

test("mounts the explorer root and initializes its child components", async ({
  page,
}) => {
  await page.goto("/");

  await expect(page.locator('[data-test="plantation-explorer"]')).toBeVisible();
  await expect(page.locator('[data-test="map-component"]')).toBeVisible();
  await expect(page.locator('[data-test="map"]')).toBeVisible();
  await expect(
    page.locator('[data-test="map"] #original-map-geometry'),
  ).toBeAttached();
  await expect(page.locator('[data-test="pit-marker"]').first()).toBeVisible();
  await expect(page.locator('[data-test="filters-panel"]')).toBeAttached();
  await expect(page.locator('[data-test="pit-modal"]')).toBeAttached();
});

test("tears down and reinitializes the explorer when disconnected and reconnected", async ({
  page,
}) => {
  await page.goto("/");

  const initialViewBox = await page
    .locator('[data-test="map"]')
    .getAttribute("viewBox");

  await page.locator('[data-test="plantation-explorer"]').evaluate((root) => {
    root.remove();
    document.querySelector('[data-test="app-body"]').append(root);
  });

  await expect(page.locator('[data-test="map"]')).toBeVisible();
  await expect(page.locator('[data-test="pit-marker"]').first()).toBeVisible();

  await page.locator('[data-test="zoom-in"]').click();

  await expect
    .poll(() => page.locator('[data-test="map"]').getAttribute("viewBox"))
    .not.toBe(initialViewBox);
});
test("honours the custom element configure, connect, and disconnect lifecycle", async ({
  page,
}) => {
  await page.goto("/");

  const lifecycle = await page.evaluate(() => {
    const element = document.createElement("plantation-explorer");
    const calls = { initialize: 0, destroy: 0 };

    element.initialize = () => {
      calls.initialize += 1;
      element.application = {
        destroy() {
          calls.destroy += 1;
        },
      };
    };

    element.configure({ pits: [] });
    const beforeConnect = calls.initialize;

    document.body.append(element);
    const afterConnect = calls.initialize;

    element.remove();
    const afterDisconnect = calls.destroy;

    document.body.append(element);
    const afterReconnect = calls.initialize;

    element.remove();

    return { beforeConnect, afterConnect, afterDisconnect, afterReconnect };
  });

  expect(lifecycle).toEqual({
    beforeConnect: 0,
    afterConnect: 1,
    afterDisconnect: 1,
    afterReconnect: 2,
  });
});
