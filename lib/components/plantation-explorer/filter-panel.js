export function initializeFilterPanel({
  document,
  filtersContainer,
  filterToggle,
  filterMenuIcon,
  filterCloseIcon,
  filtersPanel,
  clearFiltersButton,
}) {
  const controller = new AbortController();

  function setExpanded(expanded) {
    filtersContainer.classList.toggle("is-expanded", expanded);
    filterToggle.setAttribute("aria-expanded", String(expanded));
    filterToggle.setAttribute(
      "aria-label",
      expanded ? "Close filters" : "Open filters",
    );
    filterMenuIcon.hidden = expanded;
    filterCloseIcon.hidden = !expanded;
    filtersPanel.setAttribute("aria-hidden", String(!expanded));
    filtersPanel.inert = !expanded;
  }

  filterToggle.addEventListener(
    "click",
    () => {
      const isExpanded = filterToggle.getAttribute("aria-expanded") === "true";

      setExpanded(!isExpanded);
    },
    { signal: controller.signal },
  );

  document.addEventListener(
    "pointerdown",
    (event) => {
      const isExpanded = filterToggle.getAttribute("aria-expanded") === "true";

      const clickedInsideControls = [
        filterToggle,
        clearFiltersButton,
        filtersPanel,
      ].some((element) => element.contains(event.target));

      if (isExpanded && !clickedInsideControls) {
        setExpanded(false);
      }
    },
    { signal: controller.signal },
  );

  document.addEventListener(
    "keydown",
    (event) => {
      const isExpanded = filterToggle.getAttribute("aria-expanded") === "true";

      if (event.key === "Escape" && isExpanded) {
        setExpanded(false);
        filterToggle.focus();
      }
    },
    { signal: controller.signal },
  );

  setExpanded(filterToggle.getAttribute("aria-expanded") === "true");

  return {
    destroy() {
      controller.abort();
    },
  };
}
