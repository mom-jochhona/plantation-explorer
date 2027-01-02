import { observations } from "./data/observations.js";
import { pits } from "./data/pits.js";
import { IMAGE_BASE_URL, PIT_RENDERING_SPEC } from "./config.js";
import plantationMap from "../assets/plantation-map.svg?raw";
import { App } from "./app.js";
import { preparePitObservations } from "./utils/pit-utils.js";

document.querySelector("map-component").innerHTML = plantationMap;

await import("../../lib/index.js");
await import("./components/filter-panel/filter-panel.js");

const app = new App({
  plantationExplorer: document.querySelector("plantation-explorer"),
  pits: preparePitObservations(pits, observations),
  pitRenderingSpec: PIT_RENDERING_SPEC,
  pitModalConfig: { imageBaseUrl: IMAGE_BASE_URL },
});

app.initialize();
