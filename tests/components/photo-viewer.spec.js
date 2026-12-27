import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_PHOTO_VIEWER_TEXT,
  resolvePhotoViewerText,
} from "../../lib/components/photo-viewer/photo-viewer.js";

describe("PhotoViewer", () => {
  const pit = {
    id: "pit-1",
    name: { common: "Pit 1" },
    plantationDate: "20240101",
    photos: ["pit-1_20240101.jpg", "pit-1_20240201.jpg"],
  };

  let viewer;
  let currentPit;

  function initialize(options = {}) {
    // The callback closes over the variable, so it reads the latest assigned pit each time it is called.
    return viewer.initialize({
      getCurrentPit: () => currentPit,
      ...options,
    });
  }

  function element(id) {
    return viewer.querySelector(`#${id}`);
  }

  beforeEach(() => {
    viewer = document.createElement("photo-viewer");
    document.body.append(viewer);
    currentPit = pit;
  });

  afterEach(() => {
    document.body.replaceChildren();
  });

  describe("mounting and initialization", () => {
    it("creates its photo presentation when connected", () => {
      expect(viewer.id).toBe("photo-viewer");
      expect(viewer.getAttribute("data-test")).toBe("photo-viewer");
      expect(element("pit-photo")).not.toBeNull();
      expect(element("previous-photo")).not.toBeNull();
      expect(element("next-photo")).not.toBeNull();
      expect(element("no-photo-message")).not.toBeNull();
    });

    it("requires a current pit callback", () => {
      expect(() => viewer.initialize()).toThrow(
        "Photo viewer initialization requires a getCurrentPit function.",
      );
    });

    it("requires a connected element", () => {
      viewer.remove();

      expect(() => initialize()).toThrow(
        "Photo viewer must be connected before initialization.",
      );
    });

    it("validates image base URL and text options", () => {
      expect(() => initialize({ imageBaseUrl: 1 })).toThrow(
        "Photo viewer imageBaseUrl must be a string.",
      );
      expect(() => initialize({ text: null })).toThrow(TypeError);
      expect(() => initialize({ text: { previousPhotoLabel: " " } })).toThrow(
        'Photo viewer text "previousPhotoLabel" must be a non-empty string.',
      );
    });

    it("uses the default text", () => {
      expect(resolvePhotoViewerText()).toEqual(DEFAULT_PHOTO_VIEWER_TEXT);
    });
  });

  describe("photo presentation", () => {
    it("shows the most recent photo first and displays its metadata", () => {
      initialize();
      viewer.showPhoto(1);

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

    it("applies the configured image base URL and labels", () => {
      initialize({
        imageBaseUrl: "/configured/",
        text: {
          previousPhotoLabel: "Earlier photo",
          nextPhotoLabel: "Later photo",
          loadingPhotoMessage: "Loading image",
        },
      });
      viewer.showPhoto(1);

      expect(element("pit-photo").getAttribute("src")).toContain(
        "/configured/pit-1_20240201.jpg",
      );
      expect(element("previous-photo").getAttribute("aria-label")).toBe(
        "Earlier photo",
      );
      expect(element("next-photo").getAttribute("aria-label")).toBe(
        "Later photo",
      );
      expect(element("photo-loader").textContent).toBe("Loading image");
    });

    it("navigates photos with the previous and next controls", () => {
      initialize();
      viewer.showPhoto(1);

      element("previous-photo").click();
      expect(element("photo-count").textContent).toBe("Photo 1 of 2");

      element("next-photo").click();
      expect(element("photo-count").textContent).toBe("Photo 2 of 2");
    });

    it("wraps photo navigation at both ends", () => {
      initialize();
      viewer.showPhoto(1);

      element("next-photo").click();
      expect(element("photo-count").textContent).toBe("Photo 1 of 2");

      element("previous-photo").click();
      expect(element("photo-count").textContent).toBe("Photo 2 of 2");
    });

    it("disables photo navigation when only one photo is available", () => {
      currentPit = { ...pit, photos: ["pit-1_20240301.jpg"] };
      initialize();
      viewer.showPhoto(0);

      expect(element("previous-photo").disabled).toBe(true);
      expect(element("next-photo").disabled).toBe(true);
      expect(element("photo-controls").hidden).toBe(true);
      expect(element("photo-count").textContent).toBe("Photo 1 of 1");
    });

    it("shows the configured empty-photo message when no photos exist", () => {
      currentPit = { ...pit, photos: [] };
      initialize({ text: { noPhotosMessage: "No images for this pit" } });
      viewer.showPhoto(0);

      expect(element("no-photo-message").hidden).toBe(false);
      expect(element("no-photo-message").textContent).toBe(
        "No images for this pit",
      );
      expect(element("pit-photo").hasAttribute("src")).toBe(false);
      expect(element("photo-controls").hidden).toBe(true);
      expect(element("photo-count").hidden).toBe(true);
      expect(element("photo-loader").hidden).toBe(true);
    });

    it("shows a configured error message when the active image fails", () => {
      initialize({ text: { photoLoadErrorMessage: "Image unavailable" } });
      viewer.showPhoto(1);
      element("pit-photo").dispatchEvent(new Event("error"));

      expect(element("no-photo-message").textContent).toBe("Image unavailable");
      expect(element("no-photo-message").hidden).toBe(false);
      expect(element("pit-photo").hidden).toBe(true);
    });

    it("shows the image and hides the loader after the active image loads", () => {
      initialize();
      viewer.showPhoto(1);
      const image = element("pit-photo");

      image.dispatchEvent(new Event("load"));

      expect(image.hidden).toBe(false);
      expect(element("photo-loader").hidden).toBe(true);
      expect(element("no-photo-message").hidden).toBe(true);
    });

    it("ignores load and error events when the image source is not active", () => {
      initialize();
      viewer.showPhoto(1);
      const image = element("pit-photo");

      image.src = "/stale-image.jpg";
      image.dispatchEvent(new Event("load"));
      image.dispatchEvent(new Event("error"));

      expect(element("no-photo-message").hidden).toBe(true);
      expect(element("photo-loader").hidden).toBe(false);
    });
    it("updates the presentation when the current pit changes", () => {
      initialize();
      viewer.showPhoto(1);
      currentPit = {
        ...pit,
        id: "pit-3",
        name: { common: "Pit 3" },
        photos: ["pit-3_20240301.jpg"],
      };
      viewer.showPhoto(0);

      expect(element("photo-count").textContent).toBe("Photo 1 of 1");
      expect(element("pit-photo").getAttribute("src")).toContain(
        "pit-3_20240301.jpg",
      );
      expect(element("photo-controls").hidden).toBe(true);
    });
  });

  describe("lifecycle and cleanup", () => {
    it("removes listeners and clears the active image when destroyed", () => {
      initialize();
      viewer.showPhoto(1);
      const nextPhoto = element("next-photo");

      viewer.destroy();
      nextPhoto.click();

      expect(viewer.eventListenerController).toBeNull();
      expect(element("pit-photo").hasAttribute("src")).toBe(false);
    });

    it("is safe to destroy more than once", () => {
      initialize();

      expect(() => {
        viewer.destroy();
        viewer.destroy();
      }).not.toThrow();
    });

    it("replaces event handlers when initialized again", () => {
      initialize();
      viewer.showPhoto(1);
      const oldController = viewer.eventListenerController;

      initialize({ text: { nextPhotoLabel: "Next image" } });
      viewer.showPhoto(1);
      element("next-photo").click();

      expect(oldController.signal.aborted).toBe(true);
      expect(element("photo-count").textContent).toBe("Photo 1 of 2");
    });

    it("resets accessible labels when disconnected and reconnected", () => {
      initialize({
        text: {
          previousPhotoLabel: "Earlier image",
          nextPhotoLabel: "Later image",
          loadingPhotoMessage: "Loading image",
        },
      });

      const previousPhoto = element("previous-photo");
      const nextPhoto = element("next-photo");
      const loader = element("photo-loader");

      viewer.remove();

      expect(previousPhoto.getAttribute("aria-label")).toBe(
        "Previous photograph",
      );
      expect(nextPhoto.getAttribute("aria-label")).toBe("Next photograph");
      expect(loader.textContent).toBe("Loading photograph…");

      document.body.append(viewer);

      expect(previousPhoto.getAttribute("aria-label")).toBe(
        "Previous photograph",
      );
      expect(nextPhoto.getAttribute("aria-label")).toBe("Next photograph");
      expect(loader.textContent).toBe("Loading photograph…");
    });

    it("requires explicit initialization after reconnection", () => {
      const onCurrentPit = () => currentPit;
      initialize({ getCurrentPit: onCurrentPit });
      viewer.remove();
      document.body.append(viewer);

      element("next-photo").click();
      expect(element("photo-count").textContent).toBe("");

      initialize({ getCurrentPit: onCurrentPit });
      viewer.showPhoto(1);
      element("next-photo").click();

      expect(element("photo-count").textContent).toBe("Photo 1 of 2");
    });

    it("preserves the current initialization when text is invalid", () => {
      initialize();
      viewer.showPhoto(1);

      expect(() => initialize({ text: { nextPhotoLabel: " " } })).toThrow(
        TypeError,
      );

      element("next-photo").click();

      expect(element("photo-count").textContent).toBe("Photo 1 of 2");
    });

    it("removes interaction listeners when disconnected", () => {
      initialize();
      viewer.showPhoto(1);
      const nextPhoto = element("next-photo");

      viewer.remove();
      nextPhoto.click();

      expect(viewer.eventListenerController).toBeNull();
      expect(element("pit-photo").hasAttribute("src")).toBe(false);
    });
  });
});
