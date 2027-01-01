import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../../../lib/components/filter-data/filter-data.js";
import "../../../demo/js/components/filter-panel/filter-panel.js";

describe("FilterPanel", () => {
  let panel;
  let explorer;
  let map;

  beforeEach(() => {
    panel = document.createElement("filter-panel");
    explorer = document.createElement("div");
    map = document.createElement("div");

    explorer.append(panel, map);
    document.body.append(explorer);
  });

  afterEach(() => {
    document.body.replaceChildren();
  });

  it("mounts its filter UI when connected", () => {
    expect(
      panel.querySelector('[data-test="filters-container"]'),
    ).not.toBeNull();
    expect(panel.querySelectorAll("filter-data")).toHaveLength(5);
    expect(panel.querySelector('[data-test="filters-toggle"]')).not.toBeNull();
    expect(
      panel.querySelector('[data-test="filter-plantation-date"]'),
    ).not.toBeNull();
  });

  it("applies configured string attributes during initialization", () => {
    panel.initialize();

    const toggle = panel.querySelector('[data-test="filters-toggle"]');
    const clearButton = panel.querySelector('[data-test="clear-filters"]');
    const statusFilter = panel.querySelector("#pe-filter-status");
    const speciesFilter = panel.querySelector("#pe-filter-species");
    const typeFilter = panel.querySelector("#pe-filter-type");
    const purposeFilter = panel.querySelector("#pe-filter-purpose");
    const plantationDateFilter = panel.querySelector(
      "#pe-filter-plantation-date",
    );

    expect(toggle.getAttribute("aria-label")).toBe("Open filters");
    expect(clearButton.getAttribute("aria-label")).toBe("Reset filters");
    expect(statusFilter.getAttribute("label")).toBe("Status");
    expect(statusFilter.getAttribute("aria-label")).toBe("Filter by status");
    expect(speciesFilter.getAttribute("label")).toBe("Species");
    expect(speciesFilter.getAttribute("aria-label")).toBe("Filter by species");
    expect(typeFilter.getAttribute("label")).toBe("Types");
    expect(typeFilter.getAttribute("aria-label")).toBe("Filter by type");
    expect(purposeFilter.getAttribute("label")).toBe("Purpose");
    expect(purposeFilter.getAttribute("aria-label")).toBe("Filter by purpose");
    expect(plantationDateFilter.getAttribute("label")).toBe("Plantation date");
    expect(plantationDateFilter.getAttribute("aria-label")).toBe(
      "Filter by plantation date",
    );

    expect(
      statusFilter.querySelector('[data-test="filter-label"]').textContent,
    ).toBe("Status");
    expect(
      statusFilter
        .querySelector('[data-test="filter-select"]')
        .getAttribute("aria-label"),
    ).toBe("Filter by status");

    expect(
      speciesFilter.querySelector('[data-test="filter-label"]').textContent,
    ).toBe("Species");
    expect(
      speciesFilter
        .querySelector('[data-test="filter-select"]')
        .getAttribute("aria-label"),
    ).toBe("Filter by species");

    expect(
      typeFilter.querySelector('[data-test="filter-label"]').textContent,
    ).toBe("Types");
    expect(
      typeFilter
        .querySelector('[data-test="filter-select"]')
        .getAttribute("aria-label"),
    ).toBe("Filter by type");

    expect(
      purposeFilter.querySelector('[data-test="filter-label"]').textContent,
    ).toBe("Purpose");
    expect(
      purposeFilter
        .querySelector('[data-test="filter-select"]')
        .getAttribute("aria-label"),
    ).toBe("Filter by purpose");

    expect(
      plantationDateFilter.querySelector('[data-test="filter-label"]')
        .textContent,
    ).toBe("Plantation date");
    expect(
      plantationDateFilter
        .querySelector('[data-test="filter-select"]')
        .getAttribute("aria-label"),
    ).toBe("Filter by plantation date");
  });

  it("requires explicit initialization for interaction", () => {
    const toggle = panel.querySelector('[data-test="filters-toggle"]');

    toggle.click();

    expect(toggle.getAttribute("aria-expanded")).toBe("false");

    panel.initialize();
    toggle.click();

    expect(toggle.getAttribute("aria-expanded")).toBe("true");
  });

  it("closes the filter panel with Escape and restores focus to the toggle", () => {
    panel.initialize();

    const toggle = panel.querySelector('[data-test="filters-toggle"]');
    const filtersPanel = panel.querySelector('[data-test="filters-panel"]');

    toggle.click();
    expect(toggle.getAttribute("aria-expanded")).toBe("true");

    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    );

    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(filtersPanel.getAttribute("aria-hidden")).toBe("true");
    expect(document.activeElement).toBe(toggle);
  });

  it("closes the filter panel when a pointer press occurs outside the panel", () => {
    panel.initialize();

    const toggle = panel.querySelector('[data-test="filters-toggle"]');
    const filtersPanel = panel.querySelector('[data-test="filters-panel"]');
    toggle.click();
    expect(toggle.getAttribute("aria-expanded")).toBe("true");

    map.dispatchEvent(new Event("pointerdown", { bubbles: true }));

    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(filtersPanel.getAttribute("aria-hidden")).toBe("true");
  });

  it("updates the active filter count when filter values change", () => {
    panel.initialize();

    panel.setFilterOptions({
      status: [
        { value: "", label: "All" },
        { value: "weak", label: "Weak" },
      ],
      name: [
        { value: "", label: "All" },
        { value: "tree", label: "Tree" },
      ],
      type: [{ value: "", label: "All" }],
      purpose: [{ value: "", label: "All" }],
      plantationDate: [{ value: "", label: "All" }],
    });

    panel.setFilterValues({
      status: "",
      name: "",
      type: "",
      purpose: "",
      plantationDate: "",
    });

    const statusFilter = panel.querySelector('[data-test="filter-status"]');
    const speciesFilter = panel.querySelector('[data-test="filter-species"]');

    const statusSelect = statusFilter.querySelector(
      '[data-test="filter-select"]',
    );
    const speciesSelect = speciesFilter.querySelector(
      '[data-test="filter-select"]',
    );

    statusSelect.value = "weak";
    statusSelect.dispatchEvent(new Event("change", { bubbles: true }));

    expect(
      panel.querySelector('[data-test="active-filter-count"]').textContent,
    ).toBe("1");
    expect(
      panel.querySelector('[data-test="active-filter-count"]').hidden,
    ).toBe(false);
    expect(panel.querySelector('[data-test="clear-filters"]').hidden).toBe(
      false,
    );

    speciesSelect.value = "tree";
    speciesSelect.dispatchEvent(new Event("change", { bubbles: true }));

    expect(
      panel.querySelector('[data-test="active-filter-count"]').textContent,
    ).toBe("2");
  });

  it("updates filter values through its public API and updates active count accordingly", () => {
    panel.initialize();

    panel.setFilterOptions({
      status: [
        { value: "", label: "All" },
        { value: "weak", label: "Weak" },
      ],
      name: [{ value: "", label: "All" }],
      type: [{ value: "", label: "All" }],
      purpose: [{ value: "", label: "All" }],
      plantationDate: [{ value: "", label: "All" }],
    });

    panel.setFilterValues({
      status: "weak",
      name: "",
      type: "",
      purpose: "",
      plantationDate: "",
    });

    expect(
      panel.querySelector('[data-test="active-filter-count"]').textContent,
    ).toBe("1");
  });

  it("updates the plantation date filter through its public API", () => {
    panel.initialize();

    panel.setFilterOptions({
      status: [{ value: "", label: "All" }],
      name: [{ value: "", label: "All" }],
      type: [{ value: "", label: "All" }],
      purpose: [{ value: "", label: "All" }],
      plantationDate: [
        { value: "", label: "All" },
        { value: "2020", label: "2020" },
      ],
    });

    panel.setFilterValues({
      status: "",
      name: "",
      type: "",
      purpose: "",
      plantationDate: "2020",
    });

    const plantationDateFilter = panel.querySelector(
      '[data-test="filter-plantation-date"]',
    );
    const select = plantationDateFilter.querySelector(
      '[data-test="filter-select"]',
    );

    expect(select.value).toBe("2020");
    expect(
      panel.querySelector('[data-test="active-filter-count"]').textContent,
    ).toBe("1");
  });

  it("updates the result count through its public API", () => {
    panel.initialize();
    panel.setResultCount(12, 153);

    expect(
      panel.querySelector('[data-test="filter-results"]').textContent,
    ).toBe("12 of 153 pits");
  });

  it("is safe to initialize more than once", () => {
    panel.initialize();
    const controller = panel.eventListenerController;

    panel.initialize();

    expect(controller.signal.aborted).toBe(true);
    expect(panel.eventListenerController).not.toBe(controller);
    expect(panel.eventListenerController.signal.aborted).toBe(false);
  });

  it("resets the active filter count when reinitialized", () => {
    panel.initialize();

    panel.setFilterOptions({
      status: [
        { value: "", label: "All" },
        { value: "weak", label: "Weak" },
      ],
      name: [{ value: "", label: "All" }],
      type: [{ value: "", label: "All" }],
      purpose: [{ value: "", label: "All" }],
      plantationDate: [{ value: "", label: "All" }],
    });

    panel.setFilterValues({
      status: "weak",
      name: "",
      type: "",
      purpose: "",
      plantationDate: "",
    });

    const activeFilterCount = panel.querySelector(
      '[data-test="active-filter-count"]',
    );
    const clearFiltersButton = panel.querySelector(
      '[data-test="clear-filters"]',
    );

    expect(activeFilterCount.textContent).toBe("1");
    expect(activeFilterCount.hidden).toBe(false);
    expect(clearFiltersButton.hidden).toBe(false);

    panel.initialize();

    expect(activeFilterCount.textContent).toBe("0");
    expect(activeFilterCount.hidden).toBe(true);
    expect(clearFiltersButton.hidden).toBe(true);
  });

  it("destroys filter control listeners when explicitly destroyed", () => {
    panel.initialize();
    const controllers = [...panel.querySelectorAll("filter-data")].map(
      (filter) => filter.eventListenerController,
    );

    panel.destroy();

    expect(panel.isConnected).toBe(true);
    expect(controllers).toHaveLength(5);
    controllers.forEach((controller) => {
      expect(controller.signal.aborted).toBe(true);
    });
    expect(panel.filterControls).toEqual([]);
  });

  it("destroys interaction listeners when disconnected", () => {
    panel.initialize();
    const controller = panel.eventListenerController;

    panel.remove();

    expect(controller.signal.aborted).toBe(true);
    expect(panel.eventListenerController).toBeNull();
  });

  it("requires explicit initialization after reconnection", () => {
    panel.initialize();
    panel.remove();
    document.body.append(panel);

    const toggle = panel.querySelector('[data-test="filters-toggle"]');
    toggle.click();

    expect(toggle.getAttribute("aria-expanded")).toBe("false");

    panel.initialize();
    toggle.click();

    expect(toggle.getAttribute("aria-expanded")).toBe("true");
  });
  it("rejects a second filter panel in the document", () => {
    const duplicate = document.createElement("filter-panel");
    duplicate.mount = () => {};
    document.body.append(duplicate);

    expect(() => panel.mount()).toThrow(
      "Only one <filter-panel> may exist in the DOM.",
    );
    expect(() => panel.initialize()).toThrow(
      "Only one <filter-panel> may exist in the DOM.",
    );
  });

  it("rolls back initialized child filters when a later child fails", () => {
    const filters = [...panel.querySelectorAll("filter-data")];
    const firstFilter = filters[0];
    const firstSelect = firstFilter.select;
    const secondInitialize = vi
      .spyOn(filters[1], "initialize")
      .mockImplementationOnce(() => {
        throw new Error("Child filter initialization failed.");
      });

    expect(() => panel.initialize()).toThrow(
      "Child filter initialization failed.",
    );

    expect(panel.eventListenerController).toBeNull();
    expect(panel.filterControls).toHaveLength(5);
    expect(firstFilter.select).toBe(firstSelect);
    expect(firstFilter.eventListenerController).toBeNull();
    expect(
      filters.every((filter) => filter.eventListenerController === null),
    ).toBe(true);
    expect(firstSelect.options).toHaveLength(0);

    secondInitialize.mockRestore();
    panel.initialize();

    expect(panel.eventListenerController.signal.aborted).toBe(false);
    expect(
      filters.every((filter) => filter.eventListenerController !== null),
    ).toBe(true);
  });

  it("rolls back child filters when the panel's own setup fails", () => {
    const filters = [...panel.querySelectorAll("filter-data")];
    vi.spyOn(panel, "addEventListeners").mockImplementationOnce(() => {
      throw new Error("Panel listener registration failed.");
    });

    expect(() => panel.initialize()).toThrow(
      "Panel listener registration failed.",
    );

    expect(panel.eventListenerController).toBeNull();
    expect(
      filters.every((filter) => filter.eventListenerController === null),
    ).toBe(true);
    expect(panel.filtersContainer.classList.contains("pe-is-expanded")).toBe(
      false,
    );

    panel.initialize();

    expect(panel.eventListenerController.signal.aborted).toBe(false);
    expect(
      filters.every((filter) => filter.eventListenerController !== null),
    ).toBe(true);
  });

  it("remounts its child filters after reconnecting following destruction", () => {
    panel.initialize();
    const filters = [...panel.querySelectorAll("filter-data")];

    panel.destroy();

    expect(filters.every((filter) => filter.select === null)).toBe(true);

    panel.remove();
    explorer.append(panel);
    panel.initialize();

    expect(filters.every((filter) => filter.select !== null)).toBe(true);
    expect(
      filters.every((filter) => filter.eventListenerController !== null),
    ).toBe(true);
  });
});
