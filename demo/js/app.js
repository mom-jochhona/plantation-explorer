import { pits } from "./data.js";
import { IMAGE_BASE_URL, PIT_RENDERING_SPEC } from "./config.js";
import "../../lib/index.js";

document.querySelector("plantation-explorer").configure({
  pits,
  pitRenderingSpec: PIT_RENDERING_SPEC,
  imageBaseUrl: IMAGE_BASE_URL,
});
