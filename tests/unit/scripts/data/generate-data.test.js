import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, it } from "vitest";

import { readPitsCsv } from "../../../../scripts/data/read-pits-csv.mjs";
import {
  generateObservations,
  generatePits,
  generateDataFiles,
} from "../../../../scripts/data/generate-data.mjs";

const temporaryDirectories = [];

afterAll(async () => {
  await Promise.all(
    temporaryDirectories.map((directory) =>
      rm(directory, { recursive: true, force: true }),
    ),
  );
});

async function createOutputPaths() {
  const directory = await mkdtemp(join(tmpdir(), "generate-data-"));
  temporaryDirectories.push(directory);
  return {
    pitsOutput: join(directory, "pits.js"),
    observationsOutput: join(directory, "observations.js"),
  };
}

describe("generatePits and generateObservations", () => {
  it("serializes both datasets as named JavaScript exports", () => {
    const pits = [{ id: "P1" }];
    const observations = [
      {
        plantId: pits[0].id,
        date: "20261223",
        type: "health",
        note: "",
        status: "current",
      },
    ];

    assert.match(generatePits(pits), /^export const pits = /);
    assert.match(
      generateObservations(observations),
      /^export const observations = /,
    );
  });
});

describe("generateDataFiles", () => {
  it("writes both datasets from their CSV readers", async () => {
    const output = await createOutputPaths();
    const pits = await readPitsCsv();
    const observations = [
      {
        plantId: pits[0].id,
        date: "20261223",
        type: "health",
        note: "",
        status: "current",
      },
    ];

    await generateDataFiles({
      readPits: async () => pits,
      readObservations: async () => observations,
      ...output,
    });

    assert.equal(await readFile(output.pitsOutput, "utf8"), generatePits(pits));
    assert.equal(
      await readFile(output.observationsOutput, "utf8"),
      generateObservations(observations),
    );
  });

  it("does not write either file when observations fail validation", async () => {
    const output = await createOutputPaths();
    const pits = await readPitsCsv();

    await assert.rejects(
      generateDataFiles({
        readPits: async () => pits,
        readObservations: async () => [
          {
            plantId: pits[0].id,
            date: "20261223",
            type: "invalid",
            note: "",
            status: "current",
          },
        ],
        ...output,
      }),
      /Cannot generate data from invalid CSV/,
    );

    await assert.rejects(readFile(output.pitsOutput, "utf8"), {
      code: "ENOENT",
    });
    await assert.rejects(readFile(output.observationsOutput, "utf8"), {
      code: "ENOENT",
    });
  });
});
