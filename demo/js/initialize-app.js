import {
  createNavigation,
  NAVIGATION_EVENT,
} from "./utils/navigation/navigation.js";
import { getFilters, initializePitFiltering } from "./utils/pit-filters.js";
import { SEARCH_PARAM_NAMES } from "./constants/search-params.js";
import { getDate } from "../../lib/utils/utils.js";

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
} = {}) {
  if (!root?.ownerDocument) {
    throw new TypeError("initializeApp requires a root element.");
  }

  const documentRef = root.ownerDocument;
  const applyFilters = initializePitFilteringFn(pitData);
  const allFilters = getFiltersFn(pitData);
  const navigation = createNavigation({
    root: documentRef,
    windowRef,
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
      plantationDate: allFilters.plantationDates.includes(
        filters.plantationDate,
      )
        ? filters.plantationDate
        : "",
    };
  }

  function getFiltersFromUrl(url) {
    return getValidFilters({
      status: url.searchParams.get(SEARCH_PARAM_NAMES.STATUS) ?? "",
      name: url.searchParams.get(SEARCH_PARAM_NAMES.NAME) ?? "",
      type: url.searchParams.get(SEARCH_PARAM_NAMES.TYPE) ?? "",
      purpose: url.searchParams.get(SEARCH_PARAM_NAMES.PURPOSE) ?? "",
      plantationDate:
        url.searchParams.get(SEARCH_PARAM_NAMES.PLANTATION_DATE) ?? "",
    });
  }

  let filters = getFiltersFromUrl(new URL(windowRef.location.href));

  function updateFilterOptions() {
    const { statuses, names, types, purposes, plantationDates } = getFiltersFn(
      pitData,
      filters,
    );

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
      plantationDate: [
        { value: "", label: "All plantation dates" },
        ...plantationDates.map((value) => ({
          value,
          label: getDate(value),
        })),
      ],
    });

    filterPanel.setFilterValues(filters);
  }

  function updateVisiblePitCount() {
    const filteredPits = pitData.filter((pit) => pit.isVisibleOnMap !== false);
    filterPanel.setResultCount(filteredPits.length, pitData.length);
  }

  function refreshFilterState() {
    applyFilters(filters);
    updateFilterOptions();
    updateVisiblePitCount();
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
      navigation.updateSearchParams(
        { [SEARCH_PARAM_NAMES.PIT_ID]: pit.id },
        { history: "replace" },
      );
    },
    onClose: () => {
      if (windowRef.history.state?.[MODAL_HISTORY_KEY]) {
        navigation.back();
        return true;
      }

      navigation.updateSearchParams(
        { [SEARCH_PARAM_NAMES.PIT_ID]: null },
        { history: "replace" },
      );
      return false;
    },
    getPurposeUrl: (purpose) => {
      const url = new URL(windowRef.location.pathname, windowRef.location.href);
      url.searchParams.set(SEARCH_PARAM_NAMES.PURPOSE, purpose);
      return url;
    },
  });

  function openPitFromUrl() {
    const pitId = navigation
      .getUrl()
      .searchParams.get(SEARCH_PARAM_NAMES.PIT_ID);
    const index = pitData.findIndex(
      (pit) => pit.id === pitId && pit.isVisibleOnMap !== false,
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

      navigation.updateSearchParams(
        { [SEARCH_PARAM_NAMES.PIT_ID]: pit.id },
        {
          history: "push",
          state: { ...windowRef.history.state, [MODAL_HISTORY_KEY]: true },
        },
      );
    },
  });

  function handleFilterChange(nextFilters, { updateUrl = true } = {}) {
    filters = { ...filters, ...nextFilters };

    if (updateUrl) {
      navigation.updateSearchParams(
        Object.fromEntries(
          Object.entries(filters).map(([key, value]) => [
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
      refreshFilterState();
      root.updatePits(pitData);
    }
  }

  function handleClearFilters() {
    handleFilterChange({
      status: "",
      name: "",
      type: "",
      purpose: "",
      plantationDate: "",
    });
  }

  function handleNavigation(event) {
    const { url } = event.detail;
    filters = getFiltersFromUrl(url);
    refreshFilterState();

    const pitId = url.searchParams.get(SEARCH_PARAM_NAMES.PIT_ID);
    let restoreFocus = false;

    if (!pitId) {
      pitModal.close();
      restoreFocus = true;
    } else {
      const index = pitData.findIndex(
        (pit) => pit.id === pitId && pit.isVisibleOnMap !== false,
      );

      if (index !== -1) {
        pitModal.open(index);
      } else {
        pitModal.close();
        restoreFocus = true;
      }
    }

    root.updatePits(pitData);

    if (restoreFocus) {
      pitModal.restoreFocus();
    }
  }

  windowRef.addEventListener(NAVIGATION_EVENT, handleNavigation);

  openPitFromUrl();

  return {
    destroy() {
      windowRef.removeEventListener(NAVIGATION_EVENT, handleNavigation);
      navigation.destroy();
      filterPanel.destroy();
      root.destroy();
      pitModal.destroy();
    },
  };
}
