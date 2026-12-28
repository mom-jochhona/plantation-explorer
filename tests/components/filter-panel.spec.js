import { afterEach, beforeEach, describe, expect, it } from "vitest";
import "../../lib/components/filter-data/filter-data.js";
import "../../demo/js/components/filter-panel/filter-panel.js";
import { DATASET_ASSERTIONS } from "../../demo/data/dataset-assertions.js";

describe("FilterPanel", () => {
  let panel;

  beforeEach(() => {
    panel = document.createElement("filter-panel");
    document.body.append(panel);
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
  });

  it("requires explicit initialization for interaction", () => {
    const toggle = panel.querySelector('[data-test="filters-toggle"]');

    toggle.click();

    expect(toggle.getAttribute("aria-expanded")).toBe("false");

    panel.initialize();
    toggle.click();

    expect(toggle.getAttribute("aria-expanded")).toBe("true");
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
      plantationDate: [{ value: "", label: "All dates" }],
    });

    panel.setFilterValues({ status: "", name: "", type: "", purpose: "" });

    const [statusFilter, nameFilter] = panel.querySelectorAll("filter-data");
    statusFilter.select.value = "weak";
    statusFilter.select.dispatchEvent(new Event("change", { bubbles: true }));

    expect(panel.querySelector("#active-filter-count").textContent).toBe("1");
    expect(panel.querySelector("#active-filter-count").hidden).toBe(false);
    expect(panel.querySelector("#clear-filters").hidden).toBe(false);

    nameFilter.select.value = "tree";
    nameFilter.select.dispatchEvent(new Event("change", { bubbles: true }));

    expect(panel.querySelector("#active-filter-count").textContent).toBe("2");
  });

  it("reports plantation date changes through its public API", () => {
    const changes = [];
    panel.initialize({ onChange: (filters) => changes.push(filters) });
    panel.setFilterOptions({
      status: [{ value: "", label: "All" }],
      name: [{ value: "", label: "All" }],
      type: [{ value: "", label: "All" }],
      purpose: [{ value: "", label: "All" }],
      plantationDate: [
        { value: "", label: "All dates" },
        { value: "20251225", label: "Dec 25, 2025" },
      ],
    });

    const dateFilter = panel.querySelector(
      '[data-test="filter-plantation-date"] [data-test="filter-select"]',
    );
    dateFilter.value = "20251225";
    dateFilter.dispatchEvent(new Event("change", { bubbles: true }));

    expect(changes).toEqual([{ plantationDate: "20251225" }]);
    expect(
      panel.querySelector('[data-test="active-filter-count"]').textContent,
    ).toBe("1");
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
      plantationDate: [{ value: "", label: "All dates" }],
    });

    panel.setFilterValues({
      status: "weak",
      name: "",
      type: "",
      purpose: "",
    });

    expect(panel.querySelector("#active-filter-count").textContent).toBe("1");
  });

  it("updates the result count through its public API", () => {
    panel.initialize();
    panel.setResultCount(12, DATASET_ASSERTIONS.pitCount);

    expect(panel.querySelector("#filter-results").textContent).toBe(
      `12 of ${DATASET_ASSERTIONS.pitCount} pits`,
    );
  });

  it("is safe to initialize more than once", () => {
    panel.initialize();
    const controller = panel.eventListenerController;

    panel.initialize();

    expect(controller.signal.aborted).toBe(true);
    expect(panel.eventListenerController).not.toBe(controller);
    expect(panel.eventListenerController.signal.aborted).toBe(false);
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
});
