export const northIndicatorImage = new URL(
  "../../assets/north-indicator.webp",
  import.meta.url,
).href;

export const DEFAULT_MAP_CONFIG = Object.freeze({
  pitRadius: 16,
  initialZoom: 1,
  minZoom: 0.5,
  maxZoom: 10,
  title: "Interactive map",
  description:
    "An interactive map with selectable markers. Use the map controls to zoom, drag or use the arrow keys to pan.",
  northIndicator: Object.freeze({
    label: "North",
    imageSrc: northIndicatorImage,
  }),
  zoomControl: Object.freeze({
    groupLabel: "Map zoom controls",
    zoomInLabel: "Zoom in",
    zoomOutLabel: "Zoom out",
    resetLabel: "Reset zoom",
  }),
});

function validateNestedConfigObject(config, key) {
  const value = config[key];

  if (
    value !== undefined &&
    (!value ||
      typeof value !== "object" ||
      Array.isArray(value) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(value)))
  ) {
    throw new TypeError(`Map config "${key}" must be an object.`);
  }
}

export function resolveMapConfig(config = {}) {
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    throw new TypeError("Map config must be an object.");
  }

  validateNestedConfigObject(config, "northIndicator");
  validateNestedConfigObject(config, "zoomControl");

  const resolved = {
    ...DEFAULT_MAP_CONFIG,
    ...config,
    northIndicator: {
      ...DEFAULT_MAP_CONFIG.northIndicator,
      ...config.northIndicator,
    },
    zoomControl: {
      ...DEFAULT_MAP_CONFIG.zoomControl,
      ...config.zoomControl,
    },
  };

  for (const key of ["pitRadius", "initialZoom", "minZoom", "maxZoom"]) {
    if (!Number.isFinite(resolved[key])) {
      throw new TypeError(`Map config "${key}" must be a finite number.`);
    }
  }

  if (resolved.pitRadius <= 0) {
    throw new RangeError('Map config "pitRadius" must be greater than 0.');
  }

  if (resolved.minZoom <= 0 || resolved.maxZoom <= resolved.minZoom) {
    throw new RangeError("Map config must have 0 < minZoom < maxZoom.");
  }

  if (
    resolved.initialZoom < resolved.minZoom ||
    resolved.initialZoom > resolved.maxZoom
  ) {
    throw new RangeError(
      "Map config initialZoom must be within the zoom limits.",
    );
  }

  const labels = [
    resolved.title,
    resolved.description,
    resolved.northIndicator.label,
    resolved.northIndicator.imageSrc,
    resolved.zoomControl.groupLabel,
    resolved.zoomControl.zoomInLabel,
    resolved.zoomControl.zoomOutLabel,
    resolved.zoomControl.resetLabel,
  ];

  if (labels.some((value) => typeof value !== "string" || !value.trim())) {
    throw new TypeError(
      "Map text and asset configuration values must be non-empty strings.",
    );
  }

  return resolved;
}

export function getViewBox({
  viewBoxX,
  viewBoxY,
  viewBoxWidth,
  viewBoxHeight,
  zoom,
  panX,
  panY,
}) {
  const width = viewBoxWidth / zoom;
  const height = viewBoxHeight / zoom;
  const x = viewBoxX + (viewBoxWidth - width) / 2 - panX / zoom;
  const y = viewBoxY + (viewBoxHeight - height) / 2 - panY / zoom;

  return { x, y, width, height };
}

export function getBoundedZoom(nextZoom, mapSettings) {
  return Math.max(mapSettings.minZoom, Math.min(mapSettings.maxZoom, nextZoom));
}

export function validatePitRenderingSpec(pitRenderingSpec) {
  if (
    !pitRenderingSpec ||
    typeof pitRenderingSpec !== "object" ||
    Array.isArray(pitRenderingSpec)
  ) {
    throw new TypeError("Map pit rendering specification must be an object.");
  }

  for (const [status, style] of Object.entries(pitRenderingSpec)) {
    if (!style || typeof style !== "object" || Array.isArray(style)) {
      throw new TypeError(
        `Map pit rendering style "${status}" must be an object.`,
      );
    }

    for (const property of ["fill", "stroke"]) {
      if (
        style[property] !== undefined &&
        (typeof style[property] !== "string" || !style[property].trim())
      ) {
        throw new TypeError(
          `Map pit rendering style "${status}" ${property} must be a non-empty string.`,
        );
      }
    }
  }
}

export function getZoomTransform({
  currentZoom,
  nextZoom,
  currentPan,
  anchor,
  viewBox,
  zoomLimits,
}) {
  const zoom = Math.max(zoomLimits.min, Math.min(zoomLimits.max, nextZoom));

  if (zoom === currentZoom) {
    return {
      zoom,
      panX: currentPan.x,
      panY: currentPan.y,
    };
  }

  const oldWidth = viewBox.width / currentZoom;
  const oldHeight = viewBox.height / currentZoom;
  const oldX =
    viewBox.x + (viewBox.width - oldWidth) / 2 - currentPan.x / currentZoom;
  const oldY =
    viewBox.y + (viewBox.height - oldHeight) / 2 - currentPan.y / currentZoom;
  const nextWidth = viewBox.width / zoom;
  const nextHeight = viewBox.height / zoom;
  const horizontalAnchorRatio = (anchor.x - oldX) / oldWidth;
  const verticalAnchorRatio = (anchor.y - oldY) / oldHeight;
  const nextX = anchor.x - horizontalAnchorRatio * nextWidth;
  const nextY = anchor.y - verticalAnchorRatio * nextHeight;

  return {
    zoom,
    panX: zoom * (viewBox.x + (viewBox.width - nextWidth) / 2 - nextX),
    panY: zoom * (viewBox.y + (viewBox.height - nextHeight) / 2 - nextY),
  };
}
