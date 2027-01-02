import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../../../lib/components/pit-modal/pit-modal.js";

describe("PitModal", () => {
  const pits = [
    {
      id: "pit-1",
      name: { common: "Pit 1" },
      location: { section: "A", position: "1" },
      purposes: ["Shade", "Timber"],
      plantationDate: "20240101",
      photos: ["pit-1_20240101.jpg", "pit-1_20240201.jpg"],
    },
    {
      id: "hidden-pit",
      name: { common: "Hidden pit" },
      location: { section: "A", position: "2" },
      isVisibleOnMap: false,
      photos: [],
    },
    {
      id: "pit-3",
      name: { common: "Pit 3" },
      location: { section: "B", position: "3" },
      purposes: [],
      photos: ["pit-3_20240301.jpg"],
    },
  ];

  let modal;
  let background;
  let onClose;
  let onPitNavigate;
  let getPurposeUrl;

  function initialize(options = {}) {
    return modal.initialize({
      root: document,
      pits,
      backgroundElements: [background],
      getPurposeUrl,
      onClose,
      onPitNavigate,
      ...options,
    });
  }

  beforeEach(() => {
    background = document.createElement("main");
    background.inert = false;
    document.body.append(background);

    modal = document.createElement("pit-modal");
    document.body.append(modal);

    window.requestAnimationFrame ??= (callback) =>
      window.setTimeout(callback, 0);
    window.cancelAnimationFrame ??= (id) => window.clearTimeout(id);

    onClose = vi.fn();
    onPitNavigate = vi.fn();
    getPurposeUrl = (purpose) => {
      const url = new URL(window.location.pathname, window.location.href);
      url.searchParams.set("purpose", purpose);
      return url;
    };
  });

  afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  describe("mounting and initialization", () => {
    it("lets its photo viewer mount itself when connected", () => {
      const photoViewer = modal.querySelector("photo-viewer");
      const mount = vi.spyOn(photoViewer, "mount");

      modal.remove();
      document.body.append(modal);

      expect(mount).toHaveBeenCalledOnce();
    });

    it("creates its dialog UI when connected", () => {
      expect(modal.classList.contains("pe-modal-overlay")).toBe(true);
      expect(modal.getAttribute("aria-hidden")).toBe("true");
      expect(modal.querySelector('[data-test="pit-dialog"]')).not.toBeNull();
      expect(
        modal
          .querySelector('[data-test="pit-dialog"]')
          .getAttribute("aria-modal"),
      ).toBe("true");
      expect(
        modal
          .querySelector('[data-test="pit-dialog"]')
          .getAttribute("aria-labelledby"),
      ).toBe("pe-pit-title");
      expect(modal.querySelector('[data-test="pit-title"]')).not.toBeNull();
      const announcement = modal.querySelector(
        '[data-test="pit-navigation-announcement"]',
      );
      expect(announcement.getAttribute("aria-live")).toBe("polite");
      expect(announcement.getAttribute("aria-atomic")).toBe("true");
      expect(announcement.classList.contains("sr-only")).toBe(true);
      expect(modal.querySelector('[data-test="modal-close"]')).not.toBeNull();
      expect(modal.querySelector('[data-test="previous-pit"]')).not.toBeNull();
      expect(modal.querySelector('[data-test="next-pit"]')).not.toBeNull();
    });

    it("requires the element to be connected before initialization", () => {
      modal.remove();

      expect(() => initialize()).toThrow(
        "Pit modal must be connected before initialization.",
      );
    });

    it("requires a document or element root", () => {
      expect(() => initialize({ root: null })).toThrow(
        "Pit modal initialization requires a document or element root.",
      );
    });

    it("requires a pits array and purpose URL callback", () => {
      // initialize() supplies root: document; these options only override
      // the specific fields being validated below.
      expect(() => initialize({ pits: null })).toThrow(
        "Pit modal initialization requires a pits array.",
      );
      expect(() => initialize({ getPurposeUrl: null })).toThrow(
        "Pit modal initialization requires a getPurposeUrl function.",
      );
      expect(() => initialize({ backgroundElements: {} })).toThrow(
        "Pit modal backgroundElements must be an array.",
      );
    });

    it("rebuilds its template when unrelated child content is present", () => {
      modal.innerHTML = "<section></section>";

      modal.mount();

      expect(
        modal.querySelector('#pe-pit-dialog[role="dialog"]'),
      ).not.toBeNull();
      expect(modal.querySelector('[data-test="modal-close"]')).not.toBeNull();
    });

    it("rejects a dialog whose required internal elements are missing", () => {
      modal.innerHTML = '<section id="pe-pit-dialog" role="dialog"></section>';

      expect(() => modal.mount()).toThrow(
        "Pit modal is missing required elements:",
      );
    });
  });

  describe("labels", () => {
    it("applies default labels from its attributes", () => {
      initialize();

      expect(modal.querySelector('[data-test="pit-title"]').textContent).toBe(
        "Pit details",
      );
      expect(
        modal
          .querySelector('[data-test="modal-close"]')
          .getAttribute("aria-label"),
      ).toBe("Close");
      expect(
        modal.querySelector('[data-test="previous-pit"]').textContent,
      ).toContain("Previous pit");
      expect(
        modal.querySelector('[data-test="next-pit"]').textContent,
      ).toContain("Next pit");
      expect(
        modal
          .querySelector('[data-test="previous-photo"]')
          .getAttribute("aria-label"),
      ).toBe("Previous photograph");
      expect(
        modal
          .querySelector('[data-test="next-photo"]')
          .getAttribute("aria-label"),
      ).toBe("Next photograph");
      expect(
        modal.querySelector('[data-test="photo-loader"]').textContent,
      ).toBe("Loading photograph…");
    });

    it("applies configured labels and image base URL", () => {
      modal.setAttribute("title-label", "Plantation details");
      modal.setAttribute("empty-pit-label", "Unnamed pit");
      modal.setAttribute("close-label", "Dismiss");
      modal.setAttribute("previous-pit-label", "Earlier pit");
      modal.setAttribute("next-pit-label", "Later pit");
      modal.setAttribute("previous-photo-label", "Earlier photo");
      modal.setAttribute("next-photo-label", "Later photo");
      modal.setAttribute("loading-photo-message", "Loading image");
      modal.setAttribute("no-photos-message", "No images");
      modal.setAttribute("photo-load-error-message", "Image unavailable");
      modal.remove();
      document.body.append(modal);

      initialize({ config: { imageBaseUrl: "/configured/" } });

      expect(
        modal
          .querySelector('[data-test="modal-close"]')
          .getAttribute("aria-label"),
      ).toBe("Dismiss");
      expect(
        modal.querySelector('[data-test="previous-pit"]').textContent,
      ).toContain("Earlier pit");
      expect(
        modal.querySelector('[data-test="next-pit"]').textContent,
      ).toContain("Later pit");
      expect(
        modal
          .querySelector('[data-test="previous-photo"]')
          .getAttribute("aria-label"),
      ).toBe("Earlier photo");
      expect(
        modal
          .querySelector('[data-test="next-photo"]')
          .getAttribute("aria-label"),
      ).toBe("Later photo");
      expect(
        modal.querySelector('[data-test="photo-loader"]').textContent,
      ).toBe("Loading image");

      modal.open(0);
      expect(
        modal.querySelector('[data-test="pit-photo"]').getAttribute("src"),
      ).toContain("/configured/pit-1_20240201.jpg");
    });

    it("rejects an invalid image base URL", () => {
      expect(() => initialize({ config: { imageBaseUrl: 1 } })).toThrow(
        "Pit modal imageBaseUrl must be a string.",
      );
    });
  });

  describe("opening and closing", () => {
    it("dispatches a bubbling before-show event before becoming visible", () => {
      let eventState;
      const onBeforeShow = vi.fn((event) => {
        eventState = {
          target: event.target,
          bubbles: event.bubbles,
          isOpen: modal.classList.contains("pe-is-open"),
          ariaHidden: modal.getAttribute("aria-hidden"),
        };
      });

      initialize();
      document.addEventListener("pit-modal:before-show", onBeforeShow);
      modal.open(0);
      document.removeEventListener("pit-modal:before-show", onBeforeShow);

      expect(onBeforeShow).toHaveBeenCalledOnce();
      expect(eventState).toEqual({
        target: modal,
        bubbles: true,
        isOpen: false,
        ariaHidden: "true",
      });
      expect(modal.classList.contains("pe-is-open")).toBe(true);
      expect(modal.getAttribute("aria-hidden")).toBe("false");
    });

    it("preserves focus state when switching pits while already open", async () => {
      const trigger = document.createElement("button");
      background.append(trigger);
      trigger.focus();

      initialize();
      const onBeforeShow = vi.fn();
      document.addEventListener("pit-modal:before-show", onBeforeShow);

      modal.open(0);
      modal.querySelector('[data-test="next-pit"]').click();

      document.removeEventListener("pit-modal:before-show", onBeforeShow);

      expect(onBeforeShow).toHaveBeenCalledOnce();
      expect(modal.querySelector('[data-test="pit-title"]').textContent).toBe(
        "Pit 3 | B / 3",
      );
      expect(document.activeElement).toBe(
        modal.querySelector('[data-test="modal-close"]'),
      );
      expect(modal.previouslyFocusedElement).toBe(trigger);
      expect(background.inert).toBe(true);

      modal.close();
      modal.scheduleFocusRestoration();
      await new Promise((resolve) => window.requestAnimationFrame(resolve));

      expect(document.activeElement).toBe(trigger);
    });

    it("does not open for an invalid pit index", () => {
      initialize();

      modal.open(-1);
      expect(modal.classList.contains("pe-is-open")).toBe(false);

      modal.open(pits.length);
      expect(modal.classList.contains("pe-is-open")).toBe(false);
    });

    it("makes the configured background elements inert and focuses close", () => {
      initialize();
      modal.querySelector('[data-test="next-pit"]').focus();

      modal.open(0);

      expect(background.inert).toBe(true);
      expect(document.activeElement).toBe(
        modal.querySelector('[data-test="modal-close"]'),
      );
      expect(modal.getAttribute("aria-hidden")).toBe("false");
    });

    it("closes from the close button and notifies the consumer", () => {
      initialize();
      modal.open(0);

      modal.querySelector('[data-test="modal-close"]').click();

      expect(modal.classList.contains("pe-is-open")).toBe(false);
      expect(modal.getAttribute("aria-hidden")).toBe("true");
      expect(
        modal.querySelector('[data-test="pit-navigation-announcement"]')
          .textContent,
      ).toBe("");
      expect(background.inert).toBe(false);
      expect(onClose).toHaveBeenCalledOnce();
    });

    it("closes when the overlay itself is clicked", () => {
      initialize();
      modal.open(0);

      modal.dispatchEvent(new MouseEvent("click", { bubbles: true }));

      expect(modal.classList.contains("pe-is-open")).toBe(false);
      expect(onClose).toHaveBeenCalledOnce();
    });

    it("does not close when a click originates inside the dialog", () => {
      initialize();
      modal.open(0);

      modal.querySelector('[data-test="pit-title"]').click();

      expect(modal.classList.contains("pe-is-open")).toBe(true);
      expect(onClose).not.toHaveBeenCalled();
    });

    it("closes when Escape is pressed while open", () => {
      initialize();
      modal.open(0);

      document.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true,
        }),
      );

      expect(modal.classList.contains("pe-is-open")).toBe(false);
      expect(onClose).toHaveBeenCalledOnce();
    });

    it("ignores keyboard shortcuts while closed", () => {
      initialize();

      document.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Escape",
          bubbles: true,
        }),
      );

      expect(onClose).not.toHaveBeenCalled();
    });

    it("closes without notifying the consumer or scheduling focus restoration", () => {
      initialize();
      modal.open(0);
      const scheduleFocusRestoration = vi.spyOn(
        modal,
        "scheduleFocusRestoration",
      );

      modal.close();

      expect(modal.classList.contains("pe-is-open")).toBe(false);
      expect(modal.getAttribute("aria-hidden")).toBe("true");
      expect(background.inert).toBe(false);
      expect(onClose).not.toHaveBeenCalled();
      expect(scheduleFocusRestoration).not.toHaveBeenCalled();
    });

    it("does not run close behaviour when already closed", () => {
      initialize();

      modal.close();

      expect(onClose).not.toHaveBeenCalled();
      expect(background.inert).toBe(false);
    });

    it("restores the original inert state of each background element", () => {
      const initiallyInert = document.createElement("aside");
      initiallyInert.inert = true;
      document.body.append(initiallyInert);

      initialize({ backgroundElements: [background, initiallyInert] });
      modal.open(0);
      modal.close();
      modal.scheduleFocusRestoration();

      expect(background.inert).toBe(false);
      expect(initiallyInert.inert).toBe(true);
    });

    it("does not make the modal or its ancestors inert", () => {
      const wrapper = document.createElement("div");
      wrapper.inert = false;
      modal.inert = false;
      const sibling = document.createElement("aside");
      wrapper.append(modal, sibling);
      background.replaceWith(wrapper);

      initialize({ backgroundElements: [sibling] });
      modal.open(0);

      expect(wrapper.inert).toBe(false);
      expect(modal.inert).toBe(false);
      expect(sibling.inert).toBe(true);
    });
  });

  describe("focus management", () => {
    it("wraps Tab focus from the last focusable control to the first", () => {
      initialize();
      modal.open(0);
      const buttons = [
        modal.querySelector('[data-test="modal-close"]'),
        modal.querySelector('[data-test="previous-pit"]'),
        modal.querySelector('[data-test="next-pit"]'),
      ];
      buttons.forEach((button) => {
        button.getClientRects = () => [{}];
      });
      buttons[2].focus();

      const event = new KeyboardEvent("keydown", {
        key: "Tab",
        bubbles: true,
        cancelable: true,
      });
      document.dispatchEvent(event);

      expect(event.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(buttons[0]);
    });

    it("wraps Shift+Tab focus from the first focusable control to the last", () => {
      initialize();
      modal.open(0);
      const buttons = [
        modal.querySelector('[data-test="modal-close"]'),
        modal.querySelector('[data-test="previous-pit"]'),
        modal.querySelector('[data-test="next-pit"]'),
      ];
      buttons.forEach((button) => {
        button.getClientRects = () => [{}];
      });
      buttons[0].focus();

      const event = new KeyboardEvent("keydown", {
        key: "Tab",
        shiftKey: true,
        bubbles: true,
        cancelable: true,
      });
      document.dispatchEvent(event);

      expect(event.defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(buttons[2]);
    });

    it("prevents Tab navigation when no focusable controls are available", () => {
      initialize();
      modal.open(0);
      modal.querySelectorAll("button").forEach((button) => {
        button.disabled = true;
      });

      const event = new KeyboardEvent("keydown", {
        key: "Tab",
        bubbles: true,
        cancelable: true,
      });
      document.dispatchEvent(event);

      expect(event.defaultPrevented).toBe(true);
    });

    it("restores focus to the previously focused element after closing", async () => {
      const trigger = document.createElement("button");
      background.append(trigger);
      trigger.focus();

      initialize();
      modal.open(0);
      modal.close();
      modal.scheduleFocusRestoration();
      await new Promise((resolve) => window.requestAnimationFrame(resolve));

      expect(document.activeElement).toBe(trigger);
    });

    it("waits for history navigation before restoring focus when onClose returns true", async () => {
      const trigger = document.createElement("button");
      background.append(trigger);
      trigger.focus();
      onClose.mockReturnValue(true);

      initialize();
      modal.open(0);
      modal.handleClose();

      await new Promise((resolve) => window.requestAnimationFrame(resolve));
      expect(document.activeElement).not.toBe(trigger);

      modal.restoreFocus();
      expect(document.activeElement).toBe(trigger);
    });
  });

  describe("pit navigation and details", () => {
    it("displays the selected pit name and location", () => {
      initialize();
      modal.open(0);

      expect(modal.querySelector('[data-test="pit-title"]').textContent).toBe(
        "Pit 1 | A / 1",
      );
    });

    it("announces the selected pit when the modal opens", () => {
      initialize();
      modal.open(0);

      expect(
        modal.querySelector('[data-test="pit-navigation-announcement"]')
          .textContent,
      ).toBe("Pit pit-1, Pit 1, row A, position 1.");
    });

    it("preserves replacement tokens in pit navigation announcements", () => {
      initialize({
        pits: [
          {
            id: "$&",
            name: { common: "$'" },
            location: { section: "$&", position: "$'" },
            photos: [],
          },
        ],
      });
      modal.open(0);

      expect(
        modal.querySelector('[data-test="pit-navigation-announcement"]')
          .textContent,
      ).toBe("Pit $&, $', row $&, position $'.");
    });

    it("uses the configured empty label when the pit has no common name", () => {
      modal.setAttribute("empty-pit-label", "Unnamed pit");
      modal.mount();
      initialize({
        pits: [
          {
            id: "unnamed",
            name: {},
            location: { section: "C", position: "4" },
            photos: [],
          },
        ],
      });
      modal.open(0);

      expect(modal.querySelector('[data-test="pit-title"]').textContent).toBe(
        "Unnamed pit | C / 4",
      );
    });

    it("shows the latest observation first and expands the remaining observations", () => {
      initialize({
        pits: [
          {
            id: "pit-1",
            name: { common: "Pit 1" },
            location: { section: "A", position: "1" },
            observation: {
              water: { date: "20261220", note: "Needs watering" },
              health: { date: "20261222", note: "Leaves look healthy" },
              pruning: {
                date: "20261221",
                note: "A longer note that can wrap onto another line",
              },
            },
            photos: [],
          },
        ],
      });
      modal.open(0);

      const container = modal.querySelector(
        '[data-test="pit-observations-container"]',
      );
      const section = modal.querySelector('[data-test="pit-observations"]');
      const observations = section.querySelectorAll(
        '[data-test="pit-observation"]',
      );
      const toggle = section.querySelector(
        '[data-test="pit-observation-toggle"]',
      );

      expect(container.hidden).toBe(false);
      expect(observations).toHaveLength(3);
      expect(observations[0].hidden).toBe(false);
      expect(
        observations[0].querySelector('[data-test="pit-observation-date"]')
          .textContent,
      ).toBe("Dec 22, 2026");
      expect(
        observations[0]
          .querySelector('[data-test="pit-observation-date"]')
          .getAttribute("datetime"),
      ).toBe("2026-12-22");
      expect(
        observations[0].querySelector('[data-test="pit-observation-note"]')
          .textContent,
      ).toBe("Leaves look healthy");
      expect(observations[1].hidden).toBe(true);
      expect(observations[2].hidden).toBe(true);
      expect(toggle.hidden).toBe(false);
      expect(toggle.textContent).toBe("+2");
      expect(toggle.getAttribute("aria-expanded")).toBe("false");

      toggle.click();

      expect(observations[1].hidden).toBe(false);
      expect(observations[2].hidden).toBe(false);
      expect(toggle.textContent).toBe("−2");
      expect(toggle.getAttribute("aria-expanded")).toBe("true");

      toggle.click();

      expect(observations[1].hidden).toBe(true);
      expect(observations[2].hidden).toBe(true);
      expect(toggle.textContent).toBe("+2");
      expect(toggle.getAttribute("aria-expanded")).toBe("false");
    });

    it("hides and clears observations when navigating to a pit without them", () => {
      initialize({
        pits: [
          {
            id: "pit-1",
            name: { common: "Pit 1" },
            location: { section: "A", position: "1" },
            observation: {
              water: { date: "20261220", note: "Needs watering" },
            },
            photos: [],
          },
          {
            id: "pit-2",
            name: { common: "Pit 2" },
            location: { section: "A", position: "2" },
            observation: {},
            photos: [],
          },
        ],
      });
      modal.open(0);

      const container = modal.querySelector(
        '[data-test="pit-observations-container"]',
      );
      const section = modal.querySelector('[data-test="pit-observations"]');
      expect(container.hidden).toBe(false);
      expect(
        section.querySelectorAll('[data-test="pit-observation"]'),
      ).toHaveLength(1);

      modal.querySelector('[data-test="next-pit"]').click();

      expect(container.hidden).toBe(true);
      expect(
        section.querySelectorAll('[data-test="pit-observation"]'),
      ).toHaveLength(0);
    });

    it("collapses observations when navigating to another pit", () => {
      initialize({
        pits: [
          {
            id: "pit-1",
            name: { common: "Pit 1" },
            location: { section: "A", position: "1" },
            observation: {
              water: { date: "20261220", note: "Needs watering" },
              health: { date: "20261222", note: "Leaves look healthy" },
            },
            photos: [],
          },
          {
            id: "pit-2",
            name: { common: "Pit 2" },
            location: { section: "A", position: "2" },
            observation: {
              water: { date: "20261221", note: "Second pit observation" },
              health: { date: "20261222", note: "Another observation" },
            },
            photos: [],
          },
        ],
      });
      modal.open(0);

      const section = modal.querySelector('[data-test="pit-observations"]');
      const toggle = section.querySelector(
        '[data-test="pit-observation-toggle"]',
      );

      toggle.click();
      expect(toggle.getAttribute("aria-expanded")).toBe("true");

      modal.querySelector('[data-test="next-pit"]').click();

      const observations = section.querySelectorAll(
        '[data-test="pit-observation"]',
      );
      expect(observations).toHaveLength(2);
      expect(observations[0].hidden).toBe(false);
      expect(observations[1].hidden).toBe(true);
      expect(toggle.textContent).toBe("+1");
      expect(toggle.getAttribute("aria-expanded")).toBe("false");
    });

    it("renders purpose links with their purpose query parameter", () => {
      initialize();
      modal.open(0);

      const links = modal.querySelectorAll('[data-test="pit-purpose-link"]');

      expect(links).toHaveLength(2);
      expect(links[0].textContent).toBe("Shade");
      expect(links[0].dataset.purpose).toBe("Shade");
      expect(links[0].hasAttribute("data-internal-navigation")).toBe(true);
      expect(new URL(links[0].href).searchParams.get("purpose")).toBe("Shade");
      expect(links[1].textContent).toBe("Timber");
    });

    it("hides the purpose list when the selected pit has no purposes", () => {
      initialize();
      modal.open(2);

      expect(modal.querySelector('[data-test="pit-purposes"]').hidden).toBe(
        true,
      );
      expect(
        modal.querySelector('[data-test="pit-purposes"]').children,
      ).toHaveLength(0);
    });

    it("navigates to the next and previous visible pits using the buttons", () => {
      initialize();
      modal.open(0);

      modal.querySelector('[data-test="next-pit"]').click();
      expect(modal.querySelector('[data-test="pit-title"]').textContent).toBe(
        "Pit 3 | B / 3",
      );
      expect(
        modal.querySelector('[data-test="pit-navigation-announcement"]')
          .textContent,
      ).toBe("Pit pit-3, Pit 3, row B, position 3.");
      expect(onPitNavigate).toHaveBeenCalledWith(pits[2], 2);

      modal.querySelector('[data-test="previous-pit"]').click();
      expect(modal.querySelector('[data-test="pit-title"]').textContent).toBe(
        "Pit 1 | A / 1",
      );
      expect(
        modal.querySelector('[data-test="pit-navigation-announcement"]')
          .textContent,
      ).toBe("Pit pit-1, Pit 1, row A, position 1.");
      expect(onPitNavigate).toHaveBeenLastCalledWith(pits[0], 0);
    });

    it("skips pits that are not visible on the map", () => {
      initialize();
      modal.open(0);

      modal.querySelector('[data-test="next-pit"]').click();

      expect(modal.querySelector('[data-test="pit-title"]').textContent).toBe(
        "Pit 3 | B / 3",
      );
      expect(onPitNavigate).toHaveBeenCalledWith(pits[2], 2);
    });

    it("disables previous and next pit buttons at their respective boundaries", () => {
      initialize();
      modal.open(0);

      expect(modal.querySelector('[data-test="previous-pit"]').disabled).toBe(
        true,
      );
      expect(modal.querySelector('[data-test="next-pit"]').disabled).toBe(
        false,
      );

      modal.open(2);

      expect(modal.querySelector('[data-test="previous-pit"]').disabled).toBe(
        false,
      );
      expect(modal.querySelector('[data-test="next-pit"]').disabled).toBe(true);
    });

    it("navigates between pits with the left and right arrow keys", () => {
      initialize();
      modal.open(0);

      document.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowRight",
          bubbles: true,
          cancelable: true,
        }),
      );
      expect(modal.querySelector('[data-test="pit-title"]').textContent).toBe(
        "Pit 3 | B / 3",
      );

      document.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowLeft",
          bubbles: true,
          cancelable: true,
        }),
      );
      expect(modal.querySelector('[data-test="pit-title"]').textContent).toBe(
        "Pit 1 | A / 1",
      );
    });

    it("does not navigate beyond the first or last visible pit", () => {
      initialize();
      modal.open(0);

      document.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowLeft",
          bubbles: true,
          cancelable: true,
        }),
      );
      expect(modal.querySelector('[data-test="pit-title"]').textContent).toBe(
        "Pit 1 | A / 1",
      );

      modal.open(2);
      document.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowRight",
          bubbles: true,
          cancelable: true,
        }),
      );
      expect(modal.querySelector('[data-test="pit-title"]').textContent).toBe(
        "Pit 3 | B / 3",
      );
    });

    it("does not call the navigation callback when navigation cannot change pits", () => {
      initialize();
      modal.open(0);

      modal.querySelector('[data-test="previous-pit"]').click();
      expect(onPitNavigate).not.toHaveBeenCalled();
    });
  });

  describe("photo viewer integration", () => {
    it("forwards Shift+Arrow keys to photo navigation", () => {
      initialize();
      modal.open(0);

      document.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowLeft",
          shiftKey: true,
          bubbles: true,
          cancelable: true,
        }),
      );
      expect(modal.querySelector('[data-test="photo-count"]').textContent).toBe(
        "Photo 1 of 2",
      );

      document.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowRight",
          shiftKey: true,
          bubbles: true,
          cancelable: true,
        }),
      );
      expect(modal.querySelector('[data-test="photo-count"]').textContent).toBe(
        "Photo 2 of 2",
      );
    });

    it("updates the photo viewer when navigating to another pit", () => {
      initialize();
      modal.open(0);

      modal.querySelector('[data-test="next-pit"]').click();

      expect(modal.querySelector('[data-test="photo-count"]').textContent).toBe(
        "Photo 1 of 1",
      );
      expect(
        modal.querySelector('[data-test="pit-photo"]').getAttribute("src"),
      ).toContain("pit-3_20240301.jpg");
      expect(modal.querySelector('[data-test="photo-controls"]').hidden).toBe(
        true,
      );
    });
  });

  describe("lifecycle and cleanup", () => {
    it("removes listeners and restores background state when destroyed", () => {
      initialize();
      modal.open(0);

      const closeButton = modal.querySelector('[data-test="modal-close"]');
      modal.destroy();
      closeButton.click();

      expect(onClose).not.toHaveBeenCalled();
      expect(background.inert).toBe(false);
      expect(modal.classList.contains("pe-is-open")).toBe(false);
      expect(modal.getAttribute("aria-hidden")).toBe("true");
    });

    it("is safe to destroy more than once", () => {
      initialize();
      modal.open(0);

      expect(() => {
        modal.destroy();
        modal.destroy();
      }).not.toThrow();

      expect(background.inert).toBe(false);
    });

    it("resets an open modal and replaces event handlers when initialized again", () => {
      const firstOnClose = vi.fn();
      const secondOnClose = vi.fn();

      initialize({ onClose: firstOnClose });
      modal.open(0);

      const dialog = modal.querySelector('[data-test="pit-dialog"]');
      const photoViewer = modal.querySelector("photo-viewer");

      initialize({ onClose: secondOnClose });

      expect(modal.querySelector('[data-test="pit-dialog"]')).toBe(dialog);
      expect(modal.querySelector("photo-viewer")).toBe(photoViewer);
      expect(modal.isOpen).toBe(false);
      expect(modal.classList.contains("pe-is-open")).toBe(false);
      expect(modal.getAttribute("aria-hidden")).toBe("true");
      expect(background.inert).toBe(false);

      modal.open(0);
      modal.handleClose();

      expect(firstOnClose).not.toHaveBeenCalled();
      expect(secondOnClose).toHaveBeenCalledOnce();
      expect(background.inert).toBe(false);
    });

    it("removes interaction listeners when disconnected", () => {
      initialize();
      modal.open(0);

      const closeButton = modal.querySelector('[data-test="modal-close"]');
      modal.remove();
      closeButton.click();

      expect(onClose).not.toHaveBeenCalled();
      expect(background.inert).toBe(false);
      expect(modal.getAttribute("aria-hidden")).toBe("true");
    });

    it("requires explicit initialization after reconnection", () => {
      initialize();
      modal.remove();
      document.body.append(modal);

      modal.open(0);

      expect(modal.classList.contains("pe-is-open")).toBe(false);
      expect(onClose).not.toHaveBeenCalled();

      initialize();
      modal.open(0);

      expect(modal.classList.contains("pe-is-open")).toBe(true);
    });

    it("initializes a fresh lifecycle after disconnecting and reconnecting", () => {
      const firstOnClose = vi.fn();
      const secondOnClose = vi.fn();

      initialize({ onClose: firstOnClose });
      modal.open(0);
      modal.remove();

      expect(background.inert).toBe(false);

      document.body.append(modal);
      initialize({ onClose: secondOnClose });
      modal.open(0);
      modal.handleClose();

      expect(firstOnClose).not.toHaveBeenCalled();
      expect(secondOnClose).toHaveBeenCalledOnce();
      expect(modal.getAttribute("aria-hidden")).toBe("true");
    });
  });
  it("rejects a second pit modal in the document", () => {
    const duplicate = document.createElement("pit-modal");
    duplicate.mount = () => {};
    document.body.append(duplicate);

    expect(() => modal.mount()).toThrow(
      "Only one <pit-modal> may exist in the DOM.",
    );
    expect(() => initialize()).toThrow(
      "Only one <pit-modal> may exist in the DOM.",
    );
  });

  it("rolls back the photo viewer when modal initialization fails later", () => {
    const photoViewer = modal.querySelector("photo-viewer");
    vi.spyOn(modal, "addModalEventListeners").mockImplementationOnce(() => {
      throw new Error("Modal listener registration failed.");
    });

    expect(() => initialize()).toThrow("Modal listener registration failed.");

    expect(modal.eventListenerController).toBeNull();
    expect(modal.pitNavigation).toBeNull();
    expect(modal.options.root).toBeNull();
    expect(photoViewer.eventListenerController).toBeNull();
    expect(photoViewer.options.getCurrentPit).toBeNull();
    expect(background.inert).toBe(false);

    initialize();
    modal.open(0);

    expect(modal.eventListenerController.signal.aborted).toBe(false);
    expect(photoViewer.eventListenerController.signal.aborted).toBe(false);
    expect(modal.isOpen).toBe(true);
  });
});
