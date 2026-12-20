import test from "node:test";
import assert from "node:assert/strict";

const STATUS = { HEALTHY: "healthy" };
import { initMap } from "./map.js";

class MockElement {
  constructor() {
    this.attributes = {};
    this.children = [];
    this.listeners = new Map();
    this.textContent = "";
  }

  addEventListener(type, callback, options) {
    const listeners = this.listeners.get(type) || [];
    listeners.push({ callback, options });
    this.listeners.set(type, listeners);
  }

  removeEventListener(type, callback) {
    const listeners = this.listeners.get(type) || [];
    this.listeners.set(
      type,
      listeners.filter(({ callback: registered }) => registered !== callback),
    );
  }

  dispatch(type, properties = {}) {
    const event = {
      type,
      target: this,
      defaultPrevented: false,
      preventDefault() {
        this.defaultPrevented = true;
      },
      ...properties,
    };

    for (const { callback } of this.listeners.get(type) || []) {
      callback(event);
    }

    return event;
  }

  querySelector(selector) {
    return this.selectors?.[selector] || null;
  }

  setAttribute(name, value) {
    this.attributes[name] = String(value);
  }

  getAttribute(name) {
    return this.attributes[name] ?? null;
  }

  replaceChildren(...children) {
    this.children = children;
  }

  appendChild(element) {
    this.children.push(element);
    return element;
  }

  closest(selector) {
    return selector === ".pit-marker" && this.marker ? this : null;
  }

  setPointerCapture(pointerId) {
    this.capturedPointerId = pointerId;
  }

  createSVGPoint() {
    return {
      x: 0,
      y: 0,
      matrixTransform() {
        return { x: this.x, y: this.y };
      },
    };
  }

  getScreenCTM() {
    return {
      inverse() {
        return {};
      },
    };
  }

  getBoundingClientRect() {
    return { width: 1886, height: 1064 };
  }
}

function createMarker(index) {
  const marker = new MockElement();
  marker.marker = true;
  marker.setAttribute("class", "pit-marker");
  marker.setAttribute("data-index", index);
  return marker;
}

function createMap(
  pits = [
    {
      id: "R1-1",
      status: STATUS.HEALTHY,
      coordinates: { x: 100, y: 200 },
    },
  ],
) {
  const statusStyles = {
    [STATUS.HEALTHY]: { fill: "#123456", stroke: "#654321" },
  };
  const map = new MockElement();
  const artworkLayer = new MockElement();
  const pitsLayer = new MockElement();
  const zoomIn = new MockElement();
  const zoomOut = new MockElement();
  const reset = new MockElement();
  const zoomControl = new MockElement();
  zoomControl.eventHandlers = [];
  zoomControl.initialize = ({ onZoomIn, onZoomOut, onReset }) => {
    zoomControl.eventHandlers.forEach(({ button, handler }) => {
      button.removeEventListener("click", handler);
    });
    zoomControl.eventHandlers = [
      { button: zoomIn, handler: onZoomIn },
      { button: zoomOut, handler: onZoomOut },
      { button: reset, handler: onReset },
    ];
    zoomControl.eventHandlers.forEach(({ button, handler }) => {
      button.addEventListener("click", handler);
    });
  };

  map.setAttribute("viewBox", "0 0 1886 1064");
  map.selectors = { "#map-artwork": artworkLayer, "#pits": pitsLayer };

  const elements = {
    "#map": map,
    "#zoom-control": zoomControl,
    "zoom-control": zoomControl,
  };

  const documentRef = {
    createElementNS(namespace, tagName) {
      return new MockElement(tagName);
    },
  };
  const root = {
    ownerDocument: documentRef,
    querySelector(selector) {
      return elements[selector] || null;
    },
  };

  const selected = [];
  const controller = initMap({
    root,
    pits,
    statusStyles,
    onPitSelect(index) {
      selected.push(index);
    },
  });

  return {
    map,
    artworkLayer,
    pitsLayer,
    zoomIn,
    zoomOut,
    reset,
    selected,
    controller,
    root,
    pits,
    statusStyles,
  };
}

const INITIAL_VIEW_BOX = [0, 0, 1886, 1064];

function viewBox(map) {
  return map.getAttribute("viewBox").split(" ").map(Number);
}

test("starts at the default zoom level of 1", () => {
  const context = createMap();

  assert.deepEqual(viewBox(context.map), [0, 0, 1886, 1064]);
});

test("renders the map markers using injected status styles", () => {
  const context = createMap();

  const marker = context.pitsLayer.children.find(
    (element) => element.getAttribute("class") === "pit-marker",
  );
  assert.ok(marker);
  assert.equal(marker.getAttribute("fill"), "#123456");
  assert.equal(marker.getAttribute("stroke"), "#654321");

  context.controller.render();
  assert.equal(
    context.pitsLayer.children.filter(
      (element) => element.getAttribute("class") === "pit-marker",
    ).length,
    1,
  );
});

test("selects a marker with Enter or Space from the keyboard", () => {
  const context = createMap();
  const marker = createMarker(3);

  const enter = context.pitsLayer.dispatch("keydown", {
    target: marker,
    key: "Enter",
  });
  const space = context.pitsLayer.dispatch("keydown", {
    target: marker,
    key: " ",
  });

  assert.deepEqual(context.selected, [3, 3]);
  assert.equal(enter.defaultPrevented, true);
  assert.equal(space.defaultPrevented, true);
});

test("ignores unsupported keys and keyboard events outside a pit marker", () => {
  const context = createMap();

  context.pitsLayer.dispatch("keydown", {
    target: createMarker(1),
    key: "Escape",
  });
  context.pitsLayer.dispatch("keydown", {
    target: new MockElement(),
    key: "Enter",
  });

  assert.deepEqual(context.selected, []);
});

test("selects a marker on click when the pointer has not dragged", () => {
  const context = createMap();

  context.pitsLayer.dispatch("click", { target: createMarker(2) });
  context.pitsLayer.dispatch("click", { target: new MockElement() });

  assert.deepEqual(context.selected, [2]);
});

test("does not select a marker after a drag gesture", () => {
  const context = createMap();

  context.map.dispatch("pointerdown", {
    pointerId: 1,
    clientX: 10,
    clientY: 10,
  });
  context.map.dispatch("pointermove", {
    pointerId: 1,
    clientX: 30,
    clientY: 10,
  });
  context.map.dispatch("pointerup", {
    pointerId: 1,
    clientX: 30,
    clientY: 10,
  });
  context.pitsLayer.dispatch("click", { target: createMarker(0) });

  assert.deepEqual(context.selected, []);
  assert.notDeepEqual(viewBox(context.map), INITIAL_VIEW_BOX);
});

test("zoom controls change the view and reset restores the initial view", () => {
  const context = createMap();

  context.zoomIn.dispatch("click");
  assert.ok(viewBox(context.map)[2] < INITIAL_VIEW_BOX[2]);

  for (let index = 0; index < 20; index += 1) {
    context.zoomIn.dispatch("click");
  }
  assert.equal(viewBox(context.map)[2], 1886 / 10);

  for (let index = 0; index < 30; index += 1) {
    context.zoomOut.dispatch("click");
  }
  assert.equal(viewBox(context.map)[2], 1886 / 0.5);

  context.reset.dispatch("click");
  assert.deepEqual(viewBox(context.map), INITIAL_VIEW_BOX);
});

test("only intercepts ctrl-wheel events and zooms around the pointer", () => {
  const context = createMap();

  const ordinaryWheel = context.map.dispatch("wheel", {
    ctrlKey: false,
    deltaY: -100,
    clientX: 500,
    clientY: 300,
  });
  assert.equal(ordinaryWheel.defaultPrevented, false);
  assert.deepEqual(viewBox(context.map), INITIAL_VIEW_BOX);

  const pinchWheel = context.map.dispatch("wheel", {
    ctrlKey: true,
    deltaY: -100,
    clientX: 500,
    clientY: 300,
  });
  assert.equal(pinchWheel.defaultPrevented, true);
  assert.ok(viewBox(context.map)[2] < 1886);
});

test("supports pointer capture and two-pointer pinch zoom with midpoint panning", () => {
  const context = createMap();

  context.map.dispatch("pointerdown", {
    pointerId: 1,
    clientX: 100,
    clientY: 100,
  });
  context.map.dispatch("pointerdown", {
    pointerId: 2,
    clientX: 200,
    clientY: 100,
  });

  assert.equal(context.map.capturedPointerId, 2);

  context.map.dispatch("pointermove", {
    pointerId: 2,
    clientX: 300,
    clientY: 100,
  });

  assert.ok(viewBox(context.map)[2] < 1886);
});

test("resumes dragging with one pointer after the other pointer is released", () => {
  const context = createMap();

  context.map.dispatch("pointerdown", {
    pointerId: 1,
    clientX: 100,
    clientY: 100,
  });
  context.map.dispatch("pointerdown", {
    pointerId: 2,
    clientX: 200,
    clientY: 100,
  });
  context.map.dispatch("pointerup", {
    pointerId: 2,
    clientX: 200,
    clientY: 100,
  });

  const beforeMove = viewBox(context.map);
  context.map.dispatch("pointermove", {
    pointerId: 1,
    clientX: 120,
    clientY: 100,
  });

  assert.notDeepEqual(viewBox(context.map), beforeMove);
});

test("ignores pointer moves for pointers that are not active", () => {
  const context = createMap();

  context.map.dispatch("pointermove", {
    pointerId: 99,
    clientX: 200,
    clientY: 200,
  });

  assert.deepEqual(viewBox(context.map), INITIAL_VIEW_BOX);
});

test("pointer cancellation ends the active gesture without selecting a pit", () => {
  const context = createMap();

  context.map.dispatch("pointerdown", {
    pointerId: 1,
    clientX: 10,
    clientY: 10,
  });
  context.map.dispatch("pointercancel", {
    pointerId: 1,
    clientX: 10,
    clientY: 10,
  });
  context.pitsLayer.dispatch("click", { target: createMarker(0) });

  assert.deepEqual(context.selected, []);
});

test("rejects an SVG without a viewBox or either required map layer", () => {
  function initializeWith(map) {
    return () =>
      initMap({
        root: {
          querySelector(selector) {
            return selector === "#map" ? map : { initialize() {} };
          },
        },
        pits: [],
        onPitSelect() {},
        statusStyles: {},
      });
  }

  const missingViewBox = new MockElement();
  missingViewBox.selectors = {
    "#map-artwork": new MockElement(),
    "#pits": new MockElement(),
  };
  assert.throws(initializeWith(missingViewBox), /viewBox and map layers/);

  const missingArtworkLayer = new MockElement();
  missingArtworkLayer.setAttribute("viewBox", "0 0 100 100");
  missingArtworkLayer.selectors = { "#pits": new MockElement() };
  assert.throws(initializeWith(missingArtworkLayer), /viewBox and map layers/);

  const missingPitsLayer = new MockElement();
  missingPitsLayer.setAttribute("viewBox", "0 0 100 100");
  missingPitsLayer.selectors = { "#map-artwork": new MockElement() };
  assert.throws(initializeWith(missingPitsLayer), /viewBox and map layers/);
});

test("does not start a drag until movement exceeds the threshold", () => {
  const context = createMap();

  context.map.dispatch("pointerdown", {
    pointerId: 1,
    clientX: 10,
    clientY: 10,
  });
  context.map.dispatch("pointermove", {
    pointerId: 1,
    clientX: 13,
    clientY: 14,
  });

  assert.deepEqual(viewBox(context.map), INITIAL_VIEW_BOX);

  context.map.dispatch("pointerup", { pointerId: 1 });
  context.pitsLayer.dispatch("click", { target: createMarker(0) });

  assert.deepEqual(context.selected, [0]);
});

test("handles pointer events without pointer capture and ignores unknown releases", () => {
  const context = createMap();

  context.map.dispatch("pointerdown", {
    target: {},
    pointerId: 1,
    clientX: 10,
    clientY: 10,
  });
  context.map.dispatch("pointerup", { pointerId: 99 });
  context.map.dispatch("pointerup", { pointerId: 1 });

  assert.deepEqual(viewBox(context.map), INITIAL_VIEW_BOX);
});

test("re-establishes the pinch baseline when more than two pointers are active", () => {
  const context = createMap();

  context.map.dispatch("pointerdown", {
    pointerId: 1,
    clientX: 100,
    clientY: 100,
  });
  context.map.dispatch("pointerdown", {
    pointerId: 2,
    clientX: 200,
    clientY: 100,
  });
  context.map.dispatch("pointerdown", {
    pointerId: 3,
    clientX: 300,
    clientY: 100,
  });
  context.map.dispatch("pointerup", { pointerId: 3 });

  const beforeMove = viewBox(context.map);
  context.map.dispatch("pointermove", {
    pointerId: 2,
    clientX: 250,
    clientY: 100,
  });

  assert.notDeepEqual(viewBox(context.map), beforeMove);
});

test("ignores pinch movement when the initial pointer distance is zero", () => {
  const context = createMap();

  context.map.dispatch("pointerdown", {
    pointerId: 1,
    clientX: 100,
    clientY: 100,
  });
  context.map.dispatch("pointerdown", {
    pointerId: 2,
    clientX: 100,
    clientY: 100,
  });
  context.map.dispatch("pointermove", {
    pointerId: 2,
    clientX: 120,
    clientY: 100,
  });

  assert.deepEqual(viewBox(context.map), INITIAL_VIEW_BOX);
});

test("does not change the view when a ctrl-wheel gesture has no zoom delta", () => {
  const context = createMap();

  const event = context.map.dispatch("wheel", {
    ctrlKey: true,
    deltaY: 0,
    clientX: 500,
    clientY: 300,
  });

  assert.equal(event.defaultPrevented, true);
  assert.deepEqual(viewBox(context.map), INITIAL_VIEW_BOX);
});

test("does not select a marker after a multi-pointer gesture", () => {
  const context = createMap();

  context.map.dispatch("pointerdown", {
    pointerId: 1,
    clientX: 100,
    clientY: 100,
  });
  context.map.dispatch("pointerdown", {
    pointerId: 2,
    clientX: 200,
    clientY: 100,
  });
  context.map.dispatch("pointermove", {
    pointerId: 2,
    clientX: 240,
    clientY: 100,
  });
  context.pitsLayer.dispatch("click", { target: createMarker(0) });

  assert.deepEqual(context.selected, []);
});

test("reinitializing replaces map event handlers and pit selection callbacks", () => {
  const context = createMap();
  const nextSelected = [];

  initMap({
    root: context.root,
    pits: context.pits,
    statusStyles: context.statusStyles,
    onPitSelect(index) {
      nextSelected.push(index);
    },
  });

  const marker = createMarker(4);
  context.pitsLayer.dispatch("click", { target: marker });
  context.pitsLayer.dispatch("keydown", { target: marker, key: "Enter" });

  assert.deepEqual(context.selected, []);
  assert.deepEqual(nextSelected, [4, 4]);
  assert.equal(context.map.listeners.get("wheel").length, 1);
  assert.equal(context.map.listeners.get("pointerdown").length, 1);
  assert.equal(context.map.listeners.get("pointermove").length, 1);
  assert.equal(context.map.listeners.get("pointerup").length, 1);
  assert.equal(context.map.listeners.get("pointercancel").length, 1);
  assert.equal(context.pitsLayer.listeners.get("click").length, 1);
  assert.equal(context.pitsLayer.listeners.get("keydown").length, 1);
  assert.equal(context.zoomIn.listeners.get("click").length, 1);
});
