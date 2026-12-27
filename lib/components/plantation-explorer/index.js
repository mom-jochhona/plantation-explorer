export class PlantationExplorer extends (globalThis.HTMLElement ?? class {}) {
  initialize(options) {
    const mapComponent = this.querySelector("map-component");

    if (!mapComponent) {
      throw new Error("Plantation explorer requires a map component.");
    }

    mapComponent.initialize(options);
  }

  updatePits(pits) {
    const mapComponent = this.querySelector("map-component");

    if (!mapComponent) {
      throw new Error("Plantation explorer requires a map component.");
    }

    mapComponent.updatePits(pits);
  }

  destroy() {
    this.querySelector("map-component")?.destroy();
  }
}

if (globalThis.customElements && !customElements.get("plantation-explorer")) {
  customElements.define("plantation-explorer", PlantationExplorer);
}
