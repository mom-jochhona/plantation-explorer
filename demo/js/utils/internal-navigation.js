export function getInternalNavigationUrl(event, { root, location }) {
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

  const link = event.target?.closest?.("a[data-router-link]");

  if (!link || !root.contains(link)) return null;
  if (link.hasAttribute("download")) return null;

  const target = link.getAttribute("target");

  if (target && target.toLowerCase() !== "_self") return null;

  const href = link.getAttribute("href");

  if (!href) return null;

  const url = new URL(href, location.href);
  const currentUrl = new URL(location.href);

  if (url.origin !== currentUrl.origin) return null;

  return url;
}
