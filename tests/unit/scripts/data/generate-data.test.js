import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, it } from "node:test";

import { readPitsCsv } from "../../../../scripts/data/read-pits-csv.mjs";
import {
  generateData,
  generateDataFile,
} from "../../../../scripts/data/generate-data.mjs";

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
  it("serializes pit records as JavaScript data", async () => {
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
    assert.deepEqual(Object.keys(generated), ["pits"]);
    assert.match(source, /"status": "healthy"/);
    assert.match(source, /"type": "Small Tree"/);
    assert.match(source, /"purposes": \[/);
    assert.match(source, /"Flower \(Showy\)"/);
    assert.doesNotMatch(source, /\b(?:STATUS|PLANT_TYPES|PLANT_PURPOSES)\b/);
  });
});

describe("generateDataFile", () => {
  it("writes generated JavaScript from the CSV source", async () => {
    const output = await createOutputPath();

    await generateDataFile({ output });

    const generatedSource = await readFile(output, "utf8");
    const sourcePits = await readPitsCsv();

    assert.equal(generatedSource, generateData(sourcePits));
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
