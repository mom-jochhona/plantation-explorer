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

    if (this.childElementCount) return;

    this.innerHTML = template;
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
    this.setAttribute("aria-label", settings.groupLabel);
    this.eventHandlers?.forEach(({ button, handler }) => {
      button.removeEventListener("click", handler);
    });

    this.eventHandlers = [
      {
        button: this.querySelector("#zoom-in"),
        handler: onZoomIn,
        label: settings.zoomInLabel,
      },
      {
        button: this.querySelector("#zoom-out"),
        handler: onZoomOut,
        label: settings.zoomOutLabel,
      },
      {
        button: this.querySelector("#reset"),
        handler: onReset,
        label: settings.resetLabel,
      },
    ];

    this.eventHandlers.forEach(({ button, handler, label }) => {
      button.setAttribute("aria-label", label);
      button.addEventListener("click", handler);
    });
  }
}

if (globalThis.customElements && !customElements.get("zoom-control")) {
  customElements.define("zoom-control", ZoomControl);
}
