import { expect, test } from "./fixtures.js";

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
    const { pits, STATUS_STYLES } = await import(`/@fs${path}`);
    const root = document.querySelector("map-component");
    let firstSelections = 0;
    let secondSelections = 0;

    const first = root.initialize({
      root,
      pits,
      statusStyles: STATUS_STYLES,
      onPitSelect: () => firstSelections++,
    });
    const second = root.initialize({
      root,
      pits,
      statusStyles: STATUS_STYLES,
      onPitSelect: () => secondSelections++,
    });

    first.destroy();
    const marker = root.querySelector(".pit-marker");
    marker.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    const selectionsAfterFirstDestroy = {
      first: firstSelections,
      second: secondSelections,
    };

    second.destroy();
    second.destroy();
    const viewBoxAfterDestroy = root
      .querySelector("#map")
      .getAttribute("viewBox");
    root.querySelector("#zoom-in").click();
    marker.dispatchEvent(new MouseEvent("click", { bubbles: true }));

    const third = root.initialize({
      root,
      pits,
      statusStyles: STATUS_STYLES,
      onPitSelect: () => secondSelections++,
    });
    root
      .querySelector(".pit-marker")
      .dispatchEvent(new MouseEvent("click", { bubbles: true }));
    third.destroy();

    return {
      selectionsAfterFirstDestroy,
      firstSelections,
      secondSelections,
      viewBoxAfterDestroy,
      viewBoxAfterZoomClick: root.querySelector("#map").getAttribute("viewBox"),
    };
  }, helperPath);

  expect(result.selectionsAfterFirstDestroy).toEqual({ first: 0, second: 1 });
  expect(result.firstSelections).toBe(0);
  expect(result.secondSelections).toBe(2);
  expect(result.viewBoxAfterZoomClick).toBe(result.viewBoxAfterDestroy);
});

test("modal teardown restores background state, cancels interaction and is safe to repeat", async ({
  page,
}) => {
  const result = await page.evaluate(async (path) => {
    const { pits, initPitModal } = await import(`/@fs${path}`);
    const modalElement = document.querySelector("pit-modal");
    const background = document.querySelector("map-component");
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

    modalElement.querySelector("#close-modal").click();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));

    return {
      wasInertWhileOpen,
      inertAfterDestroy: background.inert,
      modalHiddenAfterDestroy:
        modalElement.getAttribute("aria-hidden") === "true",
      modalClosedAfterStaleCalls: !modalElement.classList.contains("is-open"),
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
