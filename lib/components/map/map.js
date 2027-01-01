// Usage:
// <map-component>
//   <svg viewBox="0 0 1000 800">...</svg>
// </map-component>

import "../zoom-control/zoom-control.js";
import { LIBRARY_STRINGS } from "../../strings.js";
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
  <div id="pe-map-wrap" class="pe-map-wrap relative grid place-items-center w-full h-full min-w-0 min-h-0">
    <zoom-control id="pe-map-zoom-control" data-test="zoom-controls"></zoom-control>
    <div id="pe-map-viewport" data-test="map-viewport" class="pe-map-viewport grid w-full h-full min-w-0 min-h-0 place-items-center"></div>
    <div id="pe-north-indicator" data-test="north-indicator" class="pe-north-indicator absolute w-auto pointer-events-none select-none" role="img">
      <img id="pe-north-indicator-image" class="block w-auto h-full" src="${northIndicatorImage}" alt="" />
    </div>
    <div data-test="library-attribution" class="pe-library-attribution absolute text-xs">
      <span>${LIBRARY_STRINGS.map.attributionPrefix}</span>
      <a
        href="https://github.com/mom-jochhona/plantation-explorer"
        class="no-underline hover-focus-underline"
        target="_blank"
        rel="noopener noreferrer"
        data-test="library-attribution-link"
      >${LIBRARY_STRINGS.map.attributionName}</a>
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

  assertSingleInstance() {
    if (this.ownerDocument.querySelectorAll(this.localName).length > 1) {
      throw new Error(`Only one <${this.localName}> may exist in the DOM.`);
    }
  }

  mount() {
    this.assertSingleInstance();

    if (!this.querySelector("#pe-map-viewport > #pe-map")) {
      this.originalSVG ??= this.firstElementChild;

      if (
        this.originalSVG?.tagName.toLowerCase() !== "svg" ||
        !this.originalSVG.getAttribute("viewBox")
      ) {
        throw new Error("Map component requires an SVG child with a viewBox.");
      }

      const mapSVG = this.originalSVG.cloneNode(true);

      this.innerHTML = template;
      const viewport = this.querySelector("#pe-map-viewport");

      mapSVG.id = "pe-map";
      mapSVG.setAttribute("data-test", "map");
      mapSVG.classList.add("pe-map", "bg-white", "touch-none");
      mapSVG.setAttribute("preserveAspectRatio", "xMidYMid meet");
      mapSVG.setAttribute("role", "group");
      mapSVG.setAttribute("aria-labelledby", "pe-map-title pe-map-description");

      const title = this.ownerDocument.createElementNS(SVG_NAMESPACE, "title");
      title.id = "pe-map-title";
      title.setAttribute("data-test", "map-title");

      const description = this.ownerDocument.createElementNS(
        SVG_NAMESPACE,
        "desc",
      );
      description.id = "pe-map-description";
      description.setAttribute("data-test", "map-description");

      const baseMapLayer = this.ownerDocument.createElementNS(
        SVG_NAMESPACE,
        "g",
      );
      baseMapLayer.id = "pe-map-artwork";
      baseMapLayer.setAttribute("data-test", "map-artwork");
      baseMapLayer.append(...Array.from(mapSVG.childNodes));

      const pitsLayer = this.ownerDocument.createElementNS(SVG_NAMESPACE, "g");
      pitsLayer.id = "pe-map-pits";
      pitsLayer.setAttribute("data-test", "map-pits");
      pitsLayer.classList.add("pe-pit-layer");

      mapSVG.replaceChildren(title, description, baseMapLayer, pitsLayer);
      viewport.append(mapSVG);
    }

    const { map, pitsLayer, northIndicator, zoomControl } =
      this.getMapElements();

    this.map = map;
    this.pitsLayer = pitsLayer;
    this.northIndicator = northIndicator;
    this.zoomControl = zoomControl;
    this.documentRef = this.ownerDocument ?? globalThis.document;
    this.originalViewBox = map.getAttribute("viewBox");
  }

  disconnectedCallback() {
    this.destroy();
  }

  initialize(params = {}) {
    this.assertSingleInstance();

    const normalizedParams = this.normalizeParams(params);

    this.resetRuntimeState();

    try {
      const { pits, onPitSelect, pitRenderingSpec, mapSettings } =
        normalizedParams;

      this.pits = pits;
      this.onPitSelect = onPitSelect;
      this.pitRenderingSpec = pitRenderingSpec;
      this.mapSettings = mapSettings;

      [this.viewBoxX, this.viewBoxY, this.viewBoxWidth, this.viewBoxHeight] =
        this.originalViewBox.trim().split(/\s+/).map(Number);

      this.zoom = mapSettings.initialZoom;

      this.map.querySelector("#pe-map-title").textContent = mapSettings.title;
      this.map.querySelector("#pe-map-description").textContent =
        mapSettings.description;
      this.setStringsAttributes();
      this.northIndicator.querySelector("#pe-north-indicator-image").src =
        mapSettings.northIndicator.imageSrc;

      this.zoomControl.initialize({
        onZoomIn: this.zoomIn.bind(this),
        onZoomOut: this.zoomOut.bind(this),
        onReset: this.resetView.bind(this),
        config: mapSettings.zoomControl,
      });

      this.addMapEventListeners();
      this.applyView();
      this.render();
    } catch (error) {
      this.resetRuntimeState();
      throw error;
    }
  }

  setStringsAttributes() {
    this.northIndicator.setAttribute(
      "aria-label",
      this.mapSettings.northIndicator.label,
    );
  }

  normalizeParams(params) {
    this.validateParams(params);

    return {
      pits: params.pits,
      onPitSelect: params.onPitSelect,
      pitRenderingSpec: params.pitRenderingSpec ?? {},
      mapSettings: resolveMapConfig(params.config ?? {}),
    };
  }

  validateParams({ pits, onPitSelect, pitRenderingSpec = {} } = {}) {
    if (!Array.isArray(pits)) {
      throw new TypeError("Map initialization requires a pits array.");
    }

    if (typeof onPitSelect !== "function") {
      throw new TypeError(
        "Map initialization requires an onPitSelect callback.",
      );
    }

    validatePitRenderingSpec(pitRenderingSpec);

    if (!this.isConnected) {
      throw new Error("Map component must be connected before initialization.");
    }

    if (
      !this.map ||
      !this.pitsLayer ||
      !this.northIndicator ||
      !this.zoomControl
    ) {
      throw new Error("Map component must be mounted before initialization.");
    }
  }

  getMapElements() {
    const map = this.querySelector("#pe-map");

    if (!map) {
      throw new Error(
        "Map SVG was not found. Ensure the map component is connected and contains SVG artwork.",
      );
    }

    const baseMapLayer = map.querySelector("#pe-map-artwork");
    const pitsLayer = map.querySelector("#pe-map-pits");

    if (
      !this.originalSVG.getAttribute("viewBox") ||
      !baseMapLayer ||
      !pitsLayer
    ) {
      throw new Error(
        "Map component must contain an SVG with a viewBox and map layers.",
      );
    }

    const northIndicator = this.querySelector("#pe-north-indicator");
    const zoomControl = this.querySelector("#pe-map-zoom-control");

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
    this.eventListenerController?.abort();
    this.eventListenerController = new AbortController();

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
    const viewBox = this.getViewBox();
    this.map.setAttribute(
      "viewBox",
      `${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`,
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
    const marker = event.target.closest(".pe-js-pit-marker");

    if (!marker) return;

    const panDirections = {
      ArrowLeft: { x: -1, y: 0 },
      ArrowUp: { x: 0, y: -1 },
      ArrowRight: { x: 1, y: 0 },
      ArrowDown: { x: 0, y: 1 },
    };
    const direction = panDirections[event.key];

    if (direction) {
      if (this.zoom <= this.mapSettings.initialZoom) return;

      event.preventDefault();

      const rect = this.map.getBoundingClientRect();
      const scale = Math.min(
        rect.width / this.viewBoxWidth,
        rect.height / this.viewBoxHeight,
      );

      if (!scale) return;

      const panIncrement = 20 / scale;
      this.panX += direction.x * panIncrement;
      this.panY += direction.y * panIncrement;
      this.applyView();
      return;
    }

    if (event.key !== "Enter" && event.key !== " ") return;

    event.preventDefault();
    this.onPitSelect(Number(marker.getAttribute("data-index")));
  }

  handlePitClick(event) {
    const marker = event.target.closest(".pe-js-pit-marker");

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

  focusPit(index) {
    if (!Number.isInteger(index) || index < 0) return false;

    const marker = this.pitsLayer?.querySelector(
      `.pe-js-pit-marker[data-index="${index}"]`,
    );

    if (!marker) return false;

    marker.focus();
    return true;
  }

  updatePits(pits) {
    if (!Array.isArray(pits)) {
      throw new TypeError("Map update requires a pits array.");
    }
    if (!this.eventListenerController || !this.pitsLayer) {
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

  resetRuntimeState() {
    this.eventListenerController?.abort();
    this.eventListenerController = null;

    this.zoomControl?.resetRuntimeState();

    if (this.map && this.originalViewBox) {
      this.map.setAttribute("viewBox", this.originalViewBox);
    }

    if (this.map && this.northIndicator) {
      const defaultSettings = resolveMapConfig();

      this.map.querySelector("#pe-map-title").textContent =
        defaultSettings.title;
      this.map.querySelector("#pe-map-description").textContent =
        defaultSettings.description;
      this.northIndicator.setAttribute(
        "aria-label",
        defaultSettings.northIndicator.label,
      );
      this.northIndicator.querySelector("#pe-north-indicator-image").src =
        defaultSettings.northIndicator.imageSrc;
    }

    this.pitsLayer?.replaceChildren();

    this.pits = [];
    this.onPitSelect = null;
    this.pitRenderingSpec = {};
    this.mapSettings = null;

    this.viewBoxX = 0;
    this.viewBoxY = 0;
    this.viewBoxWidth = 0;
    this.viewBoxHeight = 0;

    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;

    this.resetPointerState();
  }

  destroy() {
    this.resetRuntimeState();
    this.zoomControl?.destroy();

    this.map = null;
    this.pitsLayer = null;
    this.northIndicator = null;
    this.zoomControl = null;
    this.documentRef = null;
    this.originalViewBox = null;
  }
}

if (globalThis.customElements && !customElements.get("map-component")) {
  customElements.define("map-component", MapComponent);
}
