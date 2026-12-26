import { createPitNavigation } from "./navigation.js";
import { getInternalNavigationUrl } from "../../utils/internal-navigation.js";
import { createPhotoViewer } from "./photo-viewer.js";
import { getPitLocation, setVisible } from "../../utils/utils.js";
import { SEARCH_PARAM_NAMES } from "../../constants/search-params.js";

export const DEFAULT_PIT_MODAL_CONFIG = Object.freeze({
  emptyPitLabel: "Empty",
  closeLabel: "Close",
  previousPitLabel: "Previous pit",
  nextPitLabel: "Next pit",
  previousPhotoLabel: "Previous photograph",
  nextPhotoLabel: "Next photograph",
  loadingPhotoMessage: "Loading photograph…",
  noPhotosMessage: "No photographs are linked to this pit yet.",
  photoLoadErrorMessage:
    "This photograph could not be loaded. Check your connection and try again.",
});

export function resolvePitModalConfig(config = {}) {
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    throw new TypeError("Pit modal config must be an object.");
  }

  const resolved = {
    ...DEFAULT_PIT_MODAL_CONFIG,
    ...config,
    imageBaseUrl: config.imageBaseUrl ?? "",
  };

  for (const [key, value] of Object.entries(resolved)) {
    if (typeof value !== "string") {
      throw new TypeError(`Pit modal config "${key}" must be a string.`);
    }
  }

  const requiredTextOptions = [
    "emptyPitLabel",
    "closeLabel",
    "previousPitLabel",
    "nextPitLabel",
    "previousPhotoLabel",
    "nextPhotoLabel",
    "loadingPhotoMessage",
    "noPhotosMessage",
    "photoLoadErrorMessage",
  ];

  for (const key of requiredTextOptions) {
    if (!resolved[key].trim()) {
      throw new TypeError(
        `Pit modal config "${key}" must be a non-empty string.`,
      );
    }
  }

  return resolved;
}

const template = `
  <section
    id="pit-dialog"
    data-test="pit-dialog"
    class="modal-dialog relative flex flex-col min-h-0 overflow-hidden"
    role="dialog"
    aria-modal="true"
    aria-labelledby="pit-title"
    tabindex="-1"
  >
    <!-- Header -->
    <header class="modal-header flex flex-none items-center justify-between">
      <div class="modal-heading min-w-0">
        <h2 id="pit-title"
      data-test="pit-title" class="modal-title text-xl font-bold">Pit details</h2>
      </div>

      <button
        id="close-modal"
        data-test="modal-close"
        class="modal-close flex-none grid place-items-center text-xl"
        type="button"
        aria-label="Close"
      >
        ×
      </button>
    </header>

    <!-- Main photograph -->
    <main id="pit-carousel" class="photo-stage flex-1 w-full min-w-0 min-h-0 overflow-hidden">
      <div id="pit-photo-area" class="photo-area relative w-full h-full min-w-0 min-h-0">
        <div id="pit-photo-frame" class="photo-frame relative flex items-center justify-center w-full h-full min-w-0 min-h-0 overflow-hidden">
          <div id="pit-purposes" class="pit-purposes flex flex-wrap items-center gap-2 text-sm" hidden></div>
          <img id="pit-photo"
            data-test="pit-photo"
            class="photo-image block w-full h-full" alt="" hidden />

          <div
            id="photo-loader"
            data-test="photo-loader"
            class="photo-loader absolute inset-0 grid place-items-center text-xl"
            hidden
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            Loading photograph…
          </div>

          <!-- Previous/next photograph -->
          <div id="photo-controls" class="photo-controls absolute inset-0 flex items-center justify-between pointer-events-none" hidden>
            <button
              id="previous-photo"
              data-test="previous-photo"
              type="button"
              aria-label="Previous photograph"
            >
              ‹
            </button>

            <button id="next-photo"
              data-test="next-photo"
              type="button" aria-label="Next photograph">
              ›
            </button>
          </div>

          <!-- Photograph metadata -->
          <div id="photo-date-block" class="photo-date-block absolute flex flex-col gap-1 text-sm font-bold pointer-events-none" hidden>
            <span id="photo-date" class="photo-date rounded-sm"></span>
            <span id="photo-age" class="photo-age rounded-sm font-bold" hidden></span>
          </div>
          <span
            id="photo-count"
            data-test="photo-count"
            class="photo-count absolute text-sm rounded-sm pointer-events-none"
            hidden
            role="status"
            aria-live="polite"
            aria-atomic="true"
          ></span>

          <p
            id="no-photo-message"
            data-test="no-photo-message"
            class="no-photo-message absolute inset-0 grid place-items-center"
            hidden
            aria-live="polite"
          >
            No photographs are linked to this pit yet.
          </p>
        </div>
      </div>
    </main>

    <!-- Previous/next pit -->
    <footer class="pit-footer flex flex-none items-center">
      <button id="previous-pit-button"
        data-test="previous-pit"
        class="flex flex-1 items-center justify-between gap-3 text-sm font-bold" type="button">
        <span class="text-xl" aria-hidden="true">‹</span>
        <span>Previous pit</span>
      </button>

      <div class="footer-divider"></div>

      <button id="next-pit-button"
        data-test="next-pit"
        class="flex flex-1 items-center justify-between gap-3 text-sm font-bold" type="button">
        <span>Next pit</span>
        <span class="text-xl" aria-hidden="true">›</span>
      </button>
    </footer>
  </section>
`;

export class PitModal extends (globalThis.HTMLElement ?? class {}) {
  options = {
    root: null,
    pits: [],
    onPitNavigate: null,
    onClose: null,
    resetUrl: null,
    navigateTo: null,
    backgroundElements: null,
    config: {},
  };
  documentRef = null;
  windowRef = null;
  elements = null;
  pitNavigation = null;
  photoViewer = null;
  modalBackgroundElements = [];
  originalInertStates = new Map();
  eventListenerController = null;
  isOpen = false;
  previouslyFocusedElement = null;
  focusReturnTarget = null;
  focusReturnAnimationFrameId = null;

  focusableSelector = [
    "a[href]",
    "button:not([disabled])",
    '[tabindex]:not([tabindex="-1"])',
  ].join(",");

  connectedCallback() {
    this.mount();
  }

  mount() {
    this.id = "pit-modal";
    this.setAttribute("data-test", "pit-modal");
    this.classList.add("modal-overlay");
    this.setAttribute("aria-hidden", "true");

    if (!this.querySelector(':scope > #pit-dialog[role="dialog"]')) {
      this.innerHTML = template;
    }
  }

  getModalElements() {
    const selectors = {
      title: "#pit-title",
      purposes: "#pit-purposes",
      closeButton: "#close-modal",
      previousPitButton: "#previous-pit-button",
      nextPitButton: "#next-pit-button",
      image: "#pit-photo",
      loader: "#photo-loader",
      photoControls: "#photo-controls",
      previousPhotoButton: "#previous-photo",
      nextPhotoButton: "#next-photo",
      photoCount: "#photo-count",
      photoDateBlock: "#photo-date-block",
      photoDate: "#photo-date",
      photoAge: "#photo-age",
      noPhotoMessage: "#no-photo-message",
    };
    const elements = Object.fromEntries(
      Object.entries(selectors).map(([name, selector]) => [
        name,
        this.querySelector(selector),
      ]),
    );
    const missingElements = Object.entries(elements)
      .filter(([, element]) => !element)
      .map(([name]) => name);

    if (missingElements.length) {
      throw new Error(
        `Pit modal is missing required elements: ${missingElements.join(", ")}.`,
      );
    }

    return elements;
  }

  disconnectedCallback() {
    this.destroy();
  }

  validateInitializationContext(root) {
    if (!this.isConnected) {
      throw new Error("Pit modal must be connected before initialization.");
    }

    if (!root?.querySelector) {
      throw new TypeError(
        "Pit modal initialization requires a document or element root.",
      );
    }
  }

  validateOptions({ pits, resetUrl, navigateTo, backgroundElements }) {
    if (!Array.isArray(pits)) {
      throw new TypeError("Pit modal initialization requires a pits array.");
    }

    if (typeof resetUrl !== "function" || typeof navigateTo !== "function") {
      throw new TypeError(
        "Pit modal initialization requires resetUrl and navigateTo functions.",
      );
    }

    if (
      backgroundElements !== undefined &&
      !Array.isArray(backgroundElements)
    ) {
      throw new TypeError("Pit modal backgroundElements must be an array.");
    }
  }

  initialize({
    root,
    pits,
    onPitNavigate,
    onClose,
    resetUrl,
    navigateTo,
    backgroundElements,
    config = {},
  } = {}) {
    this.validateInitializationContext(root);
    this.validateOptions({
      pits,
      resetUrl,
      navigateTo,
      backgroundElements,
    });

    const resolvedConfig = resolvePitModalConfig(config);

    this.destroy();
    this.mount();

    this.options = {
      root,
      pits,
      onPitNavigate,
      onClose,
      resetUrl,
      navigateTo,
      backgroundElements,
      config: resolvedConfig,
    };
    this.documentRef = root.nodeType === 9 ? root : root.ownerDocument;
    this.windowRef = this.documentRef.defaultView;
    this.elements = this.getModalElements();
    this.modalBackgroundElements =
      this.options.backgroundElements ??
      [...(this.options.root.body ?? this.options.root).children].filter(
        (element) => element !== this,
      );
    this.originalInertStates = new Map(
      this.modalBackgroundElements.map((element) => [element, element.inert]),
    );
    this.eventListenerController = new AbortController();

    this.configureLabels();
    this.pitNavigation = createPitNavigation({
      pits: this.options.pits,
      onChange: this.updatePitDetails,
    });
    this.photoViewer = createPhotoViewer({
      documentRef: this.documentRef,
      elements: this.elements,
      getCurrentPit: () => this.pitNavigation.getCurrentPit(),
      imageBaseUrl: this.options.config.imageBaseUrl,
      messages: this.options.config,
    });

    this.addModalEventListeners();

    return this;
  }

  configureLabels() {
    const { elements } = this;
    const { config } = this.options;
    elements.closeButton.setAttribute("aria-label", config.closeLabel);
    elements.previousPitButton.querySelector("span:last-child").textContent =
      config.previousPitLabel;
    elements.nextPitButton.querySelector("span:first-child").textContent =
      config.nextPitLabel;
    elements.previousPhotoButton.setAttribute(
      "aria-label",
      config.previousPhotoLabel,
    );
    elements.nextPhotoButton.setAttribute("aria-label", config.nextPhotoLabel);
    elements.loader.textContent = config.loadingPhotoMessage;
  }

  addManagedEventListener(target, type, handler, options = {}) {
    target.addEventListener(type, handler.bind(this), {
      ...options,
      signal: this.eventListenerController.signal,
    });
  }

  addModalEventListeners() {
    this.photoViewer.initialize(this.eventListenerController.signal);

    this.addManagedEventListener(
      this.elements.closeButton,
      "click",
      this.handleClose,
    );
    this.addManagedEventListener(
      this.elements.previousPitButton,
      "click",
      this.previousPit,
    );
    this.addManagedEventListener(
      this.elements.nextPitButton,
      "click",
      this.nextPit,
    );
    this.addManagedEventListener(this, "click", this.handleModalClick);
    this.addManagedEventListener(
      this.options.root,
      "keydown",
      this.handleKeydown,
    );
  }

  updatePitDetails = (pit) => {
    const { elements, documentRef, windowRef } = this;
    const { config } = this.options;
    elements.title.textContent = `${pit.name?.common ?? config.emptyPitLabel} | ${getPitLocation(pit)}`;

    const purposes = Array.isArray(pit.purposes) ? pit.purposes : [];
    elements.purposes.replaceChildren(
      ...purposes.map((purpose) => {
        const label = documentRef.createElement("a");
        const href = this.options.resetUrl(windowRef.location.pathname);

        href.searchParams.set(SEARCH_PARAM_NAMES.PURPOSE, purpose);
        label.classList.add("pit-purpose", "rounded-sm");
        label.setAttribute("data-router-link", "");
        label.setAttribute("data-test", "pit-purpose-link");
        label.setAttribute("href", href.href);
        label.setAttribute("data-purpose", purpose);
        label.textContent = purpose;
        return label;
      }),
    );
    setVisible(elements.purposes, purposes.length > 0);

    elements.previousPitButton.disabled = !this.pitNavigation.canGoPrevious();
    elements.nextPitButton.disabled = !this.pitNavigation.canGoNext();
    this.photoViewer.showPhoto((pit.photos || []).length - 1);
  };

  navigatePit(direction) {
    const changed =
      direction < 0 ? this.pitNavigation.previous() : this.pitNavigation.next();

    if (changed) {
      this.options.onPitNavigate?.(
        this.pitNavigation.getCurrentPit(),
        this.pitNavigation.getIndex(),
      );
    }
  }

  previousPit() {
    this.navigatePit(-1);
  }

  nextPit() {
    this.navigatePit(1);
  }

  open(index) {
    if (!this.eventListenerController || !this.pitNavigation.setIndex(index)) {
      return;
    }

    if (this.isOpen) return;

    this.dispatchEvent(
      new this.windowRef.CustomEvent("pit-modal:before-show", {
        bubbles: true,
      }),
    );

    this.previouslyFocusedElement = this.documentRef.activeElement;
    this.modalBackgroundElements.forEach((element) => {
      element.inert = true;
    });
    this.classList.add("is-open");
    this.setAttribute("aria-hidden", "false");
    this.isOpen = true;
    this.elements.closeButton.focus();
  }

  restoreFocus() {
    if (!this.focusReturnTarget || this.isOpen) return;

    const { element, pitIndex } = this.focusReturnTarget;
    this.focusReturnTarget = null;

    if (
      element &&
      element !== this.documentRef.body &&
      element.isConnected &&
      !element.closest("[inert]")
    ) {
      element.focus();
      return;
    }

    this.options.root
      .querySelector(`.pit-marker[data-index="${pitIndex}"]`)
      ?.focus();
  }

  scheduleFocusRestoration() {
    this.focusReturnAnimationFrameId = this.windowRef.requestAnimationFrame(
      () => {
        this.focusReturnAnimationFrameId = null;
        this.restoreFocus();
      },
    );
  }

  close() {
    if (!this.eventListenerController || !this.isOpen) return;

    this.classList.remove("is-open");
    this.setAttribute("aria-hidden", "true");
    this.isOpen = false;
    this.modalBackgroundElements.forEach((element) => {
      element.inert = this.originalInertStates.get(element);
    });

    this.focusReturnTarget = {
      element: this.previouslyFocusedElement,
      pitIndex: this.pitNavigation.getIndex(),
    };
    this.previouslyFocusedElement = null;
  }

  handleClose() {
    if (!this.eventListenerController || !this.isOpen) return;

    this.close();

    // The app returns true when it starts history.back(). In that case,
    // wait for popstate to rerender the map before restoring marker focus.
    const waitingForHistory = this.options.onClose?.() === true;

    if (!waitingForHistory) {
      this.scheduleFocusRestoration();
    }
  }

  handlePurposeLinkClick(event, url) {
    event.preventDefault();
    this.close();

    const destination = this.options.resetUrl(url.pathname);
    destination.search = url.search;
    this.options.navigateTo(
      destination.pathname,
      Object.fromEntries(destination.searchParams),
    );

    this.scheduleFocusRestoration();
  }

  handleModalClick(event) {
    if (event.target === this) {
      this.handleClose();
      return;
    }

    const url = getInternalNavigationUrl(event, {
      root: this,
      location: this.windowRef.location,
    });

    if (!url) return;

    this.handlePurposeLinkClick(event, url);
  }

  handleKeydown(event) {
    if (!this.isOpen) return;

    if (event.key === "Tab") {
      const focusable = [
        ...this.querySelectorAll(this.focusableSelector),
      ].filter(
        (element) => !element.hidden && element.getClientRects().length > 0,
      );

      if (!focusable.length) {
        event.preventDefault();
        this.elements.closeButton.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (
        event.shiftKey &&
        (this.documentRef.activeElement === first ||
          !this.contains(this.documentRef.activeElement))
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (this.documentRef.activeElement === last ||
          !this.contains(this.documentRef.activeElement))
      ) {
        event.preventDefault();
        first.focus();
      }
    } else if (event.key === "Escape") {
      this.handleClose();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      event.shiftKey ? this.photoViewer.navigate(-1) : this.previousPit();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      event.shiftKey ? this.photoViewer.navigate(1) : this.nextPit();
    }
  }

  destroy() {
    if (this.focusReturnAnimationFrameId !== null && this.windowRef) {
      this.windowRef.cancelAnimationFrame(this.focusReturnAnimationFrameId);
    }
    this.focusReturnAnimationFrameId = null;

    this.eventListenerController?.abort();
    this.photoViewer?.destroy();

    if (this.isOpen) {
      this.classList.remove("is-open");
      this.setAttribute("aria-hidden", "true");
      this.modalBackgroundElements.forEach((element) => {
        element.inert = this.originalInertStates.get(element);
      });
    }

    this.options = {
      root: null,
      pits: [],
      onPitNavigate: null,
      onClose: null,
      resetUrl: null,
      navigateTo: null,
      backgroundElements: null,
      config: {},
    };
    this.documentRef = null;
    this.windowRef = null;
    this.elements = null;
    this.pitNavigation = null;
    this.photoViewer = null;
    this.modalBackgroundElements = [];
    this.originalInertStates = new Map();
    this.eventListenerController = null;
    this.isOpen = false;
    this.previouslyFocusedElement = null;
    this.focusReturnTarget = null;
  }
}

if (globalThis.customElements && !customElements.get("pit-modal")) {
  customElements.define("pit-modal", PitModal);
}
