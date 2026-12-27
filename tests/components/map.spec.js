import { afterEach, describe, expect, it, vi } from "vitest";
import "../../lib/components/map/map.js";

function createMap() {
  const root = document.createElement("map-component");
  root.innerHTML =
    '<svg viewBox="0 0 1000 800"><rect width="1000" height="800" /></svg>';
  document.body.append(root);
  return root;
}

function dispatchPointerEvent(target, type, { pointerId, clientX, clientY }) {
  const event = new Event(type, { bubbles: true });

  Object.defineProperties(event, {
    pointerId: { value: pointerId },
    clientX: { value: clientX },
    clientY: { value: clientY },
  });

  target.dispatchEvent(event);
}

const pits = [
  { id: "healthy-pit", status: "healthy", coordinates: { x: 100, y: 100 } },
  { id: "weak-pit", status: "weak", coordinates: { x: 200, y: 200 } },
];

describe("MapComponent", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("removes marker selection listeners when destroyed", () => {
    const root = createMap();
    const onPitSelect = vi.fn();

    root.initialize({
      pits,
      onPitSelect,
    });
    const marker = root.querySelector('[data-test="pit-marker"]');

    root.destroy();
    root.destroy();
    marker.dispatchEvent(new MouseEvent("click", { bubbles: true }));

    expect(onPitSelect).not.toHaveBeenCalled();
  });

  it("removes zoom control listeners when destroyed", () => {
    const root = createMap();
    const onZoomIn = vi.fn();
    const onZoomOut = vi.fn();
    const onReset = vi.fn();

    root.zoomIn = onZoomIn;
    root.zoomOut = onZoomOut;
    root.resetView = onReset;
    root.initialize({
      pits,
      onPitSelect: vi.fn(),
    });

    const zoomInButton = root.querySelector('[data-test="zoom-in"]');
    const zoomOutButton = root.querySelector('[data-test="zoom-out"]');
    const resetButton = root.querySelector('[data-test="zoom-reset"]');

    root.destroy();

    zoomInButton.click();
    zoomOutButton.click();
    resetButton.click();

    expect(onZoomIn).not.toHaveBeenCalled();
    expect(onZoomOut).not.toHaveBeenCalled();
    expect(onReset).not.toHaveBeenCalled();
  });

  it("keeps only the latest selection listener active after repeated initialization", () => {
    const root = createMap();
    const firstOnPitSelect = vi.fn();
    const secondOnPitSelect = vi.fn();

    root.initialize({
      pits,
      onPitSelect: firstOnPitSelect,
    });
    root.initialize({
      pits,
      onPitSelect: secondOnPitSelect,
    });

    root
      .querySelector('[data-test="pit-marker"]')
      .dispatchEvent(new MouseEvent("click", { bubbles: true }));

    expect(firstOnPitSelect).not.toHaveBeenCalled();
    expect(secondOnPitSelect).toHaveBeenCalledOnce();
  });

  it("does not render pits marked as hidden by the data contract", () => {
    const root = createMap();
    const filteredPits = [
      ...pits,
      {
        id: "hidden-pit",
        status: "healthy",
        coordinates: { x: 300, y: 300 },
        isVisibleOnMap: false,
      },
    ];

    root.initialize({ pits: filteredPits, onPitSelect: vi.fn() });

    expect(root.querySelector('[data-test-id="hidden-pit"]')).toBeNull();
    expect(root.querySelectorAll('[data-test="pit-marker"]')).toHaveLength(2);
  });

  it("applies consumer rendering specifications to marker styles", () => {
    const root = createMap();

    root.initialize({
      pits,
      onPitSelect: vi.fn(),
      pitRenderingSpec: {
        healthy: { fill: "#123456", stroke: "#abcdef" },
      },
    });

    const markerFor = (id) => root.querySelector(`[data-test-id="${id}"]`);

    expect(markerFor("healthy-pit").getAttribute("fill")).toBe("#123456");
    expect(markerFor("healthy-pit").getAttribute("stroke")).toBe("#abcdef");
    expect(markerFor("weak-pit").getAttribute("fill")).toBeNull();
  });

  it("rejects invalid consumer status style configuration", () => {
    const root = createMap();

    expect(() =>
      root.initialize({
        pits,
        onPitSelect: vi.fn(),
        pitRenderingSpec: [],
      }),
    ).toThrow("Map pit rendering specification must be an object.");

    expect(() =>
      root.initialize({
        pits,
        onPitSelect: vi.fn(),
        pitRenderingSpec: { healthy: null },
      }),
    ).toThrow('Map pit rendering style "healthy" must be an object.');

    expect(() =>
      root.initialize({
        pits,
        onPitSelect: vi.fn(),
        pitRenderingSpec: { healthy: { fill: "" } },
      }),
    ).toThrow(
      'Map pit rendering style "healthy" fill must be a non-empty string.',
    );
  });

  it("resets transform and pointer state when destroyed", () => {
    const root = createMap();

    root.initialize({
      pits,
      onPitSelect: vi.fn(),
    });
    root.zoom = 3;
    root.panX = 120;
    root.panY = 80;
    root.viewBoxX = 10;
    root.viewBoxY = 20;
    root.viewBoxWidth = 900;
    root.viewBoxHeight = 700;
    root.activePointers.set(1, { x: 50, y: 60 });
    root.dragging = true;
    root.pointerMoved = true;
    root.startX = 50;
    root.startY = 60;
    root.startPanX = 120;
    root.startPanY = 80;
    root.pinchStartDistance = 100;
    root.pinchStartZoom = 2;
    root.lastPinchMidpoint = { x: 50, y: 60 };

    root.destroy();

    expect(root.zoom).toBe(1);
    expect(root.panX).toBe(0);
    expect(root.panY).toBe(0);
    expect(root.viewBoxX).toBe(0);
    expect(root.viewBoxY).toBe(0);
    expect(root.viewBoxWidth).toBe(0);
    expect(root.viewBoxHeight).toBe(0);
    expect(root.activePointers.size).toBe(0);
    expect(root.dragging).toBe(false);
    expect(root.pointerMoved).toBe(false);
    expect(root.startX).toBe(0);
    expect(root.startY).toBe(0);
    expect(root.startPanX).toBe(0);
    expect(root.startPanY).toBe(0);
    expect(root.pinchStartDistance).toBe(0);
    expect(root.pinchStartZoom).toBe(1);
    expect(root.lastPinchMidpoint).toBeNull();
  });

  it("restores the original viewBox after zooming and reinitializing", () => {
    const originalViewBox = "0 0 1000 800";
    const root = createMap();
    const options = { pits, onPitSelect: vi.fn() };

    root.initialize({ ...options });
    root.querySelector('[data-test="zoom-in"]').click();
    const viewBoxAfterZoom = root
      .querySelector('[data-test="map"]')
      .getAttribute("viewBox");

    root.initialize({ ...options });
    const viewBoxAfterReinitialize = root
      .querySelector('[data-test="map"]')
      .getAttribute("viewBox");

    expect(viewBoxAfterZoom).not.toBe(originalViewBox);
    expect(viewBoxAfterReinitialize).toBe(originalViewBox);
  });

  it("requires the consumer to initialize again after reconnecting", () => {
    const root = createMap();
    const onPitSelect = vi.fn();
    const options = { pits, onPitSelect };

    root.initialize({ ...options });
    root.remove();

    expect(root.querySelector('[data-test="map"]')).toBeNull();

    document.body.append(root);

    expect(root.querySelector('[data-test="map"]')).not.toBeNull();
    expect(root.querySelector('[data-test="pit-marker"]')).toBeNull();

    root.initialize({ ...options });

    const marker = root.querySelector('[data-test="pit-marker"]');
    expect(marker).not.toBeNull();

    marker.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(onPitSelect).toHaveBeenCalledOnce();
  });

  it("does not restore initialization after an explicit destroy", () => {
    const root = createMap();

    root.initialize({
      pits,
      onPitSelect: vi.fn(),
    });
    root.destroy();
    root.remove();
    document.body.append(root);

    expect(root.querySelector('[data-test="map"]')).not.toBeNull();
    expect(root.querySelector('[data-test="pit-marker"]')).toBeNull();
  });

  it("updates the map viewBox during a two-pointer pinch interaction", () => {
    const root = createMap();

    root.initialize({
      pits,
      onPitSelect: vi.fn(),
    });
    root.map.getBoundingClientRect = () => ({
      width: 500,
      height: 400,
    });
    const getSvgPoint = vi
      .spyOn(root, "getSvgPoint")
      .mockReturnValue({ x: 500, y: 400 });
    const map = root.querySelector('[data-test="map"]');

    dispatchPointerEvent(map, "pointerdown", {
      pointerId: 1,
      clientX: 100,
      clientY: 100,
    });
    dispatchPointerEvent(map, "pointerdown", {
      pointerId: 2,
      clientX: 200,
      clientY: 100,
    });
    dispatchPointerEvent(map, "pointermove", {
      pointerId: 2,
      clientX: 250,
      clientY: 120,
    });

    const zoom = Math.hypot(150, 20) / 100;
    const [x, y, width, height] = map
      .getAttribute("viewBox")
      .split(" ")
      .map(Number);

    expect(getSvgPoint).toHaveBeenCalledOnce();
    expect(getSvgPoint).toHaveBeenCalledWith(150, 100);
    expect(root.lastPinchMidpoint).toEqual({ x: 175, y: 110 });
    expect(root.zoom).toBeCloseTo(zoom);
    expect(x).toBeCloseTo(500 - 550 / zoom);
    expect(y).toBeCloseTo(400 - 420 / zoom);
    expect(width).toBeCloseTo(1000 / zoom);
    expect(height).toBeCloseTo(800 / zoom);
  });

  it("anchors pinch movement at the previous midpoint", () => {
    const root = createMap();

    root.initialize({
      pits,
      onPitSelect: vi.fn(),
    });
    root.map.getBoundingClientRect = () => ({
      width: 500,
      height: 400,
    });
    const getSvgPoint = vi
      .spyOn(root, "getSvgPoint")
      .mockReturnValue({ x: 200, y: 200 });

    root.zoom = 1;
    root.pinchStartZoom = 1;
    root.pinchStartDistance = 100;
    root.lastPinchMidpoint = { x: 100, y: 100 };
    root.activePointers.set(1, { x: 90, y: 100 });
    root.activePointers.set(2, { x: 130, y: 100 });

    root.handlePinchMove();

    expect(getSvgPoint).toHaveBeenCalledOnce();
    expect(getSvgPoint).toHaveBeenCalledWith(100, 100);
    expect(root.lastPinchMidpoint).toEqual({ x: 110, y: 100 });
  });
});
