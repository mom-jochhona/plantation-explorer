export class PlantationExplorer extends (globalThis.HTMLElement ?? class {}) {
  mapComponent = null;

  connectedCallback() {
    this.mount();
  }

  mount() {
    const mapComponent = this.querySelector(":scope > map-component");

    if (!mapComponent) {
      throw new Error("Plantation explorer requires a map component.");
    }

    this.mapComponent = mapComponent;
  }

  disconnectedCallback() {
    this.destroy();
  }

  initialize(options = {}) {
    this.mount();
    this.mapComponent.initialize(options);
  }

  updatePits(pits) {
    this.mount();
    this.mapComponent.updatePits(pits);
  }

  destroy() {
    this.mapComponent?.destroy();
    this.mapComponent = null;
  }
}

if (globalThis.customElements && !customElements.get("plantation-explorer")) {
  customElements.define("plantation-explorer", PlantationExplorer);
}
