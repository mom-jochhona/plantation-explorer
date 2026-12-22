const FILTER_SEARCH_PARAMS = Object.freeze({
  status: "status",
  name: "name",
  type: "type",
  purpose: "purpose",
});

export const SEARCH_PARAMS = Object.freeze({
  ...FILTER_SEARCH_PARAMS,
  pitId: "pitId",
});

export const FILTER_SEARCH_PARAM_KEYS = Object.keys(FILTER_SEARCH_PARAMS);
