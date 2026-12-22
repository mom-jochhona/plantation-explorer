import { initPitModal } from "../pit-modal/pit-modal.js";
import { isPitVisible } from "../../utils/pit-visibility.js";
import { createUrlState } from "./utils/url-state.js";
import { createRouter } from "./utils/router.js";
import { getFilters, initializePitFiltering } from "./utils/pit-filters.js";
import { initializeFilterPanel } from "./filter-panel.js";
import { SEARCH_PARAM_NAMES } from "../../utils/search-params.js";

const MODAL_HISTORY_KEY = "pitModal";

export function initializeApp({
  root,
  windowRef = root?.ownerDocument?.defaultView ?? globalThis.window,
  pitData,
  pitRenderingSpec,
  imageBaseUrl,
  mapConfig = {},
  pitModalConfig = {},
  initializePitFilteringFn = initializePitFiltering,
  getFiltersFn = getFilters,
  createUrlStateFn = createUrlState,
  initializeFilterPanelFn = initializeFilterPanel,
  initPitModalFn = initPitModal,
} = {}) {
  if (!root?.ownerDocument) {
    throw new TypeError("initializeApp requires a root element.");
  }

  const documentRef = root.ownerDocument;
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

  const filterPanel = initializeFilterPanelFn({
    document: documentRef,
    filtersContainer,
    filterToggle,
    filterMenuIcon,
    filterCloseIcon,
    filtersPanel,
    clearFiltersButton,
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
      {
        status: url.searchParams.get(SEARCH_PARAM_NAMES.STATUS) ?? "",
        name: url.searchParams.get(SEARCH_PARAM_NAMES.NAME) ?? "",
        type: url.searchParams.get(SEARCH_PARAM_NAMES.TYPE) ?? "",
        purpose: url.searchParams.get(SEARCH_PARAM_NAMES.PURPOSE) ?? "",
      },
    );
  }

  let filters = getFiltersFromUrl(new URL(windowRef.location.href));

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
  const backgroundElements = [
    ...[...documentRef.body.children].filter((element) => element !== root),
    ...[...root.children].filter((element) => element !== pitModalElement),
  ];

  const pitModal = initPitModalFn({
    root,
    backgroundElements,
    pits: pitData,
    imageBaseUrl,
    config: pitModalConfig,

    onPitNavigate: (pit) => {
      urlState.setParam(SEARCH_PARAM_NAMES.PIT_ID, pit.id);
    },

    onClose: () => {
      if (windowRef.history.state?.[MODAL_HISTORY_KEY]) {
        windowRef.history.back();
        return true;
      }

      urlState.setParam(SEARCH_PARAM_NAMES.PIT_ID, "");
      return false;
    },
    resetUrl: (path) => urlState.resetUrl(path),
    navigateTo,
  });

  const router = createRouter({
    root,
    location: windowRef.location,
    onNavigate: (url) => {
      navigateTo(url.pathname, Object.fromEntries(url.searchParams));
    },
  });

  function openPitFromUrl() {
    const pitId = urlState.getParam(SEARCH_PARAM_NAMES.PIT_ID);
    const index = pitData.findIndex(
      (pit) => pit.id === pitId && isPitVisible(pit),
    );

    if (index !== -1) {
      pitModal.open(index);
    }
  }

  const mapComponent = root.querySelector("map-component");
  const mapInstance = mapComponent.initialize({
    config: mapConfig,
    pits: pitData,
    pitRenderingSpec,
    onPitSelect: (index) => {
      const pit = pitData[index];

      if (!pit) return;

      urlState.setParam(SEARCH_PARAM_NAMES.PIT_ID, pit.id, {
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

    if (updateUrl) {
      urlState.replaceParams(
        Object.fromEntries(
          Object.entries(filters).map(([key, value]) => [
            SEARCH_PARAM_NAMES[key.toUpperCase()],
            value,
          ]),
        ),
      );
    }

    mapInstance.render();
  }

  function handleClearFilters() {
    handleFilterChange({ status: "", name: "", type: "", purpose: "" });
  }

  clearFiltersButton.addEventListener("click", handleClearFilters);

  function handlePopState() {
    filters = getFiltersFromUrl(new URL(windowRef.location.href));

    refreshFilterState();
    mapInstance.render();

    const pitId = urlState.getParam(SEARCH_PARAM_NAMES.PIT_ID);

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
  }

  windowRef.addEventListener("popstate", handlePopState);

  openPitFromUrl();

  return {
    destroy() {
      clearFiltersButton.removeEventListener("click", handleClearFilters);
      windowRef.removeEventListener("popstate", handlePopState);
      filterPanel.destroy();
      router.destroy();
      mapInstance.destroy();
      pitModal.destroy();
    },
  };
}
