import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { handleAutocompleteShortcut } from "../../demo/js/initialize-app.js";
import "../../lib/components/search-autocomplete/search-autocomplete.js";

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
