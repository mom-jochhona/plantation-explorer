import { initializeApp } from "./initialize-app.js";

export class PlantationExplorer extends (globalThis.HTMLElement ?? class {}) {
  configure(dependencies) {
    this.dependencies = dependencies;

    if (this.isConnected) this.initialize();
  }

  connectedCallback() {
    this.initialize();
  }

  disconnectedCallback() {
    this.application?.destroy();
    this.application = null;
  }

  initialize() {
    if (this.application || !this.dependencies) return;

    this.application = initializeApp({
      root: this,
      windowRef: this.ownerDocument.defaultView,
      pitData: this.dependencies.pits,
      statusStyles: this.dependencies.statusStyles,
      imageBaseUrl: this.dependencies.imageBaseUrl,
    });
  }
}

if (globalThis.customElements && !customElements.get("plantation-explorer")) {
  customElements.define("plantation-explorer", PlantationExplorer);
}
