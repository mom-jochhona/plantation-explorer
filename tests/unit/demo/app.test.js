// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App, handleAutocompleteShortcut } from "../../../demo/js/app.js";
import "../../../lib/components/search-autocomplete/search-autocomplete.js";

describe("handleAutocompleteShortcut", () => {
  let autocomplete;

  beforeEach(() => {
    autocomplete = document.createElement("search-autocomplete");
    document.body.append(autocomplete);
    autocomplete.initialize();
  });

  afterEach(() => {
    document.body.replaceChildren();
  });

  function createSlashEvent(modifiers = {}) {
    return new KeyboardEvent("keydown", {
      key: "/",
      bubbles: true,
      cancelable: true,
      ...modifiers,
    });
  }

  it("returns focus to autocomplete and clears its selected value", () => {
    autocomplete.selectedValue = "ROW-1";
    autocomplete.input.value = "ROW-1 — Mango";
    const marker = document.createElement("button");
    document.body.append(marker);
    marker.focus();
    const event = createSlashEvent();

    expect(
      handleAutocompleteShortcut(event, {
        documentRef: document,
        searchAutocomplete: autocomplete,
      }),
    ).toBe(true);

    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(autocomplete.input);
    expect(autocomplete.input.value).toBe("");
    expect(autocomplete.selectedValue).toBeNull();
  });

  it("does not intercept slash while focus is in an editable element", () => {
    const input = document.createElement("input");
    document.body.append(input);
    input.focus();
    const event = createSlashEvent();

    expect(
      handleAutocompleteShortcut(event, {
        documentRef: document,
        searchAutocomplete: autocomplete,
      }),
    ).toBe(false);

    expect(event.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(input);
  });

  it("does not intercept slash when a modifier key is pressed", () => {
    const marker = document.createElement("button");
    document.body.append(marker);
    marker.focus();
    const event = createSlashEvent({ ctrlKey: true });

    expect(
      handleAutocompleteShortcut(event, {
        documentRef: document,
        searchAutocomplete: autocomplete,
      }),
    ).toBe(false);

    expect(event.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(marker);
  });
});

describe("App.getElements", () => {
  it("returns element references without assigning them to the App", () => {
    const plantationExplorer = document.createElement("plantation-explorer");
    const filterPanel = document.createElement("filter-panel");
    const searchAutocomplete = document.createElement("search-autocomplete");
    const pitModal = document.createElement("pit-modal");
    plantationExplorer.append(filterPanel, searchAutocomplete);
    document.body.append(plantationExplorer, pitModal);

    const app = new App({ plantationExplorer });
    const elements = app.getElements();

    expect(elements).toEqual({
      documentRef: document,
      filterPanel,
      searchAutocomplete,
      pitModal,
    });
    expect(app.documentRef).toBeNull();
    expect(app.filterPanel).toBeNull();
    expect(app.searchAutocomplete).toBeNull();
    expect(app.pitModal).toBeNull();

    document.body.replaceChildren();
  });
});

describe("App initial filter state", () => {
  it("initializes autocomplete with only pits matching the URL filters", () => {
    const pits = [
      {
        id: "TEAK-1",
        name: { common: "Teak" },
        location: { section: "A", position: 1 },
      },
      {
        id: "KANCHAN-1",
        name: { common: "Kanchan" },
        location: { section: "A", position: 2 },
      },
    ];
    const filterPanel = {
      initialize: vi.fn(),
      setFilterOptions: vi.fn(),
      setFilterValues: vi.fn(),
      setResultCount: vi.fn(),
    };
    const searchAutocomplete = {
      initialize: vi.fn(),
      setOptions: vi.fn(),
    };
    const app = new App({
      plantationExplorer: { ownerDocument: document },
      pits,
    });

    app.documentRef = document;
    app.filterPanel = filterPanel;
    app.searchAutocomplete = searchAutocomplete;
    app.allFilters = app.getFiltersFn(pits);
    app.getFiltersFromUrl = vi.fn(() => ({
      status: "",
      name: "Teak",
      type: "",
      purpose: "",
      plantationDate: "",
    }));

    app.applyFilters = app.initializePitFilteringFn(pits);
    app.initializeFilterPanel();
    app.initializeSearchAutocomplete();

    const labels = searchAutocomplete.initialize.mock.calls[0][0].labels;
    expect(labels.selected({ value: "$& $'" })).toBe(
      "Focused pit $& $' on map.",
    );

    expect(pits.map((pit) => pit.isVisibleOnMap)).toEqual([true, false]);
    expect(searchAutocomplete.initialize).toHaveBeenCalledWith(
      expect.objectContaining({
        options: [
          expect.objectContaining({
            value: "TEAK-1",
            label: "TEAK-1 — Teak",
          }),
        ],
      }),
    );
    expect(searchAutocomplete.setOptions).toHaveBeenCalledWith([
      expect.objectContaining({
        value: "TEAK-1",
        label: "TEAK-1 — Teak",
      }),
    ]);
  });
});

describe("App configuration", () => {
  it("passes the single image base URL configuration to PitModal", () => {
    const plantationExplorer = document.createElement("plantation-explorer");
    const pitModal = document.createElement("pit-modal");
    pitModal.initialize = vi.fn();
    document.body.append(plantationExplorer, pitModal);

    const app = new App({
      plantationExplorer,
      pitModalConfig: {
        imageBaseUrl: "/images/",
      },
    });
    app.documentRef = document;
    app.pitModal = pitModal;
    app.pits = [];
    app.navigation = {
      updateSearchParams: vi.fn(),
      back: vi.fn(),
    };

    app.initializePitModal();

    expect(pitModal.initialize).toHaveBeenCalledWith(
      expect.objectContaining({
        config: {
          imageBaseUrl: "/images/",
        },
      }),
    );
    document.body.replaceChildren();
  });
});

describe("App lifecycle", () => {
  it("does not destroy the plantation explorer before initialization", () => {
    const plantationExplorer = { destroy: vi.fn() };
    const app = new App({ plantationExplorer });

    app.destroy();

    expect(plantationExplorer.destroy).not.toHaveBeenCalled();
  });

  it("does not destroy the plantation explorer if setup fails before initializing it", () => {
    const plantationExplorer = {
      ownerDocument: document,
      destroy: vi.fn(),
    };
    const navigation = { destroy: vi.fn() };
    const filterPanel = { destroy: vi.fn() };
    const searchAutocomplete = { destroy: vi.fn() };
    const pitModal = {
      destroy: vi.fn(),
      resetRuntimeState: vi.fn(),
    };
    const app = new App({ plantationExplorer });

    app.getElements = vi.fn(() => ({
      documentRef: document,
      filterPanel,
      searchAutocomplete,
      pitModal,
    }));
    app.initializePitFilteringFn = vi.fn(() => vi.fn());
    app.getFiltersFn = vi.fn(() => ({
      statuses: [],
      names: [],
      types: [],
      purposes: [],
      plantationDates: [],
    }));
    app.initializeNavigation = vi.fn(() => {
      app.navigation = navigation;
    });
    app.initializeFilterPanel = vi.fn();
    app.initializeSearchAutocomplete = vi.fn();
    app.initializePitModal = vi.fn(() => {
      throw new Error("Pit modal initialization failed.");
    });

    expect(() => app.initialize()).toThrow("Pit modal initialization failed.");

    expect(navigation.destroy).toHaveBeenCalledOnce();
    expect(filterPanel.destroy).toHaveBeenCalledOnce();
    expect(searchAutocomplete.destroy).toHaveBeenCalledOnce();
    expect(pitModal.resetRuntimeState).not.toHaveBeenCalled();
    expect(pitModal.destroy).not.toHaveBeenCalled();
    expect(plantationExplorer.destroy).not.toHaveBeenCalled();
    expect(app.initialized).toBe(false);

    expect(() => app.initialize()).toThrow("Pit modal initialization failed.");
    expect(app.initializeNavigation).toHaveBeenCalledTimes(2);
    expect(app.initializePitModal).toHaveBeenCalledTimes(2);
    expect(plantationExplorer.destroy).not.toHaveBeenCalled();
  });

  it("does not allow initialization more than once", () => {
    const plantationExplorer = { ownerDocument: document };
    const app = new App({ plantationExplorer, pits: [] });

    app.getElements = vi.fn(() => ({
      documentRef: document,
      filterPanel: {},
      searchAutocomplete: {},
      pitModal: {},
    }));
    app.initializeNavigation = vi.fn();
    app.initializeFilterPanel = vi.fn();
    app.initializeSearchAutocomplete = vi.fn();
    app.initializePitModal = vi.fn();
    app.initializePlantationExplorer = vi.fn();
    app.initializeEventListeners = vi.fn();
    app.openPitFromUrl = vi.fn();

    app.initialize();

    expect(() => app.initialize()).toThrow("App can only be initialized once.");
    expect(app.initializeNavigation).toHaveBeenCalledOnce();
    expect(app.initializeFilterPanel).toHaveBeenCalledOnce();
    expect(app.initializeSearchAutocomplete).toHaveBeenCalledOnce();
    expect(app.initializePitModal).toHaveBeenCalledOnce();
    expect(app.initializePlantationExplorer).toHaveBeenCalledOnce();
    expect(app.initializeEventListeners).toHaveBeenCalledOnce();
  });

  it("releases initialized resources and resets its state on destroy", () => {
    const removeEventListener = vi.fn();

    const plantationExplorer = { destroy: vi.fn() };
    const navigation = { destroy: vi.fn() };
    const filterPanel = { destroy: vi.fn() };
    const searchAutocomplete = { destroy: vi.fn() };
    const pitModal = { destroy: vi.fn() };

    const windowRef = { removeEventListener };
    const documentRef = { removeEventListener };

    const app = new App({ plantationExplorer, windowRef });

    const onNavigation = vi.fn();
    const onDocumentKeydown = vi.fn();

    Object.assign(app, {
      initialized: true,
      documentRef,
      navigation,
      filterPanel,
      searchAutocomplete,
      pitModal,
      onNavigation,
      onDocumentKeydown,
      filters: { status: "healthy" },
    });

    app.destroy();

    expect(removeEventListener).toHaveBeenCalledWith(
      "navigation",
      onNavigation,
    );
    expect(removeEventListener).toHaveBeenCalledWith(
      "keydown",
      onDocumentKeydown,
    );

    expect(navigation.destroy).toHaveBeenCalledOnce();
    expect(filterPanel.destroy).toHaveBeenCalledOnce();
    expect(searchAutocomplete.destroy).toHaveBeenCalledOnce();
    expect(plantationExplorer.destroy).toHaveBeenCalledOnce();
    expect(pitModal.destroy).toHaveBeenCalledOnce();

    expect(app.filters).toBeNull();
    expect(app.documentRef).toBeNull();
    expect(app.initialized).toBe(true);
  });

  it("allows destroy before initialization without touching child components", () => {
    const plantationExplorer = { destroy: vi.fn() };
    const app = new App({ plantationExplorer });

    expect(() => app.destroy()).not.toThrow();
    expect(plantationExplorer.destroy).not.toHaveBeenCalled();
  });
  it("rolls back a child whose initialization helper fails and can retry", () => {
    const plantationExplorer = { ownerDocument: document };
    const filterPanel = {
      initialize: vi.fn().mockImplementationOnce(() => {
        filterPanel.resetRuntimeState();
        throw new Error("Filter panel setup failed.");
      }),
      resetRuntimeState: vi.fn(),
    };
    const app = new App({ plantationExplorer, pits: [] });
    const navigation = { destroy: vi.fn() };

    app.getElements = vi.fn(() => ({
      documentRef: document,
      filterPanel,
      searchAutocomplete: { resetRuntimeState: vi.fn() },
      pitModal: { resetRuntimeState: vi.fn() },
    }));
    app.initializeNavigation = vi.fn(() => {
      app.navigation = navigation;
    });
    app.initializeFilterPanel = vi.fn(() => filterPanel.initialize());
    app.initializeSearchAutocomplete = vi.fn();
    app.initializePitModal = vi.fn();
    app.initializeEventListeners = vi.fn();
    app.openPitFromUrl = vi.fn();
    app.initializePlantationExplorer = vi.fn();

    expect(() => app.initialize()).toThrow("Filter panel setup failed.");

    expect(filterPanel.resetRuntimeState).toHaveBeenCalledOnce();
    expect(navigation.destroy).toHaveBeenCalledOnce();
    expect(app.initialized).toBe(false);

    app.initialize();

    expect(app.initialized).toBe(true);
    expect(app.initializeFilterPanel).toHaveBeenCalledTimes(2);
  });

  it("restores pit visibility when app initialization fails", () => {
    const pits = [
      { id: "previously-hidden", isVisibleOnMap: false },
      { id: "without-visibility" },
    ];
    const originalVisibilityDescriptor = Object.getOwnPropertyDescriptor(
      pits[0],
      "isVisibleOnMap",
    );
    const plantationExplorer = { ownerDocument: document };
    const filterPanel = {
      initialize: vi.fn(),
      resetRuntimeState: vi.fn(),
      setFilterOptions: vi.fn(),
      setFilterValues: vi.fn(),
    };
    const navigation = { destroy: vi.fn() };
    const filterOptions = {
      statuses: [],
      names: [],
      types: [],
      purposes: [],
      plantationDates: [],
    };
    const getFiltersFn = vi
      .fn()
      .mockReturnValueOnce(filterOptions)
      .mockImplementationOnce(() => {
        expect(pits.map((pit) => pit.isVisibleOnMap)).toEqual([true, true]);
        throw new Error("Filter option setup failed.");
      });
    const app = new App({
      plantationExplorer,
      pits,
      getFiltersFn,
    });

    app.getElements = vi.fn(() => ({
      documentRef: document,
      filterPanel,
      searchAutocomplete: { resetRuntimeState: vi.fn() },
      pitModal: { resetRuntimeState: vi.fn() },
    }));
    app.initializeNavigation = vi.fn(() => {
      app.navigation = navigation;
    });

    expect(() => app.initialize()).toThrow("Filter option setup failed.");

    expect(filterPanel.initialize).toHaveBeenCalledOnce();
    expect(pits[0].isVisibleOnMap).toBe(false);
    expect(Object.getOwnPropertyDescriptor(pits[0], "isVisibleOnMap")).toEqual(
      originalVisibilityDescriptor,
    );
    expect(Object.hasOwn(pits[1], "isVisibleOnMap")).toBe(false);
    expect(navigation.destroy).toHaveBeenCalledOnce();
    expect(filterPanel.resetRuntimeState).toHaveBeenCalledOnce();
  });

  it("resets a component when app setup fails after that component initializes", () => {
    const plantationExplorer = { ownerDocument: document };
    const filterPanel = {
      initialize: vi.fn(),
      resetRuntimeState: vi.fn(),
    };
    const app = new App({ plantationExplorer, pits: [] });

    Object.assign(app, {
      documentRef: document,
      filterPanel,
      applyFilters: vi.fn(),
      getFiltersFromUrl: vi.fn(() => ({})),
      updateFilterOptions: vi.fn(() => {
        throw new Error("Filter option setup failed.");
      }),
      updateVisiblePitCount: vi.fn(),
    });

    expect(() => app.initializeFilterPanel()).toThrow(
      "Filter option setup failed.",
    );

    expect(filterPanel.initialize).toHaveBeenCalledOnce();
    expect(filterPanel.resetRuntimeState).toHaveBeenCalledOnce();
  });

  it("removes partially registered app listeners when initialization fails", () => {
    const windowRef = {
      location: { href: "https://example.test/" },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      history: { state: null },
    };
    const documentRef = {
      addEventListener: vi.fn().mockImplementationOnce(() => {
        throw new Error("Document listener registration failed.");
      }),
      removeEventListener: vi.fn(),
    };
    const plantationExplorer = { ownerDocument: document };
    const app = new App({ plantationExplorer, windowRef });
    const navigation = { destroy: vi.fn() };

    app.getElements = vi.fn(() => ({
      documentRef,
      filterPanel: { resetRuntimeState: vi.fn() },
      searchAutocomplete: { resetRuntimeState: vi.fn() },
      pitModal: { resetRuntimeState: vi.fn() },
    }));
    app.initializePitFilteringFn = vi.fn(() => vi.fn());
    app.getFiltersFn = vi.fn(() => ({
      statuses: [],
      names: [],
      types: [],
      purposes: [],
      plantationDates: [],
    }));
    app.initializeNavigation = vi.fn(() => {
      app.navigation = navigation;
    });
    app.initializeFilterPanel = vi.fn();
    app.initializeSearchAutocomplete = vi.fn();
    app.initializePitModal = vi.fn();
    app.initializePlantationExplorer = vi.fn();
    app.openPitFromUrl = vi.fn();

    expect(() => app.initialize()).toThrow(
      "Document listener registration failed.",
    );

    expect(windowRef.addEventListener).toHaveBeenCalledOnce();
    expect(windowRef.removeEventListener).toHaveBeenCalledOnce();
    expect(documentRef.removeEventListener).toHaveBeenCalledOnce();
    expect(navigation.destroy).toHaveBeenCalledOnce();
    expect(app.initialized).toBe(false);

    app.initialize();

    expect(app.initialized).toBe(true);
  });

  it("resets autocomplete when app setup fails after it initializes", () => {
    const searchAutocomplete = {
      initialize: vi.fn(),
      setOptions: vi.fn(() => {
        throw new Error("Autocomplete options setup failed.");
      }),
      resetRuntimeState: vi.fn(),
    };
    const app = new App({
      plantationExplorer: { ownerDocument: document },
      pits: [],
    });

    app.searchAutocomplete = searchAutocomplete;
    app.getAutocompleteOptions = vi.fn(() => []);
    app.handlePitAutocompleteSelect = vi.fn();

    expect(() => app.initializeSearchAutocomplete()).toThrow(
      "Autocomplete options setup failed.",
    );

    expect(searchAutocomplete.initialize).toHaveBeenCalledOnce();
    expect(searchAutocomplete.setOptions).toHaveBeenCalledOnce();
    expect(searchAutocomplete.resetRuntimeState).toHaveBeenCalledOnce();
  });
});
