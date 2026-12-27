import assert from "node:assert/strict";
import { test } from "node:test";

import { getInternalNavigationUrl } from "../../../../../demo/js/utils/internal-navigation.js";

function createRoot(link) {
  return {
    contains: (element) => element === link,
  };
}

function createLink({
  href = "/?purpose=Shade",
  target = null,
  download = false,
} = {}) {
  return {
    hasAttribute: (name) => name === "download" && download,
    getAttribute(name) {
      if (name === "href") return href;
      if (name === "target") return target;
      return null;
    },
  };
}

function createEvent(link, overrides = {}) {
  return {
    target: {
      closest: (selector) => (selector === "a[data-router-link]" ? link : null),
    },
    button: 0,
    defaultPrevented: false,
    ...overrides,
  };
}

const location = { href: "https://example.test/map" };

test("returns the URL for an opted-in same-origin link", () => {
  const link = createLink();
  const url = getInternalNavigationUrl(createEvent(link), {
    root: createRoot(link),
    location,
  });

  assert.equal(url.href, "https://example.test/?purpose=Shade");
});

test("resolves relative links against the current location", () => {
  const link = createLink({ href: "../plants?purpose=Fruit" });
  const url = getInternalNavigationUrl(createEvent(link), {
    root: createRoot(link),
    location,
  });

  assert.equal(url.href, "https://example.test/plants?purpose=Fruit");
});

test("ignores links that are not eligible for client-side navigation", () => {
  const link = createLink();
  const root = createRoot(link);
  const ineligibleEvents = [
    createEvent(link, { defaultPrevented: true }),
    createEvent(link, { button: 1 }),
    createEvent(link, { metaKey: true }),
    createEvent(link, { ctrlKey: true }),
    createEvent(link, { shiftKey: true }),
    createEvent(link, { altKey: true }),
  ];

  for (const event of ineligibleEvents) {
    assert.equal(getInternalNavigationUrl(event, { root, location }), null);
  }
});

test("ignores links outside the root, downloads, and non-self targets", () => {
  const outsideLink = createLink();
  const downloadLink = createLink({ download: true });
  const targetedLink = createLink({ target: "_blank" });

  assert.equal(
    getInternalNavigationUrl(createEvent(outsideLink), {
      root: { contains: () => false },
      location,
    }),
    null,
  );
  assert.equal(
    getInternalNavigationUrl(createEvent(downloadLink), {
      root: createRoot(downloadLink),
      location,
    }),
    null,
  );
  assert.equal(
    getInternalNavigationUrl(createEvent(targetedLink), {
      root: createRoot(targetedLink),
      location,
    }),
    null,
  );
});

test("ignores missing hrefs and external destinations", () => {
  const missingHref = createLink({ href: "" });
  const externalLink = createLink({ href: "https://other.test/" });

  assert.equal(
    getInternalNavigationUrl(createEvent(missingHref), {
      root: createRoot(missingHref),
      location,
    }),
    null,
  );
  assert.equal(
    getInternalNavigationUrl(createEvent(externalLink), {
      root: createRoot(externalLink),
      location,
    }),
    null,
  );
});

test("ignores targets that are not opted-in router links", () => {
  const link = createLink();
  const event = {
    target: { closest: () => null },
    button: 0,
  };

  assert.equal(
    getInternalNavigationUrl(event, { root: createRoot(link), location }),
    null,
  );
});
