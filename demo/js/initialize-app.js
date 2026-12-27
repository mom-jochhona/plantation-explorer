import { isPitVisible } from "../../lib/utils/pit-visibility.js";
import { createUrlState } from "./utils/url-state.js";
import { createRouter } from "./utils/router.js";
import { getInternalNavigationUrl } from "./utils/internal-navigation.js";
import { getFilters, initializePitFiltering } from "./utils/pit-filters.js";
import { SEARCH_PARAM_NAMES } from "./constants/search-params.js";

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

  const filterPanel = root.querySelector("filter-panel");
  filterPanel.initialize({
    onChange: handleFilterChange,
    onClear: handleClearFilters,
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
    return getValidFilters({
      status: url.searchParams.get(SEARCH_PARAM_NAMES.STATUS) ?? "",
      name: url.searchParams.get(SEARCH_PARAM_NAMES.NAME) ?? "",
      type: url.searchParams.get(SEARCH_PARAM_NAMES.TYPE) ?? "",
      purpose: url.searchParams.get(SEARCH_PARAM_NAMES.PURPOSE) ?? "",
    });
  }

  let filters = getFiltersFromUrl(new URL(windowRef.location.href));

  function updateFilterOptions() {
    const { statuses, names, types, purposes } = getFiltersFn(pitData, filters);

    filterPanel.setFilterOptions({
      status: [
        { value: "", label: "All statuses" },
        ...statuses.map((value) => ({
          value,
          label: value.charAt(0).toUpperCase() + value.slice(1),
        })),
      ],
      name: [
        { value: "", label: "All names" },
        ...names.map((value) => ({ value, label: value })),
      ],
      type: [
        { value: "", label: "All types" },
        ...types.map((value) => ({ value, label: value })),
      ],
      purpose: [
        { value: "", label: "All purposes" },
        ...purposes.map((value) => ({ value, label: value })),
      ],
    });

    filterPanel.setFilterValues(filters);
  }

  function updateVisiblePitCount() {
    const filteredPits = pitData.filter(isPitVisible);
    filterPanel.setResultCount(filteredPits.length, pitData.length);
  }

  function refreshFilterState() {
    applyFilters(filters);
    updateFilterOptions();
    updateVisiblePitCount();
  }

  function navigateTo(path, searchParams = {}) {
    const url = new URL(path, windowRef.location.href);

    for (const [name, value] of Object.entries(searchParams)) {
      if (value !== "" && value != null) url.searchParams.set(name, value);
    }

    const historyState = { ...windowRef.history.state };
    delete historyState[MODAL_HISTORY_KEY];
    windowRef.history.pushState(historyState, "", url);
    handleFilterChange(getFiltersFromUrl(url), { updateUrl: false });
  }

  const pitModalElement = documentRef.querySelector("pit-modal");
  const backgroundElements = [
    ...[...documentRef.body.children].filter(
      (element) => element !== root && element !== pitModalElement,
    ),
    ...root.children,
  ];

  const pitModal = pitModalElement.initialize({
    root: documentRef,
    backgroundElements,
    pits: pitData,
    config: {
      ...pitModalConfig,
      imageBaseUrl: pitModalConfig.imageBaseUrl ?? imageBaseUrl,
    },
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
    getPurposeUrl: (purpose) => {
      const url = urlState.resetUrl(windowRef.location.pathname);
      url.searchParams.set(SEARCH_PARAM_NAMES.PURPOSE, purpose);
      return url;
    },
    getPurposeNavigationUrl: (event, context) =>
      getInternalNavigationUrl(event, context),
    navigateTo,
  });

  const router = createRouter({
    root: documentRef,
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

    if (index !== -1) pitModal.open(index);
  }

  refreshFilterState();

  root.initialize({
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

    root.updatePits(pitData);
  }

  function handleClearFilters() {
    handleFilterChange({ status: "", name: "", type: "", purpose: "" });
  }

  function handlePopState() {
    filters = getFiltersFromUrl(new URL(windowRef.location.href));
    refreshFilterState();
    root.updatePits(pitData);

    const pitId = urlState.getParam(SEARCH_PARAM_NAMES.PIT_ID);
    if (!pitId) {
      pitModal.close();
      pitModal.restoreFocus();
      return;
    }

    const index = pitData.findIndex(
      (pit) => pit.id === pitId && isPitVisible(pit),
    );

    if (index !== -1) {
      pitModal.open(index);
    } else {
      pitModal.close();
      pitModal.restoreFocus();
    }
  }

  windowRef.addEventListener("popstate", handlePopState);

  openPitFromUrl();

  return {
    destroy() {
      windowRef.removeEventListener("popstate", handlePopState);
      router.destroy();
      filterPanel.destroy();
      root.destroy();
      pitModal.destroy();
    },
  };
}
