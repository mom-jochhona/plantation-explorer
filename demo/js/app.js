import { observations } from "./observations.js";
import { pits } from "./pits.js";
import { IMAGE_BASE_URL, PIT_RENDERING_SPEC } from "./config.js";
import "../../lib/index.js";

document.querySelector("plantation-explorer").configure({
  pits,
  observations,
  pitRenderingSpec: PIT_RENDERING_SPEC,
  imageBaseUrl: IMAGE_BASE_URL,
});
