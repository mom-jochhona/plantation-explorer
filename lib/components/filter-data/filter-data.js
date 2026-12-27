const template = `
  <label class="filter-control inline-flex items-center w-full p-0 rounded-md bg-white text-main">
    <span class="filter-label sr-only"></span>
    <select class="flex-1 min-w-0" data-test="filter-select"></select>
  </label>
`;

export class FilterData extends (globalThis.HTMLElement ?? class {}) {
  label = null;
  select = null;
  eventListenerController = null;

  connectedCallback() {
    this.mount();
  }

  mount() {
    this.classList.add("filter-data", "inline-flex", "w-max");

    if (!this.childElementCount) {
      this.innerHTML = template;
    }

    const { label, select } = this.getFilterElements();
    this.label = label;
    this.select = select;
  }

  getFilterElements() {
    const label = this.querySelector(".filter-label");
    const select = this.querySelector('[data-test="filter-select"]');

    if (!label || !select) {
      throw new Error("FilterData is missing its required label or select.");
    }

    return { label, select };
  }

  disconnectedCallback() {
    this.destroy();
  }

  initialize(options = {}) {
    if (!options || typeof options !== "object" || Array.isArray(options)) {
      throw new TypeError(
        "FilterData initialization options must be an object.",
      );
    }

    const { options: filterOptions = [], onChange, config = {} } = options;

    this.validateOptions(filterOptions);

    if (onChange !== undefined && typeof onChange !== "function") {
      throw new TypeError("FilterData onChange must be a function.");
    }

    if (!config || typeof config !== "object" || Array.isArray(config)) {
      throw new TypeError("FilterData config must be an object.");
    }

    const label = config.label ?? this.getAttribute("label") ?? "";
    const ariaLabel =
      config.ariaLabel ?? (label ? `${label} filter` : "Filter");

    if (
      typeof label !== "string" ||
      typeof ariaLabel !== "string" ||
      !ariaLabel.trim()
    ) {
      throw new TypeError(
        "FilterData config label and ariaLabel must be strings.",
      );
    }

    if (!this.isConnected) {
      throw new Error("FilterData must be connected before initialization.");
    }

    const { label: labelElement, select } = this.getFilterElements();

    this.destroy();

    this.label = labelElement;
    this.select = select;
    this.label.textContent = label;
    this.select.setAttribute("aria-label", ariaLabel);
    this.setOptions(filterOptions);

    this.eventListenerController = new AbortController();
    this.select.addEventListener(
      "change",
      () => onChange?.(this.select.value),
      { signal: this.eventListenerController.signal },
    );
  }

  destroy() {
    this.eventListenerController?.abort();
    this.eventListenerController = null;

    if (this.select) {
      this.select.replaceChildren();
      this.select.value = "";
      this.select.removeAttribute("aria-label");
    }

    if (this.label) {
      this.label.textContent = "";
    }

    this.label = null;
    this.select = null;
  }

  validateOptions(options) {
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
  }

  setOptions(options) {
    this.validateOptions(options);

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
