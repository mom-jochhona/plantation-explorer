import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { validatePits } from "./validate-pits.js";

const validPit = {
  id: "P1",
  coordinates: { x: 10.5, y: 20.5 },
  photos: ["photo1.webp"],
  status: "healthy",
  location: { section: "R1", position: 1 },
  name: {
    common: "Mahua",
    scientific: "Madhuca longifolia",
  },
  plantationDate: "20260826",
  observation: {},
  type: "Big Tree",
  purposes: ["Sacred", "Fruit"],
};

describe("validatePits", () => {
  it("accepts structurally valid pit records without prescribing vocabulary", () => {
    const pit = {
      ...validPit,
      status: "consumer-defined-status",
      type: "Consumer-defined type",
      purposes: ["Consumer-defined purpose"],
    };

    assert.deepEqual(validatePits([pit]), []);
  });

  it("accepts empty pits without plant names when the consumer permits them", () => {
    const pit = { ...validPit, id: "P2", status: "empty" };
    delete pit.name;

    assert.deepEqual(validatePits([pit]), []);
  });

  it("rejects duplicate IDs", () => {
    const errors = validatePits([validPit, { ...validPit }]);

    assert.ok(errors.includes("P1: duplicate id"));
  });

  it("rejects missing required fields", () => {
    const pit = { ...validPit };
    delete pit.photos;

    const errors = validatePits([pit]);

    assert.ok(errors.includes("P1.photos: missing required field"));
  });

  it("rejects invalid field types", () => {
    const pit = {
      ...validPit,
      coordinates: { x: "10.5", y: 20.5 },
    };

    const errors = validatePits([pit]);

    assert.ok(errors.includes("P1.coordinates.x: expected a number"));
  });

  it("rejects unexpected top-level and nested fields", () => {
    const pit = {
      ...validPit,
      unexpected: true,
      coordinates: { x: 10.5, y: 20.5, z: 1 },
    };

    const errors = validatePits([pit]);

    assert.ok(errors.includes("P1.unexpected: unexpected field"));
    assert.ok(errors.includes("P1.coordinates.z: unexpected field"));
  });
});
