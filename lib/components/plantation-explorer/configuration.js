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
    observations = [],
    pitRenderingSpec = {},
    ...settings
  } = options;

  if (!Array.isArray(pits)) {
    throw new TypeError("Plantation Explorer requires a pits array.");
  }

  if (!Array.isArray(observations)) {
    throw new TypeError("Plantation Explorer observations must be an array.");
  }

  if (!isOptionsObject(pitRenderingSpec)) {
    throw new TypeError(
      "Plantation Explorer pitRenderingSpec must be an object.",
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
    observations,
    pitRenderingSpec,
    mapConfig,
    pitModalConfig,
  };
}
