import { DEMO_STRINGS } from "../../strings.js";

// Usage:
// <filter-panel></filter-panel>

const template = `
  <div
    id="pe-filters-container"
    class="pe-filters-container"
    data-test="filters-container"
  >
    <button
      id="pe-filters-toggle"
      data-test="filters-toggle"
      class="pe-filters-toggle grid place-items-center p-0 text-lg cursor-pointer pointer-events-auto"
      type="button"
      aria-expanded="false"
      aria-controls="pe-filters-panel"
    >
      <span
        id="pe-filters-menu-icon"
        class="pe-filters-menu-icon"
        aria-hidden="true"
      >☰</span>
      <span
        id="pe-filters-close-icon"
        class="pe-filters-close-icon text-xl"
        aria-hidden="true"
        hidden
      >×</span>
      <span
        id="pe-active-filter-count"
        data-test="active-filter-count"
        class="pe-filters-active-count text-xs font-bold text-center text-white"
        hidden
      ></span>
    </button>
    <button
      id="pe-reset-filters"
      data-test="clear-filters"
      class="pe-reset-filters text-sm font-bold rounded-full text-white cursor-pointer pointer-events-auto"
      type="button"
      hidden
    >
      ${DEMO_STRINGS.filterPanel.resetButtonLabel}
    </button>
    <p
      id="pe-filter-results"
      data-test="filter-results"
      class="pe-filter-results flex items-center text-sm font-bold rounded-full whitespace-nowrap pointer-events-none"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    ></p>
    <div
      id="pe-filters-panel"
      data-test="filters-panel"
      class="pe-filters-panel flex flex-col gap-4"
      aria-hidden="true"
      inert
    >
      <filter-data
        id="pe-filter-status"
        class="pe-js-filter-control block w-full"
        data-test="filter-status"
      ></filter-data>
      <filter-data
        id="pe-filter-species"
        class="pe-js-filter-control block w-full"
        data-test="filter-species"
      ></filter-data>
      <filter-data
        id="pe-filter-type"
        class="pe-js-filter-control block w-full"
        data-test="filter-type"
      ></filter-data>
      <filter-data
        id="pe-filter-purpose"
        class="pe-js-filter-control block w-full"
        data-test="filter-purpose"
      ></filter-data>
      <filter-data
        id="pe-filter-plantation-date"
        class="pe-js-filter-control block w-full"
        data-test="filter-plantation-date"
      ></filter-data>
    </div>
  </div>
`;

const filterNames = ["status", "name", "type", "purpose", "plantationDate"];

const filterAttributeStrings = {
  "pe-filter-status": {
    label: DEMO_STRINGS.filterPanel.statusLabel,
    ariaLabel: DEMO_STRINGS.filterPanel.statusAriaLabel,
  },
  "pe-filter-species": {
    label: DEMO_STRINGS.filterPanel.speciesLabel,
    ariaLabel: DEMO_STRINGS.filterPanel.speciesAriaLabel,
  },
  "pe-filter-type": {
    label: DEMO_STRINGS.filterPanel.typesLabel,
    ariaLabel: DEMO_STRINGS.filterPanel.typeAriaLabel,
  },
  "pe-filter-purpose": {
    label: DEMO_STRINGS.filterPanel.purposeLabel,
    ariaLabel: DEMO_STRINGS.filterPanel.purposeAriaLabel,
  },
  "pe-filter-plantation-date": {
    label: DEMO_STRINGS.filterPanel.plantationDateLabel,
    ariaLabel: DEMO_STRINGS.filterPanel.plantationDateAriaLabel,
  },
};

export class FilterPanel extends (globalThis.HTMLElement ?? class {}) {
  filtersContainer = null;
  filterToggle = null;
  filterMenuIcon = null;
  filterCloseIcon = null;
  filtersPanel = null;
  clearFiltersButton = null;
  activeFilterCount = null;
  filterResults = null;
  filterControls = [];

  documentRef = null;
  eventListenerController = null;

  onChange = null;
  onClear = null;

  connectedCallback() {
    this.mount();
  }

  disconnectedCallback() {
    this.destroy();
  }

  assertSingleInstance() {
    if (this.ownerDocument.querySelectorAll(this.localName).length > 1) {
      throw new Error(`Only one <${this.localName}> may exist in the DOM.`);
    }
  }

  initialize(params = {}) {
    this.assertSingleInstance();

    const normalizedParams = this.normalizeParams(params);

    this.resetRuntimeState();

    try {
      this.onChange = normalizedParams.onChange;
      this.onClear = normalizedParams.onClear;

      this.filterControls.forEach((filter, index) => {
        filter.initialize({
          options: [],
          onChange: (value) => {
            this.updateActiveFilterCount();
            this.onChange?.({ [filterNames[index]]: value });
          },
        });
      });

      this.updateActiveFilterCount();
      this.addEventListeners();

      this.setExpanded(
        this.filterToggle.getAttribute("aria-expanded") === "true",
      );
    } catch (error) {
      this.resetRuntimeState();
      throw error;
    }
  }

  normalizeParams(params) {
    this.validateParams(params);

    return {
      ...params,
    };
  }

  validateParams({ onChange, onClear } = {}) {
    if (onChange !== undefined && typeof onChange !== "function") {
      throw new TypeError("FilterPanel onChange must be a function.");
    }

    if (onClear !== undefined && typeof onClear !== "function") {
      throw new TypeError("FilterPanel onClear must be a function.");
    }

    if (!this.isConnected) {
      throw new Error("FilterPanel must be connected before initialization.");
    }

    if (!this.filtersContainer || !this.filterControls.length) {
      throw new Error("FilterPanel must be mounted before initialization.");
    }
  }

  mount() {
    this.assertSingleInstance();

    if (!this.querySelector(":scope > #pe-filters-container")) {
      this.innerHTML = template;
    }

    const {
      filtersContainer,
      filterToggle,
      filterMenuIcon,
      filterCloseIcon,
      filtersPanel,
      clearFiltersButton,
      activeFilterCount,
      filterResults,
      filterControls,
    } = this.getFilterElements();

    this.filtersContainer = filtersContainer;
    this.filterToggle = filterToggle;
    this.filterMenuIcon = filterMenuIcon;
    this.filterCloseIcon = filterCloseIcon;
    this.filtersPanel = filtersPanel;
    this.clearFiltersButton = clearFiltersButton;
    this.activeFilterCount = activeFilterCount;
    this.filterResults = filterResults;
    this.filterControls = filterControls;
    this.documentRef = this.ownerDocument ?? globalThis.document;
  }

  setStringsAttributes() {
    this.filterControls.forEach((filter) => {
      const strings = filterAttributeStrings[filter.id];
      filter.setAttribute("label", strings.label);
      filter.setAttribute("aria-label", strings.ariaLabel);
    });

    this.filterToggle.setAttribute(
      "aria-label",
      this.filterToggle.getAttribute("aria-expanded") === "true"
        ? DEMO_STRINGS.filterPanel.closeFilters
        : DEMO_STRINGS.filterPanel.openFilters,
    );
    this.clearFiltersButton.setAttribute(
      "aria-label",
      DEMO_STRINGS.filterPanel.resetFilters,
    );
  }

  getFilterElements() {
    const filtersContainer = this.querySelector("#pe-filters-container");
    const filterToggle = this.querySelector("#pe-filters-toggle");
    const filterMenuIcon = this.querySelector("#pe-filters-menu-icon");
    const filterCloseIcon = this.querySelector("#pe-filters-close-icon");
    const filtersPanel = this.querySelector("#pe-filters-panel");
    const clearFiltersButton = this.querySelector("#pe-reset-filters");
    const activeFilterCount = this.querySelector("#pe-active-filter-count");
    const filterResults = this.querySelector("#pe-filter-results");
    const filterControls = [...this.querySelectorAll(".pe-js-filter-control")];

    if (
      !filtersContainer ||
      !filterToggle ||
      !filterMenuIcon ||
      !filterCloseIcon ||
      !filtersPanel ||
      !clearFiltersButton ||
      !activeFilterCount ||
      !filterResults ||
      filterControls.length !== filterNames.length
    ) {
      throw new Error("Filter panel is missing required elements.");
    }

    return {
      filtersContainer,
      filterToggle,
      filterMenuIcon,
      filterCloseIcon,
      filtersPanel,
      clearFiltersButton,
      activeFilterCount,
      filterResults,
      filterControls,
    };
  }

  addEventListeners() {
    this.eventListenerController?.abort();
    this.eventListenerController = new AbortController();

    this.addFilterPanelEventListeners();
  }

  addManagedEventListener(target, type, handler, options = {}) {
    target.addEventListener(type, handler.bind(this), {
      ...options,
      signal: this.eventListenerController.signal,
    });
  }

  addFilterPanelEventListeners() {
    this.addManagedEventListener(
      this.filterToggle,
      "click",
      this.handleFilterToggle,
    );

    this.addManagedEventListener(
      this.clearFiltersButton,
      "click",
      this.handleClearFilters,
    );

    this.addManagedEventListener(
      this.documentRef,
      "pointerdown",
      this.handleDocumentPointerDown,
    );

    this.addManagedEventListener(
      this.documentRef,
      "keydown",
      this.handleDocumentKeydown,
    );
  }

  setFilterOptions(options) {
    filterNames.forEach((name, index) => {
      this.filterControls[index].setOptions(options[name]);
    });
  }

  setFilterValues(values) {
    filterNames.forEach((name, index) => {
      this.filterControls[index].value = values[name];
    });

    this.updateActiveFilterCount();
  }

  updateActiveFilterCount() {
    const count = this.filterControls.filter((filter) => filter.value).length;

    this.activeFilterCount.textContent = count;
    this.activeFilterCount.hidden = count === 0;
    this.clearFiltersButton.hidden = count === 0;
  }

  setResultCount(visibleCount, totalCount) {
    this.filterResults.textContent = DEMO_STRINGS.app.filterResultCountTemplate
      .replace("{visibleCount}", visibleCount)
      .replace("{totalCount}", totalCount);
  }

  handleClearFilters() {
    this.onClear?.();
  }

  handleFilterToggle() {
    const isExpanded =
      this.filterToggle.getAttribute("aria-expanded") === "true";

    this.setExpanded(!isExpanded);
  }

  handleDocumentPointerDown(event) {
    const isExpanded =
      this.filterToggle.getAttribute("aria-expanded") === "true";

    const clickedInsideControls = [
      this.filterToggle,
      this.clearFiltersButton,
      this.filtersPanel,
    ].some((element) => element.contains(event.target));

    if (isExpanded && !clickedInsideControls) {
      this.setExpanded(false);
    }
  }

  handleDocumentKeydown(event) {
    const isExpanded =
      this.filterToggle.getAttribute("aria-expanded") === "true";

    if (event.key === "Escape" && isExpanded) {
      this.setExpanded(false);
      this.filterToggle.focus();
    }
  }

  setExpanded(expanded) {
    this.filtersContainer.classList.toggle("pe-is-expanded", expanded);

    this.filterToggle.setAttribute("aria-expanded", String(expanded));

    this.setStringsAttributes();

    this.filterMenuIcon.hidden = expanded;
    this.filterCloseIcon.hidden = !expanded;

    this.filtersPanel.setAttribute("aria-hidden", String(!expanded));
    this.filtersPanel.inert = !expanded;
  }

  resetRuntimeState() {
    this.eventListenerController?.abort();
    this.eventListenerController = null;

    [...this.filterControls]
      .reverse()
      .forEach((filter) => filter.resetRuntimeState());

    if (this.filtersContainer) {
      this.filtersContainer.classList.remove("pe-is-expanded");
    }

    if (this.filterToggle) {
      this.filterToggle.setAttribute("aria-expanded", "false");
      this.setStringsAttributes();
    }

    if (this.filterMenuIcon) {
      this.filterMenuIcon.hidden = false;
    }

    if (this.filterCloseIcon) {
      this.filterCloseIcon.hidden = true;
    }

    if (this.filtersPanel) {
      this.filtersPanel.setAttribute("aria-hidden", "true");
      this.filtersPanel.inert = true;
    }

    if (this.activeFilterCount) {
      this.activeFilterCount.textContent = "";
      this.activeFilterCount.hidden = true;
    }

    if (this.clearFiltersButton) {
      this.clearFiltersButton.hidden = true;
    }

    if (this.filterResults) {
      this.filterResults.textContent = "";
    }

    this.onChange = null;
    this.onClear = null;
  }

  destroy() {
    this.resetRuntimeState();
    [...this.filterControls].reverse().forEach((filter) => filter.destroy());

    this.filtersContainer = null;
    this.filterToggle = null;
    this.filterMenuIcon = null;
    this.filterCloseIcon = null;
    this.filtersPanel = null;
    this.clearFiltersButton = null;
    this.activeFilterCount = null;
    this.filterResults = null;
    this.filterControls = [];
    this.documentRef = null;
  }
}

if (globalThis.customElements && !customElements.get("filter-panel")) {
  customElements.define("filter-panel", FilterPanel);
}
