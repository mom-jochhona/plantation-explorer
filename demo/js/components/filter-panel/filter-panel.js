const template = `
  <div class="filters-container" data-test="filters-container">
    <button
      id="filters-toggle"
      data-test="filters-toggle"
      class="filters-toggle grid place-items-center text-lg"
      type="button"
      aria-label="Open filters"
      aria-expanded="false"
      aria-controls="filters-panel"
    >
      <span class="filters-menu-icon" aria-hidden="true">☰</span>
      <span class="filters-close-icon text-xl" aria-hidden="true" hidden>×</span>
      <span
        id="active-filter-count"
        data-test="active-filter-count"
        class="filters-active-count text-xs font-bold"
        hidden
      ></span>
    </button>
    <button
      id="clear-filters"
      data-test="clear-filters"
      class="reset-filters text-sm font-bold rounded-full"
      type="button"
      aria-label="Reset filters"
      hidden
    >
      Reset
    </button>
    <p
      id="filter-results"
      data-test="filter-results"
      class="filter-results flex items-center text-sm font-bold rounded-full"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    ></p>
    <div
      id="filters-panel"
      data-test="filters-panel"
      class="filters-panel flex flex-col gap-4"
      aria-hidden="true"
      inert
    >
      <filter-data data-test="filter-status" label="Status"></filter-data>
      <filter-data data-test="filter-species" label="Species"></filter-data>
      <filter-data data-test="filter-type" label="Types"></filter-data>
      <filter-data data-test="filter-purpose" label="Purpose"></filter-data>
      <filter-data
        data-test="filter-plantation-date"
        label="Plantation date"
      ></filter-data>
    </div>
  </div>
`;

export class FilterPanel extends (globalThis.HTMLElement ?? class {}) {
  filtersContainer = null;
  filterToggle = null;
  filterMenuIcon = null;
  filterCloseIcon = null;
  filtersPanel = null;
  clearFiltersButton = null;
  activeFilterCount = null;
  filterResults = null;
  filterControls = null;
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

  mount() {
    if (this.querySelector(":scope > .filters-container")) return;

    this.innerHTML = template;
  }

  initialize({ onChange, onClear } = {}) {
    this.destroy();
    this.mount();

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
    this.onChange = onChange;
    this.onClear = onClear;

    const filterNames = ["status", "name", "type", "purpose", "plantationDate"];
    this.filterControls.forEach((filter, index) => {
      filter.initialize({
        options: [],
        onChange: (value) => {
          this.updateActiveFilterCount();
          this.onChange?.({ [filterNames[index]]: value });
        },
      });
    });
    this.eventListenerController = new AbortController();

    this.addFilterPanelEventListeners();
    this.setExpanded(
      this.filterToggle.getAttribute("aria-expanded") === "true",
    );

    return this;
  }

  getFilterElements() {
    const filtersContainer = this.querySelector(".filters-container");
    const filterToggle = this.querySelector("#filters-toggle");
    const filterMenuIcon = filterToggle?.querySelector(".filters-menu-icon");
    const filterCloseIcon = filterToggle?.querySelector(".filters-close-icon");
    const filtersPanel = this.querySelector("#filters-panel");
    const clearFiltersButton = this.querySelector("#clear-filters");
    const activeFilterCount = this.querySelector("#active-filter-count");
    const filterResults = this.querySelector("#filter-results");
    const filterControls = [...this.querySelectorAll("filter-data")];

    if (
      !filtersContainer ||
      !filterToggle ||
      !filterMenuIcon ||
      !filterCloseIcon ||
      !filtersPanel ||
      !clearFiltersButton ||
      !activeFilterCount ||
      !filterResults ||
      filterControls.length === 0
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
    const filterNames = ["status", "name", "type", "purpose", "plantationDate"];

    filterNames.forEach((name, index) => {
      this.filterControls[index].setOptions(options[name]);
    });
  }

  setFilterValues(values) {
    const filterNames = ["status", "name", "type", "purpose", "plantationDate"];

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
    this.filterResults.textContent = `${visibleCount} of ${totalCount} pits`;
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
    this.filtersContainer.classList.toggle("is-expanded", expanded);
    this.filterToggle.setAttribute("aria-expanded", String(expanded));
    this.filterToggle.setAttribute(
      "aria-label",
      expanded ? "Close filters" : "Open filters",
    );
    this.filterMenuIcon.hidden = expanded;
    this.filterCloseIcon.hidden = !expanded;
    this.filtersPanel.setAttribute("aria-hidden", String(!expanded));
    this.filtersPanel.inert = !expanded;
  }

  destroy() {
    this.eventListenerController?.abort();
    this.filterControls?.forEach((filter) => filter.destroy());

    this.eventListenerController = null;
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
    this.onChange = null;
    this.onClear = null;
  }
}

if (globalThis.customElements && !customElements.get("filter-panel")) {
  customElements.define("filter-panel", FilterPanel);
}
