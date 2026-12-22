const MAP_OPTIONS = [
  "pitRadius",
  "initialZoom",
  "minZoom",
  "maxZoom",
  "title",
  "description",
  "northIndicator",
  "zoomControl",
];

const DEFAULT_SEARCH_PARAMS = Object.freeze({
  status: "status",
  name: "name",
  type: "type",
  purpose: "purpose",
  pitId: "pitId",
});

const SEARCH_PARAM_KEYS = Object.keys(DEFAULT_SEARCH_PARAMS);

const PIT_MODAL_OPTIONS = [
  "imageBaseUrl",
  "emptyPitLabel",
  "closeLabel",
  "previousPitLabel",
  "nextPitLabel",
  "previousPhotoLabel",
  "nextPhotoLabel",
  "loadingPhotoMessage",
  "noPhotosMessage",
  "photoLoadErrorMessage",
];

function isOptionsObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function resolveConfiguration(options = {}) {
  if (!isOptionsObject(options)) {
    throw new TypeError("Plantation Explorer configuration must be an object.");
  }

  const {
    pits,
    pitRenderingSpec = {},
    searchParams = {},
    ...settings
  } = options;

  if (!Array.isArray(pits)) {
    throw new TypeError("Plantation Explorer requires a pits array.");
  }

  if (!isOptionsObject(pitRenderingSpec)) {
    throw new TypeError(
      "Plantation Explorer pitRenderingSpec must be an object.",
    );
  }

  if (!isOptionsObject(searchParams)) {
    throw new TypeError("Plantation Explorer searchParams must be an object.");
  }

  const unsupportedSearchParams = Object.keys(searchParams).filter(
    (key) => !SEARCH_PARAM_KEYS.includes(key),
  );

  if (unsupportedSearchParams.length) {
    throw new TypeError(
      `Unsupported Plantation Explorer search parameter: "${unsupportedSearchParams[0]}".`,
    );
  }

  const resolvedSearchParams = {
    ...DEFAULT_SEARCH_PARAMS,
    ...searchParams,
  };

  const searchParamNames = SEARCH_PARAM_KEYS.map(
    (key) => resolvedSearchParams[key],
  );

  for (const key of SEARCH_PARAM_KEYS) {
    if (
      typeof resolvedSearchParams[key] !== "string" ||
      !resolvedSearchParams[key].trim()
    ) {
      throw new TypeError(
        `Plantation Explorer searchParams."${key}" must be a non-empty string.`,
      );
    }
  }

  if (new Set(searchParamNames).size !== searchParamNames.length) {
    throw new TypeError(
      "Plantation Explorer searchParams values must be unique.",
    );
  }

  const mapConfig = {};
  const pitModalConfig = {};

  for (const key of MAP_OPTIONS) {
    if (settings[key] !== undefined) mapConfig[key] = settings[key];
  }

  for (const key of PIT_MODAL_OPTIONS) {
    if (settings[key] !== undefined) pitModalConfig[key] = settings[key];
  }

  return {
    pits,
    pitRenderingSpec,
    searchParams: resolvedSearchParams,
    mapConfig,
    pitModalConfig,
  };
}
