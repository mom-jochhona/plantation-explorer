import { test } from "vitest";
import assert from "node:assert/strict";

import {
  getDate,
  getPitLocation,
  getPlantAge,
} from "../../../../lib/utils/utils.js";

test("formats a pit location from its section and position", () => {
  assert.equal(
    getPitLocation({ location: { section: "R1", position: 3 } }),
    "R1 / 3",
  );
});

test("formats a valid YYYYMMDD date", () => {
  assert.equal(getDate("20261123"), "Nov 23, 2026");
});

test("formats a leap-day date", () => {
  assert.equal(getDate("20240229"), "Feb 29, 2024");
});

test("returns the original value for a date in the wrong format", () => {
  for (const value of ["2026-11-23", "202611", "not-a-date", ""]) {
    assert.equal(getDate(value), value);
  }
});

test("returns the original value for an impossible calendar date", () => {
  for (const value of ["20260229", "20261131", "20260010", "20261301"]) {
    assert.equal(getDate(value), value);
  }
});

test("calculates plant age in days", () => {
  assert.equal(getPlantAge("20261120", "20261123"), "3 days");
});

test("calculates plant age in months", () => {
  assert.equal(getPlantAge("20260809", "20261101"), "3 months");
  assert.equal(getPlantAge("20260809", "20261123"), "3 months");
});

test("uses calendar-month difference when the photo day is before the planting day", () => {
  assert.equal(getPlantAge("20251225", "20261101"), "11 months");
});

test("calculates plant age in years and remaining months", () => {
  assert.equal(getPlantAge("20240909", "20261123"), "2 years, 2 months");
});

test("returns an empty value for missing, invalid, or future dates", () => {
  for (const [plantationDate, photoDate] of [
    ["", "20261123"],
    ["20240230", "20261123"],
    ["20240909", "invalid"],
    ["20261124", "20261123"],
  ]) {
    assert.equal(getPlantAge(plantationDate, photoDate), "");
  }
});
