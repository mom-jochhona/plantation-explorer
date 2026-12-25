const defaultLabels = {
  groupLabel: "Map zoom controls",
  zoomInLabel: "Zoom in",
  zoomOutLabel: "Zoom out",
  resetLabel: "Reset zoom",
};

const template = `
  <button
    id="zoom-in"
    data-test="zoom-in"
    class="bg-white"
    type="button"
    aria-label="Zoom in"
  >
    +
  </button>
  <button
    id="zoom-out"
    data-test="zoom-out"
    class="bg-white"
    type="button"
    aria-label="Zoom out"
  >
    −
  </button>
  <button
    id="reset"
    data-test="zoom-reset"
    class="bg-white"
    type="button"
    aria-label="Reset zoom"
  >
    0
  </button>
`;

export class ZoomControl extends (globalThis.HTMLElement ?? class {}) {
  zoomInButton = null;
  zoomOutButton = null;
  resetButton = null;
  onZoomIn = null;
  onZoomOut = null;
  onReset = null;
  zoomInLabel = null;
  zoomOutLabel = null;
  resetLabel = null;
  eventListenerController = null;

  connectedCallback() {
    this.mount();
  }

  mount() {
    this.id = "zoom-control";
    this.classList.add("zoom-control", "flex", "flex-col", "gap-2");
    this.setAttribute("role", "group");
    this.setAttribute("aria-label", defaultLabels.groupLabel);

    if (!this.childElementCount) {
      this.innerHTML = template;
    }

    const { zoomInButton, zoomOutButton, resetButton } =
      this.getControlElements();

    this.zoomInButton = zoomInButton;
    this.zoomOutButton = zoomOutButton;
    this.resetButton = resetButton;
  }

  getControlElements() {
    const zoomInButton = this.querySelector("#zoom-in");
    const zoomOutButton = this.querySelector("#zoom-out");
    const resetButton = this.querySelector("#reset");

    if (!zoomInButton || !zoomOutButton || !resetButton) {
      throw new Error("Zoom control is missing a required button.");
    }

    return { zoomInButton, zoomOutButton, resetButton };
  }

  disconnectedCallback() {
    this.destroy();
  }

  destroy() {
    this.eventListenerController?.abort();
    this.eventListenerController = null;

    this.setAttribute("aria-label", defaultLabels.groupLabel);
    this.zoomInButton?.setAttribute("aria-label", defaultLabels.zoomInLabel);
    this.zoomOutButton?.setAttribute("aria-label", defaultLabels.zoomOutLabel);
    this.resetButton?.setAttribute("aria-label", defaultLabels.resetLabel);

    this.zoomInButton = null;
    this.zoomOutButton = null;
    this.resetButton = null;
    this.onZoomIn = null;
    this.onZoomOut = null;
    this.onReset = null;
    this.zoomInLabel = null;
    this.zoomOutLabel = null;
    this.resetLabel = null;
  }

  initialize({ onZoomIn, onZoomOut, onReset, config = {} } = {}) {
    if (!config || typeof config !== "object" || Array.isArray(config)) {
      throw new TypeError("Zoom control config must be an object.");
    }

    const settings = { ...defaultLabels, ...config };

    for (const [name, value] of Object.entries(settings)) {
      if (typeof value !== "string" || !value.trim()) {
        throw new TypeError(
          `Zoom control config "${name}" must be a non-empty string.`,
        );
      }
    }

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

    const elements = this.getControlElements();

    this.destroy();

    this.zoomInButton = elements.zoomInButton;
    this.zoomOutButton = elements.zoomOutButton;
    this.resetButton = elements.resetButton;
    this.setAttribute("aria-label", settings.groupLabel);
    this.zoomInLabel = settings.zoomInLabel;
    this.zoomOutLabel = settings.zoomOutLabel;
    this.resetLabel = settings.resetLabel;
    this.onZoomIn = onZoomIn;
    this.onZoomOut = onZoomOut;
    this.onReset = onReset;

    this.attachAriaLabels();
    this.addEventListeners();
  }

  addEventListeners() {
    this.eventListenerController = new AbortController();

    this.zoomInButton.addEventListener("click", this.onZoomIn, {
      signal: this.eventListenerController.signal,
    });
    this.zoomOutButton.addEventListener("click", this.onZoomOut, {
      signal: this.eventListenerController.signal,
    });
    this.resetButton.addEventListener("click", this.onReset, {
      signal: this.eventListenerController.signal,
    });
  }

  attachAriaLabels() {
    [
      [this.zoomInButton, this.zoomInLabel],
      [this.zoomOutButton, this.zoomOutLabel],
      [this.resetButton, this.resetLabel],
    ].forEach(([button, label]) => {
      button.setAttribute("aria-label", label);
    });
  }
}

if (globalThis.customElements && !customElements.get("zoom-control")) {
  customElements.define("zoom-control", ZoomControl);
}
