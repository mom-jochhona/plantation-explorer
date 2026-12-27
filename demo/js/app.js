import { observations } from "./observations.js";
import { pits } from "./pits.js";
import { IMAGE_BASE_URL, PIT_RENDERING_SPEC } from "./config.js";
import plantationMap from "../assets/plantation-map.svg?raw";

document.querySelector("map-component").innerHTML = plantationMap;

await import("../../lib/index.js");
await import("./components/filter-panel/filter-panel.js");

const { initializeApp } = await import("./initialize-app.js");

initializeApp({
  root: document.querySelector("plantation-explorer"),
  pitData: pits,
  observations,
  pitRenderingSpec: PIT_RENDERING_SPEC,
  imageBaseUrl: IMAGE_BASE_URL,
});
