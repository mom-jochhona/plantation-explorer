import { expect, test } from "@playwright/test";

const helperPath = new URL(
  "./component-lifecycle-test-helpers.js",
  import.meta.url,
).pathname;

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("map destroy removes marker selection listeners", async ({ page }) => {
  const result = await page.evaluate(async (path) => {
    const { pits } = await import(`/@fs${path}`);
    const root = document.querySelector('[data-test="map-component"]');
    let selections = 0;

    const map = root.initialize({
      root,
      pits,
      onPitSelect: () => selections++,
    });

    map.destroy();
    map.destroy();
    root
      .querySelector('[data-test="pit-marker"]')
      .dispatchEvent(new MouseEvent("click", { bubbles: true }));

    return selections;
  }, helperPath);

  expect(result).toBe(0);
});

test("repeated map initialization keeps only the latest selection listener active", async ({
  page,
}) => {
  const result = await page.evaluate(async (path) => {
    const { pits } = await import(`/@fs${path}`);
    const root = document.querySelector('[data-test="map-component"]');
    let firstSelections = 0;
    let secondSelections = 0;
    let thirdSelections = 0;

    const first = root.initialize({
      root,
      pits,
      onPitSelect: () => firstSelections++,
    });
    const second = root.initialize({
      root,
      pits,
      onPitSelect: () => secondSelections++,
    });

    first.destroy();
    root
      .querySelector('[data-test="pit-marker"]')
      .dispatchEvent(new MouseEvent("click", { bubbles: true }));

    const selectionsAfterFirstDestroy = {
      first: firstSelections,
      second: secondSelections,
    };

    second.destroy();
    root
      .querySelector('[data-test="pit-marker"]')
      .dispatchEvent(new MouseEvent("click", { bubbles: true }));

    const selectionsAfterSecondDestroy = {
      first: firstSelections,
      second: secondSelections,
    };

    const third = root.initialize({
      root,
      pits,
      onPitSelect: () => thirdSelections++,
    });
    root
      .querySelector('[data-test="pit-marker"]')
      .dispatchEvent(new MouseEvent("click", { bubbles: true }));
    third.destroy();

    return {
      selectionsAfterFirstDestroy,
      selectionsAfterSecondDestroy,
      thirdSelections,
    };
  }, helperPath);

  expect(result).toEqual({
    selectionsAfterFirstDestroy: { first: 0, second: 1 },
    selectionsAfterSecondDestroy: { first: 0, second: 1 },
    thirdSelections: 1,
  });
});

test("map destroy removes zoom listeners", async ({ page }) => {
  const result = await page.evaluate(async (path) => {
    const { pits } = await import(`/@fs${path}`);
    const root = document.querySelector('[data-test="map-component"]');
    const map = root.initialize({ root, pits, onPitSelect: () => {} });
    const svg = root.querySelector('[data-test="map"]');
    const viewBoxBeforeDestroy = svg.getAttribute("viewBox");

    map.destroy();
    map.destroy();
    root.querySelector('[data-test="zoom-in"]').click();

    return {
      viewBoxBeforeDestroy,
      viewBoxAfterZoomClick: svg.getAttribute("viewBox"),
    };
  }, helperPath);

  expect(result.viewBoxAfterZoomClick).toBe(result.viewBoxBeforeDestroy);
});

test("map applies consumer rendering specifications to marker styles", async ({
  page,
}) => {
  const result = await page.evaluate(async (path) => {
    const { pits } = await import(`/@fs${path}`);
    const root = document.querySelector('[data-test="map-component"]');
    const pitRenderingSpec = {
      healthy: { fill: "#123456", stroke: "#abcdef" },
    };
    const map = root.initialize({
      pits,
      pitRenderingSpec,
      onPitSelect: () => {},
    });
    const markers = root.querySelectorAll('[data-test="pit-marker"]');
    const healthyIndex = pits.findIndex((pit) => pit.status === "healthy");
    const weakIndex = pits.findIndex((pit) => pit.status === "weak");
    const overriddenIndex = pits.findIndex((pit) => pit.overrides?.fill);
    const styles = {
      healthyFill: markers[healthyIndex].getAttribute("fill"),
      healthyStroke: markers[healthyIndex].getAttribute("stroke"),
      weakFill: markers[weakIndex].getAttribute("fill"),
      configuredLegacyOverrideFill:
        markers[overriddenIndex].getAttribute("fill"),
    };

    map.destroy();
    return styles;
  }, helperPath);

  expect(result).toEqual({
    healthyFill: "#123456",
    healthyStroke: "#abcdef",
    weakFill: null,
    configuredLegacyOverrideFill: "#123456",
  });
});

test("map ignores legacy pit overrides without a rendering specification", async ({
  page,
}) => {
  const result = await page.evaluate(async (path) => {
    const { pits } = await import(`/@fs${path}`);
    const root = document.querySelector('[data-test="map-component"]');
    const map = root.initialize({ pits, onPitSelect: () => {} });
    const overriddenIndex = pits.findIndex((pit) => pit.overrides?.fill);
    const marker = root.querySelectorAll('[data-test="pit-marker"]')[
      overriddenIndex
    ];
    const styles = {
      fill: marker.getAttribute("fill"),
      stroke: marker.getAttribute("stroke"),
    };

    map.destroy();
    return styles;
  }, helperPath);

  expect(result).toEqual({ fill: null, stroke: null });
});

test("map rejects invalid consumer status style configuration", async ({
  page,
}) => {
  const errors = await page.evaluate(async (path) => {
    const { pits } = await import(`/@fs${path}`);
    const root = document.querySelector('[data-test="map-component"]');
    const invalidConfigurations = [
      [],
      { healthy: null },
      { healthy: { fill: "" } },
    ];

    return invalidConfigurations.map((pitRenderingSpec) => {
      try {
        root.initialize({ pits, pitRenderingSpec, onPitSelect: () => {} });
        return null;
      } catch (error) {
        return error.message;
      }
    });
  }, helperPath);

  expect(errors).toEqual([
    "Map pit rendering specification must be an object.",
    'Map pit rendering style "healthy" must be an object.',
    'Map pit rendering style "healthy" fill must be a non-empty string.',
  ]);
});

test("modal destroy restores the background inert state", async ({ page }) => {
  const result = await page.evaluate(async (path) => {
    const { pits, initPitModal } = await import(`/@fs${path}`);
    const background = document.querySelector('[data-test="map-component"]');
    background.inert = true;

    const modal = initPitModal({
      root: document,
      pits,
      backgroundElements: [background],
      resetUrl: (path) => new URL(path, location.href),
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
    const { pits, initPitModal } = await import(`/@fs${path}`);
    const modalElement = document.querySelector('[data-test="pit-modal"]');
    const background = document.querySelector('[data-test="map-component"]');
    let closeCalls = 0;
    let navigationCalls = 0;

    const modal = initPitModal({
      root: document,
      pits,
      backgroundElements: [background],
      resetUrl: (path) => new URL(path, location.href),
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

test("map reinitialization restores the original viewBox after zooming", async ({
  page,
}) => {
  const result = await page.evaluate(async (path) => {
    const { pits } = await import(`/@fs${path}`);
    const root = document.querySelector('[data-test="map-component"]');
    const svg = root.querySelector('[data-test="map"]');
    const originalViewBox = svg.getAttribute("viewBox");
    const options = { root, pits, onPitSelect: () => {} };

    const first = root.initialize(options);
    root.querySelector('[data-test="zoom-in"]').click();
    const viewBoxAfterZoom = svg.getAttribute("viewBox");
    first.destroy();

    const second = root.initialize(options);
    const viewBoxAfterReinitialize = svg.getAttribute("viewBox");
    second.destroy();

    return { originalViewBox, viewBoxAfterZoom, viewBoxAfterReinitialize };
  }, helperPath);

  expect(result.viewBoxAfterZoom).not.toBe(result.originalViewBox);
  expect(result.viewBoxAfterReinitialize).toBe(result.originalViewBox);
});

test("map reinitialization restores the original viewBox after panning", async ({
  page,
}) => {
  const start = await page.evaluate(async (path) => {
    const { pits } = await import(`/@fs${path}`);
    const root = document.querySelector('[data-test="map-component"]');
    const svg = root.querySelector('[data-test="map"]');
    const originalViewBox = svg.getAttribute("viewBox");
    const options = { root, pits, onPitSelect: () => {} };
    const first = root.initialize(options);
    const bounds = svg.getBoundingClientRect();

    window.__mapLifecycleTest = { first, options, root, svg, originalViewBox };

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
    const { first, options, root, svg, originalViewBox } =
      window.__mapLifecycleTest;
    const viewBoxAfterPan = svg.getAttribute("viewBox");
    first.destroy();

    const second = root.initialize(options);
    const viewBoxAfterReinitialize = svg.getAttribute("viewBox");
    second.destroy();
    delete window.__mapLifecycleTest;

    return { originalViewBox, viewBoxAfterPan, viewBoxAfterReinitialize };
  });

  expect(result.viewBoxAfterPan).not.toBe(result.originalViewBox);
  expect(result.viewBoxAfterReinitialize).toBe(result.originalViewBox);
});
