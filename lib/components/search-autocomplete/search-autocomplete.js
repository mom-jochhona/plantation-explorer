import { LIBRARY_STRINGS } from "../../strings.js";

let nextInstanceId = 0;

const defaultLabels = {
  inputLabel: LIBRARY_STRINGS.searchAutocomplete.inputLabel,
  placeholder: LIBRARY_STRINGS.searchAutocomplete.placeholder,
  listboxLabel: LIBRARY_STRINGS.searchAutocomplete.listboxLabel,
  noResults: LIBRARY_STRINGS.searchAutocomplete.noResults,
  resultCount: (count) =>
    count +
    " " +
    (count === 1
      ? LIBRARY_STRINGS.searchAutocomplete.resultCountSingular
      : LIBRARY_STRINGS.searchAutocomplete.resultCountPlural),
  selected: (option) =>
    LIBRARY_STRINGS.searchAutocomplete.selectedTemplate.replace(
      "{label}",
      () => option.label,
    ),
};

const template = [
  '<div id="pe-search-autocomplete" class="pe-search-autocomplete">',
  '  <label class="sr-only" for="pe-search-input"></label>',
  "  <input",
  '    id="pe-search-input"',
  '    data-test="search-input"',
  '    class="pe-search-autocomplete-input w-full"',
  '    type="search"',
  '    role="combobox"',
  '    aria-autocomplete="list"',
  '    aria-haspopup="listbox"',
  '    aria-expanded="false"',
  '    aria-controls="pe-search-listbox"',
  '    autocomplete="off"',
  "  />",
  "  <ul",
  '    id="pe-search-listbox"',
  '    data-test="search-listbox"',
  '    class="pe-search-autocomplete-listbox"',
  '    role="listbox"',
  "    hidden",
  "  ></ul>",
  '  <p class="sr-only" data-test="search-status" role="status" aria-live="polite" aria-atomic="true"></p>',
  "</div>",
].join("");

export class SearchAutocomplete extends (globalThis.HTMLElement ?? class {}) {
  instanceId = null;
  container = null;
  input = null;
  label = null;
  listbox = null;
  status = null;
  eventListenerController = null;
  options = [];
  suggestions = [];
  activeIndex = -1;
  selectedValue = null;
  onSelect = null;
  labels = { ...defaultLabels };

  connectedCallback() {
    this.mount();
  }
  disconnectedCallback() {
    this.destroy();
  }

  mount() {
    this.instanceId ??= ++nextInstanceId;
    if (!this.querySelector(":scope > #pe-search-autocomplete"))
      this.innerHTML = template;
    this.container = this.querySelector("#pe-search-autocomplete");
    this.label = this.querySelector("label[for='pe-search-input']");
    this.input = this.querySelector("#pe-search-input");
    this.listbox = this.querySelector("#pe-search-listbox");
    this.status = this.querySelector('[data-test="search-status"]');
    if (
      !this.container ||
      !this.label ||
      !this.input ||
      !this.listbox ||
      !this.status
    ) {
      throw new Error("Search autocomplete is missing required elements.");
    }
    this.container.id = "pe-search-autocomplete-" + this.instanceId;
    this.input.id = "pe-search-input-" + this.instanceId;
    this.label.htmlFor = this.input.id;
    this.listbox.id = "pe-search-listbox-" + this.instanceId;
    this.input.setAttribute("aria-controls", this.listbox.id);
  }

  initialize({ options = [], onSelect, labels = {} } = {}) {
    if (!this.isConnected) {
      throw new Error(
        "Search autocomplete must be connected before initialization.",
      );
    }
    if (!this.input || !this.label || !this.listbox || !this.status) {
      throw new Error(
        "Search autocomplete must be mounted before initialization.",
      );
    }
    this.validateOptions(options);
    if (onSelect !== undefined && typeof onSelect !== "function")
      throw new TypeError("Search autocomplete onSelect must be a function.");

    this.resetRuntimeState();

    try {
      this.eventListenerController?.abort();
      this.eventListenerController = new AbortController();
      this.suggestions = [];
      this.activeIndex = -1;
      this.selectedValue = null;
      this.onSelect = onSelect ?? null;
      this.labels = { ...defaultLabels, ...labels };
      this.setStringsAttributes();
      this.label.textContent = this.labels.inputLabel;
      this.input.value = "";
      this.status.textContent = "";
      this.closeSuggestions();
      this.setOptions(options);
      this.addEventListeners();
    } catch (error) {
      this.resetRuntimeState();
      throw error;
    }
  }

  setStringsAttributes() {
    this.input.setAttribute("placeholder", this.labels.placeholder);
    this.listbox.setAttribute("aria-label", this.labels.listboxLabel);
  }

  focus({ clear = false } = {}) {
    if (!this.input)
      throw new Error("Search autocomplete must be mounted before focusing.");
    if (clear) {
      this.selectedValue = null;
      this.input.value = "";
      this.status.textContent = "";
      this.closeSuggestions();
    }
    this.input.focus();
  }

  addManagedEventListener(target, type, handler, options = {}) {
    target.addEventListener(type, handler.bind(this), {
      ...options,
      signal: this.eventListenerController.signal,
    });
  }

  addEventListeners() {
    this.addManagedEventListener(this.input, "input", this.handleInput);
    this.addManagedEventListener(this.input, "focus", this.handleFocus);
    this.addManagedEventListener(this.input, "keydown", this.handleKeydown);
    this.addManagedEventListener(this.input, "blur", this.handleBlur);
    this.addManagedEventListener(this.listbox, "pointerdown", (event) => {
      if (event.target.closest('[role="option"]')) event.preventDefault();
    });
    this.addManagedEventListener(this.listbox, "click", this.handleOptionClick);
  }

  validateOptions(
    options,
    message = "Search autocomplete requires an options array.",
  ) {
    if (!Array.isArray(options)) {
      throw new TypeError(message);
    }

    options.forEach((option) => {
      if (
        option?.value === undefined ||
        typeof option.label !== "string" ||
        typeof option.searchText !== "string"
      ) {
        throw new TypeError(
          "Each autocomplete option requires value, label, and searchText.",
        );
      }
    });
  }

  setOptions(options) {
    this.validateOptions(
      options,
      "Search autocomplete update requires an options array.",
    );
    this.options = [...options];
    if (
      this.selectedValue !== null &&
      !this.options.some((option) => option.value === this.selectedValue)
    ) {
      this.selectedValue = null;
      this.input.value = "";
    }
    this.renderSuggestions();
  }

  handleInput() {
    this.selectedValue = null;
    this.renderSuggestions();
  }

  renderSuggestions() {
    const query = this.input.value.trim().toLocaleLowerCase();
    this.listbox.replaceChildren();
    this.suggestions = [];
    this.activeIndex = -1;
    this.input.removeAttribute("aria-activedescendant");
    if (
      this.ownerDocument.activeElement !== this.input ||
      this.selectedValue !== null ||
      !query
    ) {
      this.closeSuggestions();
      this.status.textContent = "";
      return;
    }

    this.suggestions = this.options.filter((option) =>
      option.searchText.toLocaleLowerCase().includes(query),
    );
    this.suggestions.forEach((item, index) => {
      const option = this.ownerDocument.createElement("li");
      option.id = "pe-search-" + this.instanceId + "-option-" + index;
      option.dataset.index = String(index);
      option.setAttribute("role", "option");
      option.setAttribute("aria-selected", "false");
      option.className =
        "pe-search-autocomplete-option flex flex-col gap-1 rounded-sm cursor-pointer";
      const label = this.ownerDocument.createElement("span");
      label.className = "pe-search-autocomplete-option-label text-sm font-bold";
      label.textContent = item.label;
      option.append(label);
      if (item.description) {
        const description = this.ownerDocument.createElement("span");
        description.className =
          "pe-search-autocomplete-option-description text-xs";
        description.textContent = item.description;
        option.append(description);
      }
      this.listbox.append(option);
    });

    if (!this.suggestions.length) {
      this.closeSuggestions();
      this.status.textContent = this.labels.noResults;
      return;
    }
    this.listbox.hidden = false;
    this.input.setAttribute("aria-expanded", "true");
    this.status.textContent = this.labels.resultCount(this.suggestions.length);
  }

  handleFocus() {
    this.renderSuggestions();
  }
  handleBlur() {
    this.closeSuggestions();
  }

  handleKeydown(event) {
    if (event.key === "Escape") {
      if (!this.listbox.hidden) {
        event.preventDefault();
        this.closeSuggestions();
      }
      return;
    }
    if (!this.suggestions.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      this.setActiveIndex(
        this.activeIndex < this.suggestions.length - 1
          ? this.activeIndex + 1
          : 0,
      );
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      this.setActiveIndex(
        this.activeIndex > 0
          ? this.activeIndex - 1
          : this.suggestions.length - 1,
      );
      return;
    }
    if (event.key === "Enter") {
      const index =
        this.activeIndex === -1 && this.suggestions.length === 1
          ? 0
          : this.activeIndex;
      if (index === -1) return;
      event.preventDefault();
      this.selectOption(index);
    }
  }

  setActiveIndex(index) {
    this.activeIndex = index;
    [...this.listbox.children].forEach((option, optionIndex) => {
      const isActive = optionIndex === index;
      option.setAttribute("aria-selected", String(isActive));
      option.classList.toggle("pe-is-active", isActive);
    });
    this.input.setAttribute(
      "aria-activedescendant",
      "pe-search-" + this.instanceId + "-option-" + index,
    );
    this.listbox.children[index]?.scrollIntoView?.({ block: "nearest" });
  }

  handleOptionClick(event) {
    const option = event.target.closest('[role="option"]');
    if (!option || !this.listbox.contains(option)) return;
    this.selectOption(Number(option.dataset.index));
  }

  selectOption(index) {
    const option = this.suggestions[index];
    if (!option) return;
    this.selectedValue = option.value;
    this.input.value = option.label;
    this.closeSuggestions();
    this.status.textContent = this.labels.selected(option);
    this.onSelect?.(option);
  }

  closeSuggestions() {
    this.listbox.hidden = true;
    this.input.setAttribute("aria-expanded", "false");
    this.input.removeAttribute("aria-activedescendant");
    this.activeIndex = -1;
  }

  resetRuntimeState() {
    this.eventListenerController?.abort();
    this.eventListenerController = null;
    if (this.input) {
      this.input.value = "";
      this.input.placeholder = defaultLabels.placeholder;
      this.input.setAttribute("aria-expanded", "false");
      this.input.removeAttribute("aria-activedescendant");
    }
    if (this.listbox) {
      this.listbox.replaceChildren();
      this.listbox.hidden = true;
      this.listbox.setAttribute("aria-label", defaultLabels.listboxLabel);
    }
    if (this.label) this.label.textContent = defaultLabels.inputLabel;
    if (this.status) this.status.textContent = "";
    this.options = [];
    this.suggestions = [];
    this.activeIndex = -1;
    this.selectedValue = null;
    this.onSelect = null;
    this.labels = { ...defaultLabels };
  }

  destroy() {
    this.resetRuntimeState();
    this.container = null;
    this.input = null;
    this.label = null;
    this.listbox = null;
    this.status = null;
  }
}

if (globalThis.customElements && !customElements.get("search-autocomplete")) {
  customElements.define("search-autocomplete", SearchAutocomplete);
}
