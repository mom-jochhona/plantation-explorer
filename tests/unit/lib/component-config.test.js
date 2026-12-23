import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_MAP_CONFIG,
  resolveMapConfig,
} from "../../../lib/components/map/map.js";
import {
  DEFAULT_PIT_MODAL_CONFIG,
  resolvePitModalConfig,
} from "../../../lib/components/pit-modal/pit-modal.js";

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

test("pit modal configuration exposes defaults and custom labels", () => {
  const config = resolvePitModalConfig({ closeLabel: "Dismiss" });
  assert.equal(config.imageBaseUrl, DEFAULT_PIT_MODAL_CONFIG.imageBaseUrl);
  assert.equal(config.closeLabel, "Dismiss");
  assert.equal("purposeSearchParam" in config, false);
});

test("pit modal configuration prefers config values and supports legacy arguments", () => {
  const config = resolvePitModalConfig(
    {
      imageBaseUrl: "https://new.example/photos",
    },
    "https://old.example/photos",
  );
  assert.equal(config.imageBaseUrl, "https://new.example/photos");
  const legacy = resolvePitModalConfig({}, "https://legacy.example/photos");
  assert.equal(legacy.imageBaseUrl, "https://legacy.example/photos");
});

test("pit modal configuration rejects invalid values", () => {
  assert.throws(() => resolvePitModalConfig({ closeLabel: "" }), TypeError);
  assert.throws(() => resolvePitModalConfig({ imageBaseUrl: 42 }), TypeError);
});
