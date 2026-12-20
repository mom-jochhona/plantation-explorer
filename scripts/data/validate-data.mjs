import { pathToFileURL } from "node:url";
import { readPitsCsv } from "./read-pits-csv.mjs";
import { schema } from "../../lib/data/schema.js";
import { DATASET_ASSERTIONS } from "../../demo/data/dataset-assertions.js";
import {
  PIT_STATUSES,
  PLANT_TYPES,
  PLANT_PURPOSES,
} from "../../demo/data/enums.js";

function validateValue(value, definition, path, errors) {
  if (definition.type === "enum") {
    if (!definition.values.includes(value)) {
      errors.push(`${path}: invalid value "${value}"`);
    }
    return;
  }

  if (definition.type === "array") {
    if (!Array.isArray(value)) {
      errors.push(`${path}: expected an array`);
      return;
    }
    value.forEach((item, index) => {
      validateValue(item, definition.items, `${path}[${index}]`, errors);
    });
    return;
  }

  if (definition.type === "object") {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      errors.push(`${path}: expected an object`);
      return;
    }

    if (definition.properties) {
      for (const [key, childDefinition] of Object.entries(
        definition.properties,
      )) {
        if (Object.hasOwn(value, key)) {
          validateValue(value[key], childDefinition, `${path}.${key}`, errors);
        } else if (childDefinition.required) {
          errors.push(`${path}.${key}: missing required field`);
        }
      }

      if (definition.additionalProperties === false) {
        for (const key of Object.keys(value)) {
          if (!Object.hasOwn(definition.properties, key)) {
            errors.push(`${path}.${key}: unexpected field`);
          }
        }
      }
    }

    if (definition.values) {
      for (const [key, item] of Object.entries(value)) {
        validateValue(item, definition.values, `${path}.${key}`, errors);
      }
    }

    if (definition.allowEmpty === false && Object.keys(value).length === 0) {
      errors.push(`${path}: must not be empty`);
    }
    return;
  }

  if (definition.type === "number") {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      errors.push(`${path}: expected a number`);
    } else if (definition.integer && !Number.isInteger(value)) {
      errors.push(`${path}: expected an integer`);
    }
    return;
  }

  if (typeof value !== definition.type) {
    errors.push(`${path}: expected ${definition.type}`);
  }
}

function validateDemoVocabulary(pit, label, errors) {
  if (!Object.values(PIT_STATUSES).includes(pit.status)) {
    errors.push(`${label}.status: invalid value "${pit.status}"`);
  }
  if (!Object.values(PLANT_TYPES).includes(pit.type)) {
    errors.push(`${label}.type: invalid value "${pit.type}"`);
  }
  if (Array.isArray(pit.purposes)) {
    pit.purposes.forEach((purpose, index) => {
      if (!Object.values(PLANT_PURPOSES).includes(purpose)) {
        errors.push(`${label}.purposes[${index}]: invalid value "${purpose}"`);
      }
    });
  }

  if (pit.status === PIT_STATUSES.EMPTY && Object.hasOwn(pit, "name")) {
    errors.push(`${label}.name: must not be present`);
  } else if (
    Object.values(PIT_STATUSES).includes(pit.status) &&
    pit.status !== PIT_STATUSES.EMPTY &&
    !Object.hasOwn(pit, "name")
  ) {
    errors.push(`${label}.name: missing required field`);
  }
}

export function validateData(sourcePits) {
  const errors = [];

  if (sourcePits.length !== DATASET_ASSERTIONS.pitCount) {
    errors.push(
      `Expected ${DATASET_ASSERTIONS.pitCount} pits, found ${sourcePits.length}`,
    );
  }

  const ids = new Set();
  for (const pit of sourcePits) {
    const label = pit.id ?? "(unknown id)";

    if (typeof pit.id !== "string" || !pit.id) {
      errors.push(`${label}: missing or invalid id`);
    } else if (ids.has(pit.id)) {
      errors.push(`${label}: duplicate id`);
    }
    ids.add(pit.id);

    for (const [field, definition] of Object.entries(schema.fields)) {
      if (!Object.hasOwn(pit, field)) {
        if (definition.required) {
          errors.push(`${label}.${field}: missing required field`);
        }
        continue;
      }

      validateValue(pit[field], definition, `${label}.${field}`, errors);
    }

    validateDemoVocabulary(pit, label, errors);

    for (const field of Object.keys(pit)) {
      if (!Object.hasOwn(schema.fields, field)) {
        errors.push(`${label}.${field}: unexpected field`);
      }
    }
  }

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
  console.log(`Statuses: ${Object.values(PIT_STATUSES).join(", ")}`);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await runValidation();
}
