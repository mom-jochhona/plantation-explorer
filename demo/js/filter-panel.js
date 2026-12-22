export function initializeFilterPanel({
  document,
  filtersContainer,
  filterToggle,
  filterMenuIcon,
  filterCloseIcon,
  filtersPanel,
}) {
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

  filterToggle.addEventListener("click", () => {
    const isExpanded = filterToggle.getAttribute("aria-expanded") === "true";

    setExpanded(!isExpanded);
  });

  document.addEventListener("pointerdown", (event) => {
    const isExpanded = filterToggle.getAttribute("aria-expanded") === "true";

    if (isExpanded && !filtersContainer.contains(event.target)) {
      setExpanded(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    const isExpanded = filterToggle.getAttribute("aria-expanded") === "true";

    if (event.key === "Escape" && isExpanded) {
      setExpanded(false);
      filterToggle.focus();
    }
  });

  setExpanded(filterToggle.getAttribute("aria-expanded") === "true");
}
