import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { schema } from "../../../../lib/index.js";

describe("public plantation data contract", () => {
  it("marks the shared record fields as required", () => {
    assert.equal(schema.fields.id.required, true);
    assert.deepEqual(schema.fields.status, { type: "string", required: true });
    assert.deepEqual(schema.fields.type, { type: "string", required: true });
    assert.deepEqual(schema.fields.purposes, {
      type: "array",
      required: true,
      items: { type: "string" },
    });
  });

  it("does not require a plant name in the shared schema", () => {
    assert.equal(schema.fields.name.required, undefined);
  });

  it("does not include demo dataset assertions", () => {
    assert.equal(Object.hasOwn(schema, "pitCount"), false);
    assert.equal(Object.hasOwn(schema, "statusCounts"), false);
  });
});
