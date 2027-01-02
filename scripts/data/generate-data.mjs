import { writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { readPitsCsv } from "./read-pits-csv.mjs";
import { readObservationsCsv } from "./read-observations-csv.mjs";
import { validateData, validateObservations } from "./validate-data.mjs";

export function generatePits(pits) {
  return `export const pits = ${JSON.stringify(pits, null, 2)};\n`;
}

export function generateObservations(observations) {
  return `export const observations = ${JSON.stringify(observations, null, 2)};\n`;
}

export async function generateDataFiles({
  readPits = readPitsCsv,
  readObservations = readObservationsCsv,
  pitsOutput = new URL("../../demo/js/data/pits.js", import.meta.url),
  observationsOutput = new URL(
    "../../demo/js/data/observations.js",
    import.meta.url,
  ),
} = {}) {
  const [pits, observations] = await Promise.all([
    readPits(),
    readObservations(),
  ]);
  const errors = [
    ...validateData(pits),
    ...validateObservations(observations, pits),
  ];

  if (errors.length) {
    throw new Error(
      `Cannot generate data from invalid CSV:\n${errors.join("\n")}`,
    );
  }

  await Promise.all([
    writeFile(pitsOutput, generatePits(pits), "utf-8"),
    writeFile(observationsOutput, generateObservations(observations), "utf-8"),
  ]);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await generateDataFiles();
}
