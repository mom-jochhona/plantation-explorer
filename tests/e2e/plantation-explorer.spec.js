import { expect, test } from "@playwright/test";

test("renders the consumer-composed explorer with the modal as a sibling", async ({
  page,
}) => {
  await page.goto("/");

  const explorer = page.locator('[data-test="plantation-explorer"]');

  await expect(explorer).toBeVisible();
  await expect(explorer.locator("filter-panel")).toHaveCount(1);
  await expect(explorer.locator("map-component")).toHaveCount(1);
  await expect(explorer.locator("pit-modal")).toHaveCount(0); // TODO: To be removed
  await expect(page.locator("body > pit-modal")).toHaveCount(1);
  await expect(page.locator('[data-test="map"]')).toBeVisible();
  await expect(
    page.locator('[data-test="original-map-geometry"]'),
  ).toBeAttached();
  await expect(
    page.locator('[data-test="pit-marker"][data-test-id="AVENUE-1"]'),
  ).toBeVisible();
});

test("delegates map initialization and cleanup", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(async () => {
    await customElements.whenDefined("plantation-explorer");
    await customElements.whenDefined("map-component");
  });

  const lifecycle = await page.evaluate(() => {
    const explorer = document.createElement("plantation-explorer");
    const map = document.createElement("map-component");
    const calls = { initialize: 0, destroy: 0 };
    const options = {
      config: {},
      pits: [],
      pitRenderingSpec: {},
      onPitSelect: () => {},
    };

    map.innerHTML = '<svg viewBox="0 0 10 10"></svg>';
    map.initialize = (receivedOptions) => {
      calls.initialize += 1;
      calls.receivedOptions = receivedOptions;
    };
    map.destroy = () => {
      calls.destroy += 1;
    };

    explorer.append(map);
    document.body.append(explorer);
    explorer.initialize(options);
    explorer.destroy();

    return {
      initialize: calls.initialize,
      destroy: calls.destroy,
      receivedOptions: {
        config: calls.receivedOptions.config,
        pits: calls.receivedOptions.pits,
        pitRenderingSpec: calls.receivedOptions.pitRenderingSpec,
        onPitSelect: typeof calls.receivedOptions.onPitSelect,
      },
    };
  });

  expect(lifecycle).toEqual({
    initialize: 1,
    destroy: 1,
    receivedOptions: {
      config: {},
      pits: [],
      pitRenderingSpec: {},
      onPitSelect: "function",
    },
  });
});

test("destroys the initialized map and restores its original SVG", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(async () => {
    await customElements.whenDefined("plantation-explorer");
    await customElements.whenDefined("map-component");
  });

  const cleanup = await page.evaluate(() => {
    const explorer = document.createElement("plantation-explorer");
    const map = document.createElement("map-component");
    const originalSVG = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "svg",
    );
    originalSVG.setAttribute("viewBox", "0 0 10 10");
    map.append(originalSVG);
    explorer.append(map);
    document.body.append(explorer);

    explorer.initialize({
      pits: [],
      onPitSelect: () => {},
    });
    const listenerController = map.eventListenerController;

    explorer.destroy();

    return {
      listenerAborted: listenerController.signal.aborted,
      controllerReleased: map.eventListenerController === null,
      originalSVGRestored: map.firstElementChild === originalSVG,
      renderedMapRemoved: map.querySelector('[data-test="map"]') === null,
    };
  });

  expect(cleanup).toEqual({
    listenerAborted: true,
    controllerReleased: true,
    originalSVGRestored: true,
    renderedMapRemoved: true,
  });
});
