import "../zoom-control/zoom-control.js";
import { renderPitsInSVG } from "./pit-rendering.js";
import {
  getBoundedZoom,
  getViewBox,
  getZoomTransform,
  northIndicatorImage,
  resolveMapConfig,
  validatePitRenderingSpec,
} from "./util.js";
import {
  getDragTransform,
  getPinchState,
  getPinchTransform,
} from "./gestures.js";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

const template = `
  <div id="map-wrap" class="map-wrap relative grid place-items-center w-full h-full min-w-0 min-h-0">
    <zoom-control data-test="zoom-controls"></zoom-control>
    <div data-test="map-viewport" class="map-viewport grid w-full h-full min-w-0 min-h-0 place-items-center"></div>
    <div data-test="north-indicator" class="north-indicator absolute" role="img" aria-label="North">
      <img src="${northIndicatorImage}" alt="" />
    </div>
    <div data-test="library-attribution" class="library-attribution absolute text-xs">
      <span>Powered by</span>
      <a
        href="https://github.com/mom-jochhona/plantation-explorer"
        target="_blank"
        rel="noopener noreferrer"
        data-test="library-attribution-link"
      >mom-jochhona/plantation-explorer</a>
    </div>
  </div>
`;

export class MapComponent extends (globalThis.HTMLElement ?? class {}) {
  originalSVG = null;
  map = null;
  pits = [];
  onPitSelect = null;
  pitRenderingSpec = {};
  mapSettings = null;
  originalViewBox = null;
  viewBoxX = 0;
  viewBoxY = 0;
  viewBoxWidth = 0;
  viewBoxHeight = 0;
  documentRef = null;
  northIndicator = null;
  zoomControl = null;
  pitsLayer = null;
  eventListenerController = null;

  zoom = 1;
  panX = 0;
  panY = 0;
  dragging = false;
  pointerMoved = false;
  startX = 0;
  startY = 0;
  startPanX = 0;
  startPanY = 0;
  activePointers = new Map();
  pinchStartDistance = 0;
  pinchStartZoom = 1;
  lastPinchMidpoint = null;

  connectedCallback() {
    this.mount();
  }

  mount() {
    if (
      this.querySelector('[data-test="map-viewport"] > svg[data-test="map"]')
    ) {
      return;
    }

    this.originalSVG ??= this.querySelector(":scope > svg");

    if (!this.originalSVG || !this.originalSVG.getAttribute("viewBox")) {
      throw new Error("Map component requires an SVG child with a viewBox.");
    }

    const mapSVG = this.originalSVG.cloneNode(true);

    this.innerHTML = template;
    const viewport = this.querySelector('[data-test="map-viewport"]');

    mapSVG.id = "map";
    mapSVG.setAttribute("data-test", "map");
    mapSVG.classList.add("map-canvas", "bg-white");
    mapSVG.setAttribute("preserveAspectRatio", "xMidYMid meet");
    mapSVG.setAttribute("role", "group");
    mapSVG.setAttribute("aria-labelledby", "map-title map-description");

    const title = this.ownerDocument.createElementNS(SVG_NAMESPACE, "title");
    title.id = "map-title";
    title.setAttribute("data-test", "map-title");

    const description = this.ownerDocument.createElementNS(
      SVG_NAMESPACE,
      "desc",
    );
    description.id = "map-description";
    description.setAttribute("data-test", "map-description");

    const baseMapLayer = this.ownerDocument.createElementNS(SVG_NAMESPACE, "g");
    baseMapLayer.id = "map-artwork";
    baseMapLayer.setAttribute("data-test", "map-artwork");
    baseMapLayer.append(...Array.from(mapSVG.childNodes));

    const pitsLayer = this.ownerDocument.createElementNS(SVG_NAMESPACE, "g");
    pitsLayer.id = "pits";
    pitsLayer.setAttribute("data-test", "map-pits");
    pitsLayer.classList.add("pit-layer");

    mapSVG.replaceChildren(title, description, baseMapLayer, pitsLayer);
    viewport.append(mapSVG);
  }

  disconnectedCallback() {
    this.destroy();
  }

  initialize({
    root = this,
    pits,
    onPitSelect,
    pitRenderingSpec = {},
    config = {},
  } = {}) {
    if (root !== this) {
      throw new TypeError("Map initialization root must be this component.");
    }
    if (!Array.isArray(pits)) {
      throw new TypeError("Map initialization requires a pits array.");
    }
    if (typeof onPitSelect !== "function") {
      throw new TypeError(
        "Map initialization requires an onPitSelect callback.",
      );
    }

    validatePitRenderingSpec(pitRenderingSpec);

    const mapSettings = resolveMapConfig(config);

    this.destroy();
    this.mount();

    const { map, pitsLayer, northIndicator, zoomControl } =
      this.getMapElements();

    this.map = map;
    this.pits = pits;
    this.onPitSelect = onPitSelect;
    this.pitRenderingSpec = pitRenderingSpec;
    this.mapSettings = mapSettings;
    this.originalViewBox = this.originalSVG.getAttribute("viewBox");
    this.documentRef = this.ownerDocument ?? globalThis.document;
    this.northIndicator = northIndicator;
    this.zoomControl = zoomControl;
    this.pitsLayer = pitsLayer;

    [this.viewBoxX, this.viewBoxY, this.viewBoxWidth, this.viewBoxHeight] =
      this.originalViewBox.trim().split(/\s+/).map(Number);

    this.zoom = mapSettings.initialZoom;
    this.panX = 0;
    this.panY = 0;
    this.resetPointerState();
    this.eventListenerController = new AbortController();

    map.querySelector('[data-test="map-title"]').textContent =
      mapSettings.title;
    map.querySelector('[data-test="map-description"]').textContent =
      mapSettings.description;
    northIndicator.setAttribute("aria-label", mapSettings.northIndicator.label);
    northIndicator.querySelector("img").src =
      mapSettings.northIndicator.imageSrc;

    zoomControl.initialize({
      onZoomIn: this.zoomIn.bind(this),
      onZoomOut: this.zoomOut.bind(this),
      onReset: this.resetView.bind(this),
      config: mapSettings.zoomControl,
    });

    this.addMapEventListeners();
    this.applyView();
    this.render();
  }

  getMapElements() {
    const map = this.querySelector('[data-test="map"]');

    if (!map) {
      throw new Error(
        "Map SVG was not found. Ensure the map component is connected and contains SVG artwork.",
      );
    }

    const baseMapLayer = map.querySelector('[data-test="map-artwork"]');
    const pitsLayer = map.querySelector('[data-test="map-pits"]');

    if (
      !this.originalSVG.getAttribute("viewBox") ||
      !baseMapLayer ||
      !pitsLayer
    ) {
      throw new Error(
        "Map component must contain an SVG with a viewBox and map layers.",
      );
    }

    const northIndicator = this.querySelector('[data-test="north-indicator"]');
    const zoomControl = this.querySelector("zoom-control");

    if (!northIndicator) {
      throw new Error("Map component is missing its north indicator.");
    }
    if (!zoomControl) {
      throw new Error("Map component is missing its zoom control.");
    }

    return { map, pitsLayer, northIndicator, zoomControl };
  }

  addManagedEventListener(target, type, handler, options = {}) {
    target.addEventListener(type, handler.bind(this), {
      ...options,
      signal: this.eventListenerController.signal,
    });
  }

  addMapEventListeners() {
    this.addManagedEventListener(this.map, "wheel", this.handleWheel, {
      passive: false,
    });
    this.addManagedEventListener(
      this.map,
      "pointerdown",
      this.handlePointerDown,
    );
    this.addManagedEventListener(
      this.map,
      "pointermove",
      this.handlePointerMove,
    );
    this.addManagedEventListener(this.map, "pointerup", this.finishPointer);
    this.addManagedEventListener(this.map, "pointercancel", this.finishPointer);
    this.addManagedEventListener(
      this.pitsLayer,
      "keydown",
      this.handlePitKeydown,
    );
    this.addManagedEventListener(this.pitsLayer, "click", this.handlePitClick);
  }

  getViewBox() {
    return getViewBox({
      viewBoxX: this.viewBoxX,
      viewBoxY: this.viewBoxY,
      viewBoxWidth: this.viewBoxWidth,
      viewBoxHeight: this.viewBoxHeight,
      zoom: this.zoom,
      panX: this.panX,
      panY: this.panY,
    });
  }

  applyView() {
    const view = this.getViewBox();
    this.map.setAttribute(
      "viewBox",
      `${view.x} ${view.y} ${view.width} ${view.height}`,
    );
  }

  getSvgPoint(clientX, clientY) {
    const point = this.map.createSVGPoint();
    point.x = clientX;
    point.y = clientY;

    return point.matrixTransform(this.map.getScreenCTM().inverse());
  }

  zoomAtPoint(nextZoom, clientX, clientY) {
    const transform = getZoomTransform({
      currentZoom: this.zoom,
      nextZoom,
      currentPan: { x: this.panX, y: this.panY },
      anchor: this.getSvgPoint(clientX, clientY),
      viewBox: {
        x: this.viewBoxX,
        y: this.viewBoxY,
        width: this.viewBoxWidth,
        height: this.viewBoxHeight,
      },
      zoomLimits: {
        min: this.mapSettings.minZoom,
        max: this.mapSettings.maxZoom,
      },
    });

    if (transform.zoom === this.zoom) return;

    this.zoom = transform.zoom;
    this.panX = transform.panX;
    this.panY = transform.panY;
    this.applyView();
  }

  setZoom(nextZoom) {
    const zoom = getBoundedZoom(nextZoom, this.mapSettings);

    if (zoom === this.zoom) return;

    this.zoom = zoom;
    this.applyView();
  }

  zoomIn() {
    this.setZoom(this.zoom * 1.25);
  }

  zoomOut() {
    this.setZoom(this.zoom / 1.25);
  }

  resetView() {
    this.zoom = this.mapSettings.initialZoom;
    this.panX = 0;
    this.panY = 0;
    this.applyView();
  }

  handleWheel(event) {
    if (!event.ctrlKey) return;

    event.preventDefault();
    const zoomFactor = Math.exp(-event.deltaY * 0.002);
    this.zoomAtPoint(this.zoom * zoomFactor, event.clientX, event.clientY);
  }

  getPinchState() {
    const [first, second] = [...this.activePointers.values()].slice(0, 2);
    return getPinchState(first, second);
  }

  resetPinchBaseline() {
    const state = this.getPinchState();

    if (!state) return;

    this.pinchStartDistance = state.distance;
    this.pinchStartZoom = this.zoom;
    this.lastPinchMidpoint = state.midpoint;
  }

  handlePointerDown(event) {
    const wasEmpty = this.activePointers.size === 0;

    this.activePointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    if (wasEmpty) {
      this.dragging = true;
      this.pointerMoved = false;
      this.startX = event.clientX;
      this.startY = event.clientY;
      this.startPanX = this.panX;
      this.startPanY = this.panY;
    } else if (this.activePointers.size === 2) {
      this.dragging = false;
      this.pointerMoved = true;
      this.resetPinchBaseline();
    }

    if (event.target.setPointerCapture) {
      event.target.setPointerCapture(event.pointerId);
    }
  }

  handlePointerMove(event) {
    if (!this.activePointers.has(event.pointerId)) return;

    this.activePointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    if (this.activePointers.size >= 2) {
      this.handlePinchMove();
      return;
    }

    if (!this.dragging) return;

    const rect = this.map.getBoundingClientRect();
    const transform = getDragTransform({
      startPointer: { x: this.startX, y: this.startY },
      currentPointer: { x: event.clientX, y: event.clientY },
      startPan: { x: this.startPanX, y: this.startPanY },
      viewport: { width: rect.width, height: rect.height },
      viewBox: { width: this.viewBoxWidth, height: this.viewBoxHeight },
    });

    this.pointerMoved ||= transform.moved;

    if (this.pointerMoved) {
      this.panX = transform.panX;
      this.panY = transform.panY;
      this.applyView();
    }
  }

  handlePinchMove() {
    const state = this.getPinchState();

    if (!state || !this.pinchStartDistance || !this.lastPinchMidpoint) {
      return;
    }

    const { distance, midpoint } = state;
    const rect = this.map.getBoundingClientRect();
    const transform = getPinchTransform({
      currentZoom: this.zoom,
      currentPan: { x: this.panX, y: this.panY },
      startZoom: this.pinchStartZoom,
      startDistance: this.pinchStartDistance,
      currentDistance: distance,
      lastMidpoint: this.lastPinchMidpoint,
      midpoint,
      anchor: this.getSvgPoint(
        this.lastPinchMidpoint.x,
        this.lastPinchMidpoint.y,
      ),
      viewBox: {
        x: this.viewBoxX,
        y: this.viewBoxY,
        width: this.viewBoxWidth,
        height: this.viewBoxHeight,
      },
      viewport: { width: rect.width, height: rect.height },
      zoomLimits: {
        min: this.mapSettings.minZoom,
        max: this.mapSettings.maxZoom,
      },
    });

    this.zoom = transform.zoom;
    this.panX = transform.panX;
    this.panY = transform.panY;
    this.lastPinchMidpoint = midpoint;
    this.applyView();
  }

  finishPointer(event) {
    if (!this.activePointers.has(event.pointerId)) return;

    if (event.type === "pointercancel") {
      this.pointerMoved = true;
    }

    this.activePointers.delete(event.pointerId);

    if (this.activePointers.size === 0) {
      this.dragging = false;
      this.pinchStartDistance = 0;
      this.lastPinchMidpoint = null;
    } else if (this.activePointers.size === 1) {
      const remaining = this.activePointers.values().next().value;

      this.dragging = true;
      this.pointerMoved = true;
      this.startX = remaining.x;
      this.startY = remaining.y;
      this.startPanX = this.panX;
      this.startPanY = this.panY;
      this.pinchStartDistance = 0;
      this.lastPinchMidpoint = null;
    } else {
      this.resetPinchBaseline();
    }
  }

  handlePitKeydown(event) {
    const marker = event.target.closest(".pit-marker");

    if (!marker || (event.key !== "Enter" && event.key !== " ")) return;

    event.preventDefault();
    this.onPitSelect(Number(marker.getAttribute("data-index")));
  }

  handlePitClick(event) {
    const marker = event.target.closest(".pit-marker");

    if (marker && !this.pointerMoved) {
      this.onPitSelect(Number(marker.getAttribute("data-index")));
    }
  }

  resetPointerState() {
    this.activePointers.clear();
    this.dragging = false;
    this.pointerMoved = false;
    this.startX = 0;
    this.startY = 0;
    this.startPanX = 0;
    this.startPanY = 0;
    this.pinchStartDistance = 0;
    this.pinchStartZoom = 1;
    this.lastPinchMidpoint = null;
  }

  updatePits(pits) {
    if (!Array.isArray(pits)) {
      throw new TypeError("Map update requires a pits array.");
    }
    if (!this.pitsLayer) {
      throw new Error(
        "Map component must be initialized before updating pits.",
      );
    }

    this.pits = pits;
    this.pitsLayer.replaceChildren();
    this.render();
  }

  render() {
    if (
      !this.eventListenerController ||
      this.eventListenerController.signal.aborted
    ) {
      return;
    }

    renderPitsInSVG(
      this.mapSettings,
      this.pits,
      this.pitsLayer,
      this.pitRenderingSpec,
      this.documentRef,
    );
  }

  destroy() {
    this.eventListenerController?.abort();
    this.resetPointerState();

    this.eventListenerController = null;
    if (this.originalSVG) {
      this.replaceChildren(this.originalSVG);
    }

    this.originalViewBox = null;
    this.map = null;
    this.pits = [];
    this.onPitSelect = null;
    this.pitRenderingSpec = {};
    this.mapSettings = null;
    this.viewBoxX = 0;
    this.viewBoxY = 0;
    this.viewBoxWidth = 0;
    this.viewBoxHeight = 0;
    this.documentRef = null;
    this.northIndicator = null;
    this.zoomControl = null;
    this.pitsLayer = null;
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
  }
}

if (globalThis.customElements && !customElements.get("map-component")) {
  customElements.define("map-component", MapComponent);
}
