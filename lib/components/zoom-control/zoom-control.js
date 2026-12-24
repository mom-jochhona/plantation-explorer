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
  connectedCallback() {
    this.id = "zoom-control";
    this.classList.add("zoom-control", "flex", "flex-col", "gap-2");
    this.setAttribute("role", "group");
    this.setAttribute("aria-label", "Map zoom controls");

    if (!this.childElementCount) {
      this.innerHTML = template;
    }
  }

  disconnectedCallback() {
    this.destroy();
  }

  destroy() {
    this.removeListeners();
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

  initialize({ onZoomIn, onZoomOut, onReset, config = {} }) {
    const settings = {
      groupLabel: "Map zoom controls",
      zoomInLabel: "Zoom in",
      zoomOutLabel: "Zoom out",
      resetLabel: "Reset zoom",
      ...config,
    };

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

    const zoomInButton = this.querySelector("#zoom-in");
    const zoomOutButton = this.querySelector("#zoom-out");
    const resetButton = this.querySelector("#reset");

    if (!zoomInButton || !zoomOutButton || !resetButton) {
      throw new Error("Zoom control is missing a required button.");
    }

    this.destroy();

    this.setAttribute("aria-label", settings.groupLabel);
    this.zoomInLabel = settings.zoomInLabel;
    this.zoomOutLabel = settings.zoomOutLabel;
    this.resetLabel = settings.resetLabel;
    this.onZoomIn = onZoomIn;
    this.onZoomOut = onZoomOut;
    this.onReset = onReset;
    this.zoomInButton = zoomInButton;
    this.zoomOutButton = zoomOutButton;
    this.resetButton = resetButton;

    this.attachAriaLabels();
    this.attachListeners();
  }

  removeListeners() {
    if (this.zoomInButton && this.onZoomIn) {
      this.zoomInButton.removeEventListener("click", this.onZoomIn);
    }
    if (this.zoomOutButton && this.onZoomOut) {
      this.zoomOutButton.removeEventListener("click", this.onZoomOut);
    }
    if (this.resetButton && this.onReset) {
      this.resetButton.removeEventListener("click", this.onReset);
    }
  }

  attachListeners() {
    [
      [this.zoomInButton, this.onZoomIn],
      [this.zoomOutButton, this.onZoomOut],
      [this.resetButton, this.onReset],
    ].forEach(([button, handler]) => {
      button.addEventListener("click", handler);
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
