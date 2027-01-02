import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { parseObservationsCsv } from "../../../../scripts/data/parse-observations-csv.js";

describe("parseObservationsCsv", () => {
  it("parses observation records without changing their values", () => {
    const csv = `plantId,date,type,note,status\nP1,20261223,health,"Leaves look healthy",current`;

    assert.deepEqual(parseObservationsCsv(csv), [
      {
        plantId: "P1",
        date: "20261223",
        type: "health",
        note: "Leaves look healthy",
        status: "current",
      },
    ]);
  });

  it("returns an empty array for a header-only CSV", () => {
    assert.deepEqual(
      parseObservationsCsv("plantId,date,type,note,status\n"),
      [],
    );
  });

  it("rejects unexpected headers", () => {
    assert.throws(
      () => parseObservationsCsv("plantId,date,category,note,status\n"),
      /expected headers/,
    );
  });
});
