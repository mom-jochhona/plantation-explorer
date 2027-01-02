import { LIBRARY_STRINGS } from "../../strings.js";

const svgNS = "http://www.w3.org/2000/svg";

export function renderPitsInSVG(
  mapSettings,
  pits,
  pitsLayer,
  pitRenderingSpec,
  documentRef,
) {
  pitsLayer.replaceChildren();

  pits.forEach((pit, index) => {
    if (pit.isVisibleOnMap === false) return;

    const circle = documentRef.createElementNS(svgNS, "circle");
    const markerStyle = pitRenderingSpec[pit.status] ?? {};
    circle.setAttribute(
      "class",
      "pe-pit-marker pe-js-pit-marker cursor-pointer",
    );
    circle.setAttribute("data-test", "pit-marker");
    circle.setAttribute("data-test-id", pit.id);
    circle.setAttribute("data-index", index);
    circle.setAttribute("data-status", pit.status ?? "unknown");
    circle.setAttribute("cx", pit.coordinates.x);
    circle.setAttribute("cy", pit.coordinates.y);
    circle.setAttribute("r", mapSettings.pitRadius);
    if (markerStyle.fill !== undefined) {
      circle.setAttribute("fill", markerStyle.fill);
    }
    if (markerStyle.stroke !== undefined) {
      circle.setAttribute("stroke", markerStyle.stroke);
    }
    circle.setAttribute("tabindex", "0");
    circle.setAttribute("role", "button");
    const plantName = pit.name?.common;
    const status = String(
      pit.status ?? LIBRARY_STRINGS.pitMarker.unknownStatus,
    ).replaceAll("-", " ");
    circle.setAttribute(
      "aria-label",
      `${LIBRARY_STRINGS.pitMarker.openPit} ${pit.id}${plantName ? `, ${plantName}` : `, ${LIBRARY_STRINGS.pitMarker.emptyPit}`}, status ${status}`,
    );
    pitsLayer.appendChild(circle);

    const hasCurrentObservations = Object.keys(pit.observation ?? {}).length > 0;

    if (hasCurrentObservations) {
      const indicator = documentRef.createElementNS(svgNS, "circle");
      indicator.setAttribute("class", "pe-pit-observation-indicator");
      indicator.setAttribute("data-test", "pit-observation-indicator");
      indicator.setAttribute("data-test-id", pit.id);
      indicator.setAttribute(
        "cx",
        pit.coordinates.x + mapSettings.pitRadius * 0.7,
      );
      indicator.setAttribute(
        "cy",
        pit.coordinates.y - mapSettings.pitRadius * 0.7,
      );
      indicator.setAttribute("r", Math.max(3, mapSettings.pitRadius * 0.3));
      indicator.setAttribute("aria-hidden", "true");
      pitsLayer.appendChild(indicator);
    }

    const pitId = documentRef.createElementNS(svgNS, "text");
    pitId.setAttribute("class", "pe-pit-id text-sm");
    pitId.setAttribute("x", pit.coordinates.x);
    pitId.setAttribute("y", pit.coordinates.y - mapSettings.pitRadius - 16);
    pitId.setAttribute("text-anchor", "middle");
    pitId.textContent = pit.id;
    pitsLayer.appendChild(pitId);

    if (pit.name) {
      const pitName = documentRef.createElementNS(svgNS, "text");
      pitName.setAttribute("class", "pe-pit-name text-xs");
      pitName.setAttribute("x", pit.coordinates.x);
      pitName.setAttribute("y", pit.coordinates.y - mapSettings.pitRadius - 4);
      pitName.setAttribute("text-anchor", "middle");
      pitName.textContent = pit.name.common;
      pitsLayer.appendChild(pitName);
    }
  });
}
