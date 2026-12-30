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

  it("requires explicit initialization after reconnection", () => {
    const root = createPlantationExplorer();
    const options = { pits, onPitSelect: vi.fn() };

    root.initialize(options);
    root.remove();

    expect(root.querySelector('[data-test="pit-marker"]')).toBeNull();

    document.body.append(root);

    expect(root.querySelector('[data-test="pit-marker"]')).toBeNull();

    root.initialize(options);

    expect(root.querySelectorAll('[data-test="pit-marker"]')).toHaveLength(2);
  });
});
