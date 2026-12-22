import { writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { readPitsCsv } from "./read-pits-csv.mjs";
import { validateData } from "./validate-data.mjs";

export function generateData(pits) {
  return `export const pits = ${JSON.stringify(pits, null, 2)};\n`;
}

export async function generateDataFile({
  readPits = readPitsCsv,
  output = new URL("../../demo/js/data.js", import.meta.url),
} = {}) {
  const pits = await readPits();
  const errors = validateData(pits);
  if (errors.length) {
    throw new Error(
      `Cannot generate data from invalid CSV:\n${errors.join("\n")}`,
    );
  }

  await writeFile(output, generateData(pits), "utf-8");
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await generateDataFile();
}
