import { expect, test } from "@playwright/test";

const helperPath = new URL(
  "./component-lifecycle-test-helpers.js",
  import.meta.url,
).pathname;

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("map teardown removes listeners and repeated initialization keeps only the latest instance active", async ({
  page,
}) => {
  const result = await page.evaluate(async (path) => {
    const { pits } = await import(`/@fs${path}`);
    const root = document.querySelector('[data-test="map-component"]');
    let firstSelections = 0;
    let secondSelections = 0;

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
    const marker = root.querySelector('[data-test="pit-marker"]');
    marker.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    const selectionsAfterFirstDestroy = {
      first: firstSelections,
      second: secondSelections,
    };

    second.destroy();
    second.destroy();
    const viewBoxAfterDestroy = root
      .querySelector('[data-test="map"]')
      .getAttribute("viewBox");
    root.querySelector('[data-test="zoom-in"]').click();
    marker.dispatchEvent(new MouseEvent("click", { bubbles: true }));

    const third = root.initialize({
      root,
      pits,
      onPitSelect: () => secondSelections++,
    });
    root
      .querySelector('[data-test="pit-marker"]')
      .dispatchEvent(new MouseEvent("click", { bubbles: true }));
    third.destroy();

    return {
      selectionsAfterFirstDestroy,
      firstSelections,
      secondSelections,
      viewBoxAfterDestroy,
      viewBoxAfterZoomClick: root
        .querySelector('[data-test="map"]')
        .getAttribute("viewBox"),
    };
  }, helperPath);

  expect(result.selectionsAfterFirstDestroy).toEqual({ first: 0, second: 1 });
  expect(result.firstSelections).toBe(0);
  expect(result.secondSelections).toBe(2);
  expect(result.viewBoxAfterZoomClick).toBe(result.viewBoxAfterDestroy);
});

test("pit rendering specifications are optional, consumer-configurable, and ignore legacy pit overrides", async ({
  page,
}) => {
  const result = await page.evaluate(async (path) => {
    const { pits } = await import(`/@fs${path}`);
    const root = document.querySelector('[data-test="map-component"]');
    const pitRenderingSpec = {
      healthy: { fill: "#123456", stroke: "#abcdef" },
    };
    const configured = root.initialize({
      pits,
      pitRenderingSpec,
      onPitSelect: () => {},
    });
    const healthyIndex = pits.findIndex((pit) => pit.status === "healthy");
    const weakIndex = pits.findIndex((pit) => pit.status === "weak");
    const overriddenIndex = pits.findIndex((pit) => pit.overrides?.fill);
    const configuredStyles = {
      healthyFill: root
        .querySelector(`[data-index="${healthyIndex}"]`)
        .getAttribute("fill"),
      healthyStroke: root
        .querySelector(`[data-index="${healthyIndex}"]`)
        .getAttribute("stroke"),
      weakFill: root
        .querySelector(`[data-index="${weakIndex}"]`)
        .getAttribute("fill"),
      legacyOverrideFill: root
        .querySelector(`[data-index="${overriddenIndex}"]`)
        .getAttribute("fill"),
    };
    configured.destroy();

    const unstyled = root.initialize({ pits, onPitSelect: () => {} });
    const unstyledMarker = root.querySelector(
      `[data-index="${overriddenIndex}"]`,
    );
    const unstyledValues = {
      fill: unstyledMarker.getAttribute("fill"),
      stroke: unstyledMarker.getAttribute("stroke"),
    };
    unstyled.destroy();

    return { configuredStyles, unstyledValues };
  }, helperPath);

  expect(result.configuredStyles).toEqual({
    healthyFill: "#123456",
    healthyStroke: "#abcdef",
    weakFill: null,
    legacyOverrideFill: "#123456",
  });
  expect(result.unstyledValues).toEqual({ fill: null, stroke: null });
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

test("modal teardown restores background state, cancels interaction and is safe to repeat", async ({
  page,
}) => {
  const result = await page.evaluate(async (path) => {
    const { pits, initPitModal } = await import(`/@fs${path}`);
    const modalElement = document.querySelector('[data-test="pit-modal"]');
    const background = document.querySelector('[data-test="map-component"]');
    let closeCalls = 0;
    let navigationCalls = 0;

    const first = initPitModal({
      root: document,
      pits,
      backgroundElements: [background],
      resetUrl: (path) => new URL(path, location.href),
      navigateTo: () => {},
      onClose: () => closeCalls++,
      onPitNavigate: () => navigationCalls++,
    });
    first.open(0);
    const wasInertWhileOpen = background.inert;
    first.destroy();
    first.destroy();
    first.open(1);
    first.close();

    background.inert = true;
    const second = initPitModal({
      root: document,
      pits,
      backgroundElements: [background],
      resetUrl: (path) => new URL(path, location.href),
      navigateTo: () => {},
      onClose: () => closeCalls++,
      onPitNavigate: () => navigationCalls++,
    });
    second.open(0);
    second.destroy();

    modalElement.querySelector('[data-test="modal-close"]').click();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));

    return {
      wasInertWhileOpen,
      inertAfterDestroy: background.inert,
      modalHiddenAfterDestroy:
        modalElement.getAttribute("aria-hidden") === "true",
      modalClosedAfterStaleCalls:
        modalElement.getAttribute("aria-hidden") === "true",
      closeCalls,
      navigationCalls,
    };
  }, helperPath);

  expect(result.wasInertWhileOpen).toBe(true);
  expect(result.inertAfterDestroy).toBe(true);
  expect(result.modalHiddenAfterDestroy).toBe(true);
  expect(result.modalClosedAfterStaleCalls).toBe(true);
  expect(result.closeCalls).toBe(0);
  expect(result.navigationCalls).toBe(0);
});

test("map reinitialization restores the original viewBox after zooming or panning", async ({
  page,
}) => {
  const result = await page.evaluate(async (path) => {
    const { pits } = await import(`/@fs${path}`);
    const root = document.querySelector('[data-test="map-component"]');
    const map = root.querySelector('[data-test="map"]');
    const originalViewBox = map.getAttribute("viewBox");
    const options = {
      root,
      pits,
      onPitSelect: () => {},
    };

    const zoomed = root.initialize(options);
    root.querySelector('[data-test="zoom-in"]').click();
    const viewBoxAfterZoom = map.getAttribute("viewBox");
    zoomed.destroy();

    const afterZoomReinitialize = root.initialize(options);
    const viewBoxAfterZoomReinitialize = map.getAttribute("viewBox");
    afterZoomReinitialize.destroy();

    const panned = root.initialize(options);
    const rect = map.getBoundingClientRect();
    map.dispatchEvent(
      new PointerEvent("pointerdown", {
        bubbles: true,
        pointerId: 1,
        clientX: rect.left + rect.width / 2,
        clientY: rect.top + rect.height / 2,
      }),
    );
    map.dispatchEvent(
      new PointerEvent("pointermove", {
        bubbles: true,
        pointerId: 1,
        clientX: rect.left + rect.width / 2 + 40,
        clientY: rect.top + rect.height / 2 + 30,
      }),
    );
    const viewBoxAfterPan = map.getAttribute("viewBox");
    panned.destroy();

    const afterPanReinitialize = root.initialize(options);
    const viewBoxAfterPanReinitialize = map.getAttribute("viewBox");
    afterPanReinitialize.destroy();

    return {
      originalViewBox,
      viewBoxAfterZoom,
      viewBoxAfterZoomReinitialize,
      viewBoxAfterPan,
      viewBoxAfterPanReinitialize,
    };
  }, helperPath);

  expect(result.viewBoxAfterZoom).not.toBe(result.originalViewBox);
  expect(result.viewBoxAfterZoomReinitialize).toBe(result.originalViewBox);
  expect(result.viewBoxAfterPan).not.toBe(result.originalViewBox);
  expect(result.viewBoxAfterPanReinitialize).toBe(result.originalViewBox);
});
