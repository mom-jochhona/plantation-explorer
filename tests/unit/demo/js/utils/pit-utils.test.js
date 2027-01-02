import assert from "node:assert/strict";
import { test } from "vitest";

import {
  getFilters,
  initializePitFiltering,
  preparePitObservations,
} from "../../../../../demo/js/utils/pit-utils.js";

const STATUS = { HEALTHY: "healthy", WEAK: "weak", EMPTY: "empty" };
const TYPE = {
  BIG_TREE: "Big Tree",
  SMALL_TREE: "Small Tree",
  GROUND_COVER: "Ground Cover",
};

function createPits() {
  return [
    {
      id: "PIT-1",
      status: STATUS.HEALTHY,
      name: { common: "Mango" },
      type: TYPE.BIG_TREE,
      purposes: ["Fruit", "Shade"],
      plantationDate: "20240909",
    },
    {
      id: "PIT-2",
      status: STATUS.WEAK,
      name: { common: "Mango" },
      type: TYPE.SMALL_TREE,
      purposes: ["Fruit"],
      plantationDate: "20251225",
    },
    {
      id: "PIT-3",
      status: STATUS.HEALTHY,
      name: { common: "Guava" },
      type: TYPE.BIG_TREE,
      purposes: ["Ornamental"],
      plantationDate: "20260826",
    },
    {
      id: "PIT-4",
      status: STATUS.EMPTY,
      type: TYPE.GROUND_COVER,
      purposes: [],
      plantationDate: "20260826",
    },
  ];
}

function getLegacyFilters(pits, filters = {}) {
  const { statuses, names, types, purposes } = getFilters(pits, filters);
  return { statuses, names, types, purposes };
}

test("returns unique plantation dates in chronological order", () => {
  assert.deepEqual(getFilters(createPits()).plantationDates, [
    "20240909",
    "20251225",
    "20260826",
  ]);
});

test("derives plantation date options from other active filters", () => {
  assert.deepEqual(
    getFilters(createPits(), { status: STATUS.WEAK }).plantationDates,
    ["20251225"],
  );
});

test("filters pits by plantation date", () => {
  const pits = createPits();
  const applyFilters = initializePitFiltering(pits);

  applyFilters({ plantationDate: "20251225" });

  assert.deepEqual(
    pits.filter((pit) => pit.isVisibleOnMap).map((pit) => pit.id),
    ["PIT-2"],
  );
});

test("initializes all pits as visible on the map", () => {
  const pits = createPits();
  const applyFilters = initializePitFiltering(pits);

  assert.equal(typeof applyFilters, "function");
  assert.ok(pits.every((pit) => pit.isVisibleOnMap));
});

test("returns all unique filter options without active filters", () => {
  assert.deepEqual(getLegacyFilters(createPits()), {
    statuses: ["empty", "healthy", "weak"],
    names: ["Guava", "Mango"],
    types: ["Big Tree", "Ground Cover", "Small Tree"],
    purposes: ["Fruit", "Ornamental", "Shade"],
  });
});

test("derives status options from active name and type filters", () => {
  assert.deepEqual(
    getLegacyFilters(createPits(), { name: "Mango", type: TYPE.BIG_TREE }),
    {
      statuses: [STATUS.HEALTHY],
      names: ["Guava", "Mango"],
      types: [TYPE.BIG_TREE, TYPE.SMALL_TREE],
      purposes: ["Fruit", "Shade"],
    },
  );
});

test("derives name options from active status and type filters", () => {
  assert.deepEqual(
    getLegacyFilters(createPits(), {
      status: STATUS.HEALTHY,
      type: TYPE.BIG_TREE,
    }),
    {
      statuses: [STATUS.HEALTHY],
      names: ["Guava", "Mango"],
      types: [TYPE.BIG_TREE],
      purposes: ["Fruit", "Ornamental", "Shade"],
    },
  );
});

test("derives type options from active status and name filters", () => {
  assert.deepEqual(
    getLegacyFilters(createPits(), { status: STATUS.WEAK, name: "Mango" }),
    {
      statuses: [STATUS.HEALTHY, STATUS.WEAK],
      names: ["Mango"],
      types: [TYPE.SMALL_TREE],
      purposes: ["Fruit"],
    },
  );
});

test("derives each filter's options using all other active filters", () => {
  assert.deepEqual(
    getLegacyFilters(createPits(), {
      status: STATUS.HEALTHY,
      name: "Mango",
      type: TYPE.BIG_TREE,
    }),
    {
      statuses: [STATUS.HEALTHY],
      names: ["Guava", "Mango"],
      types: [TYPE.BIG_TREE],
      purposes: ["Fruit", "Shade"],
    },
  );
});

test("filters pits by type", () => {
  const pits = createPits();
  const applyFilters = initializePitFiltering(pits);

  applyFilters({ type: TYPE.SMALL_TREE });

  assert.deepEqual(
    pits.filter((pit) => pit.isVisibleOnMap).map((pit) => pit.id),
    ["PIT-2"],
  );
});

test("combines status, name, and type filters using AND logic", () => {
  const pits = createPits();
  const applyFilters = initializePitFiltering(pits);

  applyFilters({
    status: STATUS.HEALTHY,
    name: "Mango",
    type: TYPE.BIG_TREE,
  });

  assert.deepEqual(
    pits.filter((pit) => pit.isVisibleOnMap).map((pit) => pit.id),
    ["PIT-1"],
  );
});

test("filters pits by purpose", () => {
  const pits = createPits();
  const applyFilters = initializePitFiltering(pits);

  applyFilters({ purpose: "Fruit" });

  assert.deepEqual(
    pits.filter((pit) => pit.isVisibleOnMap).map((pit) => pit.id),
    ["PIT-1", "PIT-2"],
  );
});

test("derives purpose options from the other active filters", () => {
  assert.deepEqual(
    getLegacyFilters(createPits(), {
      status: STATUS.HEALTHY,
      name: "Mango",
      type: TYPE.BIG_TREE,
      purpose: "Fruit",
    }).purposes,
    ["Fruit", "Shade"],
  );
});

test("keeps each filter's options independent of its active value", () => {
  assert.deepEqual(
    getLegacyFilters(createPits(), {
      status: STATUS.HEALTHY,
      name: "Mango",
      type: TYPE.BIG_TREE,
      purpose: "Fruit",
    }),
    {
      statuses: [STATUS.HEALTHY],
      names: ["Mango"],
      types: [TYPE.BIG_TREE],
      purposes: ["Fruit", "Shade"],
    },
  );
});

test("combines purpose with status, name, and type filters using AND logic", () => {
  const pits = createPits();
  const applyFilters = initializePitFiltering(pits);

  applyFilters({
    status: STATUS.HEALTHY,
    name: "Mango",
    type: TYPE.BIG_TREE,
    purpose: "Fruit",
  });

  assert.deepEqual(
    pits.filter((pit) => pit.isVisibleOnMap).map((pit) => pit.id),
    ["PIT-1"],
  );
});

test("does not match pits with no purposes", () => {
  const pits = [{ id: "PIT-1", status: STATUS.HEALTHY, purposes: [] }];
  const applyFilters = initializePitFiltering(pits);

  applyFilters({ purpose: "Fruit" });

  assert.equal(pits[0].isVisibleOnMap, false);
});

test("shows all pits when filters are cleared", () => {
  const pits = createPits();
  const applyFilters = initializePitFiltering(pits);

  applyFilters({
    status: STATUS.HEALTHY,
    name: "Mango",
    type: TYPE.BIG_TREE,
    purpose: "Fruit",
  });
  applyFilters();

  assert.ok(pits.every((pit) => pit.isVisibleOnMap));
});

test("attaches current observations to their matching pits by type", () => {
  const pits = [{ id: "PIT-1" }, { id: "PIT-2" }];
  const observations = [
    {
      plantId: "PIT-1",
      date: "20261220",
      type: "water",
      note: "Needs watering",
      status: "current",
    },
    {
      plantId: "PIT-1",
      date: "20261222",
      type: "health",
      note: "Leaves look healthy",
      status: "current",
    },
    {
      plantId: "PIT-2",
      date: "20261223",
      type: "fruit",
      note: "Fruit is developing",
      status: "current",
    },
  ];

  assert.deepEqual(preparePitObservations(pits, observations), [
    {
      id: "PIT-1",
      observation: {
        water: { date: "20261220", note: "Needs watering" },
        health: { date: "20261222", note: "Leaves look healthy" },
      },
    },
    {
      id: "PIT-2",
      observation: {
        fruit: { date: "20261223", note: "Fruit is developing" },
      },
    },
  ]);
});

test("excludes historical observations", () => {
  const pits = [{ id: "PIT-1" }];
  const observations = [
    {
      plantId: "PIT-1",
      date: "20261218",
      type: "water",
      note: "Watered after planting",
      status: "historical",
    },
  ];

  assert.deepEqual(preparePitObservations(pits, observations), [
    { id: "PIT-1", observation: {} },
  ]);
});

test("uses an empty observation object when a pit has no current observations", () => {
  const pits = [{ id: "PIT-1" }, { id: "PIT-2" }];
  const observations = [
    {
      plantId: "PIT-1",
      date: "20261220",
      type: "water",
      note: "Needs watering",
      status: "current",
    },
  ];

  assert.deepEqual(preparePitObservations(pits, observations), [
    {
      id: "PIT-1",
      observation: {
        water: { date: "20261220", note: "Needs watering" },
      },
    },
    { id: "PIT-2", observation: {} },
  ]);
});

test("does not mutate the original pit objects", () => {
  const pits = [{ id: "PIT-1" }];

  const preparedPits = preparePitObservations(pits, []);

  assert.deepEqual(pits, [{ id: "PIT-1" }]);
  assert.notEqual(preparedPits[0], pits[0]);
});
