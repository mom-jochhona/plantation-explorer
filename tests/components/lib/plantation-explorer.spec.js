import { afterEach, describe, expect, it, vi } from "vitest";
import "../../../lib/components/map/map.js";
import "../../../lib/components/plantation-explorer/plantation-explorer.js";

function createPlantationExplorer() {
  const root = document.createElement("plantation-explorer");
  root.innerHTML = `
    <map-component>
      <svg viewBox="0 0 1000 800">
        <rect width="1000" height="800" />
      </svg>
    </map-component>
  `;
  document.body.append(root);
  return root;
}

const pits = [
  { id: "healthy-pit", status: "healthy", coordinates: { x: 100, y: 100 } },
  { id: "weak-pit", status: "weak", coordinates: { x: 200, y: 200 } },
];

describe("PlantationExplorer", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("mounts its map component when connected", () => {
    const root = createPlantationExplorer();

    expect(root.querySelector('[data-test="map"]')).not.toBeNull();
  });

  it("does not mount its child map component directly", () => {
    const root = document.createElement("plantation-explorer");
    const mapComponent = document.createElement("map-component");
    mapComponent.innerHTML =
      '<svg viewBox="0 0 1000 800"><rect width="1000" height="800" /></svg>';
    const mount = vi.spyOn(mapComponent, "mount");

    root.append(mapComponent);
    document.body.append(root);

    expect(mount).toHaveBeenCalledOnce();
  });

  it("initializes the map component with the supplied options", () => {
    const root = createPlantationExplorer();
    const onPitSelect = vi.fn();

    root.initialize({ pits, onPitSelect });

    const marker = root.querySelector('[data-test-id="healthy-pit"]');

    expect(marker).not.toBeNull();

    marker.dispatchEvent(new MouseEvent("click", { bubbles: true }));

    expect(onPitSelect).toHaveBeenCalledOnce();
    expect(onPitSelect).toHaveBeenCalledWith(0);
  });

  it("delegates pit marker focus to its map component", () => {
    const root = createPlantationExplorer();

    root.initialize({ pits, onPitSelect: vi.fn() });
    const marker = root.querySelector('[data-test-id="weak-pit"]');
    const focus = vi.spyOn(marker, "focus");

    expect(root.focusPit(1)).toBe(true);
    expect(focus).toHaveBeenCalledOnce();
    expect(root.focusPit(99)).toBe(false);
  });

  it("rejects pit focus after destruction", () => {
    const root = createPlantationExplorer();

    root.initialize({ pits, onPitSelect: vi.fn() });
    root.destroy();

    expect(() => root.focusPit(0)).toThrow(
      "Plantation explorer must be initialized before focusing a pit.",
    );
  });

  it("updates the map component with the supplied pits", () => {
    const root = createPlantationExplorer();

    root.initialize({ pits, onPitSelect: vi.fn() });

    const updatedPits = [
      {
        id: "new-pit",
        status: "healthy",
        coordinates: { x: 300, y: 300 },
      },
    ];

    root.updatePits(updatedPits);

    expect(root.querySelector('[data-test-id="healthy-pit"]')).toBeNull();
    expect(root.querySelector('[data-test-id="new-pit"]')).not.toBeNull();
  });

  it("destroys its map component and clears the reference", () => {
    const root = createPlantationExplorer();
    const mapComponent = root.mapComponent;
    const destroy = vi.spyOn(mapComponent, "destroy");

    root.destroy();

    expect(destroy).toHaveBeenCalledOnce();
    expect(root.mapComponent).toBeNull();
    expect(() => root.destroy()).not.toThrow();
  });

  it("requires mounting again before initialization after explicit destruction", () => {
    const root = createPlantationExplorer();
    const onPitSelect = vi.fn();
    const options = { pits, onPitSelect };

    root.initialize(options);
    root.destroy();

    expect(() => root.initialize(options)).toThrow(
      "Plantation explorer must be mounted before initialization.",
    );

    root.remove();
    document.body.append(root);
    root.initialize(options);

    expect(root.querySelectorAll('[data-test="pit-marker"]')).toHaveLength(2);

    root
      .querySelector('[data-test-id="healthy-pit"]')
      .dispatchEvent(new MouseEvent("click", { bubbles: true }));

    expect(onPitSelect).toHaveBeenCalledOnce();
    expect(onPitSelect).toHaveBeenCalledWith(0);
  });

  it("reinitializes without retaining the previous callback or duplicating markers", () => {
    const root = createPlantationExplorer();
    const previousOnPitSelect = vi.fn();
    const nextOnPitSelect = vi.fn();

    root.initialize({ pits, onPitSelect: previousOnPitSelect });
    root.initialize({ pits, onPitSelect: nextOnPitSelect });

    expect(root.querySelectorAll('[data-test="pit-marker"]')).toHaveLength(2);

    root
      .querySelector('[data-test-id="healthy-pit"]')
      .dispatchEvent(new MouseEvent("click", { bubbles: true }));

    expect(previousOnPitSelect).not.toHaveBeenCalled();
    expect(nextOnPitSelect).toHaveBeenCalledOnce();
    expect(nextOnPitSelect).toHaveBeenCalledWith(0);
  });

  it("requires explicit initialization after reconnection", () => {
    const root = createPlantationExplorer();
    const mapComponent = root.querySelector("map-component");
    const options = { pits, onPitSelect: vi.fn() };

    root.initialize(options);
    root.remove();

    expect(root.mapComponent).toBeNull();
    expect(root.querySelector('[data-test="pit-marker"]')).toBeNull();

    document.body.append(root);

    expect(root.mapComponent).toBe(mapComponent);
    expect(root.querySelector('[data-test="pit-marker"]')).toBeNull();

    root.initialize(options);

    expect(root.querySelectorAll('[data-test="pit-marker"]')).toHaveLength(2);
  });

  it("rejects initialization while disconnected", () => {
    const root = createPlantationExplorer();
    const options = { pits, onPitSelect: vi.fn() };

    root.remove();

    expect(() => root.initialize(options)).toThrow(
      "Plantation explorer must be connected before initialization.",
    );
  });

  it("rejects pit updates after destruction", () => {
    const root = createPlantationExplorer();

    root.initialize({ pits, onPitSelect: vi.fn() });
    root.destroy();

    expect(() => root.updatePits([])).toThrow(
      "Plantation explorer must be initialized before updating pits.",
    );
  });
  it("rejects a second plantation explorer in the document", () => {
    const root = createPlantationExplorer();
    const duplicate = document.createElement("plantation-explorer");
    duplicate.mount = () => {};
    document.body.append(duplicate);

    expect(() => root.mount()).toThrow(
      "Only one <plantation-explorer> may exist in the DOM.",
    );
    expect(() => root.initialize({ pits, onPitSelect: vi.fn() })).toThrow(
      "Only one <plantation-explorer> may exist in the DOM.",
    );
  });
  it("preserves its mounted map and allows retry when map initialization fails", () => {
    const root = createPlantationExplorer();
    const mapComponent = root.mapComponent;
    const options = { pits, onPitSelect: vi.fn() };
    const initializeZoomControl = vi
      .spyOn(mapComponent.zoomControl, "initialize")
      .mockImplementationOnce(() => {
        throw new Error("Zoom control initialization failed.");
      });

    expect(() => root.initialize(options)).toThrow(
      "Zoom control initialization failed.",
    );

    expect(root.mapComponent).toBe(mapComponent);
    expect(mapComponent.eventListenerController).toBeNull();
    expect(mapComponent.pits).toEqual([]);
    expect(mapComponent.querySelector('[data-test="pit-marker"]')).toBeNull();

    initializeZoomControl.mockRestore();
    root.initialize(options);

    expect(root.mapComponent).toBe(mapComponent);
    expect(mapComponent.eventListenerController.signal.aborted).toBe(false);
    expect(
      mapComponent.querySelectorAll('[data-test="pit-marker"]'),
    ).toHaveLength(2);
  });
});
