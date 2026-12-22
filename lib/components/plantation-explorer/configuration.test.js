import assert from "node:assert/strict";
import test from "node:test";
import { resolveConfiguration } from "./configuration.js";

test("requires a pits array", () => {
  assert.throws(() => resolveConfiguration(), /requires a pits array/);
  assert.throws(
    () => resolveConfiguration({ pits: {} }),
    /requires a pits array/,
  );
});

test("defaults optional presentation and URL settings", () => {
  assert.deepEqual(resolveConfiguration({ pits: [] }), {
    pits: [],
    pitRenderingSpec: {},
    searchParams: {
      status: "status",
      name: "name",
      type: "type",
      purpose: "purpose",
      pitId: "pitId",
    },
    mapConfig: {},
    pitModalConfig: {},
  });
});

test("separates pit rendering, map, and modal settings internally", () => {
  const pits = [{ id: "P1" }];
  const pitRenderingSpec = { healthy: { fill: "#0f0" } };
  const mapConfig = { initialZoom: 2, title: "Plantation map" };
  const pitModalConfig = {
    imageBaseUrl: "https://example.com/photos",
    closeLabel: "Close details",
  };

  assert.deepEqual(
    resolveConfiguration({
      pits,
      pitRenderingSpec,
      ...mapConfig,
      ...pitModalConfig,
    }),
    {
      pits,
      pitRenderingSpec,
      searchParams: {
        status: "status",
        name: "name",
        type: "type",
        purpose: "purpose",
        pitId: "pitId",
      },
      mapConfig,
      pitModalConfig,
    },
  );
});

test("allows consumers to configure all URL search parameter names", () => {
  const searchParams = {
    status: "health",
    name: "plant",
    type: "kind",
    purpose: "use",
    pitId: "pit",
  };

  assert.deepEqual(
    resolveConfiguration({ pits: [], searchParams }).searchParams,
    searchParams,
  );
});

test("rejects invalid URL search parameter configuration", () => {
  assert.throws(
    () => resolveConfiguration({ pits: [], searchParams: [] }),
    /searchParams must be an object/,
  );
  assert.throws(
    () => resolveConfiguration({ pits: [], searchParams: { purpose: "" } }),
    /searchParams."purpose" must be a non-empty string/,
  );
  assert.throws(
    () =>
      resolveConfiguration({
        pits: [],
        searchParams: { status: "filter", name: "filter" },
      }),
    /searchParams values must be unique/,
  );
  assert.throws(
    () => resolveConfiguration({ pits: [], searchParams: { custom: "value" } }),
    /Unsupported Plantation Explorer search parameter/,
  );
});

test("rejects an invalid pit rendering specification", () => {
  assert.throws(
    () => resolveConfiguration({ pits: [], pitRenderingSpec: [] }),
    /pitRenderingSpec must be an object/,
  );
});
