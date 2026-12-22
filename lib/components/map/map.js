import "../zoom-control/zoom-control.js";
const northIndicatorImage = new URL(
  "../../assets/north-indicator.webp",
  import.meta.url,
).href;
import { renderPitsInSVG } from "./rendering.js";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

const template = `
  <div id="map-wrap" class="map-wrap relative grid place-items-center w-full h-full min-w-0 min-h-0">
    <p
      id="filter-results"
      data-test="filter-results"
      class="filter-results flex items-center text-sm font-bold rounded-full"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    ></p>
    <zoom-control data-test="zoom-controls"></zoom-control>
    <div data-test="map-viewport" class="map-viewport grid w-full h-full min-w-0 min-h-0 place-items-center"></div>
    <div data-test="north-indicator" class="north-indicator absolute" role="img" aria-label="North">
      <img src="${northIndicatorImage}" alt="" />
    </div>
    <div data-test="map-attribution" class="map-attribution absolute text-xs">
      <span>Powered by</span>
      <a
        href="https://github.com/mom-jochhona/plantation-explorer"
        target="_blank"
        rel="noopener noreferrer"
        data-test="map-attribution-link"
      >mom-jochhona/plantation-explorer</a>
    </div>
  </div>
`;

class MapComponent extends (globalThis.HTMLElement ?? class {}) {
  connectedCallback() {
    if (this.hasAttribute("data-mounted")) return;

    const artwork = this.querySelector(":scope > svg");

    if (!artwork || !artwork.getAttribute("viewBox")) {
      throw new Error("Map component requires an SVG child with a viewBox.");
    }

    this.innerHTML = template;
    const viewport = this.querySelector(".map-viewport");

    artwork.id = "map";
    artwork.setAttribute("data-test", "map");
    artwork.classList.add("map-canvas", "bg-white");
    artwork.setAttribute("preserveAspectRatio", "xMidYMid meet");
    artwork.setAttribute("role", "group");
    artwork.setAttribute("aria-labelledby", "map-title map-description");

    const documentRef = this.ownerDocument;

    const title = documentRef.createElementNS(SVG_NAMESPACE, "title");
    title.id = "map-title";
    title.setAttribute("data-test", "map-title");
    title.textContent = "Interactive map";

    const description = documentRef.createElementNS(SVG_NAMESPACE, "desc");
    description.id = "map-description";
    description.setAttribute("data-test", "map-description");
    description.textContent =
      "An interactive map with selectable markers. Use the map controls to zoom and drag to pan.";

    const artworkLayer = documentRef.createElementNS(SVG_NAMESPACE, "g");
    artworkLayer.id = "map-artwork";
    artworkLayer.setAttribute("data-test", "map-artwork");
    artworkLayer.append(...Array.from(artwork.childNodes));

    const pitsLayer = documentRef.createElementNS(SVG_NAMESPACE, "g");
    pitsLayer.id = "pits";
    pitsLayer.setAttribute("data-test", "map-pits");
    pitsLayer.classList.add("pit-layer");

    artwork.replaceChildren(title, description, artworkLayer, pitsLayer);
    viewport.append(artwork);
    this.setAttribute("data-mounted", "");
  }

  initialize(options) {
    if (!this.hasAttribute("data-mounted")) {
      throw new Error("Map component has not been mounted.");
    }

    return initMap({ root: this, ...options });
  }
}

if (globalThis.customElements && !customElements.get("map-component")) {
  customElements.define("map-component", MapComponent);
}

export const DEFAULT_MAP_CONFIG = Object.freeze({
  pitRadius: 16,
  initialZoom: 1,
  minZoom: 0.5,
  maxZoom: 10,
  title: "Interactive map",
  description:
    "An interactive map with selectable markers. Use the map controls to zoom and drag to pan.",
  northIndicator: Object.freeze({
    label: "North",
    imageSrc: northIndicatorImage,
  }),
  zoomControl: Object.freeze({
    groupLabel: "Map zoom controls",
    zoomInLabel: "Zoom in",
    zoomOutLabel: "Zoom out",
    resetLabel: "Reset zoom",
  }),
});

export function resolveMapConfig(config = {}) {
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    throw new TypeError("Map config must be an object.");
  }

  const resolved = {
    ...DEFAULT_MAP_CONFIG,
    ...config,
    northIndicator: {
      ...DEFAULT_MAP_CONFIG.northIndicator,
      ...config.northIndicator,
    },
    zoomControl: {
      ...DEFAULT_MAP_CONFIG.zoomControl,
      ...config.zoomControl,
    },
  };

  for (const key of ["pitRadius", "initialZoom", "minZoom", "maxZoom"]) {
    if (!Number.isFinite(resolved[key])) {
      throw new TypeError(`Map config "${key}" must be a finite number.`);
    }
  }

  if (resolved.pitRadius <= 0) {
    throw new RangeError('Map config "pitRadius" must be greater than 0.');
  }

  if (resolved.minZoom <= 0 || resolved.maxZoom <= resolved.minZoom) {
    throw new RangeError("Map config must have 0 < minZoom < maxZoom.");
  }

  if (
    resolved.initialZoom < resolved.minZoom ||
    resolved.initialZoom > resolved.maxZoom
  ) {
    throw new RangeError(
      "Map config initialZoom must be within the zoom limits.",
    );
  }

  const labels = [
    resolved.title,
    resolved.description,
    resolved.northIndicator.label,
    resolved.northIndicator.imageSrc,
    resolved.zoomControl.groupLabel,
    resolved.zoomControl.zoomInLabel,
    resolved.zoomControl.zoomOutLabel,
    resolved.zoomControl.resetLabel,
  ];

  if (labels.some((value) => typeof value !== "string" || !value.trim())) {
    throw new TypeError(
      "Map text and asset configuration values must be non-empty strings.",
    );
  }

  return resolved;
}

const PAN_START_THRESHOLD = 5;
const mapInstanceCleanups = new WeakMap();
const mapInitialViewBoxes = new WeakMap();

export function initMap({
  root,
  pits,
  statusStyles = {},
  onPitSelect,
  config = {},
}) {
  if (!root?.querySelector) {
    throw new TypeError("Map initialization requires a component root.");
  }
  if (!Array.isArray(pits)) {
    throw new TypeError("Map initialization requires a pits array.");
  }
  if (typeof onPitSelect !== "function") {
    throw new TypeError("Map initialization requires an onPitSelect callback.");
  }
  if (
    !statusStyles ||
    typeof statusStyles !== "object" ||
    Array.isArray(statusStyles)
  ) {
    throw new TypeError("Map status styles must be an object.");
  }
  for (const [status, style] of Object.entries(statusStyles)) {
    if (!style || typeof style !== "object" || Array.isArray(style)) {
      throw new TypeError(`Map status style "${status}" must be an object.`);
    }
    for (const property of ["fill", "stroke"]) {
      if (
        style[property] !== undefined &&
        (typeof style[property] !== "string" || !style[property].trim())
      ) {
        throw new TypeError(
          `Map status style "${status}" ${property} must be a non-empty string.`,
        );
      }
    }
  }
  const mapConfig = resolveMapConfig(config);
  const map = root.querySelector("#map");

  if (!map) {
    throw new Error(
      "Map SVG was not found. Ensure the map component is connected and contains SVG artwork.",
    );
  }
  const artworkLayer = map.querySelector("#map-artwork");
  const pitsLayer = map.querySelector("#pits");
  const currentViewBox = map.getAttribute("viewBox");

  if (!currentViewBox || !artworkLayer || !pitsLayer) {
    throw new Error(
      "Map component must contain an SVG with a viewBox and map layers.",
    );
  }

  // Keep the SVG's original coordinate system independently of its mutable
  // current viewBox so a later initialization never adopts a zoomed/panned view.
  let originalViewBox = mapInitialViewBoxes.get(map);

  if (!originalViewBox) {
    originalViewBox = currentViewBox;
    mapInitialViewBoxes.set(map, originalViewBox);
  }

  const mapSettings = { ...mapConfig, viewBox: originalViewBox };
  map.querySelector("#map-title").textContent = mapConfig.title;
  map.querySelector("#map-description").textContent = mapConfig.description;
  const northIndicator = root.querySelector(".north-indicator");

  if (!northIndicator) {
    throw new Error("Map component is missing its north indicator.");
  }

  northIndicator.setAttribute("aria-label", mapConfig.northIndicator.label);
  northIndicator.querySelector("img").src = mapConfig.northIndicator.imageSrc;
  const [viewBoxX, viewBoxY, viewBoxWidth, viewBoxHeight] = originalViewBox
    .trim()
    .split(/\s+/)
    .map(Number);
  const documentRef = root.ownerDocument ?? globalThis.document;

  mapInstanceCleanups.get(map)?.();
  const controller = new AbortController();

  function addEventListener(target, type, handler, options = {}) {
    target.addEventListener(type, handler, {
      ...options,
      signal: controller.signal,
    });
  }

  // Map zoom and pan state.
  let zoom = mapSettings.initialZoom;
  let panX = 0;
  let panY = 0;
  let dragging = false;
  let pointerMoved = false;
  let startX = 0;
  let startY = 0;
  let startPanX = 0;
  let startPanY = 0;

  // Track active pointers for touch gestures.
  const activePointers = new Map();

  let pinchStartDistance = 0;
  let pinchStartZoom = 1;
  let lastPinchMidpoint = null;

  function getViewBox() {
    // Zoom reduces the visible SVG coordinate range. The subtraction of
    // half the size difference keeps the zoom centred before panning.
    const width = viewBoxWidth / zoom;
    const height = viewBoxHeight / zoom;
    const x = viewBoxX + (viewBoxWidth - width) / 2 - panX / zoom;
    const y = viewBoxY + (viewBoxHeight - height) / 2 - panY / zoom;

    return { x, y, width, height };
  }

  function applyView() {
    const view = getViewBox();
    map.setAttribute(
      "viewBox",
      `${view.x} ${view.y} ${view.width} ${view.height}`,
    );
  }

  // Convert a screen position to SVG coordinates, accounting for the current viewBox.
  function getSvgPoint(clientX, clientY) {
    const point = map.createSVGPoint();
    point.x = clientX;
    point.y = clientY;

    return point.matrixTransform(map.getScreenCTM().inverse());
  }

  // Zoom around the pointer rather than the map centre. First find the
  // pointer's position as a fraction of the current viewBox; then calculate
  // the new viewBox origin so that the same SVG point stays under the pointer.
  function zoomAtPoint(nextZoom, clientX, clientY) {
    const boundedZoom = Math.max(
      mapSettings.minZoom,
      Math.min(mapSettings.maxZoom, nextZoom),
    );

    if (boundedZoom === zoom) return;

    const anchor = getSvgPoint(clientX, clientY);
    const oldView = getViewBox();
    const nextWidth = viewBoxWidth / boundedZoom;
    const nextHeight = viewBoxHeight / boundedZoom;

    const horizontalAnchorRatio = (anchor.x - oldView.x) / oldView.width;
    const verticalAnchorRatio = (anchor.y - oldView.y) / oldView.height;

    const nextX = anchor.x - horizontalAnchorRatio * nextWidth;
    const nextY = anchor.y - verticalAnchorRatio * nextHeight;

    // Keep the SVG point beneath the pointer stationary while zooming.
    zoom = boundedZoom;
    panX = zoom * (viewBoxX + (viewBoxWidth - nextWidth) / 2 - nextX);
    panY = zoom * (viewBoxY + (viewBoxHeight - nextHeight) / 2 - nextY);

    applyView();
  }

  function zoomIn() {
    zoom = Math.min(mapSettings.maxZoom, zoom * 1.25);
    applyView();
  }

  function zoomOut() {
    zoom = Math.max(mapSettings.minZoom, zoom / 1.25);
    applyView();
  }

  function resetView() {
    zoom = mapSettings.initialZoom;
    panX = 0;
    panY = 0;
    applyView();
  }

  root.querySelector("zoom-control").initialize({
    onZoomIn: zoomIn,
    onZoomOut: zoomOut,
    onReset: resetView,
    config: mapConfig.zoomControl,
    signal: controller.signal,
  });

  applyView();

  // Trackpad pinch gestures commonly arrive as wheel events with ctrlKey=true.
  // Intercept only those gestures over the map; ordinary mouse-wheel scrolling is untouched.
  addEventListener(
    map,
    "wheel",
    (event) => {
      if (!event.ctrlKey) return;

      event.preventDefault();

      const zoomFactor = Math.exp(-event.deltaY * 0.002);
      zoomAtPoint(zoom * zoomFactor, event.clientX, event.clientY);
    },
    { passive: false },
  );

  // Calculate the distance and midpoint between the first two active pointers.
  function getPinchState() {
    const [a, b] = [...activePointers.values()].slice(0, 2);

    if (!a || !b) return null;

    return {
      distance: Math.hypot(b.x - a.x, b.y - a.y),
      midpoint: {
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2,
      },
    };
  }

  // Establish a new baseline for pinch zoom.
  function resetPinchBaseline() {
    const state = getPinchState();

    if (!state) return;

    pinchStartDistance = state.distance;
    pinchStartZoom = zoom;
    lastPinchMidpoint = state.midpoint;
  }

  addEventListener(map, "pointerdown", (event) => {
    const wasEmpty = activePointers.size === 0;

    activePointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    if (wasEmpty) {
      // First pointer: prepare for normal dragging.
      dragging = true;
      pointerMoved = false;

      startX = event.clientX;
      startY = event.clientY;
      startPanX = panX;
      startPanY = panY;
    } else if (activePointers.size === 2) {
      // Second pointer: switch from dragging to pinch zoom.
      dragging = false;
      pointerMoved = true;

      resetPinchBaseline();
    }

    if (event.target.setPointerCapture) {
      event.target.setPointerCapture(event.pointerId);
    }
  });

  addEventListener(map, "pointermove", (event) => {
    if (!activePointers.has(event.pointerId)) return;

    activePointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    if (activePointers.size >= 2) {
      const state = getPinchState();

      if (!state || !pinchStartDistance || !lastPinchMidpoint) return;

      const { distance, midpoint } = state;

      // Calculate zoom relative to the initial pinch distance.
      const nextZoom = pinchStartZoom * (distance / pinchStartDistance);

      zoomAtPoint(nextZoom, midpoint.x, midpoint.y);

      // Also allow the midpoint itself to move (two-finger pan).
      const dx = midpoint.x - lastPinchMidpoint.x;
      const dy = midpoint.y - lastPinchMidpoint.y;

      if (dx || dy) {
        panX += dx;
        panY += dy;
        applyView();
      }

      lastPinchMidpoint = midpoint;
      return;
    }

    // Single pointer: retain existing drag-to-pan behaviour.
    if (!dragging) return;

    const dx = event.clientX - startX;
    const dy = event.clientY - startY;

    if (Math.hypot(dx, dy) > PAN_START_THRESHOLD) pointerMoved = true;

    if (pointerMoved) {
      // Convert screen-pixel movement into SVG coordinate units.
      // SVG uses one common scale for both axes to preserve its aspect ratio.
      const rect = map.getBoundingClientRect();
      const svgScale = Math.min(
        rect.width / viewBoxWidth,
        rect.height / viewBoxHeight,
      );

      panX = startPanX + dx / svgScale;
      panY = startPanY + dy / svgScale;
      applyView();
    }
  });

  function finishPointer(event) {
    if (!activePointers.has(event.pointerId)) return;

    if (event.type === "pointercancel") {
      pointerMoved = true;
    }

    activePointers.delete(event.pointerId);

    if (activePointers.size === 0) {
      dragging = false;
      pinchStartDistance = 0;
      lastPinchMidpoint = null;
    } else if (activePointers.size === 1) {
      // One finger remains: resume dragging from its current position.
      const remaining = activePointers.values().next().value;

      dragging = true;
      pointerMoved = true;

      startX = remaining.x;
      startY = remaining.y;
      startPanX = panX;
      startPanY = panY;

      pinchStartDistance = 0;
      lastPinchMidpoint = null;
    } else {
      // Re-establish the baseline if more than two pointers were used.
      resetPinchBaseline();
    }
  }

  addEventListener(map, "pointerup", finishPointer);
  addEventListener(map, "pointercancel", finishPointer);

  addEventListener(pitsLayer, "keydown", (event) => {
    const marker = event.target.closest(".pit-marker");
    if (!marker || (event.key !== "Enter" && event.key !== " ")) return;

    event.preventDefault();
    onPitSelect(Number(marker.getAttribute("data-index")));
  });

  addEventListener(pitsLayer, "click", (event) => {
    const marker = event.target.closest(".pit-marker");
    if (marker && !pointerMoved) {
      onPitSelect(Number(marker.getAttribute("data-index")));
    }
  });

  function render() {
    if (destroyed) return;
    renderPitsInSVG(mapSettings, pits, pitsLayer, statusStyles, documentRef);
  }

  let destroyed = false;

  function destroy() {
    if (destroyed) return;
    destroyed = true;

    controller.abort();
    activePointers.clear();
    dragging = false;
    pinchStartDistance = 0;
    lastPinchMidpoint = null;
    if (mapInstanceCleanups.get(map) === destroy) {
      mapInstanceCleanups.delete(map);
    }
  }

  mapInstanceCleanups.set(map, destroy);

  render();

  return { render, destroy };
}
