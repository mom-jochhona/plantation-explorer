import { getDate, getPlantAge } from "../../utils/utils.js";

export const DEFAULT_PHOTO_VIEWER_TEXT = Object.freeze({
  previousPhotoLabel: "Previous photograph",
  nextPhotoLabel: "Next photograph",
  loadingPhotoMessage: "Loading photograph…",
  noPhotosMessage: "No photographs are linked to this pit yet.",
  photoLoadErrorMessage:
    "This photograph could not be loaded. Check your connection and try again.",
});

export function resolvePhotoViewerText(text = {}) {
  if (!text || typeof text !== "object" || Array.isArray(text)) {
    throw new TypeError("Photo viewer text must be an object.");
  }

  const resolved = { ...DEFAULT_PHOTO_VIEWER_TEXT, ...text };

  for (const key of Object.keys(DEFAULT_PHOTO_VIEWER_TEXT)) {
    if (typeof resolved[key] !== "string" || !resolved[key].trim()) {
      throw new TypeError(
        `Photo viewer text "${key}" must be a non-empty string.`,
      );
    }
  }

  return resolved;
}

const template = `
  <img
    id="pit-photo"
    data-test="pit-photo"
    class="photo-image block w-full h-full"
    alt=""
    hidden
  />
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

  <div
    id="photo-controls"
    class="photo-controls absolute inset-0 flex items-center justify-between pointer-events-none"
    hidden
  >
    <button
      id="previous-photo"
      data-test="previous-photo"
      type="button"
      aria-label="Previous photograph"
    >
      ‹
    </button>

    <button
      id="next-photo"
      data-test="next-photo"
      type="button"
      aria-label="Next photograph"
    >
      ›
    </button>
  </div>

  <div
    id="photo-date-block"
    class="photo-date-block absolute flex flex-col gap-1 text-sm font-bold pointer-events-none"
    hidden
  >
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
`;

export class PhotoViewer extends (globalThis.HTMLElement ?? class {}) {
  options = {
    getCurrentPit: null,
    imageBaseUrl: "",
    text: {},
  };
  elements = null;
  documentRef = null;
  currentPhotoIndex = 0;
  activePhotoSrc = "";
  eventListenerController = null;

  connectedCallback() {
    this.mount();
  }

  mount() {
    this.id = "photo-viewer";
    this.setAttribute("data-test", "photo-viewer");
    this.classList.add("photo-viewer");

    if (!this.querySelector("#pit-photo")) {
      this.innerHTML = template;
    }

    this.elements = this.getPhotoViewerElements();
  }

  getPhotoViewerElements() {
    const selectors = {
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
        `Photo viewer is missing required elements: ${missingElements.join(", ")}.`,
      );
    }

    return elements;
  }

  disconnectedCallback() {
    this.destroy();
  }
  initialize({ getCurrentPit, imageBaseUrl = "", text = {} } = {}) {
    if (typeof getCurrentPit !== "function") {
      throw new TypeError(
        "Photo viewer initialization requires a getCurrentPit function.",
      );
    }

    if (typeof imageBaseUrl !== "string") {
      throw new TypeError("Photo viewer imageBaseUrl must be a string.");
    }

    if (!this.isConnected) {
      throw new Error("Photo viewer must be connected before initialization.");
    }

    const resolvedText = resolvePhotoViewerText(text);

    this.destroy();
    this.mount();

    this.options = {
      getCurrentPit,
      imageBaseUrl,
      text: resolvedText,
    };
    this.documentRef = this.ownerDocument;
    this.configureStaticText();
    this.addPhotoViewerEventListeners();

    return this;
  }

  configureStaticText() {
    // Only the button labels and loading message are static; empty/error messages are set when those states occur.
    const { text } = this.options;

    this.elements.previousPhotoButton.setAttribute(
      "aria-label",
      text.previousPhotoLabel,
    );
    this.elements.nextPhotoButton.setAttribute(
      "aria-label",
      text.nextPhotoLabel,
    );
    this.elements.loader.textContent = text.loadingPhotoMessage;
  }

  addManagedEventListener(target, type, handler) {
    target.addEventListener(type, handler.bind(this), {
      signal: this.eventListenerController.signal,
    });
  }

  addPhotoViewerEventListeners() {
    this.eventListenerController = new AbortController();

    this.addManagedEventListener(
      this.elements.previousPhotoButton,
      "click",
      () => this.navigate(-1),
    );
    this.addManagedEventListener(this.elements.nextPhotoButton, "click", () =>
      this.navigate(1),
    );
    this.addManagedEventListener(this.elements.image, "load", this.handleLoad);
    this.addManagedEventListener(
      this.elements.image,
      "error",
      this.handleError,
    );
  }

  hidePhotoPresentation() {
    const { elements } = this;

    elements.image.hidden = true;
    elements.loader.hidden = true;
    elements.photoControls.hidden = true;
    elements.photoDateBlock.hidden = true;
    elements.photoAge.hidden = true;
    elements.photoCount.hidden = true;
  }

  showNoPhotoMessage(message) {
    this.hidePhotoPresentation();
    this.elements.image.removeAttribute("src");
    this.elements.image.alt = "";
    this.elements.noPhotoMessage.textContent = message;
    this.elements.noPhotoMessage.hidden = false;
  }

  showPhoto(photoIndex) {
    if (!this.eventListenerController) return;

    const pit = this.options.getCurrentPit();
    const photos = pit?.photos || [];

    if (!photos.length) {
      this.currentPhotoIndex = 0;
      this.activePhotoSrc = "";
      this.showNoPhotoMessage(this.options.text.noPhotosMessage);
      return;
    }

    this.currentPhotoIndex = (photoIndex + photos.length) % photos.length;

    const filename = photos[this.currentPhotoIndex];
    const basePath = this.options.imageBaseUrl.replace(/\/+$/, "");
    const photoFilename = String(filename).replace(/^\/+/, "");
    const photoPath = basePath ? `${basePath}/${photoFilename}` : photoFilename;
    const { elements } = this;

    elements.noPhotoMessage.hidden = true;
    elements.image.hidden = true;
    elements.loader.hidden = false;
    elements.photoControls.hidden = photos.length < 2;
    elements.photoDateBlock.hidden = false;
    elements.photoCount.hidden = false;

    elements.image.alt = `Photograph of ${pit.name?.common ?? "plantation pit"}, pit ${pit.id}, image ${this.currentPhotoIndex + 1} of ${photos.length}.`;
    const photoDate = filename.split(".")[0].split("_")[1];
    elements.photoDate.textContent = getDate(photoDate);
    elements.photoAge.textContent = getPlantAge(pit.plantationDate, photoDate);
    elements.photoAge.hidden = !elements.photoAge.textContent;
    elements.photoCount.textContent = `Photo ${this.currentPhotoIndex + 1} of ${photos.length}`;

    elements.previousPhotoButton.disabled = photos.length < 2;
    elements.nextPhotoButton.disabled = photos.length < 2;

    this.activePhotoSrc = new this.documentRef.defaultView.URL(
      photoPath,
      this.documentRef.baseURI,
    ).href;
    elements.image.src = photoPath;
  }

  navigate(direction) {
    if (!this.eventListenerController) return;

    const photos = this.options.getCurrentPit()?.photos || [];
    if (photos.length < 2) return;

    this.showPhoto(this.currentPhotoIndex + direction);
  }

  handleLoad() {
    if (this.elements.image.src !== this.activePhotoSrc) return;

    this.elements.loader.hidden = true;
    this.elements.image.hidden = false;
    this.elements.noPhotoMessage.hidden = true;
  }

  handleError() {
    if (this.elements.image.src !== this.activePhotoSrc) return;

    this.hidePhotoPresentation();
    this.elements.noPhotoMessage.textContent =
      this.options.text.photoLoadErrorMessage;
    this.elements.noPhotoMessage.hidden = false;
  }

  destroy() {
    this.eventListenerController?.abort();
    this.eventListenerController = null;

    if (this.elements) {
      this.hidePhotoPresentation();
      this.elements.image.removeAttribute("src");
      this.elements.image.alt = "";
      this.elements.previousPhotoButton.disabled = false;
      this.elements.nextPhotoButton.disabled = false;
      this.elements.previousPhotoButton.setAttribute(
        "aria-label",
        DEFAULT_PHOTO_VIEWER_TEXT.previousPhotoLabel,
      );
      this.elements.nextPhotoButton.setAttribute(
        "aria-label",
        DEFAULT_PHOTO_VIEWER_TEXT.nextPhotoLabel,
      );
      this.elements.loader.textContent =
        DEFAULT_PHOTO_VIEWER_TEXT.loadingPhotoMessage;
      this.elements.noPhotoMessage.textContent =
        DEFAULT_PHOTO_VIEWER_TEXT.noPhotosMessage;
      this.elements.noPhotoMessage.hidden = true;
      this.elements.photoCount.textContent = "";
      this.elements.photoDate.textContent = "";
      this.elements.photoAge.textContent = "";
    }

    this.options = {
      getCurrentPit: null,
      imageBaseUrl: "",
      text: {},
    };
    this.elements = null;
    this.documentRef = null;
    this.currentPhotoIndex = 0;
    this.activePhotoSrc = "";
  }
}

if (globalThis.customElements && !customElements.get("photo-viewer")) {
  customElements.define("photo-viewer", PhotoViewer);
}
