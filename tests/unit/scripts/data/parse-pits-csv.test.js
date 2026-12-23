import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parsePitsCsv } from "../../../../scripts/data/parse-pits-csv.js";

const headers = [
  "id",
  "coordinates.x",
  "coordinates.y",
  "photos",
  "status",
  "location.section",
  "location.position",
  "name.common",
  "name.scientific",
  "plantationDate",
  "type",
  "purposes",
];

const record = [
  "P1",
  "10.5",
  "20.5",
  "photo1.webp;photo2.webp",
  "healthy",
  "R1",
  "1",
  "Mahua",
  "Madhuca longifolia",
  "20260826",
  "Big Tree",
  "Sacred;Fruit",
];

function toCsvRow(fields) {
  return fields
    .map((field) => `"${String(field).replaceAll('"', '""')}"`)
    .join(",");
}

function toCsv(fields = record) {
  return `${headers.join(",")}\n${toCsvRow(fields)}`;
}

describe("parsePitsCsv", () => {
  it("normalizes the dotted CSV columns into pit objects", () => {
    const [pit] = parsePitsCsv(toCsv());

    assert.deepEqual(pit, {
      id: "P1",
      coordinates: { x: 10.5, y: 20.5 },
      photos: ["photo1.webp", "photo2.webp"],
      status: "healthy",
      location: { section: "R1", position: 1 },
      name: {
        common: "Mahua",
        scientific: "Madhuca longifolia",
      },
      plantationDate: "20260826",
      type: "Big Tree",
      purposes: ["Sacred", "Fruit"],
    });
  });

  it("omits the name of empty pits but preserves their photos", () => {
    const fields = [...record];
    fields[0] = "P2";
    fields[3] = "historical.webp";
    fields[4] = "empty";
    fields[7] = "";
    fields[8] = "";

    const [pit] = parsePitsCsv(toCsv(fields));

    assert.equal(pit.status, "empty");
    assert.equal(Object.hasOwn(pit, "name"), false);
    assert.deepEqual(pit.photos, ["historical.webp"]);
  });

  it("rejects CSV files with unexpected headers", () => {
    assert.throws(
      () => parsePitsCsv(toCsv().replace("coordinates.x", "x")),
      /expected headers/,
    );
  });

  it("rejects unterminated quoted fields", () => {
    assert.throws(
      () => parsePitsCsv(`${headers.join(",")}\n"unterminated`),
      /unterminated quoted field/,
    );
  });

  it("rejects rows with an incorrect number of fields", () => {
    assert.throws(
      () => parsePitsCsv(`${headers.join(",")}\nP1,10`),
      /expected 12 fields, found 2/,
    );
  });

  it("rejects invalid numeric fields", () => {
    const fields = [...record];
    fields[1] = "not-a-number";

    assert.throws(
      () => parsePitsCsv(toCsv(fields)),
      /invalid number in "coordinates.x"/,
    );
  });

  it("rejects an empty CSV file", () => {
    assert.throws(() => parsePitsCsv(""), /file is empty/);
  });
});
