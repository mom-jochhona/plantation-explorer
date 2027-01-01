export const NAVIGATION_EVENT = "navigation";

export function createNavigation({
  root,
  windowRef = root?.ownerDocument?.defaultView ??
    root?.defaultView ??
    globalThis.window,
  linkSelector = "a[data-internal-navigation]",
} = {}) {
  if (
    !root?.addEventListener ||
    !root?.removeEventListener ||
    typeof root?.contains !== "function"
  ) {
    throw new TypeError(
      "Navigation requires an event-listening root with contains().",
    );
  }

  if (
    !windowRef?.location ||
    !windowRef?.history ||
    !windowRef?.addEventListener ||
    !windowRef?.removeEventListener ||
    !windowRef?.dispatchEvent ||
    typeof windowRef?.CustomEvent !== "function"
  ) {
    throw new TypeError("Navigation requires a browser window.");
  }

  const { location, history } = windowRef;

  function getUrl() {
    return new URL(location.href);
  }

  function assertSameOrigin(url) {
    if (url.origin !== getUrl().origin) {
      throw new TypeError("Navigation only supports same-origin URLs.");
    }
  }

  function emitNavigation(source, link = null) {
    windowRef.dispatchEvent(
      new windowRef.CustomEvent(NAVIGATION_EVENT, {
        detail: {
          url: getUrl(),
          state: history.state,
          source,
          link,
        },
      }),
    );
  }

  function updateHistory(url, method, state, source, link = null) {
    assertSameOrigin(url);
    history[method](state, "", url);
    emitNavigation(source, link);
  }

  function getInternalLinkUrl(event) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return null;
    }

    const link = event.target?.closest?.(linkSelector);

    if (!link || !root.contains(link) || link.hasAttribute("download")) {
      return null;
    }

    const target = link.getAttribute("target");

    if (target && target.toLowerCase() !== "_self") return null;

    const href = link.getAttribute("href");

    if (!href) return null;

    try {
      const url = new URL(href, location.href);

      return url.origin === getUrl().origin ? { link, url } : null;
    } catch {
      return null;
    }
  }

  function handleClick(event) {
    const result = getInternalLinkUrl(event);

    if (!result) return;

    event.preventDefault();
    updateHistory(result.url, "pushState", null, "link", result.link);
  }

  function handlePopState() {
    emitNavigation("popstate");
  }

  root.addEventListener("click", handleClick);

  try {
    windowRef.addEventListener("popstate", handlePopState);
  } catch (error) {
    root.removeEventListener("click", handleClick);
    throw error;
  }

  return {
    navigate(url, { state = history.state } = {}) {
      updateHistory(
        new URL(url, location.href),
        "pushState",
        state,
        "navigate",
      );
    },

    updateSearchParams(
      searchParams,
      { history: method, state = history.state } = {},
    ) {
      if (method !== "push" && method !== "replace") {
        throw new TypeError(
          'updateSearchParams requires history to be either "push" or "replace".',
        );
      }

      const destination = getUrl();

      for (const [name, value] of Object.entries(searchParams)) {
        if (value === null) {
          destination.searchParams.delete(name);
        } else {
          destination.searchParams.set(name, String(value));
        }
      }

      updateHistory(
        destination,
        method === "push" ? "pushState" : "replaceState",
        state,
        "updateSearchParams",
      );
    },

    back() {
      history.back();
    },

    getUrl,

    destroy() {
      root.removeEventListener("click", handleClick);
      windowRef.removeEventListener("popstate", handlePopState);
    },
  };
}
