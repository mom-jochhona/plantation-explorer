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

    mapComponent.mount();
    this.mapComponent = mapComponent;
  }

  disconnectedCallback() {
    this.destroy();
  }

  initialize(options = {}) {
    if (!this.isConnected) {
      throw new Error(
        "Plantation explorer must be connected before initialization.",
      );
    }

    this.mount();
    this.mapComponent.initialize(options);
  }

  updatePits(pits) {
    if (!this.mapComponent) {
      throw new Error(
        "Plantation explorer must be initialized before updating pits.",
      );
    }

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
