import test from "node:test";
import assert from "node:assert/strict";

import { createUrlState } from "../../../../../../lib/components/plantation-explorer/utils/url-state.js";

function createBrowserMocks(initialUrl) {
  const location = { href: initialUrl };
  const calls = [];

  const history = {
    state: { existing: true },

    pushState(state, title, url) {
      calls.push({ method: "pushState", state, title, url });
      this.state = state;
      location.href = url.toString();
    },

    replaceState(state, title, url) {
      calls.push({ method: "replaceState", state, title, url });
      this.state = state;
      location.href = url.toString();
    },
  };

  return { location, history, calls };
}

test("reads an arbitrary URL parameter", () => {
  const { location, history } = createBrowserMocks(
    "https://example.com/?pitId=AVENUE-2",
  );
  const urlState = createUrlState({ location, history });

  assert.equal(urlState.getParam("pitId"), "AVENUE-2");
  assert.equal(urlState.getParam("missing"), null);
});

test("reads a requested set of parameters with empty defaults", () => {
  const { location, history } = createBrowserMocks(
    "https://example.com/?status=healthy&species=Neem",
  );
  const urlState = createUrlState({ location, history });

  assert.deepEqual(urlState.getParams(["status", "species", "type"]), {
    status: "healthy",
    species: "Neem",
    type: "",
  });
});

test("sets a parameter using replaceState by default", () => {
  const { location, history, calls } = createBrowserMocks(
    "https://example.com/?section=A#map",
  );
  const urlState = createUrlState({ location, history });

  urlState.setParam("pitId", "AVENUE-2");

  const url = new URL(location.href);
  assert.equal(url.searchParams.get("pitId"), "AVENUE-2");
  assert.equal(url.searchParams.get("section"), "A");
  assert.equal(url.hash, "#map");
  assert.equal(calls[0].method, "replaceState");
  assert.deepEqual(calls[0].state, history.state);
});

test("sets a parameter with pushState and supplied history state", () => {
  const { location, history, calls } = createBrowserMocks(
    "https://example.com/",
  );
  const urlState = createUrlState({ location, history });
  const state = { pitModal: true };

  urlState.setParam("pitId", "AVENUE-2", { method: "pushState", state });

  assert.equal(new URL(location.href).searchParams.get("pitId"), "AVENUE-2");
  assert.equal(calls[0].method, "pushState");
  assert.deepEqual(history.state, state);
});

test("removes a parameter when its value is empty", () => {
  const { location, history } = createBrowserMocks(
    "https://example.com/?pitId=AVENUE-2&section=A#map",
  );
  const urlState = createUrlState({ location, history });

  urlState.setParam("pitId", "");

  const url = new URL(location.href);
  assert.equal(url.searchParams.has("pitId"), false);
  assert.equal(url.searchParams.get("section"), "A");
  assert.equal(url.hash, "#map");
});

test("replaces supplied parameters without changing unrelated URL state", () => {
  const { location, history, calls } = createBrowserMocks(
    "https://example.com/?pitId=R1-1&status=healthy&section=A#map",
  );
  const urlState = createUrlState({ location, history });

  urlState.replaceParams({ status: "weak", species: "Neem" });

  const url = new URL(location.href);
  assert.equal(url.searchParams.get("pitId"), "R1-1");
  assert.equal(url.searchParams.get("status"), "weak");
  assert.equal(url.searchParams.get("species"), "Neem");
  assert.equal(url.searchParams.get("section"), "A");
  assert.equal(url.hash, "#map");
  assert.equal(calls[0].method, "replaceState");
});

test("removes only supplied parameters when their values are empty", () => {
  const { location, history } = createBrowserMocks(
    "https://example.com/?status=healthy&species=Neem&section=A",
  );
  const urlState = createUrlState({ location, history });

  urlState.replaceParams({ status: "", species: "" });

  const url = new URL(location.href);
  assert.equal(url.searchParams.has("status"), false);
  assert.equal(url.searchParams.has("species"), false);
  assert.equal(url.searchParams.get("section"), "A");
});

test("encodes parameter values", () => {
  const { location, history } = createBrowserMocks("https://example.com/");
  const urlState = createUrlState({ location, history });

  urlState.replaceParams({ species: "Neem Tree" });

  assert.equal(new URL(location.href).searchParams.get("species"), "Neem Tree");
});

test("prepares a URL with all search parameters cleared without changing history", () => {
  const { location, history, calls } = createBrowserMocks(
    "https://example.com/map?status=healthy&pitId=R1-1&source=viewer#map",
  );
  const urlState = createUrlState({ location, history });

  const url = urlState.resetUrl("/map");

  assert.equal(url.href, "https://example.com/map");
  assert.equal(
    location.href,
    "https://example.com/map?status=healthy&pitId=R1-1&source=viewer#map",
  );
  assert.equal(calls.length, 0);
  assert.equal(history.state.existing, true);
});
