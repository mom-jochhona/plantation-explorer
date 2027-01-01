import assert from "node:assert/strict";
import { test } from "vitest";

import {
  createNavigation,
  NAVIGATION_EVENT,
} from "../../../../../demo/js/utils/navigation.js";

class MockEventTarget {
  listeners = new Map();

  contains() {
    return true;
  }

  addEventListener(type, listener) {
    const listeners = this.listeners.get(type) ?? new Set();
    listeners.add(listener);
    this.listeners.set(type, listeners);
  }

  removeEventListener(type, listener) {
    this.listeners.get(type)?.delete(listener);
  }

  dispatchEvent(event) {
    for (const listener of this.listeners.get(event.type) ?? []) {
      listener(event);
    }
  }

  emit(type, event = {}) {
    event.type = type;
    this.dispatchEvent(event);
  }
}

class MockCustomEvent {
  constructor(type, options = {}) {
    this.type = type;
    this.detail = options.detail;
  }
}

function createBrowser(
  initialUrl = "https://example.test/map?section=A#map",
  initialize = true,
) {
  const root = new MockEventTarget();
  const windowRef = new MockEventTarget();
  const calls = [];
  const location = {
    get href() {
      return currentUrl;
    },
    set href(value) {
      currentUrl = value;
    },
  };
  let currentUrl = initialUrl;

  const history = {
    state: { existing: true },
    pushState(state, title, url) {
      calls.push({ method: "pushState", state, title, url });
      this.state = state;
      currentUrl = url.toString();
    },
    replaceState(state, title, url) {
      calls.push({ method: "replaceState", state, title, url });
      this.state = state;
      currentUrl = url.toString();
    },
    back() {
      calls.push({ method: "back" });
    },
  };

  Object.assign(windowRef, {
    location,
    history,
    CustomEvent: MockCustomEvent,
  });

  const navigation = initialize ? createNavigation({ root, windowRef }) : null;

  return { root, windowRef, location, history, calls, navigation };
}

function createLink({
  href = "/plants?purpose=Shade",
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

function createClickEvent(link, overrides = {}) {
  return {
    target: {
      closest: (selector) =>
        selector === "a[data-internal-navigation]" ? link : null,
    },
    button: 0,
    defaultPrevented: false,
    preventDefault() {
      this.defaultPrevented = true;
    },
    ...overrides,
  };
}

test("requires a root with contains()", () => {
  const { root, windowRef } = createBrowser();
  root.contains = undefined;

  assert.throws(
    () => createNavigation({ root, windowRef }),
    /event-listening root with contains\(\)/,
  );
});

test("requires a window with CustomEvent", () => {
  const { root, windowRef } = createBrowser();
  windowRef.CustomEvent = undefined;

  assert.throws(() => createNavigation({ root, windowRef }), /browser window/);
});

test("removes the click listener when popstate registration fails", () => {
  const { root, windowRef } = createBrowser(undefined, false);
  const error = new Error("Unable to register popstate listener");
  const removeEventListener = root.removeEventListener.bind(root);
  const removedListeners = [];

  root.removeEventListener = (type, listener) => {
    removedListeners.push({ type, listener });
    removeEventListener(type, listener);
  };
  windowRef.addEventListener = (type) => {
    if (type === "popstate") throw error;
  };

  assert.throws(
    () => createNavigation({ root, windowRef }),
    (caughtError) => caughtError === error,
  );
  assert.equal(root.listeners.get("click")?.size ?? 0, 0);
  assert.equal(removedListeners.length, 1);
  assert.equal(removedListeners[0].type, "click");
});

test("navigate creates a history entry and emits a navigation event", () => {
  const { navigation, windowRef, calls } = createBrowser();
  const events = [];
  windowRef.addEventListener(NAVIGATION_EVENT, (event) => {
    events.push(event.detail);
  });

  navigation.navigate("/plants?purpose=Shade");

  assert.equal(calls[0].method, "pushState");
  assert.equal(calls[0].url.href, "https://example.test/plants?purpose=Shade");
  assert.equal(events.length, 1);
  assert.equal(events[0].source, "navigate");
  assert.equal(events[0].url.pathname, "/plants");
  assert.deepEqual(events[0].state, { existing: true });
});

test("updateSearchParams merges partial parameters and replaces the current entry", () => {
  const { navigation, location, calls } = createBrowser();

  navigation.updateSearchParams(
    { purpose: "Shade", section: null },
    { history: "replace" },
  );

  const url = new URL(location.href);
  assert.equal(url.pathname, "/map");
  assert.equal(url.searchParams.get("purpose"), "Shade");
  assert.equal(url.searchParams.has("section"), false);
  assert.equal(url.hash, "#map");
  navigation.updateSearchParams(
    { page: 0, enabled: false },
    { history: "replace" },
  );
  assert.equal(new URL(location.href).searchParams.get("page"), "0");
  assert.equal(new URL(location.href).searchParams.get("enabled"), "false");
  assert.equal(new URL(location.href).searchParams.get("purpose"), "Shade");
  assert.equal(calls[0].method, "replaceState");
});

test("updateSearchParams can push and accepts generic history state", () => {
  const { navigation, history, calls } = createBrowser();
  const state = { modalOpen: true, unrelated: "preserved by caller" };

  navigation.updateSearchParams({ pitId: "P-12" }, { history: "push", state });

  assert.equal(calls[0].method, "pushState");
  assert.deepEqual(history.state, state);
  assert.equal(new URL(calls[0].url).searchParams.get("pitId"), "P-12");
});

test("updateSearchParams requires an explicit history policy", () => {
  const { navigation } = createBrowser();

  assert.throws(
    () => navigation.updateSearchParams({ purpose: "Shade" }),
    /history to be either "push" or "replace"/,
  );
});

test("intercepts eligible internal links and emits their source link", () => {
  const { navigation, root, windowRef, calls } = createBrowser();
  const link = createLink();
  const events = [];
  windowRef.addEventListener(NAVIGATION_EVENT, (event) => {
    events.push(event.detail);
  });
  const click = createClickEvent(link);

  root.emit("click", click);

  assert.equal(click.defaultPrevented, true);
  assert.equal(calls[0].method, "pushState");
  assert.equal(calls[0].state, null);
  assert.equal(events[0].source, "link");
  assert.equal(events[0].link, link);
  assert.equal(events[0].url.pathname, "/plants");
  navigation.destroy();
});

test("does not intercept modified clicks, downloads, external links, or other targets", () => {
  const { navigation, root, calls } = createBrowser();
  const eligibleLink = createLink();
  const modifiedEvents = [
    createClickEvent(eligibleLink, { button: 1 }),
    createClickEvent(eligibleLink, { metaKey: true }),
    createClickEvent(eligibleLink, { ctrlKey: true }),
    createClickEvent(eligibleLink, { shiftKey: true }),
    createClickEvent(eligibleLink, { altKey: true }),
    createClickEvent(eligibleLink, { defaultPrevented: true }),
    createClickEvent(createLink({ download: true })),
    createClickEvent(createLink({ target: "_blank" })),
    createClickEvent(createLink({ href: "https://elsewhere.test/" })),
    createClickEvent(createLink({ href: "" })),
  ];

  for (const event of modifiedEvents) {
    const wasDefaultPrevented = event.defaultPrevented;

    root.emit("click", event);

    assert.equal(event.defaultPrevented, wasDefaultPrevented);
  }

  assert.equal(calls.length, 0);
  navigation.destroy();
});

test("ignores links outside the configured root", () => {
  const { navigation, root, calls } = createBrowser();
  const event = {
    target: { closest: () => createLink() },
    button: 0,
    preventDefault() {
      this.defaultPrevented = true;
    },
  };

  root.contains = () => false;
  root.emit("click", event);

  assert.equal(event.defaultPrevented, undefined);
  assert.equal(calls.length, 0);
  navigation.destroy();
});

test("emits the same navigation event for browser back and forward", () => {
  const { navigation, windowRef, history, location } = createBrowser();
  const events = [];
  windowRef.addEventListener(NAVIGATION_EVENT, (event) => {
    events.push(event.detail);
  });

  location.href = "https://example.test/previous";
  history.state = { previous: true };
  windowRef.emit("popstate");

  assert.equal(events.length, 1);
  assert.equal(events[0].source, "popstate");
  assert.equal(events[0].url.href, "https://example.test/previous");
  assert.deepEqual(events[0].state, { previous: true });
  navigation.destroy();
});

test("back delegates to browser history", () => {
  const { navigation, calls } = createBrowser();

  navigation.back();

  assert.deepEqual(calls, [{ method: "back" }]);
  navigation.destroy();
});

test("destroy removes the click and popstate listeners", () => {
  const { navigation, root, windowRef, calls } = createBrowser();

  navigation.destroy();
  root.emit("click", createClickEvent(createLink()));
  windowRef.emit("popstate");

  assert.equal(calls.length, 0);
  assert.equal(root.listeners.get("click").size, 0);
  assert.equal(windowRef.listeners.get("popstate").size, 0);
});
