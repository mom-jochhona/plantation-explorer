import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { PlantationExplorer } from "./index.js";

describe("public library entry point", () => {
  it("exports the PlantationExplorer custom element", () => {
    assert.equal(typeof PlantationExplorer, "function");
    assert.equal(PlantationExplorer.name, "PlantationExplorer");
  });
});
