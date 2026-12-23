import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { pits } from "../../../../demo/js/pits.js";
import { validateObservations } from "../../../../scripts/data/validate-data.mjs";

const validObservation = {
  plantId: pits[0].id,
  date: "20261223",
  type: "health",
  note: "",
};

describe("validateObservations", () => {
  it("accepts each supported observation type", () => {
    const types = [
      "health",
      "water",
      "fertilizer",
      "pest",
      "disease",
      "prune",
      "flower",
      "fruit",
      "damage",
      "other",
    ];
    const observations = types.map((type) => ({ ...validObservation, type }));

    assert.deepEqual(validateObservations(observations, pits), []);
  });

  it("rejects values outside the observation type vocabulary", () => {
    const observations = ["healthy", "Health", "watering", "pruning"].map(
      (type) => ({ ...validObservation, type }),
    );
    const errors = validateObservations(observations, pits);

    assert.equal(errors.length, 4);
    assert.match(errors[0], /\.type: invalid value "healthy"/);
    assert.match(errors[1], /\.type: invalid value "Health"/);
    assert.match(errors[2], /\.type: invalid value "watering"/);
    assert.match(errors[3], /\.type: invalid value "pruning"/);
  });

  it("rejects an observation for an unknown pit", () => {
    const errors = validateObservations(
      [{ ...validObservation, plantId: "UNKNOWN-1" }],
      pits,
    );

    assert.deepEqual(errors, ['UNKNOWN-1.plantId: unknown pit id "UNKNOWN-1"']);
  });

  it("requires all observation fields and a non-empty plant id", () => {
    const errors = validateObservations(
      [{ date: "20261223", type: "health", note: "" }],
      pits,
    );

    assert.ok(errors.includes("row 2.plantId: missing required field"));
    assert.ok(errors.includes("row 2.plantId: must be a non-empty string"));
  });

  it("rejects invalid calendar dates and malformed date strings", () => {
    const observations = ["20260230", "2026-12-23", ""].map((date) => ({
      ...validObservation,
      date,
    }));
    const errors = validateObservations(observations, pits);

    assert.equal(errors.length, 3);
    assert.ok(errors.every((error) => error.includes(".date: expected")));
  });

  it("allows an empty note but requires it to be a string", () => {
    assert.deepEqual(
      validateObservations([{ ...validObservation, note: "" }], pits),
      [],
    );
    assert.deepEqual(
      validateObservations([{ ...validObservation, note: null }], pits),
      [validObservation.plantId + ".note: expected a string"],
    );
  });

  it("rejects unexpected fields and non-object records", () => {
    const errors = validateObservations(
      [{ ...validObservation, remarks: "legacy field" }, null],
      pits,
    );

    assert.ok(
      errors.includes(validObservation.plantId + ".remarks: unexpected field"),
    );
    assert.ok(errors.includes("row 3.plantId: missing required field"));
  });
});
