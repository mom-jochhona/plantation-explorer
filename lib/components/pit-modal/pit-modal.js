import { createPitNavigation } from "./navigation.js";
import "../photo-viewer/photo-viewer.js";
import { getPitLocation, setVisible } from "../../utils/utils.js";

// Usage:
// <pit-modal
//   title-label="Pit details"
//   empty-pit-label="Empty"
//   close-label="Close"
//   previous-pit-label="Previous pit"
//   next-pit-label="Next pit"
//   previous-photo-label="Previous photograph"
//   next-photo-label="Next photograph"
//   loading-photo-message="Loading photograph…"
//   no-photos-message="No photographs are linked to this pit yet."
//   photo-load-error-message="This photograph could not be loaded."
//   photo-alt-template="Photograph of {pitName}, pit {pitId}, image {photoNumber} of {photoCount}."
//   photo-count-template="Photo {photoNumber} of {photoCount}"
// ></pit-modal>

const defaultLabels = {
  titleLabel: "Pit details",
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
  photoAltTemplate:
    "Photograph of {pitName}, pit {pitId}, image {photoNumber} of {photoCount}.",
  photoCountTemplate: "Photo {photoNumber} of {photoCount}",
};

const photoViewerLabelAttributes = {
  previousPhotoLabel: "previous-photo-label",
  nextPhotoLabel: "next-photo-label",
  loadingPhotoMessage: "loading-photo-message",
  noPhotosMessage: "no-photos-message",
  photoLoadErrorMessage: "photo-load-error-message",
  photoAltTemplate: "photo-alt-template",
  photoCountTemplate: "photo-count-template",
};

const template = `
  <section
    id="pe-pit-dialog"
    data-test="pit-dialog"
    class="pe-modal-dialog relative flex flex-col min-h-0 overflow-hidden"
    role="dialog"
    aria-modal="true"
    aria-labelledby="pe-pit-title"
    tabindex="-1"
  >
    <header class="pe-modal-header flex flex-none items-center justify-between">
      <div class="pe-modal-heading min-w-0">
        <h2
          id="pe-pit-title"
          data-test="pit-title"
          class="pe-modal-title text-xl font-bold"
        >Pit details</h2>
      </div>

      <button
        id="pe-modal-close"
        data-test="modal-close"
        class="pe-modal-close flex-none grid place-items-center text-xl text-white hover-bg-white-10"
        type="button"
        aria-label="Close"
      >
        ×
      </button>
    </header>

    <p
      id="pe-pit-navigation-announcement"
      data-test="pit-navigation-announcement"
      class="sr-only"
      aria-live="polite"
      aria-atomic="true"
    ></p>

    <main
      id="pe-pit-carousel"
      class="pe-photo-stage flex-1 w-full min-w-0 min-h-0 overflow-hidden"
    >
      <div
        id="pe-pit-photo-area"
        class="pe-photo-area relative w-full h-full min-w-0 min-h-0"
      >
        <div
          id="pe-pit-photo-frame"
          class="pe-photo-frame relative flex items-center justify-center w-full h-full min-w-0 min-h-0 overflow-hidden"
        >
          <div
            id="pe-modal-purposes"
            data-test="pit-purposes"
            class="pe-modal-purposes flex flex-wrap items-center gap-2 text-sm"
            hidden
          ></div>
          <photo-viewer></photo-viewer>
        </div>
      </div>
    </main>

    <footer class="pe-modal-footer flex flex-none items-center">
      <button
        id="pe-previous-pit-button"
        data-test="previous-pit"
        class="pe-modal-pit-navigation-button flex flex-1 items-center justify-between gap-3 rounded-md bg-transparent p-3 text-white text-left text-sm font-bold hover-bg-white-10"
        type="button"
      >
        <span class="text-xl" aria-hidden="true">‹</span>
        <span>Previous pit</span>
      </button>

      <div class="pe-modal-footer-divider"></div>

      <button
        id="pe-next-pit-button"
        data-test="next-pit"
        class="pe-modal-pit-navigation-button flex flex-1 items-center justify-between gap-3 rounded-md bg-transparent p-3 text-white text-right text-sm font-bold hover-bg-white-10"
        type="button"
      >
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
    getPurposeUrl: null,
    backgroundElements: null,
    config: {},
  };
  documentRef = null;
  windowRef = null;
  elements = null;
  labels = defaultLabels;
  pitNavigation = null;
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

  disconnectedCallback() {
    this.destroy();
  }

  assertSingleInstance() {
    if (this.ownerDocument.querySelectorAll(this.localName).length > 1) {
      throw new Error(`Only one <${this.localName}> may exist in the DOM.`);
    }
  }

  mount() {
    this.assertSingleInstance();

    this.classList.add(
      "pe-modal-overlay",
      "inset-0",
      "h-full",
      "w-full",
      "justify-center",
      "items-center",
    );
    this.setAttribute("aria-hidden", "true");

    if (!this.querySelector(":scope > #pe-pit-dialog[role='dialog']")) {
      const templateElement = this.ownerDocument.createElement("template");
      templateElement.innerHTML = template;

      const photoViewer = templateElement.content.querySelector("photo-viewer");
      const labels = this.getLabels();

      Object.entries(photoViewerLabelAttributes).forEach(([key, attribute]) => {
        photoViewer.setAttribute(attribute, labels[key]);
      });

      this.replaceChildren(templateElement.content);
    }

    this.elements = this.getModalElements();
    this.applyLabels();
  }

  getModalElements() {
    const selectors = {
      dialog: "#pe-pit-dialog",
      title: "#pe-pit-title",
      navigationAnnouncement: "#pe-pit-navigation-announcement",
      purposes: "#pe-modal-purposes",
      photoViewer: "photo-viewer",
      closeButton: "#pe-modal-close",
      previousPitButton: "#pe-previous-pit-button",
      nextPitButton: "#pe-next-pit-button",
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

  getLabels() {
    return Object.fromEntries(
      Object.entries(defaultLabels).map(([key, defaultValue]) => [
        key,
        this.getAttribute(
          key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`),
        ) || defaultValue,
      ]),
    );
  }

  applyLabels() {
    const labels = this.getLabels();

    this.elements.title.textContent = labels.titleLabel;
    this.elements.closeButton.setAttribute("aria-label", labels.closeLabel);
    this.elements.previousPitButton.querySelector(
      "span:last-child",
    ).textContent = labels.previousPitLabel;
    this.elements.nextPitButton.querySelector("span:first-child").textContent =
      labels.nextPitLabel;

    Object.entries(photoViewerLabelAttributes).forEach(([key, attribute]) => {
      this.elements.photoViewer.setAttribute(attribute, labels[key]);
    });

    this.labels = labels;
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

    if (!this.elements) {
      throw new Error("Pit modal must be mounted before initialization.");
    }
  }

  normalizeParams(params) {
    this.validateParams(params);

    return {
      ...params,
      backgroundElements:
        params.backgroundElements ??
        [...(params.root.body ?? params.root).children].filter(
          (element) => element !== this,
        ),
      config: params.config ?? {},
    };
  }

  validateParams({
    root,
    pits,
    getPurposeUrl,
    backgroundElements,
    onPitNavigate,
    onClose,
    config = {},
  } = {}) {
    this.validateInitializationContext(root);

    if (!Array.isArray(pits)) {
      throw new TypeError("Pit modal initialization requires a pits array.");
    }

    if (typeof getPurposeUrl !== "function") {
      throw new TypeError(
        "Pit modal initialization requires a getPurposeUrl function.",
      );
    }

    if (
      backgroundElements !== undefined &&
      !Array.isArray(backgroundElements)
    ) {
      throw new TypeError("Pit modal backgroundElements must be an array.");
    }

    if (onPitNavigate !== undefined && typeof onPitNavigate !== "function") {
      throw new TypeError("Pit modal onPitNavigate must be a function.");
    }

    if (onClose !== undefined && typeof onClose !== "function") {
      throw new TypeError("Pit modal onClose must be a function.");
    }

    if (!config || typeof config !== "object" || Array.isArray(config)) {
      throw new TypeError("Pit modal config must be an object.");
    }

    if (
      config.imageBaseUrl !== undefined &&
      typeof config.imageBaseUrl !== "string"
    ) {
      throw new TypeError("Pit modal imageBaseUrl must be a string.");
    }
  }

  initialize(params = {}) {
    this.assertSingleInstance();

    const normalizedParams = this.normalizeParams(params);

    this.resetRuntimeState();

    try {
      this.options = {
        root: normalizedParams.root,
        pits: normalizedParams.pits,
        onPitNavigate: normalizedParams.onPitNavigate ?? null,
        onClose: normalizedParams.onClose ?? null,
        getPurposeUrl: normalizedParams.getPurposeUrl,
        backgroundElements: normalizedParams.backgroundElements,
        config: normalizedParams.config,
      };
      this.documentRef =
        normalizedParams.root.nodeType === 9
          ? normalizedParams.root
          : normalizedParams.root.ownerDocument;
      this.windowRef = this.documentRef.defaultView;
      this.modalBackgroundElements = normalizedParams.backgroundElements;
      this.originalInertStates = new Map(
        this.modalBackgroundElements.map((element) => [element, element.inert]),
      );

      this.pitNavigation = createPitNavigation({
        pits: this.options.pits,
        onChange: this.updatePitDetails,
      });
      this.elements.photoViewer.initialize({
        getCurrentPit: () => this.pitNavigation.getCurrentPit(),
        imageBaseUrl: this.options.config.imageBaseUrl ?? "",
      });

      this.addModalEventListeners();
    } catch (error) {
      this.resetRuntimeState();
      throw error;
    }
  }

  addManagedEventListener(target, type, handler, options = {}) {
    target.addEventListener(type, handler.bind(this), {
      ...options,
      signal: this.eventListenerController.signal,
    });
  }

  addModalEventListeners() {
    this.eventListenerController?.abort();
    this.eventListenerController = new AbortController();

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
    const { elements, documentRef, labels } = this;
    elements.title.textContent = `${pit.name?.common ?? labels.emptyPitLabel} | ${getPitLocation(pit)}`;
    if (this.isOpen) this.updatePitNavigationAnnouncement(pit);

    const purposes = Array.isArray(pit.purposes) ? pit.purposes : [];
    elements.purposes.replaceChildren(
      ...purposes.map((purpose) => {
        const label = documentRef.createElement("a");
        const href = this.options.getPurposeUrl(purpose);
        label.classList.add(
          "pe-pit-purpose",
          "rounded-sm",
          "text-white",
          "text-underline",
          "cursor-pointer",
          "transition-colors",
          "hover-bg-white-10",
        );
        label.setAttribute("data-internal-navigation", "");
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
    this.elements.photoViewer.showPhoto((pit.photos || []).length - 1);
  };

  updatePitNavigationAnnouncement(pit) {
    const name = pit.name?.common ?? this.labels.emptyPitLabel;
    this.elements.navigationAnnouncement.textContent = `Pit ${pit.id}, ${name}, row ${pit.location.section}, position ${pit.location.position}.`;
  }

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
    this.classList.add("pe-is-open");
    this.setAttribute("aria-hidden", "false");
    this.isOpen = true;
    this.updatePitNavigationAnnouncement(this.pitNavigation.getCurrentPit());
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
      .querySelector(`.pe-js-pit-marker[data-index="${pitIndex}"]`)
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

    this.classList.remove("pe-is-open");
    this.setAttribute("aria-hidden", "true");
    this.isOpen = false;
    this.elements.navigationAnnouncement.textContent = "";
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

  handleModalClick(event) {
    if (event.target === this) {
      this.handleClose();
    }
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
      event.shiftKey
        ? this.elements.photoViewer.navigate(-1)
        : this.previousPit();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      event.shiftKey ? this.elements.photoViewer.navigate(1) : this.nextPit();
    }
  }

  resetRuntimeState() {
    if (this.focusReturnAnimationFrameId !== null && this.windowRef) {
      this.windowRef.cancelAnimationFrame(this.focusReturnAnimationFrameId);
    }
    this.focusReturnAnimationFrameId = null;

    this.eventListenerController?.abort();
    this.eventListenerController = null;
    this.elements?.photoViewer.resetRuntimeState();

    this.modalBackgroundElements.forEach((element) => {
      element.inert = this.originalInertStates.get(element) ?? false;
    });

    this.classList.remove("pe-is-open");
    this.setAttribute("aria-hidden", "true");
    if (this.elements?.navigationAnnouncement) {
      this.elements.navigationAnnouncement.textContent = "";
    }

    this.options = {
      root: null,
      pits: [],
      onPitNavigate: null,
      onClose: null,
      getPurposeUrl: null,
      backgroundElements: null,
      config: {},
    };
    this.documentRef = null;
    this.windowRef = null;
    this.pitNavigation = null;
    this.modalBackgroundElements = [];
    this.originalInertStates = new Map();
    this.isOpen = false;
    this.previouslyFocusedElement = null;
    this.focusReturnTarget = null;
  }

  destroy() {
    this.resetRuntimeState();
    this.elements?.photoViewer.destroy();
    this.elements = null;
    this.labels = defaultLabels;
  }
}

if (globalThis.customElements && !customElements.get("pit-modal")) {
  customElements.define("pit-modal", PitModal);
}
