import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { PlantationExplorer } from "../../../lib/index.js";

describe("public library entry point", () => {
  it("exports PlantationExplorer", () => {
    assert.equal(typeof PlantationExplorer, "function");
  });
});
