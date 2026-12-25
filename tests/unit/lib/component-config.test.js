import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PIT_MODAL_CONFIG,
  resolvePitModalConfig,
} from "../../../lib/components/pit-modal/pit-modal.js";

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
