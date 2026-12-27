export function createUrlState({ location, history }) {
  function getParam(name) {
    return new URL(location.href).searchParams.get(name);
  }

  function getParams(names) {
    const params = new URL(location.href).searchParams;

    return Object.fromEntries(
      names.map((name) => [name, params.get(name) ?? ""]),
    );
  }

  function resetUrl(path) {
    const url = new URL(path, location.href);
    url.search = "";
    return url;
  }

  function setParam(
    name,
    value,
    { method = "replaceState", state = history.state } = {},
  ) {
    const url = new URL(location.href);

    if (value) {
      url.searchParams.set(name, value);
    } else {
      url.searchParams.delete(name);
    }

    history[method](state, "", url);
  }

  function replaceParams(params, state = history.state) {
    const url = new URL(location.href);

    for (const [name, value] of Object.entries(params)) {
      if (value) {
        url.searchParams.set(name, value);
      } else {
        url.searchParams.delete(name);
      }
    }

    history.replaceState(state, "", url);
  }

  return { getParam, getParams, resetUrl, setParam, replaceParams };
}
