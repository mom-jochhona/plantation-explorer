import { LIBRARY_STRINGS } from "../../strings.js";

// Usage:
// <filter-data
//   label="Status"
//   aria-label="Filter by status"
// ></filter-data>

const defaultLabels = LIBRARY_STRINGS.filterData;

const template = `
  <label class="pe-filter-control inline-flex items-center w-full p-0 rounded-md bg-white text-main">
    <span class="pe-js-filter-label sr-only" data-test="filter-label"></span>
    <select class="pe-js-filter-select flex-1 min-w-0" data-test="filter-select"></select>
  </label>
`;

export class FilterData extends (globalThis.HTMLElement ?? class {}) {
  label = null;
  select = null;

  onChange = null;

  eventListenerController = null;

  connectedCallback() {
    this.mount();
  }

  disconnectedCallback() {
    this.destroy();
  }

  initialize(params = {}) {
    const normalizedParams = this.normalizeParams(params);

    this.resetRuntimeState();

    try {
      this.onChange = normalizedParams.onChange;
      this.applyLabels();
      this.setStringsAttributes();
      this.setOptions(normalizedParams.options);
      this.addEventListeners();
    } catch (error) {
      this.resetRuntimeState();
      throw error;
    }
  }

  normalizeParams(params) {
    this.validateParams(params);

    return {
      ...params,
      options: params.options ?? [],
    };
  }

  validateParams({ options = [], onChange } = {}) {
    if (!Array.isArray(options)) {
      throw new TypeError("FilterData options must be an array.");
    }

    options.forEach((option, index) => {
      if (
        !option ||
        typeof option.value !== "string" ||
        typeof option.label !== "string"
      ) {
        throw new TypeError(
          `FilterData option at index ${index} must have string value and label properties.`,
        );
      }
    });

    if (onChange !== undefined && typeof onChange !== "function") {
      throw new TypeError("FilterData onChange must be a function.");
    }

    if (!this.isConnected) {
      throw new Error("FilterData must be connected before initialization.");
    }

    if (!this.label || !this.select) {
      throw new Error("FilterData must be mounted before initialization.");
    }
  }

  mount() {
    this.classList.add("inline-flex");

    if (!this.childElementCount) {
      this.innerHTML = template;
    }

    const { label, select } = this.getFilterElements();

    this.label = label;
    this.select = select;

    this.applyLabels();
    this.setStringsAttributes();
  }

  applyLabels() {
    this.label.textContent = this.getAttribute("label") ?? defaultLabels.label;
  }

  setStringsAttributes() {
    this.select.setAttribute(
      "aria-label",
      this.getAttribute("aria-label") || defaultLabels.ariaLabel,
    );
  }

  getFilterElements() {
    const label = this.querySelector(".pe-js-filter-label");
    const select = this.querySelector(".pe-js-filter-select");

    if (!label || !select) {
      throw new Error("FilterData is missing its required label or select.");
    }

    return { label, select };
  }

  addEventListeners() {
    this.eventListenerController?.abort();
    this.eventListenerController = new AbortController();

    this.select.addEventListener(
      "change",
      () => this.onChange?.(this.select.value),
      { signal: this.eventListenerController.signal },
    );
  }

  setOptions(options) {
    if (!this.select) {
      throw new Error("FilterData must be mounted before setting options.");
    }

    const selectedValue = this.select.value;

    this.select.replaceChildren();

    options.forEach(({ value, label }) => {
      const option = this.ownerDocument.createElement("option");
      option.setAttribute("data-test", "filter-option");
      option.value = value;
      option.textContent = label;
      this.select.appendChild(option);
    });

    this.select.value = options.some(({ value }) => value === selectedValue)
      ? selectedValue
      : "";
  }

  resetRuntimeState() {
    this.eventListenerController?.abort();
    this.eventListenerController = null;

    if (this.select) {
      this.select.replaceChildren();
      this.select.value = "";
    }

    this.onChange = null;
  }

  destroy() {
    this.resetRuntimeState();

    if (this.label) {
      this.label.textContent = defaultLabels.label;
    }

    if (this.select) {
      this.select.setAttribute("aria-label", defaultLabels.ariaLabel);
    }

    this.label = null;
    this.select = null;
  }

  get value() {
    if (!this.select) {
      throw new Error("FilterData must be mounted before reading its value.");
    }

    return this.select.value;
  }

  set value(value) {
    if (!this.select) {
      throw new Error("FilterData must be mounted before setting its value.");
    }

    this.select.value = value;
  }
}

if (globalThis.customElements && !customElements.get("filter-data")) {
  customElements.define("filter-data", FilterData);
}
