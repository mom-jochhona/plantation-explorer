export class PlantationExplorer extends (globalThis.HTMLElement ?? class {}) {
  mapComponent = null;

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
    this.assertSingleInstance();

    if (!this.isConnected) {
      throw new Error(
        "Plantation explorer must be connected before initialization.",
      );
    }

    if (!this.mapComponent) {
      throw new Error(
        "Plantation explorer must be mounted before initialization.",
      );
    }

    this.mapComponent.initialize(options);
  }

  focusPit(index) {
    if (!this.mapComponent) {
      throw new Error(
        "Plantation explorer must be initialized before focusing a pit.",
      );
    }

    return this.mapComponent.focusPit(index);
  }

  updatePits(pits) {
    if (!this.mapComponent) {
      throw new Error(
        "Plantation explorer must be initialized before updating pits.",
      );
    }

    this.mapComponent.updatePits(pits);
  }

  resetRuntimeState() {
    this.mapComponent?.resetRuntimeState();
  }

  destroy() {
    this.mapComponent?.destroy();
    this.mapComponent = null;
  }
}

if (globalThis.customElements && !customElements.get("plantation-explorer")) {
  customElements.define("plantation-explorer", PlantationExplorer);
}
