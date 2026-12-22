import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, it } from "node:test";

import { readPitsCsv } from "./read-pits-csv.mjs";
import { generateData, generateDataFile } from "./generate-data.mjs";

const temporaryDirectories = [];

after(async () => {
  await Promise.all(
    temporaryDirectories.map((directory) =>
      rm(directory, { recursive: true, force: true }),
    ),
  );
});

async function createOutputPath() {
  const directory = await mkdtemp(join(tmpdir(), "generate-data-"));
  temporaryDirectories.push(directory);
  return join(directory, "data.js");
}

describe("generateData", () => {
  it("serializes pit records with enum references and preserves nested data", async () => {
    const pits = [
      {
        id: "R1-1",
        coordinates: { x: 12, y: 34 },
        photos: ["plant.webp"],
        status: "healthy",
        location: { section: "R1", position: 1 },
        name: { common: "Plant", scientific: "Plantus example" },
        plantationDate: "2026-01-02",
        observation: { height: "2m" },
        type: "Small Tree",
        purposes: ["Flower (Showy)", "Biodiversity"],
        remark: {
          title: "Example",
          titleColor: "#ffffff",
          text: "A nested remark",
        },
        overrides: { fill: "#123456", stroke: "#654321" },
      },
    ];

    const source = generateData(pits);
    const generated = await import(
      `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`
    );

    assert.deepEqual(generated.pits, pits);
    assert.deepEqual(generated.STATUS, {
      HEALTHY: "healthy",
      WEAK: "weak",
      EMPTY: "empty",
    });
    assert.equal("STATUS_STYLES" in generated, false);
    assert.match(source, /"status": STATUS\.HEALTHY/);
    assert.match(source, /"type": PLANT_TYPES\.SMALL_TREE/);
    assert.match(source, /"purposes": \[/);
    assert.match(source, /PLANT_PURPOSES\.FLOWER_SHOWY/);
    assert.match(source, /PLANT_PURPOSES\.BIODIVERSITY/);
  });

  it("rejects unknown enum values", () => {
    const basePit = {
      id: "R1-1",
      status: "healthy",
      type: "Small Tree",
      purposes: ["Flower (Showy)"],
    };

    assert.throws(
      () => generateData([{ ...basePit, status: "unknown" }]),
      /Unknown STATUS value "unknown"/,
    );
    assert.throws(
      () => generateData([{ ...basePit, type: "Unknown plant type" }]),
      /Unknown PLANT_TYPES value "Unknown plant type"/,
    );
    assert.throws(
      () => generateData([{ ...basePit, purposes: ["Unknown purpose"] }]),
      /Unknown PLANT_PURPOSES value "Unknown purpose"/,
    );
  });
});

describe("generateDataFile", () => {
  it("writes generated JavaScript from the CSV source", async () => {
    const output = await createOutputPath();

    await generateDataFile({ output });

    const generatedSource = await readFile(output, "utf8");
    assert.equal(generatedSource, generateData(await readPitsCsv()));
  });

  it("does not write a file when the source data fails validation", async () => {
    const output = await createOutputPath();

    await assert.rejects(
      generateDataFile({ readPits: async () => [], output }),
      /Cannot generate data from invalid CSV/,
    );

    await assert.rejects(readFile(output, "utf8"), { code: "ENOENT" });
  });
});
