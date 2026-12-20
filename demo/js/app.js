import { pits, STATUS_STYLES } from "./data.js";
import { IMAGE_BASE_URL } from "./config.js";
import { initPitModal, isPitVisible } from "../../lib/index.js";
import { createUrlState } from "./utils/url-state.js";
import { createRouter } from "./utils/router.js";
import { getFilters, initializePitFiltering } from "./utils/pit-filters.js";
import { initializeFilterPanel } from "./filter-panel.js";

const MODAL_HISTORY_KEY = "pitModal";
const FILTER_SEARCH_PARAMS = Object.freeze({
  STATUS: "status",
  NAME: "name",
  TYPE: "type",
  PURPOSE: "purpose",
});

export function initializeApp({
  root = globalThis.document,
  windowRef = root.defaultView ?? globalThis.window,
  pitData = pits,
  statusStyles = STATUS_STYLES,
  imageBaseUrl = IMAGE_BASE_URL,
  mapConfig = {},
  pitModalConfig = {},
  initializePitFilteringFn = initializePitFiltering,
  getFiltersFn = getFilters,
  createUrlStateFn = createUrlState,
  initializeFilterPanelFn = initializeFilterPanel,
  initPitModalFn = initPitModal,
} = {}) {
  const applyFilters = initializePitFilteringFn(pitData);
  const allFilters = getFiltersFn(pitData);

  const urlState = createUrlStateFn({
    location: windowRef.location,
    history: windowRef.history,
  });

  const filtersContainer = root.querySelector(".filters-container");
  const filterToggle = root.querySelector("#filters-toggle");
  const filterMenuIcon = filterToggle.querySelector(".filters-menu-icon");
  const filterCloseIcon = filterToggle.querySelector(".filters-close-icon");
  const filtersPanel = root.querySelector("#filters-panel");
  const activeFilterCount = root.querySelector("#active-filter-count");
  const clearFiltersButton = root.querySelector("#clear-filters");
  const filterResults = root.querySelector("#filter-results");
  const [statusFilter, nameFilter, typeFilter, purposeFilter] =
    filtersPanel.querySelectorAll("filter-data");

  initializeFilterPanelFn({
    document: root,
    filtersContainer,
    filterToggle,
    filterMenuIcon,
    filterCloseIcon,
    filtersPanel,
  });

  function getValidFilters(filters) {
    return {
      status: allFilters.statuses.includes(filters.status)
        ? filters.status
        : "",
      name: allFilters.names.includes(filters.name) ? filters.name : "",
      type: allFilters.types.includes(filters.type) ? filters.type : "",
      purpose: allFilters.purposes.includes(filters.purpose)
        ? filters.purpose
        : "",
    };
  }

  function getFiltersFromUrl(url) {
    return getValidFilters(
      Object.fromEntries(
        Object.values(FILTER_SEARCH_PARAMS).map((name) => [
          name,
          url.searchParams.get(name) ?? "",
        ]),
      ),
    );
  }

  let filters = getValidFilters(
    urlState.getParams(Object.values(FILTER_SEARCH_PARAMS)),
  );

  statusFilter.initialize({
    options: [],
    onChange: (value) => handleFilterChange({ status: value }),
  });

  nameFilter.initialize({
    options: [],
    onChange: (value) => handleFilterChange({ name: value }),
  });

  typeFilter.initialize({
    options: [],
    onChange: (value) => handleFilterChange({ type: value }),
  });

  purposeFilter.initialize({
    options: [],
    onChange: (value) => handleFilterChange({ purpose: value }),
  });

  function updateFilterOptions() {
    const { statuses, names, types, purposes } = getFiltersFn(pitData, filters);

    statusFilter.setOptions([
      { value: "", label: "All statuses" },
      ...statuses.map((value) => ({
        value,
        label: value.charAt(0).toUpperCase() + value.slice(1),
      })),
    ]);
    nameFilter.setOptions([
      { value: "", label: "All names" },
      ...names.map((value) => ({ value, label: value })),
    ]);
    typeFilter.setOptions([
      { value: "", label: "All types" },
      ...types.map((value) => ({ value, label: value })),
    ]);

    purposeFilter.setOptions([
      { value: "", label: "All purposes" },
      ...purposes.map((value) => ({ value, label: value })),
    ]);

    statusFilter.value = filters.status;
    nameFilter.value = filters.name;
    typeFilter.value = filters.type;
    purposeFilter.value = filters.purpose;
  }

  function updateVisiblePitCount() {
    const filteredPits = pitData.filter(isPitVisible);
    filterResults.textContent = `${filteredPits.length} of ${pitData.length} pits`;
  }

  function updateActiveFilterCount() {
    const count = Object.values(filters).filter(Boolean).length;

    activeFilterCount.textContent = count;
    activeFilterCount.hidden = count === 0;
    clearFiltersButton.hidden = count === 0;
  }

  function refreshFilterState() {
    applyFilters(filters);
    updateFilterOptions();
    updateVisiblePitCount();
    updateActiveFilterCount();
  }

  refreshFilterState();

  function navigateTo(path, searchParams = {}) {
    const url = new URL(path, windowRef.location.href);

    for (const [name, value] of Object.entries(searchParams)) {
      if (value !== "" && value != null) {
        url.searchParams.set(name, value);
      }
    }

    const historyState = { ...windowRef.history.state };
    delete historyState[MODAL_HISTORY_KEY];
    windowRef.history.pushState(historyState, "", url);

    handleFilterChange(getFiltersFromUrl(url), { updateUrl: false });
  }

  const pitModalElement = root.querySelector("pit-modal");
  const backgroundElements = [...root.body.children].filter(
    (element) => element !== pitModalElement,
  );

  const pitModal = initPitModalFn({
    root,
    backgroundElements,
    pits: pitData,
    imageBaseUrl,
    config: {
      ...pitModalConfig,
      purposeSearchParam:
        pitModalConfig.purposeSearchParam ?? FILTER_SEARCH_PARAMS.PURPOSE,
    },

    onPitNavigate: (pit) => {
      urlState.setParam("pitId", pit.id);
    },

    onClose: () => {
      if (windowRef.history.state?.[MODAL_HISTORY_KEY]) {
        windowRef.history.back();
        return true;
      }

      urlState.setParam("pitId", "");
      return false;
    },
    resetUrl: (path) => urlState.resetUrl(path),
    navigateTo,
  });

  createRouter({
    root,
    location: windowRef.location,
    onNavigate: (url) => {
      navigateTo(url.pathname, Object.fromEntries(url.searchParams));
    },
  });

  function openPitFromUrl() {
    const pitId = urlState.getParam("pitId");
    const index = pitData.findIndex(
      (pit) => pit.id === pitId && isPitVisible(pit),
    );

    if (index !== -1) {
      pitModal.open(index);
    }
  }

  const mapComponent = root.querySelector("map-component");
  const { render } = mapComponent.initialize({
    config: mapConfig,
    pits: pitData,
    statusStyles,
    onPitSelect: (index) => {
      const pit = pitData[index];

      if (!pit) return;

      urlState.setParam("pitId", pit.id, {
        method: "pushState",
        state: {
          ...windowRef.history.state,
          [MODAL_HISTORY_KEY]: true,
        },
      });

      pitModal.open(index);
    },
  });

  function handleFilterChange(nextFilters, { updateUrl = true } = {}) {
    filters = { ...filters, ...nextFilters };

    refreshFilterState();

    if (updateUrl) urlState.replaceParams(filters);

    render();
  }

  clearFiltersButton.addEventListener("click", () => {
    handleFilterChange({ status: "", name: "", type: "", purpose: "" });
  });

  windowRef.addEventListener("popstate", () => {
    filters = getValidFilters(
      urlState.getParams(Object.values(FILTER_SEARCH_PARAMS)),
    );

    refreshFilterState();
    render();

    const pitId = urlState.getParam("pitId");

    if (!pitId) {
      pitModal.close({ notify: false });
      pitModal.restoreFocus();
      return;
    }

    const index = pitData.findIndex(
      (pit) => pit.id === pitId && isPitVisible(pit),
    );

    if (index !== -1) {
      pitModal.open(index);
    } else {
      pitModal.close({ notify: false });
      pitModal.restoreFocus();
    }
  });

  openPitFromUrl();
}

if (globalThis.document?.querySelector("map-component")) {
  initializeApp();
}
