const template = `
  <label class="filter-control inline-flex items-center w-full p-0 rounded-md bg-white text-main">
    <span class="filter-label sr-only"></span>
    <select class="flex-1 min-w-0" data-test="filter-select"></select>
  </label>
`;

export class FilterData extends (globalThis.HTMLElement ?? class {}) {
  connectedCallback() {
    this.classList.add("filter-data", "inline-flex", "w-max");

    if (!this.childElementCount) {
      this.innerHTML = template;
    }

    this.label = this.querySelector(".filter-label");
    this.select = this.querySelector("select");
  }

  disconnectedCallback() {
    this.destroy();
  }

  initialize({ options = [], onChange, config = {} } = {}) {
    this.destroy();

    if (!Array.isArray(options)) {
      throw new TypeError("FilterData options must be an array.");
    }

    if (onChange !== undefined && typeof onChange !== "function") {
      throw new TypeError("FilterData onChange must be a function.");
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

    this.label.textContent = label;
    this.select.setAttribute("aria-label", ariaLabel);
    this.setOptions(options);

    this.changeHandler = () => {
      onChange?.(this.select.value);
    };

    this.select.addEventListener("change", this.changeHandler);
  }

  destroy() {
    if (this.select && this.changeHandler) {
      this.select.removeEventListener("change", this.changeHandler);
    }

    this.changeHandler = null;

    if (this.select) {
      this.select.replaceChildren();
      this.select.value = "";
      this.select.removeAttribute("aria-label");
    }

    if (this.label) {
      this.label.textContent = "";
    }
  }

  setOptions(options) {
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

    const select = this.select;
    const selectedValue = select.value;

    select.replaceChildren();

    options.forEach(({ value, label }) => {
      const option = this.ownerDocument.createElement("option");
      option.setAttribute("data-test", "filter-option");
      option.value = value;
      option.textContent = label;
      select.appendChild(option);
    });

    select.value = options.some(({ value }) => value === selectedValue)
      ? selectedValue
      : "";
  }

  set value(value) {
    this.select.value = value;
  }
}

if (globalThis.customElements && !customElements.get("filter-data")) {
  customElements.define("filter-data", FilterData);
}
