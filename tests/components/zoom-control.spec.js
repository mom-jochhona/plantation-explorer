import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../../lib/components/zoom-control/zoom-control.js";

describe("ZoomControl", () => {
  let zoomControl;

  beforeEach(() => {
    zoomControl = document.createElement("zoom-control");
    document.body.appendChild(zoomControl);
  });

  afterEach(() => {
    document.body.replaceChildren();
  });

  it("requires the element to be connected before initialization", () => {
    zoomControl.remove();

    expect(() =>
      zoomControl.initialize({
        onZoomIn: vi.fn(),
        onZoomOut: vi.fn(),
        onReset: vi.fn(),
      }),
    ).toThrow("Zoom control must be connected before initialization.");
  });

  it("requires explicit initialization after reconnection", () => {
    const onZoomIn = vi.fn();
    const onZoomOut = vi.fn();
    const onReset = vi.fn();

    zoomControl.initialize({ onZoomIn, onZoomOut, onReset });
    zoomControl.remove();
    document.body.appendChild(zoomControl);

    zoomControl.querySelector('[data-test="zoom-in"]').click();
    zoomControl.querySelector('[data-test="zoom-out"]').click();
    zoomControl.querySelector('[data-test="zoom-reset"]').click();

    expect(onZoomIn).not.toHaveBeenCalled();
    expect(onZoomOut).not.toHaveBeenCalled();
    expect(onReset).not.toHaveBeenCalled();

    zoomControl.initialize({ onZoomIn, onZoomOut, onReset });

    zoomControl.querySelector('[data-test="zoom-in"]').click();
    zoomControl.querySelector('[data-test="zoom-out"]').click();
    zoomControl.querySelector('[data-test="zoom-reset"]').click();

    expect(onZoomIn).toHaveBeenCalledOnce();
    expect(onZoomOut).toHaveBeenCalledOnce();
    expect(onReset).toHaveBeenCalledOnce();
  });

  it("removes its listeners when disconnected", () => {
    const onZoomIn = vi.fn();

    zoomControl.initialize({
      onZoomIn,
      onZoomOut: vi.fn(),
      onReset: vi.fn(),
    });

    const zoomInButton = zoomControl.querySelector('[data-test="zoom-in"]');
    zoomControl.remove();
    zoomInButton.click();

    expect(onZoomIn).not.toHaveBeenCalled();
  });

  it("replaces callbacks when initialized again", () => {
    const firstOnZoomIn = vi.fn();
    const secondOnZoomIn = vi.fn();
    const callbacks = {
      onZoomOut: vi.fn(),
      onReset: vi.fn(),
    };

    zoomControl.initialize({
      onZoomIn: firstOnZoomIn,
      ...callbacks,
    });
    zoomControl.initialize({
      onZoomIn: secondOnZoomIn,
      ...callbacks,
    });

    zoomControl.querySelector('[data-test="zoom-in"]').click();

    expect(firstOnZoomIn).not.toHaveBeenCalled();
    expect(secondOnZoomIn).toHaveBeenCalledOnce();
  });

  it("preserves the current initialization when new callbacks are invalid", () => {
    const onZoomIn = vi.fn();

    zoomControl.initialize({
      onZoomIn,
      onZoomOut: vi.fn(),
      onReset: vi.fn(),
    });

    expect(() =>
      zoomControl.initialize({
        onZoomIn: vi.fn(),
        onZoomOut: vi.fn(),
        onReset: null,
      }),
    ).toThrow(
      "Zoom control requires onZoomIn, onZoomOut, and onReset callbacks.",
    );

    zoomControl.querySelector('[data-test="zoom-in"]').click();

    expect(onZoomIn).toHaveBeenCalledOnce();
  });
});
