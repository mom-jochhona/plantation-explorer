import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resolvePitModalConfig } from "../../lib/components/pit-modal/pit-modal.js";
import "../../lib/components/pit-modal/pit-modal.js";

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
  let navigateTo;
  let resetUrl;

  function initialize(options = {}) {
    return modal.initialize({
      root: document,
      pits,
      backgroundElements: [background],
      resetUrl,
      navigateTo,
      onClose,
      onPitNavigate,
      ...options,
    });
  }

  function element(testId) {
    return modal.querySelector(`[data-test="${testId}"], #${testId}`);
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
    navigateTo = vi.fn();
    resetUrl = (path) => new URL(path, window.location.href);
  });

  afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
  });

  describe("mounting and initialization", () => {
    it("creates its dialog UI when connected", () => {
      expect(modal.id).toBe("pit-modal");
      expect(modal.getAttribute("data-test")).toBe("pit-modal");
      expect(modal.classList.contains("modal-overlay")).toBe(true);
      expect(modal.getAttribute("aria-hidden")).toBe("true");
      expect(
        modal.querySelector('[role="dialog"]').getAttribute("aria-modal"),
      ).toBe("true");
      expect(
        modal.querySelector('[role="dialog"]').getAttribute("aria-labelledby"),
      ).toBe("pit-title");
      expect(element("pit-title")).not.toBeNull();
      expect(element("modal-close")).not.toBeNull();
      expect(element("previous-pit")).not.toBeNull();
      expect(element("next-pit")).not.toBeNull();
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

    it("requires a pits array and navigation callbacks", () => {
      // initialize() supplies root: document; these options only override
      // the specific fields being validated below.
      expect(() => initialize({ pits: null })).toThrow(
        "Pit modal initialization requires a pits array.",
      );
      expect(() => initialize({ resetUrl: null })).toThrow(
        "Pit modal initialization requires resetUrl and navigateTo functions.",
      );
      expect(() => initialize({ backgroundElements: {} })).toThrow(
        "Pit modal backgroundElements must be an array.",
      );
    });

    it("rebuilds its template when unrelated child content is present", () => {
      modal.innerHTML = "<section></section>";

      modal.mount();

      expect(modal.querySelector('#pit-dialog[role="dialog"]')).not.toBeNull();
      expect(element("modal-close")).not.toBeNull();
    });

    it("rejects a dialog whose required internal elements are missing", () => {
      modal.innerHTML = '<section id="pit-dialog" role="dialog"></section>';

      expect(() => initialize()).toThrow(
        "Pit modal is missing required elements:",
      );
    });
  });

  describe("configuration", () => {
    it("uses the default configuration", () => {
      const config = resolvePitModalConfig();

      expect(config).toMatchObject({
        emptyPitLabel: "Empty",
        closeLabel: "Close",
        previousPitLabel: "Previous pit",
        nextPitLabel: "Next pit",
        previousPhotoLabel: "Previous photograph",
        nextPhotoLabel: "Next photograph",
      });
      expect(config.imageBaseUrl).toBe("");
      expect("purposeSearchParam" in config).toBe(false);
    });

    it("applies configured labels and image base URL", () => {
      initialize({
        config: {
          imageBaseUrl: "/configured/",
          closeLabel: "Dismiss",
          previousPitLabel: "Earlier pit",
          nextPitLabel: "Later pit",
          previousPhotoLabel: "Earlier photo",
          nextPhotoLabel: "Later photo",
          loadingPhotoMessage: "Loading image",
          noPhotosMessage: "No images",
          photoLoadErrorMessage: "Image unavailable",
        },
      });

      expect(element("modal-close").getAttribute("aria-label")).toBe("Dismiss");
      expect(element("previous-pit").textContent).toContain("Earlier pit");
      expect(element("next-pit").textContent).toContain("Later pit");
      expect(element("previous-photo").getAttribute("aria-label")).toBe(
        "Earlier photo",
      );
      expect(element("next-photo").getAttribute("aria-label")).toBe(
        "Later photo",
      );
      expect(element("photo-loader").textContent).toBe("Loading image");

      modal.open(0);
      expect(element("pit-photo").getAttribute("src")).toContain(
        "/configured/pit-1_20240201.jpg",
      );
    });

    it("rejects invalid configuration values", () => {
      expect(() => resolvePitModalConfig(null)).toThrow(TypeError);
      expect(() => resolvePitModalConfig([])).toThrow(TypeError);
      expect(() => resolvePitModalConfig({ closeLabel: 1 })).toThrow(TypeError);
      expect(() => resolvePitModalConfig({ imageBaseUrl: 1 })).toThrow(
        'Pit modal config "imageBaseUrl" must be a string.',
      );
      expect(() => resolvePitModalConfig({ closeLabel: " " })).toThrow(
        'Pit modal config "closeLabel" must be a non-empty string.',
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
          isOpen: modal.classList.contains("is-open"),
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
      expect(modal.classList.contains("is-open")).toBe(true);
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
      element("next-pit").click();

      document.removeEventListener("pit-modal:before-show", onBeforeShow);

      expect(onBeforeShow).toHaveBeenCalledOnce();
      expect(element("pit-title").textContent).toBe("Pit 3 | B / 3");
      expect(document.activeElement).toBe(element("modal-close"));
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
      expect(modal.classList.contains("is-open")).toBe(false);

      modal.open(pits.length);
      expect(modal.classList.contains("is-open")).toBe(false);
    });

    it("makes the configured background elements inert and focuses close", () => {
      initialize();
      element("next-pit").focus();

      modal.open(0);

      expect(background.inert).toBe(true);
      expect(document.activeElement).toBe(element("modal-close"));
      expect(modal.getAttribute("aria-hidden")).toBe("false");
    });

    it("closes from the close button and notifies the consumer", () => {
      initialize();
      modal.open(0);

      element("modal-close").click();

      expect(modal.classList.contains("is-open")).toBe(false);
      expect(modal.getAttribute("aria-hidden")).toBe("true");
      expect(background.inert).toBe(false);
      expect(onClose).toHaveBeenCalledOnce();
    });

    it("closes when the overlay itself is clicked", () => {
      initialize();
      modal.open(0);

      modal.dispatchEvent(new MouseEvent("click", { bubbles: true }));

      expect(modal.classList.contains("is-open")).toBe(false);
      expect(onClose).toHaveBeenCalledOnce();
    });

    it("does not close when a click originates inside the dialog", () => {
      initialize();
      modal.open(0);

      element("pit-title").click();

      expect(modal.classList.contains("is-open")).toBe(true);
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

      expect(modal.classList.contains("is-open")).toBe(false);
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

      expect(modal.classList.contains("is-open")).toBe(false);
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
        element("modal-close"),
        element("previous-pit"),
        element("next-pit"),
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
        element("modal-close"),
        element("previous-pit"),
        element("next-pit"),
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

      expect(element("pit-title").textContent).toBe("Pit 1 | A / 1");
    });

    it("uses the configured empty label when the pit has no common name", () => {
      initialize({
        pits: [
          {
            id: "unnamed",
            name: {},
            location: { section: "C", position: "4" },
            photos: [],
          },
        ],
        config: { emptyPitLabel: "Unnamed pit" },
      });
      modal.open(0);

      expect(element("pit-title").textContent).toBe("Unnamed pit | C / 4");
    });

    it("renders purpose links with their purpose query parameter", () => {
      initialize();
      modal.open(0);

      const links = modal.querySelectorAll('[data-test="pit-purpose-link"]');

      expect(links).toHaveLength(2);
      expect(links[0].textContent).toBe("Shade");
      expect(links[0].dataset.purpose).toBe("Shade");
      expect(new URL(links[0].href).searchParams.get("purpose")).toBe("Shade");
      expect(links[1].textContent).toBe("Timber");
    });

    it("closes and navigates when a purpose link is clicked", () => {
      initialize();
      modal.open(0);

      element("pit-purposes").querySelector("a").click();

      expect(modal.classList.contains("is-open")).toBe(false);
      expect(onClose).not.toHaveBeenCalled();
      expect(navigateTo).toHaveBeenCalledWith("/", { purpose: "Shade" });
    });

    it("hides the purpose list when the selected pit has no purposes", () => {
      initialize();
      modal.open(2);

      expect(element("pit-purposes").hidden).toBe(true);
      expect(element("pit-purposes").children).toHaveLength(0);
    });

    it("navigates to the next and previous visible pits using the buttons", () => {
      initialize();
      modal.open(0);

      element("next-pit").click();
      expect(element("pit-title").textContent).toBe("Pit 3 | B / 3");
      expect(onPitNavigate).toHaveBeenCalledWith(pits[2], 2);

      element("previous-pit").click();
      expect(element("pit-title").textContent).toBe("Pit 1 | A / 1");
      expect(onPitNavigate).toHaveBeenLastCalledWith(pits[0], 0);
    });

    it("skips pits that are not visible on the map", () => {
      initialize();
      modal.open(0);

      element("next-pit").click();

      expect(element("pit-title").textContent).toBe("Pit 3 | B / 3");
      expect(onPitNavigate).toHaveBeenCalledWith(pits[2], 2);
    });

    it("disables previous and next pit buttons at their respective boundaries", () => {
      initialize();
      modal.open(0);

      expect(element("previous-pit").disabled).toBe(true);
      expect(element("next-pit").disabled).toBe(false);

      modal.open(2);

      expect(element("previous-pit").disabled).toBe(false);
      expect(element("next-pit").disabled).toBe(true);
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
      expect(element("pit-title").textContent).toBe("Pit 3 | B / 3");

      document.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowLeft",
          bubbles: true,
          cancelable: true,
        }),
      );
      expect(element("pit-title").textContent).toBe("Pit 1 | A / 1");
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
      expect(element("pit-title").textContent).toBe("Pit 1 | A / 1");

      modal.open(2);
      document.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowRight",
          bubbles: true,
          cancelable: true,
        }),
      );
      expect(element("pit-title").textContent).toBe("Pit 3 | B / 3");
    });

    it("does not call the navigation callback when navigation cannot change pits", () => {
      initialize();
      modal.open(0);

      element("previous-pit").click();
      expect(onPitNavigate).not.toHaveBeenCalled();
    });
  });

  describe("photo viewer", () => {
    it("shows the most recent photo first and displays its metadata", () => {
      initialize();
      modal.open(0);

      expect(element("pit-photo").getAttribute("src")).toContain(
        "pit-1_20240201.jpg",
      );
      expect(element("pit-photo").alt).toBe(
        "Photograph of Pit 1, pit pit-1, image 2 of 2.",
      );
      expect(element("photo-count").textContent).toBe("Photo 2 of 2");
      expect(element("photo-date").textContent).toBe("Feb 01, 2024");
      expect(element("photo-age").textContent).toBe("1 month");
      expect(element("photo-loader").hidden).toBe(false);
      expect(element("photo-controls").hidden).toBe(false);
    });

    it("navigates to the previous and next photos with the controls", () => {
      initialize();
      modal.open(0);

      element("previous-photo").click();
      expect(element("photo-count").textContent).toBe("Photo 1 of 2");
      expect(element("pit-photo").getAttribute("src")).toContain(
        "pit-1_20240101.jpg",
      );

      element("next-photo").click();
      expect(element("photo-count").textContent).toBe("Photo 2 of 2");
    });

    it("wraps photo navigation at both ends", () => {
      initialize();
      modal.open(0);

      element("next-photo").click();
      expect(element("photo-count").textContent).toBe("Photo 1 of 2");

      element("previous-photo").click();
      expect(element("photo-count").textContent).toBe("Photo 2 of 2");
    });

    it("navigates photos with Shift+Arrow keys", () => {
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
      expect(element("photo-count").textContent).toBe("Photo 1 of 2");

      document.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowRight",
          shiftKey: true,
          bubbles: true,
          cancelable: true,
        }),
      );
      expect(element("photo-count").textContent).toBe("Photo 2 of 2");
    });

    it("disables photo navigation when only one photo is available", () => {
      initialize();
      modal.open(2);

      expect(element("previous-photo").disabled).toBe(true);
      expect(element("next-photo").disabled).toBe(true);
      expect(element("photo-controls").hidden).toBe(true);
      expect(element("photo-count").textContent).toBe("Photo 1 of 1");
    });

    it("shows the empty-photo message when the pit has no photos", () => {
      initialize();
      modal.open(2);
      modal.open(1);

      expect(element("no-photo-message").hidden).toBe(false);
      expect(element("no-photo-message").textContent).toBe(
        "No photographs are linked to this pit yet.",
      );
      expect(element("pit-photo").hasAttribute("src")).toBe(false);
      expect(element("photo-controls").hidden).toBe(true);
      expect(element("photo-count").hidden).toBe(true);
      expect(element("photo-loader").hidden).toBe(true);
    });

    it("uses configured messages for empty and failed photos", () => {
      initialize({
        config: {
          noPhotosMessage: "No images for this pit",
          photoLoadErrorMessage: "Unable to display image",
        },
      });
      modal.open(1);

      expect(element("no-photo-message").textContent).toBe(
        "No images for this pit",
      );

      modal.open(0);
      element("pit-photo").dispatchEvent(new Event("error"));

      expect(element("no-photo-message").textContent).toBe(
        "Unable to display image",
      );
      expect(element("no-photo-message").hidden).toBe(false);
      expect(element("pit-photo").hidden).toBe(true);
    });

    it("shows the image and hides the loader after the active image loads", () => {
      initialize();
      modal.open(0);
      const image = element("pit-photo");

      image.dispatchEvent(new Event("load"));

      expect(image.hidden).toBe(false);
      expect(element("photo-loader").hidden).toBe(true);
      expect(element("no-photo-message").hidden).toBe(true);
    });

    it("ignores load and error events from an image that is no longer active", () => {
      initialize();
      modal.open(0);
      const image = element("pit-photo");

      image.src = "/stale-image.jpg";
      image.dispatchEvent(new Event("error"));

      expect(element("no-photo-message").hidden).toBe(true);
      expect(element("photo-loader").hidden).toBe(false);
    });

    it("updates the photo viewer when navigating to another pit", () => {
      initialize();
      modal.open(0);

      element("next-pit").click();

      expect(element("photo-count").textContent).toBe("Photo 1 of 1");
      expect(element("pit-photo").getAttribute("src")).toContain(
        "pit-3_20240301.jpg",
      );
      expect(element("photo-controls").hidden).toBe(true);
    });
  });

  describe("lifecycle and cleanup", () => {
    it("removes listeners and restores background state when destroyed", () => {
      initialize();
      modal.open(0);

      const closeButton = element("modal-close");
      modal.destroy();
      closeButton.click();

      expect(onClose).not.toHaveBeenCalled();
      expect(background.inert).toBe(false);
      expect(modal.classList.contains("is-open")).toBe(false);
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

    it("replaces event handlers when initialized again", () => {
      const firstOnClose = vi.fn();
      const secondOnClose = vi.fn();

      initialize({ onClose: firstOnClose });
      initialize({ onClose: secondOnClose });
      modal.open(0);
      modal.handleClose();

      expect(firstOnClose).not.toHaveBeenCalled();
      expect(secondOnClose).toHaveBeenCalledOnce();
    });

    it("removes interaction listeners when disconnected", () => {
      initialize();
      modal.open(0);

      const closeButton = element("modal-close");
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

      expect(modal.classList.contains("is-open")).toBe(false);
      expect(onClose).not.toHaveBeenCalled();

      initialize();
      modal.open(0);

      expect(modal.classList.contains("is-open")).toBe(true);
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
});
