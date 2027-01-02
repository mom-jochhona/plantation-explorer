import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { pits } from "../../../../demo/js/data/pits.js";
import { validateObservations } from "../../../../scripts/data/validate-data.mjs";

const validObservation = {
  plantId: pits[0].id,
  date: "20261223",
  type: "health",
  note: "",
  status: "current",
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

  it("accepts each supported observation status", () => {
    const observations = ["current", "historical"].map((status) => ({
      ...validObservation,
      status,
    }));

    assert.deepEqual(validateObservations(observations, pits), []);
  });

  it("rejects missing and unsupported observation statuses", () => {
    const observations = [
      { ...validObservation, status: undefined },
      { ...validObservation, status: "outdated" },
    ];
    delete observations[0].status;
    const errors = validateObservations(observations, pits);

    assert.ok(
      errors.includes(
        validObservation.plantId + ".status: missing required field",
      ),
    );
    assert.ok(
      errors.some((error) =>
        error.includes('.status: invalid value "outdated"'),
      ),
    );
  });

  it("rejects duplicate current observations for the same plant and type", () => {
    const observations = [
      { ...validObservation },
      { ...validObservation, date: "20261224" },
    ];

    assert.deepEqual(validateObservations(observations, pits), [
      validObservation.plantId +
        ".status: duplicate current observation for plantId and type",
    ]);
  });

  it("allows multiple historical observations and current observations of different types", () => {
    const observations = [
      { ...validObservation, status: "historical" },
      { ...validObservation, status: "historical", date: "20261224" },
      { ...validObservation, type: "water" },
    ];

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
      status: "historical",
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
