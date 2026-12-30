import { test } from "vitest";
import assert from "node:assert/strict";

import { createPitNavigation } from "../../../../../lib/components/pit-modal/navigation.js";

const pits = [{ id: "R1-1" }, { id: "R1-2" }, { id: "R1-3" }];

test("starts without a selected pit", () => {
  const navigation = createPitNavigation({
    pits,
    onChange() {},
  });

  assert.equal(navigation.getIndex(), -1);
  assert.equal(navigation.getCurrentPit(), null);
});

test("selects a pit and notifies onChange with the pit and index", () => {
  const changes = [];
  const navigation = createPitNavigation({
    pits,
    onChange: (pit, index) => changes.push({ pit, index }),
  });

  assert.equal(navigation.setIndex(1), true);
  assert.equal(navigation.getIndex(), 1);
  assert.equal(navigation.getCurrentPit(), pits[1]);
  assert.deepEqual(changes, [{ pit: pits[1], index: 1 }]);
});

test("moves to the previous and next pit", () => {
  const changes = [];
  const navigation = createPitNavigation({
    pits,
    onChange: (pit, index) => changes.push(index),
  });

  assert.equal(navigation.setIndex(1), true);
  assert.equal(navigation.previous(), true);
  assert.equal(navigation.getIndex(), 0);
  assert.equal(navigation.next(), true);
  assert.equal(navigation.getIndex(), 1);
  assert.deepEqual(changes, [1, 0, 1]);
});

test("does not move beyond either end of the pit list", () => {
  const navigation = createPitNavigation({
    pits,
    onChange() {},
  });

  assert.equal(navigation.setIndex(0), true);
  assert.equal(navigation.previous(), false);
  assert.equal(navigation.getIndex(), 0);

  assert.equal(navigation.setIndex(pits.length - 1), true);
  assert.equal(navigation.next(), false);
  assert.equal(navigation.getIndex(), pits.length - 1);
});

test("rejects invalid indexes without changing the current selection", () => {
  const navigation = createPitNavigation({
    pits,
    onChange() {},
  });

  assert.equal(navigation.setIndex(1), true);

  for (const invalidIndex of [-1, pits.length, 1.5, NaN, "1", null]) {
    assert.equal(navigation.setIndex(invalidIndex), false);
    assert.equal(navigation.getIndex(), 1);
    assert.equal(navigation.getCurrentPit(), pits[1]);
  }
});

test("handles an empty pit list", () => {
  const navigation = createPitNavigation({
    pits: [],
    onChange() {},
  });

  assert.equal(navigation.setIndex(0), false);
  assert.equal(navigation.next(), false);
  assert.equal(navigation.previous(), false);
  assert.equal(navigation.getIndex(), -1);
  assert.equal(navigation.getCurrentPit(), null);
});

test("next skips pits hidden by filters", () => {
  const filteredPits = [
    { id: "R1-1" },
    { id: "R1-2", isVisibleOnMap: false },
    { id: "R1-3" },
  ];

  const navigation = createPitNavigation({
    pits: filteredPits,
    onChange() {},
  });

  navigation.setIndex(0);

  assert.equal(navigation.next(), true);
  assert.equal(navigation.getIndex(), 2);
  assert.equal(navigation.getCurrentPit(), filteredPits[2]);
});

test("previous skips pits hidden by filters", () => {
  const filteredPits = [
    { id: "R1-1" },
    { id: "R1-2", isVisibleOnMap: false },
    { id: "R1-3" },
  ];

  const navigation = createPitNavigation({
    pits: filteredPits,
    onChange() {},
  });

  navigation.setIndex(2);

  assert.equal(navigation.previous(), true);
  assert.equal(navigation.getIndex(), 0);
  assert.equal(navigation.getCurrentPit(), filteredPits[0]);
});

test("uses the current visibility when navigating", () => {
  const filteredPits = [{ id: "R1-1" }, { id: "R1-2" }, { id: "R1-3" }];

  const navigation = createPitNavigation({
    pits: filteredPits,
    onChange() {},
  });

  navigation.setIndex(0);

  filteredPits[1].isVisibleOnMap = false;

  assert.equal(navigation.next(), true);
  assert.equal(navigation.getIndex(), 2);
});

test("does not navigate when the current pit is hidden", () => {
  const filteredPits = [{ id: "R1-1" }, { id: "R1-2" }];

  const navigation = createPitNavigation({
    pits: filteredPits,
    onChange() {},
  });

  navigation.setIndex(0);
  filteredPits[0].isVisibleOnMap = false;

  assert.equal(navigation.next(), false);
  assert.equal(navigation.previous(), false);
  assert.equal(navigation.getIndex(), 0);
});

test("canGoPrevious and canGoNext reflect navigation boundaries", () => {
  const navigation = createPitNavigation({
    pits,
    onChange() {},
  });

  assert.equal(navigation.canGoPrevious(), false);
  assert.equal(navigation.canGoNext(), false);

  navigation.setIndex(0);

  assert.equal(navigation.canGoPrevious(), false);
  assert.equal(navigation.canGoNext(), true);

  navigation.setIndex(1);

  assert.equal(navigation.canGoPrevious(), true);
  assert.equal(navigation.canGoNext(), true);

  navigation.setIndex(2);

  assert.equal(navigation.canGoPrevious(), true);
  assert.equal(navigation.canGoNext(), false);
});

test("canGoPrevious and canGoNext respect filtered pits", () => {
  const filteredPits = [
    { id: "R1-1" },
    { id: "R1-2", isVisibleOnMap: false },
    { id: "R1-3" },
  ];

  const navigation = createPitNavigation({
    pits: filteredPits,
    onChange() {},
  });

  navigation.setIndex(0);

  assert.equal(navigation.canGoPrevious(), false);
  assert.equal(navigation.canGoNext(), true);

  navigation.setIndex(2);

  assert.equal(navigation.canGoPrevious(), true);
  assert.equal(navigation.canGoNext(), false);
});

test("canGoPrevious and canGoNext reflect visibility changes dynamically", () => {
  const filteredPits = [{ id: "R1-1" }, { id: "R1-2" }, { id: "R1-3" }];

  const navigation = createPitNavigation({
    pits: filteredPits,
    onChange() {},
  });

  navigation.setIndex(1);

  assert.equal(navigation.canGoPrevious(), true);
  assert.equal(navigation.canGoNext(), true);

  filteredPits[0].isVisibleOnMap = false;
  filteredPits[2].isVisibleOnMap = false;

  assert.equal(navigation.canGoPrevious(), false);
  assert.equal(navigation.canGoNext(), false);
});

test("canGoPrevious and canGoNext return false when current pit is hidden", () => {
  const filteredPits = [{ id: "R1-1" }, { id: "R1-2" }];

  const navigation = createPitNavigation({
    pits: filteredPits,
    onChange() {},
  });

  navigation.setIndex(0);
  filteredPits[0].isVisibleOnMap = false;

  assert.equal(navigation.canGoPrevious(), false);
  assert.equal(navigation.canGoNext(), false);
});
