import { getZoomTransform } from "./util.js";

export function getPinchState(first, second) {
  if (!first || !second) return null;

  return {
    distance: Math.hypot(second.x - first.x, second.y - first.y),
    midpoint: {
      x: (first.x + second.x) / 2,
      y: (first.y + second.y) / 2,
    },
  };
}

const PAN_START_THRESHOLD = 5;

export function getDragTransform({
  startPointer,
  currentPointer,
  startPan,
  viewport,
  viewBox,
}) {
  const deltaX = currentPointer.x - startPointer.x;
  const deltaY = currentPointer.y - startPointer.y;
  const moved = Math.hypot(deltaX, deltaY) > PAN_START_THRESHOLD;
  const scale = Math.min(
    viewport.width / viewBox.width,
    viewport.height / viewBox.height,
  );

  return {
    panX: startPan.x + deltaX / scale,
    panY: startPan.y + deltaY / scale,
    moved,
  };
}

export function getPinchTransform({
  currentZoom,
  currentPan,
  startZoom,
  startDistance,
  currentDistance,
  lastMidpoint,
  midpoint,
  anchor,
  viewBox,
  viewport,
  zoomLimits,
}) {
  const transform = getZoomTransform({
    currentZoom,
    nextZoom: startZoom * (currentDistance / startDistance),
    currentPan,
    anchor,
    viewBox,
    zoomLimits,
  });

  const scale = Math.min(
    viewport.width / viewBox.width,
    viewport.height / viewBox.height,
  );

  return {
    ...transform,
    panX: transform.panX + (midpoint.x - lastMidpoint.x) / scale,
    panY: transform.panY + (midpoint.y - lastMidpoint.y) / scale,
  };
}
