import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { readPitsCsv } from "../../../../scripts/data/read-pits-csv.mjs";

describe("readPitsCsv", () => {
  it("reads the pit records from the CSV source", async () => {
    const pits = await readPitsCsv();

    assert.equal(pits.length, 152);
    assert.deepEqual(pits[0], {
      id: "AVENUE-1",
      coordinates: { x: 262.53, y: 521.9 },
      photos: ["AVENUE-1_20261123.webp"],
      status: "healthy",
      location: { section: "AVENUE", position: 1 },
      plantationDate: "20251225",
      observation: {},
      type: "Small Tree",
      purposes: ["Flower (Showy)"],
      name: { common: "Kanchan", scientific: "Bauhinia variegata" },
    });
  });

  it("preserves empty pits without plant names", async () => {
    const pits = await readPitsCsv();
    const emptyPit = pits.find((pit) => pit.id === "R4-2");

    assert.equal(emptyPit.status, "empty");
    assert.equal(Object.hasOwn(emptyPit, "name"), false);
  });
});
