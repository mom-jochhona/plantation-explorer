import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../../../lib/components/photo-viewer/photo-viewer.js";

describe("PhotoViewer", () => {
  const pit = {
    id: "pit-1",
    name: { common: "Pit 1" },
    plantationDate: "20240101",
    photos: ["pit-1_20240101.jpg", "pit-1_20240201.jpg"],
  };
  let photoViewer;
  let currentPit;

  function initialize(options = {}) {
    // The callback closes over the variable, so it reads the latest assigned pit each time it is called.
    return photoViewer.initialize({
      getCurrentPit: () => currentPit,
      ...options,
    });
  }

  beforeEach(() => {
    photoViewer = document.createElement("photo-viewer");
    document.body.append(photoViewer);
    currentPit = pit;
  });

  afterEach(() => {
    document.body.replaceChildren();
  });

  describe("mounting and initialization", () => {
    it("creates its photo presentation when connected", () => {
      expect(
        photoViewer.querySelector('[data-test="pit-photo"]'),
      ).not.toBeNull();
      expect(
        photoViewer.querySelector('[data-test="previous-photo"]'),
      ).not.toBeNull();
      expect(
        photoViewer.querySelector('[data-test="next-photo"]'),
      ).not.toBeNull();
      expect(
        photoViewer.querySelector('[data-test="no-photo-message"]'),
      ).not.toBeNull();
      expect(photoViewer.classList.contains("pe-photo-viewer")).toBe(true);
    });

    it("requires a current pit callback", () => {
      expect(() => photoViewer.initialize()).toThrow(
        "Photo viewer initialization requires a getCurrentPit function.",
      );
    });

    it("requires a connected element", () => {
      photoViewer.remove();

      expect(() => initialize()).toThrow(
        "Photo viewer must be connected before initialization.",
      );
    });

    it("validates the image base URL", () => {
      expect(() => initialize({ imageBaseUrl: 1 })).toThrow(
        "Photo viewer imageBaseUrl must be a string.",
      );
    });

    it("applies configured string attributes during initialization", () => {
      photoViewer.setAttribute("previous-photo-label", "Earlier photo");
      photoViewer.setAttribute("next-photo-label", "Later photo");

      initialize();

      expect(
        photoViewer
          .querySelector('[data-test="previous-photo"]')
          .getAttribute("aria-label"),
      ).toBe("Earlier photo");
      expect(
        photoViewer
          .querySelector('[data-test="next-photo"]')
          .getAttribute("aria-label"),
      ).toBe("Later photo");
    });

    it("uses the default text", () => {
      initialize();

      expect(
        photoViewer
          .querySelector('[data-test="previous-photo"]')
          .getAttribute("aria-label"),
      ).toBe("Previous photograph");
      expect(
        photoViewer
          .querySelector('[data-test="next-photo"]')
          .getAttribute("aria-label"),
      ).toBe("Next photograph");
      expect(
        photoViewer.querySelector('[data-test="photo-loader"]').textContent,
      ).toBe("Loading photograph…");
      expect(
        photoViewer.querySelector('[data-test="no-photo-message"]').textContent,
      ).toBe("No photographs are linked to this pit yet.");
    });
  });

  describe("photo presentation", () => {
    it("shows the most recent photo first and displays its metadata", () => {
      initialize();
      photoViewer.showPhoto(1);

      expect(
        photoViewer
          .querySelector('[data-test="pit-photo"]')
          .getAttribute("src"),
      ).toContain("pit-1_20240201.jpg");
      expect(photoViewer.querySelector('[data-test="pit-photo"]').alt).toBe(
        "Photograph of Pit 1, pit pit-1, image 2 of 2.",
      );
      expect(
        photoViewer.querySelector('[data-test="photo-count"]').textContent,
      ).toBe("Photo 2 of 2");
      expect(
        photoViewer.querySelector('[data-test="photo-date"]').textContent,
      ).toBe("Feb 01, 2024");
      expect(
        photoViewer.querySelector('[data-test="photo-age"]').textContent,
      ).toBe("1 month");
      expect(
        photoViewer.querySelector('[data-test="photo-loader"]').hidden,
      ).toBe(false);
      expect(
        photoViewer.querySelector('[data-test="photo-controls"]').hidden,
      ).toBe(false);
    });
    it("applies the configured image base URL and attribute labels", () => {
      photoViewer.setAttribute("previous-photo-label", "Earlier photo");
      photoViewer.setAttribute("next-photo-label", "Later photo");
      photoViewer.setAttribute("loading-photo-message", "Loading image");
      photoViewer.setAttribute(
        "photo-alt-template",
        "Image {photoNumber}/{photoCount} for {pitName} ({pitId})",
      );
      photoViewer.setAttribute(
        "photo-count-template",
        "{photoNumber} of {photoCount}",
      );
      photoViewer.remove();
      document.body.append(photoViewer);

      initialize({ imageBaseUrl: "/configured/" });
      photoViewer.showPhoto(1);

      expect(
        photoViewer
          .querySelector('[data-test="pit-photo"]')
          .getAttribute("src"),
      ).toContain("/configured/pit-1_20240201.jpg");
      expect(
        photoViewer
          .querySelector('[data-test="previous-photo"]')
          .getAttribute("aria-label"),
      ).toBe("Earlier photo");
      expect(
        photoViewer
          .querySelector('[data-test="next-photo"]')
          .getAttribute("aria-label"),
      ).toBe("Later photo");
      expect(
        photoViewer.querySelector('[data-test="photo-loader"]').textContent,
      ).toBe("Loading image");
      expect(photoViewer.querySelector('[data-test="pit-photo"]').alt).toBe(
        "Image 2/2 for Pit 1 (pit-1)",
      );
      expect(
        photoViewer.querySelector('[data-test="photo-count"]').textContent,
      ).toBe("2 of 2");
    });

    it("navigates photos with the previous and next controls", () => {
      initialize();
      photoViewer.showPhoto(1);

      photoViewer.querySelector('[data-test="previous-photo"]').click();
      expect(
        photoViewer.querySelector('[data-test="photo-count"]').textContent,
      ).toBe("Photo 1 of 2");

      photoViewer.querySelector('[data-test="next-photo"]').click();
      expect(
        photoViewer.querySelector('[data-test="photo-count"]').textContent,
      ).toBe("Photo 2 of 2");
    });

    it("wraps photo navigation at both ends", () => {
      initialize();
      photoViewer.showPhoto(1);

      photoViewer.querySelector('[data-test="next-photo"]').click();
      expect(
        photoViewer.querySelector('[data-test="photo-count"]').textContent,
      ).toBe("Photo 1 of 2");

      photoViewer.querySelector('[data-test="previous-photo"]').click();
      expect(
        photoViewer.querySelector('[data-test="photo-count"]').textContent,
      ).toBe("Photo 2 of 2");
    });

    it("disables photo navigation when only one photo is available", () => {
      currentPit = { ...pit, photos: ["pit-1_20240301.jpg"] };
      initialize();
      photoViewer.showPhoto(0);

      expect(
        photoViewer.querySelector('[data-test="previous-photo"]').disabled,
      ).toBe(true);
      expect(
        photoViewer.querySelector('[data-test="next-photo"]').disabled,
      ).toBe(true);
      expect(
        photoViewer.querySelector('[data-test="photo-controls"]').hidden,
      ).toBe(true);
      expect(
        photoViewer.querySelector('[data-test="photo-count"]').textContent,
      ).toBe("Photo 1 of 1");
    });

    it("shows the configured empty-photo message when no photos exist", () => {
      currentPit = { ...pit, photos: [] };
      photoViewer.setAttribute("no-photos-message", "No images for this pit");
      photoViewer.remove();
      document.body.append(photoViewer);
      initialize();
      photoViewer.showPhoto(0);

      expect(
        photoViewer.querySelector('[data-test="no-photo-message"]').hidden,
      ).toBe(false);
      expect(
        photoViewer.querySelector('[data-test="no-photo-message"]').textContent,
      ).toBe("No images for this pit");
      expect(
        photoViewer
          .querySelector('[data-test="pit-photo"]')
          .hasAttribute("src"),
      ).toBe(false);
      expect(
        photoViewer.querySelector('[data-test="photo-controls"]').hidden,
      ).toBe(true);
      expect(
        photoViewer.querySelector('[data-test="photo-count"]').hidden,
      ).toBe(true);
      expect(
        photoViewer.querySelector('[data-test="photo-loader"]').hidden,
      ).toBe(true);
    });

    it("shows a configured error message when the active image fails", () => {
      photoViewer.setAttribute("photo-load-error-message", "Image unavailable");
      photoViewer.remove();
      document.body.append(photoViewer);
      initialize();
      photoViewer.showPhoto(1);
      photoViewer
        .querySelector('[data-test="pit-photo"]')
        .dispatchEvent(new Event("error"));

      expect(
        photoViewer.querySelector('[data-test="no-photo-message"]').textContent,
      ).toBe("Image unavailable");
      expect(
        photoViewer.querySelector('[data-test="no-photo-message"]').hidden,
      ).toBe(false);
      expect(photoViewer.querySelector('[data-test="pit-photo"]').hidden).toBe(
        true,
      );
    });

    it("shows the image and hides the loader after the active image loads", () => {
      initialize();
      photoViewer.showPhoto(1);
      const image = photoViewer.querySelector('[data-test="pit-photo"]');

      image.dispatchEvent(new Event("load"));

      expect(image.hidden).toBe(false);
      expect(
        photoViewer.querySelector('[data-test="photo-loader"]').hidden,
      ).toBe(true);
      expect(
        photoViewer.querySelector('[data-test="no-photo-message"]').hidden,
      ).toBe(true);
    });

    it("ignores load and error events when the image source is not active", () => {
      initialize();
      photoViewer.showPhoto(1);
      const image = photoViewer.querySelector('[data-test="pit-photo"]');

      image.src = "/stale-image.jpg";
      image.dispatchEvent(new Event("load"));
      image.dispatchEvent(new Event("error"));

      expect(
        photoViewer.querySelector('[data-test="no-photo-message"]').hidden,
      ).toBe(true);
      expect(
        photoViewer.querySelector('[data-test="photo-loader"]').hidden,
      ).toBe(false);
    });

    it("replaces listeners and resets the current presentation", () => {
      initialize();
      photoViewer.showPhoto(1);
      const oldController = photoViewer.eventListenerController;

      initialize({ imageBaseUrl: "/updated" });

      expect(oldController.signal.aborted).toBe(true);
      expect(
        photoViewer.querySelector('[data-test="photo-count"]').textContent,
      ).toBe("");
      expect(
        photoViewer
          .querySelector('[data-test="pit-photo"]')
          .hasAttribute("src"),
      ).toBe(false);
      expect(photoViewer.eventListenerController.signal.aborted).toBe(false);
    });

    it("updates the presentation when the current pit changes", () => {
      initialize();
      photoViewer.showPhoto(1);
      currentPit = {
        ...pit,
        id: "pit-3",
        name: { common: "Pit 3" },
        photos: ["pit-3_20240301.jpg"],
      };
      photoViewer.showPhoto(0);

      expect(
        photoViewer.querySelector('[data-test="photo-count"]').textContent,
      ).toBe("Photo 1 of 1");
      expect(
        photoViewer
          .querySelector('[data-test="pit-photo"]')
          .getAttribute("src"),
      ).toContain("pit-3_20240301.jpg");
      expect(
        photoViewer.querySelector('[data-test="photo-controls"]').hidden,
      ).toBe(true);
    });
  });

  describe("lifecycle and cleanup", () => {
    it("removes listeners and clears the active image when destroyed", () => {
      initialize();
      photoViewer.showPhoto(1);
      const nextPhoto = photoViewer.querySelector('[data-test="next-photo"]');

      photoViewer.destroy();
      nextPhoto.click();

      expect(photoViewer.eventListenerController).toBeNull();
      expect(
        photoViewer
          .querySelector('[data-test="pit-photo"]')
          .hasAttribute("src"),
      ).toBe(false);
    });

    it("is safe to destroy more than once", () => {
      initialize();

      expect(() => {
        photoViewer.destroy();
        photoViewer.destroy();
      }).not.toThrow();
    });

    it("replaces event handlers when initialized again", () => {
      initialize();
      photoViewer.showPhoto(1);
      const oldController = photoViewer.eventListenerController;

      initialize();
      photoViewer.showPhoto(1);
      photoViewer.querySelector('[data-test="next-photo"]').click();

      expect(oldController.signal.aborted).toBe(true);
      expect(
        photoViewer.querySelector('[data-test="photo-count"]').textContent,
      ).toBe("Photo 1 of 2");
    });

    it("reapplies attribute labels when reconnected", () => {
      photoViewer.setAttribute("previous-photo-label", "Earlier image");
      photoViewer.setAttribute("next-photo-label", "Later image");
      photoViewer.setAttribute("loading-photo-message", "Loading image");
      photoViewer.remove();
      document.body.append(photoViewer);
      initialize();

      const previousPhoto = photoViewer.querySelector(
        '[data-test="previous-photo"]',
      );
      const nextPhoto = photoViewer.querySelector('[data-test="next-photo"]');
      const loader = photoViewer.querySelector('[data-test="photo-loader"]');

      photoViewer.remove();

      expect(previousPhoto.getAttribute("aria-label")).toBe(
        "Previous photograph",
      );
      expect(nextPhoto.getAttribute("aria-label")).toBe("Next photograph");
      expect(loader.textContent).toBe("Loading photograph…");

      document.body.append(photoViewer);

      expect(previousPhoto.getAttribute("aria-label")).toBe("Earlier image");
      expect(nextPhoto.getAttribute("aria-label")).toBe("Later image");
      expect(loader.textContent).toBe("Loading image");
    });

    it("requires explicit initialization after reconnection", () => {
      const onCurrentPit = () => currentPit;
      initialize({ getCurrentPit: onCurrentPit });
      photoViewer.remove();
      document.body.append(photoViewer);

      photoViewer.querySelector('[data-test="next-photo"]').click();
      expect(
        photoViewer.querySelector('[data-test="photo-count"]').textContent,
      ).toBe("");

      initialize({ getCurrentPit: onCurrentPit });
      photoViewer.showPhoto(1);
      photoViewer.querySelector('[data-test="next-photo"]').click();

      expect(
        photoViewer.querySelector('[data-test="photo-count"]').textContent,
      ).toBe("Photo 1 of 2");
    });

    it("preserves the current initialization when new options are invalid", () => {
      initialize();
      photoViewer.showPhoto(1);

      expect(() => initialize({ getCurrentPit: null })).toThrow(
        "Photo viewer initialization requires a getCurrentPit function.",
      );

      photoViewer.querySelector('[data-test="next-photo"]').click();

      expect(
        photoViewer.querySelector('[data-test="photo-count"]').textContent,
      ).toBe("Photo 1 of 2");
    });

    it("removes interaction listeners when disconnected", () => {
      initialize();
      photoViewer.showPhoto(1);
      const nextPhoto = photoViewer.querySelector('[data-test="next-photo"]');

      photoViewer.remove();
      nextPhoto.click();

      expect(photoViewer.eventListenerController).toBeNull();
      expect(
        photoViewer
          .querySelector('[data-test="pit-photo"]')
          .hasAttribute("src"),
      ).toBe(false);
    });

    it("rolls back a failed initialization and can be initialized again", () => {
      const previousPhoto = photoViewer.querySelector(
        '[data-test="previous-photo"]',
      );
      vi.spyOn(previousPhoto, "addEventListener").mockImplementationOnce(() => {
        throw new Error("Photo listener registration failed.");
      });

      expect(() => initialize()).toThrow("Photo listener registration failed.");

      expect(photoViewer.eventListenerController).toBeNull();
      expect(photoViewer.options.getCurrentPit).toBeNull();
      expect(photoViewer.documentRef).toBeNull();
      expect(photoViewer.elements).not.toBeNull();
      expect(
        photoViewer
          .querySelector('[data-test="pit-photo"]')
          .hasAttribute("src"),
      ).toBe(false);

      initialize();
      photoViewer.showPhoto(0);

      expect(photoViewer.eventListenerController.signal.aborted).toBe(false);
      expect(
        photoViewer.querySelector('[data-test="photo-count"]').textContent,
      ).toBe("Photo 1 of 2");
    });
  });
});
