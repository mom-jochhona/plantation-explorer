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

test("defaults optional presentation settings", () => {
  assert.deepEqual(resolveConfiguration({ pits: [] }), {
    pits: [],
    pitRenderingSpec: {},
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
    { pits, pitRenderingSpec, mapConfig, pitModalConfig },
  );
});

test("does not expose a separate purpose query parameter option", () => {
  const { pitModalConfig } = resolveConfiguration({
    pits: [],
    purposeSearchParam: "use",
  });

  assert.deepEqual(pitModalConfig, {});
});

test("rejects an invalid pit rendering specification", () => {
  assert.throws(
    () => resolveConfiguration({ pits: [], pitRenderingSpec: [] }),
    /pitRenderingSpec must be an object/,
  );
});
