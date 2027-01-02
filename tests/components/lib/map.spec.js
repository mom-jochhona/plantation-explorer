import { afterEach, describe, expect, it, vi } from "vitest";
import "../../../lib/components/map/map.js";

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

  it("mounts the map when connected", () => {
    const root = createMap();

    expect(root.querySelector('[data-test="map"]')).not.toBeNull();
    expect(root.querySelector('[data-test="map-viewport"]')).not.toBeNull();
    expect(root.map).not.toBeNull();
    expect(root.pitsLayer).not.toBeNull();
  });

  it("applies custom zoom-control labels from map configuration", () => {
    const root = createMap();

    root.initialize({
      pits,
      onPitSelect: vi.fn(),
      config: {
        zoomControl: {
          groupLabel: "Custom map controls",
          zoomInLabel: "Enlarge map",
          zoomOutLabel: "Shrink map",
          resetLabel: "Restore map view",
        },
      },
    });

    expect(root.zoomControl.getAttribute("aria-label")).toBe(
      "Custom map controls",
    );
    expect(
      root.querySelector('[data-test="zoom-in"]').getAttribute("aria-label"),
    ).toBe("Enlarge map");
    expect(
      root.querySelector('[data-test="zoom-out"]').getAttribute("aria-label"),
    ).toBe("Shrink map");
    expect(
      root.querySelector('[data-test="zoom-reset"]').getAttribute("aria-label"),
    ).toBe("Restore map view");
  });

  it("requires the component to be connected before initialization", () => {
    const root = document.createElement("map-component");
    root.innerHTML =
      '<svg viewBox="0 0 1000 800"><rect width="1000" height="800" /></svg>';

    expect(() =>
      root.initialize({
        pits,
        onPitSelect: vi.fn(),
      }),
    ).toThrow("Map component must be connected before initialization.");
  });

  it("allows retry after initialization fails", () => {
    const root = createMap();
    const mountedMap = root.map;
    vi.spyOn(root.zoomControl, "initialize").mockImplementationOnce(() => {
      throw new Error("Zoom control initialization failed.");
    });

    expect(() => root.initialize({ pits, onPitSelect: vi.fn() })).toThrow(
      "Zoom control initialization failed.",
    );

    expect(root.map).toBe(mountedMap);
    expect(root.pits).toEqual([]);
    expect(root.eventListenerController).toBeNull();
    expect(root.zoomControl.eventListenerController).toBeNull();
    expect(root.pitsLayer.children).toHaveLength(0);

    root.initialize({ pits, onPitSelect: vi.fn() });

    expect(root.querySelectorAll('[data-test="pit-marker"]')).toHaveLength(2);
    expect(root.eventListenerController.signal.aborted).toBe(false);
  });

  it("preserves the current initialization when new parameters are invalid", () => {
    const root = createMap();
    const onPitSelect = vi.fn();

    root.initialize({ pits, onPitSelect });

    expect(() =>
      root.initialize({
        pits,
        onPitSelect: null,
      }),
    ).toThrow("Map initialization requires an onPitSelect callback.");

    root
      .querySelector('[data-test="pit-marker"]')
      .dispatchEvent(new MouseEvent("click", { bubbles: true }));

    expect(onPitSelect).toHaveBeenCalledOnce();
  });

  it("only pans with arrow keys when the map is zoomed in", () => {
    const root = createMap();

    root.initialize({ pits, onPitSelect: vi.fn() });
    root.map.getBoundingClientRect = () => ({
      width: 500,
      height: 400,
    });

    const marker = root.querySelector('[data-test="pit-marker"]');
    const map = root.map;
    const initialViewBox = map.getAttribute("viewBox");
    const initialZoomEvent = new KeyboardEvent("keydown", {
      key: "ArrowRight",
      bubbles: true,
      cancelable: true,
    });

    marker.dispatchEvent(initialZoomEvent);

    expect(initialZoomEvent.defaultPrevented).toBe(false);
    expect(root.panX).toBe(0);
    expect(root.panY).toBe(0);
    expect(map.getAttribute("viewBox")).toBe(initialViewBox);

    root.zoomIn();
    const zoomedViewBox = map.getAttribute("viewBox");

    const rightEvent = new KeyboardEvent("keydown", {
      key: "ArrowRight",
      bubbles: true,
      cancelable: true,
    });
    marker.dispatchEvent(rightEvent);

    expect(rightEvent.defaultPrevented).toBe(true);
    expect(root.panX).toBe(40);
    expect(root.panY).toBe(0);
    expect(map.getAttribute("viewBox")).not.toBe(zoomedViewBox);

    const downEvent = new KeyboardEvent("keydown", {
      key: "ArrowDown",
      bubbles: true,
      cancelable: true,
    });
    marker.dispatchEvent(downEvent);

    expect(downEvent.defaultPrevented).toBe(true);
    expect(root.panX).toBe(40);
    expect(root.panY).toBe(40);

    marker.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowLeft",
        bubbles: true,
        cancelable: true,
      }),
    );
    marker.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowUp",
        bubbles: true,
        cancelable: true,
      }),
    );

    expect(root.panX).toBe(0);
    expect(root.panY).toBe(0);
    expect(map.getAttribute("viewBox")).toBe(zoomedViewBox);
  });

  it("retains Enter and Space pit selection behavior", () => {
    const root = createMap();
    const onPitSelect = vi.fn();

    root.initialize({ pits, onPitSelect });
    const marker = root.querySelector('[data-test="pit-marker"]');

    const enterEvent = new KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    });
    marker.dispatchEvent(enterEvent);

    const spaceEvent = new KeyboardEvent("keydown", {
      key: " ",
      bubbles: true,
      cancelable: true,
    });
    marker.dispatchEvent(spaceEvent);

    expect(enterEvent.defaultPrevented).toBe(true);
    expect(spaceEvent.defaultPrevented).toBe(true);
    expect(onPitSelect).toHaveBeenNthCalledWith(1, 0);
    expect(onPitSelect).toHaveBeenNthCalledWith(2, 0);
  });

  it("does not capture arrow keys outside pit markers", () => {
    const root = createMap();

    root.initialize({ pits, onPitSelect: vi.fn() });
    const event = new KeyboardEvent("keydown", {
      key: "ArrowRight",
      bubbles: true,
      cancelable: true,
    });

    root.pitsLayer.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(false);
    expect(root.panX).toBe(0);
    expect(root.panY).toBe(0);
  });

  it("removes marker selection listeners when destroyed", () => {
    const root = createMap();
    const onPitSelect = vi.fn();

    root.initialize({
      pits,
      onPitSelect,
    });
    const pitsLayer = root.pitsLayer;
    const marker = root.querySelector('[data-test="pit-marker"]');

    root.destroy();
    root.destroy();
    pitsLayer.append(marker);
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

  it("uses only the latest onPitSelect callback after repeated initialization", () => {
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

  it("highlights the marker stroke only for pits with current observations", () => {
    const root = createMap();
    root.initialize({
      pits: [
        {
          id: "observed-pit",
          status: "healthy",
          coordinates: { x: 100, y: 100 },
          observation: {
            water: { date: "20261220", note: "Needs watering" },
          },
        },
        {
          id: "empty-observation-pit",
          status: "weak",
          coordinates: { x: 200, y: 200 },
          observation: {},
        },
        {
          id: "pit-without-observation",
          status: "healthy",
          coordinates: { x: 300, y: 300 },
        },
      ],
      onPitSelect: vi.fn(),
    });

    const markerFor = (id) => root.querySelector(`[data-test-id="${id}"]`);

    expect(markerFor("observed-pit").classList.contains(
      "pe-pit-marker--has-observations",
    )).toBe(true);
    expect(markerFor("empty-observation-pit").classList.contains(
      "pe-pit-marker--has-observations",
    )).toBe(false);
    expect(markerFor("pit-without-observation").classList.contains(
      "pe-pit-marker--has-observations",
    )).toBe(false);
    expect(
      root.querySelector('[data-test="pit-observation-indicator"]'),
    ).toBeNull();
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

  it("applies a custom north-indicator label during initialization", () => {
    const root = createMap();

    root.initialize({
      pits,
      onPitSelect: vi.fn(),
      config: {
        northIndicator: {
          label: "Custom north label",
        },
      },
    });

    expect(
      root
        .querySelector('[data-test="north-indicator"]')
        .getAttribute("aria-label"),
    ).toBe("Custom north label");
  });

  it("resets passed map labels when destroyed", () => {
    const root = createMap();

    root.initialize({
      pits,
      onPitSelect: vi.fn(),
      config: {
        title: "Custom map title",
        description: "Custom map description",
        northIndicator: {
          label: "Custom north label",
          imageSrc: "/custom-north.webp",
        },
      },
    });

    root.destroy();

    expect(root.querySelector('[data-test="map-title"]').textContent).toBe(
      "Interactive map",
    );
    expect(
      root.querySelector('[data-test="map-description"]').textContent,
    ).toBe(
      "An interactive map with selectable markers. Use the map controls to zoom, drag or use the arrow keys to pan.",
    );
    expect(
      root
        .querySelector('[data-test="north-indicator"]')
        .getAttribute("aria-label"),
    ).toBe("North");
    expect(
      root
        .querySelector('[data-test="north-indicator"] img')
        .getAttribute("src"),
    ).not.toBe("/custom-north.webp");
  });

  it("resets the map view and clears markers when destroyed", () => {
    const root = createMap();

    root.initialize({
      pits,
      onPitSelect: vi.fn(),
    });

    const map = root.querySelector('[data-test="map"]');
    const originalViewBox = map.getAttribute("viewBox");

    root.zoomIn();

    expect(map.getAttribute("viewBox")).not.toBe(originalViewBox);

    root.destroy();

    expect(map.getAttribute("viewBox")).toBe(originalViewBox);
    expect(root.querySelector('[data-test="pit-marker"]')).toBeNull();

    map.dispatchEvent(
      new WheelEvent("wheel", {
        bubbles: true,
        cancelable: true,
        ctrlKey: true,
        deltaY: -100,
        clientX: 100,
        clientY: 100,
      }),
    );

    expect(map.getAttribute("viewBox")).toBe(originalViewBox);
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

    expect(root.querySelector('[data-test="map"]')).not.toBeNull();
    expect(root.querySelector('[data-test="pit-marker"]')).toBeNull();

    document.body.append(root);

    expect(root.querySelector('[data-test="map"]')).not.toBeNull();
    expect(root.querySelector('[data-test="pit-marker"]')).toBeNull();

    root.initialize({ ...options });

    const marker = root.querySelector('[data-test="pit-marker"]');
    expect(marker).not.toBeNull();

    marker.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(onPitSelect).toHaveBeenCalledOnce();
  });

  it("requires mounting again before initialization after destroy", () => {
    const root = createMap();
    const options = { pits, onPitSelect: vi.fn() };

    root.initialize(options);
    root.destroy();

    expect(root.querySelector('[data-test="map"]')).not.toBeNull();
    expect(root.querySelector('[data-test="pit-marker"]')).toBeNull();

    root.remove();
    document.body.append(root);

    root.initialize(options);

    expect(root.querySelector('[data-test="pit-marker"]')).not.toBeNull();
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

  it("focuses a visible pit marker by index", () => {
    const root = createMap();

    root.initialize({ pits, onPitSelect: vi.fn() });
    const marker = root.querySelector('[data-test-id="weak-pit"]');
    const focus = vi.spyOn(marker, "focus");

    expect(root.focusPit(1)).toBe(true);
    expect(focus).toHaveBeenCalledOnce();
    expect(root.focusPit(-1)).toBe(false);
    expect(root.focusPit(99)).toBe(false);
  });

  it("does not focus a pit marker hidden from the map", () => {
    const root = createMap();
    root.initialize({
      pits: [
        ...pits,
        {
          id: "hidden-pit",
          status: "healthy",
          coordinates: { x: 300, y: 300 },
          isVisibleOnMap: false,
        },
      ],
      onPitSelect: vi.fn(),
    });

    expect(root.focusPit(2)).toBe(false);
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
  it("rejects a second map component in the document", () => {
    const root = createMap();
    const duplicate = document.createElement("map-component");
    duplicate.mount = () => {};
    document.body.append(duplicate);

    expect(() => root.mount()).toThrow(
      "Only one <map-component> may exist in the DOM.",
    );
    expect(() => root.initialize({ pits, onPitSelect: vi.fn() })).toThrow(
      "Only one <map-component> may exist in the DOM.",
    );
  });

  it("allows retry when map rendering fails", () => {
    const root = createMap();
    const zoomControl = root.zoomControl;
    const render = vi.spyOn(root, "render").mockImplementationOnce(() => {
      throw new Error("Map rendering failed.");
    });

    expect(() => root.initialize({ pits, onPitSelect: vi.fn() })).toThrow(
      "Map rendering failed.",
    );

    expect(root.eventListenerController).toBeNull();
    expect(zoomControl.eventListenerController).toBeNull();
    expect(root.pits).toEqual([]);
    expect(root.querySelector('[data-test="pit-marker"]')).toBeNull();

    render.mockRestore();
    root.initialize({ pits, onPitSelect: vi.fn() });

    expect(root.eventListenerController.signal.aborted).toBe(false);
    expect(zoomControl.eventListenerController.signal.aborted).toBe(false);
    expect(root.querySelectorAll('[data-test="pit-marker"]')).toHaveLength(2);
  });

  it("replaces rendered pit markers when the pit data is updated", () => {
    const onPitSelect = vi.fn();
    const root = createMap();

    root.initialize({ pits, onPitSelect });
    root.updatePits([
      {
        id: "replacement-pit",
        status: "healthy",
        coordinates: { x: 300, y: 300 },
      },
    ]);

    expect(root.pits).toHaveLength(1);
    expect(root.querySelectorAll('[data-test="pit-marker"]')).toHaveLength(1);
    expect(
      root.querySelector('[data-test-id="replacement-pit"]'),
    ).not.toBeNull();
    expect(root.querySelector('[data-test-id="healthy-pit"]')).toBeNull();

    root
      .querySelector('[data-test="pit-marker"]')
      .dispatchEvent(new MouseEvent("click", { bubbles: true }));

    expect(onPitSelect).toHaveBeenCalledOnce();
    expect(onPitSelect).toHaveBeenCalledWith(0);
  });

  it("rejects pit updates until initialized and rejects non-array data", () => {
    const root = createMap();

    expect(() => root.updatePits(pits)).toThrow(
      "Map component must be initialized before updating pits.",
    );

    root.initialize({ pits, onPitSelect: vi.fn() });

    expect(() => root.updatePits(null)).toThrow(
      "Map update requires a pits array.",
    );
    expect(root.pits).toEqual(pits);
    expect(root.querySelectorAll('[data-test="pit-marker"]')).toHaveLength(2);
  });

  it("keeps programmatic zoom within the configured limits", () => {
    const root = createMap();

    root.initialize({
      pits,
      onPitSelect: vi.fn(),
      config: {
        minZoom: 0.5,
        maxZoom: 3,
      },
    });

    root.setZoom(0.1);
    expect(root.zoom).toBe(0.5);

    root.setZoom(10);
    expect(root.zoom).toBe(3);
  });
});
