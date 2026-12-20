import { writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { readPitsCsv } from "./read-pits-csv.mjs";
import {
  PIT_STATUSES,
  PLANT_TYPES,
  PLANT_PURPOSES,
} from "../../demo/data/enums.js";
import { STATUS_STYLES } from "../../demo/data/status-styles.js";
import { validateData } from "./validate-data.mjs";

export function generateData(pits) {
  const definitions = [
    ["STATUS", PIT_STATUSES],
    ["STATUS_STYLES", STATUS_STYLES],
    ["PLANT_TYPES", PLANT_TYPES],
    ["PLANT_PURPOSES", PLANT_PURPOSES],
  ];

  const exports = definitions
    .map(
      ([name, value]) =>
        `export const ${name} = ${JSON.stringify(value, null, 2)};\n`,
    )
    .join("\n");

  const enumReferences = new Map();
  function enumReference(enumName, values, value) {
    const entry = Object.entries(values).find(
      ([, enumValue]) => enumValue === value,
    );
    if (!entry) {
      throw new Error(`Unknown ${enumName} value "${value}"`);
    }

    const [key] = entry;
    const marker = `__ENUM_REFERENCE_${enumName}_${key}__`;
    enumReferences.set(JSON.stringify(marker), `${enumName}.${key}`);
    return marker;
  }

  const serializablePits = pits.map((pit) => ({
    ...pit,
    status: enumReference("STATUS", PIT_STATUSES, pit.status),
    type: enumReference("PLANT_TYPES", PLANT_TYPES, pit.type),
    purposes: pit.purposes.map((purpose) =>
      enumReference("PLANT_PURPOSES", PLANT_PURPOSES, purpose),
    ),
  }));

  let serializedPits = JSON.stringify(serializablePits, null, 2);
  for (const [marker, reference] of enumReferences) {
    serializedPits = serializedPits.replaceAll(marker, reference);
  }

  return `${exports}\nexport const pits = ${serializedPits};\n`;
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
