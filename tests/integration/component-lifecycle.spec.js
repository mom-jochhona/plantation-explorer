import { expect, test } from "@playwright/test";

const helperPath = new URL(
  "./component-lifecycle-test-helpers.js",
  import.meta.url,
).pathname;

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => customElements.whenDefined("map-component"));
  await expect(
    page.locator('[data-test="map-component"] [data-test="map"]'),
  ).toBeAttached();
});

test("modal destroy restores the background inert state", async ({ page }) => {
  const result = await page.evaluate(async (path) => {
    const { pits } = await import(`/@fs${path}`);
    const background = document.querySelector('[data-test="map-component"]');
    background.inert = true;

    const modal = document.querySelector("pit-modal").initialize({
      root: document,
      pits,
      backgroundElements: [background],
      resetUrl: (path) => new URL(path, location.href),
      getPurposeUrl: (purpose) => {
        const url = new URL(location.href);
        url.searchParams.set("purpose", purpose);
        return url;
      },
      getPurposeNavigationUrl: (event, { root, location }) => {
        const link = event.target?.closest?.("a[data-router-link]");
        if (!link || !root.contains(link)) return null;
        return new URL(link.getAttribute("href"), location.href);
      },
      navigateTo: () => {},
      onClose: () => {},
      onPitNavigate: () => {},
    });

    modal.open(0);
    const inertWhileOpen = background.inert;
    modal.destroy();
    modal.destroy();

    return {
      inertWhileOpen,
      inertAfterDestroy: background.inert,
      modalHiddenAfterDestroy:
        document
          .querySelector('[data-test="pit-modal"]')
          .getAttribute("aria-hidden") === "true",
    };
  }, helperPath);

  expect(result).toEqual({
    inertWhileOpen: true,
    inertAfterDestroy: true,
    modalHiddenAfterDestroy: true,
  });
});

test("modal destroy removes its interaction listeners", async ({ page }) => {
  const result = await page.evaluate(async (path) => {
    const { pits } = await import(`/@fs${path}`);
    const modalElement = document.querySelector('[data-test="pit-modal"]');
    const background = document.querySelector('[data-test="map-component"]');
    let closeCalls = 0;
    let navigationCalls = 0;

    const modal = document.querySelector("pit-modal").initialize({
      root: document,
      pits,
      backgroundElements: [background],
      resetUrl: (path) => new URL(path, location.href),
      getPurposeUrl: (purpose) => {
        const url = new URL(location.href);
        url.searchParams.set("purpose", purpose);
        return url;
      },
      getPurposeNavigationUrl: (event, { root, location }) => {
        const link = event.target?.closest?.("a[data-router-link]");
        if (!link || !root.contains(link)) return null;
        return new URL(link.getAttribute("href"), location.href);
      },
      navigateTo: () => {},
      onClose: () => closeCalls++,
      onPitNavigate: () => navigationCalls++,
    });

    modal.open(0);
    modal.destroy();
    modal.destroy();
    modal.open(1);
    modal.close();
    modalElement.querySelector('[data-test="modal-close"]').click();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));

    return {
      closeCalls,
      navigationCalls,
      modalHidden: modalElement.getAttribute("aria-hidden") === "true",
    };
  }, helperPath);

  expect(result).toEqual({
    closeCalls: 0,
    navigationCalls: 0,
    modalHidden: true,
  });
});

test("map reinitialization restores the original viewBox after panning", async ({
  page,
}) => {
  const start = await page.evaluate(async (path) => {
    const { pits } = await import(`/@fs${path}`);
    const root = document.querySelector('[data-test="map-component"]');
    const options = {
      root,
      pits,
      onPitSelect: () => {},
    };

    root.initialize(options);

    const svg = root.querySelector('[data-test="map"]');
    const originalViewBox = svg.getAttribute("viewBox");
    const bounds = svg.getBoundingClientRect();

    window.__mapLifecycleTest = { options, root, originalViewBox };

    return {
      x: bounds.left + bounds.width / 2,
      y: bounds.top + bounds.height / 2,
    };
  }, helperPath);

  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 40, start.y + 30, { steps: 3 });
  await page.mouse.up();

  const result = await page.evaluate(() => {
    const { options, root, originalViewBox } = window.__mapLifecycleTest;
    const viewBoxAfterPan = root
      .querySelector('[data-test="map"]')
      .getAttribute("viewBox");

    root.destroy();
    root.initialize(options);

    const viewBoxAfterReinitialize = root
      .querySelector('[data-test="map"]')
      .getAttribute("viewBox");

    root.destroy();
    delete window.__mapLifecycleTest;

    return { originalViewBox, viewBoxAfterPan, viewBoxAfterReinitialize };
  });

  expect(result.viewBoxAfterPan).not.toBe(result.originalViewBox);
  expect(result.viewBoxAfterReinitialize).toBe(result.originalViewBox);
});
