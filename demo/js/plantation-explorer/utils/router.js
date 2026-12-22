import { getInternalNavigationUrl } from "../../../../lib/utils/internal-navigation.js";

export function createRouter({ root, location, onNavigate }) {
  function handleClick(event) {
    const url = getInternalNavigationUrl(event, { root, location });

    if (!url) return;

    event.preventDefault();
    onNavigate(url);
  }

  root.addEventListener("click", handleClick);

  return {
    destroy() {
      root.removeEventListener("click", handleClick);
    },
  };
}
