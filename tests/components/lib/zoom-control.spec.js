import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "../../../lib/components/zoom-control/zoom-control.js";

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

  it("applies accessible labels from attributes", () => {
    zoomControl.setAttribute("group-aria-label", "Custom map controls");
    zoomControl.setAttribute("zoom-in-label", "Enlarge map");
    zoomControl.setAttribute("zoom-out-label", "Shrink map");
    zoomControl.setAttribute("reset-label", "Restore map view");

    zoomControl.remove();
    document.body.appendChild(zoomControl);

    zoomControl.initialize({
      onZoomIn: vi.fn(),
      onZoomOut: vi.fn(),
      onReset: vi.fn(),
    });

    const zoomInButton = zoomControl.querySelector('[data-test="zoom-in"]');
    const zoomOutButton = zoomControl.querySelector('[data-test="zoom-out"]');
    const resetButton = zoomControl.querySelector('[data-test="zoom-reset"]');

    expect(zoomControl.getAttribute("aria-label")).toBe("Custom map controls");
    expect(zoomInButton.getAttribute("aria-label")).toBe("Enlarge map");
    expect(zoomOutButton.getAttribute("aria-label")).toBe("Shrink map");
    expect(resetButton.getAttribute("aria-label")).toBe("Restore map view");
  });

  it("uses default accessible labels when attributes are not provided", () => {
    zoomControl.initialize({
      onZoomIn: vi.fn(),
      onZoomOut: vi.fn(),
      onReset: vi.fn(),
    });

    const zoomInButton = zoomControl.querySelector('[data-test="zoom-in"]');
    const zoomOutButton = zoomControl.querySelector('[data-test="zoom-out"]');
    const resetButton = zoomControl.querySelector('[data-test="zoom-reset"]');

    expect(zoomControl.getAttribute("aria-label")).toBe("Map zoom controls");
    expect(zoomInButton.getAttribute("aria-label")).toBe("Zoom in");
    expect(zoomOutButton.getAttribute("aria-label")).toBe("Zoom out");
    expect(resetButton.getAttribute("aria-label")).toBe("Reset zoom");
  });

  it("preserves accessible labels when disconnected and reconnected", () => {
    zoomControl.setAttribute("group-aria-label", "Custom map controls");
    zoomControl.setAttribute("zoom-in-label", "Enlarge map");
    zoomControl.setAttribute("zoom-out-label", "Shrink map");
    zoomControl.setAttribute("reset-label", "Restore map view");

    zoomControl.initialize({
      onZoomIn: vi.fn(),
      onZoomOut: vi.fn(),
      onReset: vi.fn(),
    });

    const zoomInButton = zoomControl.querySelector('[data-test="zoom-in"]');
    const zoomOutButton = zoomControl.querySelector('[data-test="zoom-out"]');
    const resetButton = zoomControl.querySelector('[data-test="zoom-reset"]');

    zoomControl.remove();
    document.body.appendChild(zoomControl);

    expect(zoomControl.getAttribute("aria-label")).toBe("Custom map controls");
    expect(zoomInButton.getAttribute("aria-label")).toBe("Enlarge map");
    expect(zoomOutButton.getAttribute("aria-label")).toBe("Shrink map");
    expect(resetButton.getAttribute("aria-label")).toBe("Restore map view");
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

  it("resets runtime state without clearing mounted controls", () => {
    const onZoomIn = vi.fn();
    const zoomInButton = zoomControl.querySelector('[data-test="zoom-in"]');

    zoomControl.initialize({
      onZoomIn,
      onZoomOut: vi.fn(),
      onReset: vi.fn(),
    });

    zoomControl.resetRuntimeState();
    zoomInButton.click();

    expect(onZoomIn).not.toHaveBeenCalled();
    expect(zoomControl.zoomInButton).toBe(zoomInButton);

    zoomControl.initialize({
      onZoomIn,
      onZoomOut: vi.fn(),
      onReset: vi.fn(),
    });
    zoomInButton.click();

    expect(onZoomIn).toHaveBeenCalledOnce();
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

  it("rolls back a failed initialization and can be initialized again", () => {
    const onZoomIn = vi.fn();
    const zoomInButton = zoomControl.querySelector('[data-test="zoom-in"]');
    vi.spyOn(zoomInButton, "addEventListener").mockImplementationOnce(() => {
      throw new Error("Zoom listener registration failed.");
    });

    expect(() =>
      zoomControl.initialize({
        onZoomIn,
        onZoomOut: vi.fn(),
        onReset: vi.fn(),
      }),
    ).toThrow("Zoom listener registration failed.");

    expect(zoomControl.eventListenerController).toBeNull();
    expect(zoomControl.onZoomIn).toBeNull();
    expect(zoomControl.zoomInButton).toBe(zoomInButton);

    zoomControl.initialize({
      onZoomIn,
      onZoomOut: vi.fn(),
      onReset: vi.fn(),
    });
    zoomInButton.click();

    expect(onZoomIn).toHaveBeenCalledOnce();
  });
});
