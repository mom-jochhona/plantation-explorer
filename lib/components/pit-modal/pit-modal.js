import { createPitNavigation } from "./navigation.js";
import { getInternalNavigationUrl } from "../../utils/internal-navigation.js";
import { createPhotoViewer } from "./photo-viewer.js";
import { getPitLocation, setVisible } from "../../utils/utils.js";

export const DEFAULT_PIT_MODAL_CONFIG = Object.freeze({
  imageBaseUrl: "",
  purposeSearchParam: "purpose",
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

export function resolvePitModalConfig(
  config = {},
  legacyImageBaseUrl,
  legacyPurposeSearchParam,
) {
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    throw new TypeError("Pit modal config must be an object.");
  }

  const resolved = {
    ...DEFAULT_PIT_MODAL_CONFIG,
    ...config,
    imageBaseUrl:
      config.imageBaseUrl ??
      legacyImageBaseUrl ??
      DEFAULT_PIT_MODAL_CONFIG.imageBaseUrl,
    purposeSearchParam:
      config.purposeSearchParam ??
      legacyPurposeSearchParam ??
      DEFAULT_PIT_MODAL_CONFIG.purposeSearchParam,
  };

  for (const [key, value] of Object.entries(resolved)) {
    if (typeof value !== "string") {
      throw new TypeError(`Pit modal config "${key}" must be a string.`);
    }
  }

  const requiredTextOptions = [
    "purposeSearchParam",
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

    <!-- Optional description -->
    <details id="pit-remark-panel" class="pit-action-panel flex-none" hidden>
      <summary id="pit-remark-title" class="text-sm"></summary>
      <div id="pit-remark-text" class="pit-remark-text text-sm"></div>
    </details>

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
  connectedCallback() {
    this.id = "pit-modal";
    this.setAttribute("data-test", "pit-modal");
    this.classList.add("modal-overlay");
    this.setAttribute("aria-hidden", "true");

    if (this.childElementCount) return;

    this.innerHTML = template;
  }
}

if (globalThis.customElements && !customElements.get("pit-modal")) {
  customElements.define("pit-modal", PitModal);
}

const pitModalInstanceCleanups = new WeakMap();

export function initPitModal({
  root,
  pits,
  onPitNavigate,
  onClose,
  resetUrl,
  navigateTo,
  purposeSearchParam,
  imageBaseUrl,
  backgroundElements,
  config = {},
}) {
  if (!root?.querySelector) {
    throw new TypeError(
      "Pit modal initialization requires a document or element root.",
    );
  }
  if (!Array.isArray(pits)) {
    throw new TypeError("Pit modal initialization requires a pits array.");
  }
  if (typeof resetUrl !== "function" || typeof navigateTo !== "function") {
    throw new TypeError(
      "Pit modal initialization requires resetUrl and navigateTo functions.",
    );
  }
  if (backgroundElements !== undefined && !Array.isArray(backgroundElements)) {
    throw new TypeError("Pit modal backgroundElements must be an array.");
  }

  const modalConfig = resolvePitModalConfig(
    config,
    imageBaseUrl,
    purposeSearchParam,
  );
  const documentRef = root.nodeType === 9 ? root : root.ownerDocument;
  const windowRef = documentRef.defaultView;
  const modal = root.querySelector("#pit-modal");

  if (!modal) {
    throw new Error(
      "Pit modal element was not found. Add a <pit-modal> element before initializing it.",
    );
  }

  pitModalInstanceCleanups.get(modal)?.();

  const modalBackgroundElements =
    backgroundElements ??
    [...(root.body ?? root).children].filter((element) => element !== modal);
  const previousInertStates = new Map(
    modalBackgroundElements.map((element) => [element, element.inert]),
  );
  const controller = new AbortController();
  let destroyed = false;

  function addEventListener(target, type, handler, options = {}) {
    target.addEventListener(type, handler, {
      ...options,
      signal: controller.signal,
    });
  }
  modal
    .querySelector("#close-modal")
    .setAttribute("aria-label", modalConfig.closeLabel);
  modal.querySelector("#previous-pit-button span:last-child").textContent =
    modalConfig.previousPitLabel;
  modal.querySelector("#next-pit-button span:first-child").textContent =
    modalConfig.nextPitLabel;
  modal
    .querySelector("#previous-photo")
    .setAttribute("aria-label", modalConfig.previousPhotoLabel);
  modal
    .querySelector("#next-photo")
    .setAttribute("aria-label", modalConfig.nextPhotoLabel);
  modal.querySelector("#photo-loader").textContent =
    modalConfig.loadingPhotoMessage;

  const elements = {
    title: modal.querySelector("#pit-title"),
    purposes: modal.querySelector("#pit-purposes"),
    closeButton: modal.querySelector("#close-modal"),
    previousPitButton: modal.querySelector("#previous-pit-button"),
    nextPitButton: modal.querySelector("#next-pit-button"),
    image: modal.querySelector("#pit-photo"),
    loader: modal.querySelector("#photo-loader"),
    photoControls: modal.querySelector("#photo-controls"),
    previousPhotoButton: modal.querySelector("#previous-photo"),
    nextPhotoButton: modal.querySelector("#next-photo"),
    photoCount: modal.querySelector("#photo-count"),
    photoDateBlock: modal.querySelector("#photo-date-block"),
    photoDate: modal.querySelector("#photo-date"),
    photoAge: modal.querySelector("#photo-age"),
    noPhotoMessage: modal.querySelector("#no-photo-message"),
    remarkPanel: modal.querySelector("#pit-remark-panel"),
    remarkTitle: modal.querySelector("#pit-remark-title"),
    remarkText: modal.querySelector("#pit-remark-text"),
  };

  let isOpen = false;
  let previouslyFocusedElement = null;
  const focusableSelector = [
    "a[href]",
    "area[href]",
    "button:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    '[tabindex]:not([tabindex="-1"])',
    "summary",
  ].join(",");

  const photoViewer = createPhotoViewer({
    documentRef,
    elements,
    getCurrentPit: () => navigation.getCurrentPit(),
    imageBaseUrl: modalConfig.imageBaseUrl,
    messages: modalConfig,
  });

  function updatePitDetails(pit) {
    elements.title.textContent = `${pit.name?.common ?? modalConfig.emptyPitLabel} | ${getPitLocation(pit)}`;

    const purposes = Array.isArray(pit.purposes) ? pit.purposes : [];
    elements.purposes.replaceChildren(
      ...purposes.map((purpose) => {
        const label = documentRef.createElement("a");
        const href = resetUrl(windowRef.location.pathname);
        href.searchParams.set(modalConfig.purposeSearchParam, purpose);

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

    // Show the action panel only when an action is supplied in pits.js.
    if (pit.remark) {
      //ToDo: use pit.remark.titleColor
      elements.remarkTitle.textContent = pit.remark.title;
      elements.remarkText.textContent = pit.remark.text;
      elements.remarkPanel.open = true;
      setVisible(elements.remarkPanel, true);
    } else {
      elements.remarkTitle.textContent = "";
      elements.remarkText.textContent = "";
      elements.remarkPanel.open = false;
      setVisible(elements.remarkPanel, false);
    }

    elements.previousPitButton.disabled = !navigation.canGoPrevious();
    elements.nextPitButton.disabled = !navigation.canGoNext();

    photoViewer.showPhoto((pit.photos || []).length - 1);
  }

  const navigation = createPitNavigation({
    pits,
    onChange: updatePitDetails,
  });

  function navigatePit(direction) {
    const changed = direction < 0 ? navigation.previous() : navigation.next();

    if (changed) {
      onPitNavigate?.(navigation.getCurrentPit(), navigation.getIndex());
    }
  }

  function previousPit() {
    navigatePit(-1);
  }

  function nextPit() {
    navigatePit(1);
  }

  function open(index) {
    if (destroyed || !navigation.setIndex(index)) return;

    previouslyFocusedElement = documentRef.activeElement;
    modalBackgroundElements.forEach((element) => {
      element.inert = true;
    });
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    isOpen = true;
    elements.closeButton.focus();
  }

  let pendingFocusReturn = null;
  let pendingFocusFrame = null;

  function restoreFocus() {
    if (destroyed || !pendingFocusReturn || isOpen) return;

    const { element, pitIndex } = pendingFocusReturn;
    pendingFocusReturn = null;

    if (
      element &&
      element !== documentRef.body &&
      element.isConnected &&
      !element.closest("[inert]")
    ) {
      element.focus();
      return;
    }

    root.querySelector(`.pit-marker[data-index="${pitIndex}"]`)?.focus();
  }

  function close({ notify = true } = {}) {
    if (destroyed || !isOpen) return;

    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    isOpen = false;
    modalBackgroundElements.forEach((element) => {
      element.inert = previousInertStates.get(element);
    });

    pendingFocusReturn = {
      element: previouslyFocusedElement,
      pitIndex: navigation.getIndex(),
    };
    previouslyFocusedElement = null;

    // The app returns true when it starts history.back(). In that case,
    // wait for popstate to rerender the map before restoring marker focus.
    const waitingForHistory = notify && onClose?.() === true;

    if (!waitingForHistory) {
      pendingFocusFrame = windowRef.requestAnimationFrame(() => {
        pendingFocusFrame = null;
        restoreFocus();
      });
    }
  }

  function initialize() {
    photoViewer.initialize(controller.signal);

    addEventListener(elements.closeButton, "click", close);
    addEventListener(elements.previousPitButton, "click", previousPit);
    addEventListener(elements.nextPitButton, "click", nextPit);

    addEventListener(modal, "click", (event) => {
      if (event.target === modal) {
        close();
        return;
      }

      const url = getInternalNavigationUrl(event, {
        root: modal,
        location: windowRef.location,
      });

      if (url) {
        event.preventDefault();
        close({ notify: false });

        const destination = resetUrl(url.pathname);
        destination.search = url.search;
        navigateTo(
          destination.pathname,
          Object.fromEntries(destination.searchParams),
        );
      }
    });

    addEventListener(root, "keydown", (event) => {
      if (!isOpen) return;

      if (event.key === "Tab") {
        const focusable = [...modal.querySelectorAll(focusableSelector)].filter(
          (element) => !element.hidden && element.getClientRects().length > 0,
        );
        if (!focusable.length) {
          event.preventDefault();
          elements.closeButton.focus();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (
          event.shiftKey &&
          (documentRef.activeElement === first ||
            !modal.contains(documentRef.activeElement))
        ) {
          event.preventDefault();
          last.focus();
        } else if (
          !event.shiftKey &&
          (documentRef.activeElement === last ||
            !modal.contains(documentRef.activeElement))
        ) {
          event.preventDefault();
          first.focus();
        }
      } else if (event.key === "Escape") {
        close();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        event.shiftKey ? photoViewer.navigate(-1) : previousPit();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        event.shiftKey ? photoViewer.navigate(1) : nextPit();
      }
    });
  }

  initialize();

  function destroy() {
    if (destroyed) return;
    destroyed = true;

    if (pendingFocusFrame !== null) {
      windowRef.cancelAnimationFrame(pendingFocusFrame);
      pendingFocusFrame = null;
    }
    controller.abort();
    photoViewer.destroy();

    if (isOpen) {
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
      isOpen = false;
      modalBackgroundElements.forEach((element) => {
        element.inert = previousInertStates.get(element);
      });
    }
    previouslyFocusedElement = null;
    pendingFocusReturn = null;

    if (pitModalInstanceCleanups.get(modal) === destroy) {
      pitModalInstanceCleanups.delete(modal);
    }
  }

  pitModalInstanceCleanups.set(modal, destroy);

  return { open, close, restoreFocus, destroy };
}
