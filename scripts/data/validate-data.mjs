import { pathToFileURL } from "node:url";
import { readPitsCsv } from "./read-pits-csv.mjs";
import { readObservationsCsv } from "./read-observations-csv.mjs";
import {
  OBSERVATION_STATUSES,
  OBSERVATION_TYPES,
} from "./observation-constants.js";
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

function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{8}$/.test(value)) {
    return false;
  }

  const isoDate =
    value.slice(0, 4) + "-" + value.slice(4, 6) + "-" + value.slice(6, 8);
  const parsed = new Date(isoDate + "T00:00:00Z");

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === isoDate
  );
}

export function validateObservations(observations, pits) {
  const errors = [];
  const fields = ["plantId", "date", "type", "note", "status"];
  const pitIds = new Set(pits.map((pit) => pit.id));
  const currentObservations = new Set();

  observations.forEach((observation, index) => {
    const record =
      observation &&
      typeof observation === "object" &&
      !Array.isArray(observation)
        ? observation
        : {};
    const label =
      typeof record.plantId === "string" && record.plantId
        ? record.plantId
        : "row " + (index + 2);

    for (const field of fields) {
      if (!Object.hasOwn(record, field)) {
        errors.push(label + "." + field + ": missing required field");
      }
    }

    if (typeof record.plantId !== "string" || !record.plantId) {
      errors.push(label + ".plantId: must be a non-empty string");
    } else if (!pitIds.has(record.plantId)) {
      errors.push(label + '.plantId: unknown pit id "' + record.plantId + '"');
    }

    if (!isValidDate(record.date)) {
      errors.push(label + ".date: expected a valid YYYYMMDD date");
    }

    if (
      typeof record.type !== "string" ||
      !OBSERVATION_TYPES.includes(record.type)
    ) {
      errors.push(
        label +
          '.type: invalid value "' +
          record.type +
          '"; expected one of: ' +
          OBSERVATION_TYPES.join(", "),
      );
    }

    if (typeof record.note !== "string") {
      errors.push(label + ".note: expected a string");
    }

    if (Object.hasOwn(record, "status")) {
      if (
        typeof record.status !== "string" ||
        !OBSERVATION_STATUSES.includes(record.status)
      ) {
        errors.push(
          label +
            '.status: invalid value "' +
            record.status +
            '"; expected one of: ' +
            OBSERVATION_STATUSES.join(", "),
        );
      } else if (
        record.status === "current" &&
        typeof record.plantId === "string" &&
        record.plantId &&
        typeof record.type === "string" &&
        OBSERVATION_TYPES.includes(record.type)
      ) {
        const key = JSON.stringify([record.plantId, record.type]);
        if (currentObservations.has(key)) {
          errors.push(
            label +
              ".status: duplicate current observation for plantId and type",
          );
        } else {
          currentObservations.add(key);
        }
      }
    }

    for (const field of Object.keys(record)) {
      if (!fields.includes(field)) {
        errors.push(label + "." + field + ": unexpected field");
      }
    }
  });

  return errors;
}

async function runValidation() {
  const [pits, observations] = await Promise.all([
    readPitsCsv(),
    readObservationsCsv(),
  ]);
  const errors = [
    ...validateData(pits),
    ...validateObservations(observations, pits),
  ];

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
