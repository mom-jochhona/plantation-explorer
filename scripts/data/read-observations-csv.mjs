import { readFile } from "node:fs/promises";

import { parseObservationsCsv } from "./parse-observations-csv.js";

export { parseObservationsCsv };

export async function readObservationsCsv() {
  const csv = await readFile(
    new URL("../../demo/data/observations.csv", import.meta.url),
    "utf8",
  );

  return parseObservationsCsv(csv);
}
