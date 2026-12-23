import { initializeApp } from "./initialize-app.js";
import { resolveConfiguration } from "./configuration.js";
import { PLANTATION_EXPLORER_TEMPLATE } from "./template.js";

export class PlantationExplorer extends (globalThis.HTMLElement ?? class {}) {
  configure(options) {
    this.dependencies = resolveConfiguration(options);

    if (this.isConnected) {
      this.application?.destroy();
      this.application = null;
      this.initialize();
    }
  }

  connectedCallback() {
    this.render();
    this.initialize();
  }

  disconnectedCallback() {
    this.application?.destroy();
    this.application = null;
  }

  render() {
    if (this.hasRenderedTemplate) return;

    this.insertAdjacentHTML("afterbegin", PLANTATION_EXPLORER_TEMPLATE);
    this.hasRenderedTemplate = true;
  }

  initialize() {
    if (this.application || !this.dependencies) return;

    this.application = initializeApp({
      root: this,
      windowRef: this.ownerDocument.defaultView,
      pitData: this.dependencies.pits,
      pitRenderingSpec: this.dependencies.pitRenderingSpec,
      mapConfig: this.dependencies.mapConfig,
      pitModalConfig: this.dependencies.pitModalConfig,
    });
  }
}

if (globalThis.customElements && !customElements.get("plantation-explorer")) {
  customElements.define("plantation-explorer", PlantationExplorer);
}
