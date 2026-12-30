import { test } from "vitest";
import assert from "node:assert/strict";
import {
  DEFAULT_MAP_CONFIG,
  resolveMapConfig,
} from "../../../../../lib/components/map/util.js";

test("map configuration exposes defaults and merges nested options", () => {
  const config = resolveMapConfig({ zoomControl: { zoomInLabel: "Enlarge" } });
  assert.equal(config.pitRadius, DEFAULT_MAP_CONFIG.pitRadius);
  assert.equal(config.zoomControl.zoomInLabel, "Enlarge");
  assert.equal(
    config.zoomControl.zoomOutLabel,
    DEFAULT_MAP_CONFIG.zoomControl.zoomOutLabel,
  );
});

test("map configuration rejects invalid zoom and marker values", () => {
  assert.throws(() => resolveMapConfig({ pitRadius: 0 }), RangeError);
  assert.throws(() => resolveMapConfig({ minZoom: 2, maxZoom: 1 }), RangeError);
  assert.throws(() => resolveMapConfig({ initialZoom: 11 }), RangeError);
  assert.throws(() => resolveMapConfig({ maxZoom: "large" }), TypeError);
});

test("map configuration rejects invalid nested configuration objects", () => {
  assert.throws(
    () => resolveMapConfig({ northIndicator: null }),
    /Map config "northIndicator" must be an object\./,
  );
  assert.throws(
    () => resolveMapConfig({ northIndicator: [] }),
    /Map config "northIndicator" must be an object\./,
  );
  assert.throws(
    () => resolveMapConfig({ northIndicator: "invalid" }),
    /Map config "northIndicator" must be an object\./,
  );
  assert.throws(
    () => resolveMapConfig({ zoomControl: null }),
    /Map config "zoomControl" must be an object\./,
  );
  assert.throws(
    () => resolveMapConfig({ zoomControl: [] }),
    /Map config "zoomControl" must be an object\./,
  );
  assert.throws(
    () => resolveMapConfig({ zoomControl: "invalid" }),
    /Map config "zoomControl" must be an object\./,
  );
});
