import { LIBRARY_STRINGS } from "../../strings.js";

// Usage:
// <zoom-control
//   group-aria-label="Map zoom controls"
//   zoom-in-label="Zoom in"
//   zoom-out-label="Zoom out"
//   reset-label="Reset zoom"
// ></zoom-control>

const defaultLabels = {
  groupAriaLabel: LIBRARY_STRINGS.zoomControl.groupLabel,
  zoomInLabel: LIBRARY_STRINGS.zoomControl.zoomInLabel,
  zoomOutLabel: LIBRARY_STRINGS.zoomControl.zoomOutLabel,
  resetLabel: LIBRARY_STRINGS.zoomControl.resetLabel,
};

const template = `
  <button
    id="pe-zoom-in"
    data-test="zoom-in"
    class="bg-white text-xl"
    type="button"
  >
    +
  </button>
  <button
    id="pe-zoom-out"
    data-test="zoom-out"
    class="bg-white text-xl"
    type="button"
  >
    −
  </button>
  <button
    id="pe-zoom-reset"
    data-test="zoom-reset"
    class="bg-white text-xl"
    type="button"
  >
    0
  </button>
`;

export class ZoomControl extends (globalThis.HTMLElement ?? class {}) {
  zoomInButton = null;
  zoomOutButton = null;
  zoomResetButton = null;

  onZoomIn = null;
  onZoomOut = null;
  onReset = null;

  eventListenerController = null;

  connectedCallback() {
    this.mount();
  }

  disconnectedCallback() {
    this.destroy();
  }

  initialize(params = {}) {
    const normalizedParams = this.normalizeParams(params);

    this.resetRuntimeState();

    try {
      this.onZoomIn = normalizedParams.onZoomIn;
      this.onZoomOut = normalizedParams.onZoomOut;
      this.onReset = normalizedParams.onReset;
      this.setStringsAttributes(normalizedParams.config);
      this.addEventListeners();
    } catch (error) {
      this.resetRuntimeState();
      throw error;
    }
  }

  normalizeParams(params) {
    this.validateParams(params);

    return params;
  }

  validateParams({ onZoomIn, onZoomOut, onReset } = {}) {
    if (
      ![onZoomIn, onZoomOut, onReset].every(
        (handler) => typeof handler === "function",
      )
    ) {
      throw new TypeError(
        "Zoom control requires onZoomIn, onZoomOut, and onReset callbacks.",
      );
    }

    if (!this.isConnected) {
      throw new Error("Zoom control must be connected before initialization.");
    }

    if (!this.zoomInButton || !this.zoomOutButton || !this.zoomResetButton) {
      throw new Error("Zoom control must be mounted before initialization.");
    }
  }

  mount() {
    this.classList.add("pe-zoom-control", "flex", "flex-col", "gap-2");
    this.setAttribute("role", "group");

    if (!this.childElementCount) {
      this.innerHTML = template;
    }

    const { zoomInButton, zoomOutButton, zoomResetButton } =
      this.getControlElements();

    this.zoomInButton = zoomInButton;
    this.zoomOutButton = zoomOutButton;
    this.zoomResetButton = zoomResetButton;
  }

  setStringsAttributes(config = {}) {
    this.setAttribute(
      "aria-label",
      config.groupLabel ||
        this.getAttribute("group-aria-label") ||
        defaultLabels.groupAriaLabel,
    );

    this.zoomInButton.setAttribute(
      "aria-label",
      config.zoomInLabel ||
        this.getAttribute("zoom-in-label") ||
        defaultLabels.zoomInLabel,
    );

    this.zoomOutButton.setAttribute(
      "aria-label",
      config.zoomOutLabel ||
        this.getAttribute("zoom-out-label") ||
        defaultLabels.zoomOutLabel,
    );

    this.zoomResetButton.setAttribute(
      "aria-label",
      config.resetLabel ||
        this.getAttribute("reset-label") ||
        defaultLabels.resetLabel,
    );
  }

  getControlElements() {
    const zoomInButton = this.querySelector("#pe-zoom-in");
    const zoomOutButton = this.querySelector("#pe-zoom-out");
    const zoomResetButton = this.querySelector("#pe-zoom-reset");

    if (!zoomInButton || !zoomOutButton || !zoomResetButton) {
      throw new Error("Zoom control is missing a required button.");
    }

    return {
      zoomInButton,
      zoomOutButton,
      zoomResetButton,
    };
  }

  addEventListeners() {
    this.eventListenerController?.abort();
    this.eventListenerController = new AbortController();

    this.zoomInButton.addEventListener("click", this.onZoomIn, {
      signal: this.eventListenerController.signal,
    });

    this.zoomOutButton.addEventListener("click", this.onZoomOut, {
      signal: this.eventListenerController.signal,
    });

    this.zoomResetButton.addEventListener("click", this.onReset, {
      signal: this.eventListenerController.signal,
    });
  }

  resetRuntimeState() {
    this.eventListenerController?.abort();
    this.eventListenerController = null;

    this.onZoomIn = null;
    this.onZoomOut = null;
    this.onReset = null;
  }

  destroy() {
    this.resetRuntimeState();

    this.zoomInButton = null;
    this.zoomOutButton = null;
    this.zoomResetButton = null;
  }
}

if (globalThis.customElements && !customElements.get("zoom-control")) {
  customElements.define("zoom-control", ZoomControl);
}
