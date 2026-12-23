import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { validateObservations } from "../../../../scripts/data/validate-data.mjs";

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
    const observations = types.map((type) => ({
      plantId: "P1",
      date: "20261223",
      type,
      note: "",
    }));

    assert.deepEqual(validateObservations(observations), []);
  });

  it("rejects values outside the observation type vocabulary", () => {
    const observations = [
      { plantId: "P1", date: "20261223", type: "healthy", note: "" },
      { plantId: "P2", date: "20261223", type: "Health", note: "" },
      { plantId: "P3", date: "20261223", type: "watering", note: "" },
      { plantId: "P4", date: "20261223", type: "pruning", note: "" },
    ];
    const errors = validateObservations(observations);

    assert.equal(errors.length, 4);
    assert.match(errors[0], /P1.type: invalid value "healthy"/);
    assert.match(errors[1], /P2.type: invalid value "Health"/);
    assert.match(errors[2], /P3.type: invalid value "watering"/);
    assert.match(errors[3], /P4.type: invalid value "pruning"/);
  });
});
