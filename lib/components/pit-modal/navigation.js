export function createPitNavigation({ pits, onChange }) {
  let currentIndex = -1;

  function getVisibleIndexes() {
    return pits.reduce((indexes, pit, index) => {
      if (pit.isVisibleOnMap !== false) {
        indexes.push(index);
      }

      return indexes;
    }, []);
  }

  function setIndex(index) {
    if (!Number.isInteger(index) || index < 0 || index >= pits.length)
      return false;

    currentIndex = index;
    onChange(pits[currentIndex], currentIndex);
    return true;
  }

  function getCurrentPosition() {
    return getVisibleIndexes().indexOf(currentIndex);
  }

  function canGoPrevious() {
    const position = getCurrentPosition();
    return position > 0;
  }

  function canGoNext() {
    const visibleIndexes = getVisibleIndexes();
    const position = visibleIndexes.indexOf(currentIndex);

    return position !== -1 && position < visibleIndexes.length - 1;
  }

  function previous() {
    if (!canGoPrevious()) return false;

    const visibleIndexes = getVisibleIndexes();
    return setIndex(visibleIndexes[getCurrentPosition() - 1]);
  }

  function next() {
    if (!canGoNext()) return false;

    const visibleIndexes = getVisibleIndexes();
    return setIndex(visibleIndexes[getCurrentPosition() + 1]);
  }

  return {
    setIndex,
    previous,
    next,
    canGoPrevious,
    canGoNext,
    getIndex: () => currentIndex,
    getCurrentPit: () => (currentIndex >= 0 ? pits[currentIndex] : null),
  };
}
