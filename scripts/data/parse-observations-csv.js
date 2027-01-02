import { parseCsvRows } from "./parse-csv.js";

const OBSERVATION_HEADERS = ["plantId", "date", "type", "note", "status"];

export function parseObservationsCsv(csv) {
  return parseCsvRows(csv, OBSERVATION_HEADERS).map((record) => ({
    plantId: record.plantId,
    date: record.date,
    type: record.type,
    note: record.note,
    status: record.status,
  }));
}
