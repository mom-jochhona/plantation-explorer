import { parseCsvRows } from "./parse-csv.js";

const PIT_HEADERS = [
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

function numberField(value, field, id) {
  const parsed = Number(value);

  if (value === "" || !Number.isFinite(parsed)) {
    throw new Error(`Pit "${id}": invalid number in "${field}"`);
  }

  return parsed;
}

function listField(value) {
  return value ? value.split(";") : [];
}

function normalizePitsRecords(records) {
  return records.map((record) => {
    const { id } = record;
    const pit = {
      id,
      coordinates: {
        x: numberField(record["coordinates.x"], "coordinates.x", id),
        y: numberField(record["coordinates.y"], "coordinates.y", id),
      },
      photos: listField(record.photos),
      status: record.status,
      location: {
        section: record["location.section"],
        position: numberField(
          record["location.position"],
          "location.position",
          id,
        ),
      },
      plantationDate: record.plantationDate,
      type: record.type,
      purposes: listField(record.purposes),
    };

    if (record.status !== "empty") {
      pit.name = {
        common: record["name.common"],
        scientific: record["name.scientific"],
      };
    }

    return pit;
  });
}

export function parsePitsCsv(csv) {
  return normalizePitsRecords(parseCsvRows(csv, PIT_HEADERS));
}
