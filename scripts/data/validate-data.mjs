import { pathToFileURL } from "node:url";
import { readPitsCsv } from "./read-pits-csv.mjs";
import { readObservationsCsv } from "./read-observations-csv.mjs";
import { OBSERVATION_TYPES } from "./observation-types.js";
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

export function validateObservations(observations) {
  return observations.flatMap((observation, index) => {
    if (OBSERVATION_TYPES.includes(observation.type)) {
      return [];
    }

    const label = observation.plantId || `row ${index + 2}`;
    return [
      `${label}.type: invalid value "${observation.type}"; expected one of: ${OBSERVATION_TYPES.join(", ")}`,
    ];
  });
}

async function runValidation() {
  const [pits, observations] = await Promise.all([
    readPitsCsv(),
    readObservationsCsv(),
  ]);
  const errors = [...validateData(pits), ...validateObservations(observations)];

  if (errors.length) {
    console.error(`Validation failed with ${errors.length} error(s):`);
    errors.forEach((error) => console.error(`- ${error}`));
    process.exitCode = 1;
    return;
  }

  console.log(`Validated ${pits.length} pits successfully.`);
  console.log(`Validated ${observations.length} observations successfully.`);
  console.log(`Observation types: ${OBSERVATION_TYPES.join(", ")}`);
  console.log(`Pit statuses: ${PIT_STATUSES.join(", ")}`);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await runValidation();
}
