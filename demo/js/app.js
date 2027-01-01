import { createNavigation, NAVIGATION_EVENT } from "./utils/navigation.js";
import { getFilters, initializePitFiltering } from "./utils/pit-filters.js";
import { SEARCH_PARAM_NAMES } from "./constants/search-params.js";
import { getDate } from "../../lib/utils/utils.js";
import { DEMO_STRINGS } from "./strings.js";

const MODAL_HISTORY_KEY = "pitModal";

export function handleAutocompleteShortcut(
  event,
  { documentRef, searchAutocomplete },
) {
  if (
    event.key !== "/" ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  ) {
    return false;
  }

  const editableSelector =
    "input, textarea, select, [contenteditable]:not([contenteditable='false'])";
  const target = event.target;
  const activeElement = documentRef.activeElement;
  const isEditable =
    target?.closest?.(editableSelector) ||
    target?.isContentEditable ||
    activeElement?.matches?.(editableSelector) ||
    activeElement?.isContentEditable;

  if (isEditable) return false;

  event.preventDefault();
  searchAutocomplete.focus({ clear: true });
  return true;
}

export class App {
  constructor({
    plantationExplorer,
    windowRef = plantationExplorer?.ownerDocument?.defaultView ??
      globalThis.window,
    pits,
    pitRenderingSpec,
    imageBaseUrl,
    mapConfig = {},
    pitModalConfig = {},
    initializePitFilteringFn = initializePitFiltering,
    getFiltersFn = getFilters,
  } = {}) {
    this.plantationExplorer = plantationExplorer;
    this.windowRef = windowRef;
    this.pits = pits;
    this.pitRenderingSpec = pitRenderingSpec;
    this.imageBaseUrl = imageBaseUrl;
    this.mapConfig = mapConfig;
    this.pitModalConfig = pitModalConfig;
    this.initializePitFilteringFn = initializePitFilteringFn;
    this.getFiltersFn = getFiltersFn;

    this.documentRef = null;
    this.applyFilters = null;
    this.allFilters = null;
    this.navigation = null;
    this.filterPanel = null;
    this.searchAutocomplete = null;
    this.pitModal = null;
    this.filters = null;
    this.onNavigation = null;
    this.onDocumentKeydown = null;
    this.initialized = false;
  }

  getElements() {
    const documentRef = this.plantationExplorer.ownerDocument;

    return {
      documentRef,
      filterPanel: this.plantationExplorer.querySelector("filter-panel"),
      searchAutocomplete: this.plantationExplorer.querySelector(
        "search-autocomplete",
      ),
      pitModal: documentRef.querySelector("pit-modal"),
    };
  }

  initialize() {
    if (this.initialized) {
      throw new Error("App can only be initialized once.");
    }

    if (!this.plantationExplorer?.ownerDocument) {
      throw new TypeError("App requires a plantation-explorer element.");
    }

    const cleanup = [];
    const originalPitVisibility = [];
    const resetComponent = (component) => {
      if (typeof component?.resetRuntimeState === "function") {
        component.resetRuntimeState();
      } else {
        component?.destroy?.();
      }
    };

    try {
      if (Array.isArray(this.pits)) {
        this.pits.forEach((pit) => {
          if (pit && typeof pit === "object") {
            originalPitVisibility.push({
              pit,
              descriptor: Object.getOwnPropertyDescriptor(
                pit,
                "isVisibleOnMap",
              ),
            });
          }
        });
      }

      const elements = this.getElements();
      Object.assign(this, elements);
      this.initializePageStrings();

      this.applyFilters = this.initializePitFilteringFn(this.pits);
      this.allFilters = this.getFiltersFn(this.pits);

      this.initializeNavigation();
      cleanup.push(() => this.navigation?.destroy());

      this.initializeFilterPanel();
      cleanup.push(() => resetComponent(this.filterPanel));

      this.initializeSearchAutocomplete();
      cleanup.push(() => resetComponent(this.searchAutocomplete));

      this.initializePitModal();
      cleanup.push(() => resetComponent(this.pitModal));

      cleanup.push(() => {
        if (this.onNavigation) {
          this.windowRef.removeEventListener(
            NAVIGATION_EVENT,
            this.onNavigation,
          );
        }
      });
      cleanup.push(() => {
        if (this.onDocumentKeydown) {
          this.documentRef.removeEventListener(
            "keydown",
            this.onDocumentKeydown,
          );
        }
      });
      this.initializeEventListeners();

      this.openPitFromUrl();
      this.initializePlantationExplorer();
      cleanup.push(() => resetComponent(this.plantationExplorer));

      this.initialized = true;
    } catch (error) {
      this.rollbackInitialization(cleanup);

      originalPitVisibility.forEach(({ pit, descriptor }) => {
        try {
          if (descriptor) {
            Object.defineProperty(pit, "isVisibleOnMap", descriptor);
          } else {
            delete pit.isVisibleOnMap;
          }
        } catch {
          // Preserve the original initialization error.
        }
      });

      throw error;
    }
  }

  initializePageStrings() {
    const strings = DEMO_STRINGS.page;
    this.documentRef.title = strings.documentTitle;
    if (typeof this.documentRef.querySelector !== "function") return;

    const brandTitle = this.documentRef.querySelector(
      '[data-test="brand-title"]',
    );
    if (brandTitle) brandTitle.textContent = strings.brandTitle;
    const subtitle = this.documentRef.querySelector(
      '[data-test="brand-subtitle"]',
    );
    const name = subtitle?.querySelector('[data-test="brand-name"]');
    if (subtitle && name) {
      subtitle.replaceChildren(
        this.documentRef.createTextNode(strings.brandSubtitlePrefix),
        name,
        this.documentRef.createTextNode(strings.brandSubtitleSuffix),
      );
      name.textContent = strings.brandName;
    }
  }

  initializeNavigation() {
    this.navigation = createNavigation({
      root: this.documentRef,
      windowRef: this.windowRef,
    });
  }

  initializeFilterPanel() {
    this.filterPanel.initialize({
      onChange: (nextFilters, options) =>
        this.handleFilterChange(nextFilters, options),
      onClear: () => this.handleClearFilters(),
    });

    try {
      this.filters = this.getFiltersFromUrl(
        new URL(this.windowRef.location.href),
      );

      this.applyFilters(this.filters);
      this.updateFilterOptions();
      this.updateVisiblePitCount();
    } catch (error) {
      this.filterPanel.resetRuntimeState();
      throw error;
    }
  }

  initializeSearchAutocomplete() {
    this.searchAutocomplete.initialize({
      options: this.getAutocompleteOptions(),
      onSelect: (option) => this.handlePitAutocompleteSelect(option),
      labels: {
        inputLabel: DEMO_STRINGS.app.search.inputLabel,
        placeholder: DEMO_STRINGS.app.search.placeholder,
        listboxLabel: DEMO_STRINGS.app.search.listboxLabel,
        noResults: DEMO_STRINGS.app.search.noResults,
        resultCount: (count) =>
          count +
          " " +
          (count === 1
            ? DEMO_STRINGS.app.search.resultCountSingular
            : DEMO_STRINGS.app.search.resultCountPlural),
        selected: (option) =>
          DEMO_STRINGS.app.search.selectedTemplate.replace(
            "{id}",
            () => option.value,
          ),
      },
    });

    try {
      this.searchAutocomplete.setOptions(this.getAutocompleteOptions());
    } catch (error) {
      this.searchAutocomplete.resetRuntimeState();
      throw error;
    }
  }

  initializePitModal() {
    const backgroundElements = [
      ...[...this.documentRef.body.children].filter(
        (element) =>
          element !== this.plantationExplorer && element !== this.pitModal,
      ),
      ...this.plantationExplorer.children,
    ];

    this.pitModal.initialize({
      root: this.documentRef,
      backgroundElements,
      pits: this.pits,
      config: {
        ...this.pitModalConfig,
        imageBaseUrl: this.pitModalConfig.imageBaseUrl ?? this.imageBaseUrl,
      },
      onPitNavigate: (pit) => {
        this.navigation.updateSearchParams(
          { [SEARCH_PARAM_NAMES.PIT_ID]: pit.id },
          { history: "replace" },
        );
      },
      onClose: () => {
        if (this.windowRef.history.state?.[MODAL_HISTORY_KEY]) {
          this.navigation.back();
          return true;
        }

        this.navigation.updateSearchParams(
          { [SEARCH_PARAM_NAMES.PIT_ID]: null },
          { history: "replace" },
        );

        return false;
      },
      getPurposeUrl: (purpose) => {
        const url = new URL(
          this.windowRef.location.pathname,
          this.windowRef.location.href,
        );

        url.searchParams.set(SEARCH_PARAM_NAMES.PURPOSE, purpose);
        return url;
      },
    });
  }

  initializePlantationExplorer() {
    this.plantationExplorer.initialize({
      config: this.mapConfig,
      pits: this.pits,
      pitRenderingSpec: this.pitRenderingSpec,
      onPitSelect: (index) => this.navigateToPit(this.pits[index]),
    });
  }

  initializeEventListeners() {
    this.onNavigation = (event) => this.handleNavigation(event);

    this.onDocumentKeydown = (event) =>
      handleAutocompleteShortcut(event, {
        documentRef: this.documentRef,
        searchAutocomplete: this.searchAutocomplete,
      });

    this.windowRef.addEventListener(NAVIGATION_EVENT, this.onNavigation);
    this.documentRef.addEventListener("keydown", this.onDocumentKeydown);
  }

  getValidFilters(filters) {
    return {
      status: this.allFilters.statuses.includes(filters.status)
        ? filters.status
        : "",
      name: this.allFilters.names.includes(filters.name) ? filters.name : "",
      type: this.allFilters.types.includes(filters.type) ? filters.type : "",
      purpose: this.allFilters.purposes.includes(filters.purpose)
        ? filters.purpose
        : "",
      plantationDate: this.allFilters.plantationDates.includes(
        filters.plantationDate,
      )
        ? filters.plantationDate
        : "",
    };
  }

  getFiltersFromUrl(url) {
    return this.getValidFilters({
      status: url.searchParams.get(SEARCH_PARAM_NAMES.STATUS) ?? "",
      name: url.searchParams.get(SEARCH_PARAM_NAMES.NAME) ?? "",
      type: url.searchParams.get(SEARCH_PARAM_NAMES.TYPE) ?? "",
      purpose: url.searchParams.get(SEARCH_PARAM_NAMES.PURPOSE) ?? "",
      plantationDate:
        url.searchParams.get(SEARCH_PARAM_NAMES.PLANTATION_DATE) ?? "",
    });
  }

  updateFilterOptions() {
    const { statuses, names, types, purposes, plantationDates } =
      this.getFiltersFn(this.pits, this.filters);

    this.filterPanel.setFilterOptions({
      status: [
        { value: "", label: DEMO_STRINGS.app.filterOptions.allStatuses },
        ...statuses.map((value) => ({
          value,
          label: value.charAt(0).toUpperCase() + value.slice(1),
        })),
      ],
      name: [
        { value: "", label: DEMO_STRINGS.app.filterOptions.allNames },
        ...names.map((value) => ({ value, label: value })),
      ],
      type: [
        { value: "", label: DEMO_STRINGS.app.filterOptions.allTypes },
        ...types.map((value) => ({ value, label: value })),
      ],
      purpose: [
        { value: "", label: DEMO_STRINGS.app.filterOptions.allPurposes },
        ...purposes.map((value) => ({ value, label: value })),
      ],
      plantationDate: [
        { value: "", label: DEMO_STRINGS.app.filterOptions.allPlantationDates },
        ...plantationDates.map((value) => ({
          value,
          label: getDate(value),
        })),
      ],
    });

    this.filterPanel.setFilterValues(this.filters);
  }

  getAutocompleteOptions() {
    return this.pits
      .filter((pit) => pit.isVisibleOnMap !== false)
      .map((pit) => ({
        value: pit.id,
        label:
          pit.id + " — " + (pit.name?.common ?? DEMO_STRINGS.app.emptyPitLabel),
        searchText: [
          pit.id,
          pit.name?.common,
          pit.name?.scientific,
          pit.location?.section,
          pit.location?.position,
        ]
          .filter(Boolean)
          .join(" "),
        description: pit.location
          ? pit.location.section +
            " · " +
            DEMO_STRINGS.app.search.positionLabel +
            " " +
            pit.location.position
          : "",
      }));
  }

  updateVisiblePitCount() {
    const filteredPits = this.pits.filter(
      (pit) => pit.isVisibleOnMap !== false,
    );

    this.filterPanel.setResultCount(filteredPits.length, this.pits.length);
  }

  refreshFilterState() {
    this.applyFilters(this.filters);
    this.updateFilterOptions();
    this.updateVisiblePitCount();
    this.searchAutocomplete.setOptions(this.getAutocompleteOptions());
  }

  navigateToPit(pit) {
    if (!pit || pit.isVisibleOnMap === false) return;

    this.navigation.updateSearchParams(
      { [SEARCH_PARAM_NAMES.PIT_ID]: pit.id },
      {
        history: "push",
        state: {
          ...this.windowRef.history.state,
          [MODAL_HISTORY_KEY]: true,
        },
      },
    );
  }

  handlePitAutocompleteSelect(option) {
    const index = this.pits.findIndex((pit) => pit.id === option.value);

    if (index !== -1) {
      this.plantationExplorer.focusPit(index);
    }
  }

  openPitFromUrl() {
    const pitId = this.navigation
      .getUrl()
      .searchParams.get(SEARCH_PARAM_NAMES.PIT_ID);

    const index = this.pits.findIndex(
      (pit) => pit.id === pitId && pit.isVisibleOnMap !== false,
    );

    if (index !== -1) {
      this.pitModal.open(index);
    }
  }

  handleFilterChange(nextFilters, { updateUrl = true } = {}) {
    this.filters = { ...this.filters, ...nextFilters };

    if (updateUrl) {
      this.navigation.updateSearchParams(
        Object.fromEntries(
          Object.entries(this.filters).map(([key, value]) => [
            SEARCH_PARAM_NAMES[
              key.replace(/[A-Z]/g, (letter) => `_${letter}`).toUpperCase()
            ],
            value || null,
          ]),
        ),
        { history: "replace" },
      );
    }

    if (!updateUrl) {
      this.refreshFilterState();
      this.plantationExplorer.updatePits(this.pits);
    }
  }

  handleClearFilters() {
    this.handleFilterChange({
      status: "",
      name: "",
      type: "",
      purpose: "",
      plantationDate: "",
    });
  }

  handleNavigation(event) {
    const { url } = event.detail;

    this.filters = this.getFiltersFromUrl(url);
    this.refreshFilterState();

    const pitId = url.searchParams.get(SEARCH_PARAM_NAMES.PIT_ID);
    let restoreFocus = false;

    if (!pitId) {
      this.pitModal.close();
      restoreFocus = true;
    } else {
      const index = this.pits.findIndex(
        (pit) => pit.id === pitId && pit.isVisibleOnMap !== false,
      );

      if (index !== -1) {
        this.pitModal.open(index);
      } else {
        this.pitModal.close();
        restoreFocus = true;
      }
    }

    this.plantationExplorer.updatePits(this.pits);

    if (restoreFocus) {
      this.pitModal.restoreFocus();
    }
  }

  resetState() {
    this.documentRef = null;
    this.applyFilters = null;
    this.allFilters = null;
    this.navigation = null;
    this.filterPanel = null;
    this.searchAutocomplete = null;
    this.pitModal = null;
    this.filters = null;
    this.onNavigation = null;
    this.onDocumentKeydown = null;
  }

  rollbackInitialization(cleanup = null) {
    const dispose = (callback) => {
      try {
        callback();
      } catch {
        // Continue releasing the remaining resources.
      }
    };

    if (cleanup) {
      cleanup.reverse().forEach(dispose);
    } else {
      dispose(() => this.plantationExplorer?.destroy?.());

      if (this.onDocumentKeydown && this.documentRef) {
        dispose(() =>
          this.documentRef.removeEventListener(
            "keydown",
            this.onDocumentKeydown,
          ),
        );
      }

      if (this.onNavigation) {
        dispose(() =>
          this.windowRef.removeEventListener(
            NAVIGATION_EVENT,
            this.onNavigation,
          ),
        );
      }

      [
        () => this.pitModal?.destroy?.(),
        () => this.searchAutocomplete?.destroy?.(),
        () => this.filterPanel?.destroy?.(),
        () => this.navigation?.destroy?.(),
      ].forEach(dispose);
    }

    this.resetState();
  }

  destroy() {
    if (!this.initialized) return;

    this.rollbackInitialization();
  }
}
