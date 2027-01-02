const FILTER_DEFINITIONS = [
  {
    key: "status",
    optionsKey: "statuses",
    matches: (pit, value) => pit.status === value,
    getValues: (pit) => [pit.status],
  },
  {
    key: "name",
    optionsKey: "names",
    matches: (pit, value) => pit.name?.common === value,
    getValues: (pit) => [pit.name?.common],
  },
  {
    key: "type",
    optionsKey: "types",
    matches: (pit, value) => pit.type === value,
    getValues: (pit) => [pit.type],
  },
  {
    key: "purpose",
    optionsKey: "purposes",
    matches: (pit, value) => pit.purposes?.includes(value),
    getValues: (pit) => pit.purposes ?? [],
  },
  {
    key: "plantationDate",
    optionsKey: "plantationDates",
    matches: (pit, value) => pit.plantationDate === value,
    getValues: (pit) => [pit.plantationDate],
  },
];

function matchesFilters(pit, filters, excludedFilter = null) {
  return FILTER_DEFINITIONS.every(
    ({ key, matches }) =>
      key === excludedFilter || !filters[key] || matches(pit, filters[key]),
  );
}

function getUniqueSortedValues(values) {
  return [...new Set(values.filter(Boolean))].sort((a, b) =>
    a.localeCompare(b),
  );
}

export function initializePitFiltering(pits) {
  pits.forEach((pit) => {
    pit.isVisibleOnMap = true;
  });

  function applyFilters(filters = {}) {
    pits.forEach((pit) => {
      pit.isVisibleOnMap = matchesFilters(pit, filters);
    });
  }

  return applyFilters;
}

export function getFilters(pits, filters = {}) {
  return Object.fromEntries(
    FILTER_DEFINITIONS.map(({ key, optionsKey, getValues }) => {
      const matchingPits = pits.filter((pit) =>
        matchesFilters(pit, filters, key),
      );
      const values = matchingPits.flatMap(getValues);

      return [optionsKey, getUniqueSortedValues(values)];
    }),
  );
}

export function preparePitObservations(pits, observations) {
  const observationsByPlant = new Map();

  for (const { plantId, date, type, note, status } of observations) {
    if (status !== "current") {
      continue;
    }

    const plantObservations = observationsByPlant.get(plantId) ?? {};
    plantObservations[type] = { date, note };
    observationsByPlant.set(plantId, plantObservations);
  }

  return pits.map((pit) => ({
    ...pit,
    observation: observationsByPlant.get(pit.id) ?? {},
  }));
}
