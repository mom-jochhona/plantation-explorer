import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { assembleHtml } from "../../../scripts/assemble-html.mjs";

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "html-assembly-"));
  const demo = join(root, "demo");
  await mkdir(demo, { recursive: true });
  return { root, demo };
}

test("assembles demo assets", async () => {
  const { root, demo } = await fixture();

  try {
    await mkdir(join(demo, "assets"), { recursive: true });
    await writeFile(join(demo, "assets/map.svg"), "<svg>Map</svg>");
    const html = await assembleHtml("<!-- @include assets/map.svg -->", demo);
    assert.match(html, /<svg>Map<\/svg>/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("assembles reusable fragments from root lib", async () => {
  const { root, demo } = await fixture();

  try {
    await mkdir(join(root, "lib/components/filters"), { recursive: true });
    await writeFile(
      join(root, "lib/components/filters/filters.html"),
      "<div>Filters</div>",
    );
    const html = await assembleHtml(
      "<!-- @include ../lib/components/filters/filters.html -->",
      demo,
    );
    assert.match(html, /<div>Filters<\/div>/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("rejects circular fragment includes", async () => {
  const { root, demo } = await fixture();

  try {
    await mkdir(join(demo, "assets"), { recursive: true });
    await writeFile(
      join(demo, "assets/first.html"),
      "<!-- @include assets/second.html -->",
    );
    await writeFile(
      join(demo, "assets/second.html"),
      "<!-- @include assets/first.html -->",
    );
    await assert.rejects(
      assembleHtml("<!-- @include assets/first.html -->", demo),
      /Circular HTML fragment include/,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("rejects include paths outside allowed directories", async () => {
  const { root, demo } = await fixture();

  try {
    await assert.rejects(
      assembleHtml("<!-- @include ../../outside.html -->", demo),
      /Invalid HTML fragment path/,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
