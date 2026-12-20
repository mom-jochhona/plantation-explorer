import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { schema } from "../index.js";

describe("public plantation data contract", () => {
  it("describes fields without prescribing application vocabulary", () => {
    assert.ok(schema.fields.id.required);
    assert.deepEqual(schema.fields.status, { type: "string", required: true });
    assert.deepEqual(schema.fields.type, { type: "string", required: true });
    assert.deepEqual(schema.fields.purposes, {
      type: "array",
      required: true,
      items: { type: "string" },
    });
    assert.equal(schema.fields.name.requiredWhen, undefined);
    assert.equal(schema.fields.name.forbiddenWhen, undefined);
  });

  it("keeps demo dataset assertions out of the reusable schema", () => {
    assert.equal(Object.hasOwn(schema, "pitCount"), false);
    assert.equal(Object.hasOwn(schema, "statusCounts"), false);
  });
});
