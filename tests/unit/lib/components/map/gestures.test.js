import { test } from "vitest";
import assert from "node:assert/strict";
import { getViewBox } from "../../../../../lib/components/map/util.js";
import {
  getDragTransform,
  getPinchState,
  getPinchTransform,
} from "../../../../../lib/components/map/gestures.js";

test("pinch state returns the distance and midpoint between two pointers", () => {
  assert.deepEqual(getPinchState({ x: 0, y: 0 }, { x: 6, y: 8 }), {
    distance: 10,
    midpoint: { x: 3, y: 4 },
  });
});

test("pinch state is unavailable until two pointers are active", () => {
  assert.equal(getPinchState({ x: 0, y: 0 }), null);
  assert.equal(getPinchState(null, { x: 6, y: 8 }), null);
});

test("drag starts only after the pointer moves beyond the threshold", () => {
  const startPointer = { x: 0, y: 0 };
  const startPan = { x: 10, y: 20 };
  const viewport = { width: 500, height: 400 };
  const viewBox = { width: 1000, height: 800 };

  const atThreshold = getDragTransform({
    startPointer,
    currentPointer: { x: 3, y: 4 },
    startPan,
    viewport,
    viewBox,
  });
  const beyondThreshold = getDragTransform({
    startPointer,
    currentPointer: { x: 3, y: 4.01 },
    startPan,
    viewport,
    viewBox,
  });

  assert.equal(atThreshold.moved, false);
  assert.equal(beyondThreshold.moved, true);
});

test("drag transformation accounts for viewport scale", () => {
  const options = {
    startPointer: { x: 100, y: 100 },
    currentPointer: { x: 180, y: 140 },
    startPan: { x: 10, y: 20 },
    viewBox: { width: 1000, height: 800 },
  };

  const largeViewport = getDragTransform({
    ...options,
    viewport: { width: 800, height: 800 },
  });
  const smallerViewport = getDragTransform({
    ...options,
    viewport: { width: 500, height: 400 },
  });

  assert.deepEqual(largeViewport, { panX: 110, panY: 70, moved: true });
  assert.deepEqual(smallerViewport, { panX: 170, panY: 100, moved: true });
});

test("pinch zoom is constrained by the configured minimum and maximum", () => {
  const options = {
    currentZoom: 2,
    currentPan: { x: 0, y: 0 },
    startZoom: 2,
    startDistance: 100,
    lastMidpoint: { x: 250, y: 200 },
    midpoint: { x: 250, y: 200 },
    anchor: { x: 500, y: 400 },
    viewBox: { x: 0, y: 0, width: 1000, height: 800 },
    viewport: { width: 500, height: 400 },
    zoomLimits: { min: 1, max: 4 },
  };

  const maximumZoom = getPinchTransform({
    ...options,
    currentDistance: 1000,
  });
  const minimumZoom = getPinchTransform({
    ...options,
    currentDistance: 10,
  });

  assert.equal(maximumZoom.zoom, 4);
  assert.equal(minimumZoom.zoom, 1);
});

test("pinch transformation accounts for midpoint translation", () => {
  const transform = getPinchTransform({
    currentZoom: 1,
    currentPan: { x: 0, y: 0 },
    startZoom: 1,
    startDistance: 100,
    currentDistance: 100,
    lastMidpoint: { x: 100, y: 100 },
    midpoint: { x: 110, y: 120 },
    anchor: { x: 500, y: 400 },
    viewBox: { x: 0, y: 0, width: 1000, height: 800 },
    viewport: { width: 500, height: 400 },
    zoomLimits: { min: 0.5, max: 10 },
  });

  assert.deepEqual(transform, { zoom: 1, panX: 20, panY: 40 });
});

test("pinch transformation combines anchored zoom and midpoint translation", () => {
  const transform = getPinchTransform({
    currentZoom: 1,
    currentPan: { x: 0, y: 0 },
    startZoom: 1,
    startDistance: 100,
    currentDistance: 200,
    lastMidpoint: { x: 100, y: 100 },
    midpoint: { x: 110, y: 120 },
    anchor: { x: 500, y: 400 },
    viewBox: { x: 0, y: 0, width: 1000, height: 800 },
    viewport: { width: 500, height: 400 },
    zoomLimits: { min: 0.5, max: 10 },
  });

  assert.deepEqual(transform, { zoom: 2, panX: 20, panY: 40 });
});

test("pinch zoom preserves an off-centre anchor with an existing pan", () => {
  const viewBox = { x: 100, y: 200, width: 1000, height: 800 };
  const currentZoom = 1.5;
  const currentPan = { x: 70, y: -35 };
  const viewport = { width: 500, height: 400 };
  const anchor = { x: 730, y: 390 };

  const currentView = getViewBox({
    viewBoxX: viewBox.x,
    viewBoxY: viewBox.y,
    viewBoxWidth: viewBox.width,
    viewBoxHeight: viewBox.height,
    zoom: currentZoom,
    panX: currentPan.x,
    panY: currentPan.y,
  });
  const transform = getPinchTransform({
    currentZoom,
    currentPan,
    startZoom: currentZoom,
    startDistance: 100,
    currentDistance: 160,
    lastMidpoint: { x: 180, y: 140 },
    midpoint: { x: 180, y: 140 },
    anchor,
    viewBox,
    viewport,
    zoomLimits: { min: 0.5, max: 10 },
  });
  const nextView = getViewBox({
    viewBoxX: viewBox.x,
    viewBoxY: viewBox.y,
    viewBoxWidth: viewBox.width,
    viewBoxHeight: viewBox.height,
    zoom: transform.zoom,
    panX: transform.panX,
    panY: transform.panY,
  });

  assert.notEqual(anchor.x, viewBox.x + viewBox.width / 2);
  assert.notEqual(anchor.y, viewBox.y + viewBox.height / 2);
  assert.ok(
    Math.abs(
      (anchor.x - currentView.x) / currentView.width -
        (anchor.x - nextView.x) / nextView.width,
    ) < 1e-12,
  );
  assert.ok(
    Math.abs(
      (anchor.y - currentView.y) / currentView.height -
        (anchor.y - nextView.y) / nextView.height,
    ) < 1e-12,
  );
});

test("pinch zoom anchors at the previous midpoint before translating to the new midpoint", () => {
  const viewBox = { x: 0, y: 0, width: 1000, height: 800 };
  const viewport = { width: 500, height: 400 };
  const lastMidpoint = { x: 100, y: 100 };
  const midpoint = { x: 110, y: 120 };
  const anchor = {
    x: lastMidpoint.x * (viewBox.width / viewport.width),
    y: lastMidpoint.y * (viewBox.height / viewport.height),
  };

  const transform = getPinchTransform({
    currentZoom: 1,
    currentPan: { x: 0, y: 0 },
    startZoom: 1,
    startDistance: 100,
    currentDistance: 200,
    lastMidpoint,
    midpoint,
    anchor,
    viewBox,
    viewport,
    zoomLimits: { min: 0.5, max: 10 },
  });
  const nextView = getViewBox({
    viewBoxX: viewBox.x,
    viewBoxY: viewBox.y,
    viewBoxWidth: viewBox.width,
    viewBoxHeight: viewBox.height,
    zoom: transform.zoom,
    panX: transform.panX,
    panY: transform.panY,
  });

  assert.ok(
    Math.abs(
      (anchor.x - nextView.x) / nextView.width - midpoint.x / viewport.width,
    ) < 1e-12,
  );
  assert.ok(
    Math.abs(
      (anchor.y - nextView.y) / nextView.height - midpoint.y / viewport.height,
    ) < 1e-12,
  );
});
