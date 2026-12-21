import { readFile } from "node:fs/promises";

import { parsePitsCsv } from "./parse-pits-csv.js";

export { parsePitsCsv };

export async function readPitsCsv() {
  const csv = await readFile(
    new URL("../../demo/data/pits.csv", import.meta.url),
    "utf8",
  );

  return parsePitsCsv(csv);
}
