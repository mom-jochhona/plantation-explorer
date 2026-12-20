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

  initialize({ onZoomIn, onZoomOut, onReset }) {
    this.eventHandlers?.forEach(({ button, handler }) => {
      button.removeEventListener("click", handler);
    });

    this.eventHandlers = [
      { button: this.querySelector("#zoom-in"), handler: onZoomIn },
      { button: this.querySelector("#zoom-out"), handler: onZoomOut },
      { button: this.querySelector("#reset"), handler: onReset },
    ];

    this.eventHandlers.forEach(({ button, handler }) => {
      button.addEventListener("click", handler);
    });
  }
}

if (globalThis.customElements && !customElements.get("zoom-control")) {
  customElements.define("zoom-control", ZoomControl);
}
