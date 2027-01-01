import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../../../lib/components/search-autocomplete/search-autocomplete.js";

describe("SearchAutocomplete", () => {
  let autocomplete;
  let onSelect;

  const options = [
    {
      value: "ROW-1",
      label: "ROW-1 — Mango",
      searchText: "ROW-1 Mango Mangifera indica ROW 1",
      description: "ROW · position 1",
    },
    {
      value: "ROW-2",
      label: "ROW-2 — Guava",
      searchText: "ROW-2 Guava Psidium guajava ROW 2",
      description: "ROW · position 2",
    },
    {
      value: "HIDDEN-1",
      label: "HIDDEN-1 — Mango",
      searchText: "HIDDEN-1 Mango Mangifera indica HIDDEN 1",
    },
  ];

  beforeEach(() => {
    autocomplete = document.createElement("search-autocomplete");
    onSelect = vi.fn();
    document.body.append(autocomplete);
    autocomplete.initialize({ options, onSelect });
  });

  afterEach(() => {
    document.body.replaceChildren();
  });

  function search(value) {
    const input = autocomplete.querySelector('[data-test="search-input"]');
    input.focus();
    input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    return input;
  }

  it("mounts an accessible combobox and listbox", () => {
    const input = autocomplete.querySelector('[data-test="search-input"]');
    const listbox = autocomplete.querySelector('[data-test="search-listbox"]');

    expect(input.getAttribute("role")).toBe("combobox");
    expect(input.getAttribute("aria-autocomplete")).toBe("list");
    expect(input.getAttribute("aria-controls")).toBe(listbox.id);
    expect(listbox.getAttribute("role")).toBe("listbox");
    expect(listbox.getAttribute("aria-label")).toBe("Matching options");
    expect(input.labels[0].textContent).toBe("Search options");
    expect(input.labels[0].classList.contains("sr-only")).toBe(true);
    expect(input.placeholder).toBe("Search options");
  });

  it("applies custom placeholder and listbox labels during initialization", () => {
    autocomplete.initialize({
      options,
      onSelect,
      labels: {
        placeholder: "Find a plantation row",
        listboxLabel: "Available plantation rows",
      },
    });

    const input = autocomplete.querySelector('[data-test="search-input"]');
    const listbox = autocomplete.querySelector('[data-test="search-listbox"]');

    expect(input.getAttribute("placeholder")).toBe("Find a plantation row");
    expect(listbox.getAttribute("aria-label")).toBe(
      "Available plantation rows",
    );
  });

  it("filters options by their supplied searchable text", () => {
    const input = search("mangifera");
    expect(autocomplete.querySelectorAll('[role="option"]')).toHaveLength(2);
    expect(input.getAttribute("aria-expanded")).toBe("true");
  });

  it("renders the label and optional description without knowing their source data", () => {
    search("guava");
    const option = autocomplete.querySelector('[role="option"]');
    expect(option.textContent).toContain("ROW-2 — Guava");
    expect(option.textContent).toContain("ROW · position 2");
  });

  it("supports arrow-key navigation and Enter selection", () => {
    const input = search("row");
    input.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowDown",
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(input.getAttribute("aria-activedescendant")).toBe(
      autocomplete.querySelectorAll("[role=option]")[0].id,
    );

    input.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Enter",
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(onSelect).toHaveBeenCalledWith(options[0]);
    expect(input.value).toBe("ROW-1 — Mango");
    expect(input.getAttribute("aria-expanded")).toBe("false");
  });

  it("selects a unique match with Enter without requiring arrow navigation", () => {
    const input = search("guava");
    input.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Enter",
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(onSelect).toHaveBeenCalledWith(options[1]);
  });

  it("preserves replacement tokens in selected option labels", () => {
    const option = {
      value: "special",
      label: "A $& $'",
      searchText: "special",
    };
    autocomplete.setOptions([option]);
    const input = search("special");
    input.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Enter",
        bubbles: true,
        cancelable: true,
      }),
    );

    expect(
      autocomplete.querySelector('[data-test="search-status"]').textContent,
    ).toBe("Selected A $& $'.");
  });

  it("closes suggestions with Escape and keeps focus in the input", () => {
    const input = search("row");
    const event = new KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    });
    input.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(
      autocomplete.querySelector('[data-test="search-listbox"]').hidden,
    ).toBe(true);
    expect(document.activeElement).toBe(input);
  });

  it("announces configurable no-results and result-count labels", () => {
    autocomplete.initialize({
      options,
      labels: {
        noResults: "Nothing found.",
        resultCount: (count) => count + " results available.",
      },
    });
    search("not-found");
    expect(
      autocomplete.querySelector('[data-test="search-status"]').textContent,
    ).toBe("Nothing found.");

    search("row");
    expect(
      autocomplete.querySelector('[data-test="search-status"]').textContent,
    ).toBe("2 results available.");
  });

  it("updates options and clears a selection that is no longer available", () => {
    const input = search("guava");
    input.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Enter",
        bubbles: true,
        cancelable: true,
      }),
    );
    autocomplete.setOptions([options[0]]);
    expect(input.value).toBe("");
    expect(autocomplete.selectedValue).toBeNull();
  });

  it("keeps the full matching collection available to keyboard navigation", () => {
    const manyOptions = Array.from({ length: 12 }, (_, index) => ({
      value: "ITEM-" + index,
      label: "Item " + index,
      searchText: "item",
    }));
    autocomplete.setOptions(manyOptions);
    search("item");
    expect(autocomplete.querySelectorAll("[role=option]")).toHaveLength(12);
  });

  it("replaces previous listeners on repeated initialization", () => {
    const previousController = autocomplete.eventListenerController;
    const nextOnSelect = vi.fn();
    autocomplete.initialize({ options, onSelect: nextOnSelect });
    search("guava").dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "Enter",
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(previousController.signal.aborted).toBe(true);
    expect(onSelect).not.toHaveBeenCalled();
    expect(nextOnSelect).toHaveBeenCalledOnce();
  });

  it("supports multiple instances with unique accessible element IDs", () => {
    const secondAutocomplete = document.createElement("search-autocomplete");
    document.body.append(secondAutocomplete);
    secondAutocomplete.initialize({ options });

    const firstInput = autocomplete.querySelector('[data-test="search-input"]');
    const secondInput = secondAutocomplete.querySelector(
      '[data-test="search-input"]',
    );
    const firstListbox = autocomplete.querySelector(
      '[data-test="search-listbox"]',
    );
    const secondListbox = secondAutocomplete.querySelector(
      '[data-test="search-listbox"]',
    );

    expect(firstInput.id).not.toBe(secondInput.id);
    expect(firstInput.getAttribute("aria-controls")).toBe(firstListbox.id);
    expect(secondInput.getAttribute("aria-controls")).toBe(secondListbox.id);
    expect(firstListbox.id).not.toBe(secondListbox.id);
  });

  it("requires connection and mounting before initialization", () => {
    const detachedAutocomplete = document.createElement("search-autocomplete");

    expect(() => detachedAutocomplete.initialize()).toThrow(
      "Search autocomplete must be connected before initialization.",
    );
    expect(detachedAutocomplete.input).toBeNull();
    expect(detachedAutocomplete.children).toHaveLength(0);
  });

  it("mounts on reconnection but requires explicit reinitialization", () => {
    const controller = autocomplete.eventListenerController;

    autocomplete.remove();

    expect(controller.signal.aborted).toBe(true);
    expect(autocomplete.input).toBeNull();

    document.body.append(autocomplete);

    expect(autocomplete.input).not.toBeNull();
    expect(autocomplete.eventListenerController).toBeNull();

    autocomplete.initialize({ options, onSelect });

    expect(autocomplete.eventListenerController).not.toBeNull();
  });

  it("cleans up listeners and state when destroyed", () => {
    const controller = autocomplete.eventListenerController;
    autocomplete.destroy();
    expect(controller.signal.aborted).toBe(true);
    expect(autocomplete.eventListenerController).toBeNull();
    expect(autocomplete.options).toEqual([]);
  });

  it("rolls back a failed initialization and can be initialized again", () => {
    const input = autocomplete.querySelector('[data-test="search-input"]');
    vi.spyOn(input, "addEventListener").mockImplementationOnce(() => {
      throw new Error("Autocomplete listener registration failed.");
    });

    expect(() => autocomplete.initialize({ options, onSelect })).toThrow(
      "Autocomplete listener registration failed.",
    );

    expect(autocomplete.eventListenerController).toBeNull();
    expect(autocomplete.onSelect).toBeNull();
    expect(autocomplete.options).toEqual([]);
    expect(input.value).toBe("");
    expect(autocomplete.input).toBe(input);

    autocomplete.initialize({ options, onSelect });
    search("guava");

    expect(autocomplete.querySelectorAll('[role="option"]')).toHaveLength(1);
  });

  it("preserves the current initialization when new options are invalid", () => {
    const currentInput = autocomplete.input;
    const currentController = autocomplete.eventListenerController;

    expect(() =>
      autocomplete.initialize({
        options: [{ value: "invalid", label: "Invalid" }],
        onSelect: vi.fn(),
      }),
    ).toThrow(
      "Each autocomplete option requires value, label, and searchText.",
    );

    expect(autocomplete.input).toBe(currentInput);
    expect(autocomplete.eventListenerController).toBe(currentController);
    expect(currentController.signal.aborted).toBe(false);

    search("guava");

    expect(autocomplete.querySelectorAll('[role="option"]')).toHaveLength(1);
  });
});
