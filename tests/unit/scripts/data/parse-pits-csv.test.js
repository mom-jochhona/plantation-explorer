import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parsePitsCsv } from "../../../../scripts/data/parse-pits-csv.js";

const headers = [
  "id",
  "x",
  "y",
  "photos",
  "status",
  "section",
  "position",
  "name.common",
  "name.scientific",
  "plantationDate",
  "observation",
  "type",
  "purposes",
  "remark.title",
  "remark.titleColor",
  "remark.text",
  "overrides.fill",
  "overrides.stroke",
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
  "{}",
  "Big Tree",
  "Sacred;Fruit",
  "",
  "",
  "",
  "",
  "",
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
  it("normalizes CSV records into pit objects", () => {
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
      observation: {},
      type: "Big Tree",
      purposes: ["Sacred", "Fruit"],
    });
  });

  it("omits the name of empty pits", () => {
    const fields = [...record];
    fields[0] = "P2";
    fields[4] = "empty";
    fields[7] = "";
    fields[8] = "";

    const [pit] = parsePitsCsv(toCsv(fields));

    assert.equal(pit.status, "empty");
    assert.equal(Object.hasOwn(pit, "name"), false);
  });

  it("omits empty optional remark and override fields", () => {
    const [pit] = parsePitsCsv(toCsv());

    assert.equal(Object.hasOwn(pit, "remark"), false);
    assert.equal(Object.hasOwn(pit, "overrides"), false);
  });

  it("preserves populated remark and override fields", () => {
    const fields = [...record];
    fields[13] = "Important";
    fields[14] = "#ffffff";
    fields[15] = "Needs attention";
    fields[16] = "#123456";

    const [pit] = parsePitsCsv(toCsv(fields));

    assert.deepEqual(pit.remark, {
      title: "Important",
      titleColor: "#ffffff",
      text: "Needs attention",
    });
    assert.deepEqual(pit.overrides, { fill: "#123456" });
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
      /expected 18 fields, found 2/,
    );
  });

  it("rejects invalid numeric fields", () => {
    const fields = [...record];
    fields[1] = "not-a-number";

    assert.throws(() => parsePitsCsv(toCsv(fields)), /invalid number in "x"/);
  });

  it("rejects an empty CSV file", () => {
    assert.throws(() => parsePitsCsv(""), /file is empty/);
  });
});
