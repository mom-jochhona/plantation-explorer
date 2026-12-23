import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

import { pits } from "../../../../demo/js/data.js";
import { validateData } from "../../../../scripts/data/validate-data.mjs";

describe("validateData", () => {
  let invalidPits;

  beforeEach(() => {
    invalidPits = [
      {
        id: "R1-1",
        status: "unknown",
        type: "Unknown type",
        coordinates: null,
        location: { section: "R1", position: "one" },
        name: null,
        remark: { title: "Needs attention" },
        section: "R1",
        position: 1,
        remarks: [],
        overrides: { color: "red" },
      },
      {
        id: "R1-1",
        status: "empty",
        coordinates: { x: 1, y: 2 },
        location: { section: "R1", position: 2 },
        name: { common: "Should not exist", scientific: "" },
        overrides: {},
      },
      {
        status: "healthy",
        coordinates: { x: 1, y: 2 },
        location: { section: "R1", position: 3 },
        name: { common: "Plant", scientific: "" },
      },
      {
        status: "weak",
        coordinates: { x: 1, y: 2 },
        location: { section: "R1", position: 3 },
      },
    ];
  });

  it("accepts the current plant dataset", () => {
    assert.deepEqual(validateData(pits), []);
  });

  it("reports invalid demo status values", () => {
    const errors = validateData(invalidPits);

    assert.ok(errors.includes('R1-1.status: invalid value "unknown"'));
  });

  it("requires names for non-empty pits and forbids names for empty pits", () => {
    const errors = validateData(invalidPits);

    assert.ok(errors.includes("R1-1.name: must not be present"));
    assert.ok(errors.includes("(unknown id).name: missing required field"));
  });

  it("reports structural validation errors", () => {
    const errors = validateData(invalidPits);

    assert.ok(errors.includes("R1-1.coordinates: expected an object"));
    assert.ok(errors.includes("R1-1.location.position: expected a number"));
    assert.ok(errors.includes("R1-1.name: expected an object"));
    assert.ok(
      errors.includes("R1-1.remark.titleColor: missing required field"),
    );
    assert.ok(errors.includes("R1-1.remark.text: missing required field"));
    assert.ok(errors.includes("R1-1: duplicate id"));
    assert.ok(errors.includes("(unknown id): missing or invalid id"));
    assert.ok(errors.includes("R1-1.overrides: must not be empty"));
  });

  it("rejects fields that are not part of the data contract", () => {
    const errors = validateData(invalidPits);

    assert.ok(errors.includes("R1-1.section: unexpected field"));
    assert.ok(errors.includes("R1-1.position: unexpected field"));
    assert.ok(errors.includes("R1-1.remarks: unexpected field"));
    assert.ok(errors.includes("R1-1.overrides.color: unexpected field"));
  });

  it("accepts consumer-defined plant types and purposes", () => {
    const customPits = [
      {
        id: "CUSTOM-1",
        coordinates: { x: 1, y: 2 },
        photos: [],
        status: "healthy",
        location: { section: "CUSTOM", position: 1 },
        name: { common: "Plant", scientific: "Plantus example" },
        plantationDate: "",
        observation: {},
        type: "Epiphyte",
        purposes: ["Soil restoration"],
      },
    ];

    const errors = validateData(customPits);

    assert.ok(!errors.some((error) => error.includes(".type: invalid value")));
    assert.ok(
      !errors.some((error) => error.includes(".purposes[0]: invalid value")),
    );
  });

  it("reports dataset-level count mismatches", () => {
    const errors = validateData([]);

    assert.ok(errors.includes("Expected 152 pits, found 0"));
    assert.ok(errors.includes("Expected 10 empty pits, found 0"));
    assert.ok(errors.includes("Expected 1 weak pits, found 0"));
  });
});
