import { getDate, getPlantAge, setVisible } from "../../utils/utils.js";

export function createPhotoViewer({
  documentRef,
  elements,
  getCurrentPit,
  imageBaseUrl,
  messages = {},
}) {
  let currentPhotoIndex = 0;
  let activePhotoSrc = "";

  function hidePhotoPresentation() {
    setVisible(elements.image, false);
    setVisible(elements.loader, false);
    setVisible(elements.photoControls, false);
    setVisible(elements.photoDateBlock, false);
    setVisible(elements.photoAge, false);
    setVisible(elements.photoCount, false);
  }

  function showMessage(message) {
    hidePhotoPresentation();
    elements.image.removeAttribute("src");
    elements.image.alt = "";
    elements.noPhotoMessage.textContent = message;
    setVisible(elements.noPhotoMessage, true);
  }

  function showPhoto(photoIndex) {
    const pit = getCurrentPit();
    const photos = pit?.photos || [];

    if (!photos.length) {
      currentPhotoIndex = 0;
      activePhotoSrc = "";
      showMessage(
        messages.noPhotosMessage ??
          "No photographs are linked to this pit yet.",
      );
      return;
    }

    currentPhotoIndex = (photoIndex + photos.length) % photos.length;

    const filename = photos[currentPhotoIndex];
    const basePath = String(imageBaseUrl).replace(/\/+$/, "");
    const photoFilename = String(filename).replace(/^\/+/, "");
    const photoPath = basePath ? `${basePath}/${photoFilename}` : photoFilename;

    setVisible(elements.noPhotoMessage, false);
    setVisible(elements.image, false);
    setVisible(elements.loader, true);
    setVisible(elements.photoControls, photos.length > 1);
    setVisible(elements.photoDateBlock, true);
    setVisible(elements.photoCount, true);

    elements.image.alt = `Photograph of ${pit.name?.common ?? "plantation pit"}, pit ${pit.id}, image ${currentPhotoIndex + 1} of ${photos.length}.`;
    const photoDate = filename.split(".")[0].split("_")[1];
    elements.photoDate.textContent = getDate(photoDate);
    elements.photoAge.textContent = getPlantAge(pit.plantationDate, photoDate);
    setVisible(elements.photoAge, Boolean(elements.photoAge.textContent));
    elements.photoCount.textContent = `Photo ${currentPhotoIndex + 1} of ${photos.length}`;

    elements.previousPhotoButton.disabled = photos.length < 2;
    elements.nextPhotoButton.disabled = photos.length < 2;

    activePhotoSrc = new documentRef.defaultView.URL(
      photoPath,
      documentRef.baseURI,
    ).href;
    elements.image.src = photoPath;
  }

  function navigate(direction) {
    const photos = getCurrentPit()?.photos || [];
    if (photos.length < 2) return;
    showPhoto(currentPhotoIndex + direction);
  }

  function initialize(signal) {
    elements.previousPhotoButton.addEventListener("click", () => navigate(-1), {
      signal,
    });
    elements.nextPhotoButton.addEventListener("click", () => navigate(1), {
      signal,
    });

    elements.image.addEventListener(
      "load",
      () => {
        if (elements.image.src !== activePhotoSrc) return;

        setVisible(elements.loader, false);
        setVisible(elements.image, true);
        setVisible(elements.noPhotoMessage, false);
      },
      { signal },
    );

    elements.image.addEventListener(
      "error",
      () => {
        if (elements.image.src !== activePhotoSrc) return;

        hidePhotoPresentation();
        elements.noPhotoMessage.textContent =
          messages.photoLoadErrorMessage ??
          "This photograph could not be loaded. Check your connection and try again.";
        setVisible(elements.noPhotoMessage, true);
      },
      { signal },
    );
  }

  function destroy() {
    activePhotoSrc = "";
    elements.image.removeAttribute("src");
  }

  return {
    initialize,
    destroy,
    showPhoto,
    navigate,
    getCurrentPhotoIndex: () => currentPhotoIndex,
  };
}
