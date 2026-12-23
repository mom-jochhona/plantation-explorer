import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

import { validatePits } from "../../../../lib/data/validate-pits.js";

describe("validatePits", () => {
  let validPit;

  beforeEach(() => {
    validPit = {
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
      type: "Big Tree",
      purposes: ["Sacred", "Fruit"],
    };
  });

  it("accepts structurally valid pit records without prescribing vocabulary", () => {
    validPit.status = "consumer-defined-status";
    validPit.type = "Consumer-defined type";
    validPit.purposes = ["Consumer-defined purpose"];

    assert.deepEqual(validatePits([validPit]), []);
  });

  it("accepts empty pits without plant names when the consumer permits them", () => {
    validPit.id = "P2";
    validPit.status = "empty";
    delete validPit.name;

    assert.deepEqual(validatePits([validPit]), []);
  });

  it("rejects duplicate IDs", () => {
    const errors = validatePits([validPit, { ...validPit }]);

    assert.ok(errors.includes("P1: duplicate id"));
  });

  it("rejects malformed records without throwing or stopping validation", () => {
    const errors = validatePits([null, "not a pit", [], validPit]);

    assert.deepEqual(errors, [
      "(unknown id): expected an object",
      "(unknown id): expected an object",
      "(unknown id): expected an object",
    ]);
  });

  it("rejects missing required fields", () => {
    delete validPit.photos;

    const errors = validatePits([validPit]);

    assert.ok(errors.includes("P1.photos: missing required field"));
  });

  it("rejects invalid field types", () => {
    validPit.coordinates.x = "10.5";

    const errors = validatePits([validPit]);

    assert.ok(errors.includes("P1.coordinates.x: expected a number"));
  });

  it("rejects unexpected top-level fields", () => {
    validPit.unexpected = true;

    const errors = validatePits([validPit]);

    assert.ok(errors.includes("P1.unexpected: unexpected field"));
  });

  it("rejects legacy observation, remark, and overrides fields", () => {
    validPit.observation = {};
    validPit.remark = { title: "Action required" };
    validPit.overrides = { fill: "#ff0000" };

    const errors = validatePits([validPit]);

    assert.ok(errors.includes("P1.observation: unexpected field"));
    assert.ok(errors.includes("P1.remark: unexpected field"));
    assert.ok(errors.includes("P1.overrides: unexpected field"));
  });

  it("rejects unexpected nested fields", () => {
    validPit.coordinates.z = 1;

    const errors = validatePits([validPit]);

    assert.ok(errors.includes("P1.coordinates.z: unexpected field"));
  });
});
