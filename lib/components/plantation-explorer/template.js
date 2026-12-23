export const PLANTATION_EXPLORER_TEMPLATE = `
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
      class="filters-panel flex flex-col gap-4 overflow-y-auto"
      aria-hidden="true"
      inert
    >
      <filter-data data-test="filter-status" label="Status"></filter-data>
      <filter-data data-test="filter-species" label="Species"></filter-data>
      <filter-data data-test="filter-type" label="Types"></filter-data>
      <filter-data data-test="filter-purpose" label="Purpose"></filter-data>
    </div>
  </div>
  <pit-modal data-test="pit-modal"></pit-modal>
`;
