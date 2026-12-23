import assert from "node:assert/strict";
import test from "node:test";
import { resolveConfiguration } from "../../../../../lib/components/plantation-explorer/configuration.js";

test("requires a pits array", () => {
  assert.throws(() => resolveConfiguration(), /requires a pits array/);
  assert.throws(
    () => resolveConfiguration({ pits: {} }),
    /requires a pits array/,
  );
});

test("defaults optional data and presentation settings", () => {
  assert.deepEqual(resolveConfiguration({ pits: [] }), {
    pits: [],
    observations: [],
    pitRenderingSpec: {},
    mapConfig: {},
    pitModalConfig: {},
  });
});

test("passes observations through without interpreting them", () => {
  const observations = [
    { plantId: "P1", date: "20261223", type: "health", note: "Healthy" },
  ];

  assert.deepEqual(
    resolveConfiguration({ pits: [], observations }).observations,
    observations,
  );
});

test("rejects a non-array observations value", () => {
  assert.throws(
    () => resolveConfiguration({ pits: [], observations: {} }),
    /observations must be an array/,
  );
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
      observations: [],
      pitRenderingSpec,
      mapConfig,
      pitModalConfig,
    },
  );
});

test("rejects an invalid pit rendering specification", () => {
  assert.throws(
    () => resolveConfiguration({ pits: [], pitRenderingSpec: [] }),
    /pitRenderingSpec must be an object/,
  );
});
