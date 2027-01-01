import { getDate, getPlantAge } from "../../utils/utils.js";

// Usage:
// <photo-viewer
//   previous-photo-label="Previous photograph"
//   next-photo-label="Next photograph"
//   loading-photo-message="Loading photograph…"
//   no-photos-message="No photographs are linked to this pit yet."
//   photo-load-error-message="This photograph could not be loaded."
//   photo-alt-template="Photograph of {pitName}, pit {pitId}, image {photoNumber} of {photoCount}."
//   photo-count-template="Photo {photoNumber} of {photoCount}"
// ></photo-viewer>

const defaultLabels = {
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

const template = `
  <img
    id="pe-pit-photo"
    data-test="pit-photo"
    class="pe-photo-image block w-full h-full object-contain select-none"
    alt=""
    hidden
  />
  <div
    id="pe-photo-loader"
    data-test="photo-loader"
    class="pe-photo-loader absolute inset-0 grid place-items-center text-xl"
    hidden
    role="status"
    aria-live="polite"
    aria-atomic="true"
  >
    Loading photograph…
  </div>

  <div
    id="pe-photo-controls"
    data-test="photo-controls"
    class="pe-photo-controls absolute inset-0 flex items-center justify-between pointer-events-none"
    hidden
  >
    <button
      id="pe-previous-photo"
      data-test="previous-photo"
      class="pointer-events-auto cursor-pointer text-white hover-bg-white-10"
      type="button"
      aria-label="Previous photograph"
    >
      ‹
    </button>

    <button
      id="pe-next-photo"
      data-test="next-photo"
      class="pointer-events-auto cursor-pointer text-white hover-bg-white-10"
      type="button"
      aria-label="Next photograph"
    >
      ›
    </button>
  </div>

  <div
    id="pe-photo-date-block"
    data-test="photo-date-block"
    class="pe-photo-date-block absolute flex flex-col gap-1 text-sm font-bold pointer-events-none text-white"
    hidden
  >
    <span id="pe-photo-date" data-test="photo-date" class="pe-photo-date rounded-sm text-white"></span>
    <span id="pe-photo-age" data-test="photo-age" class="pe-photo-age rounded-sm font-bold text-white" hidden></span>
  </div>

  <span
    id="pe-photo-count"
    data-test="photo-count"
    class="pe-photo-count absolute text-sm rounded-sm pointer-events-none text-white"
    hidden
    role="status"
    aria-live="polite"
    aria-atomic="true"
  ></span>

  <p
    id="pe-no-photo-message"
    data-test="no-photo-message"
    class="pe-no-photo-message absolute inset-0 grid place-items-center"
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
  };
  labels = defaultLabels;
  elements = null;
  documentRef = null;
  currentPhotoIndex = 0;
  activePhotoSrc = "";
  eventListenerController = null;

  connectedCallback() {
    this.mount();
  }

  mount() {
    this.classList.add("pe-photo-viewer", "contents");

    if (!this.querySelector("#pe-pit-photo")) {
      this.innerHTML = template;
    }

    this.elements = this.getPhotoViewerElements();
    this.applyLabels();
  }

  applyLabels() {
    this.labels = {
      previousPhotoLabel:
        this.getAttribute("previous-photo-label") ||
        defaultLabels.previousPhotoLabel,
      nextPhotoLabel:
        this.getAttribute("next-photo-label") || defaultLabels.nextPhotoLabel,
      loadingPhotoMessage:
        this.getAttribute("loading-photo-message") ||
        defaultLabels.loadingPhotoMessage,
      noPhotosMessage:
        this.getAttribute("no-photos-message") || defaultLabels.noPhotosMessage,
      photoLoadErrorMessage:
        this.getAttribute("photo-load-error-message") ||
        defaultLabels.photoLoadErrorMessage,
      photoAltTemplate:
        this.getAttribute("photo-alt-template") ||
        defaultLabels.photoAltTemplate,
      photoCountTemplate:
        this.getAttribute("photo-count-template") ||
        defaultLabels.photoCountTemplate,
    };

    this.elements.previousPhotoButton.setAttribute(
      "aria-label",
      this.labels.previousPhotoLabel,
    );
    this.elements.nextPhotoButton.setAttribute(
      "aria-label",
      this.labels.nextPhotoLabel,
    );
    this.elements.loader.textContent = this.labels.loadingPhotoMessage;
    this.elements.noPhotoMessage.textContent = this.labels.noPhotosMessage;
  }

  getPhotoViewerElements() {
    const selectors = {
      image: "#pe-pit-photo",
      loader: "#pe-photo-loader",
      photoControls: "#pe-photo-controls",
      previousPhotoButton: "#pe-previous-photo",
      nextPhotoButton: "#pe-next-photo",
      photoCount: "#pe-photo-count",
      photoDateBlock: "#pe-photo-date-block",
      photoDate: "#pe-photo-date",
      photoAge: "#pe-photo-age",
      noPhotoMessage: "#pe-no-photo-message",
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

  initialize({ getCurrentPit, imageBaseUrl = "" } = {}) {
    if (!this.isConnected) {
      throw new Error("Photo viewer must be connected before initialization.");
    }

    if (!this.elements) {
      throw new Error("Photo viewer must be mounted before initialization.");
    }

    if (typeof getCurrentPit !== "function") {
      throw new TypeError(
        "Photo viewer initialization requires a getCurrentPit function.",
      );
    }

    if (typeof imageBaseUrl !== "string") {
      throw new TypeError("Photo viewer imageBaseUrl must be a string.");
    }

    this.resetRuntimeState();

    try {
      this.options = {
        getCurrentPit,
        imageBaseUrl,
      };
      this.documentRef = this.ownerDocument;
      this.addPhotoViewerEventListeners();
    } catch (error) {
      this.resetRuntimeState();
      throw error;
    }
  }

  addManagedEventListener(target, type, handler) {
    target.addEventListener(type, handler.bind(this), {
      signal: this.eventListenerController.signal,
    });
  }

  addPhotoViewerEventListeners() {
    this.eventListenerController?.abort();
    this.eventListenerController = new AbortController();

    this.addManagedEventListener(
      this.elements.previousPhotoButton,
      "click",
      () => this.showPhoto(this.currentPhotoIndex - 1),
    );
    this.addManagedEventListener(this.elements.nextPhotoButton, "click", () =>
      this.showPhoto(this.currentPhotoIndex + 1),
    );
    this.addManagedEventListener(this.elements.image, "load", this.handleLoad);
    this.addManagedEventListener(
      this.elements.image,
      "error",
      this.handleError,
    );
  }

  hidePhoto() {
    const { elements } = this;

    elements.image.hidden = true;
    elements.loader.hidden = true;
    elements.photoControls.hidden = true;
    elements.photoDateBlock.hidden = true;
    elements.photoAge.hidden = true;
    elements.photoCount.hidden = true;
  }

  navigate(direction) {
    this.showPhoto(this.currentPhotoIndex + direction);
  }

  showPhoto(photoIndex) {
    const pit = this.options.getCurrentPit();
    const photos = pit?.photos || [];

    if (!photos.length) {
      this.currentPhotoIndex = 0;
      this.activePhotoSrc = "";
      this.showNoPhotoMessage(this.labels.noPhotosMessage);
      return;
    }

    this.currentPhotoIndex = (photoIndex + photos.length) % photos.length;

    const filename = photos[this.currentPhotoIndex];
    const basePath = this.options.imageBaseUrl.replace(/\/+$/, "");
    const photoFilename = String(filename).replace(/^\/+/, "");
    const photoPath = basePath ? `${basePath}/${photoFilename}` : photoFilename;
    const { elements } = this;
    const photoNumber = this.currentPhotoIndex + 1;
    const photoCount = photos.length;
    const labelValues = {
      pitName: pit.name?.common ?? "plantation pit",
      pitId: pit.id,
      photoNumber,
      photoCount,
    };
    const formatLabel = (template) =>
      template.replace(
        /\{(pitName|pitId|photoNumber|photoCount)\}/g,
        (_, key) => String(labelValues[key]),
      );

    elements.noPhotoMessage.hidden = true;
    elements.image.hidden = true;
    elements.loader.hidden = false;
    elements.photoControls.hidden = photos.length < 2;
    elements.photoDateBlock.hidden = false;
    elements.photoCount.hidden = false;

    elements.image.alt = formatLabel(this.labels.photoAltTemplate);
    const photoDate = filename.split(".")[0].split("_")[1];
    elements.photoDate.textContent = getDate(photoDate);
    elements.photoAge.textContent = getPlantAge(pit.plantationDate, photoDate);
    elements.photoAge.hidden = !elements.photoAge.textContent;
    elements.photoCount.textContent = formatLabel(
      this.labels.photoCountTemplate,
    );

    elements.previousPhotoButton.disabled = photos.length < 2;
    elements.nextPhotoButton.disabled = photos.length < 2;

    this.activePhotoSrc = new this.documentRef.defaultView.URL(
      photoPath,
      this.documentRef.baseURI,
    ).href;
    elements.image.src = photoPath;
  }

  showNoPhotoMessage(message) {
    this.hidePhoto();
    this.elements.image.removeAttribute("src");
    this.elements.image.alt = "";
    this.elements.noPhotoMessage.textContent = message;
    this.elements.noPhotoMessage.hidden = false;
  }

  handleLoad() {
    if (this.elements.image.src !== this.activePhotoSrc) return;

    this.elements.loader.hidden = true;
    this.elements.image.hidden = false;
    this.elements.noPhotoMessage.hidden = true;
  }

  handleError() {
    if (this.elements.image.src !== this.activePhotoSrc) return;

    this.hidePhoto();
    this.elements.noPhotoMessage.textContent =
      this.labels.photoLoadErrorMessage;
    this.elements.noPhotoMessage.hidden = false;
  }

  resetRuntimeState() {
    this.eventListenerController?.abort();
    this.eventListenerController = null;

    if (this.elements) {
      this.hidePhoto();
      this.elements.image.removeAttribute("src");
      this.elements.image.alt = "";
      this.elements.previousPhotoButton.disabled = false;
      this.elements.nextPhotoButton.disabled = false;
      this.elements.previousPhotoButton.setAttribute(
        "aria-label",
        this.labels.previousPhotoLabel,
      );
      this.elements.nextPhotoButton.setAttribute(
        "aria-label",
        this.labels.nextPhotoLabel,
      );
      this.elements.loader.textContent = this.labels.loadingPhotoMessage;
      this.elements.noPhotoMessage.textContent = this.labels.noPhotosMessage;
      this.elements.noPhotoMessage.hidden = true;
      this.elements.photoCount.textContent = "";
      this.elements.photoDate.textContent = "";
      this.elements.photoAge.textContent = "";
    }

    this.options = {
      getCurrentPit: null,
      imageBaseUrl: "",
    };
    this.documentRef = null;
    this.currentPhotoIndex = 0;
    this.activePhotoSrc = "";
  }

  destroy() {
    this.labels = defaultLabels;
    this.resetRuntimeState();
    this.elements = null;
  }
}

if (globalThis.customElements && !customElements.get("photo-viewer")) {
  customElements.define("photo-viewer", PhotoViewer);
}
