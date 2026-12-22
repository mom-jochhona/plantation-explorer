import { pathToFileURL } from "node:url";
import { readPitsCsv } from "./read-pits-csv.mjs";
import { DATASET_ASSERTIONS } from "../../demo/data/dataset-assertions.js";
import { validatePits } from "../../lib/data/validate-pits.js";

const PIT_STATUSES = ["healthy", "weak", "empty"];

function validateDemoRules(pits) {
  const errors = [];

  for (const pit of pits) {
    const label = pit.id ?? "(unknown id)";

    if (!PIT_STATUSES.includes(pit.status)) {
      errors.push(`${label}.status: invalid value "${pit.status}"`);
    }

    if (pit.status === "empty" && Object.hasOwn(pit, "name")) {
      errors.push(`${label}.name: must not be present`);
    } else if (
      PIT_STATUSES.includes(pit.status) &&
      pit.status !== "empty" &&
      !Object.hasOwn(pit, "name")
    ) {
      errors.push(`${label}.name: missing required field`);
    }
  }

  return errors;
}

export function validateData(sourcePits) {
  const errors = [];

  if (sourcePits.length !== DATASET_ASSERTIONS.pitCount) {
    errors.push(
      `Expected ${DATASET_ASSERTIONS.pitCount} pits, found ${sourcePits.length}`,
    );
  }

  errors.push(...validatePits(sourcePits));
  errors.push(...validateDemoRules(sourcePits));

  for (const [status, expectedCount] of Object.entries(
    DATASET_ASSERTIONS.statusCounts,
  )) {
    const actualCount = sourcePits.filter(
      (pit) => pit.status === status,
    ).length;
    if (actualCount !== expectedCount) {
      errors.push(
        `Expected ${expectedCount} ${status} pits, found ${actualCount}`,
      );
    }
  }

  return errors;
}

async function runValidation() {
  const pits = await readPitsCsv();
  const errors = validateData(pits);

  if (errors.length) {
    console.error(`Validation failed with ${errors.length} error(s):`);
    errors.forEach((error) => console.error(`- ${error}`));
    process.exitCode = 1;
    return;
  }

  console.log(`Validated ${pits.length} pits successfully.`);
  console.log(`Statuses: ${PIT_STATUSES.join(", ")}`);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await runValidation();
}
