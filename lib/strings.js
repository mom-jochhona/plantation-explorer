export const LIBRARY_STRINGS = Object.freeze({
  map: Object.freeze({
    title: "Interactive map",
    description:
      "An interactive map with selectable markers. Use the map controls to zoom, drag or use the arrow keys to pan.",
    northIndicatorLabel: "North",
    attributionPrefix: "Powered by",
    attributionName: "mom-jochhona/plantation-explorer",
  }),
  filterData: Object.freeze({
    label: "",
    ariaLabel: "Filter",
  }),
  zoomControl: Object.freeze({
    groupLabel: "Map zoom controls",
    zoomInLabel: "Zoom in",
    zoomOutLabel: "Zoom out",
    resetLabel: "Reset zoom",
  }),
  photoViewer: Object.freeze({
    previousPhotoLabel: "Previous photograph",
    nextPhotoLabel: "Next photograph",
    loadingPhotoMessage: "Loading photograph…",
    noPhotosMessage: "No photographs are linked to this pit yet.",
    photoLoadErrorMessage:
      "This photograph could not be loaded. Check your connection and try again.",
    photoAltTemplate:
      "Photograph of {pitName}, pit {pitId}, image {photoNumber} of {photoCount}.",
    photoCountTemplate: "Photo {photoNumber} of {photoCount}",
  }),
  pitModal: Object.freeze({
    titleLabel: "Pit details",
    emptyPitLabel: "Empty",
    closeLabel: "Close",
    previousPitLabel: "Previous pit",
    nextPitLabel: "Next pit",
  }),
  searchAutocomplete: Object.freeze({
    inputLabel: "Search options",
    placeholder: "Search options",
    listboxLabel: "Matching options",
    noResults: "No matching options.",
    resultCountSingular: "matching option.",
    resultCountPlural: "matching options.",
    selectedTemplate: "Selected {label}.",
  }),
  pitMarker: Object.freeze({
    openPit: "Open pit",
    emptyPit: "empty pit",
    unknownStatus: "unknown",
  }),
  photoViewerFallback: Object.freeze({
    pitName: "plantation pit",
  }),
  pitNavigationAnnouncementTemplate:
    "Pit {id}, {name}, row {section}, position {position}.",
});
