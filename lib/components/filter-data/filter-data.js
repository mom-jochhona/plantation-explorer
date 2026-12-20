const template = `
  <label class="filter-control inline-flex items-center w-full p-0 rounded-md bg-white text-main">
    <span class="filter-label"></span>
    <select class="flex-1 min-w-0" data-test="filter-select"></select>
  </label>
`;

export class FilterData extends (globalThis.HTMLElement ?? class {}) {
  connectedCallback() {
    this.classList.add("filter-data", "inline-flex", "w-max");

    if (!this.childElementCount) {
      this.innerHTML = template;
    }

    this.querySelector(".filter-label").textContent =
      this.getAttribute("label") ?? "";
  }

  initialize({ options, onChange }) {
    this.onChange = onChange;

    this.setOptions(options);

    const select = this.querySelector("select");

    if (this.changeSelect && this.changeHandler) {
      this.changeSelect.removeEventListener("change", this.changeHandler);
    }

    this.changeSelect = select;
    this.changeHandler = () => {
      this.onChange?.(select.value);
    };

    select.addEventListener("change", this.changeHandler);
  }

  setOptions(options) {
    const select = this.querySelector("select");
    const selectedValue = select.value;

    select.replaceChildren();

    options.forEach(({ value, label }) => {
      const option = this.ownerDocument.createElement("option");
      option.value = value;
      option.textContent = label;
      select.appendChild(option);
    });

    select.value = options.some(({ value }) => value === selectedValue)
      ? selectedValue
      : "";
  }

  set value(value) {
    this.querySelector("select").value = value;
  }
}

if (globalThis.customElements && !customElements.get("filter-data")) {
  customElements.define("filter-data", FilterData);
}
