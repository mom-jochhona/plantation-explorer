import { expect, test } from "@playwright/test";

async function loadApplication(page) {
  await page.goto("/");
  await page.evaluate(() => customElements.whenDefined("plantation-explorer"));
}

test("mounts the explorer root and initializes its child components", async ({
  page,
}) => {
  await loadApplication(page);

  await expect(page.locator('[data-test="plantation-explorer"]')).toBeVisible();
  await expect(page.locator('[data-test="map-component"]')).toBeVisible();
  await expect(page.locator('[data-test="map"]')).toBeVisible();
  await expect(
    page.locator('[data-test="original-map-geometry"]'),
  ).toBeAttached();
  await expect(
    page.locator('[data-test="pit-marker"][data-test-id="AVENUE-1"]'),
  ).toBeVisible();
  await expect(page.locator('[data-test="filters-panel"]')).toBeAttached();
  await expect(page.locator('[data-test="pit-modal"]')).toBeAttached();
});

test("tears down and reinitializes the explorer when disconnected and reconnected", async ({
  page,
}) => {
  await loadApplication(page);

  const initialViewBox = await page
    .locator('[data-test="map"]')
    .getAttribute("viewBox");

  await page.locator('[data-test="plantation-explorer"]').evaluate((root) => {
    root.remove();
    document.querySelector('[data-test="app-body"]').append(root);
  });

  await expect(page.locator('[data-test="map"]')).toBeVisible();
  await expect(
    page.locator('[data-test="pit-marker"][data-test-id="AVENUE-1"]'),
  ).toBeVisible();

  await page.locator('[data-test="zoom-in"]').click();

  await expect
    .poll(() => page.locator('[data-test="map"]').getAttribute("viewBox"))
    .not.toBe(initialViewBox);
});

test("configuring a disconnected explorer does not initialize it", async ({
  page,
}) => {
  await loadApplication(page);

  const initializeCalls = await page.evaluate(() => {
    const element = document.createElement("plantation-explorer");
    let calls = 0;

    element.initialize = () => {
      calls += 1;
    };

    element.configure({ pits: [] });

    return calls;
  });

  expect(initializeCalls).toBe(0);
});

test("connecting a configured explorer initializes it", async ({ page }) => {
  await loadApplication(page);

  const initializeCalls = await page.evaluate(() => {
    const element = document.createElement("plantation-explorer");
    let calls = 0;

    element.initialize = () => {
      calls += 1;
    };

    element.configure({ pits: [] });
    document.body.append(element);
    element.remove();

    return calls;
  });

  expect(initializeCalls).toBe(1);
});

test("disconnecting an explorer destroys its application", async ({ page }) => {
  await loadApplication(page);

  const destroyCalls = await page.evaluate(() => {
    const element = document.createElement("plantation-explorer");
    let calls = 0;

    element.initialize = () => {
      element.application = {
        destroy() {
          calls += 1;
        },
      };
    };

    element.configure({ pits: [] });
    document.body.append(element);
    element.remove();

    return calls;
  });

  expect(destroyCalls).toBe(1);
});

test("reconnecting an explorer initializes it again", async ({ page }) => {
  await loadApplication(page);

  const lifecycle = await page.evaluate(() => {
    const element = document.createElement("plantation-explorer");
    let initializeCalls = 0;

    element.initialize = () => {
      initializeCalls += 1;
      element.application = {
        destroy() {},
      };
    };

    element.configure({ pits: [] });
    document.body.append(element);
    element.remove();
    document.body.append(element);
    element.remove();

    return initializeCalls;
  });

  expect(lifecycle).toBe(2);
});
